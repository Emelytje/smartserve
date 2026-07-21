import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: volledige plattegrond (areas + tables) van een restaurant
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const areas = await prisma.restaurantArea.findMany({
    where: { restaurantId },
    orderBy: { sortOrder: "asc" },
    include: {
      tables: {
        include: {
          orders: {
            where: { status: { notIn: ["CLOSED", "CANCELED"] } },
            select: { id: true, total: true, openedAt: true },
          },
          reservations: {
            where: { startTime: { gte: new Date() }, status: { in: ["CONFIRMED", "PENDING"] } },
            orderBy: { startTime: "asc" },
            take: 1,
          },
        },
      },
    },
  });

  return NextResponse.json({ areas });
}

const createTableSchema = z.object({
  areaId: z.string().optional(),
  label: z.string().min(1),
  seats: z.number().int().min(1),
  shape: z.enum(["SQUARE", "ROUND", "RECTANGLE"]).default("SQUARE"),
  posX: z.number().default(0),
  posY: z.number().default(0),
});

// POST: nieuwe tafel toevoegen (Manager/Owner)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createTableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const table = await prisma.restaurantTable.create({
    data: { restaurantId, ...parsed.data },
  });

  return NextResponse.json({ table }, { status: 201 });
}
