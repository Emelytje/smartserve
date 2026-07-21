import Link from "next/link";
import {
  UtensilsCrossed,
  LayoutDashboard,
  ChefHat,
  CalendarClock,
  BarChart3,
  Sparkles,
  ArrowRight,
} from "lucide-react";

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: "Realtime dashboard",
    desc: "Omzet, bezetting en personeel in één oogopslag, altijd up-to-date.",
  },
  {
    icon: UtensilsCrossed,
    title: "Bestelsysteem",
    desc: "Op tablet, smartphone of pc — rechtstreeks naar keuken en bar.",
  },
  {
    icon: ChefHat,
    title: "Digitaal keukenscherm",
    desc: "Geen verloren bonnetjes meer. Live status van elk gerecht.",
  },
  {
    icon: CalendarClock,
    title: "Slimme reservaties",
    desc: "Automatische tafeltoewijzing en wachtlijstbeheer.",
  },
  {
    icon: BarChart3,
    title: "Diepgaande rapporten",
    desc: "Dag, week, maand, BTW — exporteerbaar naar Excel en PDF.",
  },
  {
    icon: Sparkles,
    title: "AI-inzichten",
    desc: "Voorspel drukte, personeelsbehoefte en verminder voedselverspilling.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-surface-dark">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
            <UtensilsCrossed size={18} />
          </div>
          <span className="text-lg font-semibold text-brand-800 dark:text-white">
            SmartServe AI
          </span>
        </div>
        <nav className="hidden items-center gap-8 text-sm font-medium text-brand-500 md:flex">
          <Link href="/pricing" className="hover:text-brand-800 dark:hover:text-white">
            Prijzen
          </Link>
          <Link href="/about" className="hover:text-brand-800 dark:hover:text-white">
            Over ons
          </Link>
          <Link href="/contact" className="hover:text-brand-800 dark:hover:text-white">
            Contact
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-brand-600 dark:text-brand-200">
            Inloggen
          </Link>
          <Link href="/register" className="btn-primary">
            Start gratis
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <span className="badge-neutral mb-4 inline-flex">
          <Sparkles size={12} className="mr-1" /> Nieuw: AI-gedreven drukte-voorspellingen
        </span>
        <h1 className="text-4xl font-bold leading-tight text-brand-800 dark:text-white sm:text-5xl">
          Eén platform voor je hele restaurant
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-brand-400">
          Bestellingen, reservaties, keuken, voorraad, personeel en rapportage — alles
          samen in één modern, AI-gedreven systeem. Gebouwd voor de horeca van morgen.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link href="/register" className="btn-primary px-6 py-3 text-base">
            Start je gratis proefperiode <ArrowRight size={16} />
          </Link>
          <Link href="/pricing" className="btn-secondary px-6 py-3 text-base">
            Bekijk prijzen
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-light text-accent dark:bg-brand-800">
                <f.icon size={18} />
              </div>
              <h3 className="text-sm font-semibold text-brand-800 dark:text-white">
                {f.title}
              </h3>
              <p className="mt-1 text-sm text-brand-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-brand-100 py-10 dark:border-brand-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-brand-400 sm:flex-row">
          <span>© {new Date().getFullYear()} SmartServe AI. Alle rechten voorbehouden.</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-brand-700">Privacy</Link>
            <Link href="/gdpr" className="hover:text-brand-700">GDPR</Link>
            <Link href="/contact" className="hover:text-brand-700">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
