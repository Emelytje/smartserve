import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";
import { callLanguageModel } from "@/lib/ai-service";

const translateSchema = z.object({
  targetLanguage: z.enum(["en", "fr", "de", "es"]),
});

// POST: vertaalt alle menu-item namen en beschrijvingen naar de doeltaal
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = translateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ongeldige doeltaal" }, { status: 400 });
  }

  const items = await prisma.menuItem.findMany({
    where: { restaurantId },
    select: { id: true, name: true, description: true },
  });

  const languageNames = { en: "Engels", fr: "Frans", de: "Duits", es: "Spaans" };

  try {
    const prompt = `Vertaal onderstaande restaurantmenu-items naar het ${languageNames[parsed.data.targetLanguage]}. Geef ALLEEN geldige JSON terug in dit formaat: [{"id": "...", "name": "...", "description": "..."}]\n\nItems:\n${JSON.stringify(items)}`;

    const raw = await callLanguageModel(prompt);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const translations = JSON.parse(cleaned);

    return NextResponse.json({ translations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
}
