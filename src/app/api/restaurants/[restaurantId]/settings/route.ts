import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: restaurantgegevens + openingsuren + technische instellingen
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: { openingHours: { orderBy: { dayOfWeek: "asc" } }, settings: true },
  });

  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant niet gevonden" }, { status: 404 });
  }

  return NextResponse.json({ restaurant });
}

const updateSettingsSchema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  vatNumber: z.string().optional(),
  defaultVatRate: z.number().min(0).max(100).optional(),
  primaryColor: z.string().optional(),
  openingHours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        openTime: z.string(),
        closeTime: z.string(),
        isClosed: z.boolean(),
      })
    )
    .optional(),
});

// PATCH: restaurantgegevens en openingsuren bijwerken (Owner/Manager)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { openingHours, ...restaurantFields } = parsed.data;

  const restaurant = await prisma.restaurant.update({
    where: { id: restaurantId },
    data: restaurantFields,
  });

  if (openingHours) {
    await prisma.$transaction(
      openingHours.map((h) =>
        prisma.openingHours.upsert({
          where: { restaurantId_dayOfWeek: { restaurantId, dayOfWeek: h.dayOfWeek } },
          update: { openTime: h.openTime, closeTime: h.closeTime, isClosed: h.isClosed },
          create: { restaurantId, ...h },
        })
      )
    );
  }

  return NextResponse.json({ restaurant });
}
