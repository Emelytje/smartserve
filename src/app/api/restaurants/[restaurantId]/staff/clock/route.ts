import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const clockSchema = z.object({
  pinCode: z.string().min(1),
});

// POST: klok in/uit op basis van PIN-code — geen volledige login nodig, ideaal voor
// een gedeelde tablet bij de personeelsingang.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const body = await req.json();
  const parsed = clockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "PIN-code vereist" }, { status: 400 });
  }

  const staffMember = await prisma.staffMember.findFirst({
    where: { restaurantId, pinCode: parsed.data.pinCode, isActive: true },
    include: { user: { select: { name: true } } },
  });
  if (!staffMember) {
    return NextResponse.json({ error: "Ongeldige PIN-code" }, { status: 401 });
  }

  const openEntry = await prisma.timeClockEntry.findFirst({
    where: { staffMemberId: staffMember.id, clockOut: null },
  });

  if (openEntry) {
    const closed = await prisma.timeClockEntry.update({
      where: { id: openEntry.id },
      data: { clockOut: new Date() },
    });
    return NextResponse.json({
      action: "CLOCK_OUT",
      name: staffMember.user.name,
      entry: closed,
    });
  }

  const opened = await prisma.timeClockEntry.create({
    data: { restaurantId, staffMemberId: staffMember.id, clockIn: new Date() },
  });
  return NextResponse.json({
    action: "CLOCK_IN",
    name: staffMember.user.name,
    entry: opened,
  });
}
