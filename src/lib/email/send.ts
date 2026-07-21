import { Resend } from "resend";

/**
 * Centrale e-mailservice. Zonder RESEND_API_KEY loggen mails naar de console
 * (handig tijdens development) in plaats van te falen — zo blijft de rest
 * van de app (registratie, reservaties) altijd werken, ook zonder mail-setup.
 */

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.EMAIL_FROM ?? "SmartServe AI <noreply@smartserve.demo>";

async function send(to: string, subject: string, html: string) {
  if (!resend) {
    console.log(`[e-mail niet verstuurd — RESEND_API_KEY ontbreekt]\nAan: ${to}\nOnderwerp: ${subject}\n${html}`);
    return { sent: false };
  }
  await resend.emails.send({ from: FROM, to, subject, html });
  return { sent: true };
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${token}`;
  return send(
    email,
    "Wachtwoord resetten — SmartServe AI",
    `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #0B2545;">Wachtwoord resetten</h2>
      <p>Klik op onderstaande link om je wachtwoord opnieuw in te stellen. Deze link is 1 uur geldig.</p>
      <a href="${resetUrl}" style="display:inline-block;background:#0B2545;color:white;padding:12px 20px;border-radius:10px;text-decoration:none;margin-top:12px;">Wachtwoord resetten</a>
      <p style="color:#8ba3c7;font-size:12px;margin-top:20px;">Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren.</p>
    </div>
    `
  );
}

export async function sendReservationConfirmationEmail(params: {
  email: string;
  guestName: string;
  restaurantName: string;
  startTime: Date;
  partySize: number;
  status: "CONFIRMED" | "WAITLIST";
}) {
  const { email, guestName, restaurantName, startTime, partySize, status } = params;
  const formattedDate = startTime.toLocaleString("nl-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  const subject =
    status === "CONFIRMED"
      ? `Reservatie bevestigd bij ${restaurantName}`
      : `Je staat op de wachtlijst bij ${restaurantName}`;

  return send(
    email,
    subject,
    `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #0B2545;">Hallo ${guestName},</h2>
      <p>${
        status === "CONFIRMED"
          ? `Je reservatie bij <strong>${restaurantName}</strong> is bevestigd.`
          : `${restaurantName} zit momenteel vol op dit tijdstip — je staat op de wachtlijst en we nemen contact op zodra er plaats vrijkomt.`
      }</p>
      <table style="margin-top:16px;color:#0B2545;">
        <tr><td style="padding:4px 12px 4px 0;color:#8ba3c7;">Datum</td><td>${formattedDate}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#8ba3c7;">Aantal personen</td><td>${partySize}</td></tr>
      </table>
    </div>
    `
  );
}

export async function sendStaffInviteEmail(params: {
  email: string;
  name: string;
  restaurantName: string;
  temporaryPassword: string;
}) {
  const { email, name, restaurantName, temporaryPassword } = params;
  return send(
    email,
    `Je bent uitgenodigd bij ${restaurantName} op SmartServe AI`,
    `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #0B2545;">Welkom, ${name}!</h2>
      <p>Je bent toegevoegd als medewerker bij <strong>${restaurantName}</strong> op SmartServe AI.</p>
      <p>Log in met dit tijdelijke wachtwoord en wijzig het meteen na je eerste login:</p>
      <p style="font-family: monospace; background:#EEF2F8; padding:10px 14px; border-radius:8px; display:inline-block;">${temporaryPassword}</p>
      <a href="${process.env.NEXTAUTH_URL}/login" style="display:inline-block;background:#0B2545;color:white;padding:12px 20px;border-radius:10px;text-decoration:none;margin-top:16px;">Inloggen</a>
    </div>
    `
  );
}
