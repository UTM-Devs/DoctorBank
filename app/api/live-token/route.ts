import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { Modality } from "@google/genai";
import { authOptions } from "../auth/[...nextauth]/route";
import { createGenAIClient, getGenAIConfigStatus } from "@/lib/geminiClient";
import { LIVE_VOICE_MODEL } from "@/lib/aiModels";
import { buildLiveVoiceSystemInstruction } from "@/lib/systemPrompt";
import { RATES_LAST_UPDATED } from "@/lib/bankRates";

export const dynamic = "force-dynamic";

/**
 * Mints a short-lived ephemeral token for browser-to-Gemini Live API WebSocket audio sessions.
 * Keeps GEMINI_API_KEY strictly on the server.
 */
export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Please sign in to start a Live Voice session." }, { status: 401 });
    }

    const status = getGenAIConfigStatus();
    if (!status.liveApiSupported) {
      return NextResponse.json(
        {
          supported: false,
          reason:
            status.mode === "vertex"
              ? "Live ephemeral browser tokens require a GEMINI_API_KEY from Google AI Studio alongside Vertex AI."
              : "GEMINI_API_KEY is not configured. Add it from Google AI Studio to enable Gemini Live API.",
        },
        { status: 503 }
      );
    }

    const ai = createGenAIClient({ apiVersion: "v1alpha", forceAiStudio: true });
    const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();
    const todayDate = new Date().toLocaleDateString("en-GB");

    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: LIVE_VOICE_MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: buildLiveVoiceSystemInstruction(todayDate, RATES_LAST_UPDATED),
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
      },
    });

    if (!authToken.name) {
      throw new Error("Empty ephemeral auth token returned by Gemini API.");
    }

    return NextResponse.json(
      {
        supported: true,
        token: authToken.name,
        model: LIVE_VOICE_MODEL,
        expiresAt: expireTime,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Live token creation failed:", error);
    return NextResponse.json(
      {
        supported: false,
        reason: "Could not initialize a Gemini Live API session token. Verify your Google AI Studio API key.",
      },
      { status: 502 }
    );
  }
}
