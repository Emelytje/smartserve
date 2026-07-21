import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AiChatWidget } from "@/components/ai/ai-chat-widget";
import { DarkModeToggle } from "@/components/ui/dark-mode-toggle";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Grid3x3,
  ChefHat,
  CalendarClock,
  BookOpen,
  Package,
  Users,
  Contact,
  BarChart3,
  Settings,
} from "lucide-react";

const NAV = [
  { href: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "tables", label: "Plattegrond", icon: Grid3x3 },
  { href: "orders", label: "Bestellingen", icon: UtensilsCrossed },
  { href: "kitchen", label: "Keukenscherm", icon: ChefHat },
  { href: "reservations", label: "Reservaties", icon: CalendarClock },
  { href: "menu", label: "Menu", icon: BookOpen },
  { href: "inventory", label: "Voorraad", icon: Package },
  { href: "staff", label: "Personeel", icon: Users },
  { href: "customers", label: "Klanten", icon: Contact },
  { href: "reports", label: "Rapporten", icon: BarChart3 },
  { href: "settings", label: "Instellingen", icon: Settings },
];

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { slug } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });

  return (
    <div className="flex min-h-screen bg-surface-subtle dark:bg-surface-dark">
      <aside className="hidden w-64 flex-col border-r border-brand-100 bg-white dark:border-brand-800 dark:bg-surface-darkSubtle md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-brand-100 px-5 dark:border-brand-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
            <UtensilsCrossed size={16} />
          </div>
          <span className="text-sm font-semibold text-brand-800 dark:text-white">
            SmartServe AI
          </span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={`/r/${slug}/${href}`}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-brand-600 transition hover:bg-brand-50 hover:text-brand-800 dark:text-brand-200 dark:hover:bg-brand-800"
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-brand-100 p-3 dark:border-brand-800">
          <span className="text-xs text-brand-300">Ingelogd als {session.user?.name}</span>
          <DarkModeToggle />
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-brand-100 bg-white px-6 dark:border-brand-800 dark:bg-surface-darkSubtle md:hidden">
          <span className="text-sm font-semibold text-brand-800 dark:text-white">
            SmartServe AI
          </span>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-8">{children}</main>
      </div>
      {restaurant && <AiChatWidget restaurantId={restaurant.id} />}
    </div>
  );
}
