import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-subtle px-4 text-center dark:bg-surface-dark">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-400 dark:bg-brand-800">
        <WifiOff size={26} />
      </div>
      <h1 className="text-lg font-semibold text-brand-800 dark:text-white">
        Geen internetverbinding
      </h1>
      <p className="max-w-sm text-sm text-brand-400">
        Je bent momenteel offline. Reeds geopende bestellingen en de plattegrond blijven
        beschikbaar; nieuwe wijzigingen worden gesynchroniseerd zodra je weer verbinding hebt.
      </p>
    </div>
  );
}
