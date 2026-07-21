import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UtensilsCrossed, ArrowRight, Plus } from "lucide-react";

export default async function SelectRestaurantPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const restaurants = await prisma.restaurant.findMany({
    where: { staff: { some: { userId: (session.user as any).id, isActive: true } } },
    select: { id: true, name: true, slug: true, city: true },
    orderBy: { name: "asc" },
  });

  // Eén restaurant? Direct doorsturen — geen onnodige keuzestap.
  if (restaurants.length === 1) {
    redirect(`/r/${restaurants[0].slug}/dashboard`);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 py-12 dark:bg-surface-dark">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-xl font-semibold text-brand-800 dark:text-white">
            Kies een restaurant
          </h1>
          <p className="text-sm text-brand-400">
            Je hebt toegang tot {restaurants.length} restaurant{restaurants.length !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="space-y-3">
          {restaurants.map((r) => (
            <Link
              key={r.id}
              href={`/r/${r.slug}/dashboard`}
              className="card flex items-center justify-between transition hover:shadow-card-hover"
            >
              <div>
                <p className="text-sm font-medium text-brand-800 dark:text-white">{r.name}</p>
                {r.city && <p className="text-xs text-brand-400">{r.city}</p>}
              </div>
              <ArrowRight size={18} className="text-brand-300" />
            </Link>
          ))}

          {restaurants.length === 0 && (
            <div className="card text-center">
              <p className="mb-3 text-sm text-brand-400">
                Je hebt nog geen restaurant. Start je eerste vestiging.
              </p>
              <Link href="/register" className="btn-primary inline-flex">
                <Plus size={16} /> Restaurant toevoegen
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
