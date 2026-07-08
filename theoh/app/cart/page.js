"use client";

import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CheckoutStepper from "../components/CheckoutStepper";
import ProductDetailsModal from "../components/ProductDetailsModal";
import PhoneAccessModal from "../components/PhoneAccessModal";
import { ShoppingBag, ArrowRight, ExternalLink } from "lucide-react";
import { getSettingNumber, hasSettingsLoaded, canRedeemCoins } from "../lib/settings";
import { isValidPhone, getStoredPhone, getPhoneLast10 } from "../lib/phone";
import { useRouter } from "next/navigation";
import { DEFAULT_SIZE_LABEL } from "../lib/productSizes";
import { getCaloriesForSize } from "../lib/productCalories";
import { getGramsForSize } from "../lib/productPortions";
import { getItemBaseName } from "../lib/cartDisplay";
import ItemSizeBadge from "../components/ItemSizeBadge";
import { notifyCartUpdate } from "../components/CartFloatingBar";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [cartEditIndex, setCartEditIndex] = useState(null);
  const [userCoins, setUserCoins] = useState(0);
  const [syncedPhone, setSyncedPhone] = useState("");
  const [orderHistory, setOrderHistory] = useState([]);
  const [checkoutSummary, setCheckoutSummary] = useState(null);
  const [coinDiscountApplied, setCoinDiscountApplied] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [settings, setSettings] = useState({});
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [showPhoneAccessModal, setShowPhoneAccessModal] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const skipInitialCartPersist = useRef(true);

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
          if (data.menu) setMenuItems(data.menu);
          if (data.settings) setSettings(data.settings);
          if (data.coupons) setActiveCoupons(data.coupons);
        }
      })
      .catch(err => console.error("Error fetching settings:", err));
  }, []);

  // Sync cart changes back to localStorage (skip first run so mount doesn't wipe stored cart)
  useEffect(() => {
    if (skipInitialCartPersist.current) {
      skipInitialCartPersist.current = false;
      return;
    }
    localStorage.setItem("theoh_cart", JSON.stringify(cart));
    notifyCartUpdate();
  }, [cart]);

  const handleUpdateQty = (index, newQty) => {
    if (newQty <= 0) {
      setCart((prevCart) => prevCart.filter((_, idx) => idx !== index));
      return;
    }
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

  const normalizeAddonKey = (addons = []) =>
    [...addons].map((a) => `${a.name}::${Number(a.price)}`).sort().join("|");

  const computeAddonsTotal = (addons = []) =>
    addons.reduce((sum, a) => sum + parseFloat(a.price || 0), 0);

  const buildCartLine = (item, overrides = {}) => {
    const selectedAddons = Array.isArray(overrides.selectedAddons)
      ? overrides.selectedAddons
      : Array.isArray(item.selectedAddons)
      ? item.selectedAddons
      : [];
    const quantity = overrides.quantity ?? item.quantity ?? 1;
    const sizeLabel = overrides.sizeLabel ?? item.sizeLabel ?? DEFAULT_SIZE_LABEL;
    const unitPrice = overrides.price ?? item.price;
    const matchedSize = item.sizes?.find((size) => size.label === sizeLabel);
    const portionGrams =
      overrides.portionGrams ??
      matchedSize?.grams ??
      getGramsForSize(item.sizeGramsRaw, sizeLabel);
    return {
      ...item,
      ...overrides,
      id: Number(item.id),
      price: parseFloat(unitPrice),
      sizeLabel,
      portionGrams,
      calories: overrides.calories ?? matchedSize?.calories ?? getCaloriesForSize(item.calories, sizeLabel),
      selectedAddons,
      addonsTotal: computeAddonsTotal(selectedAddons),
      quantity
    };
  };

  const cartLineKey = (line) =>
    `${Number(line.id)}|${line.sizeLabel || DEFAULT_SIZE_LABEL}|${normalizeAddonKey(line.selectedAddons)}`;

  const handleAddToCart = (item, details = null) => {
    const source = details || item;
    const newItem = buildCartLine(item, {
      selectedAddons: source.selectedAddons,
      quantity: source.quantity || 1,
      price: source.price ?? item.price,
      sizeLabel: source.sizeLabel || item.sizeLabel || DEFAULT_SIZE_LABEL,
      portionGrams: source.portionGrams,
      calories: source.calories
    });

    setCart((prevCart) => {
      const matchIdx = prevCart.findIndex((i) => cartLineKey(i) === cartLineKey(newItem));

      if (matchIdx > -1) {
        const updated = [...prevCart];
        updated[matchIdx] = {
          ...updated[matchIdx],
          quantity: updated[matchIdx].quantity + newItem.quantity,
          selectedAddons: newItem.selectedAddons,
          addonsTotal: newItem.addonsTotal,
          price: newItem.price,
          sizeLabel: newItem.sizeLabel,
          portionGrams: newItem.portionGrams ?? updated[matchIdx].portionGrams,
          calories: newItem.calories ?? updated[matchIdx].calories
        };
        return updated;
      }
      return [...prevCart, newItem];
    });
  };

  const handleReplaceCartItem = (index, item) => {
    const newItem = buildCartLine(item, {
      selectedAddons: item.selectedAddons,
      quantity: item.quantity || 1
    });
    setCart((prevCart) => {
      const updated = [...prevCart];
      updated[index] = newItem;
      return updated;
    });
  };

  const handleViewCartItem = (idx) => {
    const line = cart[idx];
    const full = menuItems.find((m) => Number(m.id) === Number(line.id)) || line;
    setCartEditIndex(idx);
    setSelectedItem(full);
  };

  const refreshOrderHistoryAfterCheckout = (phone, expectedOrderId = null, attempt = 0) => {
    const active = getPhoneLast10(phone);
    if (!isValidPhone(active)) return;

    fetch(`/api/user?phone=${encodeURIComponent(active)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) return;

        const orders = data.orders || [];
        setUserCoins(data.wallet.balance);
        setOrderHistory(orders);
        setSyncedPhone(active);
        localStorage.setItem("theoh_history", JSON.stringify(orders));
        localStorage.setItem("theoh_phone", active);

        if (expectedOrderId && attempt < 5) {
          const found = orders.some((order) => String(order.id) === String(expectedOrderId));
          if (!found) {
            setTimeout(
              () => refreshOrderHistoryAfterCheckout(active, expectedOrderId, attempt + 1),
              600 + attempt * 400
            );
          }
        }
      })
      .catch((err) => {
        console.error("Error fetching profile after order:", err);
        if (attempt < 3) {
          setTimeout(
            () => refreshOrderHistoryAfterCheckout(active, expectedOrderId, attempt + 1),
            800
          );
        }
      });
  };

  const handleOrderConfirmed = (orderId, grandTotal, phone = "") => {
    setCart([]);
    localStorage.removeItem("theoh_cart");
    const active = getPhoneLast10(phone || syncedPhone || getStoredPhone());
    if (!isValidPhone(active)) return;
    refreshOrderHistoryAfterCheckout(active, orderId);
  };

  const handleCheckoutClose = () => {
    setCoinDiscountApplied(false);
    setPromoDiscount(0);
    setCheckoutSummary(null);
  };

  const handleAddMoreItems = () => {
    setCheckoutSummary(null);
    setCoinDiscountApplied(false);
    setPromoDiscount(0);
    router.push("/?section=menu");
  };

  // Compute pricing totals
  const subtotal = cart.reduce((sum, item) => sum + (item.price + (item.addonsTotal || 0)) * item.quantity, 0);
  const coinsCanRedeem = canRedeemCoins(settings, subtotal);
  const coinDiscountVal = coinDiscountApplied && coinsCanRedeem ? Math.min(subtotal, userCoins * 1) : 0;
  const promoDiscountVal = (subtotal - coinDiscountVal) * (promoDiscount / 100);
  const totalDiscount = coinDiscountVal + promoDiscountVal;
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  
  const gstPercent = getSettingNumber(settings, "gst_percent");
  const settingsReady = hasSettingsLoaded(settings);
  const taxRate = gstPercent !== null ? gstPercent / 100 : 0;
  const tax = settingsReady ? taxableAmount * taxRate : 0;
  const grandTotal = settingsReady ? taxableAmount + tax : 0;

  const triggerCheckout = () => {
    const summary = {
      subtotal,
      coinDiscount: coinDiscountVal,
      promoDiscount: promoDiscountVal,
      tax,
      grandTotal,
      couponCode: "",
      userCoins: userCoins,
      useCoins: coinDiscountApplied && coinsCanRedeem
    };

    const phone = syncedPhone || getStoredPhone();
    if (!isValidPhone(phone)) {
      setPendingCheckout(summary);
      setShowPhoneAccessModal(true);
      return;
    }

    setCheckoutSummary(summary);
  };

  const handlePhoneAccessVerified = (phone, profileData) => {
    setSyncedPhone(phone);
    if (profileData?.wallet) {
      setUserCoins(profileData.wallet.balance ?? 0);
    }
    setShowPhoneAccessModal(false);
    if (pendingCheckout) {
      setCheckoutSummary(pendingCheckout);
      setPendingCheckout(null);
    }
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
            onClose={handleCheckoutClose}
            onAddMoreItems={handleAddMoreItems}
            addUserCoins={(coins) => {
              const updatedCoins = userCoins + coins;
              setUserCoins(updatedCoins);
              localStorage.setItem("theoh_coins", updatedCoins.toString());
            }}
            settings={settings}
            onNavigateAfterSuccess={(target) => {
              handleCheckoutClose();
              if (target === "history") {
                router.push("/profile");
                return;
              }
              router.push("/?section=menu");
            }}
            activeCoupons={activeCoupons}
            syncedPhone={syncedPhone}
            menuItems={menuItems}
            onAddToCart={handleAddToCart}
            onUpdateCartItem={handleReplaceCartItem}
            onRemoveCartItem={handleRemoveCartItem}
            userCoins={userCoins}
          />
        ) : cart.length === 0 ? (
          <div className="empty-cart-state" style={{ padding: "80px 20px", textAlign: "center" }}>
            <div className="empty-circle" style={{ margin: "0 auto 20px" }}>
              <ShoppingBag size={48} className="icon-primary" style={{ color: "var(--accent-gold)" }} />
            </div>
            <h3 className="empty-title">Your cart is empty</h3>
            <p className="empty-desc">Begin adding luxury selections from our seasonal menu card.</p>
            <button className="btn-primary" onClick={() => router.push("/?section=menu")} style={{ marginTop: "20px" }}>
              Explore Menu
            </button>
          </div>
        ) : (
          <div className="cart-page-content" style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
            <h2 className="section-title" style={{ marginBottom: "30px" }}>Fine Dining Cart Selections</h2>
            <div className="cart-layout-grid">
              
              {/* Cart List */}
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {cart.map((item, idx) => {
                  const unitCost = item.price + (item.addonsTotal || 0);
                  return (
                  <div key={idx} className="checkout-summary-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(0,0,0,0.02)", padding: "20px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.08)" }}>
                    <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                      <img src={item.image} alt={item.name} style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "6px" }} />
                      <div>
                        <h4 style={{ margin: 0, fontSize: "16px", color: "var(--primary-brand)", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          {getItemBaseName(item)}
                          <ItemSizeBadge item={item} />
                        </h4>
                        {item.selectedAddons && item.selectedAddons.length > 0 ? (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "6px" }}>
                            {item.selectedAddons.map((a) => (
                              <span key={`${a.name}-${a.price}`} className="addon-tag">
                                +{a.name} ₹{parseFloat(a.price).toFixed(0)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p style={{ margin: "5px 0 0 0", fontSize: "12px", color: "rgba(0,0,0,0.45)" }}>No add-ons selected</p>
                        )}
                        <p style={{ margin: "6px 0 0 0", fontSize: "12px", color: "rgba(0,0,0,0.55)" }}>
                          Base ₹{item.price.toFixed(2)}
                          {(item.addonsTotal || 0) > 0 && ` · Add-ons ₹${item.addonsTotal.toFixed(2)}`}
                          {` · ₹${unitCost.toFixed(2)} each`}
                        </p>
                        <button
                          type="button"
                          className="cart-view-item-btn"
                          style={{ color: "var(--accent-gold)" }}
                          onClick={() => handleViewCartItem(idx)}
                        >
                          <ExternalLink size={11} /> View item & add-ons
                        </button>
                        <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "10px" }}>
                          <button onClick={() => handleUpdateQty(idx, item.quantity - 1)} style={{ background: "rgba(0,0,0,0.05)", border: "none", color: "#111", width: "24px", height: "24px", borderRadius: "4px", cursor: "pointer" }}>-</button>
                          <span style={{ color: "#111", fontSize: "14px" }}>{item.quantity}</span>
                          <button onClick={() => handleUpdateQty(idx, item.quantity + 1)} style={{ background: "rgba(0,0,0,0.05)", border: "none", color: "#111", width: "24px", height: "24px", borderRadius: "4px", cursor: "pointer" }}>+</button>
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className="price-text" style={{ fontSize: "18px", fontWeight: "600", color: "var(--accent-gold)", display: "block" }}>
                        ₹{(unitCost * item.quantity).toFixed(2)}
                      </span>
                      <button onClick={() => handleRemoveCartItem(idx)} style={{ background: "transparent", border: "none", color: "#C62828", fontSize: "13px", cursor: "pointer", marginTop: "10px" }}>Remove</button>
                    </div>
                  </div>
                );})}
              </div>

              {/* Summary Panel */}
              <div className="glass-effect" style={{ padding: "30px", borderRadius: "8px", height: "fit-content", border: "1px solid rgba(255,255,255,0.1)" }}>
                <h3 style={{ fontSize: "18px", marginBottom: "20px", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "10px" }}>Bill Details</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "15px" }} className="price-text">
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                    <span>Subtotal:</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", color: "var(--accent-gold)" }}>
                    <span>GST{gstPercent !== null ? ` (${gstPercent}%)` : ""}:</span>
                    <span>{settingsReady ? `₹${tax.toFixed(2)}` : "—"}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", fontWeight: "700", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "15px", marginTop: "5px" }}>
                    <span>Total Amount:</span>
                    <span style={{ color: "var(--accent-gold)" }}>{settingsReady ? `₹${grandTotal.toFixed(2)}` : "—"}</span>
                  </div>
                  {!settingsReady && (
                    <p style={{ fontSize: "12px", color: "rgba(0,0,0,0.45)", margin: 0 }}>Loading GST from kitchen settings…</p>
                  )}
                  <button 
                    onClick={triggerCheckout}
                    className="btn-primary" 
                    disabled={!settingsReady}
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

      {selectedItem && (
        <ProductDetailsModal
          item={selectedItem}
          cartLine={cartEditIndex != null ? cart[cartEditIndex] : null}
          onClose={() => {
            setSelectedItem(null);
            setCartEditIndex(null);
          }}
          onAddToCart={handleAddToCart}
          onUpdateCartLine={
            cartEditIndex != null
              ? (updated) => {
                  handleReplaceCartItem(cartEditIndex, updated);
                  setSelectedItem(null);
                  setCartEditIndex(null);
                }
              : null
          }
        />
      )}

      <PhoneAccessModal
        isOpen={showPhoneAccessModal}
        onClose={() => {
          setShowPhoneAccessModal(false);
          setPendingCheckout(null);
        }}
        onVerified={handlePhoneAccessVerified}
        initialPhone={syncedPhone || getStoredPhone()}
      />
    </div>
  );
}
