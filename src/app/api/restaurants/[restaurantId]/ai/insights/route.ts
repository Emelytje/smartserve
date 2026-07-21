import { NextRequest, NextResponse } from "next/server";
import { requireRestaurantAccess } from "@/lib/tenant";
import {
  predictBusyness,
  predictStaffingNeeds,
  predictInventoryNeeds,
  suggestWasteReduction,
} from "@/lib/ai-service";

// GET: AI-inzichten ophalen (?type=busyness|staffing|inventory|waste)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  const { restaurantId } = await params;
  const access = await requireRestaurantAccess(restaurantId);
  if (access.error) return access.error;

  const type = req.nextUrl.searchParams.get("type") ?? "busyness";

  try {
    switch (type) {
      case "busyness":
        return NextResponse.json({ data: await predictBusyness(restaurantId) });
      case "staffing":
        return NextResponse.json({ data: await predictStaffingNeeds(restaurantId) });
      case "inventory":
        return NextResponse.json({ data: await predictInventoryNeeds(restaurantId) });
      case "waste":
        return NextResponse.json({ data: await suggestWasteReduction(restaurantId) });
      default:
        return NextResponse.json({ error: "Onbekend inzichttype" }, { status: 400 });
    }
  } catch (error) {
    console.error("AI-inzicht fout:", error);
    return NextResponse.json({ error: "Kon AI-inzicht niet berekenen" }, { status: 500 });
  }
}
