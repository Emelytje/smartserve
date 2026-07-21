import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ReservationAgenda } from "@/components/reservations/reservation-agenda";

export default async function ReservationsPage({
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
        <h1 className="text-2xl font-semibold text-brand-800 dark:text-white">Reservaties</h1>
        <p className="text-sm text-brand-400">
          Automatische tafeltoewijzing, wachtlijst en no-show tracking
        </p>
      </div>
      <ReservationAgenda restaurantId={restaurant.id} />
    </div>
  );
}
