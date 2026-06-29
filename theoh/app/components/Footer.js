"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import TermsOfServiceBlock from "./TermsOfServiceBlock";

export default function Footer({ onDashboardToggle, setActiveSection }) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  const handleLinkClick = (id) => {
    if (onDashboardToggle) onDashboardToggle(null);
    if (setActiveSection) setActiveSection(id);

    if (typeof window !== "undefined" && window.location.pathname !== "/") {
      window.location.href = `/?section=${id}`;
      return;
    }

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
    <footer className="footer-wrapper">
      <div className="footer-container">
        
        {/* Brand Description Column */}
        <div className="footer-column brand-column">
          <div className="footer-logo" onClick={() => handleLinkClick("home")}>
            <span className="logo-main-text">THE OH !</span>
            <span className="logo-telugu-text">!!ఓట్స్ హాబిట్!!</span>
          </div>
          <p className="brand-desc">
            An avant-garde kitchen merging the refined craftsmanship of modern Tokyo gastronomy with Starbucks Reserve luxury coffee cultures and curated fine dining concepts.
          </p>
          <div className="social-links">
            <a href="https://www.instagram.com/theoh.hyd" className="social-icon" aria-label="Instagram">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
            </a>
          </div>
        </div>


        {/* Quick Links Column */}
        <div className="footer-column">
          <h4 className="footer-heading">Gastronomy</h4>
          <ul className="footer-links">
            <li><button onClick={() => handleLinkClick("menu")} className="footer-btn">Seasonal Menu</button></li>
            <li><button onClick={() => { if (typeof window !== "undefined") window.location.href = "/why-us"; }} className="footer-btn">Why Us</button></li>
            <li><button onClick={() => handleLinkClick("about")} className="footer-btn">Chef's Story</button></li>
          </ul>
        </div>

        {/* Support Links Column */}
        <div className="footer-column">
          <h4 className="footer-heading">Experience</h4>
          <ul className="footer-links">
            <li><button onClick={() => handleLinkClick("contact")} className="footer-btn">Contact Concierge</button></li>
            <li><button onClick={() => { if (typeof window !== "undefined") window.location.href = "/delivery-map"; }} className="footer-btn">Delivery Map</button></li>
            <li><button type="button" onClick={() => handleLinkClick("terms")} className="footer-btn">Terms of Service</button></li>
          </ul>
        </div>

        {/* Newsletter Column */}
        <div className="footer-column newsletter-column">
          <h4 className="footer-heading">The Reserve Club</h4>
          <p className="newsletter-desc">
            Subscribe to receive invitation-only access to chef tastings, seasonal releases, and private dining events.
          </p>
          <form className="newsletter-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="newsletter-input"
            />
            <button type="submit" className="newsletter-submit" aria-label="Submit">
              <Send size={16} />
            </button>
          </form>
          {subscribed && <span className="newsletter-success">Welcome to the Club. Verification sent.</span>}
        </div>

      </div>

      <section id="terms" className="footer-terms-section">
        <div className="footer-container">
          <TermsOfServiceBlock />
        </div>
      </section>

      <div className="footer-divider"></div>

      <div className="footer-bottom">
        <div className="copyright">
          © {new Date().getFullYear()} The OH Reserve. Crafted for Epicureans. All rights reserved.
        </div>
        
        {/* Payment Partner Badges */}
        <div className="payment-partners">
          <span className="payment-badge" title="Visa">Visa</span>
          <span className="payment-badge" title="Mastercard">MC</span>
          <span className="payment-badge" title="American Express">AMEX</span>
          <span className="payment-badge" title="Apple Pay">Apple Pay</span>
          <span className="payment-badge" title="Razorpay Secure">Razorpay</span>
        </div>
      </div>
    </footer>
  );
}
