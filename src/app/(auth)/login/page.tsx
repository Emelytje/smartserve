"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { UtensilsCrossed, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      twoFactorCode: twoFactorCode || undefined,
      redirect: false,
    });

    setLoading(false);

    if (result?.error === "TWO_FACTOR_REQUIRED") {
      setNeedsTwoFactor(true);
      return;
    }
    if (result?.error) {
      setError("Ongeldig e-mailadres of wachtwoord.");
      return;
    }
    router.push("/select-restaurant");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 dark:bg-surface-dark">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-xl font-semibold text-brand-800 dark:text-white">
            SmartServe AI
          </h1>
          <p className="text-sm text-brand-400">Log in op je restaurantplatform</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          {error && (
            <div className="rounded-xl bg-warning-light px-4 py-3 text-sm text-warning">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
              E-mailadres
            </label>
            <input
              type="email"
              required
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jij@restaurant.be"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
              Wachtwoord
            </label>
            <input
              type="password"
              required
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {needsTwoFactor && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
                Verificatiecode (2FA)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                className="input-field"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="123456"
              />
            </div>
          )}

          <div className="flex items-center justify-between text-sm">
            <Link href="/forgot-password" className="text-accent hover:underline">
              Wachtwoord vergeten?
            </Link>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Inloggen
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-brand-400">
          Nog geen account?{" "}
          <Link href="/register" className="text-accent hover:underline">
            Registreer je restaurant
          </Link>
        </p>
      </div>
    </div>
  );
}
