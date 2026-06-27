"use client";

import { useState, useEffect, useRef } from "react";
import { ArrowRight, ChevronDown, Award, Mail, Phone, MapPin, Leaf, Flame, Sparkles } from "lucide-react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import MenuCard from "./components/MenuCard";
import ProductDetailsModal from "./components/ProductDetailsModal";
import CartDrawer from "./components/CartDrawer";
import CheckoutStepper from "./components/CheckoutStepper";
import UserDashboard from "./components/UserDashboard";

const INITIAL_MENU = [
  { id: 1, name: "All Mix Oats (Fruits & Nuts)", price: 180.00, calories: 350, rating: 4.8, category: "Oats", description: "Premium oats packed with a healthy mix of dry nuts and delicious fresh seasonal fruits.", image: "/all_mix_oats.png", inStock: true },
  { id: 2, name: "Fruit Oats", price: 150.00, calories: 290, rating: 4.7, category: "Oats", description: "Soaked oats topped with fresh apples, bananas, grapes, and berries.", image: "/fruit_oats.png", inStock: true },
  { id: 3, name: "High Protein Oats Chocolate", price: 210.00, calories: 420, rating: 4.9, category: "Oats", description: "Chocolate infused rolled oats boosted with premium whey protein, dark chocolate chips, and banana.", image: "/chocolate_oats.png", inStock: true },
  { id: 4, name: "Muesli", price: 130.00, calories: 310, rating: 4.6, category: "Oats", description: "Toasted muesli mix served with chilled almond milk, dry raisins, and pumpkin seeds.", image: "/muesli.png", inStock: true },
  { id: 5, name: "Plain Oats (Soaked/Boiled)", price: 90.00, calories: 220, rating: 4.5, category: "Oats", description: "Simple, wholesome plain oats boiled to perfection or soaked overnight.", image: "/plain_oats.png", inStock: true },
  { id: 6, name: "Brown Bread", price: 80.00, calories: 150, rating: 4.6, category: "Breads", description: "Freshly baked artisanal brown bread loaf, sliced and toasted.", image: "/brown_bread.png", inStock: true },
  { id: 7, name: "Multi Grain Bread", price: 100.00, calories: 180, rating: 4.7, category: "Breads", description: "Artisan bread packed with wholesome seeds, oats, and grains.", image: "/multi_grain_bread.png", inStock: true },
  { id: 8, name: "Whole Wheat Bread", price: 90.00, calories: 160, rating: 4.6, category: "Breads", description: "Artisan baked 100% whole wheat sliced bread loaf.", image: "/whole_wheat_bread.png", inStock: true },
  { id: 9, name: "Almond Butter (Creamy/Crunchy)", price: 250.00, calories: 190, rating: 4.8, category: "Butter", description: "Pure organic almond butter available in premium creamy or crunchy texture.", image: "/almond_butter.png", inStock: true },
  { id: 10, name: "Dark Chocolate Peanut Butter", price: 180.00, calories: 210, rating: 4.9, category: "Butter", description: "Rich dark chocolate swirled with high-quality roasted peanut butter.", image: "/chocolate_peanut_butter.png", inStock: true },
  { id: 11, name: "Peanut Butter", price: 140.00, calories: 200, rating: 4.7, category: "Butter", description: "Classic creamy golden peanut butter made from high-grade roasted peanuts.", image: "/peanut_butter_item.png", inStock: true }
];

export default function Home() {
  // Navigation & View Toggles
  const [activeSection, setActiveSection] = useState("home");
  const [activeDashboard, setActiveDashboard] = useState(null); // 'user', null (main page)

  // Catalog state
  const [menuItems, setMenuItems] = useState(INITIAL_MENU);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [favorites, setFavorites] = useState([1, 3]);

  // Cart & checkout state
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutSummary, setCheckoutSummary] = useState(null); // null when not in checkout
  const [coinDiscountApplied, setCoinDiscountApplied] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0);

  // User state
  const [userCoins, setUserCoins] = useState(0);
  const [orderHistory, setOrderHistory] = useState([]);
  const [syncedPhone, setSyncedPhone] = useState("");
  const [settings, setSettings] = useState({});
  const [activeCoupons, setActiveCoupons] = useState([]);

  // Fetch initial dynamic menu catalog from database and sync localStorage on mount
  useEffect(() => {
    async function fetchMenu() {
      try {
        const res = await fetch("/api/menu");
        const data = await res.json();
        if (data.success) {
          setMenuItems(data.menu);
          setSettings(data.settings || {});
          setActiveCoupons(data.coupons || []);
        }
      } catch (err) {
        console.error("Failed to load catalog menu:", err);
      }
    }
    fetchMenu();

    if (typeof window !== "undefined") {
      const storedCoins = localStorage.getItem("theoh_coins");
      const storedHistory = localStorage.getItem("theoh_history");
      const storedPhone = localStorage.getItem("theoh_phone");
      const storedFavorites = localStorage.getItem("theoh_favorites");
      const storedCart = localStorage.getItem("theoh_cart");

      if (storedCoins) setUserCoins(parseInt(storedCoins, 10));
      if (storedHistory) setOrderHistory(JSON.parse(storedHistory));
      if (storedPhone) setSyncedPhone(storedPhone);
      if (storedFavorites) setFavorites(JSON.parse(storedFavorites));
      if (storedCart) setCart(JSON.parse(storedCart));

      // Scroll to query section if redirected
      const params = new URLSearchParams(window.location.search);
      const section = params.get("section");
      if (section) {
        setTimeout(() => {
          const element = document.getElementById(section);
          if (element) {
            window.scrollTo({
              top: element.offsetTop - 80,
              behavior: "smooth"
            });
            setActiveSection(section);
          }
        }, 300);
      }
    }
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem("theoh_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("theoh_coins", userCoins.toString());
  }, [userCoins]);

  useEffect(() => {
    localStorage.setItem("theoh_favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("theoh_phone", syncedPhone);
  }, [syncedPhone]);

  useEffect(() => {
    localStorage.setItem("theoh_history", JSON.stringify(orderHistory));
  }, [orderHistory]);


  // Quick View details modal
  const [selectedItem, setSelectedItem] = useState(null);

  // Mouse Glow Followers coordinate states
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [followerPos, setFollowerPos] = useState({ x: 0, y: 0 });

  // Floating ingredients parallax references
  const heroRef = useRef(null);
  const [parallaxOffset, setParallaxOffset] = useState(0);

  // FAQ interactive state
  const [openFaq, setOpenFaq] = useState(null);

  // Contact form state
  const [contactForm, setContactForm] = useState({ name: "", email: "", notes: "" });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Splash screen state
  const [showSplash, setShowSplash] = useState(true);
  const [splashFade, setSplashFade] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [showTelugu, setShowTelugu] = useState(false);
  const [typingComplete, setTypingComplete] = useState(false);

  useEffect(() => {
    const fullText = "THE OH !";
    let index = 0;
    
    // Typewriter timing starts at 500ms
    const typingTimer = setTimeout(() => {
      const interval = setInterval(() => {
        setTypedText(fullText.slice(0, index + 1));
        index++;
        if (index >= fullText.length) {
          clearInterval(interval);
          setTypingComplete(true);
          setTimeout(() => {
            setShowTelugu(true);
          }, 350);
        }
      }, 130);
      return () => clearInterval(interval);
    }, 500);

    const fadeTimer = setTimeout(() => {
      setSplashFade(true);
    }, 3400);

    const unmountTimer = setTimeout(() => {
      setShowSplash(false);
    }, 4000);

    return () => {
      clearTimeout(typingTimer);
      clearTimeout(fadeTimer);
      clearTimeout(unmountTimer);
    };
  }, []);

  useEffect(() => {
    // Scroll event to handle navbar section triggers
    const handleScroll = () => {
      const scrollPos = window.scrollY + 200;
      const sections = ["home", "menu", "offers", "about", "faq", "contact"];
      
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const top = element.offsetTop;
          const height = element.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }

      // Parallax calculations
      if (heroRef.current) {
        const scrolled = window.scrollY;
        setParallaxOffset(scrolled * 0.15);
      }
    };

    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("scroll", handleScroll);
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  // Soft lagging follower interpolation
  useEffect(() => {
    let frameId;
    const updateFollower = () => {
      setFollowerPos((prev) => {
        const dx = mousePos.x - prev.x;
        const dy = mousePos.y - prev.y;
        return {
          x: prev.x + dx * 0.1,
          y: prev.y + dy * 0.1,
        };
      });
      frameId = requestAnimationFrame(updateFollower);
    };
    frameId = requestAnimationFrame(updateFollower);
    return () => cancelAnimationFrame(frameId);
  }, [mousePos]);

  // Cart operations
  const handleAddToCart = (item, details = null) => {
    let newItem = { ...item };
    if (details) {
      newItem.selectedAddons = details.selectedAddons;
      newItem.addonsTotal = details.addonsTotal;
      newItem.quantity = details.quantity;
    } else if (item.selectedAddons && Array.isArray(item.selectedAddons)) {
      newItem.selectedAddons = item.selectedAddons;
      newItem.addonsTotal = item.addonsTotal || 0;
      newItem.quantity = item.quantity || 1;
    } else {
      newItem.selectedAddons = [];
      newItem.addonsTotal = 0;
      newItem.quantity = 1;
    }

    setCart((prevCart) => {
      // Find matching item (with exact same addons)
      const matches = prevCart.findIndex(
        (i) => i.id === item.id && 
        JSON.stringify(i.selectedAddons || []) === JSON.stringify(newItem.selectedAddons || [])
      );

      if (matches > -1) {
        const updated = [...prevCart];
        updated[matches] = {
          ...updated[matches],
          quantity: updated[matches].quantity + newItem.quantity
        };
        return updated;
      }
      return [...prevCart, newItem];
    });
  };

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

  const handleIncrementQty = (item) => {
    setCart((prevCart) => {
      let idx = prevCart.findIndex(i => i.id === item.id && (!i.selectedAddons || i.selectedAddons.length === 0));
      if (idx === -1) {
        idx = prevCart.findIndex(i => i.id === item.id);
      }
      if (idx > -1) {
        const updated = [...prevCart];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + 1
        };
        return updated;
      }
      return [...prevCart, { ...item, selectedAddons: [], addonsTotal: 0, quantity: 1 }];
    });
  };

  const handleDecrementQty = (item) => {
    setCart((prevCart) => {
      let idx = prevCart.findIndex(i => i.id === item.id && (!i.selectedAddons || i.selectedAddons.length === 0));
      if (idx === -1) {
        idx = prevCart.findIndex(i => i.id === item.id);
      }
      if (idx > -1) {
        const updated = [...prevCart];
        if (updated[idx].quantity > 1) {
          updated[idx] = {
            ...updated[idx],
            quantity: updated[idx].quantity - 1
          };
          return updated;
        } else {
          return updated.filter((_, i) => i !== idx);
        }
      }
      return prevCart;
    });
  };

  const handleRemoveCartItem = (index) => {
    setCart((prevCart) => prevCart.filter((_, idx) => idx !== index));
  };

  // Favorites toggle
  const handleToggleFavorite = (id) => {
    setFavorites((prev) => {
      const newFavs = prev.includes(id) ? prev.filter(fId => fId !== id) : [...prev, id];
      if (syncedPhone) {
        fetch("/api/user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: syncedPhone,
            favorites: newFavs
          })
        }).catch(err => console.error("Error updating favorites in DB:", err));
      }
      return newFavs;
    });
  };

  // Stepper success operations
  const handleOrderConfirmed = (orderId, grandTotal, phone = "") => {
    const finalOrderId = orderId || "OH-" + Math.floor(100000 + Math.random() * 900000);
    const finalTotal = grandTotal !== undefined ? grandTotal : checkoutSummary.grandTotal;

    const newOrder = {
      id: finalOrderId,
      date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      items: cart.map(c => `${c.name} x${c.quantity}`).join(", "),
      total: finalTotal,
      status: "Culinary Preparation",
      statusClass: "preparing"
    };

    // Sync state locally
    setOrderHistory(prev => [newOrder, ...prev]);

    // Sync with database if phone is provided
    if (phone) {
      const active = phone.trim();
      setSyncedPhone(active);
      fetch(`/api/user?phone=${encodeURIComponent(active)}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setUserCoins(data.wallet.balance);
            setOrderHistory(data.orders);
          }
        })
        .catch(err => console.error("Failsafe: error fetching profile after order:", err));
    }

    // Clear cart drawer status
    setCart([]);
    setCoinDiscountApplied(false);
    setPromoDiscount(0);
  };



  // Filtering Menu
  const filteredMenuItems = menuItems.filter((item) => {
    if (selectedCategory === "Favorites") {
      return favorites.includes(item.id);
    }
    return selectedCategory === "All" || item.category === selectedCategory;
  });

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (contactForm.name && contactForm.email) {
      setContactSubmitted(true);
      setContactForm({ name: "", email: "", notes: "" });
      setTimeout(() => setContactSubmitted(false), 5000);
    }
  };

  return (
    <div className="app-container">
      {/* Splash Screen Loader */}
      {showSplash && (
        <div className={`splash-screen-overlay ${splashFade ? "fade-out" : ""}`}>
          <div className="splash-coaster-logo">
            <svg className="splash-circle-svg" viewBox="0 0 200 200">
              <circle 
                className="splash-circle-path" 
                cx="100" 
                cy="100" 
                r="95" 
                fill="none" 
                stroke="var(--accent-gold)" 
                strokeWidth="2.5" 
              />
            </svg>
            <div className="splash-circle-content">
              <h1 className="splash-logo-title">
                {typedText.split("").map((char, idx) => (
                  <span 
                    key={idx} 
                    className="splash-letter"
                  >
                    {char === " " ? "\u00A0" : char}
                  </span>
                ))}
                {!typingComplete && <span className="typewriter-cursor"></span>}
              </h1>
              <h2 className={`splash-logo-telugu ${showTelugu ? "active" : ""}`}>!!ఓట్స్ హాబిట్!!</h2>
            </div>
          </div>
        </div>
      )}

      {/* Custom Mouse Follower & Glow (Only for non-touch viewports) */}
      <div 
        className="mouse-follower" 
        style={{ left: `${followerPos.x}px`, top: `${followerPos.y}px` }}
      ></div>
      <div 
        className="mouse-glow" 
        style={{ left: `${mousePos.x}px`, top: `${mousePos.y}px` }}
      ></div>

      {/* Global Navbar */}
      <Navbar 
        onCartToggle={() => setCartOpen(!cartOpen)} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onDashboardToggle={setActiveDashboard}
        activeDashboard={activeDashboard}
        userCoins={userCoins}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />

      {/* RENDER ACTIVE DASHBOARDS (IF TOGGLED) */}
      {activeDashboard === "user" ? (
        <main className="section-padding" style={{ marginTop: "80px" }}>
          <UserDashboard 
            userCoins={userCoins} 
            orderHistory={orderHistory} 
            onFetchProfile={(coins, history, phone, dbFavorites) => {
              setUserCoins(coins);
              setOrderHistory(history);
              setSyncedPhone(phone);
              if (dbFavorites) {
                setFavorites(dbFavorites);
              }
            }}
            activePhone={syncedPhone}
          />
        </main>
      ) : checkoutSummary ? (
        /* CHECKOUT STEPPER SCREEN */
        <main className="section-padding" style={{ background: "linear-gradient(135deg, #FAF8F5 0%, #F5F1EB 100%)", minHeight: "85vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckoutStepper 
            orderSummary={checkoutSummary}
            cartItems={cart}
            onOrderSuccess={handleOrderConfirmed}
            onClose={() => setCheckoutSummary(null)}
            addUserCoins={(coins) => setUserCoins(prev => prev + coins)}
            onViewDashboard={() => setActiveDashboard("user")}
            settings={settings}
          />
        </main>
      ) : (
        /* MAIN LANDING SITE */
        <main>
          {/* SECTION 1: HERO SECTION */}
          <section id="home" className="hero-section" ref={heroRef}>
            <video autoPlay loop muted playsInline className="hero-video-bg">
              <source src="https://res.cloudinary.com/dcttatiuj/video/upload/v1782570543/the_oh_hmh2vk.mp4" type="video/mp4" />
            </video>
            
            <div className="hero-grid">
              
              <div className="hero-left">
                <span className="hero-mini-tag">
                  <Sparkles size={12} className="icon-gold" /> The Perfect Oats Habit
                </span>
                <h1 className="hero-title">
                  Healthy, delicious <br />
                  <span>meals powered by oats.</span>
                </h1>

                <div className="hero-ctas">
                  <button 
                    className="btn-primary"
                    onClick={() => {
                      const element = document.getElementById("menu");
                      if (element) {
                        window.scrollTo({ top: element.offsetTop - 80, behavior: "smooth" });
                      }
                    }}
                  >
                    Order Selection <ArrowRight size={16} />
                  </button>
                  <button 
                    className="btn-secondary"
                    onClick={() => {
                      const element = document.getElementById("about");
                      if (element) {
                        window.scrollTo({ top: element.offsetTop - 80, behavior: "smooth" });
                      }
                    }}
                  >
                    Explore Chef's Story
                  </button>
                </div>
              </div>

              {/* Parallax elements side */}
              <div className="hero-right">
              </div>

            </div>
          </section>

          {/* SECTION 2: OFFERS / PROMO CARDS */}
          <section id="offers" className="offers-section section-padding">
            <div className="section-header">
              <span className="section-subtitle">EXCLUSIVE DINING CARDS</span>
              <h2 className="section-title">Lounge Reserve Benefits</h2>
              <div className="header-divider"></div>
            </div>

            <div className="offers-grid">
              <div className="offer-card glass-effect">
                <div className="offer-badge">20% OFF</div>
                <h3 className="offer-title">Guest Welcome Accord</h3>
                <p className="offer-desc">Apply code <strong>WELCOME20</strong> in your lounge cart selection to redeem 20% off your initial culinary order.</p>
                <div className="offer-footer">
                  <span>VALID ON INITIAL SELECTION</span>
                </div>
              </div>

              <div className="offer-card glass-effect">
                <div className="offer-badge">10% OFF</div>
                <h3 className="offer-title">Reserve Club Member</h3>
                <p className="offer-desc">Utilize promo code <strong>RESERVE10</strong> on order subtotals above ₹500 to earn 10% cash discount value.</p>
                <div className="offer-footer">
                  <span>VALID ON RESERVES OVER ₹500</span>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: MENU FILTER & PRODUCTS CATALOG */}
          <section id="menu" className="menu-section section-padding">
            <div className="section-header">
              <span className="section-subtitle">THE RESERVES CATALOG</span>
              <h2 className="section-title">Seasonal Culinary Plating</h2>
              <div className="header-divider"></div>
            </div>

            {/* Category selection tabs */}
            <div className="category-tabs-container">
              {["All", "Oats", "Breads", "Butter", "Favorites"].map((category) => (
                <button
                  key={category}
                  className={`category-tab-btn ${selectedCategory === category ? "active" : ""}`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                  {selectedCategory === category && <span className="tab-pill-indicator"></span>}
                </button>
              ))}
            </div>

            {/* Catalog Grid */}
            <div className="catalog-products-grid">
              {filteredMenuItems.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  onQuickView={setSelectedItem}
                  onAddToCart={handleAddToCart}
                  isFavorite={favorites.includes(item.id)}
                  onToggleFavorite={handleToggleFavorite}
                  cartQuantity={cart.filter(i => i.id === item.id).reduce((sum, i) => sum + i.quantity, 0)}
                  onIncrement={handleIncrementQty}
                  onDecrement={handleDecrementQty}
                />
              ))}
            </div>
          </section>

          {/* SECTION 4: ABOUT THE CRAFT */}
          <section id="about" className="about-section section-padding">
            <div className="about-grid">
              <div className="about-left">
                <img src="/about_oats.png" alt="The OH Oats Preparation" className="about-main-img" />
                <div className="about-img-tag glass-effect">
                  <Award size={18} className="icon-gold" /> Premium Organic Ingredients
                </div>
              </div>

              <div className="about-right">
                <span className="section-subtitle">OUR HEALTH MANIFESTO</span>
                <h2 className="about-title">Healthy, delicious meals powered by oats.</h2>
                <div className="about-divider"></div>
                <p className="about-desc">
                  At The OH, we believe that healthy eating should never compromise on taste. We've crafted a menu entirely powered by oats to fuel your day.
                </p>
                <p className="about-desc">
                  Our creations unite the wholesome goodness of premium oats with fresh fruits, vegetables, and natural sweeteners. Every dish is carefully prepared to ensure maximum nutrition and incredible flavor.
                </p>

                <div className="manifesto-badges-row">
                  <div className="manifesto-badge">
                    <Leaf size={14} className="icon-primary" />
                    <span>100% Organic</span>
                  </div>
                  <div className="manifesto-badge">
                    <Flame size={14} className="icon-gold" />
                    <span>Low Carbon Sourcing</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: FAQS (GOLD ACCORDIONS) */}
          <section id="faq" className="faq-section section-padding">
            <div className="section-header">
              <span className="section-subtitle">GUEST INQUIRIES</span>
              <h2 className="section-title">Dining FAQ</h2>
              <div className="header-divider"></div>
            </div>

            <div className="faq-accordion-container">
              {[
                {
                  q: "How does private suite dining delivery operate?",
                  a: "Our chauffeurs deploy custom temperature-locked vaults inside electric luxury sedans. The culinary platter arrives in pristine thermal cloches, ready for white-glove assembly by your building's lobby concierge."
                },
                {
                  q: "What is the Starbucks Reserve coffee integration?",
                  a: "Select dishes and desserts incorporate wood-fired coffee reductions. For example, our A5 Wagyu shoyu dip is infused with barrel-aged cold brew reduction, and our Matcha lava cake utilizes espresso extract."
                },
                {
                  q: "Can I redeem my Reserve loyalty coins at checkouts?",
                  a: "Yes. Every coin balance can be redeemed in the checkout drawer to reduce total bills (1 coin equals a ₹1 deduction). Points are accrued automatically with every authorized checkout."
                },
                {
                  q: "Is kitchen sanitation and ingredient quality verified?",
                  a: "Our kitchen implements negative-pressure air filtration and hospital-grade sanitization. We air-freight ingredients from Tokyo's Toyosu Market three times weekly to preserve ocean-to-plate authenticity."
                }
              ].map((faq, idx) => (
                <div 
                  key={idx} 
                  className={`faq-accordion-item ${openFaq === idx ? "open" : ""}`}
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                >
                  <div className="faq-accordion-header">
                    <h4>{faq.q}</h4>
                    <ChevronDown size={16} className="faq-arrow-icon" />
                  </div>
                  <div className="faq-accordion-body">
                    <p>{faq.a}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 6: RESERVATIONS / CONTACT CONCIERGE */}
          <section id="contact" className="contact-section section-padding">
            <div className="contact-grid">
              
              <div className="contact-details">
                <span className="section-subtitle">RESERVE DESK</span>
                <h2 className="contact-title">Contact Concierge</h2>
                <p className="contact-intro">For bookings, private chef catering, or custom suite deliveries, connect with our desk.</p>
                
                <div className="contact-info-list">
                  <div className="info-row">
                    <Phone size={18} className="icon-gold" />
                    <span>+1 (800) 902-1402 (Reserves Hub)</span>
                  </div>
                  <div className="info-row">
                    <Mail size={18} className="icon-gold" />
                    <span>concierge@theohreserve.com</span>
                  </div>
                  <div className="info-row">
                    <MapPin size={18} className="icon-gold" />
                    <span>Miyashita Park Upper Deck, Shibuya, Tokyo / NY</span>
                  </div>
                </div>
              </div>

              <div className="contact-form-box glass-effect">
                <h4>Private Event Inquiry</h4>
                {contactSubmitted ? (
                  <div className="form-success-alert">
                    <Sparkles size={20} className="icon-gold" />
                    <p>Inquiry Transmitted Securely.</p>
                    <span>Our table concierge will contact you shortly.</span>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit}>
                    <div className="form-group-contact">
                      <label>Guest Name</label>
                      <input 
                        type="text" 
                        required 
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      />
                    </div>
                    <div className="form-group-contact">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        required 
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      />
                    </div>
                    <div className="form-group-contact">
                      <label>Event Preferences / Notes</label>
                      <textarea 
                        rows="3" 
                        value={contactForm.notes}
                        onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                      Transmit Request <ArrowRight size={16} />
                    </button>
                  </form>
                )}
              </div>

            </div>
          </section>
        </main>
      )}

      {/* Global Footer */}
      <Footer onDashboardToggle={setActiveDashboard} setActiveSection={setActiveSection} />

      {/* Side Cart Drawer */}
      <CartDrawer 
        isOpen={cartOpen} 
        onClose={() => setCartOpen(false)}
        onExploreMenu={() => {
          setCartOpen(false);
          setActiveDashboard(null);
          setTimeout(() => {
            const menuSection = document.getElementById("menu");
            if (menuSection) {
              window.scrollTo({
                top: menuSection.offsetTop - 80,
                behavior: "smooth"
              });
            }
          }, 100);
        }}
        cartItems={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        userCoins={userCoins}
        onCheckoutTrigger={setCheckoutSummary}
        coinDiscountApplied={coinDiscountApplied}
        setCoinDiscountApplied={setCoinDiscountApplied}
        promoDiscount={promoDiscount}
        setPromoDiscount={setPromoDiscount}
        settings={settings}
        activeCoupons={activeCoupons}
        syncedPhone={syncedPhone}
      />

      {/* Quick View Item Details Modal */}
      {selectedItem && (
        <ProductDetailsModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
}

