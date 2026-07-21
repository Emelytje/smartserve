import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SettingsForm } from "@/components/settings/settings-form";

export default async function SettingsPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Instellingen</h1>
        <p className="text-sm text-brand-400">
          Restaurantgegevens, openingsuren en integraties
        </p>
      </div>
      <SettingsForm restaurantId={restaurant.id} />
    </div>
  );
}
