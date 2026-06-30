"use client";

import { DEFAULT_SIZE_LABEL } from "../lib/productSizes";
import { Star, Flame, Eye, Heart, Plus } from "lucide-react";

function isItemInStock(item) {
  return item.inStock !== false && item.in_stock !== false;
}

function lineUnitPrice(line) {
  return Number(line.price || 0) + Number(line.addonsTotal || 0);
}

export default function MenuCard({
  item,
  onQuickView,
  isFavorite,
  onToggleFavorite,
  cartLines = [],
  onIncrement,
  onDecrement
}) {
  const inStock = isItemInStock(item);
  const sizes = Array.isArray(item.sizes) && item.sizes.length > 0
    ? item.sizes
    : [{ label: DEFAULT_SIZE_LABEL, price: parseFloat(item.price) || 0 }];
  const hasMultipleSizes = sizes.length > 1;
  const minPrice = Math.min(...sizes.map((s) => Number(s.price) || 0));

  const activeCartLines = cartLines.filter((line) => (line.quantity || 0) > 0);

  const getQtyForSize = (label) => {
    const line = cartLines.find((l) => (l.sizeLabel || DEFAULT_SIZE_LABEL) === label);
    return line?.quantity || 0;
  };

  const handleOpenDetails = () => {
    if (!inStock) return;
    onQuickView(item);
  };

  const handleIncrementLine = (cartLine, e) => {
    e.stopPropagation();
    onIncrement(
      item,
      cartLine.sizeLabel || DEFAULT_SIZE_LABEL,
      cartLine.price,
      cartLine.selectedAddons || []
    );
  };

  const handleDecrementLine = (cartLine, e) => {
    e.stopPropagation();
    onDecrement(
      item,
      cartLine.sizeLabel || DEFAULT_SIZE_LABEL,
      cartLine.price,
      cartLine.selectedAddons || []
    );
  };

  const singleSize = sizes[0];
  const singleQty = getQtyForSize(singleSize.label);
  const showSingleQtyControls = !hasMultipleSizes && singleQty > 0;

  return (
    <div
      className={`menu-card-wrapper ${!inStock ? "menu-card-out-of-stock" : "menu-card-clickable"}`}
      onClick={handleOpenDetails}
      role={inStock ? "button" : undefined}
      tabIndex={inStock ? 0 : undefined}
      onKeyDown={(e) => {
        if (inStock && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleOpenDetails();
        }
      }}
    >
      <button
        className={`favorite-btn ${isFavorite ? "active" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(item.id);
        }}
        aria-label="Add to Favorites"
      >
        <Heart size={16} fill={isFavorite ? "var(--accent-gold)" : "none"} />
      </button>

      <div className="card-image-container">
        <img
          src={item.image}
          alt={item.name}
          className={`card-image ${!inStock ? "card-image-dimmed" : ""}`}
          loading="lazy"
        />
        {!inStock && (
          <div className="out-of-stock-overlay">
            <span className="out-of-stock-badge">Out of Stock</span>
          </div>
        )}
        {inStock && (
          <div className="image-overlay-hover">
            <span className="quick-view-action-btn">
              <Eye size={16} /> View Details
            </span>
          </div>
        )}
      </div>

      <div className="card-content">
        <div className="card-meta">
          <span className="card-rating">
            <Star size={12} fill="var(--accent-gold)" color="var(--accent-gold)" />
            {item.rating}
          </span>
          <span className="card-calories">
            <Flame size={12} />
            {item.calories} kcal
          </span>
        </div>

        <h3 className="card-title">{item.name}</h3>

        <p className="card-description">{item.description}</p>

        {inStock && hasMultipleSizes && activeCartLines.length > 0 && (
          <div className="menu-card-cart-sizes" onClick={(e) => e.stopPropagation()}>
            {activeCartLines.map((line, idx) => (
              <div
                key={`${line.sizeLabel || DEFAULT_SIZE_LABEL}-${idx}-${lineUnitPrice(line)}`}
                className="menu-card-cart-size-row"
              >
                <div className="menu-card-cart-size-info">
                  <span className="menu-card-cart-size-label">{line.sizeLabel || DEFAULT_SIZE_LABEL}</span>
                  <span className="menu-card-cart-size-price">₹{lineUnitPrice(line).toFixed(0)}</span>
                </div>
                <div className="card-qty-selector card-qty-selector-compact">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={(e) => handleDecrementLine(line, e)}
                    title="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="qty-val">{line.quantity}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={(e) => handleIncrementLine(line, e)}
                    title="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {inStock && (
          <div className="card-footer card-footer-with-menu">
            <div className="card-price-block">
              <span className="card-price">
                {hasMultipleSizes ? `From ₹${minPrice.toFixed(0)}` : `₹${Number(singleSize.price).toFixed(2)}`}
              </span>
            </div>

            {showSingleQtyControls ? (
              <div className="card-qty-selector" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="qty-btn"
                  onClick={(e) => handleDecrementLine(activeCartLines[0] || { sizeLabel: singleSize.label, price: singleSize.price, selectedAddons: [] }, e)}
                  title="Decrease quantity"
                >
                  -
                </button>
                <span className="qty-val">{singleQty}</span>
                <button
                  type="button"
                  className="qty-btn"
                  onClick={(e) => handleIncrementLine(activeCartLines[0] || { sizeLabel: singleSize.label, price: singleSize.price, selectedAddons: [] }, e)}
                  title="Increase quantity"
                >
                  +
                </button>
              </div>
            ) : (
              <button type="button" className="card-add-btn" title="View item details">
                <Plus size={16} /> Add
              </button>
            )}
          </div>
        )}

        {!inStock && (
          <div className="card-footer">
            <span className="card-sold-out-label">Sold Out</span>
          </div>
        )}
      </div>
    </div>
  );
}
