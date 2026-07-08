"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag, ChevronRight } from "lucide-react";

function readCartFromStorage() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("theoh_cart");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function notifyCartUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("theoh-cart-update"));
  }
}

export default function CartFloatingBar() {
  const pathname = usePathname();
  const [cart, setCart] = useState([]);

  useEffect(() => {
    const syncCart = () => {
      const nextCart = readCartFromStorage();
      setCart((prev) =>
        JSON.stringify(prev) === JSON.stringify(nextCart) ? prev : nextCart
      );
    };
    syncCart();
    window.addEventListener("theoh-cart-update", syncCart);
    window.addEventListener("storage", syncCart);
    return () => {
      window.removeEventListener("theoh-cart-update", syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, []);

  const itemCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + ((item.price || 0) + (item.addonsTotal || 0)) * (item.quantity || 1),
    0
  );

  const hiddenPaths = ["/cart", "/admin"];
  const isHidden = hiddenPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (isHidden || itemCount === 0) return null;

  return (
    <button
      type="button"
      className="cart-floating-bar"
      onClick={() => {
        window.location.href = "/cart";
      }}
      aria-label={`View cart with ${itemCount} items`}
    >
      <span className="cart-floating-bar-icon">
        <ShoppingBag size={18} />
        <span className="cart-floating-bar-badge">{itemCount}</span>
      </span>
      <span className="cart-floating-bar-copy">
        <strong>{itemCount} {itemCount === 1 ? "item" : "items"}</strong>
        <span>₹{subtotal.toFixed(0)} · View cart</span>
      </span>
      <ChevronRight size={18} className="cart-floating-bar-arrow" aria-hidden />
    </button>
  );
}
