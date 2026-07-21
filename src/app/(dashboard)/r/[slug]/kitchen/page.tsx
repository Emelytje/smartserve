import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { KitchenBoard } from "@/components/kitchen/kitchen-board";

export default async function KitchenPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Keukenscherm</h1>
        <p className="text-sm text-brand-400">
          Live overzicht van alle actieve bestellingen — automatisch elke 4 seconden bijgewerkt
        </p>
      </div>
      <KitchenBoard restaurantId={restaurant.id} />
    </div>
  );
}
