import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import prisma from "@/lib/db";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const savedChats = await prisma.application.count({ where: { userId: user.id } });

    return NextResponse.json(
      {
        name: user.name ?? session.user?.name ?? null,
        email: user.email,
        image: user.image ?? session.user?.image ?? null,
        memberSince: user.createdAt,
        chatsStarted: user.chatsStarted,
        savedChats,
      },
      { headers: noStore }
    );
  } catch (error) {
    console.error("GET settings/account error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.email) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const typed = typeof body?.confirmEmail === "string" ? body.confirmEmail.trim().toLowerCase() : "";
    if (typed !== user.email.toLowerCase()) {
      return NextResponse.json({ error: "The email you typed doesn't match your account." }, { status: 400 });
    }

    await prisma.user.delete({ where: { id: user.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE settings/account error:", error);
    return NextResponse.json({ error: "Could not delete your profile. Please try again." }, { status: 500 });
  }
}
