"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Plus, X, Loader2 } from "lucide-react";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  vatRate: string;
  type: "FOOD" | "DRINK" | "DESSERT";
  allergens: string[];
  isAvailable: boolean;
};
type MenuCategory = { id: string; name: string; items: MenuItem[] };

export function MenuManager({ restaurantId }: { restaurantId: string }) {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    categoryId: "",
    name: "",
    price: "",
    vatRate: "21",
    type: "FOOD" as const,
    allergens: "",
  });

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/restaurants/${restaurantId}/menu`);
    const data = await res.json();
    setCategories(data.categories ?? []);
    if (data.categories?.[0]) {
      setForm((f) => ({ ...f, categoryId: f.categoryId || data.categories[0].id }));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch(`/api/restaurants/${restaurantId}/menu`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: form.categoryId,
        name: form.name,
        price: Number(form.price),
        vatRate: Number(form.vatRate),
        type: form.type,
        allergens: form.allergens
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setShowForm(false);
      setForm((f) => ({ ...f, name: "", price: "", allergens: "" }));
      load();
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
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Nieuw item
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
              Nieuw menu-item
            </h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X size={16} className="text-brand-400" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              className="input-field col-span-2"
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Naam gerecht"
              className="input-field col-span-2"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder="Prijs (€)"
              className="input-field"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
            <select
              className="input-field"
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as any }))}
            >
              <option value="FOOD">Eten</option>
              <option value="DRINK">Drank</option>
              <option value="DESSERT">Dessert</option>
            </select>
            <input
              placeholder="BTW %"
              type="number"
              className="input-field"
              value={form.vatRate}
              onChange={(e) => setForm((f) => ({ ...f, vatRate: e.target.value }))}
            />
            <input
              placeholder="Allergenen (komma-gescheiden)"
              className="input-field"
              value={form.allergens}
              onChange={(e) => setForm((f) => ({ ...f, allergens: e.target.value }))}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Item toevoegen
          </button>
        </form>
      )}

      {categories.map((cat) => (
        <div key={cat.id} className="card">
          <h3 className="mb-3 text-sm font-semibold text-brand-700 dark:text-brand-100">
            {cat.name}
          </h3>
          <div className="divide-y divide-brand-50 dark:divide-brand-800">
            {cat.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium text-brand-800 dark:text-white">
                    {item.name}
                  </p>
                  {item.allergens.length > 0 && (
                    <p className="text-xs text-brand-400">{item.allergens.join(", ")}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={clsx(
                      item.isAvailable ? "badge-success" : "badge-warning"
                    )}
                  >
                    {item.isAvailable ? "Beschikbaar" : "Niet beschikbaar"}
                  </span>
                  <span className="text-sm font-medium text-brand-800 dark:text-white">
                    €{Number(item.price).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
            {cat.items.length === 0 && (
              <p className="py-3 text-sm text-brand-300">Geen items in deze categorie.</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
