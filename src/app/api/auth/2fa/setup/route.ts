import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateTotpSecret, buildTotpUri } from "@/lib/totp";

// POST: genereert een nieuw TOTP-secret voor de ingelogde gebruiker (nog niet
// geactiveerd — dat gebeurt pas na een geldige code via /api/auth/2fa/verify)
export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  }

  const secret = generateTotpSecret();
  await prisma.user.update({
    where: { id: (session.user as any).id },
    data: { twoFactorSecret: secret }, // twoFactorEnabled blijft false tot bevestigd
  });

  const uri = buildTotpUri(secret, session.user.email ?? "gebruiker");
  return NextResponse.json({ secret, uri });
}
