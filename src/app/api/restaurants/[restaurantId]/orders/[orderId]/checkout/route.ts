import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";
import { paymentProvider } from "@/lib/payment-provider";
import { Prisma } from "@prisma/client";

const checkoutSchema = z.object({
  payments: z
    .array(
      z.object({
        method: z.enum(["CASH", "BANCONTACT", "VISA", "MASTERCARD", "PAYCONIQ", "GIFT_CARD"]),
        amount: z.number().positive(),
        tipAmount: z.number().min(0).default(0),
      })
    )
    .min(1),
  discountCode: z.string().optional(),
  splitType: z.enum(["NONE", "BY_PERSON", "BY_ITEM"]).default("NONE"),
});

// POST: verwerkt één of meerdere betalingen voor een bestelling (rekening splitsen
// wordt ondersteund door dit endpoint meermaals aan te roepen met een deel van het bedrag).
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string; orderId: string }> }
) {
  const { restaurantId, orderId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, restaurantId },
    include: { payments: true },
  });
  if (!order) {
    return NextResponse.json({ error: "Bestelling niet gevonden" }, { status: 404 });
  }

  let discountAmount = new Prisma.Decimal(0);
  if (parsed.data.discountCode) {
    const discount = await prisma.discount.findFirst({
      where: {
        restaurantId,
        code: parsed.data.discountCode,
        isActive: true,
        OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }],
      },
    });
    if (discount) {
      discountAmount =
        discount.type === "PERCENTAGE"
          ? order.total.times(discount.value).dividedBy(100)
          : discount.value;
      await prisma.orderDiscount.create({
        data: { orderId, discountId: discount.id },
      });
    }
  }

  // Betalingen verwerken via de (mock) provider
  const createdPayments = [];
  for (const p of parsed.data.payments) {
    const chargeResult = await paymentProvider.charge({
      amount: p.amount,
      method: p.method,
      orderId,
    });

    const payment = await prisma.payment.create({
      data: {
        orderId,
        method: p.method,
        amount: p.amount,
        tipAmount: p.tipAmount,
        splitType: parsed.data.splitType,
        status: chargeResult.status,
        providerRef: chargeResult.providerRef,
        paidAt: chargeResult.status === "PAID" ? new Date() : null,
      },
    });
    createdPayments.push(payment);
  }

  const allPayments = [...order.payments, ...createdPayments];
  const totalPaid = allPayments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const totalTip = allPayments.reduce((sum, p) => sum + Number(p.tipAmount), 0);
  const outstandingAfterDiscount = Number(order.total) - Number(discountAmount);
  const fullyPaid = totalPaid >= outstandingAfterDiscount - 0.01; // afrondingsmarge

  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      discountTotal: discountAmount,
      tipTotal: totalTip,
      status: fullyPaid ? "CLOSED" : order.status,
      closedAt: fullyPaid ? new Date() : undefined,
    },
    include: { payments: true, table: true },
  });

  // Automatisch tafel vrijgeven zodra volledig betaald
  if (fullyPaid && updatedOrder.tableId) {
    const otherOpenOrders = await prisma.order.count({
      where: {
        tableId: updatedOrder.tableId,
        status: { notIn: ["CLOSED", "CANCELED"] },
      },
    });
    if (otherOpenOrders === 0) {
      await prisma.restaurantTable.update({
        where: { id: updatedOrder.tableId },
        data: { status: "FREE" },
      });
    }
  }

  return NextResponse.json({
    order: updatedOrder,
    fullyPaid,
    outstandingBalance: Math.max(0, outstandingAfterDiscount - totalPaid),
  });
}
