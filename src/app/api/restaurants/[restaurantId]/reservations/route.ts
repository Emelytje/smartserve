import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";
import { sendReservationConfirmationEmail } from "@/lib/email/send";

// GET: reservaties ophalen, optioneel gefilterd op datum (?date=2026-07-21)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const dateParam = req.nextUrl.searchParams.get("date");
  let dateFilter = {};
  if (dateParam) {
    const start = new Date(dateParam);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    dateFilter = { startTime: { gte: start, lt: end } };
  }

  const reservations = await prisma.reservation.findMany({
    where: { restaurantId, ...dateFilter },
    include: { table: { select: { label: true, seats: true } } },
    orderBy: { startTime: "asc" },
  });

  return NextResponse.json({ reservations });
}

const createReservationSchema = z.object({
  guestName: z.string().min(1),
  guestEmail: z.string().email().optional(),
  guestPhone: z.string().optional(),
  partySize: z.number().int().min(1),
  areaPreference: z.string().optional(),
  startTime: z.string().datetime(),
  durationMinutes: z.number().int().default(90),
  specialRequests: z.string().optional(),
  source: z.enum(["ONLINE", "PHONE", "WALK_IN"]).default("ONLINE"),
});

// POST: nieuwe reservatie + automatische tafeltoewijzing op basis van vrije capaciteit
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { startTime, durationMinutes, partySize, areaPreference, ...rest } = parsed.data;
  const start = new Date(startTime);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  // Automatische tafeltoewijzing: zoek kleinste tafel met genoeg zitplaatsen die vrij is in dit tijdslot
  const candidateTables = await prisma.restaurantTable.findMany({
    where: {
      restaurantId,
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

  const reservation = await prisma.reservation.create({
    data: {
      restaurantId,
      tableId: assignedTable?.id,
      partySize,
      areaPreference,
      startTime: start,
      endTime: end,
      status: assignedTable ? "CONFIRMED" : "WAITLIST",
      ...rest,
    },
    include: { table: true },
  });

  if (assignedTable) {
    await prisma.restaurantTable.update({
      where: { id: assignedTable.id },
      data: { status: "RESERVED" },
    });
  }

  // TODO fase 3: mail-/SMS-bevestiging versturen via geconfigureerde provider
  if (rest.guestEmail) {
    await sendReservationConfirmationEmail({
      email: rest.guestEmail,
      guestName: rest.guestName,
      restaurantName: (await prisma.restaurant.findUnique({ where: { id: restaurantId } }))!.name,
      startTime: start,
      partySize,
      status: reservation.status as "CONFIRMED" | "WAITLIST",
    });
  }

  return NextResponse.json({ reservation }, { status: 201 });
}
