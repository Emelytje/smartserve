import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StaffManager } from "@/components/staff/staff-manager";

export default async function StaffPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Personeel</h1>
        <p className="text-sm text-brand-400">Medewerkers, rollen en aanwezigheid</p>
      </div>
      <StaffManager restaurantId={restaurant.id} />
    </div>
  );
}
