"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import TopNav from "@/components/TopNav";
import { GeminiSparkle } from "@/components/GeminiBankLogo";
import LiveVoicePanel from "@/components/chat/LiveVoicePanel";
import { useInputMode } from "@/lib/useInputMode";
import type { AgentId } from "@/lib/agents/types";

type ToolBadge = { name: string; summary: string };

type Message = {
  role: "user" | "model";
  text: string;
  agentLabel?: string;
  tools?: ToolBadge[];
};

type ModelItem = {
  id: string;
  label: string;
  badge: string;
  family: "Gemini" | "Gemma";
  provider: "ai-studio" | "vertex";
};

const INITIAL_GREETING =
  "Welcome to Doctor Bank AI Studio.\n\nI coordinate three Gemini specialist agents for you:\n1. Form Filler Agent — Upload any bank or loan PDF and I will guide you step-by-step and fill it automatically.\n2. Rate Analyst Agent — Compare Sri Lankan loan, fixed deposit, and savings rates with live tool calls.\n3. Loan Advisor Agent — Calculate monthly EMI, check affordability (DTI), and prepare document checklists.";

const QUICK_PROMPTS = [
  { label: "Compare lowest housing loans", prompt: "Compare the lowest housing loan rates across Sri Lankan banks." },
  { label: "Check loan affordability", prompt: "My monthly income is LKR 250,000 and existing debt is LKR 30,000. How much personal loan can I afford over 5 years?" },
  { label: "SME loan document checklist", prompt: "What documents do Sri Lankan banks require for an SME business loan?" },
  { label: "Start PDF form interview", prompt: "Start an interview to help me fill out my uploaded PDF form." },
];

const AGENT_OPTIONS: { id: AgentId; label: string }[] = [
  { id: "auto", label: "ADK Auto-Router" },
  { id: "form-filler", label: "Form Filler" },
  { id: "rate-analyst", label: "Rate Analyst" },
  { id: "loan-advisor", label: "Loan Advisor" },
];

function ChatMainLogic() {
  const searchParams = useSearchParams();
  const urlChatId = searchParams.get("id");
  const initialMode = searchParams.get("mode") === "live" ? "live" : "studio";
  const initialAgentParam = searchParams.get("agent") as AgentId | null;

  const [studioMode, setStudioMode] = useState<"studio" | "live">(initialMode);
  const [selectedAgent, setSelectedAgent] = useState<AgentId>(
    initialAgentParam && AGENT_OPTIONS.some((a) => a.id === initialAgentParam)
      ? initialAgentParam
      : "auto"
  );

  const [chatId, setChatId] = useState<string | null>(urlChatId);
  const [loadedUrlId, setLoadedUrlId] = useState<string | null>(null);
  const isFetchingHistory = !!urlChatId && loadedUrlId !== urlChatId;
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [latestFilledPdf, setLatestFilledPdf] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; date: string }[]>([]);

  const [messages, setMessages] = useState<Message[]>([{ role: "model", text: INITIAL_GREETING }]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [models, setModels] = useState<ModelItem[]>([]);
  const [selectedModel, setSelectedModel] = useState("gemini-2.5-flash");
  const [providerMode, setProviderMode] = useState<"ai-studio" | "vertex">("ai-studio");
  const [liveSupported, setLiveSupported] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);
  const { isTouch } = useInputMode();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isTouch && !isFetchingHistory && !isLoading && studioMode === "studio") {
      messageInputRef.current?.focus();
    }
  }, [isTouch, isFetchingHistory, isLoading, studioMode]);

  useEffect(() => {
    if (!urlChatId) return;
    let cancelled = false;
    const loadSavedChat = async () => {
      try {
        const res = await fetch(`/api/applications?id=${urlChatId}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          if (Array.isArray(data?.chatHistory) && data.chatHistory.length > 0) {
            setMessages(data.chatHistory);
          }
          if (data?.pdfData) {
            setPdfBase64(data.pdfData);
            setUploadedFiles([
              {
                name: `${data.pdfName}.pdf`,
                date: new Date(data.createdAt).toLocaleDateString("en-GB"),
              },
            ]);
          }
        }
      } catch (error) {
        console.error("Failed to load past chat:", error);
      } finally {
        if (!cancelled) setLoadedUrlId(urlChatId);
      }
    };
    loadSavedChat();
    return () => {
      cancelled = true;
    };
  }, [urlChatId]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/models", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const list: ModelItem[] = Array.isArray(data.models) ? data.models : [];
        setModels(list);
        if (data.provider?.mode) setProviderMode(data.provider.mode);
        if (typeof data.liveVoice?.supported === "boolean") {
          setLiveSupported(data.liveVoice.supported);
        }

        let saved: string | null = null;
        try {
          saved = localStorage.getItem("doctorbankai.model");
        } catch {
          /* ignore */
        }
        if (saved && list.some((m) => m.id === saved)) setSelectedModel(saved);
        else if (list.length > 0) setSelectedModel(list[0].id);
      } catch (error) {
        console.error("Failed to load models:", error);
      }
    })();
  }, []);

  const handleModelChange = (id: string) => {
    setSelectedModel(id);
    try {
      localStorage.setItem("doctorbankai.model", id);
    } catch {
      /* ignore */
    }
  };

  const triggerPdfDownload = (base64: string, filename = "DoctorBankAI_Completed_Form.pdf") => {
    const link = document.createElement("a");
    link.href = `data:application/pdf;base64,${base64}`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/pdf") {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        setPdfBase64(base64String);
        setLatestFilledPdf(null);
        setUploadedFiles((prev) => [
          ...prev,
          { name: file.name, date: new Date().toLocaleDateString("en-GB") },
        ]);
      };
      reader.readAsDataURL(file);
    } else if (file) {
      alert("Please upload a valid PDF file.");
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? inputText).trim();
    if (!textToSend || isLoading) return;

    const userMsg: Message = { role: "user", text: textToSend };
    const currentHistory = [...messages];
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInputText("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: chatId,
          model: selectedModel,
          agent: selectedAgent,
          message: textToSend,
          pdfData: pdfBase64 ?? "",
          history: currentHistory,
        }),
      });

      const data = await res.json();

      if (data.applicationId && !chatId) {
        setChatId(data.applicationId);
        window.history.replaceState(null, "", `/chat?id=${data.applicationId}`);
      }

      if (data.text) {
        setMessages((prev) => [
          ...prev,
          {
            role: "model",
            text: data.text,
            agentLabel: data.trace?.agentLabel,
            tools: data.trace?.toolsCalled,
          },
        ]);
      }

      if (data.pdfBase64) {
        setLatestFilledPdf(data.pdfBase64);
        triggerPdfDownload(data.pdfBase64);
        setMessages((prev) => [
          ...prev,
          {
            role: "model",
            text: "Your completed PDF form is downloading now. Please inspect all filled boxes and add any sensitive IDs manually before submitting.",
            agentLabel: "Form Filler Agent",
          },
        ]);
      }
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages((prev) => [
        ...prev,
        { role: "model", text: "Sorry, I encountered a network error reaching Doctor Bank AI." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const latestFile = uploadedFiles[uploadedFiles.length - 1];

  return (
    <>
      <TopNav view="dashboard" />
      <div className="min-h-dvh bg-surface flex items-start md:items-center justify-center px-3 sm:px-6 pt-20 md:pt-24 pb-4">
        <div className="w-full max-w-[1340px] h-[calc(100dvh-6rem)] md:h-[780px] m3-card p-3 sm:p-5 md:p-6 flex flex-col md:flex-row gap-4 md:gap-6 relative overflow-hidden shadow-xl shadow-black/5">
          {isFetchingHistory && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-surface/80 backdrop-blur-md rounded-3xl px-6 text-center">
              <div className="w-12 h-12 border-4 border-outline border-t-brand-primary rounded-full animate-spin" />
              <h2 className="mt-5 text-xl font-bold text-foreground">Restoring Studio Session</h2>
              <p className="text-brand-muted mt-1 text-sm">
                Loading your saved Gemini conversation and form context...
              </p>
            </div>
          )}

          <input
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileUpload}
          />

          {/* LEFT SIDEBAR: Controls + PDF Upload + ADK Agents */}
          <aside className="hidden md:flex w-72 lg:w-80 flex-col gap-4 shrink-0 min-h-0">
            {/* Mode Switch */}
            <div className="rounded-2xl bg-surface-high border border-outline p-1.5 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setStudioMode("studio")}
                className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                  studioMode === "studio"
                    ? "bg-surface-container text-foreground shadow-sm border border-outline"
                    : "text-brand-muted hover:text-foreground"
                }`}
              >
                Text &amp; PDF Studio
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("live")}
                className={`rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  studioMode === "live"
                    ? "bg-surface-container text-foreground shadow-sm border border-outline"
                    : "text-brand-muted hover:text-foreground"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Live Voice
              </button>
            </div>

            {/* PDF Upload Card */}
            <div className="rounded-3xl bg-surface-high border border-outline p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-brand-primary">
                  Multimodal PDF
                </span>
                <span className="text-[11px] text-brand-muted">Optional</span>
              </div>
              <p className="text-xs text-brand-muted leading-relaxed">
                Upload a bank, loan, or leasing PDF form for guided field extraction, or chat
                directly with Rate Analyst &amp; Loan Advisor.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-full gemini-gradient-bg text-white font-semibold text-sm py-2.5 px-4 shadow-sm hover:opacity-95"
              >
                {latestFile ? "Replace PDF Form" : "Upload Bank PDF"}
              </button>
              {latestFilledPdf && (
                <button
                  type="button"
                  onClick={() => triggerPdfDownload(latestFilledPdf)}
                  className="w-full rounded-full border border-brand-primary/40 bg-brand-primary/10 text-brand-primary font-semibold text-xs py-2 px-4 hover:bg-brand-primary/15"
                >
                  Download Completed PDF ↗
                </button>
              )}
            </div>

            {/* ADK Agent Selector */}
            <div className="rounded-3xl bg-surface-high/60 border border-outline p-4 flex flex-col gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-brand-muted px-1">
                ADK Active Agent
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {AGENT_OPTIONS.map((agent) => {
                  const active = selectedAgent === agent.id;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setSelectedAgent(agent.id)}
                      className={`text-left rounded-xl px-3 py-2 text-xs font-semibold transition-colors border ${
                        active
                          ? "bg-surface-container border-brand-primary text-brand-primary shadow-sm"
                          : "border-transparent text-brand-muted hover:text-foreground hover:bg-surface-container/50"
                      }`}
                    >
                      {agent.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Uploaded PDFs List */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
              <AnimatePresence initial={false}>
                {uploadedFiles.map((file, index) => (
                  <motion.div
                    key={`${file.name}-${index}`}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="rounded-2xl bg-surface-high border border-outline px-4 py-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-foreground truncate">{file.name}</span>
                    <span className="text-[11px] font-mono text-brand-muted shrink-0">
                      {file.date}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </aside>

          {/* MOBILE TOP BAR */}
          <div className="md:hidden flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStudioMode((m) => (m === "studio" ? "live" : "studio"))}
                className="rounded-full border border-outline bg-surface-high px-3.5 py-2 text-xs font-bold text-foreground shrink-0 touch-target"
              >
                {studioMode === "studio" ? "Live Voice" : "Text Studio"}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full gemini-gradient-bg text-white font-bold text-xs py-2 px-4 shrink-0 touch-target"
              >
                {latestFile ? "Change PDF" : "Upload PDF"}
              </button>
              <div className="flex-1 min-w-0 rounded-full bg-surface-high border border-outline px-3 py-2 text-xs text-brand-muted truncate">
                {latestFile ? latestFile.name : "No PDF attached"}
              </div>
            </div>
          </div>

          {/* MAIN WORKSPACE */}
          <section className="flex-1 min-h-0 min-w-0 rounded-3xl bg-surface-high/40 border border-outline p-3 sm:p-5 flex flex-col">
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-outline shrink-0">
              <div className="flex items-center gap-2">
                <GeminiSparkle className="w-4 h-4" />
                <span className="text-xs sm:text-sm font-bold text-foreground">
                  Doctor Bank AI Studio
                </span>
                <span className="rounded-full bg-surface-container border border-outline px-2.5 py-0.5 text-[10px] font-mono font-semibold text-brand-muted">
                  {providerMode === "vertex" ? "Vertex AI" : "Google AI Studio"}
                </span>
              </div>

              {studioMode === "studio" && models.length > 0 && (
                <select
                  aria-label="Gemini or Gemma model"
                  value={selectedModel}
                  onChange={(e) => handleModelChange(e.target.value)}
                  disabled={isLoading}
                  className="rounded-full border border-outline bg-surface-container px-3 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-brand-primary cursor-pointer"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · {m.badge}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {studioMode === "live" ? (
              <LiveVoicePanel liveSupported={liveSupported} />
            ) : (
              <>
                {/* Message Feed */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 pr-1 sm:pr-2">
                  {messages.map((msg, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22 }}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      {msg.role === "model" && (msg.agentLabel || (msg.tools && msg.tools.length > 0)) && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5 px-1">
                          {msg.agentLabel && (
                            <span className="rounded-full bg-brand-primary/12 border border-brand-primary/25 px-2.5 py-0.5 text-[10px] font-bold text-brand-primary">
                              {msg.agentLabel}
                            </span>
                          )}
                          {msg.tools?.map((t, ti) => (
                            <span
                              key={`${t.name}-${ti}`}
                              title={t.summary}
                              className="rounded-full bg-surface-container border border-outline px-2 py-0.5 text-[10px] font-mono text-brand-muted"
                            >
                              {t.name}()
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        className={`max-w-[90%] md:max-w-[78%] rounded-3xl px-4 sm:px-5 py-3.5 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                          msg.role === "user"
                            ? "gemini-gradient-bg text-white rounded-tr-md shadow-sm font-medium"
                            : "bg-surface-container border border-outline text-foreground rounded-tl-md shadow-sm"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </motion.div>
                  ))}

                  {isLoading && (
                    <div className="flex items-center gap-3 px-1">
                      <div className="flex items-center gap-1.5 rounded-full bg-surface-container border border-outline px-4 py-2.5">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            className="w-2 h-2 rounded-full bg-brand-primary"
                            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-brand-muted">
                        Gemini ADK agent processing...
                      </span>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Starter Chips on fresh chat */}
                {messages.length <= 1 && (
                  <div className="flex flex-wrap gap-2 py-2.5 shrink-0">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => sendMessage(q.prompt)}
                        className="rounded-full bg-surface-container hover:bg-surface-high border border-outline px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Composer */}
                <div className="mt-2 shrink-0 flex items-center gap-2 rounded-full bg-surface-container border border-outline p-1.5 pl-4 focus-within:border-brand-primary transition-colors">
                  <input
                    type="text"
                    ref={messageInputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && !e.nativeEvent.isComposing && sendMessage()
                    }
                    enterKeyHint="send"
                    autoComplete="off"
                    aria-label="Message Doctor Bank AI"
                    placeholder="Ask about bank rates, EMI affordability, or your uploaded PDF form..."
                    className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-foreground placeholder:text-brand-muted outline-none py-2"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => sendMessage()}
                    disabled={isLoading || !inputText.trim()}
                    aria-label="Send message"
                    className="w-10 h-10 rounded-full gemini-gradient-bg text-white flex items-center justify-center shrink-0 disabled:opacity-40 hover:opacity-95 touch-target"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 19V5M5 12l7-7 7 7" />
                    </svg>
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-surface flex items-center justify-center text-brand-muted">
          Loading Doctor Bank AI Studio...
        </div>
      }
    >
      <ChatMainLogic />
    </Suspense>
  );
}
