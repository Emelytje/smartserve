import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { OrderBuilder } from "@/components/orders/order-builder";

export default async function OrdersPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Nieuwe bestelling</h1>
        <p className="text-sm text-brand-400">Selecteer gerechten en dranken, verstuur rechtstreeks naar keuken of bar</p>
      </div>
      <OrderBuilder restaurantId={restaurant.id} slug={slug} />
    </div>
  );
}
