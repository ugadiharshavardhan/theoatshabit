export const SIZE_LABELS = ["Small", "Medium", "Large"];

export const DEFAULT_SIZE_LABEL = "Small";

export function stripSizePricesFromDescription(description = "") {
  if (!description) return "";
  return description.split(" || size_prices:")[0].trim();
}

export function extractSizePricesRaw(description = "") {
  if (!description || !description.includes(" || size_prices:")) return "";
  const tail = description.split(" || size_prices:")[1] || "";
  return tail.split(" || sub_category:")[0].trim();
}

export function parseDescriptionParts(description = "") {
  let cleanDescription = description || "";
  let subCategory = "regular";
  let sizePricesRaw = "";

  if (cleanDescription.includes(" || size_prices:")) {
    const [beforeSize, afterSize] = cleanDescription.split(" || size_prices:");
    cleanDescription = beforeSize;
    const sizePart = afterSize || "";
    if (sizePart.includes(" || sub_category:")) {
      const [sizeRaw, subTail] = sizePart.split(" || sub_category:");
      sizePricesRaw = sizeRaw.trim();
      subCategory = subTail.trim();
    } else {
      sizePricesRaw = sizePart.trim();
    }
  }

  if (cleanDescription.includes(" || sub_category:")) {
    const parts = cleanDescription.split(" || sub_category:");
    cleanDescription = parts[0];
    subCategory = parts[1].trim();
  }

  return { cleanDescription, subCategory, sizePricesRaw };
}

export function buildDescriptionWithMeta(description, subCategory, sizePricesRaw) {
  let result = stripSizePricesFromDescription(description || "").trim();
  if (subCategory && subCategory !== "regular") {
    result = `${result} || sub_category:${subCategory}`;
  }
  if (sizePricesRaw && String(sizePricesRaw).trim()) {
    result = `${result} || size_prices:${String(sizePricesRaw).trim()}`;
  }
  return result;
}

export function parseSizePrices(sizePricesRaw, fallbackPrice) {
  const fallback = parseFloat(fallbackPrice);
  const base = Number.isFinite(fallback) ? fallback : 0;

  if (!sizePricesRaw || !String(sizePricesRaw).trim()) {
    return [{ label: SIZE_LABELS[0], price: base }];
  }

  const prices = String(sizePricesRaw)
    .split(",")
    .map((part) => parseFloat(part.trim()))
    .filter((num) => Number.isFinite(num) && num >= 0);

  if (prices.length === 0) {
    return [{ label: SIZE_LABELS[0], price: base }];
  }

  return prices.map((price, index) => ({
    label: SIZE_LABELS[index] || `Size ${index + 1}`,
    price
  }));
}

export function normalizeSizePricesInput(value) {
  return String(value || "")
    .split(",")
    .map((part) => part.trim().replace(/[^\d.]/g, ""))
    .filter(Boolean)
    .join(",");
}

/** Allow comma-separated digits while typing (do not strip trailing commas). */
export function sanitizeSizePricesInput(value) {
  return String(value || "")
    .replace(/[^\d.,\s]/g, "")
    .replace(/\s+/g, "");
}
