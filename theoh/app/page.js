"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { ArrowRight, Award, Mail, Phone, MapPin, Leaf, Flame, Sparkles } from "lucide-react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import MenuCard from "./components/MenuCard";
import ProductDetailsModal from "./components/ProductDetailsModal";
import CartDrawer from "./components/CartDrawer";
import CheckoutStepper from "./components/CheckoutStepper";
import UserDashboard from "./components/UserDashboard";
import LoginRequiredModal from "./components/LoginRequiredModal";
import PhoneRequiredModal from "./components/PhoneRequiredModal";
import { useAuth } from "./hooks/useAuth";
import { isValidPhone, getStoredPhone, getPhoneLast10 } from "./lib/phone";
import { DEFAULT_SIZE_LABEL } from "./lib/productSizes";
import { getCaloriesForSize } from "./lib/productCalories";
import { getGramsForSize } from "./lib/productPortions";
import { reconcileCartWithMenu } from "./lib/checkoutPricingShared";
import { getRestaurantMapLink } from "./lib/restaurantLocation";
import { getHeroVideoUrl } from "./lib/heroMedia";
import HeroBrandLogo from "./components/HeroBrandLogo";
import { resolveProductImage, BRAND_LOGO, HERO_FALLBACK_IMAGE } from "./lib/productImages";
import SafeImage from "./components/SafeImage";
import HeroInteractiveText from "./components/HeroInteractiveText";
import { parseJsonResponse } from "./lib/fetchJson";
import { hasCompletedAppBoot, markAppBootComplete } from "./lib/appBoot";
import { notifyCartUpdate } from "./components/CartFloatingBar";
import { readUserCart, writeUserCart } from "./lib/userSessionStorage";

const INITIAL_MENU = [
  { id: 1, name: "All Mix Oats (Fruits & Nuts)", price: 180.00, calories: 350, rating: 4.8, category: "Oats", subCategory: "oats signature", description: "Premium oats packed with a healthy mix of dry nuts and delicious fresh seasonal fruits.", image: resolveProductImage("/all_mix_oats.png", "Oats", "All Mix Oats (Fruits & Nuts)"), inStock: true },
  { id: 2, name: "Fruit Oats", price: 150.00, calories: 290, rating: 4.7, category: "Oats", subCategory: "regular", description: "Soaked oats topped with fresh apples, bananas, grapes, and berries.", image: resolveProductImage("/fruit_oats.png", "Oats", "Fruit Oats"), inStock: true },
  { id: 3, name: "High Protein Oats Chocolate", price: 210.00, calories: 420, rating: 4.9, category: "Oats", subCategory: "oats signature", description: "Chocolate infused rolled oats boosted with premium whey protein, dark chocolate chips, and banana.", image: resolveProductImage("/chocolate_oats.png", "Oats", "High Protein Oats Chocolate"), inStock: true },
  { id: 4, name: "Muesli", price: 130.00, calories: 310, rating: 4.6, category: "Oats", subCategory: "regular", description: "Toasted muesli mix served with chilled almond milk, dry raisins, and pumpkin seeds.", image: resolveProductImage("/muesli.png", "Oats", "Muesli"), inStock: true },
  { id: 5, name: "Plain Oats (Soaked/Boiled)", price: 90.00, calories: 220, rating: 4.5, category: "Oats", subCategory: "regular", description: "Simple, wholesome plain oats boiled to perfection or soaked overnight.", image: resolveProductImage("/plain_oats.png", "Oats", "Plain Oats (Soaked/Boiled)"), inStock: true },
  { id: 6, name: "Brown Bread", price: 80.00, calories: 150, rating: 4.6, category: "Breads", description: "Freshly baked artisanal brown bread loaf, sliced and toasted.", image: resolveProductImage("/brown_bread.png", "Breads", "Brown Bread"), inStock: true },
  { id: 7, name: "Multi Grain Bread", price: 100.00, calories: 180, rating: 4.7, category: "Breads", description: "Artisan bread packed with wholesome seeds, oats, and grains.", image: resolveProductImage("/multi_grain_bread.png", "Breads", "Multi Grain Bread"), inStock: true },
  { id: 8, name: "Whole Wheat Bread", price: 90.00, calories: 160, rating: 4.6, category: "Breads", description: "Artisan baked 100% whole wheat sliced bread loaf.", image: resolveProductImage("/whole_wheat_bread.png", "Breads", "Whole Wheat Bread"), inStock: true },
  { id: 12, name: "Classic Chocolate Chip Cookie", price: 90.00, calories: 250, rating: 4.8, category: "Cookies", description: "Freshly baked artisan cookie loaded with premium dark and milk chocolate chips.", image: resolveProductImage("/chocolate_chip_cookie.png", "Cookies", "Classic Chocolate Chip Cookie"), inStock: true },
  { id: 13, name: "Oatmeal Raisin Cookie", price: 80.00, calories: 220, rating: 4.8, category: "Cookies", description: "Chewy organic rolled oats cookie with raisins and a hint of sweet cinnamon.", image: resolveProductImage("/oatmeal_raisin_cookie.png", "Cookies", "Oatmeal Raisin Cookie"), inStock: true }
];

/** Persists hero video load state across dashboard/checkout unmounts */
const heroVideoSessionCache = {
  url: "",
  ready: false,
  failed: false
};

function markHeroVideoReady(url, setReady, setFailed) {
  heroVideoSessionCache.url = url;
  heroVideoSessionCache.ready = true;
  heroVideoSessionCache.failed = false;
  setReady(true);
  setFailed(false);
}

function markHeroVideoFailed(url, setReady, setFailed) {
  heroVideoSessionCache.url = url;
  heroVideoSessionCache.ready = false;
  heroVideoSessionCache.failed = true;
  setReady(false);
  setFailed(true);
}

function tryPlayHeroVideo(video) {
  if (!video) return;
  video.muted = true;
  const playPromise = video.play();
  if (playPromise?.catch) playPromise.catch(() => {});
}

function heroVideoHasData(video) {
  return Boolean(video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA);
}

function readStoredNumber(key, fallback = 0) {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readStoredJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default function Home() {
  const {
    user,
    loading: authLoading,
    isLoggedIn,
    isProfileComplete,
    needsPhone,
    clearNeedsPhone,
    refreshAuth,
  } = useAuth();

  // Navigation & View Toggles
  const [activeSection, setActiveSection] = useState("home");
  const [activeDashboard, setActiveDashboard] = useState(null); // 'user', null (main page)

  // Catalog state
  const [menuItems, setMenuItems] = useState(INITIAL_MENU);
  const [upcomingItems, setUpcomingItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedOatsSub, setSelectedOatsSub] = useState("regular");
  const [favorites, setFavorites] = useState([1, 3]);

  // Cart & checkout state
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutSummary, setCheckoutSummary] = useState(null); // null when not in checkout
  const [coinDiscountApplied, setCoinDiscountApplied] = useState(false);
  const [appAlert, setAppAlert] = useState(null);

  // User state
  const [userCoins, setUserCoins] = useState(0);
  const [orderHistory, setOrderHistory] = useState([]);
  const [syncedPhone, setSyncedPhone] = useState("");
  const [settings, setSettings] = useState(null);
  const [menuBootReady, setMenuBootReady] = useState(false);
  const [profileBootReady, setProfileBootReady] = useState(false);
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [pendingCartAction, setPendingCartAction] = useState(null);
  const [heroVideoReady, setHeroVideoReady] = useState(false);
  const [heroVideoFailed, setHeroVideoFailed] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedSizeLabel, setSelectedSizeLabel] = useState(null);
  const [cartEditIndex, setCartEditIndex] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [followerPos, setFollowerPos] = useState({ x: 0, y: 0 });
  const [parallaxOffset, setParallaxOffset] = useState(0);
  const [contactForm, setContactForm] = useState({ name: "", email: "", notes: "" });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactError, setContactError] = useState("");
  const [bootVisible, setBootVisible] = useState(true);
  const [splashFade, setSplashFade] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [showTelugu, setShowTelugu] = useState(false);
  const [typingComplete, setTypingComplete] = useState(false);
  const [enableMouseEffects, setEnableMouseEffects] = useState(false);
  const [appBootComplete, setAppBootComplete] = useState(false);

  const prevDashboardRef = useRef(activeDashboard);
  const prevCheckoutRef = useRef(checkoutSummary);
  const postCheckoutScrollRef = useRef(null);
  const heroVideoRef = useRef(null);
  const heroRef = useRef(null);

  const heroVideoUrl = getHeroVideoUrl(settings || {});
  const pageBootReady =
    menuBootReady && profileBootReady && (heroVideoReady || heroVideoFailed);
  const heroVideoLoading = !heroVideoReady && !heroVideoFailed;
  const settingsLoading = !menuBootReady;

  const applyMenuPayload = (data) => {
    if (!data?.success) return;
    setMenuItems(data.menu);
    setSettings(data.settings || {});
    setActiveCoupons(data.coupons || []);
    if (data.upcomingItems) setUpcomingItems(data.upcomingItems);
  };

  const applyProfilePayload = (data) => {
    if (!data?.success) return;
    setUserCoins(Number(data.wallet?.balance) || 0);
    setOrderHistory(Array.isArray(data.orders) ? data.orders : []);
    if (data.wallet?.phone) setSyncedPhone(data.wallet.phone);
    if (Array.isArray(data.wallet?.favorites)) setFavorites(data.wallet.favorites);
  };

  // Fetch menu and hydrate app before revealing the page
  useEffect(() => {
    let cancelled = false;

    async function fetchMenuOnly() {
      try {
        const res = await fetch("/api/menu", { cache: "no-store" });
        const data = await parseJsonResponse(res);
        if (!cancelled) applyMenuPayload(data);
      } catch (err) {
        console.error("Failed to load catalog menu:", err);
      }
    }

    async function bootstrapApp() {
      try {
        const menuResult = await fetch("/api/menu", { cache: "no-store" }).then((res) =>
          parseJsonResponse(res)
        );

        if (cancelled) return;
        applyMenuPayload(menuResult);
      } catch (err) {
        console.error("App bootstrap failed:", err);
      } finally {
        if (!cancelled) {
          setMenuBootReady(true);
          setProfileBootReady(true);
        }
      }
    }

    bootstrapApp();

    const handleMenuRefresh = () => {
      if (document.visibilityState === "visible") fetchMenuOnly();
    };
    document.addEventListener("visibilitychange", handleMenuRefresh);
    window.addEventListener("focus", fetchMenuOnly);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleMenuRefresh);
      window.removeEventListener("focus", fetchMenuOnly);
    };
  }, []);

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
      .then((data) => applyProfilePayload(data))
      .catch((err) => console.error("Failed to load authenticated profile:", err));
  }, [authLoading, isProfileComplete, user?.id]);

  useEffect(() => {
    const clearSessionState = () => {
      setCart([]);
      setUserCoins(0);
      setOrderHistory([]);
      setSyncedPhone("");
    };
    window.addEventListener("theoh-session-cleared", clearSessionState);
    return () => window.removeEventListener("theoh-session-cleared", clearSessionState);
  }, []);

  useEffect(() => {
    if (!pageBootReady || typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const section = params.get("section");
    if (!section) return;

    const scrollToSection = (attempt = 0) => {
      const element = document.getElementById(section);
      if (element) {
        window.scrollTo({
          top: element.offsetTop - 80,
          behavior: "smooth"
        });
        setActiveSection(section);
        const url = new URL(window.location);
        url.searchParams.delete("section");
        window.history.replaceState({}, document.title, url);
        return;
      }
      if (attempt < 15) {
        setTimeout(() => scrollToSection(attempt + 1), 100);
      }
    };

    setTimeout(() => scrollToSection(), 150);
  }, [pageBootReady]);

  useEffect(() => {
    if (!menuItems.length) return;
    setCart((prevCart) => {
      if (!prevCart.length) return prevCart;
      const reconciled = reconcileCartWithMenu(prevCart, menuItems);
      return JSON.stringify(reconciled) === JSON.stringify(prevCart) ? prevCart : reconciled;
    });
  }, [menuItems]);

  // Persist cart for the signed-in user only after phone is saved.
  useEffect(() => {
    if (!isProfileComplete || !user?.id) return;
    writeUserCart(user.id, cart);
    notifyCartUpdate();
  }, [cart, isProfileComplete, user?.id]);

  useEffect(() => {
    const syncCartFromStorage = () => {
      if (!isProfileComplete || !user?.id) {
        setCart([]);
        return;
      }
      const nextCart = readUserCart(user.id);
      setCart((prev) =>
        JSON.stringify(prev) === JSON.stringify(nextCart) ? prev : nextCart
      );
    };
    window.addEventListener("theoh-cart-update", syncCartFromStorage);
    return () => window.removeEventListener("theoh-cart-update", syncCartFromStorage);
  }, [isProfileComplete, user?.id]);

  useEffect(() => {
    if (!appBootComplete || !isProfileComplete) return;
    localStorage.setItem("theoh_coins", userCoins.toString());
  }, [userCoins, appBootComplete, isProfileComplete]);

  useEffect(() => {
    localStorage.setItem("theoh_favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (!appBootComplete || !isProfileComplete) return;
    localStorage.setItem("theoh_phone", syncedPhone);
  }, [syncedPhone, appBootComplete, isProfileComplete]);

  useEffect(() => {
    if (!appBootComplete || !isProfileComplete) return;
    localStorage.setItem("theoh_history", JSON.stringify(orderHistory));
  }, [orderHistory, appBootComplete, isProfileComplete]);

  // Handle URL section parameters and dashboard/checkout resets scrolling
  useEffect(() => {
    const exitedDashboard = prevDashboardRef.current !== null && activeDashboard === null;

    prevDashboardRef.current = activeDashboard;
    prevCheckoutRef.current = checkoutSummary;

    if (activeDashboard === null && checkoutSummary === null) {
      const params = new URLSearchParams(window.location.search);
      const section = params.get("section");
      const scrollTarget = postCheckoutScrollRef.current || section || (exitedDashboard ? activeSection : null);

      if (postCheckoutScrollRef.current) {
        postCheckoutScrollRef.current = null;
      }

      if (scrollTarget) {
        setActiveSection(scrollTarget);
        setTimeout(() => {
          const element = document.getElementById(scrollTarget);
          if (element) {
            window.scrollTo({ top: element.offsetTop - 80, behavior: "smooth" });
            if (section) {
              const url = new URL(window.location);
              url.searchParams.delete("section");
              window.history.replaceState({}, document.title, url);
            }
          }
        }, 300);
      }
    }
  }, [activeDashboard, checkoutSummary, activeSection]);

  const isLandingVisible = !activeDashboard && !checkoutSummary;

  useEffect(() => {
    if (!heroVideoUrl) {
      markHeroVideoFailed("", setHeroVideoReady, setHeroVideoFailed);
      return;
    }

    if (heroVideoSessionCache.url !== heroVideoUrl) {
      heroVideoSessionCache.url = heroVideoUrl;
      heroVideoSessionCache.ready = false;
      heroVideoSessionCache.failed = false;
      setHeroVideoReady(false);
      setHeroVideoFailed(false);
      return;
    }

    if (heroVideoSessionCache.ready) {
      setHeroVideoReady(true);
      setHeroVideoFailed(false);
    } else if (heroVideoSessionCache.failed) {
      setHeroVideoFailed(true);
      setHeroVideoReady(false);
    }
  }, [heroVideoUrl]);

  useEffect(() => {
    if (!isLandingVisible || !heroVideoUrl) return undefined;

    let cancelled = false;
    let removeListeners = null;

    const attachHeroVideo = () => {
      const video = heroVideoRef.current;
      if (!video || cancelled) return;

      const handleReady = () => {
        if (cancelled || !heroVideoHasData(video)) return;
        markHeroVideoReady(heroVideoUrl, setHeroVideoReady, setHeroVideoFailed);
        tryPlayHeroVideo(video);
      };

      const handleError = () => {
        if (cancelled) return;
        markHeroVideoFailed(heroVideoUrl, setHeroVideoReady, setHeroVideoFailed);
      };

      removeListeners?.();
      video.addEventListener("loadeddata", handleReady);
      video.addEventListener("canplay", handleReady);
      video.addEventListener("canplaythrough", handleReady);
      video.addEventListener("error", handleError);

      removeListeners = () => {
        video.removeEventListener("loadeddata", handleReady);
        video.removeEventListener("canplay", handleReady);
        video.removeEventListener("canplaythrough", handleReady);
        video.removeEventListener("error", handleError);
      };

      if (heroVideoHasData(video)) {
        handleReady();
        return;
      }

      if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
        video.load();
      }
    };

    const rafId = requestAnimationFrame(attachHeroVideo);
    const retryId = window.setTimeout(attachHeroVideo, 80);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(retryId);
      removeListeners?.();
    };
  }, [isLandingVisible, heroVideoUrl]);

  useEffect(() => {
    if (!isLandingVisible || !heroVideoReady) return undefined;

    const hero = heroRef.current;
    if (!hero) return undefined;

    const resumeIfVisible = () => {
      if (!heroVideoHasData(heroVideoRef.current)) return;
      tryPlayHeroVideo(heroVideoRef.current);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) resumeIfVisible();
      },
      { threshold: 0.2 }
    );

    observer.observe(hero);
    resumeIfVisible();

    const onVisible = () => {
      if (document.visibilityState === "visible") resumeIfVisible();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isLandingVisible, heroVideoReady, activeSection]);

  // Skip full splash before first paint when user already booted this session.
  useLayoutEffect(() => {
    if (!hasCompletedAppBoot()) return;
    setBootVisible(false);
    setAppBootComplete(true);
    setSplashFade(true);
  }, []);

  useLayoutEffect(() => {
    if (hasCompletedAppBoot()) return;

    setTypedText("");
    setShowTelugu(false);
    setTypingComplete(false);

    const fullText = "THE OH !";
    let index = 0;
    let typeInterval = null;

    const typingTimer = setTimeout(() => {
      typeInterval = setInterval(() => {
        index += 1;
        setTypedText(fullText.slice(0, index));
        if (index >= fullText.length) {
          clearInterval(typeInterval);
          setTypingComplete(true);
          setTimeout(() => setShowTelugu(true), 350);
        }
      }, 130);
    }, 400);

    return () => {
      clearTimeout(typingTimer);
      if (typeInterval) clearInterval(typeInterval);
    };
  }, []);

  useEffect(() => {
    if (!pageBootReady || !bootVisible) return;

    setSplashFade(true);
    const fadeTimer = setTimeout(() => {
      markAppBootComplete();
      setBootVisible(false);
      setAppBootComplete(true);
    }, 1000);

    return () => clearTimeout(fadeTimer);
  }, [pageBootReady, bootVisible]);

  useEffect(() => {
    // Scroll event to handle navbar section triggers
    const handleScroll = () => {
      const scrollPos = window.scrollY + 200;
      const sections = ["home", "menu", "about", "contact"];
      
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const top = element.offsetTop;
          const height = element.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }

      // Parallax calculations
      if (heroRef.current) {
        const scrolled = window.scrollY;
        setParallaxOffset(scrolled * 0.15);
      }
    };

    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const isMobileViewport = window.innerWidth <= 768;
    const shouldEnableMouseEffects = !prefersReducedMotion && !isCoarsePointer && !isMobileViewport;
    setEnableMouseEffects(shouldEnableMouseEffects);

    window.addEventListener("scroll", handleScroll);
    if (shouldEnableMouseEffects) {
      window.addEventListener("mousemove", handleMouseMove);
    }

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  // Soft lagging follower interpolation
  useEffect(() => {
    if (!enableMouseEffects) return;

    let frameId;
    const updateFollower = () => {
      setFollowerPos((prev) => {
        const dx = mousePos.x - prev.x;
        const dy = mousePos.y - prev.y;
        return {
          x: prev.x + dx * 0.1,
          y: prev.y + dy * 0.1,
        };
      });
      frameId = requestAnimationFrame(updateFollower);
    };
    frameId = requestAnimationFrame(updateFollower);
    return () => cancelAnimationFrame(frameId);
  }, [mousePos, enableMouseEffects]);

  // Cart operations
  const normalizeAddonKey = (addons = []) =>
    [...addons].map((a) => `${a.name}::${Number(a.price)}`).sort().join("|");

  const computeAddonsTotal = (addons = []) =>
    addons.reduce((sum, a) => sum + parseFloat(a.price || 0), 0);

  const buildCartLine = (item, overrides = {}) => {
    const selectedAddons = Array.isArray(overrides.selectedAddons)
      ? overrides.selectedAddons
      : Array.isArray(item.selectedAddons)
      ? item.selectedAddons
      : [];
    const cartQuantity = overrides.quantity != null ? parseInt(overrides.quantity, 10) || 1 : 1;
    const sizeLabel = overrides.sizeLabel ?? item.sizeLabel ?? DEFAULT_SIZE_LABEL;
    const unitPrice = overrides.price ?? item.price;
    const matchedSize = item.sizes?.find((size) => size.label === sizeLabel);
    const portionGrams =
      overrides.portionGrams ??
      matchedSize?.grams ??
      getGramsForSize(item.sizeGramsRaw, sizeLabel);
    const stockQuantity = item.stockQuantity ?? item.quantity ?? null;
    return {
      ...item,
      ...overrides,
      id: Number(item.id),
      price: parseFloat(unitPrice),
      sizeLabel,
      portionGrams,
      calories: overrides.calories ?? matchedSize?.calories ?? getCaloriesForSize(item.calories, sizeLabel),
      selectedAddons,
      addonsTotal: computeAddonsTotal(selectedAddons),
      stockQuantity: stockQuantity != null ? parseInt(stockQuantity, 10) : null,
      quantity: cartQuantity
    };
  };

  const cartLineKey = (line) =>
    `${Number(line.id)}|${line.sizeLabel || DEFAULT_SIZE_LABEL}|${normalizeAddonKey(line.selectedAddons)}`;

  const findCartLineIndexBySize = (cart, itemId, sizeLabel, selectedAddons = []) => {
    const normalizedSize = sizeLabel || DEFAULT_SIZE_LABEL;
    const probe = {
      id: Number(itemId),
      sizeLabel: normalizedSize,
      selectedAddons: selectedAddons ?? []
    };
    const exactIdx = cart.findIndex((line) => cartLineKey(line) === cartLineKey(probe));
    if (exactIdx > -1) return exactIdx;

    const plainIdx = cart.findIndex(
      (line) =>
        Number(line.id) === Number(itemId) &&
        (line.sizeLabel || DEFAULT_SIZE_LABEL) === normalizedSize &&
        (!line.selectedAddons || line.selectedAddons.length === 0)
    );
    if (plainIdx > -1) return plainIdx;

    return cart.findIndex(
      (line) =>
        Number(line.id) === Number(itemId) &&
        (line.sizeLabel || DEFAULT_SIZE_LABEL) === normalizedSize
    );
  };

  const addItemToCart = (item, details = null) => {
    const source = details || item;
    if (source.inStock === false || source.in_stock === false) return;

    const newItem = buildCartLine(item, {
      selectedAddons: source.selectedAddons,
      quantity: details ? (source.quantity || 1) : 1,
      price: source.price ?? item.price,
      sizeLabel: source.sizeLabel || item.sizeLabel || DEFAULT_SIZE_LABEL,
      portionGrams: source.portionGrams,
      calories: source.calories
    });

    setCart((prevCart) => {
      const matchIdx = prevCart.findIndex((i) => cartLineKey(i) === cartLineKey(newItem));

      if (matchIdx > -1) {
        const updated = [...prevCart];
        updated[matchIdx] = {
          ...updated[matchIdx],
          quantity: updated[matchIdx].quantity + newItem.quantity,
          selectedAddons: newItem.selectedAddons,
          addonsTotal: newItem.addonsTotal,
          price: newItem.price,
          sizeLabel: newItem.sizeLabel,
          portionGrams: newItem.portionGrams ?? updated[matchIdx].portionGrams,
          calories: newItem.calories ?? updated[matchIdx].calories
        };
        return updated;
      }
      return [...prevCart, newItem];
    });
  };

  const requireLoginForAction = (action) => {
    if (isProfileComplete) return true;
    if (isLoggedIn && needsPhone) return false;
    setPendingCartAction(action);
    setShowLoginModal(true);
    return false;
  };

  const handleAddToCart = (item, details = null) => {
    if (!requireLoginForAction({ type: "add", item, details })) return;
    addItemToCart(item, details);
  };

  const handleReplaceCartItem = (index, item) => {
    const newItem = buildCartLine(item, {
      selectedAddons: item.selectedAddons,
      quantity: item.quantity || 1
    });
    setCart((prevCart) => {
      const updated = [...prevCart];
      updated[index] = newItem;
      return updated;
    });
  };

  const handleUpdateQty = (index, newQty) => {
    if (newQty <= 0) {
      setCart((prevCart) => prevCart.filter((_, idx) => idx !== index));
      return;
    }
    setCart((prevCart) => {
      const updated = [...prevCart];
      updated[index] = {
        ...updated[index],
        quantity: newQty
      };
      return updated;
    });
  };

  const incrementItemInCart = (item, sizeLabel = DEFAULT_SIZE_LABEL, price = null, selectedAddons = []) => {
    if (item.inStock === false || item.in_stock === false) return;
    const stockCap = item.stockQuantity != null
      ? parseInt(item.stockQuantity, 10)
      : item.quantity != null
      ? parseInt(item.quantity, 10)
      : null;

    setCart((prevCart) => {
      const currentTotal = prevCart
        .filter((line) => line.id === item.id)
        .reduce((sum, line) => sum + (line.quantity || 0), 0);
      if (stockCap != null && currentTotal >= stockCap) return prevCart;

      const idx = findCartLineIndexBySize(prevCart, item.id, sizeLabel, selectedAddons);
      if (idx > -1) {
        const updated = [...prevCart];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + 1
        };
        return updated;
      }

      const line = buildCartLine(item, {
        sizeLabel,
        price: price ?? item.price,
        selectedAddons: selectedAddons ?? [],
        quantity: 1
      });
      return [...prevCart, line];
    });
  };

  const handleIncrementQty = (item, sizeLabel = DEFAULT_SIZE_LABEL, price = null, selectedAddons = []) => {
    if (!requireLoginForAction({ type: "increment", item, sizeLabel, price, selectedAddons })) return;
    incrementItemInCart(item, sizeLabel, price, selectedAddons);
  };

  const handleDecrementQty = (item, sizeLabel = DEFAULT_SIZE_LABEL, price = null, selectedAddons = []) => {
    setCart((prevCart) => {
      const idx = findCartLineIndexBySize(prevCart, item.id, sizeLabel, selectedAddons);
      if (idx > -1) {
        const updated = [...prevCart];
        if (updated[idx].quantity > 1) {
          updated[idx] = {
            ...updated[idx],
            quantity: updated[idx].quantity - 1
          };
          return updated;
        }
        return updated.filter((_, i) => i !== idx);
      }
      return prevCart;
    });
  };

  const handleRemoveCartItem = (index) => {
    setCart((prevCart) => prevCart.filter((_, idx) => idx !== index));
  };

  // Favorites toggle
  const handleToggleFavorite = (id) => {
    setFavorites((prev) => {
      const newFavs = prev.includes(id) ? prev.filter(fId => fId !== id) : [...prev, id];
      if (syncedPhone) {
        fetch("/api/user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: syncedPhone,
            favorites: newFavs
          })
        }).catch(err => console.error("Error updating favorites in DB:", err));
      }
      return newFavs;
    });
  };

  // Stepper success operations
  const refreshOrderHistoryAfterCheckout = (phone, expectedOrderId = null, attempt = 0) => {
    const active = getPhoneLast10(phone);
    if (!isValidPhone(active)) return;

    fetch(`/api/user?phone=${encodeURIComponent(active)}`, { cache: "no-store" })
      .then((res) => parseJsonResponse(res))
      .then((data) => {
        if (!data.success) return;

        const orders = data.orders || [];
        setUserCoins(data.wallet.balance);
        setOrderHistory(orders);
        setSyncedPhone(active);
        if (typeof window !== "undefined") {
          localStorage.setItem("theoh_history", JSON.stringify(orders));
          localStorage.setItem("theoh_phone", active);
        }

        if (expectedOrderId && attempt < 5) {
          const found = orders.some((order) => String(order.id) === String(expectedOrderId));
          if (!found) {
            setTimeout(
              () => refreshOrderHistoryAfterCheckout(active, expectedOrderId, attempt + 1),
              600 + attempt * 400
            );
          }
        }
      })
      .catch((err) => {
        console.error("Failsafe: error fetching profile after order:", err);
        if (attempt < 3) {
          setTimeout(
            () => refreshOrderHistoryAfterCheckout(active, expectedOrderId, attempt + 1),
            800
          );
        }
      });
  };

  const handleOrderConfirmed = (orderId, grandTotal, phone = "") => {
    setCart([]);
    const active = getPhoneLast10(phone || syncedPhone || getStoredPhone());
    if (!isValidPhone(active)) return;
    refreshOrderHistoryAfterCheckout(active, orderId);
  };

  const handleCheckoutClose = () => {
    setCheckoutSummary(null);
    setCoinDiscountApplied(false);
  };

  const handleAddMoreItems = () => {
    postCheckoutScrollRef.current = "menu";
    setActiveSection("menu");
    setCheckoutSummary(null);
    setCoinDiscountApplied(false);
  };

  const requestCheckout = (summary) => {
    if (!isProfileComplete) {
      if (!isLoggedIn) {
        setPendingCheckout(summary);
        setShowLoginModal(true);
      }
      return;
    }
    setCheckoutSummary(summary);
  };

  const handleLoginSuccess = async () => {
    setShowLoginModal(false);

    const result = await refreshAuth();
    if (!result?.ok || result.needsPhone) {
      setPendingCartAction(null);
      setPendingCheckout(null);
      return;
    }

    try {
      const res = await fetch("/api/user", { cache: "no-store" });
      const data = await parseJsonResponse(res);
      applyProfilePayload(data);
    } catch (err) {
      console.error("Failed to refresh profile after login:", err);
    }

    if (pendingCartAction?.type === "add") {
      addItemToCart(pendingCartAction.item, pendingCartAction.details);
    } else if (pendingCartAction?.type === "increment") {
      incrementItemInCart(
        pendingCartAction.item,
        pendingCartAction.sizeLabel,
        pendingCartAction.price,
        pendingCartAction.selectedAddons
      );
    }

    if (pendingCheckout) {
      setCheckoutSummary(pendingCheckout);
      setPendingCheckout(null);
    }

    setPendingCartAction(null);
  };


  // Filtering Menu
  const filteredMenuItems = menuItems.filter((item) => {
    if (selectedCategory === "Favorites") {
      return favorites.includes(item.id);
    }
    return selectedCategory === "All" || item.category === selectedCategory;
  });

  const displayMenuItems =
    selectedCategory === "Oats"
      ? filteredMenuItems.filter((item) => {
          const sub = item.subCategory || "regular";
          return sub === selectedOatsSub;
        })
      : filteredMenuItems;

  const getCatalogEmptyMessage = () => {
    if (selectedCategory === "Favorites") {
      return "There are no favorite items yet. Tap the heart on any dish to save it here.";
    }
    if (selectedCategory === "Oats") {
      return selectedOatsSub === "regular"
        ? "There are no regular oats items at the moment."
        : "There are no oats signature items at the moment.";
    }
    if (selectedCategory === "All") {
      return "There are no items available at the moment.";
    }
    return `There are no ${selectedCategory.toLowerCase()} items at the moment.`;
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactError("");

    if (!contactForm.name.trim() || !contactForm.email.trim()) {
      setContactError("Please enter your name and email.");
      return;
    }

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contactForm.name.trim(),
          email: contactForm.email.trim(),
          message: contactForm.notes.trim()
        })
      });
      const data = await res.json();
      if (data.success) {
        setContactSubmitted(true);
        setContactForm({ name: "", email: "", notes: "" });
        setTimeout(() => setContactSubmitted(false), 5000);
      } else {
        setContactError(data.error || "Failed to submit inquiry. Please try again.");
      }
    } catch (err) {
      console.error("Failed to submit contact:", err);
      setContactError("Connection error. Please try again.");
    }
  };

  return (
    <div className="app-container">
      {/* Splash Screen Loader */}
      {bootVisible && (
        <div className={`splash-screen-overlay ${splashFade ? "fade-out" : ""}`}>
          <img src="/raw_premium_oats.png" alt="" className="splash-sticker splash-sticker-tl" aria-hidden="true" />
          <img src="/raw_dried_berries.png" alt="" className="splash-sticker splash-sticker-tr" aria-hidden="true" />
          <img src="/chocolate_chip_cookie.png" alt="" className="splash-sticker splash-sticker-bl" aria-hidden="true" />
          <img src="/raw_mixed_nuts.png" alt="" className="splash-sticker splash-sticker-br" aria-hidden="true" />
          <img src="/raw_organic_honey.png" alt="" className="splash-sticker splash-sticker-ml" aria-hidden="true" />
          <img src="/oatmeal_raisin_cookie.png" alt="" className="splash-sticker splash-sticker-mr" aria-hidden="true" />

          <div className="splash-center-loader">
            <div className="splash-loader-orbit">
              <div className="splash-loader-ring" />
              <SafeImage src={BRAND_LOGO} alt="THE OH !" className="splash-center-logo" hideOnError />
            </div>
            <h1 className="splash-brand-title">
              {typedText.split("").map((char, idx) => (
                <span key={idx} className="splash-letter">
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
              {!typingComplete && <span className="typewriter-cursor splash-typewriter-cursor" />}
            </h1>
            <p className={`splash-brand-telugu ${showTelugu ? "active" : ""}`}>!!ఓట్స్ హాబిట్!!</p>
          </div>
        </div>
      )}

      {enableMouseEffects && (
        <>
          <div
            className="mouse-follower"
            style={{ left: `${followerPos.x}px`, top: `${followerPos.y}px` }}
          ></div>
          <div
            className="mouse-glow"
            style={{ left: `${mousePos.x}px`, top: `${mousePos.y}px` }}
          ></div>
        </>
      )}

      {/* Global Navbar */}
      <Navbar 
        onCartToggle={() => setCartOpen(!cartOpen)} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onDashboardToggle={setActiveDashboard}
        activeDashboard={activeDashboard}
        userCoins={userCoins}
        coinsLoading={bootVisible}
        isLoggedIn={isProfileComplete}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />

      {/* RENDER ACTIVE DASHBOARDS (IF TOGGLED) */}
      {activeDashboard === "user" ? (
        <main className="section-padding" style={{ marginTop: "80px" }}>
          <UserDashboard 
            userCoins={userCoins} 
            orderHistory={orderHistory} 
            onFetchProfile={(coins, history, phone, dbFavorites) => {
              setUserCoins(coins);
              setOrderHistory(history);
              setSyncedPhone(phone);
              if (dbFavorites) setFavorites(dbFavorites);
            }}
            activePhone={syncedPhone}
          />
        </main>
      ) : checkoutSummary ? (
        /* CHECKOUT STEPPER SCREEN */
        <main className="section-padding checkout-page-main" style={{ background: "linear-gradient(135deg, #FAF8F5 0%, #F5F1EB 100%)", minHeight: "85vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckoutStepper 
            orderSummary={checkoutSummary}
            cartItems={cart}
            onOrderSuccess={handleOrderConfirmed}
            onClose={handleCheckoutClose}
            onAddMoreItems={handleAddMoreItems}
            addUserCoins={(coins) => setUserCoins(prev => prev + coins)}
            onViewDashboard={() => setActiveDashboard("user")}
            onNavigateAfterSuccess={(target) => {
              handleCheckoutClose();
              if (target === "history") {
                window.location.href = "/profile";
                return;
              }
              setActiveSection("menu");
              requestAnimationFrame(() => {
                const menuSection = document.getElementById("menu");
                if (menuSection) {
                  window.scrollTo({
                    top: menuSection.offsetTop - 80,
                    behavior: "smooth"
                  });
                }
              });
            }}
            settings={settings || {}}
            syncedPhone={syncedPhone}
            activeCoupons={activeCoupons}
            menuItems={menuItems}
            onAddToCart={handleAddToCart}
            onUpdateCartItem={handleReplaceCartItem}
            onRemoveCartItem={handleRemoveCartItem}
            userCoins={userCoins}
          />
        </main>
      ) : (
        /* MAIN LANDING SITE */
        <main>
          {/* SECTION 1: HERO SECTION */}
          <section id="home" className="hero-section" ref={heroRef}>
            <div className="hero-video-stage">
              {heroVideoFailed && (
                <div
                  className="hero-media-fallback is-visible"
                  style={{ backgroundImage: `url(${HERO_FALLBACK_IMAGE})` }}
                  aria-hidden="true"
                />
              )}

              {heroVideoLoading && (
                <div className="hero-video-loader" aria-live="polite" aria-busy="true">
                  <div className="hero-video-loader-ring">
                    <SafeImage
                      src={BRAND_LOGO}
                      alt="THE OH !"
                      className="hero-video-loader-logo"
                      hideOnError
                    />
                  </div>
                </div>
              )}

              <video
                ref={heroVideoRef}
                key={heroVideoUrl}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className={`hero-video-bg${heroVideoReady ? " is-ready" : ""}`}
              >
                <source src={heroVideoUrl} type="video/mp4" />
              </video>
            </div>

            <HeroBrandLogo />

            <div className="hero-grid">
              <HeroInteractiveText
                onExploreMenu={() => {
                  const element = document.getElementById("menu");
                  if (element) {
                    window.scrollTo({ top: element.offsetTop - 80, behavior: "smooth" });
                  }
                }}
                onDiscoverCraft={() => {
                  const element = document.getElementById("about");
                  if (element) {
                    window.scrollTo({ top: element.offsetTop - 80, behavior: "smooth" });
                  }
                }}
              />

              <div className="hero-right" aria-hidden="true" />
            </div>
          </section>

          {/* UPCOMING ITEMS MARQUEE */}
          {upcomingItems && upcomingItems.length > 0 && (
            <section className="upcoming-marquee-section" style={{ marginTop: '0', paddingBottom: '30px' }}>
              <div style={{ textAlign: 'center', marginBottom: '25px' }}>
                <h3 className="upcoming-marquee-title">Coming Soon to THE OH !</h3>
                <div style={{ width: '60px', height: '3px', background: 'var(--accent-gold)', margin: '10px auto 0' }}></div>
              </div>
              <div className="marquee-container">
                <div className="marquee-track">
                  {[...upcomingItems, ...upcomingItems, ...upcomingItems, ...upcomingItems, ...upcomingItems].map((item, idx) => (
                    <div key={idx} className="upcoming-item-card">
                      <SafeImage
                        src={item.image}
                        category="Oats"
                        name={item.name}
                        alt={item.name}
                        className="upcoming-item-img"
                      />
                      <div className="upcoming-item-content">
                        <h4 className="upcoming-item-title">{item.name}</h4>
                        <p className="upcoming-item-desc">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SECTION 3: MENU FILTER & PRODUCTS CATALOG */}
          <section id="menu" className="menu-section section-padding">
            <div className="section-header catalog-section-header" style={{ textAlign: "left", alignItems: "flex-start", marginBottom: "30px" }}>
              <h2 className="catalog-title">Menu</h2>
            </div>

            {/* Category selection tabs */}
            <div className="category-tabs-container">
              {["All", "Oats", "Breads", "Cookies", "Raw Items", "Favorites"].map((category) => (
                <button
                  key={category}
                  className={`category-tab-btn ${selectedCategory === category ? "active" : ""}`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                  {selectedCategory === category && <span className="tab-pill-indicator"></span>}
                </button>
              ))}
            </div>

            {/* Oats Sub-Category Buttons Type (tabs) */}
            {selectedCategory === "Oats" && (
              <div className="oats-sub-tabs-container animate-fade-in">
                <button
                  className={`oats-sub-tab-btn ${selectedOatsSub === "regular" ? "active" : ""}`}
                  onClick={() => setSelectedOatsSub("regular")}
                >
                  <Leaf size={14} className="sub-icon" />
                  Artisan Oat Bowls
                </button>
                <button
                  className={`oats-sub-tab-btn signature ${selectedOatsSub === "oats signature" ? "active" : ""}`}
                  onClick={() => setSelectedOatsSub("oats signature")}
                >
                  <Sparkles size={14} className="sub-icon" />
                  Signature Collection
                </button>
              </div>
            )}

            {/* Catalog Grid */}
            <div className={`catalog-products-grid ${selectedCategory === "Oats" ? "animate-fade-in" : ""}`}>
              {displayMenuItems.length === 0 ? (
                <div className="catalog-empty-state">
                  <p className="catalog-empty-title">Nothing here yet</p>
                  <p className="catalog-empty-desc">{getCatalogEmptyMessage()}</p>
                </div>
              ) : (
                displayMenuItems.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    onQuickView={(item, options = {}) => {
                      setCartEditIndex(null);
                      setSelectedItem(item);
                      setSelectedSizeLabel(options.sizeLabel || null);
                    }}
                    onAddToCart={handleAddToCart}
                    isFavorite={favorites.includes(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    cartLines={cart.filter((i) => Number(i.id) === Number(item.id))}
                    onIncrement={handleIncrementQty}
                    onDecrement={handleDecrementQty}
                  />
                ))
              )}
            </div>
          </section>

          {/* SECTION 4: ABOUT THE CRAFT */}
          <section id="about" className="about-section section-padding">
            <div className="about-grid">
              <div className="about-left">
                <SafeImage
                  src="/about_oats.png"
                  alt="THE OH ! Oats Preparation"
                  category="Oats"
                  name="About Oats"
                  className="about-main-img"
                />
                <div className="about-img-tag glass-effect">
                  <Award size={18} className="icon-gold" /> Premium Organic Ingredients
                </div>
              </div>

              <div className="about-right">
                <span className="section-subtitle">THE OH ! PHILOSOPHY</span>
                <h2 className="about-title">Crafted for nourishment. Served with pride.</h2>
                <div className="about-divider"></div>
                <p className="about-desc">
                  At <strong>THE OH !</strong>, we believe premium nutrition and extraordinary taste are never in conflict. Every bowl is thoughtfully prepared to fuel your day with natural energy.
                </p>
                <p className="about-desc">
                  We unite the wholesome goodness of carefully selected premium grains with the finest fresh fruits, natural sweeteners, and seasonal ingredients — crafted to deliver honest nutrition in every bite.
                </p>

                <div className="manifesto-badges-row">
                  <div className="manifesto-badge">
                    <Leaf size={14} className="icon-primary" />
                    <span>100% Organic</span>
                  </div>
                  <div className="manifesto-badge">
                    <Flame size={14} className="icon-gold" />
                    <span>Responsibly Sourced</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: RESERVATIONS / CONTACT CONCIERGE */}
          <section id="contact" className="contact-section section-padding">
            <div className="contact-grid">
              
              <div className="contact-details">
                <span className="section-subtitle">CONNECT WITH US</span>
                <h2 className="contact-title">Speak to THE OH !</h2>
                <p className="contact-intro">For orders, custom catering requests, or any questions — our team is ready to assist you.</p>
                
                <div className="contact-info-list">
                  {settingsLoading ? (
                    <>
                      <div className="skeleton" style={{ height: "18px", width: "65%" }} />
                      <div className="skeleton" style={{ height: "18px", width: "80%" }} />
                      <div className="skeleton" style={{ height: "18px", width: "75%" }} />
                    </>
                  ) : settings ? (
                    <>
                      {settings.restaurant_phone && (
                        <div className="info-row">
                          <Phone size={18} className="icon-gold" />
                          <a href={`tel:${settings.restaurant_phone.replace(/\s/g, "")}`} style={{ color: "inherit", textDecoration: "none" }}>
                            {settings.restaurant_phone}
                          </a>
                        </div>
                      )}
                      {settings.restaurant_email && (
                        <div className="info-row">
                          <Mail size={18} className="icon-gold" />
                          <a href={`mailto:${settings.restaurant_email}`} style={{ color: "inherit", textDecoration: "none" }}>
                            {settings.restaurant_email}
                          </a>
                        </div>
                      )}
                      {settings.restaurant_address && (
                        <div className="info-row">
                          <MapPin size={18} className="icon-gold" />
                          <a
                            href={getRestaurantMapLink(settings)}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "inherit", textDecoration: "none" }}
                          >
                            {settings.restaurant_address}
                          </a>
                        </div>
                      )}
                    </>
                  ) : (
                    <p style={{ fontSize: "0.95rem", color: "rgba(255,255,255,0.75)", margin: 0 }}>
                      Contact details are temporarily unavailable.
                    </p>
                  )}
                </div>
              </div>

              <div className="contact-form-box glass-effect">
                <h4>Send Us a Message</h4>
                {contactSubmitted ? (
                  <div className="form-success-alert">
                    <Sparkles size={20} className="icon-gold" />
                    <p>Message Received.</p>
                    <span>We will personally respond to you shortly.</span>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit}>
                    <div className="form-group-contact">
                      <label>Your Name</label>
                      <input 
                        type="text" 
                        required 
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      />
                    </div>
                    <div className="form-group-contact">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        required 
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      />
                    </div>
                    <div className="form-group-contact">
                      <label>Your Message</label>
                      <textarea 
                        rows="3" 
                        value={contactForm.notes}
                        onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                      Send Message <ArrowRight size={16} />
                    </button>
                    {contactError && (
                      <p style={{ color: "#ffcdd2", fontSize: "0.85rem", marginTop: "12px", textAlign: "center" }}>
                        {contactError}
                      </p>
                    )}
                  </form>
                )}
              </div>

            </div>
          </section>
        </main>
      )}

      {!checkoutSummary && (
        <Footer onDashboardToggle={setActiveDashboard} setActiveSection={setActiveSection} />
      )}

      {/* Side Cart Drawer */}
      <CartDrawer 
        isOpen={cartOpen} 
        onClose={() => setCartOpen(false)}
        onExploreMenu={() => {
          setCartOpen(false);
          setActiveDashboard(null);
          setActiveSection("menu");
          setTimeout(() => {
            const menuSection = document.getElementById("menu");
            if (menuSection) {
              window.scrollTo({
                top: menuSection.offsetTop - 80,
                behavior: "smooth"
              });
            }
          }, 100);
        }}
        cartItems={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        menuItems={menuItems}
        onViewCartItem={(idx) => {
          const line = cart[idx];
          const full = menuItems.find((m) => Number(m.id) === Number(line.id)) || line;
          setCartEditIndex(idx);
          setSelectedItem(full);
        }}
        userCoins={userCoins}
        onCheckoutTrigger={requestCheckout}
        coinDiscountApplied={coinDiscountApplied}
        setCoinDiscountApplied={setCoinDiscountApplied}
        settings={settings || {}}
      />

      {/* Quick View Item Details Modal */}
      {selectedItem && (
        <ProductDetailsModal
          item={selectedItem}
          initialSizeLabel={selectedSizeLabel}
          cartLine={cartEditIndex != null ? cart[cartEditIndex] : null}
          onClose={() => {
            setSelectedItem(null);
            setSelectedSizeLabel(null);
            setCartEditIndex(null);
          }}
          onAddToCart={handleAddToCart}
          onUpdateCartLine={
            cartEditIndex != null
              ? (updated) => {
                  handleReplaceCartItem(cartEditIndex, updated);
                  setSelectedItem(null);
                  setCartEditIndex(null);
                }
              : null
          }
        />
      )}

      <LoginRequiredModal
        isOpen={showLoginModal}
        onClose={() => {
          setShowLoginModal(false);
          setPendingCheckout(null);
          setPendingCartAction(null);
        }}
        onAuthenticated={handleLoginSuccess}
        message="Sign in to add items to your cart and place orders."
      />

      <PhoneRequiredModal
        isOpen={isLoggedIn && needsPhone}
        onComplete={async () => {
          clearNeedsPhone();
          await refreshAuth();
          try {
            const res = await fetch("/api/user", { cache: "no-store" });
            const data = await parseJsonResponse(res);
            applyProfilePayload(data);
          } catch (err) {
            console.error("Failed to refresh profile after phone save:", err);
          }
        }}
      />

      {appAlert && (
        <div className="modal-overlay" style={{ zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <div className="modal-content glass-effect" style={{ maxWidth: '400px', width: '90%', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center', background: 'rgba(15,30,20,0.95)' }}>
            <h3 style={{ color: '#fff', marginBottom: '15px', fontFamily: 'var(--font-title)' }}>Notification</h3>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.9rem', marginBottom: '25px', lineHeight: '1.5' }}>
              {appAlert.message}
            </p>
            <button 
              onClick={() => {
                const cb = appAlert.onOk;
                setAppAlert(null);
                if (cb) cb();
              }} 
              className="btn-primary"
              style={{ padding: '8px 25px', borderRadius: '8px', border: 'none', background: 'var(--accent-gold)', color: '#fff', fontWeight: '600', cursor: 'pointer' }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

