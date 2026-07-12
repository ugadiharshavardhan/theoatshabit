"use client";

import { useState, useEffect } from "react";
import { DEFAULT_SIZE_LABEL, shouldHideSizeQuantityLabel, isCookiesCategory } from "../lib/productSizes";
import { getCaloriesForSize, getAddonServingCalories, ADDON_PORTION_GRAMS } from "../lib/productCalories";
import { resolveProductImage } from "../lib/productImages";
import SafeImage from "./SafeImage";
import { lookupAddonCalories } from "../lib/addonCalories";
import {
  computeAddonsTotal,
  getAddonQuantity,
  groupAddonsByCategory
} from "../lib/addonHelpers";
import { X, Plus, Minus } from "lucide-react";
import { useOverlayBack, dismissOverlayHistory } from "../lib/overlayHistory";

function formatSizeCustomerGets(sizeOption, baseCalories, { showCalories = true, showGrams = true } = {}) {
  const calories =
    sizeOption.calories ?? getCaloriesForSize(baseCalories, sizeOption.label);
  const parts = [];
  if (showCalories && calories != null) parts.push(`${calories} kcal`);
  if (showGrams && sizeOption.grams != null) parts.push(`${sizeOption.grams}g`);
  return parts.length ? parts.join(" · ") : null;
}

function resolveAddon(addon) {
  const caloriesPer100g = addon.calories ?? lookupAddonCalories(addon.name);
  const portionGrams = addon.grams != null ? parseInt(addon.grams, 10) : ADDON_PORTION_GRAMS;
  return {
    ...addon,
    grams: Number.isFinite(portionGrams) && portionGrams > 0 ? portionGrams : ADDON_PORTION_GRAMS,
    calories: caloriesPer100g ?? addon.calories ?? null
  };
}

export default function ProductDetailsModal({
  item,
  onClose,
  onAddToCart,
  cartLine = null,
  onUpdateCartLine = null,
  initialSizeLabel = null,
  manageHistory = true,
  showCalories = true,
  showGrams = true,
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
  const addonGroups = groupAddonsByCategory(addonsList);

  useEffect(() => {
    setQuantity(cartLine?.quantity ?? 1);
    setSelectedAddons(
      (cartLine?.selectedAddons || []).map((addon) => ({
        ...resolveAddon(addon),
        quantity: Math.max(1, getAddonQuantity(addon) || 1)
      }))
    );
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

  const getSelectedQty = (addonName) => {
    const match = selectedAddons.find((entry) => entry.name === addonName);
    return getAddonQuantity(match);
  };

  const setAddonQuantity = (addon, nextQty) => {
    const resolved = resolveAddon(addon);
    const qty = Math.max(0, Math.min(99, parseInt(nextQty, 10) || 0));
    setSelectedAddons((prev) => {
      const without = prev.filter((entry) => entry.name !== resolved.name);
      if (qty <= 0) return without;
      return [...without, { ...resolved, quantity: qty }];
    });
  };

  const addonsTotal = computeAddonsTotal(selectedAddons);
  const finalPrice = (selectedSize.price + addonsTotal) * quantity;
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
      addonsTotal,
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

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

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

      <div className="modal-container product-details-panel" onClick={(e) => e.stopPropagation()}>
        <div className="product-details-scroll">
          <div className="modal-grid">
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

            <div className="modal-details">
              <div className="details-header">
                <span className="details-tag">Signature Selection</span>
                <h2 className="details-title">{item.name}</h2>

                <p className="details-intro-desc">{item.description}</p>

                <div className="details-size-section">
                  <h4 className="details-size-heading">
                    {shouldHideSizeQuantityLabel(item) ? "Price" : "Choose Size"}
                  </h4>
                  <div
                    className={`details-size-options${
                      shouldHideSizeQuantityLabel(item) ? " details-size-options-price-only" : ""
                    }`}
                  >
                    {sizes.map((sizeOption) => {
                      const customerGets = shouldHideSizeQuantityLabel(item)
                        ? null
                        : formatSizeCustomerGets(sizeOption, item.calories, {
                            showCalories,
                            showGrams
                          });
                      const hideLabel = shouldHideSizeQuantityLabel(item);
                      return (
                        <button
                          key={sizeOption.label}
                          type="button"
                          className={`details-size-btn ${selectedSize.label === sizeOption.label ? "active" : ""}${
                            hideLabel ? " details-size-btn-price-only" : ""
                          }`}
                          onClick={() => setSelectedSize(sizeOption)}
                        >
                          {!hideLabel && <span>{sizeOption.label}</span>}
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

              {item.category !== "Butter" && addonsList.length > 0 && (
                <div className="details-section customization-section">
                  <h4 className="section-title">
                    {String(item.category).toLowerCase() === "breads" ||
                    String(item.categoryRaw || "").toLowerCase() === "bread & butter"
                      ? "Extra Butter Addon"
                      : String(item.category).toLowerCase().includes("customize") ||
                          String(item.categoryRaw || "").toLowerCase().includes("customize") ||
                          String(item.name || "").toLowerCase().includes("customize your bowl")
                        ? "Craft Your Bowl"
                        : "Add-ons"}
                  </h4>
                  {addonGroups.map((group) => (
                    <div key={group.category} className="addon-group-block">
                      <h5 className="addon-group-title">{group.category}</h5>
                      <div className="addons-grid">
                        {group.addons.map((addon) => {
                          const resolved = resolveAddon(addon);
                          const selectedQty = getSelectedQty(addon.name);
                          const isSelected = selectedQty > 0;
                          const servingKcal = getAddonServingCalories({
                            ...resolved,
                            quantity: 1
                          });
                          return (
                            <div
                              key={addon.id || addon.name}
                              className={`addon-card ${isSelected ? "selected" : ""}`}
                            >
                              <div className="addon-info">
                                <span className="addon-name">{addon.name}</span>
                                <span className="addon-price">+₹{Number(addon.price).toFixed(0)}</span>
                                {(showGrams || (showCalories && resolved.calories != null)) && (
                                  <span className="addon-calories">
                                    {[
                                      showGrams ? `${resolved.grams}g` : null,
                                      showCalories && resolved.calories != null ? `${servingKcal} kcal` : null
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </span>
                                )}
                              </div>
                              <div className="addon-qty-selector" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  className="addon-qty-btn"
                                  aria-label={`Decrease ${addon.name}`}
                                  disabled={selectedQty <= 0}
                                  onClick={() => setAddonQuantity(resolved, selectedQty - 1)}
                                >
                                  <Minus size={12} />
                                </button>
                                <span className="addon-qty-value">{selectedQty}</span>
                                <button
                                  type="button"
                                  className="addon-qty-btn"
                                  aria-label={`Increase ${addon.name}`}
                                  disabled={selectedQty >= 99}
                                  onClick={() => setAddonQuantity(resolved, selectedQty + 1)}
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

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
                        {isCookiesCategory(item) ? (
                          <>
                            <tr>
                              <td>Serving Size</td>
                              <td>
                                {item.serving_size != null ? Number(item.serving_size) : "—"}
                                {item.serving_weight_g != null
                                  ? ` (${Number(item.serving_weight_g)} g)`
                                  : ""}
                              </td>
                            </tr>
                            <tr>
                              <td>Total Fat</td>
                              <td>{item.fats != null ? `${Number(item.fats)}g` : "—"}</td>
                            </tr>
                            <tr>
                              <td>Saturated Fat</td>
                              <td>
                                {item.saturated_fat != null
                                  ? `${Number(item.saturated_fat)}g`
                                  : "—"}
                              </td>
                            </tr>
                            <tr>
                              <td>Protein</td>
                              <td>{item.protein != null ? `${Number(item.protein)}g` : "—"}</td>
                            </tr>
                            <tr>
                              <td>Carbohydrate</td>
                              <td>
                                {item.carbohydrates != null
                                  ? `${Number(item.carbohydrates)}g`
                                  : "—"}
                              </td>
                            </tr>
                            <tr>
                              <td>Sugar</td>
                              <td>{item.sugar != null ? `${Number(item.sugar)}g` : "—"}</td>
                            </tr>
                            <tr>
                              <td>Dietary Fibre</td>
                              <td>
                                {item.dietary_fibre != null
                                  ? `${Number(item.dietary_fibre)}g`
                                  : "—"}
                              </td>
                            </tr>
                            <tr>
                              <td>Sodium</td>
                              <td>
                                {item.sodium_mg != null
                                  ? `${Number(item.sodium_mg)}mg`
                                  : "—"}
                              </td>
                            </tr>
                          </>
                        ) : (
                          <>
                            <tr>
                              <td>Protein</td>
                              <td>{item.protein ?? Math.round(item.price * 1.5)}g/100g</td>
                            </tr>
                            <tr>
                              <td>Carbohydrates</td>
                              <td>{item.carbohydrates ?? Math.round(item.price * 2.2)}g/100g</td>
                            </tr>
                            <tr>
                              <td>Healthy Fats</td>
                              <td>{item.fats ?? Math.round(item.price * 0.8)}g/100g</td>
                            </tr>
                            <tr>
                              <td>Dietary Fiber</td>
                              <td>4.5g/100g</td>
                            </tr>
                          </>
                        )}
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
            </div>
          </div>
        </div>

        <div className="modal-actions-footer product-details-footer">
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
  );
}
