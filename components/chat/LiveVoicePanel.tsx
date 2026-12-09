"use client";

import React, { useEffect, useRef, useState } from "react";
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";
import { GeminiSparkle } from "@/components/GeminiBankLogo";

type VoiceStatus = "idle" | "connecting" | "connected" | "error";

interface TranscriptEntry {
  id: string;
  role: "user" | "model" | "system";
  text: string;
}

function floatTo16BitPcmBase64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const float32 = new Float32Array(bytes.byteLength / 2);
  for (let i = 0; i < float32.length; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export default function LiveVoicePanel({ liveSupported }: { liveSupported: boolean }) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modelName, setModelName] = useState<string>("");
  const [textInput, setTextInput] = useState("");
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([
    {
      id: "intro",
      role: "system",
      text: "Connect to start a real-time, low-latency voice conversation with Doctor Bank AI using the Gemini Live API.",
    },
  ]);

  const sessionRef = useRef<Session | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const mutedRef = useRef(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const appendTranscript = (role: TranscriptEntry["role"], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && role !== "system") {
        return [...prev.slice(0, -1), { ...last, text: `${last.text} ${clean}`.trim() }];
      }
      return [...prev, { id: `${Date.now()}-${Math.random()}`, role, text: clean }];
    });
  };

  const stopPlaybackQueue = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        /* ignore */
      }
    });
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextPlayTimeRef.current = outputAudioCtxRef.current.currentTime;
    }
  };

  const cleanup = () => {
    stopPlaybackQueue();
    try {
      sessionRef.current?.close();
    } catch {
      /* ignore */
    }
    sessionRef.current = null;

    processorRef.current?.disconnect();
    processorRef.current = null;

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    if (inputAudioCtxRef.current && inputAudioCtxRef.current.state !== "closed") {
      inputAudioCtxRef.current.close().catch(() => {});
    }
    inputAudioCtxRef.current = null;

    if (outputAudioCtxRef.current && outputAudioCtxRef.current.state !== "closed") {
      outputAudioCtxRef.current.close().catch(() => {});
    }
    outputAudioCtxRef.current = null;
  };

  useEffect(() => {
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schedulePcmAudio = (base64Pcm: string) => {
    const ctx = outputAudioCtxRef.current;
    if (!ctx) return;
    const samples = base64PcmToFloat32(base64Pcm);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(new Float32Array(samples), 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  };

  const handleServerMessage = (msg: LiveServerMessage) => {
    const sc = msg.serverContent;
    if (!sc) return;

    if (sc.interrupted) {
      stopPlaybackQueue();
    }

    if (sc.inputTranscription?.text) {
      appendTranscript("user", sc.inputTranscription.text);
    }
    if (sc.outputTranscription?.text) {
      appendTranscript("model", sc.outputTranscription.text);
    }

    const parts = sc.modelTurn?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data && part.inlineData.mimeType?.startsWith("audio/pcm")) {
        schedulePcmAudio(part.inlineData.data);
      }
      if (part.text) {
        appendTranscript("model", part.text);
      }
    }
  };

  const startLiveSession = async () => {
    setErrorMsg(null);
    setStatus("connecting");

    try {
      const tokenRes = await fetch("/api/live-token", { method: "POST" });
      const tokenData = await tokenRes.json();

      if (!tokenRes.ok || !tokenData.token) {
        setErrorMsg(tokenData.reason || tokenData.error || "Unable to initialize Live Voice session.");
        setStatus("error");
        return;
      }

      setModelName(tokenData.model);

      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = micStream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextPlayTimeRef.current = outputCtx.currentTime;

      const ai = new GoogleGenAI({
        apiKey: tokenData.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const session = await ai.live.connect({
        model: tokenData.model,
        config: {
          responseModalities: [Modality.AUDIO],
        },
        callbacks: {
          onopen: () => {
            setStatus("connected");
            appendTranscript("system", "Live voice connected. Speak naturally to ask about loans, rates, or banking steps.");
          },
          onmessage: (msg) => handleServerMessage(msg),
          onerror: (err) => {
            console.error("Gemini Live error:", err);
            setErrorMsg("Live voice connection encountered an error.");
            setStatus("error");
            cleanup();
          },
          onclose: () => {
            setStatus((curr) => (curr === "error" ? "error" : "idle"));
          },
        },
      });

      sessionRef.current = session;

      const source = inputCtx.createMediaStreamSource(micStream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (mutedRef.current || !sessionRef.current) return;
        const channel = e.inputBuffer.getChannelData(0);
        const pcmBase64 = floatTo16BitPcmBase64(channel);
        sessionRef.current.sendRealtimeInput({
          audio: {
            data: pcmBase64,
            mimeType: "audio/pcm;rate=16000",
          },
        });
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);
    } catch (err) {
      console.error("Failed to start Gemini Live session:", err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Microphone access or Gemini Live API connection failed."
      );
      setStatus("error");
      cleanup();
    }
  };

  const stopLiveSession = () => {
    cleanup();
    setStatus("idle");
    appendTranscript("system", "Live voice session ended.");
  };

  const sendTextTurn = () => {
    if (!textInput.trim() || !sessionRef.current || status !== "connected") return;
    const prompt = textInput.trim();
    setTextInput("");
    appendTranscript("user", prompt);
    sessionRef.current.sendClientContent({
      turns: prompt,
      turnComplete: true,
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-4">
      {/* Voice Orb & Status */}
      <div className="rounded-3xl bg-surface-high/60 border border-outline p-6 flex flex-col items-center text-center gap-4">
        <div className="relative flex items-center justify-center">
          <div
            className={`w-24 h-24 rounded-full gemini-gradient-bg flex items-center justify-center shadow-xl transition-transform duration-300 ${
              status === "connected" ? "scale-105 animate-pulse" : ""
            }`}
          >
            <GeminiSparkle className="w-10 h-10 brightness-200" />
          </div>
          {status === "connected" && (
            <span className="absolute -bottom-2 rounded-full bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 shadow">
              {muted ? "Muted" : "Listening"}
            </span>
          )}
        </div>

        <div>
          <h2 className="text-xl font-bold text-foreground">Gemini Live Banking Voice</h2>
          <p className="text-xs sm:text-sm text-brand-muted mt-1 max-w-md">
            Real-time bidirectional voice via ephemeral tokens
            {modelName ? ` · ${modelName}` : ""}.
          </p>
        </div>

        {!liveSupported && (
          <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 max-w-lg">
            Configure <code className="font-mono font-semibold">GEMINI_API_KEY</code> (Google AI
            Studio) on the server to mint ephemeral Gemini Live API tokens.
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="text-xs sm:text-sm font-semibold text-red-500 max-w-md">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {status !== "connected" ? (
            <button
              type="button"
              onClick={startLiveSession}
              disabled={status === "connecting" || !liveSupported}
              className="rounded-full gemini-gradient-bg text-white px-6 py-2.5 text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-50 touch-target"
            >
              {status === "connecting" ? "Connecting Gemini Live..." : "Start Voice Session"}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="rounded-full border border-outline bg-surface-container hover:bg-surface-variant px-5 py-2.5 text-sm font-semibold text-foreground touch-target"
              >
                {muted ? "Unmute Mic" : "Mute Mic"}
              </button>
              <button
                type="button"
                onClick={stopLiveSession}
                className="rounded-full bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 text-sm font-semibold touch-target"
              >
                End Session
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Transcript */}
      <div className="flex-1 min-h-0 overflow-y-auto rounded-3xl bg-surface-container border border-outline p-4 space-y-3">
        {transcripts.map((entry) => (
          <div
            key={entry.id}
            className={`flex ${
              entry.role === "user"
                ? "justify-end"
                : entry.role === "model"
                  ? "justify-start"
                  : "justify-center"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm ${
                entry.role === "user"
                  ? "bg-brand-primary/15 text-foreground border border-brand-primary/30"
                  : entry.role === "model"
                    ? "bg-surface-high text-foreground border border-outline"
                    : "text-brand-muted italic text-center"
              }`}
            >
              {entry.text}
            </div>
          </div>
        ))}
      </div>

      {/* Optional text prompt inside live voice */}
      {status === "connected" && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendTextTurn()}
            placeholder="Or send a text message into the live voice session..."
            className="flex-1 rounded-full bg-surface-container border border-outline px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-primary"
          />
          <button
            type="button"
            onClick={sendTextTurn}
            disabled={!textInput.trim()}
            className="rounded-full bg-brand-primary text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            Send
          </button>
        </div>
      )}
    </div>
  );
}
