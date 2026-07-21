import { notFound } from "next/navigation";
import {
  Euro,
  CalendarCheck,
  Grid3x3,
  ClipboardList,
  Users,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/dashboard/stat-card";
import { RevenueChart } from "@/components/dashboard/revenue-chart";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) notFound();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1);

  const [
    ordersToday,
    ordersMonth,
    tables,
    reservationsToday,
    staffActive,
    topItemsRaw,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { restaurantId: restaurant.id, openedAt: { gte: startOfToday }, status: { not: "CANCELED" } },
      select: { total: true },
    }),
    prisma.order.findMany({
      where: { restaurantId: restaurant.id, openedAt: { gte: startOfMonth }, status: { not: "CANCELED" } },
      select: { total: true, openedAt: true },
    }),
    prisma.restaurantTable.findMany({ where: { restaurantId: restaurant.id } }),
    prisma.reservation.count({
      where: {
        restaurantId: restaurant.id,
        startTime: { gte: startOfToday },
        status: { in: ["CONFIRMED", "PENDING", "SEATED"] },
      },
    }),
    prisma.staffMember.count({ where: { restaurantId: restaurant.id, isActive: true } }),
    prisma.orderItem.groupBy({
      by: ["menuItemId"],
      where: { order: { restaurantId: restaurant.id, openedAt: { gte: startOfMonth } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const revenueToday = ordersToday.reduce((sum, o) => sum + Number(o.total), 0);
  const revenueMonth = ordersMonth.reduce((sum, o) => sum + Number(o.total), 0);
  const occupiedTables = tables.filter((t) => t.status === "OCCUPIED").length;

  const menuItemIds = topItemsRaw.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({ where: { id: { in: menuItemIds } } });
  const topItems = topItemsRaw.map((i) => ({
    name: menuItems.find((m) => m.id === i.menuItemId)?.name ?? "Onbekend",
    quantity: i._sum.quantity ?? 0,
  }));

  // Omzet per dag deze maand, voor de grafiek
  const revenueByDay = new Map<string, number>();
  for (const o of ordersMonth) {
    const key = o.openedAt.toISOString().slice(0, 10);
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + Number(o.total));
  }
  const chartData = Array.from(revenueByDay.entries())
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([day, revenue]) => ({ day: day.slice(8, 10), revenue }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">
          Welkom terug, {restaurant.name}
        </h1>
        <p className="text-sm text-brand-400">Hier is je realtime overzicht van vandaag.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Omzet vandaag" value={`€${revenueToday.toFixed(2)}`} icon={Euro} />
        <StatCard label="Omzet deze maand" value={`€${revenueMonth.toFixed(2)}`} icon={Euro} />
        <StatCard
          label="Bezette tafels"
          value={`${occupiedTables} / ${tables.length}`}
          icon={Grid3x3}
        />
        <StatCard label="Open bestellingen" value={`${ordersToday.length}`} icon={ClipboardList} />
        <StatCard label="Reservaties vandaag" value={`${reservationsToday}`} icon={CalendarCheck} />
        <StatCard label="Personeel actief" value={`${staffActive}`} icon={Users} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-brand-700 dark:text-brand-100">
            Omzet deze maand
          </h2>
          {chartData.length > 0 ? (
            <RevenueChart data={chartData} />
          ) : (
            <p className="py-10 text-center text-sm text-brand-300">
              Nog geen omzetdata deze maand.
            </p>
          )}
        </div>

        <div className="card">
          <h2 className="mb-4 text-sm font-semibold text-brand-700 dark:text-brand-100">
            Populaire gerechten
          </h2>
          {topItems.length > 0 ? (
            <ul className="space-y-3">
              {topItems.map((item, i) => (
                <li key={item.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-brand-600 dark:text-brand-100">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-500 dark:bg-brand-800">
                      {i + 1}
                    </span>
                    {item.name}
                  </span>
                  <span className="font-medium text-brand-800 dark:text-white">
                    {item.quantity}x
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-brand-300">Nog geen verkoopdata.</p>
          )}
        </div>
      </div>

      <div className="card border-l-4 border-l-accent">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-brand-700 dark:text-brand-100">
              AI-inzicht
            </h2>
            <p className="mt-1 text-sm text-brand-500 dark:text-brand-300">
              {occupiedTables / Math.max(tables.length, 1) > 0.7
                ? "Het wordt druk: overweeg extra personeel in te plannen voor de komende uren."
                : "Rustige bezetting momenteel — een goed moment voor personeelspauzes of voorraadcontrole."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
