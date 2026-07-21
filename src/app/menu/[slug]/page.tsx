"use client";

import { useEffect, useState, use } from "react";
import { UtensilsCrossed, Loader2 } from "lucide-react";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  type: string;
  allergens: string[];
};
type MenuCategory = { id: string; name: string; items: MenuItem[] };

export default function QrMenuPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [restaurantName, setRestaurantName] = useState("");
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/public/${slug}/menu`)
      .then((r) => r.json())
      .then((data) => {
        setRestaurantName(data.restaurant?.name ?? "");
        setCategories(data.categories ?? []);
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-brand-300" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-subtle pb-16 dark:bg-surface-dark">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-brand-100 bg-white px-6 py-4 dark:border-brand-800 dark:bg-surface-darkSubtle">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
          <UtensilsCrossed size={18} />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-brand-800 dark:text-white">
            {restaurantName}
          </h1>
          <p className="text-xs text-brand-400">Digitaal menu</p>
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-8 px-6 py-6">
        {categories.map((cat) => (
          <section key={cat.id}>
            <h2 className="mb-3 text-base font-semibold text-brand-800 dark:text-white">
              {cat.name}
            </h2>
            <div className="space-y-3">
              {cat.items.map((item) => (
                <div key={item.id} className="card flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-brand-800 dark:text-white">
                      {item.name}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-brand-400">{item.description}</p>
                    )}
                    {item.allergens.length > 0 && (
                      <p className="mt-1 text-[11px] text-brand-300">
                        Allergenen: {item.allergens.join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-accent">
                    €{Number(item.price).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
