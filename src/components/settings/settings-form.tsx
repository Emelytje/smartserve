"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Loader2, Save, CheckCircle2 } from "lucide-react";
import { TwoFactorSetup } from "@/components/settings/two-factor-setup";

const DAYS = ["Zondag", "Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag", "Zaterdag"];

type OpeningHour = { dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean };

export function SettingsForm({ restaurantId }: { restaurantId: string }) {
  const [tab, setTab] = useState<"general" | "hours" | "integrations" | "security">("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [general, setGeneral] = useState({
    name: "",
    address: "",
    city: "",
    postalCode: "",
    phone: "",
    email: "",
    vatNumber: "",
    defaultVatRate: 21,
  });
  const [hours, setHours] = useState<OpeningHour[]>(
    Array.from({ length: 7 }, (_, i) => ({
      dayOfWeek: i,
      openTime: "12:00",
      closeTime: "22:00",
      isClosed: false,
    }))
  );

  useEffect(() => {
    fetch(`/api/restaurants/${restaurantId}/settings`)
      .then((r) => r.json())
      .then((data) => {
        const r = data.restaurant;
        setGeneral({
          name: r.name ?? "",
          address: r.address ?? "",
          city: r.city ?? "",
          postalCode: r.postalCode ?? "",
          phone: r.phone ?? "",
          email: r.email ?? "",
          vatNumber: r.vatNumber ?? "",
          defaultVatRate: Number(r.defaultVatRate ?? 21),
        });
        if (r.openingHours?.length) {
          setHours(
            r.openingHours.map((h: any) => ({
              dayOfWeek: h.dayOfWeek,
              openTime: h.openTime,
              closeTime: h.closeTime,
              isClosed: h.isClosed,
            }))
          );
        }
        setLoading(false);
      });
  }, [restaurantId]);

  async function save() {
    setSaving(true);
    setSaved(false);
    const res = await fetch(`/api/restaurants/${restaurantId}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...general, openingHours: hours }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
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
      <div className="flex gap-2">
        {[
          { id: "general", label: "Restaurantgegevens" },
          { id: "hours", label: "Openingsuren" },
          { id: "integrations", label: "Integraties" },
          { id: "security", label: "Beveiliging" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={clsx(
              "rounded-xl px-4 py-2 text-sm font-medium transition",
              tab === t.id
                ? "bg-brand text-white"
                : "bg-white text-brand-500 hover:bg-brand-50 dark:bg-surface-darkSubtle dark:text-brand-200"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "general" && (
        <div className="card space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              className="input-field col-span-2"
              placeholder="Restaurantnaam"
              value={general.name}
              onChange={(e) => setGeneral((g) => ({ ...g, name: e.target.value }))}
            />
            <input
              className="input-field col-span-2"
              placeholder="Adres"
              value={general.address}
              onChange={(e) => setGeneral((g) => ({ ...g, address: e.target.value }))}
            />
            <input
              className="input-field"
              placeholder="Postcode"
              value={general.postalCode}
              onChange={(e) => setGeneral((g) => ({ ...g, postalCode: e.target.value }))}
            />
            <input
              className="input-field"
              placeholder="Stad"
              value={general.city}
              onChange={(e) => setGeneral((g) => ({ ...g, city: e.target.value }))}
            />
            <input
              className="input-field"
              placeholder="Telefoon"
              value={general.phone}
              onChange={(e) => setGeneral((g) => ({ ...g, phone: e.target.value }))}
            />
            <input
              className="input-field"
              placeholder="E-mailadres"
              value={general.email}
              onChange={(e) => setGeneral((g) => ({ ...g, email: e.target.value }))}
            />
            <input
              className="input-field"
              placeholder="BTW-nummer"
              value={general.vatNumber}
              onChange={(e) => setGeneral((g) => ({ ...g, vatNumber: e.target.value }))}
            />
            <input
              type="number"
              className="input-field"
              placeholder="Standaard BTW %"
              value={general.defaultVatRate}
              onChange={(e) =>
                setGeneral((g) => ({ ...g, defaultVatRate: Number(e.target.value) }))
              }
            />
          </div>
        </div>
      )}

      {tab === "hours" && (
        <div className="card space-y-2">
          {hours
            .slice()
            .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
            .map((h) => (
              <div key={h.dayOfWeek} className="flex items-center gap-3 py-1.5">
                <span className="w-24 text-sm text-brand-600 dark:text-brand-100">
                  {DAYS[h.dayOfWeek]}
                </span>
                <label className="flex items-center gap-1.5 text-xs text-brand-400">
                  <input
                    type="checkbox"
                    checked={h.isClosed}
                    onChange={(e) =>
                      setHours((prev) =>
                        prev.map((x) =>
                          x.dayOfWeek === h.dayOfWeek
                            ? { ...x, isClosed: e.target.checked }
                            : x
                        )
                      )
                    }
                  />
                  Gesloten
                </label>
                {!h.isClosed && (
                  <>
                    <input
                      type="time"
                      className="input-field w-32"
                      value={h.openTime}
                      onChange={(e) =>
                        setHours((prev) =>
                          prev.map((x) =>
                            x.dayOfWeek === h.dayOfWeek ? { ...x, openTime: e.target.value } : x
                          )
                        )
                      }
                    />
                    <span className="text-brand-300">tot</span>
                    <input
                      type="time"
                      className="input-field w-32"
                      value={h.closeTime}
                      onChange={(e) =>
                        setHours((prev) =>
                          prev.map((x) =>
                            x.dayOfWeek === h.dayOfWeek ? { ...x, closeTime: e.target.value } : x
                          )
                        )
                      }
                    />
                  </>
                )}
              </div>
            ))}
        </div>
      )}

      {tab === "integrations" && (
        <div className="card space-y-4">
          <p className="text-sm text-brand-400">
            Koppel externe diensten. Deze integraties zijn voorbereid en worden actief
            zodra je de API-sleutel van de provider invult.
          </p>
          {[
            { name: "Betalingsprovider (Mollie)", status: "Niet gekoppeld" },
            { name: "E-mail (Resend)", status: "Niet gekoppeld" },
            { name: "SMS-provider", status: "Niet gekoppeld" },
            { name: "Boekhoudpakket (Exact/Yuki)", status: "Niet gekoppeld" },
            { name: "Keukenprinter", status: "Niet gekoppeld" },
          ].map((i) => (
            <div key={i.name} className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3 dark:bg-brand-800">
              <span className="text-sm text-brand-700 dark:text-brand-100">{i.name}</span>
              <span className="badge-neutral">{i.status}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "security" && <TwoFactorSetup initiallyEnabled={false} />}

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Wijzigingen opslaan
        </button>
        {saved && (
          <span className="flex items-center gap-1 text-sm text-success">
            <CheckCircle2 size={16} /> Opgeslagen
          </span>
        )}
      </div>
    </div>
  );
}
