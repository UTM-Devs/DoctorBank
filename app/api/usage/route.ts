import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import prisma from "@/lib/db";
import { authOptions } from "../auth/[...nextauth]/route";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const chatId = new URL(req.url).searchParams.get("id");
    let messagesUsed = 0;
    if (chatId) {
      const application = await prisma.application.findFirst({
        where: { id: chatId, userId: user.id },
        select: { chatHistory: true },
      });
      if (application && Array.isArray(application.chatHistory)) {
        messagesUsed = application.chatHistory.filter(
          (m: unknown) => !!m && typeof m === "object" && (m as { role?: unknown }).role === "user"
        ).length;
      }
    }

    return NextResponse.json(
      {
        plan: "GEMINI_STUDIO",
        chatsUsed: user.chatsStarted,
        messagesUsed,
        unlimited: true,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET usage error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
