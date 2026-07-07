"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Award, Package, MapPin, Coins, Phone, Mail } from "lucide-react";
import LocationVerifierModal from "./LocationVerifierModal";
import OrderDetailsModal from "./OrderDetailsModal";
import { getOrderDisplayId } from "../lib/orderNumber";
import { normalizeProfileAddress } from "../lib/profileAddress";
import { hasMapLinkInAddress } from "../lib/delivery";
import { getRestaurantMapLink } from "../lib/restaurantLocation";
import { isActiveOrderStatus, isPreviousOrderStatus } from "../lib/orderStatus";

function getDisplayAddress(addr) {
  return normalizeProfileAddress(addr);
}

export default function UserDashboard({ userCoins, orderHistory, onFetchProfile, activePhone }) {
  const [phoneInput, setPhoneInput] = useState("");
  const [syncedProfile, setSyncedProfile] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLocationVerifierOpen, setIsLocationVerifierOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deskSettings, setDeskSettings] = useState(null);
  const [deskSettingsLoading, setDeskSettingsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/menu")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setDeskSettings(data.settings);
        }
      })
      .catch((err) => console.error("Failed to load desk settings:", err))
      .finally(() => setDeskSettingsLoading(false));
  }, []);

  const onFetchProfileRef = useRef(onFetchProfile);
  onFetchProfileRef.current = onFetchProfile;

  const syncProfile = useCallback(async (phone) => {
    const active = (phone || "").trim();
    if (!active) return null;
    try {
      const res = await fetch(`/api/user?phone=${encodeURIComponent(active)}`);
      const data = await res.json();
      if (data.success) {
        setSyncedProfile({
          customerName: data.wallet.customerName,
          deliveryAddress: data.wallet.deliveryAddress,
          phone: data.wallet.phone
        });
        if (onFetchProfileRef.current) {
          onFetchProfileRef.current(
            data.wallet.balance,
            data.orders || [],
            active,
            data.wallet.favorites
          );
        }
        return data;
      }
    } catch (err) {
      console.error("Profile sync error:", err);
    }
    return null;
  }, []);

  const hasActiveOrders = (Array.isArray(orderHistory) ? orderHistory : []).some((order) =>
    isActiveOrderStatus(order.status)
  );

  useEffect(() => {
    const storedPhone = activePhone || (typeof window !== "undefined" ? localStorage.getItem("theoh_phone") : null);
    const active = storedPhone || "";
    setPhoneInput(active);
    if (!active) return;

    syncProfile(active);

    // Poll only while there are in-progress orders (e.g. admin marks delivered)
    if (!hasActiveOrders) return undefined;

    const interval = setInterval(() => syncProfile(active), 60000);
    return () => clearInterval(interval);
  }, [activePhone, hasActiveOrders, syncProfile]);

  // Edit profile state variables
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editAddress, setEditAddress] = useState("");

  const handleSync = async () => {
    if (!phoneInput.trim()) return;
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const data = await syncProfile(phoneInput);
      if (data?.success) {
        setSuccessMsg(`Lounge profile synced! Active balance: ${data.wallet.balance} coins.`);
      } else {
        setErrorMsg(data?.error || "Profile not found.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Connection failure while querying guest database.");
    }
  };

  const handleSaveProfile = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    const phoneToSave = (phoneInput || syncedProfile?.phone || "").trim();
    const digits = phoneToSave.replace(/[^0-9]/g, "");

    if (!phoneToSave || digits.length < 10) {
      setErrorMsg("Please enter a valid phone number and click Access Suite before saving your profile.");
      return;
    }

    if (!editName.trim()) {
      setErrorMsg("Please enter your name.");
      return;
    }

    if (!editAddress.trim() || !hasMapLinkInAddress(editAddress)) {
      setErrorMsg("Please pin your delivery location on the map.");
      return;
    }

    try {
      const res = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneToSave,
          customerName: editName.trim(),
          deliveryAddress: editAddress.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setPhoneInput(phoneToSave);
        setSyncedProfile({
          customerName: editName.trim(),
          deliveryAddress: editAddress.trim(),
          phone: phoneToSave
        });
        setIsEditing(false);
        setSuccessMsg("Profile saved successfully!");
        if (onFetchProfile) {
          onFetchProfile(userCoins, orderHistory, phoneToSave);
        }
        if (typeof window !== "undefined") {
          localStorage.setItem("theoh_phone", phoneToSave);
        }
      } else {
        setErrorMsg(data.error || "Failed to update profile.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Connection failure during profile update.");
    }
  };



  const formatAddressForDisplay = (addr) => {
    if (!addr) return "";
    if (addr.includes(" || Map: ")) {
      return addr.split(" || Map: ")[0];
    }
    return addr;
  };

  const getMapLink = (addr) => {
    if (!addr) return null;
    if (addr.includes(" || Map: ")) {
      return addr.split(" || Map: ")[1];
    }
    return null;
  };

  const getEmbedUrl = (addr) => {
    if (!addr) return "";
    let searchStr = addr;
    if (addr.includes(" || Map: ")) {
      const parts = addr.split(" || Map: ");
      const mapLink = parts[1];
      const match = mapLink.match(/query=([^&]+)/);
      if (match) {
        searchStr = match[1];
      } else {
        searchStr = parts[0];
      }
    }
    return `https://maps.google.com/maps?q=${encodeURIComponent(searchStr)}&z=15&output=embed`;
  };

  const startEditing = () => {
    const activePhone = (phoneInput || syncedProfile?.phone || "").trim();
    if (!activePhone || activePhone.replace(/[^0-9]/g, "").length < 10) {
      setErrorMsg("Enter your phone number and click Access Suite before updating your address.");
      return;
    }
    setPhoneInput(activePhone);
    setEditName(syncedProfile ? syncedProfile.customerName : "User");
    setEditAddress(getDisplayAddress(syncedProfile?.deliveryAddress) || "");
    setIsEditing(true);
    setErrorMsg("");
  };

  const displayHistory = Array.isArray(orderHistory) ? orderHistory : [];
  const activeOrders = displayHistory.filter((order) => isActiveOrderStatus(order.status));
  const previousOrders = displayHistory.filter((order) => isPreviousOrderStatus(order.status));
  const hasAccessedSuite = Boolean(syncedProfile || (phoneInput.trim() && phoneInput.replace(/[^0-9]/g, "").length >= 10));

  const orderHasFullBreakdown = (order) =>
    Array.isArray(order?.itemsList) &&
    order.itemsList.length > 0 &&
    order.itemsList.some((item) => parseFloat(item.price || 0) > 0) &&
    parseFloat(order.subtotal || 0) > 0;

  const openOrderDetails = async (order) => {
    if (!orderHasFullBreakdown(order) && phoneInput.trim()) {
      const data = await syncProfile(phoneInput);
      const refreshed = data?.orders?.find((entry) => entry.id === order.id);
      setSelectedOrder(refreshed || order);
      return;
    }
    setSelectedOrder(order);
  };

  const renderOrderRow = (order, idx) => (
    <div key={order.id || idx} className="order-row">
      <span className="order-id">{getOrderDisplayId(order) || "Confirmed"}</span>
      <span className="order-date">{order.date}</span>
      <span className="order-items" title={order.items}>{order.items}</span>
      <span className="order-total">₹{Number(order.total || order.grandTotal || 0).toFixed(2)}</span>
      <span className={`order-status ${order.statusClass || "processing"}`}>
        <span className="status-dot"></span> {order.status}
      </span>
      <button
        type="button"
        className="order-details-btn"
        onClick={() => openOrderDetails(order)}
      >
        View Details
      </button>
    </div>
  );

  const renderOrdersSection = (title, orders, emptyTitle, emptyDesc) => (
    <div className="orders-section-block">
      <h5 className="orders-section-title">{title}</h5>
      {orders.length > 0 && (
        <div className="orders-table-header">
          <span>Order</span>
          <span>Date</span>
          <span>Selections</span>
          <span>Total Bill</span>
          <span>Status</span>
          <span>Details</span>
        </div>
      )}
      <div className="orders-list">
        {orders.length === 0 ? (
          <div className="orders-empty-state orders-empty-state-compact">
            <p className="orders-empty-title">{emptyTitle}</p>
            <p className="orders-empty-desc">{emptyDesc}</p>
          </div>
        ) : (
          orders.map(renderOrderRow)
        )}
      </div>
    </div>
  );

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-header">
        <span className="dashboard-subtitle">MY ACCOUNT</span>
        <h2 className="dashboard-title">
          {syncedProfile ? `Welcome back, ${syncedProfile.customerName}` : "Your THE OH ! Profile"}
        </h2>
        <p className="dashboard-welcome">Enter your phone number to access your loyalty rewards, order history, and saved delivery address.</p>
        
        <div className="dashboard-phone-sync">
          <div className="dashboard-phone-row">
            <input
              type="text"
              className="dashboard-phone-input"
              placeholder="+91 9876543210"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
            <button onClick={handleSync} className="user-panel-btn dashboard-sync-btn">
              Access My Profile
            </button>
          </div>
          {errorMsg && <p className="dashboard-msg dashboard-msg-error">{errorMsg}</p>}
          {successMsg && <p className="dashboard-msg dashboard-msg-success">{successMsg}</p>}
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Loyalty Reward Cards */}
        <div className="dashboard-card reward-card glass-effect">
          <div className="card-header-icon">
            <Award className="icon-gold" size={20} />
            <h4>Loyalty Rewards</h4>
          </div>
          <div className="reward-content">
            <p className="coins-value">{userCoins}</p>
            <p className="coins-label">Loyalty Coins Balance</p>
            <div className="reward-progress-track">
              <div className="reward-progress-fill" style={{ width: `${Math.min(100, (userCoins/1000)*100)}%` }}></div>
            </div>
            <p className="reward-footer-desc">Earn 2% of your order total as Loyalty Coins. Redeem 1 Coin for ₹1 on your next order.</p>
          </div>
        </div>

        {/* Reserve Desk — synced from admin Console Settings */}
        <div className="dashboard-card glass-effect">
          <div className="card-header-icon">
            <Phone size={20} className="icon-primary" />
            <h4>Contact Us</h4>
          </div>
          <div className="address-content" style={{ marginTop: "10px" }}>
            {deskSettingsLoading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div className="skeleton" style={{ height: "16px", width: "45%", marginBottom: "4px" }} />
                <div className="skeleton" style={{ height: "14px", width: "70%" }} />
                <div className="skeleton" style={{ height: "14px", width: "85%" }} />
                <div className="skeleton" style={{ height: "14px", width: "90%" }} />
                <div className="skeleton" style={{ height: "12px", width: "50%", marginTop: "4px" }} />
              </div>
            ) : deskSettings ? (
              <>
                <p style={{ fontWeight: 600, fontSize: "14px", color: "#111", margin: "0 0 12px" }}>
                  {deskSettings.restaurant_name || "THE OH !"}
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#444" }}>
                  {deskSettings.restaurant_phone && (
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                      <Phone size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                      <a href={`tel:${deskSettings.restaurant_phone.replace(/\s/g, "")}`} style={{ color: "#111", textDecoration: "none" }}>
                        {deskSettings.restaurant_phone}
                      </a>
                    </div>
                  )}
                  {deskSettings.restaurant_email && (
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                      <Mail size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                      <a href={`mailto:${deskSettings.restaurant_email}`} style={{ color: "#111", textDecoration: "none" }}>
                        {deskSettings.restaurant_email}
                      </a>
                    </div>
                  )}
                  {deskSettings.restaurant_address && (
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                      <MapPin size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                      <a
                        href={getRestaurantMapLink(deskSettings)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#111", textDecoration: "none" }}
                      >
                        {deskSettings.restaurant_address}
                      </a>
                    </div>
                  )}
                </div>
                {(deskSettings.open_time || deskSettings.close_time) && (
                  <p style={{ fontSize: "12px", color: "#666", marginTop: "12px", marginBottom: 0 }}>
                    Hours: {deskSettings.open_time || "—"} – {deskSettings.close_time || "—"}
                  </p>
                )}
              </>
            ) : (
              <p style={{ fontSize: "13px", color: "#666", margin: 0 }}>Contact details are temporarily unavailable.</p>
            )}
          </div>
        </div>

        {/* Address Card */}
        <div className="dashboard-card address-card glass-effect">
          <div className="card-header-icon">
            <MapPin size={20} className="icon-primary" />
            <h4>My Delivery Address</h4>
          </div>
          
          {isEditing ? (
            <div className="address-content" style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "10px" }}>
              <input 
                type="text" 
                placeholder="Resident Name" 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)}
                style={{ background: "rgba(0, 0, 0, 0.05)", border: "1px solid rgba(0, 0, 0, 0.15)", color: "#111", padding: "8px", borderRadius: "4px", fontSize: "13px" }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <span style={{ fontSize: "11px", color: "#111", fontWeight: "600" }}>Delivery Address (map pin required)</span>
                <p style={{ fontSize: "11px", color: "#666", margin: 0, lineHeight: 1.5 }}>
                  Pin your exact location on the map — text address entry is not allowed.
                </p>
                <button
                  type="button"
                  className="use-current-location-btn"
                  onClick={() => setIsLocationVerifierOpen(true)}
                >
                  <MapPin size={14} /> Pin Location on Map
                </button>
                {editAddress && hasMapLinkInAddress(editAddress) && (
                  <>
                    <p style={{ fontSize: "12px", color: "#444", margin: "4px 0 0" }}>{formatAddressForDisplay(editAddress)}</p>
                    <div style={{ width: "100%", height: "120px", borderRadius: "8px", overflow: "hidden", border: "1px solid rgba(0,0,0,0.08)" }}>
                      <iframe
                        title="Edit Profile Address Map"
                        width="100%"
                        height="100%"
                        frameBorder="0"
                        src={getEmbedUrl(editAddress)}
                        style={{ border: 0 }}
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="dashboard-profile-actions">
                <button 
                  onClick={handleSaveProfile}
                  className="user-panel-btn dashboard-action-btn"
                >
                  Save
                </button>
                <button 
                  onClick={() => setIsEditing(false)}
                  className="dashboard-action-btn dashboard-action-btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="address-content">
              <p className="resident-name">
                {syncedProfile ? syncedProfile.customerName : "User"}
              </p>
              <p className="resident-address" style={{ fontSize: "13px", color: "#444", margin: "5px 0" }}>
                {getDisplayAddress(syncedProfile?.deliveryAddress)
                  ? formatAddressForDisplay(syncedProfile.deliveryAddress)
                  : "Not added"}
              </p>
              
              {getDisplayAddress(syncedProfile?.deliveryAddress) && (
                <div style={{ width: "100%", height: "140px", borderRadius: "8px", overflow: "hidden", marginTop: "10px", border: "1px solid rgba(0,0,0,0.08)", marginBottom: "10px" }}>
                  <iframe
                    title="Profile View Address Map"
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    src={getEmbedUrl(syncedProfile.deliveryAddress)}
                    style={{ border: 0 }}
                  ></iframe>
                </div>
              )}

              {getMapLink(getDisplayAddress(syncedProfile?.deliveryAddress)) && (
                <div style={{ marginBottom: "10px" }}>
                  <a 
                    href={getMapLink(syncedProfile.deliveryAddress)}
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ fontSize: "11px", color: "var(--primary-brand)", textDecoration: "underline", fontWeight: "600", display: "inline-flex", alignItems: "center", gap: "4px" }}
                  >
                    📍 Open in Google Maps
                  </a>
                </div>
              )}

              <p className="resident-phone" style={{ marginBottom: "10px" }}>
                Phone: {syncedProfile ? syncedProfile.phone : "+91 9876543210"}
              </p>
              <button onClick={startEditing} className="edit-address-btn">Update Delivery Address</button>
            </div>
          )}
        </div>

        {/* Recent Orders Card */}
        <div className="dashboard-card orders-card span-2 glass-effect">
          <div className="card-header-icon">
            <Package size={20} className="icon-primary" />
            <h4>Order History</h4>
          </div>
          
          <div className="orders-table-wrapper">
            {!hasAccessedSuite ? (
              <div className="orders-empty-state">
                <Package size={28} strokeWidth={1.5} className="orders-empty-icon" />
                <p className="orders-empty-title">No orders</p>
                <p className="orders-empty-desc">
                  Enter your mobile number and tap Access My Profile to view your order history.
                </p>
              </div>
            ) : displayHistory.length === 0 ? (
              <div className="orders-empty-state">
                <Package size={28} strokeWidth={1.5} className="orders-empty-icon" />
                <p className="orders-empty-title">No orders</p>
                <p className="orders-empty-desc">
                  You haven’t placed an order yet. Your history will appear here after your first bowl.
                </p>
              </div>
            ) : (
              <>
                {renderOrdersSection(
                  "Current Orders",
                  activeOrders,
                  "No active orders",
                  "New orders appear here until the kitchen marks them as delivered."
                )}
                {renderOrdersSection(
                  "Previous Orders",
                  previousOrders,
                  "No previous orders",
                  "Completed orders move here after admin marks them as delivered."
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <LocationVerifierModal 
        isOpen={isLocationVerifierOpen} 
        onClose={() => setIsLocationVerifierOpen(false)} 
        onConfirm={setEditAddress} 
      />

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          settings={deskSettings || {}}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}

