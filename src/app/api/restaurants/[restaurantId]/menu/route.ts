import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: volledig menu, gegroepeerd per categorie
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const categories = await prisma.menuCategory.findMany({
    where: { restaurantId },
    orderBy: { sortOrder: "asc" },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
    },
  });

  return NextResponse.json({ categories });
}

const createMenuItemSchema = z.object({
  categoryId: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().positive(),
  vatRate: z.number().min(0).max(100).default(21),
  type: z.enum(["FOOD", "DRINK", "DESSERT"]).default("FOOD"),
  allergens: z.array(z.string()).default([]),
  imageUrl: z.string().url().optional(),
});

// POST: nieuw menu-item aanmaken (Manager/Owner)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createMenuItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const item = await prisma.menuItem.create({
    data: { restaurantId, ...parsed.data },
  });

  return NextResponse.json({ item }, { status: 201 });
}
