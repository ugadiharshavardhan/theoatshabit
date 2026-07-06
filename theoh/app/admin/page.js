"use client";

import { useState, useEffect } from "react";
import AdminDashboard from "../components/AdminDashboard";
import { parseJsonResponse } from "../lib/fetchJson";
import { ADMIN_SECTION_KEYS } from "../lib/adminSyncSections";
import { appendDateRangeSearchParams } from "../lib/adminDateRange";

export default function AdminPage() {
  const [menuItems, setMenuItems] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [adminLogs, setAdminLogs] = useState([]);
  const [adminCategories, setAdminCategories] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [adminAddons, setAdminAddons] = useState([]);
  const [adminCoupons, setAdminCoupons] = useState([]);
  const [adminCustomers, setAdminCustomers] = useState([]);
  const [adminPayments, setAdminPayments] = useState([]);
  const [adminSettings, setAdminSettings] = useState({});
  const [adminUpdates, setAdminUpdates] = useState([]);
  const [adminEvents, setAdminEvents] = useState([]);
  const [adminUpcomingItems, setAdminUpcomingItems] = useState([]);
  const [adminContacts, setAdminContacts] = useState([]);
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const triggerOrderChime = (order) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(783.99, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.15, now + 0.05);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.4);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(1046.50, now + 0.12);
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.15, now + 0.17);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.6);

      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          Notification.requestPermission();
        }
        if (Notification.permission === "granted") {
          new Notification(`🔔 New Order ${order.displayOrderId || (order.orderNumber ? `#${String(order.orderNumber).padStart(6, "0")}` : `#${order.id}`)}`, {
            body: `Guest Name: ${order.customerName} | Grand Total: ₹${parseFloat(order.grandTotal || 0).toFixed(2)}`
          });
        }
      }
    } catch (e) {
      console.warn("Chime synthesizer audio play failed:", e);
    }
  };

  const applyAdminPayload = (data, { playChime = false, section = null } = {}) => {
    const keys = section && ADMIN_SECTION_KEYS[section]
      ? ADMIN_SECTION_KEYS[section]
      : Object.keys(data).filter((k) => k !== "success" && k !== "section");

    if (keys.includes("stats") && data.stats !== undefined) {
      setAdminStats(data.stats);
    }

    if (keys.includes("orders") && data.orders !== undefined) {
      setActiveOrders((prevOrders) => {
        if (
          playChime &&
          prevOrders &&
          prevOrders.length > 0 &&
          data.orders &&
          data.orders.length > prevOrders.length
        ) {
          const prevIds = prevOrders.map((o) => o.id);
          const newOrders = data.orders.filter((o) => !prevIds.includes(o.id));
          if (newOrders.length > 0) {
            triggerOrderChime(newOrders[0]);
          }
        }
        return data.orders;
      });
    }

    if (keys.includes("logs") && data.logs !== undefined) setAdminLogs(data.logs);
    if (keys.includes("categories") && data.categories !== undefined) setAdminCategories(data.categories);
    if (keys.includes("products") && data.products !== undefined) setAdminProducts(data.products);
    if (keys.includes("addons") && data.addons !== undefined) setAdminAddons(data.addons);
    if (keys.includes("coupons") && data.coupons !== undefined) setAdminCoupons(data.coupons);
    if (keys.includes("customers") && data.customers !== undefined) setAdminCustomers(data.customers);
    if (keys.includes("payments") && data.payments !== undefined) setAdminPayments(data.payments);
    if (keys.includes("settings") && data.settings !== undefined) setAdminSettings({ ...data.settings });
    if (keys.includes("updates") && data.updates !== undefined) setAdminUpdates(data.updates || []);
    if (keys.includes("events") && data.events !== undefined) setAdminEvents(data.events || []);
    if (keys.includes("upcomingItems") && data.upcomingItems !== undefined) {
      setAdminUpcomingItems(data.upcomingItems || []);
    }
    if (keys.includes("contacts") && data.contacts !== undefined) setAdminContacts(data.contacts || []);
  };

  const fetchAdminData = async ({ section = "dashboard", playChime = false, dateRange = null } = {}) => {
    try {
      setIsSyncing(true);
      const params = new URLSearchParams({
        section,
        _: String(Date.now())
      });
      if (dateRange) {
        appendDateRangeSearchParams(params, dateRange);
      }
      const res = await fetch(`/api/admin?${params.toString()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache, no-store" }
      });
      if (res.status === 401) {
        setIsAdminAuthed(false);
        return false;
      }
      const data = await parseJsonResponse(res);
      if (data.success) {
        applyAdminPayload(data, { playChime, section: data.section || section });
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to fetch admin dashboard indexes:", err);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  // Load all admin data once after login — sync button refreshes active tab only
  useEffect(() => {
    if (!isAdminAuthed) return;
    fetchAdminData({ section: "all", playChime: false });
  }, [isAdminAuthed]);

  const handleUpdateOrderStatus = async (orderId, newStatus, statusClass) => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-order-status",
          orderId,
          status: newStatus,
          statusClass
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchAdminData({ section: "orders", playChime: false });
      }
    } catch (err) {
      console.error("Failed to update status on admin dashboard:", err);
    }
  };

  return (
    <div style={{ background: "#0A0B09", minHeight: "100vh", padding: "0" }}>
      <AdminDashboard
        menuItems={menuItems}
        activeOrders={activeOrders}
        stats={adminStats}
        logs={adminLogs}
        categories={adminCategories}
        products={adminProducts}
        addons={adminAddons}
        coupons={adminCoupons}
        customers={adminCustomers}
        payments={adminPayments}
        settings={adminSettings}
        updates={adminUpdates}
        events={adminEvents}
        upcomingItems={adminUpcomingItems}
        contacts={adminContacts}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onRefreshData={(section, dateRange) =>
          fetchAdminData({ section: section || "dashboard", playChime: false, dateRange })
        }
        isSyncing={isSyncing}
        onAuthChange={setIsAdminAuthed}
      />
    </div>
  );
}
