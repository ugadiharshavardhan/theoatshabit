"use client";

import { useState, useRef, useEffect } from "react";
import { DEFAULT_SIZE_LABEL } from "../lib/productSizes";
import { Star, Flame, Eye, Heart, Plus, ChevronDown } from "lucide-react";
import SafeImage from "./SafeImage";

function isItemInStock(item) {
  return item.inStock !== false && item.in_stock !== false;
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
  const sizes = Array.isArray(item.sizes) && item.sizes.length > 0
    ? item.sizes
    : [{ label: DEFAULT_SIZE_LABEL, price: parseFloat(item.price) || 0 }];
  const hasMultipleSizes = sizes.length > 1;
  const minPrice = Math.min(...sizes.map((s) => Number(s.price) || 0));

  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const totalCartQty = cartLines.reduce((sum, line) => sum + (line.quantity || 0), 0);

  const getQtyForSize = (label) => {
    const line = cartLines.find((l) => (l.sizeLabel || DEFAULT_SIZE_LABEL) === label);
    return line?.quantity || 0;
  };

  useEffect(() => {
    if (!sizeMenuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setSizeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sizeMenuOpen]);

  const handleOpenDetails = (e, sizeOption = null) => {
    e?.stopPropagation();
    setSizeMenuOpen(false);
    onQuickView(item, sizeOption ? { sizeLabel: sizeOption.label } : {});
  };

  const handleIncrementSize = (sizeOption, e) => {
    e.stopPropagation();
    onIncrement(item, sizeOption.label, sizeOption.price);
  };

  const handleDecrementSize = (sizeOption, e) => {
    e.stopPropagation();
    onDecrement(item, sizeOption.label, sizeOption.price);
  };

  const singleSize = sizes[0];
  const singleQty = getQtyForSize(singleSize.label);

  return (
    <div className={`menu-card-wrapper ${sizeMenuOpen ? "menu-card-size-open" : ""} ${!inStock ? "menu-card-out-of-stock" : ""}`}>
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
            {item.calories} kcal
          </span>
        </div>

        <h3 className="card-title" onClick={() => onQuickView(item)}>
          {item.name}
        </h3>

        <p className="card-description">{item.description}</p>

        {inStock && (
          <div className="card-footer card-footer-with-menu" ref={menuRef} onClick={(e) => e.stopPropagation()}>
            <div className="card-price-block">
              <span className="card-price">
                {hasMultipleSizes ? `From ₹${minPrice.toFixed(0)}` : `₹${Number(singleSize.price).toFixed(2)}`}
              </span>
              {totalCartQty > 0 && (
                <span className="card-cart-badge">{totalCartQty} in cart</span>
              )}
            </div>

            {!hasMultipleSizes ? (
              singleQty > 0 ? (
                <div className="card-qty-selector">
                  <button
                    className="qty-btn"
                    onClick={(e) => handleDecrementSize(singleSize, e)}
                    title="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="qty-val">{singleQty}</span>
                  <button
                    className="qty-btn"
                    onClick={(e) => handleIncrementSize(singleSize, e)}
                    title="Increase quantity"
                  >
                    +
                  </button>
                </div>
              ) : (
                <button
                  className="card-add-btn"
                  onClick={handleOpenDetails}
                  title="View item details"
                >
                  <Plus size={16} /> Add
                </button>
              )
            ) : totalCartQty > 0 ? (
              <>
                <div className="menu-card-add-wrap">
                  <button
                    type="button"
                    className={`card-add-btn card-add-btn-dropdown ${sizeMenuOpen ? "open" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSizeMenuOpen((open) => !open);
                    }}
                    title="Manage sizes in cart"
                  >
                    <Plus size={16} /> In Cart <ChevronDown size={14} />
                  </button>
                </div>

                {sizeMenuOpen && (
                  <div className="menu-card-size-dropdown">
                    {sizes.map((sizeOption) => {
                      const qty = getQtyForSize(sizeOption.label);
                      return (
                        <div key={sizeOption.label} className="menu-card-size-dropdown-row">
                          <div className="menu-card-size-dropdown-info">
                            <span className="menu-size-label">{sizeOption.label}</span>
                            <span className="menu-size-price">₹{Number(sizeOption.price).toFixed(0)}</span>
                          </div>
                          {qty > 0 ? (
                            <div className="card-qty-selector card-qty-selector-compact">
                              <button
                                type="button"
                                className="qty-btn"
                                onClick={(e) => handleDecrementSize(sizeOption, e)}
                              >
                                -
                              </button>
                              <span className="qty-val">{qty}</span>
                              <button
                                type="button"
                                className="qty-btn"
                                onClick={(e) => handleIncrementSize(sizeOption, e)}
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="menu-size-add-btn menu-size-add-btn-compact"
                              onClick={(e) => handleOpenDetails(e, sizeOption)}
                            >
                              <Plus size={10} /> Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <button
                className="card-add-btn"
                onClick={handleOpenDetails}
                title="View item details"
              >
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
