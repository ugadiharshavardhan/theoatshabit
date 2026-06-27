"use client";

import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CheckoutStepper from "../components/CheckoutStepper";
import { ShoppingBag, ArrowRight } from "lucide-react";

export default function CartPage() {
  const [cart, setCart] = useState([]);
  const [userCoins, setUserCoins] = useState(0);
  const [syncedPhone, setSyncedPhone] = useState("");
  const [orderHistory, setOrderHistory] = useState([]);
  const [checkoutSummary, setCheckoutSummary] = useState(null);
  const [coinDiscountApplied, setCoinDiscountApplied] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [settings, setSettings] = useState({});
  const [activeCoupons, setActiveCoupons] = useState([]);

  // Load state from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedCoins = localStorage.getItem("theoh_coins");
      const storedHistory = localStorage.getItem("theoh_history");
      const storedCart = localStorage.getItem("theoh_cart");
      const storedPhone = localStorage.getItem("theoh_phone");

      if (storedCoins) setUserCoins(parseInt(storedCoins, 10));
      if (storedHistory) setOrderHistory(JSON.parse(storedHistory));
      if (storedCart) setCart(JSON.parse(storedCart));
      if (storedPhone) setSyncedPhone(storedPhone);
    }
    
    // Fetch settings for dynamic tax and fees
    fetch("/api/menu")
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          if (data.settings) setSettings(data.settings);
          if (data.coupons) setActiveCoupons(data.coupons);
        }
      })
      .catch(err => console.error("Error fetching settings:", err));
  }, []);

  // Sync cart changes back to localStorage
  useEffect(() => {
    localStorage.setItem("theoh_cart", JSON.stringify(cart));
  }, [cart]);

  const handleUpdateQty = (index, newQty) => {
    if (newQty <= 0) return;
    setCart((prevCart) => {
      const updated = [...prevCart];
      updated[index] = {
        ...updated[index],
        quantity: newQty
      };
      return updated;
    });
  };

  const handleRemoveCartItem = (index) => {
    setCart((prevCart) => prevCart.filter((_, idx) => idx !== index));
  };

  const handleOrderConfirmed = (orderId, grandTotal) => {
    const finalOrderId = orderId || "OH-" + Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
      id: finalOrderId,
      date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      items: cart.map(c => `${c.name} x${c.quantity}`).join(", "),
      total: grandTotal,
      status: "Culinary Preparation",
      statusClass: "preparing"
    };

    const updatedHistory = [newOrder, ...orderHistory];
    setOrderHistory(updatedHistory);
    localStorage.setItem("theoh_history", JSON.stringify(updatedHistory));

    setCart([]);
    setCoinDiscountApplied(false);
    setPromoDiscount(0);
    setCheckoutSummary(null);
  };

  // Compute pricing totals
  const subtotal = cart.reduce((sum, item) => sum + (item.price + (item.addonsTotal || 0)) * item.quantity, 0);
  const coinDiscountVal = coinDiscountApplied ? Math.min(subtotal, userCoins * 0.10) : 0;
  const promoDiscountVal = (subtotal - coinDiscountVal) * (promoDiscount / 100);
  const totalDiscount = coinDiscountVal + promoDiscountVal;
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  
  const taxRate = parseFloat(settings.gst_percent || "8.0") / 100;
  const tax = taxableAmount * taxRate;
  const grandTotal = taxableAmount + tax;

  const triggerCheckout = () => {
    setCheckoutSummary({
      subtotal,
      coinDiscount: coinDiscountVal,
      promoDiscount: promoDiscountVal,
      tax,
      grandTotal,
      couponCode: ""
    });
  };

  return (
    <div className="app-container">
      <Navbar 
        onCartToggle={() => {}} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onDashboardToggle={() => {}}
        activeDashboard=""
        userCoins={userCoins}
        activeSection="cart"
        setActiveSection={() => {}}
      />
      <main className="section-padding" style={{ marginTop: "100px", minHeight: "70vh" }}>
        {checkoutSummary ? (
          <CheckoutStepper 
            orderSummary={checkoutSummary}
            cartItems={cart}
            onOrderSuccess={handleOrderConfirmed}
            onClose={() => setCheckoutSummary(null)}
            addUserCoins={(coins) => {
              const updatedCoins = userCoins + coins;
              setUserCoins(updatedCoins);
              localStorage.setItem("theoh_coins", updatedCoins.toString());
            }}
            settings={settings}
            activeCoupons={activeCoupons}
            syncedPhone={syncedPhone}
          />
        ) : cart.length === 0 ? (
          <div className="empty-cart-state" style={{ padding: "80px 20px", textAlign: "center" }}>
            <div className="empty-circle" style={{ margin: "0 auto 20px" }}>
              <ShoppingBag size={48} className="icon-primary" style={{ color: "var(--accent-gold)" }} />
            </div>
            <h3 className="empty-title">Your cart is empty</h3>
            <p className="empty-desc">Begin adding luxury selections from our seasonal menu card.</p>
            <button className="btn-primary" onClick={() => window.location.href = "/"} style={{ marginTop: "20px" }}>
              Explore Menu
            </button>
          </div>
        ) : (
          <div className="cart-page-content" style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
            <h2 className="section-title" style={{ marginBottom: "30px" }}>Fine Dining Cart Selections</h2>
            <div className="cart-layout-grid">
              
              {/* Cart List */}
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {cart.map((item, idx) => (
                  <div key={idx} className="checkout-summary-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(0,0,0,0.02)", padding: "20px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.08)" }}>
                    <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                      <img src={item.image} alt={item.name} style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "6px" }} />
                      <div>
                        <h4 style={{ margin: 0, fontSize: "16px", color: "var(--primary-brand)" }}>{item.name}</h4>
                        {item.selectedAddons && item.selectedAddons.length > 0 && (
                          <p style={{ margin: "5px 0 0 0", fontSize: "12px", color: "rgba(0,0,0,0.6)" }}>
                            +{item.selectedAddons.map(a => a.name).join(", ")}
                          </p>
                        )}
                        <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "10px" }}>
                          <button onClick={() => handleUpdateQty(idx, item.quantity - 1)} style={{ background: "rgba(0,0,0,0.05)", border: "none", color: "#111", width: "24px", height: "24px", borderRadius: "4px", cursor: "pointer" }}>-</button>
                          <span style={{ color: "#111", fontSize: "14px" }}>{item.quantity}</span>
                          <button onClick={() => handleUpdateQty(idx, item.quantity + 1)} style={{ background: "rgba(0,0,0,0.05)", border: "none", color: "#111", width: "24px", height: "24px", borderRadius: "4px", cursor: "pointer" }}>+</button>
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "18px", fontWeight: "600", color: "var(--accent-gold)", display: "block" }}>
                        ₹{((item.price + (item.addonsTotal || 0)) * item.quantity).toFixed(2)}
                      </span>
                      <button onClick={() => handleRemoveCartItem(idx)} style={{ background: "transparent", border: "none", color: "#C62828", fontSize: "13px", cursor: "pointer", marginTop: "10px" }}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary Panel */}
              <div className="glass-effect" style={{ padding: "30px", borderRadius: "8px", height: "fit-content", border: "1px solid rgba(255,255,255,0.1)" }}>
                <h3 style={{ fontSize: "18px", marginBottom: "20px", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "10px" }}>Bill Details</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                    <span>Subtotal:</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", color: "var(--accent-gold)" }}>
                    <span>Tax ({settings.gst_percent || "8.0"}%):</span>
                    <span>₹{tax.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", fontWeight: "700", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "15px", marginTop: "5px" }}>
                    <span>Total Amount:</span>
                    <span style={{ color: "var(--accent-gold)" }}>₹{grandTotal.toFixed(2)}</span>
                  </div>
                  <button 
                    onClick={triggerCheckout}
                    className="btn-primary" 
                    style={{ width: "100%", marginTop: "20px", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}
                  >
                    Proceed to Checkout <ArrowRight size={16} />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
      <Footer onDashboardToggle={() => {}} setActiveSection={() => {}} />
    </div>
  );
}
