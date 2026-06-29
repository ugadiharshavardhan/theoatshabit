/**
 * Production-grade browser Geolocation and Nominatim Reverse Geocoding utility
 * with accuracy validation, automatic retries, and detailed address mapping.
 */
export async function getDetailedLocation(onProgress) {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      return reject(new Error("Geolocation is not supported by this browser."));
    }

    let attempt = 1;
    const options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    };

    const successCallback = async (position) => {
      const { latitude, longitude, accuracy } = position.coords;
      const timestamp = new Date(position.timestamp).toISOString();

      console.log(`[GeoAttempt ${attempt}] Lat: ${latitude}, Lon: ${longitude}, Accuracy: ${accuracy}m, Time: ${timestamp}`);

      // If accuracy is worse than 50 meters, retry once
      if (accuracy > 50 && attempt === 1) {
        attempt++;
        if (onProgress) onProgress("Trying to get a more accurate GPS location...");
        setTimeout(() => {
          navigator.geolocation.getCurrentPosition(successCallback, errorCallback, options);
        }, 1000);
        return;
      }

      if (onProgress) onProgress("Performing reverse geocoding...");
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`);
        if (!res.ok) throw new Error(`Reverse geocoding failed with status: ${res.status}`);
        const data = await res.json();
        
        console.log(`[GeoSuccess] Address:`, data.display_name);

        const addr = data.address || {};
        const houseNumber = addr.house_number || "";
        const street = addr.road || addr.street || "";
        const area = addr.suburb || addr.neighbourhood || addr.residential || addr.locality || addr.subdivision || "";
        const city = addr.city || addr.town || addr.village || addr.county || "";
        const state = addr.state || "";
        const pincode = addr.postcode || "";
        const country = addr.country || "";
        const landmark = addr.amenity || addr.shop || addr.tourism || addr.historic || addr.leisure || "";

        resolve({
          latitude,
          longitude,
          accuracy,
          timestamp,
          formattedAddress: data.display_name,
          mapLink: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
          details: {
            houseNumber,
            street,
            area,
            landmark,
            city,
            state,
            pincode,
            country
          }
        });
      } catch (err) {
        reject(new Error(`Reverse geocoding failure: ${err.message}`));
      }
    };

    const errorCallback = (error) => {
      console.error(`[GeoError]`, error);
      let errMsg = "Network or GPS error occurred.";
      if (error.code === error.PERMISSION_DENIED) {
        errMsg = "Permission denied. Please allow location access in your browser settings.";
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        errMsg = "GPS position unavailable. Ensure location services are turned on.";
      } else if (error.code === error.TIMEOUT) {
        errMsg = "GPS request timed out. Please try again.";
      }
      reject(new Error(errMsg));
    };

    if (onProgress) onProgress("Requesting browser GPS permission...");
    navigator.geolocation.getCurrentPosition(successCallback, errorCallback, options);
  });
}
