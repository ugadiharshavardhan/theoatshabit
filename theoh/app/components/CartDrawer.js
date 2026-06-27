"use client";

import { useState } from "react";
import { X, Trash2, ArrowRight, Ticket, Award, Plus, Minus } from "lucide-react";

export default function CartDrawer({ 
  isOpen, 
  onClose, 
  onExploreMenu,
  cartItems, 
  onUpdateQty, 
  onRemoveItem, 
  userCoins, 
  onCheckoutTrigger,
  coinDiscountApplied,
  setCoinDiscountApplied,
  promoDiscount,
  setPromoDiscount,
  settings = {},
  activeCoupons = [],
  syncedPhone = ""
}) {
  const [promoCode, setPromoCode] = useState("");
  const [promoError, setPromoError] = useState("");
  const [promoSuccess, setPromoSuccess] = useState("");

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (code === "RESERVE10") {
      setPromoDiscount(0.10); // 10% off
      setPromoSuccess("Promo code RESERVE10 applied: 10% Off!");
      setPromoError("");
    } else if (code === "WELCOME20") {
      setPromoDiscount(0.20); // 20% off
      setPromoSuccess("Promo code WELCOME20 applied: 20% Off!");
      setPromoError("");
    } else {
      setPromoError("Invalid promotional code.");
      setPromoSuccess("");
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => {
      const basePlusAddons = item.price + (item.addonsTotal || 0);
      return total + (basePlusAddons * item.quantity);
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const coinDiscountVal = coinDiscountApplied ? Math.min(subtotal, userCoins * 1) : 0; // 1 coin = ₹1
  const promoDiscountVal = (subtotal - coinDiscountVal) * promoDiscount;
  const taxRate = 0.08; // 8% fine dining / service tax
  const taxableAmount = Math.max(0, subtotal - coinDiscountVal - promoDiscountVal);
  const tax = taxableAmount * taxRate;

  const deliveryCharge = parseFloat(settings.delivery_charge || "15.00");
  const packingCharge = parseFloat(settings.packing_charge || "10.00");
  const grandTotal = taxableAmount + tax + deliveryCharge + packingCharge;

  const availableCoupons = activeCoupons.filter(coupon => {
    if (!coupon.phone_restriction) return true;
    return syncedPhone && coupon.phone_restriction.trim() === syncedPhone.trim();
  });

  const handleCheckoutClick = () => {
    onCheckoutTrigger({
      subtotal,
      coinDiscount: coinDiscountVal,
      promoDiscount: promoDiscountVal,
      tax,
      grandTotal,
      couponCode: promoCode.trim(),
      useCoins: coinDiscountApplied
    });
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div className={`cart-drawer-backdrop ${isOpen ? "open" : ""}`} onClick={onClose}></div>

      {/* Drawer Panel */}
      <div className={`cart-drawer-panel glass-dark-effect ${isOpen ? "open" : ""}`}>
        <div className="drawer-header">
          <div className="header-title">
            <span className="star-accent">★</span>
            <h3>Your Order Selection</h3>
          </div>
          <button className="drawer-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Cart items list */}
        <div className="drawer-body">
          {cartItems.length === 0 ? (
            <div className="empty-cart-state">
              <div className="empty-circle">
                <span>empty</span>
              </div>
              <p className="empty-title">Your table is empty</p>
              <p className="empty-desc">Begin adding luxury selections from our seasonal menu card.</p>
              <button className="btn-primary" onClick={onExploreMenu || onClose}>Explore Menu</button>
            </div>
          ) : (
            <div className="cart-items-container">
              {cartItems.map((item, idx) => {
                const itemUnitCost = item.price + (item.addonsTotal || 0);
                return (
                  <div key={`${item.id}-${idx}`} className="cart-item-row">
                    <img src={item.image} alt={item.name} className="cart-item-img" />
                    <div className="cart-item-details">
                      <h4 className="cart-item-name">{item.name}</h4>
                      {item.selectedAddons && item.selectedAddons.length > 0 && (
                        <div className="cart-item-addons">
                          {item.selectedAddons.map(a => (
                            <span key={a.id} className="addon-tag">+{a.name}</span>
                          ))}
                        </div>
                      )}
                      <div className="cart-item-pricing">
                        <span>₹{itemUnitCost.toFixed(2)} each</span>
                      </div>
                      
                      {/* Quantity buttons & delete icon */}
                      <div className="cart-item-actions">
                        <div className="quantity-stepper">
                          <button 
                            onClick={() => onUpdateQty(idx, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            className="qty-btn"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="qty-val">{item.quantity}</span>
                          <button 
                            onClick={() => onUpdateQty(idx, item.quantity + 1)}
                            className="qty-btn"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <button className="trash-btn" onClick={() => onRemoveItem(idx)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="cart-item-total-price">
                      ₹{(itemUnitCost * item.quantity).toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pricing Summary and loyalty checks */}
        {cartItems.length > 0 && (
          <div className="drawer-footer">
            
            {/* Coin reward checkbox */}
            {userCoins > 0 && (
              <div className="coin-reward-toggle">
                <label className="coin-label">
                  <input
                    type="checkbox"
                    checked={coinDiscountApplied}
                    onChange={(e) => setCoinDiscountApplied(e.target.checked)}
                    className="coin-checkbox"
                  />
                  <div className="coin-toggle-info">
                    <span className="coin-title">
                      <Award size={14} className="icon-gold" /> Use {userCoins} Reserve Coins
                    </span>
                    <span className="coin-desc">Save up to ₹{(userCoins * 1).toFixed(2)} on this order</span>
                  </div>
                </label>
                {coinDiscountApplied && (
                  <span className="coin-discount-val">-₹{coinDiscountVal.toFixed(2)}</span>
                )}
              </div>
            )}

            {/* Promo Code Input */}
            <form className="promo-code-form" onSubmit={handleApplyPromo}>
              <div className="promo-input-wrapper">
                <Ticket size={16} className="icon-promo" />
                <input
                  type="text"
                  placeholder="PROMO CODE (e.g. RESERVE10)"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="promo-input"
                />
              </div>
              <button type="submit" className="promo-submit-btn">Apply</button>
            </form>
            {promoError && <p className="promo-message error">{promoError}</p>}
            {promoSuccess && <p className="promo-message success">{promoSuccess}</p>}

            {/* Clickable Available Coupons Options */}
            {availableCoupons.length > 0 && (
              <div className="available-coupons-section" style={{ marginTop: "12px", marginBottom: "15px" }}>
                <span style={{ fontSize: "11px", color: "rgba(255, 255, 255, 0.5)", display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Available Coupons</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {availableCoupons.map((coupon) => (
                    <button
                      key={coupon.code}
                      onClick={() => {
                        setPromoCode(coupon.code);
                        setPromoDiscount(parseFloat(coupon.discount_percent) / 100);
                        setPromoSuccess(`Coupon ${coupon.code} applied: ${coupon.discount_percent}% Off!`);
                        setPromoError("");
                      }}
                      type="button"
                      style={{
                        background: promoCode.toUpperCase() === coupon.code.toUpperCase() ? "rgba(46, 125, 50, 0.2)" : "rgba(255, 255, 255, 0.04)",
                        border: promoCode.toUpperCase() === coupon.code.toUpperCase() ? "1px solid #2E7D32" : "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "20px",
                        padding: "4px 10px",
                        color: promoCode.toUpperCase() === coupon.code.toUpperCase() ? "#2E7D32" : "#fff",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer",
                        transition: "all 0.2s"
                      }}
                    >
                      🎟️ {coupon.code} ({coupon.discount_percent}%)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pricing Details */}
            <div className="pricing-summary-table">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {coinDiscountApplied && (
                <div className="summary-row saving">
                  <span>Loyalty Coins Discount</span>
                  <span>-₹{coinDiscountVal.toFixed(2)}</span>
                </div>
              )}
              {promoDiscount > 0 && (
                <div className="summary-row saving">
                  <span>Promo Code ({(promoDiscount*100)}%)</span>
                  <span>-₹{promoDiscountVal.toFixed(2)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Taxes & Luxury Levy (8%)</span>
                <span>₹{tax.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>Packing Fee</span>
                <span>₹{packingCharge.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>Delivery Fee (Estimate)</span>
                <span>₹{deliveryCharge.toFixed(2)}</span>
              </div>
              <div className="divider"></div>
              <div className="summary-row grand-total">
                <span>Grand Total</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Checkout Button */}
            <button className="cart-checkout-btn btn-primary" onClick={handleCheckoutClick}>
              Proceed to Table Checkout <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
