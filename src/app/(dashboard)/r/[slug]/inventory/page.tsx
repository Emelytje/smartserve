import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { InventoryManager } from "@/components/inventory/inventory-manager";

export default async function InventoryPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Voorraad</h1>
        <p className="text-sm text-brand-400">
          Ingrediënten, minimumvoorraad-meldingen en houdbaarheid
        </p>
      </div>
      <InventoryManager restaurantId={restaurant.id} />
    </div>
  );
}
