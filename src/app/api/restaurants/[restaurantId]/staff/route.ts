import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/tenant";
import { sendStaffInviteEmail } from "@/lib/email/send";

// GET: alle medewerkers van het restaurant, met of ze nu geklokt zijn
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const staff = await prisma.staffMember.findMany({
    where: { restaurantId },
    include: {
      user: { select: { name: true, email: true } },
      timeClocks: { where: { clockOut: null }, take: 1 },
    },
    orderBy: { hiredAt: "asc" },
  });

  const enriched = staff.map((s) => ({
    id: s.id,
    name: s.user.name,
    email: s.user.email,
    role: s.role,
    isActive: s.isActive,
    hourlyRate: s.hourlyRate,
    hiredAt: s.hiredAt,
    isClockedIn: s.timeClocks.length > 0,
  }));

  return NextResponse.json({ staff: enriched });
}

const inviteStaffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  role: z.enum(["MANAGER", "STAFF", "KITCHEN", "BAR", "ACCOUNTING"]),
  hourlyRate: z.number().min(0).optional(),
  pinCode: z.string().length(4).optional(),
});

// POST: nieuwe medewerker toevoegen. Als het e-mailadres nog geen User heeft,
// wordt er een account met een tijdelijk wachtwoord aangemaakt.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId, ["OWNER", "MANAGER"]);
  if (access.error) return access.error;

  const body = await req.json();
  const parsed = inviteStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { name, email, role, hourlyRate, pinCode } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  let temporaryPassword: string | undefined;

  if (!user) {
    temporaryPassword = Math.random().toString(36).slice(-10);
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    user = await prisma.user.create({
      data: { name, email: normalizedEmail, passwordHash },
    });
  }

  const existingStaff = await prisma.staffMember.findUnique({
    where: { restaurantId_userId: { restaurantId, userId: user.id } },
  });
  if (existingStaff) {
    return NextResponse.json(
      { error: "Deze persoon is al medewerker van dit restaurant" },
      { status: 409 }
    );
  }

  const staffMember = await prisma.staffMember.create({
    data: { restaurantId, userId: user.id, role, hourlyRate, pinCode },
  });

  if (temporaryPassword) {
    const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
    await sendStaffInviteEmail({
      email: normalizedEmail,
      name,
      restaurantName: restaurant?.name ?? "je restaurant",
      temporaryPassword,
    });
  }

  return NextResponse.json({ staffMember, temporaryPassword }, { status: 201 });
}
