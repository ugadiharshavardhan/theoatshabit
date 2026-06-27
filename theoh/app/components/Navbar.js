"use client";

import { useState, useEffect } from "react";
import { ShoppingBag, User, Settings, Menu, X, Award } from "lucide-react";

export default function Navbar({ 
  onCartToggle, 
  cartCount, 
  onDashboardToggle, 
  activeDashboard, 
  userCoins,
  activeSection,
  setActiveSection
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Home", id: "home" },
    { name: "Menu", id: "menu" },
    { name: "Offers", id: "offers" },
    { name: "Updates", id: "updates" },
    { name: "About", id: "about" },
    { name: "FAQ", id: "faq" },
    { name: "Contact", id: "contact" }
  ];

  const handleLinkClick = (id) => {
    setMobileMenuOpen(false);
    if (id === "updates") {
      if (typeof window !== "undefined") {
        window.location.href = "/updates";
      }
      return;
    }
    if (typeof window !== "undefined" && window.location.pathname !== "/") {
      window.location.href = `/?section=${id}`;
      return;
    }
    if (onDashboardToggle) onDashboardToggle(null); // Return to home if browsing
    if (setActiveSection) setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
  };

  return (
    <header className={`navbar-wrapper ${isScrolled ? "scrolled" : ""} ${mobileMenuOpen ? "mobile-open" : ""}`}>
      <div className="navbar-container">
        {/* Brand Logo */}
        <div className="navbar-logo" onClick={() => handleLinkClick("home")}>
          <span className="logo-main-text">THE OH !</span>
          <span className="logo-telugu-text">!!ఓట్స్ హాబిట్!!</span>
        </div>

        {/* Desktop Nav Links */}
        <nav className="desktop-nav">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleLinkClick(link.id)}
              className={`nav-link ${activeSection === link.id && !activeDashboard ? "active" : ""}`}
            >
              {link.name}
              <span className="underline-hover"></span>
            </button>
          ))}
        </nav>

        {/* Utility Controls */}
        <div className="navbar-actions">
          {/* Gold loyalty reward indicator */}
          <div className="loyalty-indicator" title="Your reward coins balance">
            <Award className="icon-gold" size={18} />
            <span className="coin-count">{userCoins} pts</span>
          </div>

          {/* User Dashboard Trigger */}
          <button 
            className={`action-btn ${activeDashboard === "user" ? "active" : ""}`}
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/profile";
              }
            }}
            title="User Dashboard"
          >
            <User size={20} />
          </button>

          {/* Cart Icon Trigger */}
          <button 
            className="action-btn cart-btn" 
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/cart";
              }
            }} 
            title="Shopping Cart"
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>

          {/* Mobile Menu Toggle */}
          <button className="mobile-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      <div className={`mobile-nav-drawer ${mobileMenuOpen ? "open" : ""}`}>
        <nav className="mobile-nav-links">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleLinkClick(link.id)}
              className={`mobile-nav-link ${activeSection === link.id && !activeDashboard ? "active" : ""}`}
            >
              {link.name}
            </button>
          ))}
          <div className="mobile-actions-divider"></div>
          <button 
            className="mobile-drawer-btn" 
            onClick={() => {
              setMobileMenuOpen(false);
              if (typeof window !== "undefined") {
                window.location.href = "/profile";
              }
            }}
          >
            <User size={18} /> My Account
          </button>

        </nav>
      </div>
    </header>
  );
}
