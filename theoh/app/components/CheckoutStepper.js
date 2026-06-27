"use client";

import { useState, useEffect } from "react";
import { Check, CreditCard, Landmark, Truck, ShieldCheck, ShoppingCart, Award } from "lucide-react";

export default function CheckoutStepper({ 
  orderSummary, 
  cartItems, 
  onOrderSuccess, 
  onClose,
  addUserCoins,
  onViewDashboard,
  settings = {}
}) {
  const [step, setStep] = useState(1); // 1: Cart, 2: Address, 3: Payment, 4: Confirmation
  const [addressData, setAddressData] = useState({
    name: "",
    phone: "",
    diningMode: "delivery", // delivery, table
    location: "",
    tableNo: "",
    specialNotes: ""
  });
  const [savedAddresses, setSavedAddresses] = useState([]);

  useEffect(() => {
    const cleanPhone = addressData.phone.replace(/[^0-9]/g, "");
    if (cleanPhone.length >= 10) {
      fetch(`/api/user?phone=${cleanPhone}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            if (data.wallet) {
              setAddressData(prev => ({
                ...prev,
                name: prev.name || data.wallet.customerName || ""
              }));
            }
            if (data.addresses && Array.isArray(data.addresses)) {
              setSavedAddresses(data.addresses);
              if (data.addresses.length > 0) {
                setAddressData(prev => ({
                  ...prev,
                  location: prev.location || data.addresses[0]
                }));
              }
            }
          }
        })
        .catch(err => console.error("Error fetching user addresses:", err));
    } else {
      setSavedAddresses([]);
    }
  }, [addressData.phone]);
  
  const [paymentMethod, setPaymentMethod] = useState("card"); // card, netbanking, upi
  const [cardData, setCardData] = useState({
    number: "•••• •••• •••• 9284",
    expiry: "09/29",
    cvc: "•••",
    name: "User"
  });

  const [paymentStatus, setPaymentStatus] = useState("idle"); // idle, processing, success
  const [orderNumber, setOrderNumber] = useState("");
  const [showMockSimulator, setShowMockSimulator] = useState(false);
  const [mockOrderDetails, setMockOrderDetails] = useState(null);

  const deliveryCharge = parseFloat(settings.delivery_charge || "15.00");
  const packingCharge = parseFloat(settings.packing_charge || "10.00");
  const activeDeliveryFee = addressData.diningMode === "delivery" ? deliveryCharge : 0;
  const activePackingFee = packingCharge;

  const currentGrandTotal = orderSummary.subtotal - orderSummary.coinDiscount - orderSummary.promoDiscount + orderSummary.tax + activePackingFee + activeDeliveryFee;

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    // Generate static order number once
    setOrderNumber("OH-" + Math.floor(100000 + Math.random() * 900000));
  }, []);

  const handleNextStep = () => {
    if (step === 2) {
      if (!addressData.name.trim()) {
        alert("Please enter your Guest Name.");
        return;
      }
      if (!addressData.phone.trim()) {
        alert("Please enter your Concierge Phone number.");
        return;
      }
      // Simple phone format validation (needs to be at least 10 characters or digits)
      const cleanPhone = addressData.phone.replace(/[^0-9]/g, "");
      if (cleanPhone.length < 10) {
        alert("Please enter a valid 10-digit phone number (e.g. +91 98765 43210). Empty or incomplete formats will cause payment systems to fail.");
        return;
      }
      if (addressData.diningMode === "delivery" && !addressData.location.trim()) {
        alert("Please enter your Luxury Residence / Suite Location.");
        return;
      }
      if (addressData.diningMode === "takeaway" && !addressData.tableNo.trim()) {
        alert("Please enter your Preferred Pickup Time.");
        return;
      }
    }
    setStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setStep(prev => Math.max(1, prev - 1));
  };

  const handlePayment = async () => {
    setPaymentStatus("processing");
    try {
      const orderRes = await fetch("/api/checkout/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartItems,
          customerPhone: addressData.phone,
          couponCode: orderSummary.couponCode,
          useCoins: orderSummary.useCoins,
          customerName: addressData.name,
          receiverName: addressData.name,
          receiverPhone: addressData.phone,
          deliveryAddress: addressData.diningMode === "delivery" ? addressData.location : `Takeaway (Pickup: ${addressData.tableNo})`,
          landmark: "",
          pincode: "10022",
          specialInstructions: addressData.specialNotes
        })
      });

      const orderData = await orderRes.json();
      if (!orderData.success) {
        alert("Checkout Error: " + orderData.error);
        setPaymentStatus("idle");
        return;
      }

      if (orderData.isMock) {
        // Show simulated mock gateway
        setMockOrderDetails(orderData);
        setShowMockSimulator(true);
      } else {
        // Load Razorpay Script and open real checkout dialog!
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
          alert("Failed to load Razorpay SDK. Please check your internet connection.");
          setPaymentStatus("idle");
          return;
        }

        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "The OH Reserve",
          description: "Premium Oats Dining Selection",
          order_id: orderData.orderId,
          handler: async function (response) {
            setPaymentStatus("processing");
            try {
              const verifyRes = await fetch("/api/checkout/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                })
              });

              const verifyData = await verifyRes.json();
              if (!verifyData.success) {
                alert("Payment Verification Error: " + verifyData.error);
                setPaymentStatus("idle");
                return;
              }

              setOrderNumber(orderData.orderId);
              setPaymentStatus("success");
              setStep(4);

              const coinsEarned = orderData.totals.coinsEarned;
              addUserCoins(coinsEarned);
              onOrderSuccess(orderData.orderId, orderData.totals.grandTotal, addressData.phone);
            } catch (err) {
              console.error("Verification failed:", err);
              alert("Error verifying payment.");
              setPaymentStatus("idle");
            }
          },
          prefill: {
            name: addressData.name,
            contact: addressData.phone
          },
          theme: {
            color: "#0f3020"
          },
          modal: {
            ondismiss: function () {
              setPaymentStatus("idle");
            }
          }
        };

        const paymentObject = new window.Razorpay(options);
        paymentObject.open();
      }
    } catch (err) {
      console.error(err);
      alert("Payment connection error occurred. Please try again.");
      setPaymentStatus("idle");
    }
  };

  const handleSimulateSuccess = async () => {
    setShowMockSimulator(false);
    setPaymentStatus("processing");
    try {
      const verifyRes = await fetch("/api/checkout/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: mockOrderDetails.orderId,
          razorpay_payment_id: "pay_mock_" + Math.random().toString(36).substring(2, 10).toUpperCase(),
          razorpay_signature: "mock_signature",
          notes: {
            customerName: addressData.name,
            customerPhone: addressData.phone,
            receiverName: addressData.name,
            receiverPhone: addressData.phone,
            deliveryAddress: addressData.diningMode === "delivery" ? addressData.location : `Takeaway (Pickup: ${addressData.tableNo})`,
            landmark: "",
            pincode: "10022",
            specialInstructions: addressData.specialNotes,
            subtotal: mockOrderDetails.totals.subtotal.toString(),
            coinDiscount: mockOrderDetails.totals.coinDiscount.toString(),
            promoDiscount: mockOrderDetails.totals.promoDiscount.toString(),
            tax: mockOrderDetails.totals.tax.toString(),
            grandTotal: mockOrderDetails.totals.grandTotal.toString(),
            coinsEarned: mockOrderDetails.totals.coinsEarned.toString(),
            couponCode: orderSummary.couponCode || "",
            cartItemsJson: JSON.stringify(cartItems.map(item => ({
              id: item.id,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              selectedAddons: item.selectedAddons || []
            })))
          }
        })
      });

      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        alert("Payment Verification Error: " + verifyData.error);
        setPaymentStatus("idle");
        return;
      }

      setOrderNumber(mockOrderDetails.orderId);
      setPaymentStatus("success");
      setStep(4);

      const coinsEarned = mockOrderDetails.totals.coinsEarned;
      addUserCoins(coinsEarned);
      onOrderSuccess(mockOrderDetails.orderId, mockOrderDetails.totals.grandTotal, addressData.phone);
    } catch (err) {
      console.error(err);
      alert("Verification simulation error.");
      setPaymentStatus("idle");
    }
  };

  const getStepProgressWidth = () => {
    switch (step) {
      case 1: return "15%";
      case 2: return "50%";
      case 3: return "85%";
      case 4: return "100%";
      default: return "0%";
    }
  };

  return (
    <div className="checkout-stepper-wrapper glass-effect">
      {/* Progress Stepper Bar */}
      <div className="stepper-progress-header">
        <div className="stepper-steps">
          {[
            { label: "Selections", icon: <ShoppingCart size={14} />, num: 1 },
            { label: "Dining/Suite", icon: <Truck size={14} />, num: 2 },
            { label: "Payment", icon: <CreditCard size={14} />, num: 3 },
            { label: "Enjoy", icon: <Check size={14} />, num: 4 }
          ].map((s) => (
            <div 
              key={s.num} 
              className={`step-indicator ${step >= s.num ? "active" : ""} ${step === s.num ? "current" : ""}`}
            >
              <div className="indicator-icon">
                {step > s.num ? <Check size={12} /> : s.icon}
              </div>
              <span className="indicator-label">{s.label}</span>
            </div>
          ))}
        </div>
        <div className="progress-track-bg">
          <div className="progress-fill-line" style={{ width: getStepProgressWidth() }}></div>
        </div>
      </div>

      {/* Stepper Body */}
      <div className="stepper-body">
        
        {/* STEP 1: REVIEW CART ITEMS */}
        {step === 1 && (
          <div className="stepper-slide">
            <h3 className="stepper-title">Verify Fine Dining Selections</h3>
            <div className="stepper-cart-summary">
              {cartItems.map((item, idx) => (
                <div key={idx} className="checkout-summary-row">
                  <div className="summary-left">
                    <span className="qty-tag">{item.quantity}x</span>
                    <div>
                      <p className="item-name">{item.name}</p>
                      {item.selectedAddons && item.selectedAddons.length > 0 && (
                        <p className="addons-subtext">+{item.selectedAddons.map(a=>a.name).join(", ")}</p>
                      )}
                    </div>
                  </div>
                  <span className="item-price">₹{((item.price + (item.addonsTotal || 0)) * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="checkout-math-summary">
              <div className="math-row">
                <span>Subtotal</span>
                <span>₹{orderSummary.subtotal.toFixed(2)}</span>
              </div>
              {orderSummary.coinDiscount > 0 && (
                <div className="math-row saving">
                  <span>Coins Redeemed</span>
                  <span>-₹{orderSummary.coinDiscount.toFixed(2)}</span>
                </div>
              )}
              {orderSummary.promoDiscount > 0 && (
                <div className="math-row saving">
                  <span>Promo Code Deduction</span>
                  <span>-₹{orderSummary.promoDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="math-row">
                <span>Luxury Service Tax & Levy (8%)</span>
                <span>₹{orderSummary.tax.toFixed(2)}</span>
              </div>
              <div className="math-row">
                <span>Packing Fee</span>
                <span>₹{packingCharge.toFixed(2)}</span>
              </div>
              <div className="math-row">
                <span>Delivery Fee ({addressData.diningMode === "delivery" ? "Delivery" : "Excluded"})</span>
                <span>₹{activeDeliveryFee.toFixed(2)}</span>
              </div>
              <div className="divider"></div>
              <div className="math-row total">
                <span>Total Bill</span>
                <span>₹{currentGrandTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="stepper-actions">
              <button className="btn-secondary" onClick={onClose}>Return to Menu</button>
              <button className="btn-primary" onClick={handleNextStep}>Dining Sourcing <Truck size={14} /></button>
            </div>
          </div>
        )}

        {/* STEP 2: ADDRESS / DINING OPTION */}
        {step === 2 && (
          <div className="stepper-slide">
            <h3 className="stepper-title">Dining Logistics & Concierge</h3>
            
            <div className="dining-mode-tabs">
              <button 
                className={`dining-mode-btn ${addressData.diningMode === "delivery" ? "active" : ""}`}
                onClick={() => setAddressData({...addressData, diningMode: "delivery"})}
              >
                In-Suite Premium Delivery
              </button>
              <button 
                className={`dining-mode-btn ${addressData.diningMode === "takeaway" ? "active" : ""}`}
                onClick={() => setAddressData({...addressData, diningMode: "takeaway"})}
              >
                Takeaway
              </button>
            </div>

            <div className="input-form-grid">
              <div className="input-group">
                <label>Guest Name</label>
                <input 
                  type="text" 
                  name="name"
                  autoComplete="name"
                  placeholder="e.g. User"
                  value={addressData.name} 
                  onChange={(e) => setAddressData({...addressData, name: e.target.value})}
                />
              </div>

              <div className="input-group">
                <label>Concierge Phone</label>
                <input 
                  type="text" 
                  name="tel"
                  autoComplete="tel"
                  placeholder="e.g. +91 9876543210"
                  value={addressData.phone} 
                  onChange={(e) => setAddressData({...addressData, phone: e.target.value})}
                />
              </div>

              {addressData.diningMode === "delivery" ? (
                <div className="input-group span-2">
                  <label>Luxury Residence / Suite Location</label>
                  
                  {savedAddresses.length > 0 && (
                    <div style={{ marginBottom: "12px" }}>
                      <span style={{ fontSize: "11px", color: "rgba(15, 77, 47, 0.7)", display: "block", marginBottom: "4px", fontWeight: "600" }}>
                        Saved Address Book:
                      </span>
                      <select
                        name="saved-address"
                        value={addressData.location}
                        onChange={(e) => setAddressData({...addressData, location: e.target.value})}
                        style={{
                          background: "#fff",
                          border: "1px solid var(--border-color)",
                          color: "var(--text-charcoal)",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          width: "100%",
                          outline: "none",
                          fontSize: "13px",
                          fontFamily: "var(--font-body)",
                          marginBottom: "10px"
                        }}
                      >
                        {savedAddresses.map((addr, i) => (
                          <option key={i} value={addr}>{addr}</option>
                        ))}
                        <option value="">-- Or enter a custom address below --</option>
                      </select>
                    </div>
                  )}

                  <input 
                    type="text" 
                    name="address"
                    autoComplete="street-address"
                    placeholder="e.g. Flat 402, Green Meadows Apartments"
                    value={addressData.location} 
                    onChange={(e) => setAddressData({...addressData, location: e.target.value})}
                  />
                </div>
              ) : (
                <div className="input-group span-2">
                  <label>Preferred Pickup Time</label>
                  <input 
                    type="text" 
                    name="pickup-time"
                    placeholder="e.g. In 15 minutes / 6:30 PM"
                    value={addressData.tableNo} 
                    onChange={(e) => setAddressData({...addressData, tableNo: e.target.value})}
                  />
                </div>
              )}

              <div className="input-group span-2">
                <label>Tasting / Dietary Requests</label>
                <textarea 
                  rows="2"
                  placeholder="e.g. Ensure hygienic packaging. Serve hot."
                  value={addressData.specialNotes} 
                  onChange={(e) => setAddressData({...addressData, specialNotes: e.target.value})}
                />
              </div>
            </div>

            <div className="stepper-actions">
              <button className="btn-secondary" onClick={handlePrevStep}>Back</button>
              <button className="btn-primary" onClick={handleNextStep}>Proceed to Payment</button>
            </div>
          </div>
        )}

        {/* STEP 3: PAYMENT METHOD (RAZORPAY INTEGRATION) */}
        {step === 3 && (
          <div className="stepper-slide">
            <h3 className="stepper-title">Order Payment Authorization</h3>
            
            {paymentStatus === "processing" ? (
              <div className="payment-processing-overlay">
                <div className="loading-spinner-luxury"></div>
                <h4>Contacting Razorpay Secure Gateway...</h4>
                <p>Authenticating secure dining transaction. Please do not close this window.</p>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "30px 20px", textAlign: "center" }}>
                  <div style={{ marginBottom: "25px", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(212, 175, 55, 0.1)", border: "1px solid var(--accent-gold)", padding: "10px 20px", borderRadius: "30px" }}>
                      <ShieldCheck size={18} className="icon-gold" />
                      <span className="text-gold" style={{ fontSize: "0.85rem", fontWeight: "600", letterSpacing: "1px" }}>RAZORPAY SECURE GATEWAY</span>
                    </div>
                  </div>

                  <div style={{ width: "100%", maxWidth: "400px", margin: "0 auto 10px auto", display: "flex", justifyContent: "space-between", fontSize: "1.05rem" }}>
                    <span style={{ color: "var(--text-muted)" }}>Order Reference:</span>
                    <strong style={{ color: "#fff" }}>{orderNumber}</strong>
                  </div>
                  <div style={{ width: "100%", maxWidth: "400px", margin: "0 auto 25px auto", display: "flex", justifyContent: "space-between", fontSize: "1.3rem", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "15px" }}>
                    <span>Total Bill:</span>
                    <strong className="text-gold">₹{currentGrandTotal.toFixed(2)}</strong>
                  </div>

                  <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", maxWidth: "350px", marginBottom: "30px", lineHeight: "1.6" }}>
                    Your dining request will be confirmed instantly upon authorization. You can choose to pay via Cards, UPI, Netbanking, or Wallet.
                  </p>

                  <div className="stepper-actions" style={{ width: "100%", maxWidth: "400px" }}>
                    <button className="btn-secondary" style={{ flex: 1 }} onClick={handlePrevStep}>Back</button>
                    <button className="btn-primary" style={{ flex: 2, justifyContent: "center" }} onClick={handlePayment}>
                      Pay with Razorpay <CreditCard size={16} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 4: ORDER CONFIRMED */}
        {step === 4 && (
          <div className="stepper-slide success-slide">
            <div className="success-lottie-check">
              <div className="checkmark-ring"></div>
              <Check size={36} className="checkmark-icon" />
            </div>

            <h3 className="success-title">Order Received and Authenticated</h3>
            <p className="success-subtitle">Order Reference: <strong>{orderNumber}</strong></p>
            
            <div className="success-receipt-card">
              <div className="receipt-row">
                <span>Guest</span>
                <span>{addressData.name}</span>
              </div>
              <div className="receipt-row">
                <span>Method</span>
                <span>{addressData.diningMode === "delivery" ? `In-Suite (${addressData.location})` : `Takeaway (Pickup: ${addressData.tableNo})`}</span>
              </div>
              <div className="receipt-row">
                <span>Authorized Bill</span>
                <span>₹{currentGrandTotal.toFixed(2)}</span>
              </div>
              <div className="receipt-divider"></div>
              <div className="receipt-loyalty-earn">
                <Award size={18} className="icon-gold" />
                <div>
                  <p className="reward-title">Coins Earned</p>
                  <p className="reward-desc">+{Math.floor(orderSummary.grandTotal)} Reserve points credited to account</p>
                </div>
              </div>
            </div>

            <p className="kitchen-countdown">
              {addressData.diningMode === "delivery" ? (
                <>Our culinary team has initiated plating. Projected service arrival in <strong>35 minutes</strong>.</>
              ) : (
                <>Your order is being prepared. It will be ready for pickup in <strong>20 minutes</strong>.</>
              )}
            </p>

             <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
              <button className="btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={onClose}>
                Back to Lounge / Menu
              </button>
              <button 
                className="btn-secondary" 
                style={{ width: "100%", justifyContent: "center", border: "1px solid var(--accent-gold)", color: "#fff" }}
                onClick={() => {
                  onClose();
                  if (onViewDashboard) onViewDashboard();
                }}
              >
                View Order History in Lounge Suite
              </button>
             </div>
          </div>
        )}

        {/* MOCK PAYMENT SIMULATOR MODAL */}
        {showMockSimulator && mockOrderDetails && (
          <div className="details-overlay-backdrop" style={{ zIndex: 1100, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div className="form-modal-box glass-dark-effect" style={{ maxWidth: "450px", textAlign: "center", border: "1px solid var(--accent-gold)", padding: "30px", borderRadius: "12px" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "15px" }}>
                <div style={{ padding: "10px", borderRadius: "50%", background: "rgba(212, 175, 55, 0.1)", border: "1px solid var(--accent-gold)" }}>
                  <ShieldCheck size={28} className="icon-gold" />
                </div>
              </div>
              
              <h3 style={{ fontFamily: "Cinzel, serif", fontSize: "1.3rem", color: "#fff", marginBottom: "5px" }}>
                Razorpay Payment Simulator
              </h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "20px" }}>
                Development environment fallback mode
              </p>

              <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: "6px", padding: "15px", marginBottom: "20px", textAlign: "left", fontSize: "0.9rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Order Reference</span>
                  <span style={{ color: "#fff", fontWeight: "bold" }}>{mockOrderDetails.orderId}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ color: "var(--text-muted)" }}>Grand Total</span>
                  <span className="text-gold" style={{ fontWeight: "bold" }}>₹{mockOrderDetails.totals.grandTotal.toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Currency</span>
                  <span style={{ color: "#fff" }}>INR (₹)</span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <button 
                  className="btn-primary" 
                  style={{ width: "100%", justifyContent: "center", background: "var(--accent-gold)", color: "#000" }} 
                  onClick={handleSimulateSuccess}
                >
                  Authorize Payment (Success)
                </button>
                <button 
                  className="btn-secondary" 
                  style={{ width: "100%", justifyContent: "center" }} 
                  onClick={() => {
                    setShowMockSimulator(false);
                    setPaymentStatus("idle");
                  }}
                >
                  Cancel Transaction
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
