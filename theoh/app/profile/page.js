"use client";

import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import UserDashboard from "../components/UserDashboard";
import { useAuth } from "../hooks/useAuth";
import { readUserCart } from "../lib/userSessionStorage";
import { parseJsonResponse } from "../lib/fetchJson";

export default function ProfilePage() {
  const { user, isProfileComplete, loading: authLoading } = useAuth();
  const [userCoins, setUserCoins] = useState(0);
  const [orderHistory, setOrderHistory] = useState([]);
  const [syncedPhone, setSyncedPhone] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [cart, setCart] = useState([]);

  useEffect(() => {
    if (authLoading) return;

    if (!isProfileComplete || !user?.id) {
      setUserCoins(0);
      setOrderHistory([]);
      setSyncedPhone("");
      setCart([]);
      return;
    }

    setCart(readUserCart(user.id));

    fetch("/api/user", { cache: "no-store" })
      .then((res) => parseJsonResponse(res))
      .then((data) => {
        if (!data.success) return;
        setUserCoins(data.wallet.balance);
        setOrderHistory(data.orders || []);
        setSyncedPhone(data.wallet.phone || "");
        if (Array.isArray(data.wallet.favorites)) {
          setFavorites(data.wallet.favorites);
        }
      })
      .catch((err) => console.error("Error refreshing profile:", err));
  }, [authLoading, isProfileComplete, user?.id]);

  useEffect(() => {
    const syncCartFromStorage = () => {
      if (!isProfileComplete || !user?.id) {
        setCart([]);
        return;
      }
      setCart(readUserCart(user.id));
    };
    window.addEventListener("theoh-cart-update", syncCartFromStorage);
    window.addEventListener("theoh-session-cleared", syncCartFromStorage);
    return () => {
      window.removeEventListener("theoh-cart-update", syncCartFromStorage);
      window.removeEventListener("theoh-session-cleared", syncCartFromStorage);
    };
  }, [isProfileComplete, user?.id]);

  const handleFetchProfile = (coins, history, phone, dbFavorites) => {
    setUserCoins(coins);
    setOrderHistory(history);
    setSyncedPhone(phone);
    if (dbFavorites) {
      setFavorites(dbFavorites);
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
        isLoggedIn={isProfileComplete}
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
