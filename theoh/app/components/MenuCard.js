"use client";

import { DEFAULT_SIZE_LABEL } from "../lib/productSizes";
import { formatCaloriesRange, getCaloriesForSize } from "../lib/productCalories";
import CartLinePortionMeta from "./CartLinePortionMeta";
import { Star, Flame, Eye, Heart, Plus } from "lucide-react";
import SafeImage from "./SafeImage";

function isItemInStock(item) {
  const available = getAvailableQuantity(item);
  const hasQuantity = available == null || available > 0;
  return hasQuantity && item.inStock !== false && item.in_stock !== false;
}

function getAvailableQuantity(item) {
  const stock = item.stockQuantity ?? item.quantity;
  if (stock == null) return null;
  return Math.max(0, parseInt(stock, 10) || 0);
}

export default function MenuCard({
  item,
  onQuickView,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
  cartLines = [],
  onIncrement,
  onDecrement
}) {
  const inStock = isItemInStock(item);
  const availableQty = getAvailableQuantity(item);
  const sizes = Array.isArray(item.sizes) && item.sizes.length > 0
    ? item.sizes
    : [{ label: DEFAULT_SIZE_LABEL, price: parseFloat(item.price) || 0, grams: 200, calories: item.calories }];
  const hasMultipleSizes = sizes.length > 1;
  const minPrice = Math.min(...sizes.map((s) => Number(s.price) || 0));

  const totalCartQty = cartLines.reduce((sum, line) => sum + (line.quantity || 0), 0);

  const getQtyForSize = (label) =>
    cartLines
      .filter((line) => (line.sizeLabel || DEFAULT_SIZE_LABEL) === label)
      .reduce((sum, line) => sum + (line.quantity || 0), 0);

  const cartedSizeOptions = sizes.filter((sizeOption) => getQtyForSize(sizeOption.label) > 0);

  const handleOpenDetails = (e, sizeOption = null) => {
    e?.stopPropagation();
    onQuickView(item, sizeOption ? { sizeLabel: sizeOption.label } : {});
  };

  const handleIncrementSize = (sizeOption, e) => {
    e.stopPropagation();
    if (availableQty != null && totalCartQty >= availableQty) return;
    onIncrement(item, sizeOption.label, sizeOption.price);
  };

  const handleDecrementSize = (sizeOption, e) => {
    e.stopPropagation();
    onDecrement(item, sizeOption.label, sizeOption.price);
  };

  const singleSize = sizes[0];
  const caloriesLabel = formatCaloriesRange(item.calories, sizes);

  const renderCartedSizeRow = (sizeOption) => {
    const qty = getQtyForSize(sizeOption.label);
    const lineItem = {
      ...item,
      quantity: qty,
      sizeLabel: sizeOption.label,
      price: sizeOption.price,
      portionGrams: sizeOption.grams,
      calories: sizeOption.calories ?? getCaloriesForSize(item.calories, sizeOption.label)
    };

    return (
      <div key={sizeOption.label} className="menu-card-carted-size-row">
        <div className="menu-card-carted-size-info">
          <span className="menu-size-label">{sizeOption.label}</span>
          <span className="menu-size-price">₹{Number(sizeOption.price || 0).toFixed(0)}</span>
          <CartLinePortionMeta
            item={lineItem}
            variant="inline"
            includePrice={false}
            className="menu-card-portion-meta"
          />
        </div>
        <div className="card-qty-selector card-qty-selector-compact">
          <button
            type="button"
            className="qty-btn"
            onClick={(e) => handleDecrementSize(sizeOption, e)}
            aria-label={`Decrease ${sizeOption.label} quantity`}
          >
            -
          </button>
          <span className="qty-val">{qty}</span>
          <button
            type="button"
            className="qty-btn"
            onClick={(e) => handleIncrementSize(sizeOption, e)}
            disabled={availableQty != null && totalCartQty >= availableQty}
            aria-label={`Increase ${sizeOption.label} quantity`}
          >
            +
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={`menu-card-wrapper ${!inStock ? "menu-card-out-of-stock" : ""}`}>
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

      <div className="card-image-container" onClick={() => onQuickView(item)}>
        <SafeImage
          src={item.image}
          category={item.category}
          name={item.name}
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
            <button className="quick-view-action-btn">
              <Eye size={16} /> Quick View
            </button>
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
            {caloriesLabel || `${item.calories} kcal`}
          </span>
        </div>

        <h3 className="card-title" onClick={() => onQuickView(item)}>
          {item.name}
        </h3>

        <p className="card-description">{item.description}</p>

        {inStock && (
          <div className="card-footer card-footer-with-menu card-footer-stacked" onClick={(e) => e.stopPropagation()}>
            {totalCartQty > 0 && (
              <div className="menu-card-carted-sizes">
                {(hasMultipleSizes ? cartedSizeOptions : [singleSize]).map((sizeOption) =>
                  renderCartedSizeRow(sizeOption)
                )}
              </div>
            )}

            <div className="card-footer-actions">
              <div className="card-price-block">
                <span className="card-price">
                  {hasMultipleSizes ? `From ₹${minPrice.toFixed(0)}` : `₹${Number(singleSize.price).toFixed(2)}`}
                </span>
                {totalCartQty > 0 && (
                  <span className="card-cart-badge">{totalCartQty} in cart</span>
                )}
              </div>

              <button
                type="button"
                className="card-add-btn"
                onClick={handleOpenDetails}
                title="View item details"
              >
                <Plus size={16} /> Add
              </button>
            </div>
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
