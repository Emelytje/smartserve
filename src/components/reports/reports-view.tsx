"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Download, Loader2, Euro, Receipt, TrendingUp, ShoppingBag } from "lucide-react";

type ReportData = {
  revenue: number;
  vatCollected: number;
  discountGiven: number;
  tipsCollected: number;
  orderCount: number;
  avgOrderValue: number;
  topProducts: { name: string; quantity: number; revenue: number }[];
};

const PERIODS = [
  { value: "day", label: "Dag" },
  { value: "week", label: "Week" },
  { value: "month", label: "Maand" },
  { value: "year", label: "Jaar" },
];

export function ReportsView({ restaurantId }: { restaurantId: string }) {
  const [period, setPeriod] = useState("month");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/restaurants/${restaurantId}/reports?period=${period}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, [restaurantId, period]);

  function exportCsv() {
    window.open(
      `/api/restaurants/${restaurantId}/reports?period=${period}&format=csv`,
      "_blank"
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={clsx(
                "rounded-xl px-4 py-2 text-sm font-medium transition",
                period === p.value
                  ? "bg-brand text-white"
                  : "bg-white text-brand-500 hover:bg-brand-50 dark:bg-surface-darkSubtle dark:text-brand-200"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button onClick={exportCsv} className="btn-secondary">
          <Download size={16} /> Exporteer CSV
        </button>
      </div>

      {loading || !data ? (
        <div className="flex h-40 items-center justify-center text-brand-300">
          <Loader2 className="animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="card">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
                <Euro size={16} />
              </div>
              <p className="text-xs text-brand-400">Omzet</p>
              <p className="text-xl font-semibold text-brand-800 dark:text-white">
                €{data.revenue.toFixed(2)}
              </p>
            </div>
            <div className="card">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
                <Receipt size={16} />
              </div>
              <p className="text-xs text-brand-400">BTW geïnd</p>
              <p className="text-xl font-semibold text-brand-800 dark:text-white">
                €{data.vatCollected.toFixed(2)}
              </p>
            </div>
            <div className="card">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
                <ShoppingBag size={16} />
              </div>
              <p className="text-xs text-brand-400">Bestellingen</p>
              <p className="text-xl font-semibold text-brand-800 dark:text-white">
                {data.orderCount}
              </p>
            </div>
            <div className="card">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
                <TrendingUp size={16} />
              </div>
              <p className="text-xs text-brand-400">Gem. bestelwaarde</p>
              <p className="text-xl font-semibold text-brand-800 dark:text-white">
                €{data.avgOrderValue.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="card">
            <h3 className="mb-4 text-sm font-semibold text-brand-700 dark:text-brand-100">
              Best verkopende producten
            </h3>
            {data.topProducts.length === 0 ? (
              <p className="text-sm text-brand-300">Geen verkoopdata voor deze periode.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-brand-400">
                    <th className="pb-2 font-medium">Product</th>
                    <th className="pb-2 font-medium">Aantal</th>
                    <th className="pb-2 text-right font-medium">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-50 dark:divide-brand-800">
                  {data.topProducts.map((p) => (
                    <tr key={p.name}>
                      <td className="py-2 text-brand-800 dark:text-white">{p.name}</td>
                      <td className="py-2 text-brand-500">{p.quantity}x</td>
                      <td className="py-2 text-right font-medium text-brand-800 dark:text-white">
                        €{p.revenue.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
