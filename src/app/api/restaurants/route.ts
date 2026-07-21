import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: alle restaurants waar de ingelogde gebruiker toegang toe heeft
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  }

  const restaurants = await prisma.restaurant.findMany({
    where: { staff: { some: { userId: (session.user as any).id, isActive: true } } },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      city: true,
      isActive: true,
      organizationId: true,
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ restaurants });
}

const createRestaurantSchema = z.object({
  organizationId: z.string(),
  name: z.string().min(2),
  city: z.string().optional(),
  address: z.string().optional(),
});

// POST: nieuwe vestiging toevoegen aan bestaande organisatie (alleen org-owner/admin)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createRestaurantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { organizationId, name, city, address } = parsed.data;

  const orgAccess = await prisma.organizationUser.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: (session.user as any).id },
    },
  });
  if (!orgAccess || !["OWNER", "ADMIN"].includes(orgAccess.role)) {
    return NextResponse.json(
      { error: "Alleen eigenaars kunnen nieuwe vestigingen toevoegen" },
      { status: 403 }
    );
  }

  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()
    .toString(36)}`;

  const restaurant = await prisma.restaurant.create({
    data: {
      organizationId,
      name,
      city,
      address,
      slug,
      staff: { create: { userId: (session.user as any).id, role: "OWNER" } },
      settings: { create: {} },
    },
  });

  return NextResponse.json({ restaurant }, { status: 201 });
}
