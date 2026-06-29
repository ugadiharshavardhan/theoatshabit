import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabaseClient";
import { getWalletDetails, getUsedCouponCodes } from "@/app/lib/dbService";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone");

    if (!phone) {
      return NextResponse.json(
        { success: false, error: "Phone number parameter is required." },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim();

    // 1. Fetch wallet details
    const wallet = await getWalletDetails(cleanPhone);
    const usedCouponCodes = await getUsedCouponCodes(cleanPhone);

    // Retrieve profile details to show guest name & address
    let customerName = "User";
    let deliveryAddress = "Flat 402, Green Meadows Apartments";
    let favorites = [1, 3];

    // Try fetching from user_details table
    const { data: userProfile, error: profileError } = await supabase
      .from("user_details")
      .select("customer_name, delivery_address, favorites")
      .eq("phone", cleanPhone)
      .maybeSingle();

    if (userProfile && !profileError) {
      customerName = userProfile.customer_name || "User";
      deliveryAddress = userProfile.delivery_address || "Flat 402, Green Meadows Apartments";
      favorites = userProfile.favorites || [1, 3];
    } else {
      // Fallback to PROFILE order
      const { data: profileOrder } = await supabase
        .from("orders")
        .select("customer_name, delivery_address, special_instructions")
        .eq("id", `PROFILE-${cleanPhone}`)
        .maybeSingle();

      if (profileOrder) {
        customerName = profileOrder.customer_name;
        deliveryAddress = profileOrder.delivery_address;
        if (profileOrder.special_instructions) {
          try {
            favorites = JSON.parse(profileOrder.special_instructions);
          } catch (e) {
            favorites = [1, 3];
          }
        }
      } else {
        // Fallback to latest order
        const { data: lastOrder } = await supabase
          .from("orders")
          .select("customer_name, delivery_address")
          .eq("customer_phone", cleanPhone)
          .not("id", "ilike", "PROFILE-%")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (lastOrder) {
          customerName = lastOrder.customer_name;
          deliveryAddress = lastOrder.delivery_address;
        }
      }
    }

    // 2. Fetch past orders with nested items, excluding PROFILE- orders
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        id,
        created_at,
        grand_total,
        status,
        status_class,
        delivery_address,
        order_items (
          name,
          quantity
        )
      `)
      .eq("customer_phone", cleanPhone)
      .not("id", "ilike", "PROFILE-%")
      .order("created_at", { ascending: false });

    if (ordersError) throw ordersError;

    // 3. Format past orders list to match client UI expectation
    const formattedOrders = orders.map((order) => {
      const itemsString = order.order_items
        ? order.order_items.map((item) => `${item.name} x${item.quantity}`).join(", ")
        : "No items listed";
        
      return {
        id: order.id,
        date: new Date(order.created_at).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric"
        }),
        items: itemsString,
        total: parseFloat(order.grand_total),
        status: order.status,
        statusClass: order.status_class
      };
    });

    // Extract unique saved addresses (excluding takeaway)
    const uniqueAddresses = new Set();
    if (deliveryAddress && !deliveryAddress.startsWith("Takeaway") && !deliveryAddress.includes("Pickup:")) {
      uniqueAddresses.add(deliveryAddress);
    }
    if (orders) {
      orders.forEach(o => {
        if (o.delivery_address && !o.delivery_address.startsWith("Takeaway") && !o.delivery_address.includes("Pickup:")) {
          uniqueAddresses.add(o.delivery_address);
        }
      });
    }

    return NextResponse.json({
      success: true,
      wallet: {
        phone: cleanPhone,
        balance: wallet.balance,
        orderCount: wallet.order_count,
        customerName,
        deliveryAddress,
        favorites
      },
      orders: formattedOrders,
      addresses: Array.from(uniqueAddresses),
      usedCouponCodes
    });

  } catch (error) {
    console.error("Error retrieving user profile:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { phone, customerName, deliveryAddress, favorites } = body;

    if (!phone) {
      return NextResponse.json(
        { success: false, error: "Phone number is required." },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/[^0-9]/g, "");

    if (phoneDigits.length < 10) {
      return NextResponse.json(
        { success: false, error: "A valid 10-digit phone number is required." },
        { status: 400 }
      );
    }

    const normalizedPhone = phoneDigits.slice(-10);

    // 1. Try upserting to user_details table
    const payload = {
      phone: normalizedPhone,
      updated_at: new Date().toISOString()
    };
    if (customerName !== undefined) payload.customer_name = customerName;
    if (deliveryAddress !== undefined) payload.delivery_address = deliveryAddress;
    if (favorites !== undefined) payload.favorites = favorites;

    try {
      const { error: userDetailsError } = await supabase
        .from("user_details")
        .upsert(payload);

      if (userDetailsError) {
        console.warn("user_details upsert warning:", userDetailsError.message);
      }
    } catch (e) {
      console.warn("Failsafe: user_details table not available, using orders fallback.");
    }

    // 2. Failsafe / duplicate write to PROFILE- order row
    const profileId = `PROFILE-${normalizedPhone}`;
    let existingName = "User";
    let existingAddress = "Flat 402, Green Meadows Apartments";
    let existingInstructions = JSON.stringify([1, 3]);

    const { data: existingProfile } = await supabase
      .from("orders")
      .select("customer_name, delivery_address, special_instructions")
      .eq("id", profileId)
      .maybeSingle();

    if (existingProfile) {
      existingName = existingProfile.customer_name;
      existingAddress = existingProfile.delivery_address;
      existingInstructions = existingProfile.special_instructions || JSON.stringify([1, 3]);
    }

    const finalName = customerName !== undefined ? customerName : existingName;
    const finalAddress = deliveryAddress !== undefined ? deliveryAddress : existingAddress;
    const finalInstructions = favorites !== undefined ? JSON.stringify(favorites) : existingInstructions;

    const { error: upsertError } = await supabase
      .from("orders")
      .upsert({
        id: profileId,
        razorpay_order_id: profileId,
        customer_name: finalName,
        customer_phone: normalizedPhone,
        receiver_name: finalName,
        receiver_phone: normalizedPhone,
        delivery_address: finalAddress,
        pincode: "000000",
        subtotal: 0.00,
        tax: 0.00,
        grand_total: 0.00,
        status: "Profile",
        status_class: "profile",
        special_instructions: finalInstructions
      });

    if (upsertError) throw upsertError;

    // 3. Ensure coin wallet exists for this phone (points initially 0)
    const { data: wallet } = await supabase
      .from("coin_wallet")
      .select("balance")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (!wallet) {
      const { error: insertError } = await supabase
        .from("coin_wallet")
        .insert({
          phone: normalizedPhone,
          balance: 10, // 10 welcome coins for every unique user
          order_count: 0
        });
      if (insertError) throw insertError;
    }

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully."
    });

  } catch (error) {
    console.error("Error updating user profile:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}


