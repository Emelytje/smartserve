"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { UtensilsCrossed, Loader2, CheckCircle2 } from "lucide-react";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setDone(true);
      setTimeout(() => router.push("/login"), 2000);
    } else {
      setError(data.error ?? "Er ging iets mis");
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
          <UtensilsCrossed size={24} />
        </div>
        <h1 className="text-xl font-semibold text-brand-800 dark:text-white">
          Nieuw wachtwoord instellen
        </h1>
      </div>

      {done ? (
        <div className="card flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="text-success" size={32} />
          <p className="text-sm text-brand-600 dark:text-brand-100">
            Je wachtwoord is gewijzigd. Je wordt doorgestuurd naar de inlogpagina...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card space-y-4">
          {error && (
            <div className="rounded-xl bg-warning-light px-4 py-3 text-sm text-warning">
              {error}
            </div>
          )}
          <input
            type="password"
            required
            minLength={8}
            className="input-field"
            placeholder="Nieuw wachtwoord (min. 8 tekens)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Wachtwoord opslaan
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-brand-400">
        <Link href="/login" className="text-accent hover:underline">
          Terug naar inloggen
        </Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 dark:bg-surface-dark">
      <Suspense fallback={<Loader2 className="animate-spin text-brand-300" />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
