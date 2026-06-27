"use client";

import { useState, useEffect } from "react";
import { Award, Package, MapPin } from "lucide-react";

export default function UserDashboard({ userCoins, orderHistory, onFetchProfile, activePhone }) {
  const [phoneInput, setPhoneInput] = useState("");
  const [syncedProfile, setSyncedProfile] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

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
            onFetchProfile(data.wallet.balance, data.orders, active);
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
          onFetchProfile(data.wallet.balance, data.orders, phoneInput);
        }
        setSyncedProfile({
          customerName: data.wallet.customerName,
          deliveryAddress: data.wallet.deliveryAddress,
          phone: data.wallet.phone
        });
        setSuccessMsg(`Lounge profile synced! Active balance: ${data.wallet.balance} pts.`);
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
    try {
      const res = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneInput,
          customerName: editName,
          deliveryAddress: editAddress
        })
      });
      const data = await res.json();
      if (data.success) {
        setSyncedProfile({
          customerName: editName,
          deliveryAddress: editAddress,
          phone: phoneInput
        });
        setIsEditing(false);
        setSuccessMsg("Lounge profile updated in database!");
        // Refresh profile data
        handleSync();
      } else {
        setErrorMsg(data.error || "Failed to update profile.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Connection failure during profile update.");
    }
  };

  const startEditing = () => {
    setEditName(syncedProfile ? syncedProfile.customerName : "User");
    setEditAddress(syncedProfile ? syncedProfile.deliveryAddress : "Flat 402, Green Meadows Apartments");
    setIsEditing(true);
  };

  const displayHistory = orderHistory || [];

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-header">
        <span className="dashboard-subtitle">GUEST ACCOUNT</span>
        <h2 className="dashboard-title">
          {syncedProfile ? `Welcome back, ${syncedProfile.customerName}` : "Lounge Member Suite"}
        </h2>
        <p className="dashboard-welcome">Access your private suite records and loyalty benefits by entering your phone number.</p>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginTop: "15px" }}>
          <div style={{ display: "flex", gap: "10px", maxWidth: "450px" }}>
            <input 
              type="text" 
              placeholder="+91 9876543210" 
              value={phoneInput} 
              onChange={(e) => setPhoneInput(e.target.value)}
              style={{ 
                background: "rgba(0, 0, 0, 0.05)", 
                border: "1px solid rgba(0, 0, 0, 0.15)", 
                color: "#111", 
                padding: "10px 14px", 
                borderRadius: "6px", 
                flex: 1,
                fontSize: "14px",
                fontFamily: "Inter"
              }}
            />
            <button 
              onClick={handleSync}
              style={{ 
                background: "var(--accent-gold)", 
                color: "#0F4D2F", 
                border: "none", 
                padding: "10px 20px", 
                borderRadius: "6px", 
                fontWeight: "600",
                fontSize: "14px",
                cursor: "pointer",
                transition: "opacity 0.2s"
              }}
            >
              Access Suite
            </button>
          </div>
          {errorMsg && <p style={{ color: "#C62828", fontSize: "12px", margin: "5px 0 0 0" }}>{errorMsg}</p>}
          {successMsg && <p style={{ color: "#2E7D32", fontSize: "12px", margin: "5px 0 0 0" }}>{successMsg}</p>}
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Loyalty Reward Cards */}
        <div className="dashboard-card reward-card glass-effect">
          <div className="card-header-icon">
            <Award className="icon-gold" size={24} />
            <h4>Reserve Club Membership</h4>
          </div>
          <div className="reward-content">
            <p className="coins-value">{userCoins}</p>
            <p className="coins-label">Reserve Loyalty Coins</p>
            <div className="reward-progress-track">
              <div className="reward-progress-fill" style={{ width: `${Math.min(100, (userCoins/1000)*100)}%` }}></div>
            </div>
            <p className="reward-footer-desc">Earn 1 Reserve Coin for every ₹10 spent. Redeem for premium gold leafing or truffle shavings.</p>
          </div>
        </div>

        {/* Address Card */}
        <div className="dashboard-card address-card glass-effect">
          <div className="card-header-icon">
            <MapPin size={24} className="icon-primary" />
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
              <textarea 
                placeholder="Delivery Address" 
                value={editAddress} 
                onChange={(e) => setEditAddress(e.target.value)}
                style={{ background: "rgba(0, 0, 0, 0.05)", border: "1px solid rgba(0, 0, 0, 0.15)", color: "#111", padding: "8px", borderRadius: "4px", fontSize: "13px", height: "60px", resize: "none" }}
              />
              <div style={{ display: "flex", gap: "10px" }}>
                <button 
                  onClick={handleSaveProfile}
                  style={{ background: "var(--accent-gold)", color: "#0F4D2F", border: "none", padding: "6px 12px", borderRadius: "4px", fontWeight: "600", fontSize: "12px", cursor: "pointer" }}
                >
                  Save
                </button>
                <button 
                  onClick={() => setIsEditing(false)}
                  style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "4px", fontSize: "12px", cursor: "pointer" }}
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
              <p className="resident-address">
                {syncedProfile ? syncedProfile.deliveryAddress : "Flat 402, Green Meadows Apartments"}
              </p>
              <p className="resident-phone">
                Phone: {syncedProfile ? syncedProfile.phone : "+91 9876543210"}
              </p>
              <button onClick={startEditing} className="edit-address-btn">Update Residence Suite</button>
            </div>
          )}
        </div>

        {/* Recent Orders Card */}
        <div className="dashboard-card orders-card span-2 glass-effect">
          <div className="card-header-icon">
            <Package size={24} className="icon-primary" />
            <h4>Order History & Trackers</h4>
          </div>
          
          <div className="orders-table-wrapper">
            <div className="orders-table-header">
              <span>Order ID</span>
              <span>Date</span>
              <span>Selections</span>
              <span>Total Bill</span>
              <span>Status</span>
            </div>
            
            <div className="orders-list">
              {displayHistory.length === 0 ? (
                <div style={{ padding: "30px", textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: "13px" }}>
                  No order history recorded yet.
                </div>
              ) : (
                displayHistory.map((order, idx) => (
                  <div key={idx} className="order-row">
                    <span className="order-id">{order.id}</span>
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
    </div>
  );
}

