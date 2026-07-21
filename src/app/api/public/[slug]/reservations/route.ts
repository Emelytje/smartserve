import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendReservationConfirmationEmail } from "@/lib/email/send";

const publicReservationSchema = z.object({
  guestName: z.string().min(1),
  guestEmail: z.string().email(),
  guestPhone: z.string().optional(),
  partySize: z.number().int().min(1).max(30),
  areaPreference: z.string().optional(),
  startTime: z.string().datetime(),
  specialRequests: z.string().optional(),
});

// POST: publieke online reservatie (geen login vereist) — QR-menu / website reservatiepagina
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant || !restaurant.isActive) {
    return NextResponse.json({ error: "Restaurant niet gevonden" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = publicReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { startTime, partySize, areaPreference, ...rest } = parsed.data;
  const start = new Date(startTime);
  const end = new Date(start.getTime() + 90 * 60 * 1000); // standaard 90 min

  const candidateTables = await prisma.restaurantTable.findMany({
    where: {
      restaurantId: restaurant.id,
      seats: { gte: partySize },
      status: { not: "BLOCKED" },
      ...(areaPreference ? { area: { name: areaPreference } } : {}),
      reservations: {
        none: {
          status: { in: ["CONFIRMED", "PENDING", "SEATED"] },
          OR: [{ startTime: { lt: end }, endTime: { gt: start } }],
        },
      },
    },
    orderBy: { seats: "asc" },
    take: 1,
  });
  const assignedTable = candidateTables[0];

  // Klant koppelen/aanmaken op basis van e-mailadres
  const customer = await prisma.customer.upsert({
    where: { restaurantId_email: { restaurantId: restaurant.id, email: rest.guestEmail! } },
    update: { name: rest.guestName, phone: rest.guestPhone },
    create: {
      restaurantId: restaurant.id,
      name: rest.guestName,
      email: rest.guestEmail,
      phone: rest.guestPhone,
    },
  });

  const reservation = await prisma.reservation.create({
    data: {
      restaurantId: restaurant.id,
      tableId: assignedTable?.id,
      customerId: customer.id,
      partySize,
      areaPreference,
      startTime: start,
      endTime: end,
      status: assignedTable ? "CONFIRMED" : "WAITLIST",
      source: "ONLINE",
      ...rest,
    },
  });

  if (assignedTable) {
    await prisma.restaurantTable.update({
      where: { id: assignedTable.id },
      data: { status: "RESERVED" },
    });
  }

  // Mailbevestiging versturen via Resend (of loggen zonder API-sleutel)
  await sendReservationConfirmationEmail({
    email: rest.guestEmail!,
    guestName: rest.guestName,
    restaurantName: restaurant.name,
    startTime: start,
    partySize,
    status: reservation.status as "CONFIRMED" | "WAITLIST",
  });

  return NextResponse.json({ reservation }, { status: 201 });
}
