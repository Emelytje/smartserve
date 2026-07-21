"use client";

import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Users } from "lucide-react";

type TableData = {
  id: string;
  label: string;
  seats: number;
  status: "FREE" | "OCCUPIED" | "RESERVED" | "BLOCKED";
  posX: number;
  posY: number;
};

const STATUS_STYLES: Record<TableData["status"], string> = {
  FREE: "bg-success-light border-success text-success",
  OCCUPIED: "bg-warning-light border-warning text-warning",
  RESERVED: "bg-accent-light border-accent text-accent",
  BLOCKED: "bg-brand-50 border-brand-200 text-brand-400 dark:bg-brand-800",
};

const STATUS_LABELS: Record<TableData["status"], string> = {
  FREE: "Vrij",
  OCCUPIED: "Bezet",
  RESERVED: "Gereserveerd",
  BLOCKED: "Geblokkeerd",
};

export function FloorPlan({
  areaName,
  tables,
  slug,
}: {
  areaName: string;
  tables: TableData[];
  slug: string;
}) {
  const router = useRouter();

  return (
    <div className="card">
      <h3 className="mb-4 text-sm font-semibold text-brand-700 dark:text-brand-100">
        {areaName}
      </h3>
      <div className="flex flex-wrap gap-4">
        {tables.map((table) => (
          <button
            key={table.id}
            onClick={() => router.push(`/r/${slug}/orders?table=${table.id}`)}
            className={clsx(
              "flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 text-center transition hover:scale-105",
              STATUS_STYLES[table.status]
            )}
          >
            <span className="text-sm font-semibold">{table.label}</span>
            <span className="flex items-center gap-1 text-xs opacity-80">
              <Users size={11} /> {table.seats}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wide opacity-70">
              {STATUS_LABELS[table.status]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
