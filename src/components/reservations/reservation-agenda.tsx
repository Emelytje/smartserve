"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Plus, Users, Clock, X, Loader2 } from "lucide-react";

type Reservation = {
  id: string;
  guestName: string;
  guestPhone: string | null;
  partySize: number;
  startTime: string;
  status: string;
  table: { label: string; seats: number } | null;
};

const STATUS_STYLES: Record<string, string> = {
  CONFIRMED: "badge-success",
  PENDING: "badge-neutral",
  WAITLIST: "badge-warning",
  SEATED: "badge-success",
  CANCELED: "badge-warning",
  NO_SHOW: "badge-warning",
};

const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Bevestigd",
  PENDING: "In afwachting",
  WAITLIST: "Wachtlijst",
  SEATED: "Aan tafel",
  CANCELED: "Geannuleerd",
  NO_SHOW: "No-show",
};

export function ReservationAgenda({ restaurantId }: { restaurantId: string }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    guestName: "",
    guestPhone: "",
    partySize: 2,
    time: "19:00",
    areaPreference: "",
  });
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/restaurants/${restaurantId}/reservations?date=${date}`);
    const data = await res.json();
    setReservations(data.reservations ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  async function createReservation(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const startTime = new Date(`${date}T${form.time}:00`).toISOString();
    const res = await fetch(`/api/restaurants/${restaurantId}/reservations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: form.guestName,
        guestPhone: form.guestPhone || undefined,
        partySize: form.partySize,
        startTime,
        areaPreference: form.areaPreference || undefined,
        source: "PHONE",
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setShowForm(false);
      setForm({ guestName: "", guestPhone: "", partySize: 2, time: "19:00", areaPreference: "" });
      load();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="input-field w-auto"
        />
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Nieuwe reservatie
        </button>
      </div>

      {showForm && (
        <form onSubmit={createReservation} className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
              Nieuwe reservatie (telefonisch)
            </h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X size={16} className="text-brand-400" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Naam gast"
              className="input-field col-span-2"
              value={form.guestName}
              onChange={(e) => setForm((f) => ({ ...f, guestName: e.target.value }))}
            />
            <input
              placeholder="Telefoonnummer"
              className="input-field"
              value={form.guestPhone}
              onChange={(e) => setForm((f) => ({ ...f, guestPhone: e.target.value }))}
            />
            <input
              type="number"
              min={1}
              placeholder="Aantal personen"
              className="input-field"
              value={form.partySize}
              onChange={(e) => setForm((f) => ({ ...f, partySize: Number(e.target.value) }))}
            />
            <input
              type="time"
              className="input-field"
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
            />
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
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Reservatie bevestigen
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center text-brand-300">
          <Loader2 className="animate-spin" />
        </div>
      ) : reservations.length === 0 ? (
        <p className="py-10 text-center text-sm text-brand-300">
          Geen reservaties op deze dag.
        </p>
      ) : (
        <div className="card divide-y divide-brand-50 dark:divide-brand-800">
          {reservations.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-xs font-semibold text-brand-600 dark:bg-brand-800 dark:text-white">
                  <Clock size={14} />
                </span>
                <div>
                  <p className="text-sm font-medium text-brand-800 dark:text-white">
                    {new Date(r.startTime).toLocaleTimeString("nl-BE", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    — {r.guestName}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-brand-400">
                    <Users size={11} /> {r.partySize} pers.
                    {r.table && ` · Tafel ${r.table.label}`}
                  </p>
                </div>
              </div>
              <span className={clsx(STATUS_STYLES[r.status])}>{STATUS_LABELS[r.status]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
