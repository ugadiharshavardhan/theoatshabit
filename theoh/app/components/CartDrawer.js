"use client";

import { X, Trash2, ArrowRight, Award, Plus, Minus, ExternalLink } from "lucide-react";
import { getItemBaseName } from "../lib/cartDisplay";
import { getCartLineCalories } from "../lib/productCalories";
import ItemSizeBadge from "./ItemSizeBadge";

export default function CartDrawer({ 
  isOpen, 
  onClose, 
  onExploreMenu,
  cartItems, 
  onUpdateQty, 
  onRemoveItem,
  onViewCartItem,
  userCoins, 
  onCheckoutTrigger,
  coinDiscountApplied,
  setCoinDiscountApplied,
  settings = {}
}) {

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => {
      const basePlusAddons = item.price + (item.addonsTotal || 0);
      return total + (basePlusAddons * item.quantity);
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const coinDiscountVal = coinDiscountApplied ? Math.min(subtotal, userCoins * 1) : 0;
  const taxRate = 0.08;
  const taxableAmount = Math.max(0, subtotal - coinDiscountVal);
  const tax = taxableAmount * taxRate;

  const packingCharge = parseFloat(settings.packing_charge || "10.00");
  const grandTotal = taxableAmount + tax + packingCharge;

  const handleCheckoutClick = () => {
    onCheckoutTrigger({
      subtotal,
      coinDiscount: coinDiscountVal,
      promoDiscount: 0,
      tax,
      grandTotal,
      couponCode: "",
      useCoins: coinDiscountApplied,
      userCoins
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
                const lineCalories = getCartLineCalories(item);
                const totalLineCalories =
                  lineCalories != null ? lineCalories * item.quantity : null;
                return (
                  <div key={`${item.id}-${idx}`} className="cart-item-row">
                    <img src={item.image} alt={item.name} className="cart-item-img" />
                    <div className="cart-item-details">
                      <h4 className="cart-item-name">
                        {getItemBaseName(item)}
                        <ItemSizeBadge item={item} className="cart-item-size-badge" />
                      </h4>
                      {item.selectedAddons && item.selectedAddons.length > 0 ? (
                        <div className="cart-item-addons">
                          {item.selectedAddons.map((a) => (
                            <span key={`${a.name}-${a.price}`} className="addon-tag">
                              +{a.name} ₹{parseFloat(a.price).toFixed(0)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="cart-item-no-addons">No add-ons selected</p>
                      )}
                      <div className="cart-item-pricing">
                        <span>Base ₹{item.price.toFixed(2)}</span>
                        {(item.addonsTotal || 0) > 0 && (
                          <span> · Add-ons ₹{item.addonsTotal.toFixed(2)}</span>
                        )}
                        <span> · ₹{itemUnitCost.toFixed(2)} each</span>
                      </div>
                      {lineCalories != null && (
                        <p className="cart-item-calories">
                          {lineCalories} kcal per bowl
                          {(item.selectedAddons?.length || 0) > 0 && " (incl. add-ons)"}
                          {item.quantity > 1 && ` · ${totalLineCalories} kcal total`}
                        </p>
                      )}
                      {onViewCartItem && (
                        <button
                          type="button"
                          className="cart-view-item-btn"
                          onClick={() => onViewCartItem(idx)}
                        >
                          <ExternalLink size={11} /> View item & add-ons
                        </button>
                      )}
                      
                      {/* Quantity buttons & delete icon */}
                      <div className="cart-item-actions">
                        <div className="quantity-stepper">
                          <button 
                            onClick={() => onUpdateQty(idx, item.quantity - 1)}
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
              <div className="summary-row">
                <span>Taxes & Luxury Levy (8%)</span>
                <span>₹{tax.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>Packing Fee</span>
                <span>₹{packingCharge.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>Delivery Fee (from ₹100 at checkout)</span>
                <span>—</span>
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
