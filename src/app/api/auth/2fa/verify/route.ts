import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/totp";

const verifySchema = z.object({ code: z.string().length(6) });

// POST: bevestigt de eerste TOTP-code en activeert 2FA definitief
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Voer een geldige 6-cijferige code in" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: (session.user as any).id } });
  if (!user?.twoFactorSecret) {
    return NextResponse.json({ error: "Start eerst de 2FA-setup" }, { status: 400 });
  }

  if (!verifyTotpCode(user.twoFactorSecret, parsed.data.code)) {
    return NextResponse.json({ error: "Ongeldige code, probeer opnieuw" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: true },
  });

  return NextResponse.json({ message: "2FA succesvol geactiveerd" });
}

// DELETE: 2FA uitschakelen
export async function DELETE() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: (session.user as any).id },
    data: { twoFactorEnabled: false, twoFactorSecret: null },
  });

  return NextResponse.json({ message: "2FA uitgeschakeld" });
}
