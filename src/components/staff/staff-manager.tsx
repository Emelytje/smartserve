"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Plus, X, Loader2, Circle } from "lucide-react";

type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  isClockedIn: boolean;
};

const ROLE_LABELS: Record<string, string> = {
  OWNER: "Eigenaar",
  MANAGER: "Manager",
  STAFF: "Personeel",
  KITCHEN: "Keuken",
  BAR: "Bar",
  ACCOUNTING: "Boekhouding",
};

export function StaffManager({ restaurantId }: { restaurantId: string }) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "STAFF" });

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/restaurants/${restaurantId}/staff`);
    const data = await res.json();
    setStaff(data.staff ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);
    const res = await fetch(`/api/restaurants/${restaurantId}/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSubmitting(false);
    if (res.ok) {
      setResult(
        data.temporaryPassword
          ? `Toegevoegd! Tijdelijk wachtwoord: ${data.temporaryPassword}`
          : "Medewerker toegevoegd."
      );
      setForm({ name: "", email: "", role: "STAFF" });
      load();
    } else {
      setResult(data.error ?? "Er ging iets mis.");
    }
  }

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center text-brand-300">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Medewerker toevoegen
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
              Nieuwe medewerker
            </h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X size={16} className="text-brand-400" />
            </button>
          </div>
          {result && (
            <p className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-600 dark:bg-brand-800 dark:text-brand-100">
              {result}
            </p>
          )}
          <input
            required
            placeholder="Naam"
            className="input-field"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <input
            required
            type="email"
            placeholder="E-mailadres"
            className="input-field"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <select
            className="input-field"
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
          >
            <option value="MANAGER">Manager</option>
            <option value="STAFF">Personeel</option>
            <option value="KITCHEN">Keuken</option>
            <option value="BAR">Bar</option>
            <option value="ACCOUNTING">Boekhouding</option>
          </select>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Toevoegen
          </button>
        </form>
      )}

      <div className="card divide-y divide-brand-50 dark:divide-brand-800">
        {staff.map((s) => (
          <div key={s.id} className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-brand-800 dark:text-white">{s.name}</p>
              <p className="text-xs text-brand-400">{s.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={clsx(
                  "flex items-center gap-1 text-xs",
                  s.isClockedIn ? "text-success" : "text-brand-300"
                )}
              >
                <Circle size={8} fill="currentColor" />
                {s.isClockedIn ? "Aan het werk" : "Niet geklokt"}
              </span>
              <span className="badge-neutral">{ROLE_LABELS[s.role]}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
