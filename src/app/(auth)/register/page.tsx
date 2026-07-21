"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UtensilsCrossed, Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    ownerName: "",
    email: "",
    password: "",
    organizationName: "",
    restaurantName: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Er ging iets mis bij het registreren.");
      return;
    }

    router.push("/login?registered=1");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 py-12 dark:bg-surface-dark">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-xl font-semibold text-brand-800 dark:text-white">
            Start je gratis proefperiode
          </h1>
          <p className="text-sm text-brand-400">14 dagen gratis, geen creditcard nodig</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          {error && (
            <div className="rounded-xl bg-warning-light px-4 py-3 text-sm text-warning">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
              Jouw naam
            </label>
            <input
              required
              className="input-field"
              value={form.ownerName}
              onChange={(e) => update("ownerName", e.target.value)}
              placeholder="Sophie Janssens"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
              Bedrijfsnaam (organisatie)
            </label>
            <input
              required
              className="input-field"
              value={form.organizationName}
              onChange={(e) => update("organizationName", e.target.value)}
              placeholder="Janssens Horeca Group"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
              Naam van je restaurant
            </label>
            <input
              required
              className="input-field"
              value={form.restaurantName}
              onChange={(e) => update("restaurantName", e.target.value)}
              placeholder="Bistro De Gouden Lepel"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-700 dark:text-brand-100">
              E-mailadres
            </label>
            <input
              type="email"
              required
              className="input-field"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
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
              minLength={8}
              className="input-field"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              placeholder="Minstens 8 tekens"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Account aanmaken
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-brand-400">
          Heb je al een account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Log hier in
          </Link>
        </p>
      </div>
    </div>
  );
}
