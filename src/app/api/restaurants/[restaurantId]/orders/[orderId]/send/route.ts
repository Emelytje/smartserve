import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// POST: stuurt alle nieuwe items van een bestelling naar hun bestemming (keuken en/of bar).
// Items worden automatisch gerouteerd op basis van menuItem.type (DRINK -> BAR, rest -> KEUKEN).
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string; orderId: string }> }
) {
  const { restaurantId, orderId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const order = await prisma.order.findFirst({
    where: { id: orderId, restaurantId },
    include: { items: true },
  });
  if (!order) {
    return NextResponse.json({ error: "Bestelling niet gevonden" }, { status: 404 });
  }

  const newItemIds = order.items.filter((i) => i.status === "NEW" && !i.sentAt).map((i) => i.id);
  if (newItemIds.length === 0) {
    return NextResponse.json(
      { error: "Geen nieuwe items om te versturen" },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.orderItem.updateMany({
      where: { id: { in: newItemIds } },
      data: { sentAt: new Date(), status: "IN_PREPARATION" },
    }),
    prisma.order.update({
      where: { id: orderId },
      data: { status: "SENT_TO_KITCHEN" },
    }),
  ]);

  const updatedOrder = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { menuItem: true } }, table: true },
  });

  // Realtime-notificatie naar keuken/bar-schermen: dit wordt gepusht via Supabase Realtime
  // op het kanaal `kitchen:${restaurantId}` zodra het keukenscherm daarop is aangesloten (fase 5).

  return NextResponse.json({ order: updatedOrder });
}
