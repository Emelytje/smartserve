import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Mollie roept deze URL aan (POST, form-encoded met veld "id") telkens de
 * status van een betaling verandert. We vragen de actuele status daarna
 * altijd rechtstreeks bij Mollie op — nooit vertrouwen op de payload zelf,
 * aangezien de webhook-body geen betrouwbare statusinfo bevat.
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.MOLLIE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Mollie niet geconfigureerd" }, { status: 500 });
  }

  const form = await req.formData();
  const paymentId = form.get("id") as string | null;
  if (!paymentId) {
    return NextResponse.json({ error: "Geen payment-ID ontvangen" }, { status: 400 });
  }

  const mollieRes = await fetch(`https://api.mollie.com/v2/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!mollieRes.ok) {
    return NextResponse.json({ error: "Kon Mollie-status niet ophalen" }, { status: 502 });
  }

  const molliePayment = await mollieRes.json();
  const orderId = molliePayment.metadata?.orderId as string | undefined;
  if (!orderId) {
    return NextResponse.json({ error: "Geen orderId in metadata" }, { status: 400 });
  }

  const payment = await prisma.payment.findFirst({ where: { providerRef: paymentId } });
  if (!payment) {
    return NextResponse.json({ error: "Betaling niet gevonden" }, { status: 404 });
  }

  const statusMap: Record<string, "PAID" | "FAILED" | "PENDING"> = {
    paid: "PAID",
    failed: "FAILED",
    canceled: "FAILED",
    expired: "FAILED",
    open: "PENDING",
    pending: "PENDING",
  };
  const newStatus = statusMap[molliePayment.status] ?? "PENDING";

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: newStatus, paidAt: newStatus === "PAID" ? new Date() : null },
  });

  if (newStatus === "PAID") {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (order) {
      const totalPaid = order.payments
        .filter((p) => p.status === "PAID" || p.id === payment.id)
        .reduce((sum, p) => sum + Number(p.amount), 0);
      const fullyPaid = totalPaid >= Number(order.total) - Number(order.discountTotal) - 0.01;

      if (fullyPaid) {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: "CLOSED", closedAt: new Date() },
        });
        if (order.tableId) {
          const otherOpen = await prisma.order.count({
            where: { tableId: order.tableId, status: { notIn: ["CLOSED", "CANCELED"] }, id: { not: orderId } },
          });
          if (otherOpen === 0) {
            await prisma.restaurantTable.update({
              where: { id: order.tableId },
              data: { status: "FREE" },
            });
          }
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
