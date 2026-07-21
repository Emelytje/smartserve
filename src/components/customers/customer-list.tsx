"use client";

import { useEffect, useState } from "react";
import { Search, Loader2, Star } from "lucide-react";

type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  loyaltyPoints: number;
  visitCount: number;
  totalSpent: number;
};

export function CustomerList({ restaurantId }: { restaurantId: string }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(q?: string) {
    setLoading(true);
    const res = await fetch(
      `/api/restaurants/${restaurantId}/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`
    );
    const data = await res.json();
    setCustomers(data.customers ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-300" />
        <input
          className="input-field pl-9"
          placeholder="Zoek op naam of e-mailadres..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(query)}
        />
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-brand-300">
          <Loader2 className="animate-spin" />
        </div>
      ) : (
        <div className="card divide-y divide-brand-50 dark:divide-brand-800">
          {customers.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium text-brand-800 dark:text-white">{c.name}</p>
                <p className="text-xs text-brand-400">
                  {c.email} {c.phone && `· ${c.phone}`}
                </p>
              </div>
              <div className="flex items-center gap-4 text-right">
                <div>
                  <p className="text-xs text-brand-400">{c.visitCount} bezoeken</p>
                  <p className="text-sm font-medium text-brand-800 dark:text-white">
                    €{c.totalSpent.toFixed(2)}
                  </p>
                </div>
                <span className="flex items-center gap-1 text-xs font-medium text-accent">
                  <Star size={12} fill="currentColor" /> {c.loyaltyPoints}
                </span>
              </div>
            </div>
          ))}
          {customers.length === 0 && (
            <p className="py-6 text-center text-sm text-brand-300">Geen klanten gevonden.</p>
          )}
        </div>
      )}
    </div>
  );
}
