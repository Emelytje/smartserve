import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MenuManager } from "@/components/menu/menu-manager";

export default async function MenuPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Menubeheer</h1>
        <p className="text-sm text-brand-400">
          Categorieën, prijzen, allergenen en beschikbaarheid
        </p>
      </div>
      <MenuManager restaurantId={restaurant.id} />
    </div>
  );
}
