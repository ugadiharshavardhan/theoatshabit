export const BRAND_LOGO = "/theoh!.jpg";
export const DEFAULT_PRODUCT_IMAGE = "/why_us_premium_oats.png";
export const HERO_FALLBACK_IMAGE = "/why_us_premium_oats.png";

const KNOWN_PUBLIC_IMAGES = new Set([
  BRAND_LOGO,
  "/theoh-admin-logo.png",
  DEFAULT_PRODUCT_IMAGE,
  HERO_FALLBACK_IMAGE,
  "/oatmeal_raisin_cookie.png",
  "/chocolate_chip_cookie.png",
  "/raw_premium_oats.png",
  "/raw_dried_berries.png",
  "/raw_mixed_nuts.png",
  "/raw_organic_honey.png",
  "/raw_almond_milk.png",
  "/upcoming_matcha_oats.png",
  "/upcoming_chia_pudding.png",
  "/upcoming_cold_brew.png"
]);

const IMAGE_ALIASES = {
  "/all_mix_oats.png": "/why_us_premium_oats.png",
  "/fruit_oats.png": "/raw_dried_berries.png",
  "/chocolate_oats.png": "/upcoming_matcha_oats.png",
  "/muesli.png": "/raw_mixed_nuts.png",
  "/plain_oats.png": "/raw_premium_oats.png",
  "/brown_bread.png": "/raw_premium_oats.png",
  "/multi_grain_bread.png": "/raw_mixed_nuts.png",
  "/whole_wheat_bread.png": "/raw_premium_oats.png",
  "/about_oats.png": "/why_us_premium_oats.png",
  "/hero_sushi_bowl.png": "/why_us_premium_oats.png",
  "/wagyu_beef.png": "/why_us_premium_oats.png",
  "/matcha_lava.png": "/upcoming_matcha_oats.png",
  "/upcoming_sushi.png": "/why_us_premium_oats.png",
  "/masala_oats.png": "/why_us_premium_oats.png",
  "/south_indian_upma.png": "/raw_premium_oats.png"
};

function pickFallback(category = "", name = "") {
  const cat = String(category || "").toLowerCase();
  const itemName = String(name || "").toLowerCase();

  if (cat.includes("cookie") || itemName.includes("cookie")) {
    return itemName.includes("oatmeal") || itemName.includes("raisin")
      ? "/oatmeal_raisin_cookie.png"
      : "/chocolate_chip_cookie.png";
  }
  if (itemName.includes("chocolate") || itemName.includes("matcha")) {
    return "/upcoming_matcha_oats.png";
  }
  if (itemName.includes("fruit") || itemName.includes("berry")) {
    return "/raw_dried_berries.png";
  }
  if (itemName.includes("muesli") || itemName.includes("nut") || itemName.includes("mix")) {
    return "/raw_mixed_nuts.png";
  }
  if (itemName.includes("honey")) {
    return "/raw_organic_honey.png";
  }
  if (itemName.includes("milk")) {
    return "/raw_almond_milk.png";
  }
  if (cat.includes("bread")) {
    return "/raw_premium_oats.png";
  }
  if (cat.includes("raw")) {
    return "/raw_premium_oats.png";
  }
  return DEFAULT_PRODUCT_IMAGE;
}

export function resolveProductImage(image, category = "", name = "") {
  if (!image) {
    return pickFallback(category, name);
  }

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  const normalized = image.startsWith("/") ? image : `/${image}`;

  if (IMAGE_ALIASES[normalized]) {
    return IMAGE_ALIASES[normalized];
  }

  if (KNOWN_PUBLIC_IMAGES.has(normalized)) {
    return normalized;
  }

  return pickFallback(category, name);
}

export function resolveBrandLogo(image = BRAND_LOGO) {
  return image || BRAND_LOGO;
}
