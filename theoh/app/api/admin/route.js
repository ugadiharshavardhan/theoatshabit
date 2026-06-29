import { NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { supabase } from "@/app/lib/supabaseClient";
import { isAdminAuthenticated } from "@/app/lib/adminAuth";
import {
  updateOrderStatus,
  getAdminLogs,
  createProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  updateCategory,
  deleteCategory,
  createAddon,
  updateAddon,
  deleteAddon,
  createOffer,
  updateOffer,
  deleteOffer,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  adjustWalletCoins,
  updateSettings,
  createUpdate,
  updateUpdate,
  deleteUpdate,
  createEvent,
  updateEvent,
  deleteEvent,
  createUpcomingItem,
  updateUpcomingItem,
  deleteUpcomingItem,
  getEventRegistrations
} from "@/app/lib/dbService";

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    // 1. Fetch tables parallelly to compile dashboard stats and CRUD indexes
    // Fetch user_details safely — table may not exist in all environments
    let userDetailsMap = {};
    try {
      const { data: udRows, error: udError } = await supabase
        .from("user_details")
        .select("phone, customer_name, delivery_address");
      if (!udError && udRows) {
        udRows.forEach(u => {
          userDetailsMap[u.phone] = {
            name: u.customer_name,
            address: u.delivery_address
          };
        });
      }
    } catch (_) {
      // user_details table not available — fall back to PROFILE- rows
    }

    const [
      ordersRes,
      categoriesRes,
      productsRes,
      addonsRes,
      offersRes,
      couponsRes,
      walletsRes,
      settingsRes,
      logsRes,
      updatesRes,
      eventsRes
    ] = await Promise.all([
      supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("id", { ascending: true }),
      supabase.from("products").select("*, categories(name)").order("id", { ascending: true }),
      supabase.from("product_addons").select("*").order("id", { ascending: true }),
      supabase.from("offers").select("*").order("created_at", { ascending: false }),
      supabase.from("coupons").select("*").order("created_at", { ascending: false }),
      supabase.from("coin_wallet").select("*"),
      supabase.from("settings").select("*"),
      supabase.from("admin_order_logs").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("business_updates").select("*").order("created_at", { ascending: false }),
      supabase.from("events").select("*").order("event_date", { ascending: true })
    ]);

    if (ordersRes.error) throw ordersRes.error;
    if (categoriesRes.error) throw categoriesRes.error;
    if (productsRes.error) throw productsRes.error;
    if (addonsRes.error) throw addonsRes.error;
    if (offersRes.error) throw offersRes.error;
    if (couponsRes.error) throw couponsRes.error;
    if (walletsRes.error) throw walletsRes.error;
    if (settingsRes.error) throw settingsRes.error;
    if (logsRes.error) throw logsRes.error;

    const allOrders = ordersRes.data || [];
    const profileOrders = allOrders.filter(o => o.id.startsWith("PROFILE-"));
    const orders = allOrders.filter(o => !o.id.startsWith("PROFILE-"));
    const categories = categoriesRes.data || [];
    
    // Map products list to display nested categories name and parse subCategory
    const products = (productsRes.data || []).map(p => {
      let subCategory = "regular";
      let cleanDescription = p.description || "";
      if (cleanDescription.includes(" || sub_category:")) {
        const parts = cleanDescription.split(" || sub_category:");
        cleanDescription = parts[0];
        subCategory = parts[1].trim();
      } else if (p.name === "High Protein Oats Chocolate" || p.name === "All Mix Oats (Fruits & Nuts)") {
        subCategory = "oats signature";
      }
      return {
        ...p,
        description: cleanDescription,
        subCategory,
        categoryName: p.categories?.name || "Sushi"
      };
    });
    
    const addons = addonsRes.data || [];
    const offers = offersRes.data || [];
    const coupons = couponsRes.data || [];
    const wallets = walletsRes.data || [];
    const settingsList = settingsRes.data || [];
    const logs = logsRes.data || [];

    // Format settings map
    const settings = {};
    settingsList.forEach((s) => {
      settings[s.key] = s.value;
    });

    // 2. Compute Dashboard Statistics
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const todayOrders = orders.filter(
      (o) => new Date(o.created_at).getTime() >= startOfToday
    );

    const todayRevenue = todayOrders.reduce((sum, o) => sum + parseFloat(o.grand_total || 0), 0);
    const todayCoinsIssued = todayOrders.reduce((sum, o) => sum + (o.coins_earned || 0), 0);
    const todayCustomers = new Set(todayOrders.map((o) => o.customer_phone)).size;

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.grand_total || 0), 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const totalCoinsAwarded = orders.reduce((sum, o) => sum + (o.coins_earned || 0), 0);

    const pendingOrdersCount = orders.filter((o) => o.status === "Pending").length;
    const preparingOrdersCount = orders.filter(
      (o) => o.status === "Culinary Preparation" || o.status === "Preparing"
    ).length;
    const deliveredOrdersCount = orders.filter(
      (o) => o.status === "Delivered & Plated" || o.status === "Delivered"
    ).length;
    const cancelledOrdersCount = orders.filter((o) => o.status === "Cancelled").length;

    const stats = {
      todayRevenue: parseFloat(todayRevenue.toFixed(2)),
      todayOrdersCount: todayOrders.length,
      pendingOrdersCount,
      preparingOrdersCount,
      deliveredOrdersCount,
      cancelledOrdersCount,
      todayCustomersCount: todayCustomers,
      todayCoinsIssued,
      
      // Total metrics
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      totalOrders,
      avgOrderValue: parseFloat(avgOrderValue.toFixed(2)),
      totalCoinsAwarded
    };

    // 3. Consolidated Customers Table
    // Seed from wallet entries (phone-keyed)
    const customerMap = {};
    wallets.forEach((w) => {
      // user_details is the authoritative profile store — check it first
      const ud = userDetailsMap[w.phone];
      customerMap[w.phone] = {
        phone: w.phone,
        name: ud?.name || "Lounge Guest",
        profileAddress: ud?.address || null,   // null means not yet set
        ordersCount: w.order_count || 0,
        totalSpend: 0,
        coinsBalance: w.balance || 0,
        couponsUsed: 0,
        lastOrderDate: null
      };
    });

    // PROFILE- (orders) rows are a secondary fallback for name & address
    profileOrders.forEach((prof) => {
      const phone = prof.customer_phone;
      const ud = userDetailsMap[phone];
      if (!customerMap[phone]) {
        customerMap[phone] = {
          phone,
          name: ud?.name || prof.customer_name,
          profileAddress: ud?.address || prof.delivery_address || null,
          ordersCount: 0,
          totalSpend: 0,
          coinsBalance: 0,
          couponsUsed: 0,
          lastOrderDate: null
        };
      } else {
        // user_details wins; only use PROFILE- row if user_details had nothing
        if (!customerMap[phone].profileAddress) {
          customerMap[phone].profileAddress = prof.delivery_address || null;
        }
        if (customerMap[phone].name === "Lounge Guest" && prof.customer_name) {
          customerMap[phone].name = ud?.name || prof.customer_name;
        }
      }
    });

    // Regular orders: only update stats — never touch name/address
    orders.forEach((ord) => {
      const phone = ord.customer_phone;
      if (!customerMap[phone]) {
        const ud = userDetailsMap[phone];
        customerMap[phone] = {
          phone,
          name: ud?.name || ord.customer_name,
          profileAddress: ud?.address || null,
          ordersCount: 0,
          totalSpend: 0,
          coinsBalance: 0,
          couponsUsed: 0,
          lastOrderDate: null
        };
      }
      const c = customerMap[phone];
      c.ordersCount += 1;
      c.totalSpend += parseFloat(ord.grand_total || 0);
      const ordTime = new Date(ord.created_at).getTime();
      if (!c.lastOrderDate || ordTime > new Date(c.lastOrderDate).getTime()) {
        c.lastOrderDate = ord.created_at;
      }
    });

    const customers = Object.values(customerMap).map((c) => ({
      ...c,
      address: c.profileAddress || "No profile address saved",
      totalSpend: parseFloat(c.totalSpend.toFixed(2))
    }));

    // 4. Consolidated Payments Table
    const payments = orders.map((ord) => ({
      paymentId: ord.razorpay_payment_id || `MOCK_PAY_${ord.id}`,
      orderId: ord.id,
      amount: parseFloat(ord.grand_total || 0),
      method: "Razorpay Gateway",
      status: ord.razorpay_signature ? "Paid" : "Pending",
      date: ord.created_at,
      customerName: ord.customer_name,
      customerPhone: ord.customer_phone
    }));

    // 5. Format kitchen orders queue list (include items array as well)
    const formattedOrders = orders.map((order) => {
      const itemsString = order.order_items
        ? order.order_items.map((item) => `${item.name} x${item.quantity}`).join(", ")
        : "No items";

      return {
        id: order.id,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        receiverName: order.receiver_name,
        receiverPhone: order.receiver_phone,
        landmark: order.landmark || "",
        pincode: order.pincode,
        specialInstructions: order.special_instructions || "",
        subtotal: parseFloat(order.subtotal || 0),
        coinDiscount: parseFloat(order.coin_discount || 0),
        promoDiscount: parseFloat(order.promo_discount || 0),
        tax: parseFloat(order.tax || 0),
        grandTotal: parseFloat(order.grand_total || 0),
        coinsEarned: order.coins_earned || 0,
        items: itemsString,
        itemsList: order.order_items || [],
        location: order.delivery_address,
        status: order.status,
        statusClass: order.status_class,
        createdAt: order.created_at,
        date: new Date(order.created_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        })
      };
    });

    let updates = [];
    if (updatesRes && !updatesRes.error) {
      updates = updatesRes.data || [];
    } else {
      console.warn("Failsafe: business_updates table not available:", updatesRes?.error?.message);
    }

    let events = [];
    if (eventsRes && !eventsRes.error) {
      events = eventsRes.data || [];
    } else {
      console.warn("Failsafe: events table not available:", eventsRes?.error?.message);
    }

    // Safely fetch upcoming_items with fallback
    let upcomingItems = [];
    try {
      const { data: upcomingData, error: upcomingError } = await supabase.from('upcoming_items').select('*').order('created_at', { ascending: false });
      if (!upcomingError && upcomingData) {
        upcomingItems = upcomingData;
      }
    } catch (e) {
      console.warn("Upcoming items failsafe", e);
    }

    // Safely fetch contact submissions with fallback
    let contacts = [];
    try {
      const { data: contactsData, error: contactsError } = await supabase.from('contact_submissions').select('*').order('created_at', { ascending: false });
      if (!contactsError && contactsData) {
        contacts = contactsData;
      }
    } catch (e) {
      console.warn("Contact submissions failsafe", e);
    }

    return NextResponse.json({
      success: true,
      stats,
      orders: formattedOrders,
      categories,
      products,
      addons,
      offers,
      coupons,
      customers,
      payments,
      settings,
      logs,
      updates,
      events,
      upcomingItems,
      contacts
    });

  } catch (error) {
    console.error("Error retrieving admin details:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    if (!action) {
      return NextResponse.json({ success: false, error: "Action is required." }, { status: 400 });
    }

    let result;

    switch (action) {
      case "update-order-status": {
        const { orderId, status, statusClass } = body;
        result = await updateOrderStatus(orderId, status, statusClass);
        break;
      }
      case "product-create": {
        result = await createProduct(body.product);
        break;
      }
      case "product-update": {
        result = await updateProduct(body.id, body.product);
        break;
      }
      case "product-delete": {
        result = await deleteProduct(body.id);
        break;
      }
      case "category-create": {
        result = await createCategory(body.category);
        break;
      }
      case "category-update": {
        result = await updateCategory(body.id, body.category);
        break;
      }
      case "category-delete": {
        result = await deleteCategory(body.id);
        break;
      }
      case "addon-create": {
        if (body.addon.category_id === "all") {
          const { data: allCats, error: catError } = await supabase.from("categories").select("id");
          if (catError) throw catError;
          const inserts = allCats.map(c => ({
            category_id: c.id,
            name: body.addon.name,
            price: body.addon.price
          }));
          const { error } = await supabase.from("product_addons").insert(inserts);
          if (error) throw error;
          result = { success: true };
        } else {
          result = await createAddon(body.addon);
        }
        break;
      }
      case "addon-update": {
        if (body.ids && Array.isArray(body.ids)) {
          const { error } = await supabase
            .from("product_addons")
            .update({ name: body.addon.name, price: body.addon.price })
            .in("id", body.ids);
          if (error) throw error;
          result = { success: true };
        } else {
          result = await updateAddon(body.id, body.addon);
        }
        break;
      }
      case "addon-delete": {
        if (body.ids && Array.isArray(body.ids)) {
          const { error } = await supabase
            .from("product_addons")
            .delete()
            .in("id", body.ids);
          if (error) throw error;
          result = { success: true };
        } else {
          result = await deleteAddon(body.id);
        }
        break;
      }
      case "offer-create": {
        result = await createOffer(body.offer);
        break;
      }
      case "offer-update": {
        result = await updateOffer(body.id, body.offer);
        break;
      }
      case "offer-delete": {
        result = await deleteOffer(body.id);
        break;
      }
      case "coupon-create": {
        result = await createCoupon(body.coupon);
        break;
      }
      case "coupon-update": {
        result = await updateCoupon(body.code, body.coupon);
        break;
      }
      case "coupon-delete": {
        result = await deleteCoupon(body.code);
        break;
      }
      case "coin-adjust": {
        const { phone, actionType, amount } = body;
        result = await adjustWalletCoins(phone, actionType, parseInt(amount, 10));
        break;
      }
      case "settings-update": {
        result = await updateSettings(body.settings);
        break;
      }
      case "update-create": {
        result = await createUpdate(body.update);
        break;
      }
      case "update-update": {
        result = await updateUpdate(body.id, body.update);
        break;
      }
      case "update-delete": {
        result = await deleteUpdate(body.id);
        break;
      }
      case "event-create": {
        result = await createEvent(body.event);
        break;
      }
      case "event-update": {
        result = await updateEvent(body.id, body.event);
        break;
      }
      case "event-delete": {
        result = await deleteEvent(body.id);
        break;
      }
      case "upcoming-create": {
        result = await createUpcomingItem(body.upcomingItem);
        break;
      }
      case "upcoming-update": {
        result = await updateUpcomingItem(body.id, body.upcomingItem);
        break;
      }
      case "upcoming-delete": {
        result = await deleteUpcomingItem(body.id);
        break;
      }
      case "event-registrations-get": {
        result = await getEventRegistrations(body.eventId);
        break;
      }
      default:
        return NextResponse.json({ success: false, error: `Invalid action '${action}'` }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Operation '${action}' completed successfully.`,
      data: result
    });

  } catch (error) {
    console.error("Admin POST mutation failure:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
