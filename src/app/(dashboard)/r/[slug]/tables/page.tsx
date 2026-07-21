import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FloorPlan } from "@/components/tables/floor-plan";

export default async function TablesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) notFound();

  const areas = await prisma.restaurantArea.findMany({
    where: { restaurantId: restaurant.id },
    orderBy: { sortOrder: "asc" },
    include: { tables: { orderBy: { label: "asc" } } },
  });

  const legend = [
    { color: "bg-success", label: "Vrij" },
    { color: "bg-warning", label: "Bezet" },
    { color: "bg-accent", label: "Gereserveerd" },
    { color: "bg-brand-300", label: "Geblokkeerd" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">
            Plattegrond
          </h1>
          <p className="text-sm text-brand-400">Realtime tafelstatus per zone</p>
        </div>
        <div className="flex gap-4">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1.5 text-xs text-brand-500">
              <span className={`h-2.5 w-2.5 rounded-full ${l.color}`} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      {areas.map((area) => (
        <FloorPlan
          key={area.id}
          areaName={area.name}
          slug={slug}
          tables={area.tables.map((t) => ({
            id: t.id,
            label: t.label,
            seats: t.seats,
            status: t.status,
            posX: t.posX,
            posY: t.posY,
          }))}
        />
      ))}
    </div>
  );
}
