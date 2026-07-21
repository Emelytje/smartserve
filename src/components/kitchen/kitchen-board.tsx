"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import clsx from "clsx";
import { Clock, ChefHat, CheckCircle2, Wifi, WifiOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

type KitchenItem = {
  id: string;
  quantity: number;
  notes: string | null;
  status: "NEW" | "IN_PREPARATION" | "READY" | "SERVED" | "CANCELED";
  sentAt: string;
  menuItem: { name: string; type: string };
  order: { orderNumber: number; table: { label: string } | null; type: string };
};

const STATUS_FLOW: Record<string, "IN_PREPARATION" | "READY" | "SERVED"> = {
  NEW: "IN_PREPARATION",
  IN_PREPARATION: "READY",
  READY: "SERVED",
};

const STATUS_LABEL: Record<string, string> = {
  NEW: "Nieuw",
  IN_PREPARATION: "In bereiding",
  READY: "Klaar",
};

const ACTION_LABEL: Record<string, string> = {
  NEW: "Start bereiding",
  IN_PREPARATION: "Markeer klaar",
  READY: "Markeer geserveerd",
};

export function KitchenBoard({
  restaurantId,
  station,
}: {
  restaurantId: string;
  station?: "KITCHEN" | "BAR";
}) {
  const [items, setItems] = useState<KitchenItem[]>([]);
  const [now, setNow] = useState(Date.now());
  const [isRealtime, setIsRealtime] = useState(false);
  const supabaseRef = useRef(createSupabaseBrowserClient());

  const fetchItems = useCallback(async () => {
    const qs = station ? `?station=${station}` : "";
    const res = await fetch(`/api/restaurants/${restaurantId}/kitchen${qs}`);
    const data = await res.json();
    setItems(data.items ?? []);
  }, [restaurantId, station]);

  useEffect(() => {
    fetchItems();
    const clock = setInterval(() => setNow(Date.now()), 1000);

    const supabase = supabaseRef.current;

    if (supabase) {
      // Realtime-modus: luister rechtstreeks naar wijzigingen in order_items.
      // Vereist dat de tabel is toegevoegd aan de Supabase Realtime-publicatie
      // (zie README — sectie "Realtime activeren").
      setIsRealtime(true);
      const channel = supabase
        .channel(`kitchen-${restaurantId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "order_items" },
          () => fetchItems()
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "orders" },
          () => fetchItems()
        )
        .subscribe();

      return () => {
        clearInterval(clock);
        supabase.removeChannel(channel);
      };
    }

    // Fallback: polling elke 4 seconden wanneer Supabase niet geconfigureerd is
    setIsRealtime(false);
    const poll = setInterval(fetchItems, 4000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [fetchItems, restaurantId]);

  async function advanceStatus(item: KitchenItem) {
    const nextStatus = STATUS_FLOW[item.status];
    if (!nextStatus) return;
    await fetch(`/api/restaurants/${restaurantId}/kitchen`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderItemId: item.id, status: nextStatus }),
    });
    fetchItems();
  }

  // Groeperen per bestelling voor een overzichtelijke ticket-weergave
  const grouped = items.reduce<Record<string, KitchenItem[]>>((acc, item) => {
    const key = `${item.order.orderNumber}`;
    acc[key] = acc[key] ? [...acc[key], item] : [item];
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <span
          className={clsx(
            "flex items-center gap-1.5 text-xs font-medium",
            isRealtime ? "text-success" : "text-brand-300"
          )}
        >
          {isRealtime ? <Wifi size={13} /> : <WifiOff size={13} />}
          {isRealtime ? "Live verbonden" : "Vernieuwt elke 4s"}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Object.entries(grouped).length === 0 && (
        <p className="col-span-full py-16 text-center text-brand-300">
          Geen actieve bestellingen op dit moment 🎉
        </p>
      )}
      {Object.entries(grouped).map(([orderNumber, orderItems]) => {
        const oldestSentAt = Math.min(...orderItems.map((i) => new Date(i.sentAt).getTime()));
        const waitMinutes = Math.floor((now - oldestSentAt) / 60000);
        const isUrgent = waitMinutes >= 15;

        return (
          <div
            key={orderNumber}
            className={clsx(
              "card border-t-4",
              isUrgent ? "border-t-warning" : "border-t-accent"
            )}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-brand-800 dark:text-white">
                #{orderNumber} {orderItems[0].order.table ? `— ${orderItems[0].order.table.label}` : "— Afhaal"}
              </span>
              <span
                className={clsx(
                  "flex items-center gap-1 text-xs font-medium",
                  isUrgent ? "text-warning" : "text-brand-400"
                )}
              >
                <Clock size={12} /> {waitMinutes} min
              </span>
            </div>

            <ul className="space-y-2">
              {orderItems.map((item) => (
                <li key={item.id} className="rounded-xl bg-brand-50 p-3 dark:bg-brand-800">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-brand-800 dark:text-white">
                        {item.quantity}x {item.menuItem.name}
                      </p>
                      {item.notes && (
                        <p className="text-xs italic text-brand-400">{item.notes}</p>
                      )}
                      <span className="badge-neutral mt-1">{STATUS_LABEL[item.status]}</span>
                    </div>
                    {item.status !== "SERVED" && item.status !== "CANCELED" && (
                      <button
                        onClick={() => advanceStatus(item)}
                        className={clsx(
                          "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white",
                          item.status === "READY" ? "bg-success" : "bg-brand"
                        )}
                      >
                        {item.status === "READY" ? (
                          <CheckCircle2 size={13} />
                        ) : (
                          <ChefHat size={13} />
                        )}
                        {ACTION_LABEL[item.status]}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      </div>
    </div>
  );
}
