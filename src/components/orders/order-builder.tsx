"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Minus, Send, Trash2, Loader2 } from "lucide-react";
import clsx from "clsx";

type MenuItem = {
  id: string;
  name: string;
  price: string;
  type: "FOOD" | "DRINK" | "DESSERT";
  isAvailable: boolean;
};
type MenuCategory = { id: string; name: string; items: MenuItem[] };

type CartLine = {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
};

export function OrderBuilder({ restaurantId, slug }: { restaurantId: string; slug: string }) {
  const searchParams = useSearchParams();
  const tableId = searchParams.get("table") ?? undefined;

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/restaurants/${restaurantId}/menu`)
      .then((r) => r.json())
      .then((data) => {
        setCategories(data.categories ?? []);
        setActiveCategory(data.categories?.[0]?.id ?? null);
        setLoading(false);
      });
  }, [restaurantId]);

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((l) => l.menuItemId === item.id);
      if (existing) {
        return prev.map((l) =>
          l.menuItemId === item.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { menuItemId: item.id, name: item.name, price: Number(item.price), quantity: 1 }];
    });
  }

  function updateQuantity(menuItemId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => (l.menuItemId === menuItemId ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0)
    );
  }

  function removeLine(menuItemId: string) {
    setCart((prev) => prev.filter((l) => l.menuItemId !== menuItemId));
  }

  const total = cart.reduce((sum, l) => sum + l.price * l.quantity, 0);

  async function submitOrder() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setMessage(null);

    const res = await fetch(`/api/restaurants/${restaurantId}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tableId,
        type: tableId ? "DINE_IN" : "TAKEAWAY",
        items: cart.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity })),
      }),
    });

    setSubmitting(false);

    if (res.ok) {
      const data = await res.json();
      // Meteen doorsturen naar keuken/bar
      await fetch(`/api/restaurants/${restaurantId}/orders/${data.order.id}/send`, {
        method: "POST",
      });
      setCart([]);
      setMessage("Bestelling verstuurd naar keuken/bar ✓");
    } else {
      setMessage("Er ging iets mis bij het versturen van de bestelling.");
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-brand-300">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={clsx(
                "shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition",
                activeCategory === cat.id
                  ? "bg-brand text-white"
                  : "bg-white text-brand-500 hover:bg-brand-50 dark:bg-surface-darkSubtle dark:text-brand-200"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories
            .find((c) => c.id === activeCategory)
            ?.items.map((item) => (
              <button
                key={item.id}
                disabled={!item.isAvailable}
                onClick={() => addToCart(item)}
                className="card flex flex-col items-start gap-1 text-left transition hover:shadow-card-hover disabled:opacity-40"
              >
                <span className="text-sm font-medium text-brand-800 dark:text-white">
                  {item.name}
                </span>
                <span className="text-sm text-accent">€{Number(item.price).toFixed(2)}</span>
              </button>
            ))}
        </div>
      </div>

      <div className="card flex h-fit flex-col gap-4">
        <h3 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
          {tableId ? "Bestelling voor tafel" : "Afhaalbestelling"}
        </h3>

        {cart.length === 0 ? (
          <p className="py-8 text-center text-sm text-brand-300">Nog geen items toegevoegd</p>
        ) : (
          <ul className="space-y-3">
            {cart.map((line) => (
              <li key={line.menuItemId} className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <p className="text-sm font-medium text-brand-800 dark:text-white">{line.name}</p>
                  <p className="text-xs text-brand-400">€{line.price.toFixed(2)} / stuk</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateQuantity(line.menuItemId, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-800 dark:text-white"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="w-5 text-center text-sm font-medium">{line.quantity}</span>
                  <button
                    onClick={() => updateQuantity(line.menuItemId, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-800 dark:text-white"
                  >
                    <Plus size={13} />
                  </button>
                  <button
                    onClick={() => removeLine(line.menuItemId)}
                    className="ml-1 text-brand-300 hover:text-warning"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="border-t border-brand-100 pt-3 dark:border-brand-800">
          <div className="flex justify-between text-sm font-semibold text-brand-800 dark:text-white">
            <span>Totaal (incl. BTW)</span>
            <span>€{total.toFixed(2)}</span>
          </div>
        </div>

        {message && (
          <p
            className={clsx(
              "rounded-lg px-3 py-2 text-xs",
              message.includes("✓") ? "bg-success-light text-success" : "bg-warning-light text-warning"
            )}
          >
            {message}
          </p>
        )}

        <button
          onClick={submitOrder}
          disabled={cart.length === 0 || submitting}
          className="btn-primary w-full"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          Versturen naar keuken/bar
        </button>
      </div>
    </div>
  );
}
