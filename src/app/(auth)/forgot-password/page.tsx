"use client";

import { useState } from "react";
import Link from "next/link";
import { UtensilsCrossed, Loader2, MailCheck } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    setSubmitted(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 dark:bg-surface-dark">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-xl font-semibold text-brand-800 dark:text-white">
            Wachtwoord vergeten
          </h1>
        </div>

        {submitted ? (
          <div className="card flex flex-col items-center gap-3 text-center">
            <MailCheck className="text-success" size={32} />
            <p className="text-sm text-brand-600 dark:text-brand-100">
              Indien dit e-mailadres bij ons bekend is, ontvang je zo een link om je
              wachtwoord te resetten.
            </p>
            <Link href="/login" className="btn-secondary mt-2">
              Terug naar inloggen
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card space-y-4">
            <p className="text-sm text-brand-500">
              Vul je e-mailadres in en we sturen je een link om je wachtwoord opnieuw in
              te stellen.
            </p>
            <input
              type="email"
              required
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jij@restaurant.be"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading && <Loader2 size={16} className="animate-spin" />}
              Verstuur resetlink
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
