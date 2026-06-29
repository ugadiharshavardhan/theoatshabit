import { NextResponse } from "next/server";
import {
  getDeliveryFeeFromCoordsAsync,
  isTakeawayAddress,
  resolveDeliveryCoords
} from "@/app/lib/delivery";

export async function POST(request) {
  try {
    const body = await request.json();
    const { address, isTakeaway } = body;

    if (isTakeaway || isTakeawayAddress(address)) {
      return NextResponse.json({
        success: true,
        distanceKm: 0,
        deliveryFee: 0,
        coordsFound: true,
        distanceMethod: "bike"
      });
    }

    const coords = await resolveDeliveryCoords(address);

    if (coords) {
      const result = await getDeliveryFeeFromCoordsAsync(coords.lat, coords.lng);
      return NextResponse.json({
        success: true,
        ...result,
        coordsFound: true,
        coordSource: coords.source
      });
    }

    return NextResponse.json({
      success: false,
      error: "No Google Maps link found in address. Please use Current Location to confirm your delivery point.",
      coordsFound: false,
      deliveryFee: 100,
      distanceKm: null
    }, { status: 400 });
  } catch (error) {
    console.error("Delivery fee calculation error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
