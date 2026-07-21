"use client";

import { useState, use } from "react";
import { UtensilsCrossed, Loader2, CheckCircle2 } from "lucide-react";

export default function PublicReservationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [form, setForm] = useState({
    guestName: "",
    guestEmail: "",
    guestPhone: "",
    partySize: 2,
    date: "",
    time: "19:00",
    areaPreference: "",
    specialRequests: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<"CONFIRMED" | "WAITLIST" | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const startTime = new Date(`${form.date}T${form.time}:00`).toISOString();

    const res = await fetch(`/api/public/${slug}/reservations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, startTime, source: "ONLINE" }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (res.ok) setDone(data.reservation.status);
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 dark:bg-surface-dark">
        <div className="card max-w-md text-center">
          <CheckCircle2 className="mx-auto mb-3 text-success" size={40} />
          <h1 className="text-lg font-semibold text-brand-800 dark:text-white">
            {done === "CONFIRMED" ? "Reservatie bevestigd!" : "Je staat op de wachtlijst"}
          </h1>
          <p className="mt-2 text-sm text-brand-400">
            {done === "CONFIRMED"
              ? "Je ontvangt een bevestigingsmail met alle details."
              : "We nemen contact met je op zodra er een tafel vrijkomt."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 py-12 dark:bg-surface-dark">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-xl font-semibold text-brand-800 dark:text-white">
            Reserveer een tafel
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-3">
          <input
            required
            placeholder="Naam"
            className="input-field"
            value={form.guestName}
            onChange={(e) => setForm((f) => ({ ...f, guestName: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="email"
              required
              placeholder="E-mailadres"
              className="input-field"
              value={form.guestEmail}
              onChange={(e) => setForm((f) => ({ ...f, guestEmail: e.target.value }))}
            />
            <input
              placeholder="Telefoon"
              className="input-field"
              value={form.guestPhone}
              onChange={(e) => setForm((f) => ({ ...f, guestPhone: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input
              type="date"
              required
              className="input-field"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
            <input
              type="time"
              required
              className="input-field"
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
            />
            <input
              type="number"
              min={1}
              required
              placeholder="Personen"
              className="input-field"
              value={form.partySize}
              onChange={(e) => setForm((f) => ({ ...f, partySize: Number(e.target.value) }))}
            />
          </div>
          <select
            className="input-field"
            value={form.areaPreference}
            onChange={(e) => setForm((f) => ({ ...f, areaPreference: e.target.value }))}
          >
            <option value="">Geen voorkeur</option>
            <option value="Binnen">Binnen</option>
            <option value="Terras">Terras</option>
            <option value="Buiten">Buiten</option>
          </select>
          <textarea
            placeholder="Speciale wensen (optioneel)"
            className="input-field"
            rows={2}
            value={form.specialRequests}
            onChange={(e) => setForm((f) => ({ ...f, specialRequests: e.target.value }))}
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Reservatie aanvragen
          </button>
        </form>
      </div>
    </div>
  );
}
