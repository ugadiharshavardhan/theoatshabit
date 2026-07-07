/** Kitchen hub coordinates (matches main location map embed) */
export const KITCHEN_LAT = 17.385373;
export const KITCHEN_LNG = 78.37296;

const ROUTING_TIMEOUT_MS = 20000;

export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Base fee up to baseKm; each extra km adds extraKmPrice (defaults: 3 km → ₹100, +₹15/km) */
export function calculateDeliveryFee(distanceKm, pricing = {}) {
  const baseKm = pricing.baseKm ?? 3;
  const baseFee = pricing.baseFee ?? 100;
  const extraKmPrice = pricing.extraKmPrice ?? 15;

  if (distanceKm <= baseKm) return baseFee;
  const extraKm = Math.ceil(distanceKm - baseKm);
  return baseFee + extraKm * extraKmPrice;
}

/** Extract destination lat/lng ONLY from the Google Maps link in the address */
export function parseCoordsFromMapLink(address) {
  if (!address || !address.includes(" || Map: ")) return null;

  const mapUrl = address.split(" || Map: ")[1]?.split(" || ")[0]?.trim();
  if (!mapUrl) return null;

  const dec = String.raw`-?\d+(?:\.\d+)?`;

  let match = mapUrl.match(new RegExp(`[?&]query=(${dec})[,%2C\\s]+(${dec})`, "i"));
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  match = mapUrl.match(new RegExp(`[?&]q=(${dec})[,%2C\\s]+(${dec})`, "i"));
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  match = mapUrl.match(new RegExp(`@(${dec})\\s*,\\s*(${dec})`));
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  match = mapUrl.match(new RegExp(`!3d(${dec})!4d(${dec})`));
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  return null;
}

/** @deprecated Use parseCoordsFromMapLink — kept for display helpers only */
export function parseCoordsFromDeliveryAddress(address) {
  return parseCoordsFromMapLink(address);
}

export function isTakeawayAddress(address) {
  if (!address) return false;
  const lower = address.toLowerCase();
  return lower.startsWith("takeaway") || lower.includes("pickup:");
}

export function hasMapLinkInAddress(address) {
  return Boolean(address && address.includes(" || Map: ") && parseCoordsFromMapLink(address));
}

async function fetchWithTimeout(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(ROUTING_TIMEOUT_MS) });
}

/** Google Routes API — two-wheeler (matches Google Maps bike/scooter distance in India) */
async function getGoogleTwoWheelerDistanceKm(fromLat, fromLng, toLat, toLng) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;

  try {
    const res = await fetchWithTimeout("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "routes.distanceMeters"
      },
      body: JSON.stringify({
        origin: {
          location: { latLng: { latitude: fromLat, longitude: fromLng } }
        },
        destination: {
          location: { latLng: { latitude: toLat, longitude: toLng } }
        },
        travelMode: "TWO_WHEELER",
        routingPreference: "TRAFFIC_UNAWARE",
        computeAlternativeRoutes: false
      })
    });

    if (!res.ok) return null;
    const data = await res.json();
    const meters = data.routes?.[0]?.distanceMeters;
    if (meters == null) return null;
    return meters / 1000;
  } catch {
    return null;
  }
}

/** Google Distance Matrix — bicycling fallback when Routes API unavailable */
async function getGoogleBicycleDistanceKm(fromLat, fromLng, toLat, toLng) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;

  try {
    const url = new URL("https://maps.googleapis.com/maps/api/distancematrix/json");
    url.searchParams.set("origins", `${fromLat},${fromLng}`);
    url.searchParams.set("destinations", `${toLat},${toLng}`);
    url.searchParams.set("mode", "bicycling");
    url.searchParams.set("key", key);

    const res = await fetchWithTimeout(url.toString());
    if (!res.ok) return null;

    const data = await res.json();
    const element = data.rows?.[0]?.elements?.[0];
    if (element?.status !== "OK" || element.distance?.value == null) return null;

    return element.distance.value / 1000;
  } catch {
    return null;
  }
}

async function getOsrmBikeDistanceKm(fromLat, fromLng, toLat, toLng) {
  try {
    const url = `https://router.project-osrm.org/route/v1/bike/${fromLng},${fromLat};${toLng},${toLat}?overview=false`;
    const res = await fetchWithTimeout(url, {
      headers: { "User-Agent": "TheOH-Reserve/1.0" }
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.code !== "Ok" || !data.routes?.[0]?.distance) return null;
    return data.routes[0].distance / 1000;
  } catch {
    return null;
  }
}

async function getValhallaBikeDistanceKm(fromLat, fromLng, toLat, toLng) {
  try {
    const res = await fetchWithTimeout("https://valhalla1.openstreetmap.de/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locations: [
          { lat: fromLat, lon: fromLng },
          { lat: toLat, lon: toLng }
        ],
        costing: "bicycle",
        units: "kilometers"
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.error || data.trip?.summary?.length == null) return null;
    return data.trip.summary.length;
  } catch {
    return null;
  }
}

/**
 * Shortest bike route distance from kitchen to destination.
 * Prefers Google two-wheeler (matches Google Maps), then shortest OSM bike route.
 */
export async function getBikeDistanceKm(fromLat, fromLng, toLat, toLng) {
  const googleTwoWheeler = await getGoogleTwoWheelerDistanceKm(fromLat, fromLng, toLat, toLng);
  if (googleTwoWheeler != null) return googleTwoWheeler;

  const googleBicycle = await getGoogleBicycleDistanceKm(fromLat, fromLng, toLat, toLng);
  if (googleBicycle != null) return googleBicycle;

  const [osrmResult, valhallaResult] = await Promise.allSettled([
    getOsrmBikeDistanceKm(fromLat, fromLng, toLat, toLng),
    getValhallaBikeDistanceKm(fromLat, fromLng, toLat, toLng)
  ]);

  const candidates = [];
  if (osrmResult.status === "fulfilled" && osrmResult.value != null) {
    candidates.push(osrmResult.value);
  }
  if (valhallaResult.status === "fulfilled" && valhallaResult.value != null) {
    candidates.push(valhallaResult.value);
  }

  if (candidates.length === 0) return null;
  return Math.min(...candidates);
}

export async function getDeliveryFeeFromCoordsAsync(lat, lng, pricing = {}) {
  const distanceKm = await getBikeDistanceKm(KITCHEN_LAT, KITCHEN_LNG, lat, lng);
  const baseFee = pricing.baseFee ?? 100;

  if (distanceKm == null) {
    return {
      distanceKm: null,
      deliveryFee: baseFee,
      distanceMethod: "unknown"
    };
  }

  return {
    distanceKm: Math.round(distanceKm * 100) / 100,
    deliveryFee: calculateDeliveryFee(distanceKm, pricing),
    distanceMethod: "bike"
  };
}

/** Resolve destination ONLY from the Google Maps link embedded in the address */
export async function resolveDeliveryCoords(address) {
  const parsed = parseCoordsFromMapLink(address);
  if (parsed) {
    return { ...parsed, source: "map_link" };
  }
  return null;
}

export async function geocodeAddressText(addressText) {
  const clean = addressText.split(" || Map:")[0].trim();
  if (!clean) return null;

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(clean)}&limit=1`,
    { headers: { "User-Agent": "TheOH-Reserve/1.0" } }
  );

  if (!res.ok) return null;
  const data = await res.json();
  if (!data || data.length === 0) return null;

  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon)
  };
}

/** Google Maps embed showing route from kitchen to customer map-link point */
export function getDeliveryRouteMapEmbedUrl(address) {
  const dest = parseCoordsFromMapLink(address);
  if (!dest) return null;
  return `https://maps.google.com/maps?saddr=${KITCHEN_LAT},${KITCHEN_LNG}&daddr=${dest.lat},${dest.lng}&hl=en&z=13&output=embed`;
}

export function getDeliveryRouteMapLink(address) {
  const dest = parseCoordsFromMapLink(address);
  if (!dest) return null;
  return `https://www.google.com/maps/dir/?api=1&origin=${KITCHEN_LAT},${KITCHEN_LNG}&destination=${dest.lat},${dest.lng}`;
}
