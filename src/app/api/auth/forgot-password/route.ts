import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email/send";

const forgotSchema = z.object({ email: z.string().email() });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Ongeldig e-mailadres" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    // Altijd hetzelfde antwoord teruggeven, ongeacht of het account bestaat
    // (voorkomt dat aanvallers e-mailadressen kunnen aftoetsen)
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 uur geldig

      await prisma.passwordResetToken.create({
        data: { email, token, expiresAt },
      });

      // Verstuur de resetlink via Resend (of log naar console zonder API-sleutel)
      await sendPasswordResetEmail(email, token);
    }

    return NextResponse.json({
      message:
        "Indien dit e-mailadres bij ons bekend is, ontvang je een link om je wachtwoord te resetten.",
    });
  } catch (error) {
    console.error("Fout bij wachtwoord vergeten:", error);
    return NextResponse.json({ error: "Er ging iets mis" }, { status: 500 });
  }
}
