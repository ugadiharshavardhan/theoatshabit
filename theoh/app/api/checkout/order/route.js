import { NextResponse } from "next/server";
import { razorpay } from "@/app/lib/razorpayClient";
import { getMenu, verifyAndApplyCoupon, getWalletDetails } from "@/app/lib/dbService";
import {
  getDeliveryFeeFromCoordsAsync,
  isTakeawayAddress,
  resolveDeliveryCoords
} from "@/app/lib/delivery";
import { supabase } from "@/app/lib/supabaseClient";
import { getSettingNumber, canRedeemCoins } from "@/app/lib/settings";
import { calculateCoinsEarned } from "@/app/lib/coins";

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      cartItems,
      customerPhone,
      couponCode,
      useCoins,
      customerName,
      receiverName,
      receiverPhone,
      deliveryAddress,
      landmark,
      pincode,
      specialInstructions,
      deliveryDateTime
    } = body;

    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json({ success: false, error: "Cart is empty." }, { status: 400 });
    }

    if (!customerPhone) {
      return NextResponse.json({ success: false, error: "Customer phone number is required." }, { status: 400 });
    }

    // 1. Fetch menu database items to compute correct pricing
    const dbMenu = await getMenu();
    
    // Map product IDs for O(1) details lookup
    const menuMap = {};
    dbMenu.forEach(item => {
      menuMap[item.id] = item;
    });

    let calculatedSubtotal = 0;
    const validatedItems = [];

    for (const item of cartItems) {
      const dbItem = menuMap[item.id];
      if (!dbItem) {
        return NextResponse.json({ success: false, error: `Product ${item.name} not found in database.` }, { status: 400 });
      }
      if (!dbItem.inStock) {
        return NextResponse.json({ success: false, error: `Product ${dbItem.name} is out of stock.` }, { status: 400 });
      }

      // Sum addons
      let addonsTotal = 0;
      const validatedAddons = [];
      
      if (item.selectedAddons && Array.isArray(item.selectedAddons)) {
        for (const addon of item.selectedAddons) {
          const dbAddon = dbItem.addons.find(a => a.name === addon.name);
          if (dbAddon) {
            addonsTotal += dbAddon.price;
            validatedAddons.push({
              id: dbAddon.id,
              name: dbAddon.name,
              price: dbAddon.price
            });
          }
        }
      }

      const itemPrice = typeof item.price === "number" ? item.price : dbItem.price;
      const unitTotal = itemPrice + addonsTotal;
      calculatedSubtotal += unitTotal * item.quantity;

      validatedItems.push({
        id: dbItem.id,
        name: dbItem.name,
        price: itemPrice,
        quantity: item.quantity,
        sizeLabel: item.sizeLabel || null,
        selectedAddons: validatedAddons,
        addonsTotal
      });
    }

    // Fetch settings early for fees and coin redemption rules
    const { data: settingsData } = await supabase.from("settings").select("*");
    const settings = {};
    if (settingsData) {
      settingsData.forEach((s) => {
        settings[s.key] = s.value;
      });
    }

    // 2. Validate Coupon Code (after subtotal is known)
    let promoDiscountVal = 0;
    let validatedCouponCode = null;
    if (couponCode) {
      const couponCheck = await verifyAndApplyCoupon(couponCode, customerPhone, calculatedSubtotal);
      if (!couponCheck.valid) {
        return NextResponse.json({ success: false, error: couponCheck.message }, { status: 400 });
      }
      validatedCouponCode = couponCheck.code;
      promoDiscountVal = parseFloat(((calculatedSubtotal * couponCheck.discount_percent) / 100).toFixed(2));
    }

    // 3. Validate Coins Redemption & Retrieve Wallet Details
    const wallet = await getWalletDetails(customerPhone);
    let coinDiscountVal = 0;
    if (useCoins) {
      if (!canRedeemCoins(settings, calculatedSubtotal)) {
        const minAmount = getSettingNumber(settings, "coins_min_order_amount") ?? 1000;
        return NextResponse.json(
          {
            success: false,
            error: `Coins can only be used when item total is ₹${minAmount.toFixed(0)} or more.`
          },
          { status: 400 }
        );
      }
      if (wallet && wallet.balance > 0) {
        coinDiscountVal = Math.min(calculatedSubtotal, wallet.balance * 1.0);
        coinDiscountVal = parseFloat(coinDiscountVal.toFixed(2));
      }
    }

    const packingCharge = getSettingNumber(settings, "packing_charge") ?? 0;
    const taxRate = (getSettingNumber(settings, "gst_percent") ?? 0) / 100;

    const isTakeaway = isTakeawayAddress(deliveryAddress);
    let activeDeliveryFee = 0;

    if (!isTakeaway && deliveryAddress) {
      const coords = await resolveDeliveryCoords(deliveryAddress);
      if (coords) {
        activeDeliveryFee = (await getDeliveryFeeFromCoordsAsync(coords.lat, coords.lng)).deliveryFee;
      } else {
        activeDeliveryFee = 100;
      }
    }

    const activePackingFee = packingCharge;

    // 4. Calculate Final Pricing
    const promoAndCoinDiscount = parseFloat((promoDiscountVal + coinDiscountVal).toFixed(2));
    const taxableAmount = Math.max(0, calculatedSubtotal - promoAndCoinDiscount);
    const taxVal = parseFloat((taxableAmount * taxRate).toFixed(2));
    const grandTotalVal = parseFloat((taxableAmount + taxVal + activePackingFee + activeDeliveryFee).toFixed(2));

    const coinsEarned = calculateCoinsEarned(calculatedSubtotal);

    // 5. Create Razorpay Order
    // Amount in cents / smallest currency unit (multiply by 100 and round)
    const razorpayAmount = Math.round(grandTotalVal * 100);

    const options = {
      amount: razorpayAmount,
      currency: "INR", // standard INR test currency, UI maps this with 1:1 ratio
      receipt: `receipt_${Date.now()}`,
      notes: {
        customerName,
        customerPhone,
        receiverName,
        receiverPhone,
        deliveryAddress,
        landmark: landmark || "",
        pincode,
        specialInstructions: specialInstructions || "",
        subtotal: calculatedSubtotal.toString(),
        coinDiscount: coinDiscountVal.toString(),
        promoDiscount: promoDiscountVal.toString(),
        tax: taxVal.toString(),
        packingFee: activePackingFee.toString(),
        deliveryFee: activeDeliveryFee.toString(),
        gstPercent: (getSettingNumber(settings, "gst_percent") ?? 8).toString(),
        grandTotal: grandTotalVal.toString(),
        coinsEarned: coinsEarned.toString(),
        couponCode: validatedCouponCode || "",
        deliveryDateTime: deliveryDateTime || ""
      }
    };

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const isMock = !keyId || keyId === "your_razorpay_key" || !keySecret || keySecret === "your_razorpay_secret" || razorpayAmount < 100;

    let orderId = `order_mock_${Date.now()}`;
    let amount = razorpayAmount;
    let currency = "INR";

    if (!isMock) {
      const razorpayOrder = await razorpay.orders.create(options);
      orderId = razorpayOrder.id;
      amount = razorpayOrder.amount;
      currency = razorpayOrder.currency;
    }

    return NextResponse.json({
      success: true,
      isMock,
      keyId: isMock ? "rzp_test_mock" : keyId,
      orderId,
      amount,
      currency,
      totals: {
        subtotal: calculatedSubtotal,
        coinDiscount: coinDiscountVal,
        promoDiscount: promoDiscountVal,
        tax: taxVal,
        grandTotal: grandTotalVal,
        coinsEarned
      },
      validatedItems
    });

  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    const errorMsg = error.error?.description || error.description || error.message || "Unknown payment creation error.";
    return NextResponse.json({ success: false, error: errorMsg }, { status: 500 });
  }
}
