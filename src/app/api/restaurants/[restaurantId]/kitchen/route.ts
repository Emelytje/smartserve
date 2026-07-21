import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: alle actieve items voor keuken en/of bar (?station=KITCHEN|BAR), gesorteerd op wachttijd
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const station = req.nextUrl.searchParams.get("station"); // KITCHEN | BAR | null (beide)

  const items = await prisma.orderItem.findMany({
    where: {
      status: { in: ["NEW", "IN_PREPARATION", "READY"] },
      sentAt: { not: null },
      ...(station ? { destination: station as "KITCHEN" | "BAR" } : {}),
      order: { restaurantId, status: { notIn: ["CLOSED", "CANCELED"] } },
    },
    include: {
      menuItem: { select: { name: true, type: true } },
      order: { select: { orderNumber: true, table: { select: { label: true } }, type: true } },
    },
    orderBy: { sentAt: "asc" },
  });

  return NextResponse.json({ items });
}

const updateItemStatusSchema = z.object({
  orderItemId: z.string(),
  status: z.enum(["IN_PREPARATION", "READY", "SERVED", "CANCELED"]),
});

// PATCH: status van een keuken/bar-item aanpassen (klik in bereiding -> klaar -> geserveerd)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, [
    "OWNER",
    "MANAGER",
    "KITCHEN",
    "BAR",
    "STAFF",
  ]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = updateItemStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { orderItemId, status } = parsed.data;
  const item = await prisma.orderItem.findFirst({
    where: { id: orderItemId, order: { restaurantId } },
  });
  if (!item) {
    return NextResponse.json({ error: "Item niet gevonden" }, { status: 404 });
  }

  const timestampField =
    status === "READY" ? { readyAt: new Date() } : status === "SERVED" ? { servedAt: new Date() } : {};

  const updated = await prisma.orderItem.update({
    where: { id: orderItemId },
    data: { status, ...timestampField },
  });

  // Als alle items van de bestelling klaar/geserveerd zijn, orderstatus meebewegen
  const siblingItems = await prisma.orderItem.findMany({ where: { orderId: item.orderId } });
  const allReady = siblingItems.every((i) => ["READY", "SERVED", "CANCELED"].includes(i.status));
  const allServed = siblingItems.every((i) => ["SERVED", "CANCELED"].includes(i.status));

  if (allServed) {
    await prisma.order.update({ where: { id: item.orderId }, data: { status: "SERVED" } });
  } else if (allReady) {
    await prisma.order.update({ where: { id: item.orderId }, data: { status: "READY" } });
  }

  return NextResponse.json({ item: updated });
}
