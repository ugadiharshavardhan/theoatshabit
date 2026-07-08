"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Package, MapPin, Phone, Mail, User, Building2 } from "lucide-react";
import LocationVerifierModal from "./LocationVerifierModal";
import OrderDetailsModal from "./OrderDetailsModal";
import { getOrderDisplayId } from "../lib/orderNumber";
import { normalizeProfileAddress } from "../lib/profileAddress";
import { hasMapLinkInAddress } from "../lib/delivery";
import { getRestaurantMapLink } from "../lib/restaurantLocation";
import { isActiveOrderStatus, isPreviousOrderStatus, isDeliveredOrderStatus } from "../lib/orderStatus";
import { repeatOrderItemsToCart } from "../lib/repeatOrder";
import { notifyCartUpdate } from "./CartFloatingBar";
import LoadingButton from "./LoadingButton";

function getDisplayAddress(addr) {
  return normalizeProfileAddress(addr);
}

export default function UserDashboard({ userCoins, orderHistory, onFetchProfile, activePhone }) {
  const router = useRouter();
  const [phoneInput, setPhoneInput] = useState("");
  const [syncedProfile, setSyncedProfile] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLocationVerifierOpen, setIsLocationVerifierOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deskSettings, setDeskSettings] = useState(null);
  const [deskSettingsLoading, setDeskSettingsLoading] = useState(true);
  const [menuItems, setMenuItems] = useState([]);
  const [repeatOrderId, setRepeatOrderId] = useState(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [saveNameLoading, setSaveNameLoading] = useState(false);
  const [saveAddressLoading, setSaveAddressLoading] = useState(false);

  useEffect(() => {
    fetch("/api/menu")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setDeskSettings(data.settings);
        }
        if (data.success && Array.isArray(data.menu)) {
          setMenuItems(data.menu);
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
        setEditName(data.wallet.customerName || "User");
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
    if (!phoneInput.trim() || syncLoading) return;
    setErrorMsg("");
    setSuccessMsg("");
    setSyncLoading(true);
    try {
      const data = await syncProfile(phoneInput);
      if (data?.success) {
        setSuccessMsg("Profile synced successfully.");
      } else {
        setErrorMsg(data?.error || "Profile not found.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Connection failure while querying guest database.");
    } finally {
      setSyncLoading(false);
    }
  };

  const getPhoneToSave = () => (phoneInput || syncedProfile?.phone || "").trim();

  const validatePhone = (phoneToSave) => {
    const digits = phoneToSave.replace(/[^0-9]/g, "");
    return Boolean(phoneToSave && digits.length >= 10);
  };

  const handleSaveUserName = async () => {
    if (saveNameLoading) return;
    setErrorMsg("");
    setSuccessMsg("");

    const phoneToSave = getPhoneToSave();
    if (!validatePhone(phoneToSave)) {
      setErrorMsg("Enter a valid phone number and tap Access My Profile first.");
      return;
    }

    if (!editName.trim()) {
      setErrorMsg("Please enter your name.");
      return;
    }

    setSaveNameLoading(true);
    try {
      const res = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneToSave,
          customerName: editName.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setSyncedProfile((prev) => ({
          ...(prev || {}),
          customerName: editName.trim(),
          phone: phoneToSave
        }));
        setSuccessMsg("Name saved successfully!");
        if (onFetchProfile) {
          onFetchProfile(userCoins, orderHistory, phoneToSave);
        }
        if (typeof window !== "undefined") {
          localStorage.setItem("theoh_phone", phoneToSave);
        }
      } else {
        setErrorMsg(data.error || "Failed to save your name.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Connection failure during profile update.");
    } finally {
      setSaveNameLoading(false);
    }
  };

  const handleSaveAddress = async () => {
    if (saveAddressLoading) return;
    setErrorMsg("");
    setSuccessMsg("");

    const phoneToSave = getPhoneToSave();
    if (!validatePhone(phoneToSave)) {
      setErrorMsg("Enter a valid phone number and tap Access My Profile first.");
      return;
    }

    if (!editAddress.trim() || !hasMapLinkInAddress(editAddress)) {
      setErrorMsg("Please pin your delivery location on the map.");
      return;
    }

    const customerName = editName.trim() || syncedProfile?.customerName || "User";

    setSaveAddressLoading(true);
    try {
      const res = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneToSave,
          customerName,
          deliveryAddress: editAddress.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setPhoneInput(phoneToSave);
        setSyncedProfile({
          customerName,
          deliveryAddress: editAddress.trim(),
          phone: phoneToSave
        });
        setIsEditing(false);
        setSuccessMsg("Delivery address saved successfully!");
        if (onFetchProfile) {
          onFetchProfile(userCoins, orderHistory, phoneToSave);
        }
        if (typeof window !== "undefined") {
          localStorage.setItem("theoh_phone", phoneToSave);
        }
      } else {
        setErrorMsg(data.error || "Failed to update delivery address.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Connection failure during profile update.");
    } finally {
      setSaveAddressLoading(false);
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
    if (!validatePhone(getPhoneToSave())) {
      setErrorMsg("Enter your phone number and tap Access My Profile before updating your address.");
      return;
    }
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

  const loadMenuItems = async () => {
    try {
      const res = await fetch("/api/menu");
      const data = await res.json();
      if (data.success && Array.isArray(data.menu)) {
        setMenuItems(data.menu);
        return data.menu;
      }
    } catch (err) {
      console.error("Failed to load menu for repeat order:", err);
    }
    return menuItems;
  };

  const handleRepeatOrder = async (order) => {
    setErrorMsg("");
    setSuccessMsg("");
    setRepeatOrderId(order.id);

    try {
      const phone = (phoneInput || syncedProfile?.phone || activePhone || "").trim();
      let orderToRepeat = order;

      if (phone) {
        const data = await syncProfile(phone);
        const refreshed = data?.orders?.find((entry) => entry.id === order.id);
        if (refreshed) {
          orderToRepeat = refreshed;
        }
      } else if (!orderHasFullBreakdown(order)) {
        setErrorMsg("Access your profile with your phone number before repeating an order.");
        return;
      }

      const menu = await loadMenuItems();
      if (!menu.length) {
        setErrorMsg("Menu unavailable. Please try again.");
        return;
      }

      const existingCart =
        typeof window !== "undefined"
          ? JSON.parse(localStorage.getItem("theoh_cart") || "[]")
          : [];
      const result = repeatOrderItemsToCart(orderToRepeat, menu, existingCart);

      if (result.added === 0) {
        setErrorMsg(
          result.warnings.join(" ") || "Could not add items from this order to your cart."
        );
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("theoh_cart", JSON.stringify(result.cart));
        notifyCartUpdate();
      }

      setSelectedOrder(null);
      router.push("/cart");
    } catch (err) {
      console.error("Repeat order failed:", err);
      setErrorMsg("Could not repeat this order. Please try again.");
    } finally {
      setRepeatOrderId(null);
    }
  };

  const renderOrderRow = (order, idx, showRepeat = false) => (
    <div key={order.id || idx} className="order-row">
      <span className="order-id">{getOrderDisplayId(order) || "Confirmed"}</span>
      <span className="order-date">{order.date}</span>
      <span className="order-items" title={order.items}>{order.items}</span>
      <span className="order-total">₹{Number(order.total || order.grandTotal || 0).toFixed(2)}</span>
      <span className={`order-status ${order.statusClass || "processing"}`}>
        <span className="status-dot"></span> {order.status || "Pending"}
      </span>
      <div className="order-row-actions">
        <button
          type="button"
          className="order-details-btn"
          onClick={() => openOrderDetails(order)}
        >
          View Details
        </button>
        {showRepeat && isDeliveredOrderStatus(order.status) && (
          <LoadingButton
            type="button"
            className="order-repeat-btn"
            onClick={() => handleRepeatOrder(order)}
            loading={repeatOrderId === order.id}
            loadingText="Adding…"
          >
            Repeat Order
          </LoadingButton>
        )}
      </div>
    </div>
  );

  const renderOrdersSection = (title, orders, emptyTitle, emptyDesc, showRepeat = false) => (
    <div className="orders-section-block">
      <h5 className="orders-section-title">{title}</h5>
      {orders.length > 0 && (
        <div className="orders-table-header">
          <span>Order</span>
          <span>Date</span>
          <span>Selections</span>
          <span>Total Bill</span>
          <span>Status</span>
          <span>Actions</span>
        </div>
      )}
      <div className="orders-list">
        {orders.length === 0 ? (
          <div className="orders-empty-state orders-empty-state-compact">
            <p className="orders-empty-title">{emptyTitle}</p>
            <p className="orders-empty-desc">{emptyDesc}</p>
          </div>
        ) : (
          orders.map((order, idx) => renderOrderRow(order, idx, showRepeat))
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
        <p className="dashboard-welcome">Manage your account details, delivery address, and order history.</p>
      </div>

      <div className="dashboard-grid dashboard-grid-profile">
        <div className="dashboard-profile-left">
          {/* User Information */}
          <div className="dashboard-card dashboard-card-fit dashboard-profile-user-card glass-effect">
            <div className="card-header-icon card-header-icon-compact">
              <User size={20} className="icon-primary" />
              <h4>User Information</h4>
            </div>
            <div className="dashboard-user-info-fields">
              <div className="dashboard-phone-row">
                <input
                  type="tel"
                  className="dashboard-phone-input"
                  placeholder="+91 9876543210"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  disabled={syncLoading}
                />
                <LoadingButton
                  onClick={handleSync}
                  className="user-panel-btn dashboard-sync-btn"
                  loading={syncLoading}
                  loadingText="Accessing…"
                  disabled={!phoneInput.trim()}
                >
                  Access My Profile
                </LoadingButton>
              </div>
              <div className="dashboard-field-group">
                <label className="dashboard-field-label" htmlFor="profile-user-name">
                  User Name
                </label>
                <div className="dashboard-name-row">
                  <input
                    id="profile-user-name"
                    type="text"
                    className="dashboard-input"
                    placeholder="Your name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    minLength={2}
                  />
                  <LoadingButton
                    type="button"
                    onClick={handleSaveUserName}
                    className="user-panel-btn dashboard-action-btn dashboard-save-name-btn"
                    loading={saveNameLoading}
                    loadingText="Saving…"
                  >
                    Save Name
                  </LoadingButton>
                </div>
              </div>
              {errorMsg && <p className="dashboard-msg dashboard-msg-error">{errorMsg}</p>}
              {successMsg && <p className="dashboard-msg dashboard-msg-success">{successMsg}</p>}
            </div>
          </div>

          {/* Contact Us */}
          <div className="dashboard-card dashboard-card-fit dashboard-contact-card glass-effect">
            <div className="card-header-icon card-header-icon-compact">
              <Phone size={20} className="icon-primary" />
              <h4>Contact Us</h4>
            </div>
            <div className="address-content">
              {deskSettingsLoading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div className="skeleton" style={{ height: "14px", width: "70%" }} />
                  <div className="skeleton" style={{ height: "14px", width: "85%" }} />
                  <div className="skeleton" style={{ height: "14px", width: "90%" }} />
                  <div className="skeleton" style={{ height: "12px", width: "50%", marginTop: "4px" }} />
                </div>
              ) : deskSettings ? (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#444" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                      <Building2 size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                      <div>
                        <span style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#666", marginBottom: "2px" }}>
                          Business Name
                        </span>
                        <span style={{ color: "#111" }}>The OH ! (Oats Habit)</span>
                      </div>
                    </div>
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
        </div>

        {/* Delivery Address — right column, full height */}
        <div className="dashboard-card dashboard-card-fit address-card dashboard-profile-address glass-effect">
          <div className="card-header-icon card-header-icon-compact">
            <MapPin size={20} className="icon-primary" />
            <h4>My Delivery Address</h4>
          </div>

          {isEditing ? (
            <div className="address-content dashboard-profile-address-body">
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
                    <div className="dashboard-address-map dashboard-address-map-tall">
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
                <LoadingButton
                  onClick={handleSaveAddress}
                  className="user-panel-btn dashboard-action-btn"
                  loading={saveAddressLoading}
                  loadingText="Saving…"
                >
                  Save Address
                </LoadingButton>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="dashboard-action-btn dashboard-action-btn-secondary"
                  disabled={saveAddressLoading}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="address-content dashboard-profile-address-body">
              <p className="resident-address" style={{ fontSize: "13px", color: "#444", margin: "0 0 10px" }}>
                {getDisplayAddress(syncedProfile?.deliveryAddress)
                  ? formatAddressForDisplay(syncedProfile.deliveryAddress)
                  : "Not added"}
              </p>

              {getDisplayAddress(syncedProfile?.deliveryAddress) && (
                <div className="dashboard-address-map dashboard-address-map-tall">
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

              <button onClick={startEditing} className="edit-address-btn">Update Delivery Address</button>
            </div>
          )}
        </div>

        {/* Order History */}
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
                  "Completed orders move here after admin marks them as delivered.",
                  true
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
          onRepeatOrder={
            isDeliveredOrderStatus(selectedOrder.status)
              ? () => handleRepeatOrder(selectedOrder)
              : null
          }
          repeatOrderLoading={repeatOrderId === selectedOrder.id}
        />
      )}
    </div>
  );
}

