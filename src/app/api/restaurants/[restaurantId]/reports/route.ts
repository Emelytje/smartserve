import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

function getRangeStart(period: string): Date {
  const now = new Date();
  switch (period) {
    case "day":
      now.setHours(0, 0, 0, 0);
      return now;
    case "week": {
      const day = now.getDay() || 7;
      now.setHours(0, 0, 0, 0);
      now.setDate(now.getDate() - day + 1);
      return now;
    }
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "year":
      return new Date(now.getFullYear(), 0, 1);
    default:
      now.setHours(0, 0, 0, 0);
      return now;
  }
}

// GET: rapportagecijfers voor een periode (?period=day|week|month|year&format=json|csv)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, [
    "OWNER",
    "MANAGER",
    "ACCOUNTING",
  ]);
  if (access.error) return access.error;

  const period = req.nextUrl.searchParams.get("period") ?? "day";
  const format = req.nextUrl.searchParams.get("format") ?? "json";
  const start = getRangeStart(period);

  const orders = await prisma.order.findMany({
    where: { restaurantId, openedAt: { gte: start }, status: "CLOSED" },
    include: { items: { include: { menuItem: true } } },
  });

  const revenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
  const vatCollected = orders.reduce((sum, o) => sum + Number(o.vatTotal), 0);
  const discountGiven = orders.reduce((sum, o) => sum + Number(o.discountTotal), 0);
  const tipsCollected = orders.reduce((sum, o) => sum + Number(o.tipTotal), 0);
  const orderCount = orders.length;
  const avgOrderValue = orderCount > 0 ? revenue / orderCount : 0;

  const itemSales = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const order of orders) {
    for (const item of order.items) {
      const key = item.menuItemId;
      const existing = itemSales.get(key) ?? {
        name: item.menuItem.name,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += item.quantity;
      existing.revenue += Number(item.unitPrice) * item.quantity;
      itemSales.set(key, existing);
    }
  }
  const topProducts = Array.from(itemSales.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  if (format === "csv") {
    const rows = [
      ["Rapport", period],
      ["Omzet", revenue.toFixed(2)],
      ["BTW geïnd", vatCollected.toFixed(2)],
      ["Kortingen", discountGiven.toFixed(2)],
      ["Fooien", tipsCollected.toFixed(2)],
      ["Aantal bestellingen", String(orderCount)],
      ["Gemiddelde bestelwaarde", avgOrderValue.toFixed(2)],
      [],
      ["Product", "Aantal verkocht", "Omzet"],
      ...topProducts.map((p) => [p.name, String(p.quantity), p.revenue.toFixed(2)]),
    ];
    const csv = rows.map((r) => r.join(";")).join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rapport-${period}.csv"`,
      },
    });
  }

  return NextResponse.json({
    period,
    revenue,
    vatCollected,
    discountGiven,
    tipsCollected,
    orderCount,
    avgOrderValue,
    topProducts,
  });
}
