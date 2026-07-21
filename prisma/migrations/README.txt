Migraties worden hier automatisch aangemaakt zodra je lokaal het volgende commando draait
(er is bewust geen kant-en-klare migratie meegeleverd omdat deze een echte database-
verbinding nodig heeft om te genereren, en de inhoud afhankelijk is van je PostgreSQL-versie):

    npx prisma migrate dev --name init

Dit leest prisma/schema.prisma, genereert de SQL-migratie in een nieuwe submap hier,
en past ze meteen toe op de database uit je DATABASE_URL (zie .env.example).

Voor productie (Vercel, Docker, etc.) gebruik je in plaats daarvan:

    npx prisma migrate deploy

Zie README.md sectie "Installatie" voor de volledige stappen.
