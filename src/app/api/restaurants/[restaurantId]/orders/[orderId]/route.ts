import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: detail van één bestelling
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string; orderId: string }> }
) {
  const { restaurantId, orderId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const order = await prisma.order.findFirst({
    where: { id: orderId, restaurantId },
    include: {
      items: { include: { menuItem: true } },
      table: true,
      payments: true,
      discountsApplied: { include: { discount: true } },
      customer: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Bestelling niet gevonden" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

const updateOrderSchema = z.object({
  status: z
    .enum(["OPEN", "SENT_TO_KITCHEN", "IN_PROGRESS", "READY", "SERVED", "CLOSED", "CANCELED"])
    .optional(),
  notes: z.string().optional(),
});

// PATCH: status wijzigen of notities aanpassen. Bij CLOSED/CANCELED wordt de tafel automatisch vrijgegeven.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string; orderId: string }> }
) {
  const { restaurantId, orderId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({ where: { id: orderId, restaurantId } });
  if (!order) {
    return NextResponse.json({ error: "Bestelling niet gevonden" }, { status: 404 });
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      ...parsed.data,
      closedAt: parsed.data.status === "CLOSED" ? new Date() : undefined,
    },
  });

  // Automatisch tafel vrijgeven zodra de bestelling wordt afgesloten of geannuleerd
  if (
    order.tableId &&
    (parsed.data.status === "CLOSED" || parsed.data.status === "CANCELED")
  ) {
    const stillOpenOrders = await prisma.order.count({
      where: {
        tableId: order.tableId,
        status: { notIn: ["CLOSED", "CANCELED"] },
        id: { not: orderId },
      },
    });
    if (stillOpenOrders === 0) {
      await prisma.restaurantTable.update({
        where: { id: order.tableId },
        data: { status: "FREE" },
      });
    }
  }

  return NextResponse.json({ order: updated });
}

// DELETE: bestelling verwijderen (enkel Manager/Owner, enkel indien nog OPEN)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string; orderId: string }> }
) {
  const { restaurantId, orderId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const order = await prisma.order.findFirst({ where: { id: orderId, restaurantId } });
  if (!order) {
    return NextResponse.json({ error: "Bestelling niet gevonden" }, { status: 404 });
  }
  if (order.status !== "OPEN") {
    return NextResponse.json(
      { error: "Enkel nog-niet-verzonden bestellingen kunnen verwijderd worden" },
      { status: 400 }
    );
  }

  await prisma.order.delete({ where: { id: orderId } });
  return NextResponse.json({ message: "Bestelling verwijderd" });
}
