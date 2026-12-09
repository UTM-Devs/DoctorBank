import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { allModels, LIVE_VOICE_MODEL } from "@/lib/aiModels";
import { getGenAIConfigStatus } from "@/lib/geminiClient";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ models: [] }, { status: 401 });
  }
  return NextResponse.json(
    {
      models: allModels(),
      provider: getGenAIConfigStatus(),
      liveVoiceModel: LIVE_VOICE_MODEL,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
