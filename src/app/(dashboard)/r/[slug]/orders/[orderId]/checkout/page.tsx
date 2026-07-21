import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CheckoutPanel } from "@/components/checkout/checkout-panel";

export default async function OrderCheckoutPage({
  params,
}: {
  params: Promise<{ slug: string; orderId: string }>;
}) {
  const { slug, orderId } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) notFound();

  const order = await prisma.order.findFirst({
    where: { id: orderId, restaurantId: restaurant.id },
    include: { items: { include: { menuItem: true } }, table: true },
  });
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">
          Afrekenen — #{order.orderNumber}
        </h1>
        <p className="text-sm text-brand-400">
          {order.table ? `Tafel ${order.table.label}` : "Afhaalbestelling"}
        </p>
      </div>

      <div className="card">
        <ul className="divide-y divide-brand-50 dark:divide-brand-800">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between py-2 text-sm">
              <span className="text-brand-600 dark:text-brand-100">
                {item.quantity}x {item.menuItem.name}
              </span>
              <span className="text-brand-800 dark:text-white">
                €{(Number(item.unitPrice) * item.quantity).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-brand-100 pt-3 text-sm font-semibold text-brand-800 dark:border-brand-800 dark:text-white">
          <span>Totaal (incl. BTW)</span>
          <span>€{Number(order.total).toFixed(2)}</span>
        </div>
      </div>

      <CheckoutPanel
        restaurantId={restaurant.id}
        orderId={order.id}
        orderTotal={Number(order.total)}
      />
    </div>
  );
}
