"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Award, Leaf, Sparkles } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export default function WhyUsPage() {
  const [userCoins, setUserCoins] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedCoins = localStorage.getItem("theoh_coins");
      if (storedCoins) {
        setUserCoins(parseInt(storedCoins, 10));
      }
    }
  }, []);

  return (
    <div className="why-us-page">
      <Navbar 
        onCartToggle={() => {
          if (typeof window !== "undefined") window.location.href = "/?section=menu";
        }} 
        cartCount={0}
        onDashboardToggle={() => {
          if (typeof window !== "undefined") window.location.href = "/?section=menu";
        }}
        activeDashboard={null}
        userCoins={userCoins}
        activeSection="why-us"
        setActiveSection={() => {}}
      />

      <main className="why-us-main">
        <section className="why-us-hero">
          <a href="/" className="why-us-back-link">
            <ArrowLeft size={16} /> Back to Menu
          </a>
          <h1 className="why-us-page-title">Why THE OH!?</h1>
        </section>

        <section className="why-us-section">
          <div className="why-us-section-header">
            <span className="why-us-eyebrow">Why Choose THE OH!</span>
            <h2 className="why-us-section-title">Pure Health, Premium Craftsmanship</h2>
            <div className="why-us-divider"></div>
          </div>

          <div className="why-us-content-grid">
            <div className="why-us-image-col">
              <div className="why-us-image-card">
                <img 
                  src="/why_us_premium_oats.png" 
                  alt="Premium Oats Ingredients" 
                  className="why-us-image"
                />
                <div className="why-us-image-caption">
                  <p className="why-us-caption-label">Chefs Selection</p>
                  <p className="why-us-caption-text">Air-freighted organic berries & hand-selected stone-ground oats.</p>
                </div>
              </div>
            </div>

            <div className="why-us-text-col">
              <p className="why-us-intro">
                At <strong>THE OH!</strong>, we hold an uncompromising standard for what enters your body. We believe true luxury is found in clean, premium-grade nutrition that fuels your vitality and promotes lasting wellness.
              </p>

              <div className="why-us-features">
                <div className="why-us-feature">
                  <div className="why-us-feature-icon">
                    <Leaf size={20} color="#2E7D32" />
                  </div>
                  <div className="why-us-feature-body">
                    <h4>100% Organic & Gluten-Free</h4>
                    <p>
                      Our products are constructed strictly from premium organic, gluten-free rolled oats and stone-milled grains. No cheap fillers, synthetic processing, or hidden sugars.
                    </p>
                  </div>
                </div>

                <div className="why-us-feature">
                  <div className="why-us-feature-icon">
                    <Award size={20} color="#2E7D32" />
                  </div>
                  <div className="why-us-feature-body">
                    <h4>Good Health & Natural Vitality</h4>
                    <p>
                      Every recipe is meticulously planned by dieticians and chefs to offer a balanced profile of slow-release carbohydrates, high dietary fiber, and pure proteins. Excellent for your heart, digestion, and muscles.
                    </p>
                  </div>
                </div>

                <div className="why-us-feature">
                  <div className="why-us-feature-icon">
                    <Sparkles size={20} color="#2E7D32" />
                  </div>
                  <div className="why-us-feature-body">
                    <h4>A Proud Culinary Legacy</h4>
                    <p>
                      We marry the refined simplicity of Tokyo's wellness philosophy with Starbucks Reserve gourmet coffee aesthetics. We take immense pride in crafting food that honors your body.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
