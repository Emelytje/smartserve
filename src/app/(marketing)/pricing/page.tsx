import Link from "next/link";
import { Check, UtensilsCrossed } from "lucide-react";

const PLANS = [
  {
    name: "Starter",
    price: "€79",
    period: "/maand",
    desc: "Voor kleine zaken die willen starten met digitaal werken.",
    features: [
      "1 restaurant",
      "Bestelsysteem & keukenscherm",
      "Basisreservaties",
      "Tot 10 medewerkers",
      "E-mailondersteuning",
    ],
  },
  {
    name: "Professional",
    price: "€159",
    period: "/maand",
    desc: "Voor restaurants die volledig willen automatiseren.",
    highlighted: true,
    features: [
      "Tot 3 restaurants",
      "Alles in Starter",
      "Voorraadbeheer & leveranciers",
      "Personeelsplanning",
      "AI-inzichten & rapportage",
      "Prioritaire ondersteuning",
    ],
  },
  {
    name: "Enterprise",
    price: "Op maat",
    period: "",
    desc: "Voor restaurantgroepen met meerdere vestigingen.",
    features: [
      "Onbeperkt aantal restaurants",
      "Alles in Professional",
      "Dedicated accountmanager",
      "Maatwerk-integraties & API",
      "SLA-garanties",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-surface-dark">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
            <UtensilsCrossed size={18} />
          </div>
          <span className="text-lg font-semibold text-brand-800 dark:text-white">
            SmartServe AI
          </span>
        </Link>
        <Link href="/register" className="btn-primary">
          Start gratis
        </Link>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h1 className="text-4xl font-bold text-brand-800 dark:text-white">
          Eenvoudige, transparante prijzen
        </h1>
        <p className="mt-3 text-brand-400">
          14 dagen gratis proberen, geen creditcard nodig. Maandelijks opzegbaar.
        </p>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-6 pb-24 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`card flex flex-col ${
              plan.highlighted ? "border-2 border-brand ring-4 ring-brand-50 dark:ring-brand-800" : ""
            }`}
          >
            {plan.highlighted && (
              <span className="badge-neutral mb-3 self-start !bg-brand !text-white">
                Meest gekozen
              </span>
            )}
            <h2 className="text-lg font-semibold text-brand-800 dark:text-white">{plan.name}</h2>
            <p className="mt-1 text-sm text-brand-400">{plan.desc}</p>
            <p className="mt-4 text-3xl font-bold text-brand-800 dark:text-white">
              {plan.price}
              <span className="text-base font-normal text-brand-400">{plan.period}</span>
            </p>
            <ul className="mt-6 flex-1 space-y-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-brand-600 dark:text-brand-100">
                  <Check size={16} className="mt-0.5 shrink-0 text-success" />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/register"
              className={plan.highlighted ? "btn-primary mt-6 w-full" : "btn-secondary mt-6 w-full"}
            >
              Kies {plan.name}
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}
