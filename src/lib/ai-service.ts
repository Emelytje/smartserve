/**
 * AI-servicelaag voor SmartServe AI.
 *
 * Twee soorten AI-functionaliteit:
 * 1. Data-gedreven voorspellingen (drukte, personeel, voorraad, verspilling) —
 *    berekend uit de eigen historische bestel-/reservatiedata. Dit werkt nu al
 *    volledig zonder externe API.
 * 2. Taalgebaseerde features (chatbot, menuvertaling) — vereisen een LLM.
 *    Deze roepen `callLanguageModel()` aan; vul ANTHROPIC_API_KEY in .env in
 *    om deze te activeren via de Claude API. Zonder sleutel geven ze een
 *    duidelijke foutmelding in plaats van een gok te doen.
 */

import { prisma } from "@/lib/prisma";

// ---- LLM-aanroep (Claude API) — activeer door ANTHROPIC_API_KEY in te stellen ----
export async function callLanguageModel(prompt: string, system?: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "AI-taalfuncties zijn nog niet geconfigureerd. Stel ANTHROPIC_API_KEY in bij je environment-variabelen om de chatbot en menuvertaling te activeren."
    );
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    throw new Error(`AI-aanvraag mislukt (${res.status})`);
  }

  const data = await res.json();
  return data.content?.[0]?.text ?? "";
}

// ---- Drukte voorspellen op basis van historische bestellingen per weekdag/uur ----
export async function predictBusyness(restaurantId: string) {
  const fourWeeksAgo = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: { restaurantId, openedAt: { gte: fourWeeksAgo } },
    select: { openedAt: true },
  });

  const buckets = new Map<string, number>(); // "weekday-hour" -> count
  for (const o of orders) {
    const key = `${o.openedAt.getDay()}-${o.openedAt.getHours()}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const now = new Date();
  const upcoming = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    const peakHour = [12, 13, 19, 20].reduce((best, hour) => {
      const key = `${day.getDay()}-${hour}`;
      const count = buckets.get(key) ?? 0;
      const bestCount = buckets.get(`${day.getDay()}-${best}`) ?? 0;
      return count > bestCount ? hour : best;
    }, 12);
    const expectedOrders = buckets.get(`${day.getDay()}-${peakHour}`) ?? 0;

    return {
      date: day.toISOString().slice(0, 10),
      weekday: day.toLocaleDateString("nl-BE", { weekday: "long" }),
      peakHour,
      expectedOrders,
      level: expectedOrders >= 8 ? "druk" : expectedOrders >= 3 ? "gemiddeld" : "rustig",
    };
  });

  return upcoming;
}

// ---- Personeelsbehoefte afleiden uit drukte-voorspelling ----
export async function predictStaffingNeeds(restaurantId: string) {
  const busyness = await predictBusyness(restaurantId);
  return busyness.map((b) => ({
    ...b,
    recommendedStaff:
      b.level === "druk" ? 6 : b.level === "gemiddeld" ? 4 : 2,
  }));
}

// ---- Voorraadvoorspelling: dagen tot uitputting op basis van verbruikssnelheid ----
export async function predictInventoryNeeds(restaurantId: string) {
  const ingredients = await prisma.ingredient.findMany({ where: { restaurantId } });
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const results = [];
  for (const ing of ingredients) {
    // Verbruik schatten via gekoppelde menu-items en hun verkochte aantal in de laatste 30 dagen
    const links = await prisma.menuItemIngredient.findMany({
      where: { ingredientId: ing.id },
      include: {
        menuItem: {
          include: {
            orderItems: {
              where: { order: { openedAt: { gte: thirtyDaysAgo }, restaurantId } },
              select: { quantity: true },
            },
          },
        },
      },
    });

    const totalConsumed = links.reduce((sum, link) => {
      const soldQty = link.menuItem.orderItems.reduce((s, oi) => s + oi.quantity, 0);
      return sum + soldQty * Number(link.quantity);
    }, 0);

    const dailyConsumption = totalConsumed / 30;
    const daysUntilEmpty =
      dailyConsumption > 0 ? Number(ing.currentStock) / dailyConsumption : Infinity;

    results.push({
      ingredientId: ing.id,
      name: ing.name,
      currentStock: Number(ing.currentStock),
      unit: ing.unit,
      dailyConsumption: Number(dailyConsumption.toFixed(2)),
      daysUntilEmpty: Number.isFinite(daysUntilEmpty) ? Math.round(daysUntilEmpty) : null,
      shouldReorder: Number.isFinite(daysUntilEmpty) && daysUntilEmpty <= 5,
    });
  }

  return results.sort((a, b) => (a.daysUntilEmpty ?? 999) - (b.daysUntilEmpty ?? 999));
}

// ---- Voedselverspilling: items die zelden verkocht worden maar wel op voorraad staan ----
export async function suggestWasteReduction(restaurantId: string) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const menuItems = await prisma.menuItem.findMany({
    where: { restaurantId, isAvailable: true },
    include: {
      orderItems: {
        where: { order: { openedAt: { gte: thirtyDaysAgo }, restaurantId } },
        select: { quantity: true },
      },
    },
  });

  return menuItems
    .map((item) => ({
      id: item.id,
      name: item.name,
      unitsSoldLast30Days: item.orderItems.reduce((s, oi) => s + oi.quantity, 0),
    }))
    .filter((i) => i.unitsSoldLast30Days <= 2)
    .sort((a, b) => a.unitsSoldLast30Days - b.unitsSoldLast30Days);
}
