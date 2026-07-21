import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";
import { callLanguageModel } from "@/lib/ai-service";

const chatSchema = z.object({ message: z.string().min(1) });

// POST: AI-chatbot beantwoordt vragen over de restaurantdata (omzet, populaire
// gerechten, personeel, etc.) door relevante cijfers als context mee te geven aan het taalmodel.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Bericht is verplicht" }, { status: 400 });
  }

  const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const [ordersToday, tables, lowStock] = await Promise.all([
    prisma.order.findMany({
      where: { restaurantId, openedAt: { gte: startOfToday }, status: { not: "CANCELED" } },
      select: { total: true },
    }),
    prisma.restaurantTable.findMany({ where: { restaurantId } }),
    prisma.ingredient.findMany({ where: { restaurantId } }),
  ]);

  const contextSummary = `
Restaurant: ${restaurant?.name}
Omzet vandaag: €${ordersToday.reduce((s, o) => s + Number(o.total), 0).toFixed(2)}
Bezette tafels: ${tables.filter((t) => t.status === "OCCUPIED").length} / ${tables.length}
Ingrediënten onder minimumvoorraad: ${lowStock.filter((i) => Number(i.currentStock) <= Number(i.minimumStock)).map((i) => i.name).join(", ") || "geen"}
  `.trim();

  try {
    const answer = await callLanguageModel(
      parsed.data.message,
      `Je bent de AI-assistent van SmartServe AI voor restaurant "${restaurant?.name}". Beantwoord vragen kort en to-the-point in het Nederlands, gebruik makend van deze actuele data:\n${contextSummary}`
    );
    return NextResponse.json({ answer });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
}
