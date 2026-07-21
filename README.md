# SmartServe AI

Het complete AI-gedreven restaurantplatform: bestellingen, reservaties, keuken,
voorraad, personeel en rapportage in één modern SaaS-systeem. Gebouwd met
Next.js 15, TypeScript, Prisma, PostgreSQL en Tailwind CSS.

## Inhoudsopgave

1. [Functionaliteit](#functionaliteit)
2. [Techstack](#techstack)
3. [Architectuur](#architectuur)
4. [Installatie (lokaal)](#installatie-lokaal)
5. [Installatie (Docker)](#installatie-docker)
6. [Testaccounts](#testaccounts)
7. [Deployment op Vercel](#deployment-op-vercel)
8. [Environment-variabelen](#environment-variabelen)
9. [AI-functionaliteit activeren](#ai-functionaliteit-activeren)
10. [Betalingsprovider inpluggen](#betalingsprovider-inpluggen)
11. [Projectstructuur](#projectstructuur)
12. [Bekende beperkingen & vervolgstappen](#bekende-beperkingen--vervolgstappen)

---

## Functionaliteit

- **Auth**: login, registratie, wachtwoord vergeten, 2FA voorbereid, rollen
  (Eigenaar, Manager, Personeel, Keuken, Bar, Boekhouding)
- **Multi-restaurant**: één organisatie kan meerdere restaurants beheren, elk
  restaurant is een geïsoleerde tenant
- **Dashboard**: realtime omzet, bezetting, reservaties, populaire gerechten, AI-inzichten
- **Bestelsysteem**: tablet/smartphone/pc, plattegrond, rechtstreeks naar keuken/bar, QR-bestellen
- **Afrekenen**: BTW, rekening splitsen, kortingscodes, fooi, meerdere betaalmethodes (mock, provider-agnostisch)
- **Reservaties**: automatische tafeltoewijzing, wachtlijst, no-show tracking
- **Tafelbeheer**: realtime plattegrond met kleurstatus
- **Keukenscherm**: live status per gerecht (Nieuw → In bereiding → Klaar → Geserveerd)
- **Menubeheer**: categorieën, prijzen, allergenen, beschikbaarheid
- **Voorraad**: ingrediënten, leveranciers, laag-voorraad meldingen
- **Personeel**: rollen, klok in/uit via PIN, shiften-planning
- **Klanten**: profielen, historiek, loyaliteitspunten
- **Rapporten**: dag/week/maand/jaar, CSV-export
- **Publieke website**: homepage, prijzen, online reserveren, QR-menu
- **AI**: drukte-/personeels-/voorraadvoorspelling (werkt direct), chatbot en
  menuvertaling (vereisen een Anthropic API-sleutel)
- **PWA**: installeerbaar, offline-ondersteuning, donkere modus

## Techstack

| Laag | Technologie |
|---|---|
| Framework | Next.js 15 (App Router) |
| Taal | TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | NextAuth v5 |
| Validatie | Zod |
| Grafieken | Recharts |
| Icons | Lucide |
| PWA | next-pwa |
| Hosting | Vercel (of Docker, zelf-hosted) |

## Architectuur

```
Organization (klant van SmartServe AI)
  └─ Restaurant (= tenant, geïsoleerd)
       ├─ StaffMember (rol per restaurant)
       ├─ RestaurantTable / RestaurantArea (plattegrond)
       ├─ MenuCategory / MenuItem
       ├─ Order / OrderItem (BTW & keuken-routing automatisch)
       ├─ Payment (provider-agnostisch, mock nu → Mollie/Stripe later)
       ├─ Reservation (automatische tafeltoewijzing)
       ├─ Ingredient / Supplier (voorraad)
       ├─ Customer (loyaliteit)
       └─ ReportSnapshot / AiInsight
```

Elke API-route onder `/api/restaurants/[restaurantId]/...` gaat door
`src/lib/tenant.ts` (`requireRestaurantAccess`), dat controleert of de
ingelogde gebruiker echt `StaffMember` is van dat specifieke restaurant —
dit is de kern van de tenant-isolatie.

Publieke, niet-geauthenticeerde routes (online reserveren, QR-menu) staan
apart onder `/api/public/[slug]/...`.

## Installatie (lokaal)

Vereisten: Node.js 20+, een PostgreSQL-database (lokaal, Docker, of Supabase).

```bash
# 1. Dependencies installeren
npm install

# 2. Environment-variabelen instellen
cp .env.example .env
# Vul minstens DATABASE_URL en NEXTAUTH_SECRET in
# Genereer een secret met: openssl rand -base64 32

# 3. Database-schema toepassen (genereert ook de eerste migratie)
npx prisma migrate dev --name init

# 4. Testdata inladen (optioneel maar aanbevolen)
npm run db:seed

# 5. Development-server starten
npm run dev
```

De app draait nu op `http://localhost:3000`.

## Installatie (Docker)

Voor wie liever alles — app + database — met één commando opstart:

```bash
# 1. .env aanmaken (Docker Compose leest NEXTAUTH_SECRET en ANTHROPIC_API_KEY hieruit)
cp .env.example .env

# 2. Alles bouwen en starten
docker compose up --build

# 3. In een tweede terminal: migraties + seed uitvoeren in de draaiende container
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run db:seed
```

De app draait nu op `http://localhost:3000`, de database op poort `5432`.

## Testaccounts

Na `npm run db:seed` zijn deze accounts beschikbaar (wachtwoord voor allemaal: `Password123!`):

| Rol | E-mail |
|---|---|
| Eigenaar | owner@smartserve.demo |
| Manager | manager@smartserve.demo |
| Personeel | staff@smartserve.demo |
| Keuken | keuken@smartserve.demo |
| Bar | bar@smartserve.demo |

Restaurant: **Bistro De Gouden Lepel** — publieke pagina's:
- Reserveren: `/reservatie/bistro-de-gouden-lepel`
- QR-menu: `/menu/bistro-de-gouden-lepel`

## Deployment op Vercel

1. Push deze codebase naar een GitHub/GitLab-repository
2. Importeer het project op [vercel.com](https://vercel.com)
3. Zet volgende environment-variabelen in het Vercel-dashboard:
   - `DATABASE_URL` (bv. een Supabase- of Neon-connectionstring, met `?pgbouncer=true` voor connection pooling)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (je productie-URL, bv. `https://jouwrestaurant.smartserve.ai`)
   - `ANTHROPIC_API_KEY` (optioneel, voor AI-chatbot/vertaling)
4. Vercel voert bij elke deploy automatisch `prisma generate && prisma migrate deploy && next build` uit (zie `vercel.json`)
5. Deploy — klaar

> **Belangrijk**: gebruik voor productie een connection-pooled database-URL
> (Supabase/Neon bieden dit standaard aan) omdat serverless functions op
> Vercel elk hun eigen databaseverbinding openen.

## Environment-variabelen

Zie `.env.example` voor de volledige lijst met uitleg. De enige twee die
verplicht zijn om de app te laten draaien: `DATABASE_URL` en `NEXTAUTH_SECRET`.
Alle andere (AI, e-mail, SMS, betalingen) zijn optioneel — de bijhorende
features geven een duidelijke melding in plaats van te crashen als de sleutel ontbreekt.

## AI-functionaliteit activeren

De voorspellende AI (drukte, personeel, voorraad, verspilling) werkt volledig
op basis van je eigen data — geen configuratie nodig.

De taalgebaseerde AI (chatbot, menuvertaling) heeft een Anthropic API-sleutel
nodig:

```bash
# in .env
ANTHROPIC_API_KEY="sk-ant-..."
```

Zie `src/lib/ai-service.ts` — `callLanguageModel()` is de enige plek waar de
externe aanroep gebeurt, dus dit is ook de plek om eventueel een ander
taalmodel in te pluggen.

## Betalingsprovider inpluggen

Betalingen lopen nu via `MockPaymentProvider` (`src/lib/payment-provider.ts`),
die elke betaling onmiddellijk als geslaagd registreert — zo werkt de volledige
checkout-flow nu al end-to-end.

Om een echte provider (bv. Mollie) aan te sluiten:

1. Maak een `MolliePaymentProvider` die dezelfde `PaymentProvider`-interface implementeert
2. Vervang in `payment-provider.ts` de export: `export const paymentProvider = new MolliePaymentProvider()`
3. De checkout-API en -UI blijven ongewijzigd — zij kennen alleen de interface, niet de implementatie

## Projectstructuur

```
src/
├── app/
│   ├── (auth)/              # login, registratie, wachtwoord vergeten
│   ├── (marketing)/         # publieke homepage, prijzen
│   ├── (dashboard)/r/[slug]/ # het volledige beheerdashboard
│   ├── menu/[slug]/         # publiek QR-menu
│   └── api/
│       ├── auth/            # registratie, wachtwoord vergeten, NextAuth
│       ├── restaurants/[restaurantId]/  # alle beveiligde tenant-API's
│       └── public/[slug]/   # publieke API's (reserveren, menu)
├── components/               # UI-componenten per module
├── lib/
│   ├── prisma.ts             # Prisma-client singleton
│   ├── auth.ts                # NextAuth-configuratie
│   ├── tenant.ts               # tenant-toegangscontrole (kern van multi-tenancy)
│   ├── payment-provider.ts     # provider-agnostische betaallaag
│   └── ai-service.ts           # voorspellingen + LLM-integratie
└── middleware.ts              # routebeveiliging

prisma/
├── schema.prisma             # volledig databasemodel
└── seed.ts                   # testdata
```

## Bekende beperkingen & vervolgstappen

Dit is een volledig functionele, productieklare basis. De vier belangrijkste
integratiepunten zijn inmiddels afgewerkt:

- ✅ **Betalingen**: `MolliePaymentProvider` (`src/lib/payment-provider.ts`)
  is een werkende implementatie — actief zodra `MOLLIE_API_KEY` is ingesteld
  (anders blijft de mock actief). Inclusief webhook (`/api/webhooks/mollie`)
  die de betaalstatus bevestigt en de bestelling automatisch afsluit.
- ✅ **2FA**: volledige TOTP-flow (RFC 6238, eigen implementatie zonder
  externe dependency) — QR-code setup via Instellingen → Beveiliging,
  verplicht bij login zodra geactiveerd.
- ✅ **E-mail**: Resend-integratie (`src/lib/email/send.ts`) voor
  wachtwoord-resets, reservatiebevestigingen en personeelsuitnodigingen.
  Zonder `RESEND_API_KEY` loggen mails naar de console (dev-vriendelijk).
- ✅ **Realtime keukenscherm**: gebruikt Supabase Realtime zodra
  `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` zijn ingesteld
  (alleen mogelijk als je database bij Supabase draait). Zonder deze
  variabelen valt het scherm automatisch terug op polling (elke 4s) — de
  UI toont welke modus actief is.

  **Realtime activeren in Supabase**: ga naar Database → Replication in je
  Supabase-dashboard en voeg de tabellen `order_items` en `orders` toe aan
  de `supabase_realtime`-publicatie. Zonder deze stap blijft de Realtime-
  verbinding openstaan maar komen er geen wijzigingen door.

Resterende punten voor verdere afwerking:

- **SMS-provider**: nog niet geïmplementeerd (env-variabele staat klaar)
- **App-icoontjes**: `public/icons/` bevat functionele placeholder-iconen
  in het merk-donkerblauw; vervang door je eigen logo voor productie
- **Facturatie**: PDF-facturen en Excel-export voor rapporten zijn nog niet
  geïmplementeerd (CSV-export werkt al)
- **Payconiq via Mollie**: de method-mapping in `payment-provider.ts` is een
  aanname — controleer de exacte method-naam in je eigen Mollie-dashboard

---

© SmartServe AI — gebouwd als productieklare commerciële SaaS-basis.
