"use client";

import { useState, useEffect } from "react";
import AdminDashboard from "../components/AdminDashboard";
import { parseJsonResponse } from "../lib/fetchJson";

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

  // Audio synthesizer function for new order alerts
  const triggerOrderChime = (order) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const now = ctx.currentTime;
      
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(783.99, now); // G5 note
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
      osc2.frequency.setValueAtTime(1046.50, now + 0.12); // C6 note
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.15, now + 0.17);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.6);

      // Desktop visual notifications trigger
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          Notification.requestPermission();
        }
        if (Notification.permission === "granted") {
          new Notification(`🔔 New Order #${order.id}`, {
            body: `Guest Name: ${order.customerName} | Grand Total: ₹${parseFloat(order.grandTotal || 0).toFixed(2)}`
          });
        }
      }
    } catch (e) {
      console.warn("Chime synthesizer audio play failed:", e);
    }
  };

  const fetchAdminData = async ({ playChime = true } = {}) => {
    try {
      setIsSyncing(true);
      const res = await fetch(`/api/admin?_=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache, no-store" }
      });
      if (res.status === 401) {
        setIsAdminAuthed(false);
        return false;
      }
      const data = await parseJsonResponse(res);
      if (data.success) {
        setAdminStats(data.stats);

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

        setAdminLogs(data.logs);
        setAdminCategories(data.categories);
        setAdminProducts(data.products);
        setAdminAddons(data.addons);
        setAdminCoupons(data.coupons);
        setAdminCustomers(data.customers);
        setAdminPayments(data.payments);
        setAdminSettings({ ...data.settings });
        setAdminUpdates(data.updates || []);
        setAdminEvents(data.events || []);
        setAdminUpcomingItems(data.upcomingItems || []);
        setAdminContacts(data.contacts || []);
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

  // Poll kitchen queues and overview stats periodically (only when authenticated)
  useEffect(() => {
    if (!isAdminAuthed) return;
    fetchAdminData({ playChime: false });
    const interval = setInterval(() => fetchAdminData({ playChime: true }), 5000);
    return () => clearInterval(interval);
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
        fetchAdminData();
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
        onRefreshData={() => fetchAdminData({ playChime: false })}
        isSyncing={isSyncing}
        onAuthChange={setIsAdminAuthed}
      />
    </div>
  );
}
