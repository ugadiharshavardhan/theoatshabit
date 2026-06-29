"use client";

import { useState, useEffect } from "react";
import { Award, Package, MapPin, Coins, Phone, Mail } from "lucide-react";
import LocationVerifierModal from "./LocationVerifierModal";
import { normalizeProfileAddress } from "../lib/profileAddress";
import TermsOfServiceBlock from "./TermsOfServiceBlock";
import { hasMapLinkInAddress } from "../lib/delivery";

function getDisplayAddress(addr) {
  return normalizeProfileAddress(addr);
}

export default function UserDashboard({ userCoins, orderHistory, onFetchProfile, activePhone }) {
  const [phoneInput, setPhoneInput] = useState("");
  const [syncedProfile, setSyncedProfile] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLocationVerifierOpen, setIsLocationVerifierOpen] = useState(false);
  const [deskSettings, setDeskSettings] = useState({
    restaurant_name: "The OH Reserve",
    restaurant_phone: "+1 (800) 902-1402",
    restaurant_email: "concierge@theohreserve.com",
    restaurant_address: "Malkam Cheruvu Heritage Rocks, Hyderabad",
    open_time: "10:00",
    close_time: "23:00"
  });

  useEffect(() => {
    fetch("/api/menu")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setDeskSettings((prev) => ({ ...prev, ...data.settings }));
        }
      })
      .catch((err) => console.error("Failed to load desk settings:", err));
  }, []);

  useEffect(() => {
    // Check localStorage first as a fallback if activePhone is not yet passed from parent
    const storedPhone = activePhone || (typeof window !== "undefined" ? localStorage.getItem("theoh_phone") : null);
    const active = storedPhone || "";
    setPhoneInput(active);

    const autoSync = async () => {
      if (!active) return;
      try {
        const res = await fetch(`/api/user?phone=${encodeURIComponent(active)}`);
        const data = await res.json();
        if (data.success) {
          setSyncedProfile({
            customerName: data.wallet.customerName,
            deliveryAddress: data.wallet.deliveryAddress,
            phone: data.wallet.phone
          });
          if (onFetchProfile) {
            onFetchProfile(data.wallet.balance, data.orders || [], active);
          }
        }
      } catch (err) {
        console.error("Auto sync profile error:", err);
      }
    };
    autoSync();
  }, [activePhone]);

  // Edit profile state variables
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editAddress, setEditAddress] = useState("");

  const handleSync = async () => {
    if (!phoneInput.trim()) return;
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/user?phone=${encodeURIComponent(phoneInput)}`);
      const data = await res.json();
      if (data.success) {
        if (onFetchProfile) {
          onFetchProfile(data.wallet.balance, data.orders || [], phoneInput);
        }
        setSyncedProfile({
          customerName: data.wallet.customerName,
          deliveryAddress: data.wallet.deliveryAddress,
          phone: data.wallet.phone
        });
        setSuccessMsg(`Lounge profile synced! Active balance: ${data.wallet.balance} coins.`);
      } else {
        setErrorMsg(data.error || "Profile not found.");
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
  const hasAccessedSuite = Boolean(syncedProfile || (phoneInput.trim() && phoneInput.replace(/[^0-9]/g, "").length >= 10));

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-header">
        <span className="dashboard-subtitle">GUEST ACCOUNT</span>
        <h2 className="dashboard-title">
          {syncedProfile ? `Welcome back, ${syncedProfile.customerName}` : "Lounge Member Suite"}
        </h2>
        <p className="dashboard-welcome">Access your private suite records and loyalty benefits by entering your phone number.</p>
        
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
              Access Suite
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
            <h4>Reserve Club Membership</h4>
          </div>
          <div className="reward-content">
            <p className="coins-value">{userCoins}</p>
            <p className="coins-label">Reserve Loyalty Coins</p>
            <div className="reward-progress-track">
              <div className="reward-progress-fill" style={{ width: `${Math.min(100, (userCoins/1000)*100)}%` }}></div>
            </div>
            <p className="reward-footer-desc">Earn 2% of item total as Reserve Coins on every order. Redeem 1 Coin for ₹1.</p>
          </div>
        </div>

        {/* Reserve Desk — synced from admin Console Settings */}
        <div className="dashboard-card glass-effect">
          <div className="card-header-icon">
            <Phone size={20} className="icon-primary" />
            <h4>Reserve Desk</h4>
          </div>
          <div className="address-content" style={{ marginTop: "10px" }}>
            <p style={{ fontWeight: 600, fontSize: "14px", color: "#111", margin: "0 0 12px" }}>
              {deskSettings.restaurant_name || "The OH Reserve"}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#444" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <Phone size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                <a href={`tel:${(deskSettings.restaurant_phone || "").replace(/\s/g, "")}`} style={{ color: "#111", textDecoration: "none" }}>
                  {deskSettings.restaurant_phone || "—"}
                </a>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <Mail size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                <a href={`mailto:${deskSettings.restaurant_email || ""}`} style={{ color: "#111", textDecoration: "none" }}>
                  {deskSettings.restaurant_email || "—"}
                </a>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <MapPin size={14} style={{ marginTop: "2px", flexShrink: 0, color: "var(--primary-brand)" }} />
                <span>{deskSettings.restaurant_address || "—"}</span>
              </div>
            </div>
            {(deskSettings.open_time || deskSettings.close_time) && (
              <p style={{ fontSize: "12px", color: "#666", marginTop: "12px", marginBottom: 0 }}>
                Hours: {deskSettings.open_time || "10:00"} – {deskSettings.close_time || "23:00"}
              </p>
            )}
          </div>
        </div>

        {/* Address Card */}
        <div className="dashboard-card address-card glass-effect">
          <div className="card-header-icon">
            <MapPin size={20} className="icon-primary" />
            <h4>Primary Residence Suite</h4>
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
              <button onClick={startEditing} className="edit-address-btn">Update Residence Suite</button>
            </div>
          )}
        </div>

        {/* Recent Orders Card */}
        <div className="dashboard-card orders-card span-2 glass-effect">
          <div className="card-header-icon">
            <Package size={20} className="icon-primary" />
            <h4>Order History & Trackers</h4>
          </div>
          
          <div className="orders-table-wrapper">
            {displayHistory.length > 0 && (
            <div className="orders-table-header">
              <span>Placed</span>
              <span>Date</span>
              <span>Selections</span>
              <span>Total Bill</span>
              <span>Status</span>
            </div>
            )}
            
            <div className="orders-list">
              {displayHistory.length === 0 ? (
                <div className="orders-empty-state">
                  <Package size={28} strokeWidth={1.5} className="orders-empty-icon" />
                  <p className="orders-empty-title">No orders</p>
                  <p className="orders-empty-desc">
                    {hasAccessedSuite
                      ? "You have not placed any orders yet. Your order history will appear here after your first checkout."
                      : "Enter your mobile number and tap Access Suite to load your order history."}
                  </p>
                </div>
              ) : (
                displayHistory.map((order, idx) => (
                  <div key={idx} className="order-row">
                    <span className="order-id">Confirmed</span>
                    <span className="order-date">{order.date}</span>
                    <span className="order-items" title={order.items}>{order.items}</span>
                    <span className="order-total">₹{order.total.toFixed(2)}</span>
                    <span className={`order-status ${order.statusClass || "processing"}`}>
                      <span className="status-dot"></span> {order.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-card terms-card span-2 glass-effect" style={{ marginTop: "24px" }}>
        <TermsOfServiceBlock compact />
      </div>

      <LocationVerifierModal 
        isOpen={isLocationVerifierOpen} 
        onClose={() => setIsLocationVerifierOpen(false)} 
        onConfirm={setEditAddress} 
      />
    </div>
  );
}

