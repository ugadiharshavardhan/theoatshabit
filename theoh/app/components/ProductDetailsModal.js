"use client";

import { useState, useEffect } from "react";
import { DEFAULT_SIZE_LABEL } from "../lib/productSizes";
import { getCaloriesForSize, getAddonServingCalories, ADDON_PORTION_GRAMS } from "../lib/productCalories";
import { resolveProductImage } from "../lib/productImages";
import SafeImage from "./SafeImage";
import { lookupAddonCalories } from "../lib/addonCalories";
import { X, Check, Plus, Minus } from "lucide-react";
import { useOverlayBack, dismissOverlayHistory } from "../lib/overlayHistory";

function formatSizeCustomerGets(sizeOption, baseCalories) {
  const calories =
    sizeOption.calories ?? getCaloriesForSize(baseCalories, sizeOption.label);
  const parts = [];
  if (calories != null) parts.push(`${calories} kcal`);
  if (sizeOption.grams != null) parts.push(`${sizeOption.grams}g`);
  return parts.length ? parts.join(" · ") : null;
}

export default function ProductDetailsModal({
  item,
  onClose,
  onAddToCart,
  cartLine = null,
  onUpdateCartLine = null,
  initialSizeLabel = null,
  manageHistory = true,
}) {
  const [activeTab, setActiveTab] = useState("nutrition");
  const [quantity, setQuantity] = useState(1);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [mainImage, setMainImage] = useState(
    resolveProductImage(item.image, item.category, item.name)
  );
  const sizes = Array.isArray(item.sizes) && item.sizes.length > 0
    ? item.sizes
    : [{ label: DEFAULT_SIZE_LABEL, price: parseFloat(item.price) || 0 }];
  const [selectedSize, setSelectedSize] = useState(sizes[0]);

  const isEditing = cartLine != null && typeof onUpdateCartLine === "function";

  const addonsList = item.addons || [];

  useEffect(() => {
    setQuantity(cartLine?.quantity ?? 1);
    setSelectedAddons(cartLine?.selectedAddons ? [...cartLine.selectedAddons] : []);
    setMainImage(resolveProductImage(item.image, item.category, item.name));
    setActiveTab("ingredients");
    const sizeOptions = Array.isArray(item.sizes) && item.sizes.length > 0
      ? item.sizes
      : [{ label: DEFAULT_SIZE_LABEL, price: parseFloat(item.price) || 0 }];
    const preferredLabel = cartLine?.sizeLabel || initialSizeLabel;
    const matchedSize = preferredLabel
      ? sizeOptions.find((s) => s.label === preferredLabel) || sizeOptions[0]
      : sizeOptions[0];
    setSelectedSize(matchedSize);
  }, [item, cartLine, initialSizeLabel]);

  const handleToggleAddon = (addon) => {
    if (selectedAddons.find(a => a.name === addon.name)) {
      setSelectedAddons(selectedAddons.filter(a => a.name !== addon.name));
    } else {
      setSelectedAddons([...selectedAddons, addon]);
    }
  };

  const calculateAddonsTotal = () => {
    return selectedAddons.reduce((sum, current) => sum + parseFloat(current.price || 0), 0);
  };

  const finalPrice = (selectedSize.price + calculateAddonsTotal()) * quantity;
  const availableQty = item.stockQuantity != null
    ? parseInt(item.stockQuantity, 10)
    : item.quantity != null
    ? parseInt(item.quantity, 10)
    : null;
  const inStock =
    (availableQty == null || availableQty > 0) &&
    item.inStock !== false &&
    item.in_stock !== false;
  const maxSelectableQty = availableQty ?? 99;
  const selectedCalories =
    selectedSize.calories ?? getCaloriesForSize(item.calories, selectedSize.label);

  const handleClose = () => {
    onClose();
    if (manageHistory) {
      dismissOverlayHistory();
    }
  };

  const handleAddToCartClick = () => {
    if (!inStock) return;
    const payload = {
      ...item,
      price: selectedSize.price,
      sizeLabel: selectedSize.label,
      portionGrams: selectedSize.grams,
      calories: selectedCalories,
      selectedAddons,
      addonsTotal: calculateAddonsTotal(),
      quantity
    };
    if (isEditing) {
      onUpdateCartLine(payload);
    } else {
      onAddToCart(item, payload);
    }
    handleClose();
  };

  const galleryImages = [
    resolveProductImage(item.image, item.category, item.name)
  ];

  useOverlayBack(manageHistory, "product-details", onClose);

  return (
    <div className="modal-overlay product-details-overlay" onClick={handleClose}>
      <button
        className="modal-close-btn product-details-close"
        onClick={(e) => { e.stopPropagation(); handleClose(); }}
        type="button"
        aria-label="Close"
      >
        <X size={20} strokeWidth={2.5} />
      </button>

      <div className="modal-container glass-effect" onClick={(e) => e.stopPropagation()}>
        <div className="modal-grid">
          {/* Gallery Section */}
          <div className="modal-gallery">
            <div className="main-image-wrapper">
              <SafeImage
                src={mainImage}
                category={item.category}
                name={item.name}
                alt={item.name}
                className={`modal-main-image ${!inStock ? "card-image-dimmed" : ""}`}
              />
              {!inStock && (
                <div className="out-of-stock-overlay modal-out-of-stock">
                  <span className="out-of-stock-badge">Out of Stock</span>
                </div>
              )}
            </div>
            <div className="gallery-thumbnails">
              {galleryImages.length > 1 &&
                galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    className={`thumbnail-btn ${mainImage === img ? "active" : ""}`}
                    onClick={() => setMainImage(img)}
                  >
                    <SafeImage
                      src={img}
                      category={item.category}
                      name={item.name}
                      alt="thumbnail"
                      className="thumbnail-img"
                    />
                  </button>
                ))}
            </div>
          </div>

          {/* Details & Actions Section */}
          <div className="modal-details">
            <div className="details-header">
              <span className="details-tag">Signature Selection</span>
              <h2 className="details-title">{item.name}</h2>

              <p className="details-intro-desc">{item.description}</p>

              <div className="details-size-section">
                <h4 className="details-size-heading">Choose Size</h4>
                <div className="details-size-options">
                  {sizes.map((sizeOption) => {
                    const customerGets = formatSizeCustomerGets(sizeOption, item.calories);
                    return (
                      <button
                        key={sizeOption.label}
                        type="button"
                        className={`details-size-btn ${selectedSize.label === sizeOption.label ? "active" : ""}`}
                        onClick={() => setSelectedSize(sizeOption)}
                      >
                        <span>{sizeOption.label}</span>
                        <strong>₹{Number(sizeOption.price).toFixed(0)}</strong>
                        {customerGets && (
                          <span className="details-size-calories">{customerGets}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Customization Addons */}
            {item.category !== "Butter" && addonsList.length > 0 && (
              <div className="details-section customization-section">
                <h4 className="section-title">Craft Your Bowl</h4>
                <div className="addons-grid">
                  {addonsList.map((addon) => {
                    const isChecked = selectedAddons.some(a => a.name === addon.name);
                    const caloriesPer100g = addon.calories ?? lookupAddonCalories(addon.name);
                    const portionGrams = addon.grams != null ? parseInt(addon.grams, 10) : ADDON_PORTION_GRAMS;
                    const resolvedAddon = {
                      ...addon,
                      grams: Number.isFinite(portionGrams) && portionGrams > 0 ? portionGrams : ADDON_PORTION_GRAMS,
                      calories: caloriesPer100g ?? addon.calories ?? null
                    };
                    const servingKcal = getAddonServingCalories(resolvedAddon);
                    return (
                      <div 
                        key={addon.id || addon.name} 
                        className={`addon-card ${isChecked ? "selected" : ""}`}
                        onClick={() => handleToggleAddon(resolvedAddon)}
                      >
                        <div className="addon-checkbox">
                          {isChecked && <Check size={12} color="white" />}
                        </div>
                        <div className="addon-info">
                          <span className="addon-name">{addon.name}</span>
                          <span className="addon-price">+₹{addon.price.toFixed(2)}</span>
                          <span className="addon-calories">
                            {resolvedAddon.grams}g
                            {caloriesPer100g != null ? ` · ${servingKcal} kcal` : ""}
                          </span>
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
                {["nutrition", "ingredients"].map((tab) => (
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
                {activeTab === "nutrition" && (
                  <table className="nutrition-table">
                    <tbody>
                      <tr>
                        <td>Protein</td>
                        <td>{item.protein ?? Math.round(item.price * 1.5)}g</td>
                      </tr>
                      <tr>
                        <td>Carbohydrates</td>
                        <td>{item.carbohydrates ?? Math.round(item.price * 2.2)}g</td>
                      </tr>
                      <tr>
                        <td>Healthy Fats</td>
                        <td>{item.fats ?? Math.round(item.price * 0.8)}g</td>
                      </tr>
                      <tr>
                        <td>Dietary Fiber</td>
                        <td>4.5g</td>
                      </tr>
                    </tbody>
                  </table>
                )}
                {activeTab === "ingredients" && (
                  <ul className="ingredients-list">
                    {(item.ingredients || "")
                      .split(/[,;\n]+/)
                      .map((ing) => ing.trim())
                      .filter(Boolean)
                      .map((ing, idx) => (
                          <li key={idx}>{ing}</li>
                        ))}
                    {!item.ingredients?.trim() && <li>No ingredients specified.</li>}
                  </ul>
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
                  onClick={() => setQuantity(Math.min(maxSelectableQty, quantity + 1))}
                  className="qty-btn"
                  disabled={quantity >= maxSelectableQty}
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                className="modal-add-to-cart-btn btn-primary"
                onClick={handleAddToCartClick}
                disabled={!inStock}
                style={!inStock ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
              >
                {!inStock ? "Currently Unavailable" : isEditing ? "Update My Bowl" : "Add to Cart"} • ₹{finalPrice.toFixed(2)}
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
