"use client";

import { useState, useEffect } from "react";
import { X, Star, Flame, Check, Plus, Minus } from "lucide-react";

export default function ProductDetailsModal({ item, onClose, onAddToCart }) {
  const [activeTab, setActiveTab] = useState("ingredients");
  const [quantity, setQuantity] = useState(1);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [mainImage, setMainImage] = useState(item.image);

  // Available premium add-ons based on category or standard premium options
  const addonsList = item.addons && item.addons.length > 0 ? item.addons : [
    { id: "gold_flakes", name: "24K Edible Gold Leaves", price: 5.00 },
    { id: "black_truffle", name: "Shaved Black Truffle", price: 8.00 },
    { id: "uni_cream", name: "Premium Hokkaido Uni", price: 12.00 },
    { id: "fresh_wasabi", name: "Freshly Grated Wasabi Root", price: 3.00 }
  ];

  // Reset states when item changes
  useEffect(() => {
    setQuantity(1);
    setSelectedAddons([]);
    setMainImage(item.image);
    setActiveTab("ingredients");
  }, [item]);

  const handleToggleAddon = (addon) => {
    if (selectedAddons.find(a => a.name === addon.name)) {
      setSelectedAddons(selectedAddons.filter(a => a.name !== addon.name));
    } else {
      setSelectedAddons([...selectedAddons, addon]);
    }
  };

  const calculateAddonsTotal = () => {
    return selectedAddons.reduce((sum, current) => sum + current.price, 0);
  };

  const finalPrice = (item.price + calculateAddonsTotal()) * quantity;

  const handleAddToCartClick = () => {
    onAddToCart({
      ...item,
      selectedAddons,
      addonsTotal: calculateAddonsTotal(),
      quantity
    });
    onClose();
  };

  // Mock secondary gallery images
  const galleryImages = [
    item.image,
    "/hero_sushi_bowl.png",
    "/wagyu_beef.png",
    "/matcha_lava.png"
  ].filter(Boolean);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container glass-effect" onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button */}
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="modal-grid">
          {/* Gallery Section */}
          <div className="modal-gallery">
            <div className="main-image-wrapper">
              <img src={mainImage} alt={item.name} className="modal-main-image" />
            </div>
            <div className="gallery-thumbnails">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  className={`thumbnail-btn ${mainImage === img ? "active" : ""}`}
                  onClick={() => setMainImage(img)}
                >
                  <img src={img} alt="thumbnail" className="thumbnail-img" />
                </button>
              ))}
            </div>
          </div>

          {/* Details & Actions Section */}
          <div className="modal-details">
            <div className="details-header">
              <span className="details-tag">Seasonal Reserve</span>
              <h2 className="details-title">{item.name}</h2>
              
              <div className="details-meta">
                <div className="meta-item">
                  <Star size={14} fill="var(--accent-gold)" color="var(--accent-gold)" />
                  <span className="rating-bold">{item.rating}</span>
                  <span className="text-muted">(48 reviews)</span>
                </div>
                <div className="meta-item">
                  <Flame size={14} className="icon-burn" />
                  <span>{item.calories} Calories</span>
                </div>
              </div>

              <p className="details-intro-desc">{item.description}</p>
              <div className="details-price-row">
                <span className="details-base-price">₹{item.price.toFixed(2)}</span>
                <span className="details-label">Base Price</span>
              </div>
            </div>

            {/* Customization Addons */}
            {item.category !== "Butter" && addonsList.length > 0 && (
              <div className="details-section customization-section">
                <h4 className="section-title">Elevate Your Dish</h4>
                <div className="addons-grid">
                  {addonsList.map((addon) => {
                    const isChecked = selectedAddons.some(a => a.name === addon.name);
                    return (
                      <div 
                        key={addon.id || addon.name} 
                        className={`addon-card ${isChecked ? "selected" : ""}`}
                        onClick={() => handleToggleAddon(addon)}
                      >
                        <div className="addon-checkbox">
                          {isChecked && <Check size={12} color="white" />}
                        </div>
                        <div className="addon-info">
                          <span className="addon-name">{addon.name}</span>
                          <span className="addon-price">+₹{addon.price.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Interactive Tabs */}
            <div className="details-section tabs-section">
              <div className="tabs-header">
                {["ingredients", "nutrition", "reviews"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`tab-toggle-btn ${activeTab === tab ? "active" : ""}`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>

              <div className="tab-content">
                {activeTab === "ingredients" && (
                  <ul className="ingredients-list">
                    <li>Organic Japanese sourcing credentials</li>
                    <li>Sustainably farmed, line-caught fish and Wagyu selections</li>
                    <li>Infused organic herbs, traditional dashi reduction, premium sesame oil</li>
                    <li>Prepared by master chefs under sterile negative-pressure modern kitchen settings</li>
                  </ul>
                )}

                {activeTab === "nutrition" && (
                  <table className="nutrition-table">
                    <tbody>
                      <tr>
                        <td>Protein</td>
                        <td>{Math.round(item.price * 1.5)}g</td>
                      </tr>
                      <tr>
                        <td>Carbohydrates</td>
                        <td>{Math.round(item.price * 2.2)}g</td>
                      </tr>
                      <tr>
                        <td>Healthy Fats</td>
                        <td>{Math.round(item.price * 0.8)}g</td>
                      </tr>
                      <tr>
                        <td>Dietary Fiber</td>
                        <td>4.5g</td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {activeTab === "reviews" && (
                  <div className="reviews-carousel">
                    <div className="review-item">
                      <div className="review-stars">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={12} fill="var(--accent-gold)" color="var(--accent-gold)" />
                        ))}
                      </div>
                      <p className="review-text">
                        "The plating and presentation was absolute perfection. The combination of textures is otherworldly."
                      </p>
                      <span className="review-author">— Chef Kenji A., Culinary Critic</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stepper Quantity & Add to Cart Footer */}
            <div className="modal-actions-footer">
              <div className="quantity-selector">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="qty-btn"
                  disabled={quantity <= 1}
                >
                  <Minus size={14} />
                </button>
                <span className="qty-value">{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="qty-btn"
                >
                  <Plus size={14} />
                </button>
              </div>

              <button className="modal-add-to-cart-btn btn-primary" onClick={handleAddToCartClick}>
                Add to Order • ₹{finalPrice.toFixed(2)}
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
