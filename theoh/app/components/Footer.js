"use client";

export default function Footer({ onDashboardToggle, setActiveSection }) {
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
            <span className="logo-telugu-text footer-telugu-text">!!ఓట్స్ హాబిట్!!</span>
          </div>
          <p className="brand-desc">
            THE OH ! crafts signature Premium Oat Bowls from the finest ingredients — thoughtfully prepared, honestly nutritious, and delivered fresh to your door.
          </p>
          <div className="social-links">
            <a href="https://www.instagram.com/theoh.hyd" className="social-icon" aria-label="Instagram">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
            </a>
          </div>
        </div>


        {/* Quick Links Column */}
        <div className="footer-column">
          <h4 className="footer-heading">Explore</h4>
          <ul className="footer-links">
            <li><button onClick={() => handleLinkClick("menu")} className="footer-btn">Our Menu</button></li>
            <li><button onClick={() => { if (typeof window !== "undefined") window.location.href = "/why-us"; }} className="footer-btn">Why THE OH !</button></li>
            <li><button onClick={() => handleLinkClick("about")} className="footer-btn">Our Craft</button></li>
          </ul>
        </div>

        {/* Support Links Column */}
        <div className="footer-column">
          <h4 className="footer-heading">Our Experience</h4>
          <ul className="footer-links">
            <li><button onClick={() => handleLinkClick("contact")} className="footer-btn">Contact Us</button></li>
            <li><button onClick={() => { if (typeof window !== "undefined") window.location.href = "/delivery-map"; }} className="footer-btn">Delivery Coverage</button></li>
            <li><button type="button" onClick={() => { if (typeof window !== "undefined") window.location.href = "/terms"; }} className="footer-btn">Terms of Service</button></li>
          </ul>
        </div>

      </div>

      <div className="footer-divider"></div>

      <div className="footer-bottom">
        <div className="copyright">
          © {new Date().getFullYear()} THE OH !. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
