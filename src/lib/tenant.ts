import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import type { StaffRole } from "@prisma/client";

/**
 * Haalt de sessie op en controleert of de gebruiker StaffMember is van het
 * opgegeven restaurant. Geeft de StaffMember-rij terug (met rol) of null.
 * Elke API-route die restaurant-data raakt MOET dit gebruiken — dit is de
 * enige plek waar tenant-isolatie wordt afgedwongen.
 */
export async function requireRestaurantAccess(
  restaurantId: string,
  allowedRoles?: StaffRole[]
) {
  const session = await auth();
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Niet ingelogd" }, { status: 401 }) };
  }

  const staffMember = await prisma.staffMember.findUnique({
    where: {
      restaurantId_userId: {
        restaurantId,
        userId: (session.user as any).id,
      },
    },
  });

  if (!staffMember || !staffMember.isActive) {
    return {
      error: NextResponse.json(
        { error: "Geen toegang tot dit restaurant" },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(staffMember.role)) {
    return {
      error: NextResponse.json(
        { error: "Onvoldoende rechten voor deze actie" },
        { status: 403 }
      ),
    };
  }

  return { staffMember, session };
}
