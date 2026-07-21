import { LucideIcon } from "lucide-react";
import clsx from "clsx";

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendUp,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
}) {
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-brand-400">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-800 dark:text-white">
            {value}
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
          <Icon size={18} />
        </div>
      </div>
      {trend && (
        <p
          className={clsx(
            "mt-3 text-xs font-medium",
            trendUp ? "text-success" : "text-warning"
          )}
        >
          {trend}
        </p>
      )}
    </div>
  );
}
