import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: klanten met bestelhistoriek-samenvatting (aantal bezoeken, totaal besteed)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const search = req.nextUrl.searchParams.get("q");

  const customers = await prisma.customer.findMany({
    where: {
      restaurantId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      orders: { select: { total: true }, where: { status: "CLOSED" } },
      _count: { select: { orders: true, reservations: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = customers.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    loyaltyPoints: c.loyaltyPoints,
    visitCount: c._count.orders,
    reservationCount: c._count.reservations,
    totalSpent: c.orders.reduce((sum, o) => sum + Number(o.total), 0),
  }));

  return NextResponse.json({ customers: enriched });
}

const createCustomerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  notes: z.string().optional(),
});

// POST: nieuwe klant handmatig toevoegen (bv. voor klantenkaart aan de balie)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const customer = await prisma.customer.create({ data: { restaurantId, ...parsed.data } });
  return NextResponse.json({ customer }, { status: 201 });
}
