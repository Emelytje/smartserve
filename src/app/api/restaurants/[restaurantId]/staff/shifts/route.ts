import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";

// GET: shiften voor een week (?weekStart=2026-07-20)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const weekStartParam = req.nextUrl.searchParams.get("weekStart");
  const weekStart = weekStartParam ? new Date(weekStartParam) : new Date();
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const shifts = await prisma.shift.findMany({
    where: { restaurantId, startTime: { gte: weekStart, lt: weekEnd } },
    include: { staffMember: { include: { user: { select: { name: true } } } } },
    orderBy: { startTime: "asc" },
  });

  return NextResponse.json({ shifts });
}

const createShiftSchema = z.object({
  staffMemberId: z.string(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  role: z.enum(["OWNER", "MANAGER", "STAFF", "KITCHEN", "BAR", "ACCOUNTING"]),
  notes: z.string().optional(),
});

// POST: nieuwe shift inplannen (Manager/Owner)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = createShiftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const shift = await prisma.shift.create({ data: { restaurantId, ...parsed.data } });
  return NextResponse.json({ shift }, { status: 201 });
}
