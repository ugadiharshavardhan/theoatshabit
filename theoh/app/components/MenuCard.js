"use client";

import { Star, Flame, Eye, Heart, Plus } from "lucide-react";

function isItemInStock(item) {
  return item.inStock !== false && item.in_stock !== false;
}

export default function MenuCard({
  item,
  onQuickView,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
  cartQuantity = 0,
  onIncrement,
  onDecrement
}) {
  const inStock = isItemInStock(item);
  const sizes = Array.isArray(item.sizes) && item.sizes.length > 0
    ? item.sizes
    : [{ label: "Regular", price: parseFloat(item.price) || 0 }];
  const hasMultipleSizes = sizes.length > 1;

  const handleAddSize = (sizeOption, e) => {
    e.stopPropagation();
    onAddToCart(item, {
      price: sizeOption.price,
      sizeLabel: sizeOption.label,
      selectedAddons: [],
      quantity: 1
    });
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
            {item.calories} kcal
          </span>
        </div>

        <h3 className="card-title" onClick={() => onQuickView(item)}>
          {item.name}
        </h3>

        <p className="card-description">{item.description}</p>

        {inStock && hasMultipleSizes ? (
          <div className="menu-size-options" onClick={(e) => e.stopPropagation()}>
            {sizes.map((sizeOption) => (
              <div key={sizeOption.label} className="menu-size-row">
                <div className="menu-size-info">
                  <span className="menu-size-label">{sizeOption.label}</span>
                  <span className="menu-size-price">₹{Number(sizeOption.price).toFixed(0)}</span>
                </div>
                <button
                  type="button"
                  className="menu-size-add-btn"
                  onClick={(e) => handleAddSize(sizeOption, e)}
                  title={`Add ${sizeOption.label}`}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="card-footer">
            <span className="card-price">₹{Number(sizes[0].price).toFixed(2)}</span>

            {cartQuantity > 0 && inStock ? (
              <div className="card-qty-selector" onClick={(e) => e.stopPropagation()}>
                <button
                  className="qty-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDecrement(item);
                  }}
                  title="Decrease quantity"
                >
                  -
                </button>
                <span className="qty-val">{cartQuantity}</span>
                <button
                  className="qty-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onIncrement(item);
                  }}
                  title="Increase quantity"
                >
                  +
                </button>
              </div>
            ) : inStock ? (
              <button
                className="card-add-btn"
                onClick={(e) => handleAddSize(sizes[0], e)}
                title="Add to Cart"
              >
                <Plus size={16} /> Add
              </button>
            ) : (
              <span className="card-sold-out-label">Sold Out</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
