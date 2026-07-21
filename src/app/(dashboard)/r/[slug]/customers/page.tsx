import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CustomerList } from "@/components/customers/customer-list";

export default async function CustomersPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Klanten</h1>
        <p className="text-sm text-brand-400">Profielen, historiek en loyaliteitspunten</p>
      </div>
      <CustomerList restaurantId={restaurant.id} />
    </div>
  );
}
