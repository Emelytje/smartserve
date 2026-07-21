import crypto from "crypto";

/**
 * Eigen, dependency-vrije implementatie van TOTP (RFC 6238) — hetzelfde
 * algoritme dat Google Authenticator, Authy en 1Password gebruiken. Geen
 * externe package nodig (bv. 'otpauth'), enkel Node's ingebouwde 'crypto'.
 */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buffer: Buffer): string {
  let bits = "";
  for (const byte of buffer) bits += byte.toString(2).padStart(8, "0");
  let output = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    output += BASE32_ALPHABET[parseInt(bits.slice(i, i + 5), 2)];
  }
  return output;
}

function base32Decode(encoded: string): Buffer {
  const clean = encoded.toUpperCase().replace(/=+$/, "");
  let bits = "";
  for (const char of clean) {
    const val = BASE32_ALPHABET.indexOf(char);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

/** Genereert een nieuw willekeurig secret voor een gebruiker die 2FA activeert. */
export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

/** Bouwt de otpauth:// URI die als QR-code getoond wordt in authenticator-apps. */
export function buildTotpUri(secret: string, accountLabel: string): string {
  const issuer = encodeURIComponent("SmartServe AI");
  const label = encodeURIComponent(accountLabel);
  return `otpauth://totp/${issuer}:${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

function hotp(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigInt64BE(BigInt(counter));

  const hmac = crypto.createHmac("sha1", key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, "0");
}

/**
 * Verifieert een 6-cijferige code. Staat één stap (30s) marge toe in beide
 * richtingen om kloksynchronisatie-verschillen tussen server en telefoon op
 * te vangen.
 */
export function verifyTotpCode(secret: string, code: string): boolean {
  const counter = Math.floor(Date.now() / 1000 / 30);
  for (const drift of [-1, 0, 1]) {
    if (hotp(secret, counter + drift) === code.trim()) return true;
  }
  return false;
}
