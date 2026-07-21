import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: alle ingrediënten, met vlag voor items onder minimumvoorraad of bijna vervallen
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const ingredients = await prisma.ingredient.findMany({
    where: { restaurantId },
    include: { supplier: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const enriched = ingredients.map((i) => ({
    ...i,
    isLowStock: Number(i.currentStock) <= Number(i.minimumStock),
    isExpiringSoon: i.expiresAt ? i.expiresAt <= sevenDaysFromNow : false,
  }));

  return NextResponse.json({ ingredients: enriched });
}

const createIngredientSchema = z.object({
  name: z.string().min(1),
  unit: z.string().min(1),
  currentStock: z.number().min(0).default(0),
  minimumStock: z.number().min(0).default(0),
  costPerUnit: z.number().min(0).optional(),
  supplierId: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
});

// POST: nieuw ingrediënt toevoegen (Manager/Owner)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createIngredientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const ingredient = await prisma.ingredient.create({
    data: { restaurantId, ...parsed.data },
  });

  return NextResponse.json({ ingredient }, { status: 201 });
}

const adjustStockSchema = z.object({
  ingredientId: z.string(),
  delta: z.number(), // positief = bijvullen, negatief = verbruik/correctie
});

// PATCH: voorraad handmatig aanpassen (bv. na levering of inventarisatie)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = adjustStockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const ingredient = await prisma.ingredient.findFirst({
    where: { id: parsed.data.ingredientId, restaurantId },
  });
  if (!ingredient) {
    return NextResponse.json({ error: "Ingrediënt niet gevonden" }, { status: 404 });
  }

  const updated = await prisma.ingredient.update({
    where: { id: ingredient.id },
    data: { currentStock: { increment: parsed.data.delta } },
  });

  return NextResponse.json({ ingredient: updated });
}
