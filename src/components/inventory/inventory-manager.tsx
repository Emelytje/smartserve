"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Plus, X, Loader2, AlertTriangle, PackagePlus, PackageMinus } from "lucide-react";

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  currentStock: string;
  minimumStock: string;
  isLowStock: boolean;
  isExpiringSoon: boolean;
  supplier: { name: string } | null;
};

export function InventoryManager({ restaurantId }: { restaurantId: string }) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", unit: "kg", currentStock: "0", minimumStock: "0" });

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/restaurants/${restaurantId}/inventory`);
    const data = await res.json();
    setIngredients(data.ingredients ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch(`/api/restaurants/${restaurantId}/inventory`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        unit: form.unit,
        currentStock: Number(form.currentStock),
        minimumStock: Number(form.minimumStock),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setShowForm(false);
      setForm({ name: "", unit: "kg", currentStock: "0", minimumStock: "0" });
      load();
    }
  }

  async function adjustStock(ingredientId: string, delta: number) {
    await fetch(`/api/restaurants/${restaurantId}/inventory`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredientId, delta }),
    });
    load();
  }

  const lowStockCount = ingredients.filter((i) => i.isLowStock).length;

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center text-brand-300">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {lowStockCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl bg-warning-light px-4 py-3 text-sm text-warning">
          <AlertTriangle size={16} />
          {lowStockCount} ingrediënt{lowStockCount > 1 ? "en" : ""} onder minimumvoorraad
        </div>
      )}

      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} /> Ingrediënt toevoegen
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
              Nieuw ingrediënt
            </h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X size={16} className="text-brand-400" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Naam"
              className="input-field col-span-2"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <select
              className="input-field"
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            >
              <option value="kg">kg</option>
              <option value="l">liter</option>
              <option value="stuk">stuk</option>
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Huidige voorraad"
              className="input-field"
              value={form.currentStock}
              onChange={(e) => setForm((f) => ({ ...f, currentStock: e.target.value }))}
            />
            <input
              type="number"
              step="0.01"
              placeholder="Minimum voorraad"
              className="input-field col-span-2"
              value={form.minimumStock}
              onChange={(e) => setForm((f) => ({ ...f, minimumStock: e.target.value }))}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Toevoegen
          </button>
        </form>
      )}

      <div className="card divide-y divide-brand-50 dark:divide-brand-800">
        {ingredients.map((ing) => (
          <div key={ing.id} className="flex items-center justify-between py-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium text-brand-800 dark:text-white">
                {ing.name}
                {ing.isLowStock && <span className="badge-warning">Laag</span>}
                {ing.isExpiringSoon && <span className="badge-warning">Vervalt binnenkort</span>}
              </p>
              <p className="text-xs text-brand-400">
                {Number(ing.currentStock).toFixed(2)} {ing.unit} · min. {Number(ing.minimumStock).toFixed(2)} {ing.unit}
                {ing.supplier && ` · ${ing.supplier.name}`}
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => adjustStock(ing.id, -1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-800 dark:text-white"
              >
                <PackageMinus size={14} />
              </button>
              <button
                onClick={() => adjustStock(ing.id, 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-800 dark:text-white"
              >
                <PackagePlus size={14} />
              </button>
            </div>
          </div>
        ))}
        {ingredients.length === 0 && (
          <p className="py-6 text-center text-sm text-brand-300">Nog geen ingrediënten toegevoegd.</p>
        )}
      </div>
    </div>
  );
}
