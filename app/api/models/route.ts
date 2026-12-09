import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { availableModels, LIVE_VOICE_MODEL } from "@/lib/aiModels";
import { getGenAIConfigStatus } from "@/lib/geminiClient";
import { AGENTS_INFO } from "@/lib/agents/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ models: [], agents: [] }, { status: 401 });
  }
  const status = getGenAIConfigStatus();
  return NextResponse.json(
    {
      models: availableModels(),
      agents: AGENTS_INFO,
      liveVoice: {
        supported: status.liveApiSupported,
        model: LIVE_VOICE_MODEL,
      },
      provider: status,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
