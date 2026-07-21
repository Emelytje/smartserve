import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";
import { Prisma } from "@prisma/client";

// GET: bestellingen ophalen, optioneel gefilterd op status (?status=OPEN,SENT_TO_KITCHEN)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const statusParam = req.nextUrl.searchParams.get("status");
  const statuses = statusParam ? statusParam.split(",") : undefined;

  const orders = await prisma.order.findMany({
    where: {
      restaurantId,
      ...(statuses ? { status: { in: statuses as any } } : {}),
    },
    include: {
      table: { select: { label: true } },
      items: { include: { menuItem: { select: { name: true, type: true } } } },
      payments: true,
    },
    orderBy: { openedAt: "desc" },
  });

  return NextResponse.json({ orders });
}

const orderItemSchema = z.object({
  menuItemId: z.string(),
  quantity: z.number().int().min(1).default(1),
  notes: z.string().optional(),
  extras: z.array(z.object({ name: z.string(), price: z.number() })).optional(),
});

const createOrderSchema = z.object({
  tableId: z.string().optional(),
  customerId: z.string().optional(),
  type: z.enum(["DINE_IN", "TAKEAWAY", "DELIVERY", "QR_ORDER"]).default("DINE_IN"),
  items: z.array(orderItemSchema).min(1),
  notes: z.string().optional(),
});

// POST: nieuwe bestelling aanmaken met items, automatische totalen + BTW-berekening
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { tableId, customerId, type, items, notes } = parsed.data;

  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: items.map((i) => i.menuItemId) }, restaurantId },
  });
  if (menuItems.length !== items.length) {
    return NextResponse.json(
      { error: "Een of meer menu-items zijn ongeldig voor dit restaurant" },
      { status: 400 }
    );
  }

  let subtotal = new Prisma.Decimal(0);
  let vatTotal = new Prisma.Decimal(0);

  const orderItemsData = items.map((item) => {
    const menuItem = menuItems.find((m) => m.id === item.menuItemId)!;
    const extrasTotal = (item.extras ?? []).reduce((sum, e) => sum + e.price, 0);
    const lineTotal = menuItem.price
      .plus(extrasTotal)
      .times(item.quantity);
    const lineVat = lineTotal.times(menuItem.vatRate).dividedBy(100);

    subtotal = subtotal.plus(lineTotal);
    vatTotal = vatTotal.plus(lineVat);

    return {
      menuItemId: menuItem.id,
      quantity: item.quantity,
      unitPrice: menuItem.price,
      vatRate: menuItem.vatRate,
      notes: item.notes,
      extras: item.extras ?? undefined,
      destination: menuItem.type === "DRINK" ? ("BAR" as const) : ("KITCHEN" as const),
    };
  });

  // Volgnummer per restaurant (voor leesbare ticketnummers)
  const lastOrder = await prisma.order.findFirst({
    where: { restaurantId },
    orderBy: { orderNumber: "desc" },
    select: { orderNumber: true },
  });
  const orderNumber = (lastOrder?.orderNumber ?? 0) + 1;

  const order = await prisma.order.create({
    data: {
      restaurantId,
      tableId,
      customerId,
      createdById: access.staffMember!.id,
      orderNumber,
      type,
      notes,
      subtotal,
      vatTotal,
      total: subtotal.plus(vatTotal),
      items: { create: orderItemsData },
    },
    include: { items: true, table: true },
  });

  if (tableId) {
    await prisma.restaurantTable.update({
      where: { id: tableId },
      data: { status: "OCCUPIED" },
    });
  }

  return NextResponse.json({ order }, { status: 201 });
}
