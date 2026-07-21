import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seed data aanmaken...");

  const passwordHash = await bcrypt.hash("Password123!", 12);

  // ---- Gebruikers ----
  const owner = await prisma.user.create({
    data: { name: "Sophie Janssens", email: "owner@smartserve.demo", passwordHash },
  });
  const manager = await prisma.user.create({
    data: { name: "Tom Peeters", email: "manager@smartserve.demo", passwordHash },
  });
  const waiter = await prisma.user.create({
    data: { name: "Lisa De Vries", email: "staff@smartserve.demo", passwordHash },
  });
  const kitchen = await prisma.user.create({
    data: { name: "Marco Rossi", email: "keuken@smartserve.demo", passwordHash },
  });
  const bartender = await prisma.user.create({
    data: { name: "Nina Willems", email: "bar@smartserve.demo", passwordHash },
  });

  // ---- Organisatie & Restaurant ----
  const organization = await prisma.organization.create({
    data: {
      name: "Janssens Horeca Group",
      billingEmail: owner.email,
      subscriptionPlan: "PROFESSIONAL",
      users: { create: { userId: owner.id, role: "OWNER" } },
    },
  });

  const restaurant = await prisma.restaurant.create({
    data: {
      organizationId: organization.id,
      name: "Bistro De Gouden Lepel",
      slug: "bistro-de-gouden-lepel",
      city: "Gent",
      address: "Korenlei 12",
      postalCode: "9000",
      country: "BE",
      phone: "+32 9 123 45 67",
      email: "info@goudenlepel.demo",
      vatNumber: "BE0123456789",
      defaultVatRate: 21,
      primaryColor: "#0B2545",
      settings: { create: {} },
      staff: {
        create: [
          { userId: owner.id, role: "OWNER" },
          { userId: manager.id, role: "MANAGER" },
          { userId: waiter.id, role: "STAFF", pinCode: "1234" },
          { userId: kitchen.id, role: "KITCHEN", pinCode: "2345" },
          { userId: bartender.id, role: "BAR", pinCode: "3456" },
        ],
      },
    },
  });

  // ---- Openingsuren (di-zo, maandag gesloten) ----
  await prisma.openingHours.createMany({
    data: [1, 2, 3, 4, 5, 6].map((day) => ({
      restaurantId: restaurant.id,
      dayOfWeek: day,
      openTime: "12:00",
      closeTime: "22:30",
    })),
  });
  await prisma.openingHours.create({
    data: { restaurantId: restaurant.id, dayOfWeek: 0, openTime: "00:00", closeTime: "00:00", isClosed: true },
  });

  // ---- Zones & Tafels ----
  const binnen = await prisma.restaurantArea.create({
    data: { restaurantId: restaurant.id, name: "Binnen", sortOrder: 0 },
  });
  const terras = await prisma.restaurantArea.create({
    data: { restaurantId: restaurant.id, name: "Terras", sortOrder: 1 },
  });

  const tableDefs = [
    { area: binnen, label: "T1", seats: 2, x: 50, y: 50 },
    { area: binnen, label: "T2", seats: 4, x: 150, y: 50 },
    { area: binnen, label: "T3", seats: 4, x: 250, y: 50 },
    { area: binnen, label: "T4", seats: 6, x: 350, y: 50 },
    { area: terras, label: "TR1", seats: 2, x: 50, y: 200 },
    { area: terras, label: "TR2", seats: 4, x: 150, y: 200 },
  ];
  const tables = await Promise.all(
    tableDefs.map((t) =>
      prisma.restaurantTable.create({
        data: {
          restaurantId: restaurant.id,
          areaId: t.area.id,
          label: t.label,
          seats: t.seats,
          posX: t.x,
          posY: t.y,
        },
      })
    )
  );

  // ---- Menu ----
  const voorgerechten = await prisma.menuCategory.create({
    data: { restaurantId: restaurant.id, name: "Voorgerechten", sortOrder: 0 },
  });
  const hoofdgerechten = await prisma.menuCategory.create({
    data: { restaurantId: restaurant.id, name: "Hoofdgerechten", sortOrder: 1 },
  });
  const desserts = await prisma.menuCategory.create({
    data: { restaurantId: restaurant.id, name: "Desserts", sortOrder: 2 },
  });
  const dranken = await prisma.menuCategory.create({
    data: { restaurantId: restaurant.id, name: "Dranken", sortOrder: 3 },
  });

  await prisma.menuItem.createMany({
    data: [
      { restaurantId: restaurant.id, categoryId: voorgerechten.id, name: "Tomatensoep", price: 7.5, vatRate: 12, type: "FOOD", allergens: ["selderij"] },
      { restaurantId: restaurant.id, categoryId: voorgerechten.id, name: "Garnaalkroketten", price: 14, vatRate: 12, type: "FOOD", allergens: ["schaaldieren", "gluten"] },
      { restaurantId: restaurant.id, categoryId: hoofdgerechten.id, name: "Steak Frites", price: 24.5, vatRate: 12, type: "FOOD" },
      { restaurantId: restaurant.id, categoryId: hoofdgerechten.id, name: "Vegetarische Risotto", price: 19, vatRate: 12, type: "FOOD", allergens: ["lactose"] },
      { restaurantId: restaurant.id, categoryId: hoofdgerechten.id, name: "Vispannetje", price: 26, vatRate: 12, type: "FOOD", allergens: ["vis", "schaaldieren"] },
      { restaurantId: restaurant.id, categoryId: desserts.id, name: "Crème Brûlée", price: 8.5, vatRate: 12, type: "DESSERT", allergens: ["lactose", "ei"] },
      { restaurantId: restaurant.id, categoryId: desserts.id, name: "Dame Blanche", price: 9, vatRate: 12, type: "DESSERT", allergens: ["lactose", "noten"] },
      { restaurantId: restaurant.id, categoryId: dranken.id, name: "Huiswijn Rood (glas)", price: 5.5, vatRate: 21, type: "DRINK" },
      { restaurantId: restaurant.id, categoryId: dranken.id, name: "Duvel", price: 4.5, vatRate: 21, type: "DRINK" },
      { restaurantId: restaurant.id, categoryId: dranken.id, name: "Cola", price: 3, vatRate: 21, type: "DRINK" },
      { restaurantId: restaurant.id, categoryId: dranken.id, name: "Water Plat/Bruis", price: 2.5, vatRate: 21, type: "DRINK" },
    ],
  });

  // ---- Klanten ----
  await prisma.customer.createMany({
    data: [
      { restaurantId: restaurant.id, name: "Jan Peeters", email: "jan.peeters@example.com", phone: "+32 478 12 34 56", loyaltyPoints: 120 },
      { restaurantId: restaurant.id, name: "Emma De Backer", email: "emma.debacker@example.com", phone: "+32 476 98 76 54", loyaltyPoints: 45 },
    ],
  });

  // ---- Voorbeeldreservaties (vandaag) ----
  const today = new Date();
  today.setHours(19, 0, 0, 0);
  await prisma.reservation.create({
    data: {
      restaurantId: restaurant.id,
      tableId: tables[1].id,
      guestName: "Jan Peeters",
      guestEmail: "jan.peeters@example.com",
      partySize: 4,
      startTime: today,
      endTime: new Date(today.getTime() + 90 * 60 * 1000),
      status: "CONFIRMED",
      source: "ONLINE",
    },
  });

  console.log("✅ Seed data succesvol aangemaakt.");
  console.log("—".repeat(40));
  console.log("Testaccounts (wachtwoord voor allemaal: Password123!)");
  console.log("  Eigenaar:     owner@smartserve.demo");
  console.log("  Manager:      manager@smartserve.demo");
  console.log("  Personeel:    staff@smartserve.demo");
  console.log("  Keuken:       keuken@smartserve.demo");
  console.log("  Bar:          bar@smartserve.demo");
  console.log(`Restaurant-URL: /r/${restaurant.slug}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
