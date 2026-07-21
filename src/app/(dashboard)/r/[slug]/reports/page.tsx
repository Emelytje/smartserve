import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ReportsView } from "@/components/reports/reports-view";

export default async function ReportsPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Rapporten</h1>
        <p className="text-sm text-brand-400">Omzet, BTW en verkoopanalyse per periode</p>
      </div>
      <ReportsView restaurantId={restaurant.id} />
    </div>
  );
}
