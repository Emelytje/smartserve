import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  ownerName: z.string().min(2, "Naam is te kort"),
  email: z.string().email("Ongeldig e-mailadres"),
  password: z.string().min(8, "Wachtwoord moet minstens 8 tekens bevatten"),
  organizationName: z.string().min(2, "Organisatienaam is verplicht"),
  restaurantName: z.string().min(2, "Restaurantnaam is verplicht"),
});

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validatiefout", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { ownerName, email, password, organizationName, restaurantName } =
      parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Er bestaat al een account met dit e-mailadres" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Zorg voor een unieke slug voor het restaurant
    let baseSlug = slugify(restaurantName);
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.restaurant.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: ownerName, email: normalizedEmail, passwordHash },
      });

      const organization = await tx.organization.create({
        data: {
          name: organizationName,
          billingEmail: normalizedEmail,
          subscriptionPlan: "TRIAL",
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 dagen trial
          users: { create: { userId: user.id, role: "OWNER" } },
        },
      });

      const restaurant = await tx.restaurant.create({
        data: {
          organizationId: organization.id,
          name: restaurantName,
          slug,
          staff: {
            create: { userId: user.id, role: "OWNER" },
          },
          settings: { create: {} },
        },
      });

      return { user, organization, restaurant };
    });

    return NextResponse.json(
      {
        message: "Account succesvol aangemaakt",
        restaurantSlug: result.restaurant.slug,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registratiefout:", error);
    return NextResponse.json(
      { error: "Er ging iets mis bij het registreren" },
      { status: 500 }
    );
  }
}
