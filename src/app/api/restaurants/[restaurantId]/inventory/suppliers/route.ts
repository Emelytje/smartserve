import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const suppliers = await prisma.supplier.findMany({
    where: { restaurantId },
    include: { _count: { select: { ingredients: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ suppliers });
}

const createSupplierSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  contactName: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createSupplierSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const supplier = await prisma.supplier.create({ data: { restaurantId, ...parsed.data } });
  return NextResponse.json({ supplier }, { status: 201 });
}
