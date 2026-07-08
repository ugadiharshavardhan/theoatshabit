"use client";

import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import UserDashboard from "../components/UserDashboard";
import { getPhoneLast10, isValidPhone } from "../lib/phone";

export default function ProfilePage() {
  const [userCoins, setUserCoins] = useState(0);
  const [orderHistory, setOrderHistory] = useState([]);
  const [syncedPhone, setSyncedPhone] = useState("");
  const [favorites, setFavorites] = useState([1, 3]);
  const [cart, setCart] = useState([]);

  // Load state from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedCoins = localStorage.getItem("theoh_coins");
      const storedHistory = localStorage.getItem("theoh_history");
      const storedPhone = localStorage.getItem("theoh_phone");
      const storedFavorites = localStorage.getItem("theoh_favorites");
      const storedCart = localStorage.getItem("theoh_cart");

      if (storedCoins) setUserCoins(parseInt(storedCoins, 10));
      if (storedHistory) setOrderHistory(JSON.parse(storedHistory));
      if (storedPhone) setSyncedPhone(storedPhone);
      if (storedFavorites) setFavorites(JSON.parse(storedFavorites));
      if (storedCart) setCart(JSON.parse(storedCart));
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedPhone = localStorage.getItem("theoh_phone");
    if (!storedPhone || !isValidPhone(storedPhone)) return;

    const active = getPhoneLast10(storedPhone);
    fetch(`/api/user?phone=${encodeURIComponent(active)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) return;
        setUserCoins(data.wallet.balance);
        setOrderHistory(data.orders || []);
        localStorage.setItem("theoh_history", JSON.stringify(data.orders || []));
        localStorage.setItem("theoh_phone", active);
      })
      .catch((err) => console.error("Error refreshing order history:", err));
  }, []);

  // Save to localStorage when state changes
  useEffect(() => {
    localStorage.setItem("theoh_coins", userCoins.toString());
  }, [userCoins]);

  useEffect(() => {
    localStorage.setItem("theoh_history", JSON.stringify(orderHistory));
  }, [orderHistory]);

  useEffect(() => {
    localStorage.setItem("theoh_phone", syncedPhone);
  }, [syncedPhone]);

  useEffect(() => {
    const syncCartFromStorage = () => {
      if (typeof window === "undefined") return;
      try {
        const storedCart = localStorage.getItem("theoh_cart");
        const nextCart = storedCart ? JSON.parse(storedCart) : [];
        setCart((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextCart) ? prev : nextCart
        );
      } catch {
        setCart([]);
      }
    };
    window.addEventListener("theoh-cart-update", syncCartFromStorage);
    return () => window.removeEventListener("theoh-cart-update", syncCartFromStorage);
  }, []);

  const handleFetchProfile = (coins, history, phone, dbFavorites) => {
    setUserCoins(coins);
    setOrderHistory(history);
    setSyncedPhone(phone);
    if (dbFavorites) {
      setFavorites(dbFavorites);
      localStorage.setItem("theoh_favorites", JSON.stringify(dbFavorites));
    }
  };

  return (
    <div className="app-container">
      <Navbar 
        onCartToggle={() => {
          if (typeof window !== "undefined") {
            window.location.href = "/cart";
          }
        }} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onDashboardToggle={() => {}}
        activeDashboard="user"
        userCoins={userCoins}
        activeSection="profile"
        setActiveSection={() => {}}
      />
      <main className="profile-page-main">
        <UserDashboard 
          userCoins={userCoins} 
          orderHistory={orderHistory} 
          onFetchProfile={handleFetchProfile}
          activePhone={syncedPhone}
        />
      </main>
      <Footer onDashboardToggle={() => {}} setActiveSection={() => {}} />
    </div>
  );
}
