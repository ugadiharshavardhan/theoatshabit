"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { X, MapPin, Check, ShieldAlert, Navigation } from "lucide-react";
import {
  getCurrentPositionAsync,
  reverseGeocodeCoords,
  encodeMapAddress
} from "../lib/geolocation";

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

let leafletLoadPromise = null;

function loadLeaflet() {
  if (typeof window === "undefined") return Promise.reject(new Error("Map unavailable."));
  if (window.L) return Promise.resolve(window.L);

  if (!leafletLoadPromise) {
    leafletLoadPromise = new Promise((resolve, reject) => {
      if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = LEAFLET_CSS;
        document.head.appendChild(link);
      }

      const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve(window.L));
        existing.addEventListener("error", () => reject(new Error("Failed to load map library.")));
        return;
      }

      const script = document.createElement("script");
      script.src = LEAFLET_JS;
      script.async = true;
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error("Failed to load map library."));
      document.body.appendChild(script);
    });
  }

  return leafletLoadPromise;
}

export default function LocationVerifierModal({ isOpen, onClose, onConfirm }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const geocodeTimerRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [statusText, setStatusText] = useState("Loading map…");
  const [errorMsg, setErrorMsg] = useState("");
  const [locationData, setLocationData] = useState(null);
  const [geocoding, setGeocoding] = useState(false);
  const [bootKey, setBootKey] = useState(0);

  const destroyMap = useCallback(() => {
    if (geocodeTimerRef.current) {
      clearTimeout(geocodeTimerRef.current);
      geocodeTimerRef.current = null;
    }
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markerRef.current = null;
    }
  }, []);

  const scheduleReverseGeocode = useCallback((lat, lng) => {
    if (geocodeTimerRef.current) clearTimeout(geocodeTimerRef.current);
    geocodeTimerRef.current = setTimeout(async () => {
      setGeocoding(true);
      try {
        const data = await reverseGeocodeCoords(lat, lng);
        setLocationData(data);
      } catch {
        setLocationData({
          latitude: lat,
          longitude: lng,
          formattedAddress: `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          mapLink: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
          details: {}
        });
      } finally {
        setGeocoding(false);
      }
    }, 350);
  }, []);

  const movePin = useCallback(
    (lat, lng) => {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      }
      if (mapRef.current && !mapRef.current.getBounds().contains([lat, lng])) {
        mapRef.current.panTo([lat, lng]);
      }
      scheduleReverseGeocode(lat, lng);
    },
    [scheduleReverseGeocode]
  );

  const initMap = useCallback(
    (L, lat, lng) => {
      if (!mapContainerRef.current || mapRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 17,
        zoomControl: true
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);

      const marker = L.marker([lat, lng], { draggable: true }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        scheduleReverseGeocode(pos.lat, pos.lng);
      });

      map.on("click", (e) => {
        marker.setLatLng(e.latlng);
        scheduleReverseGeocode(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      markerRef.current = marker;

      setTimeout(() => map.invalidateSize(), 100);
    },
    [scheduleReverseGeocode]
  );

  useEffect(() => {
    if (!isOpen) {
      destroyMap();
      setLocationData(null);
      setErrorMsg("");
      return;
    }

    let cancelled = false;

    async function bootstrap() {
      setLoading(true);
      setErrorMsg("");
      setStatusText("Allow location access to show your area…");

      try {
        const L = await loadLeaflet();
        const pos = await getCurrentPositionAsync();
        if (cancelled) return;

        setStatusText("Drag the pin or tap the map to mark your exact delivery spot.");
        setLoading(false);

        await new Promise((r) => requestAnimationFrame(r));
        if (cancelled) return;

        initMap(L, pos.latitude, pos.longitude);
        scheduleReverseGeocode(pos.latitude, pos.longitude);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err.message);
          setLoading(false);
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
      destroyMap();
    };
  }, [isOpen, bootKey, destroyMap, initMap, scheduleReverseGeocode]);

  const retryBootstrap = () => setBootKey((k) => k + 1);

  const recenterOnMe = async () => {
    setErrorMsg("");
    if (!mapRef.current) {
      retryBootstrap();
      return;
    }
    try {
      const pos = await getCurrentPositionAsync();
      movePin(pos.latitude, pos.longitude);
      mapRef.current?.setView([pos.latitude, pos.longitude], 17);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="location-modal-overlay" onClick={onClose}>
      <div className="location-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="location-modal-header">
          <h3>
            <MapPin size={20} /> Pin Your Delivery Location
          </h3>
          <button type="button" onClick={onClose} className="location-modal-close" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <p className="location-modal-hint">
          We use your GPS to show your area first. Tap the map or drag the pin to your exact delivery point — text address entry is not allowed.
        </p>

        {loading && (
          <div className="location-modal-loading">
            <div className="spinner" />
            <p>{statusText}</p>
          </div>
        )}

        {errorMsg && !loading && (
          <div className="location-modal-error">
            <ShieldAlert size={32} />
            <p>{errorMsg}</p>
            <button type="button" className="btn-secondary" onClick={retryBootstrap}>
              Retry Location
            </button>
          </div>
        )}

        {!loading && (
          <>
            <div className="location-map-toolbar">
              <button type="button" className="use-current-location-btn" onClick={recenterOnMe}>
                <Navigation size={14} /> Re-center on my GPS
              </button>
            </div>

            <div ref={mapContainerRef} className="location-map-container" />

            {locationData && (
              <div className="location-pin-details">
                <div className="location-coords-row">
                  <span><strong>Lat:</strong> {locationData.latitude.toFixed(6)}</span>
                  <span><strong>Lng:</strong> {locationData.longitude.toFixed(6)}</span>
                </div>
                <p className="location-address-preview">
                  {geocoding ? "Updating address for pin…" : locationData.formattedAddress}
                </p>
                <a
                  href={locationData.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="location-map-link-preview"
                >
                  Preview in Google Maps
                </a>
              </div>
            )}

            <div className="location-modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary location-confirm-btn"
                disabled={!locationData || geocoding}
                onClick={() => {
                  if (!locationData) return;
                  onConfirm(encodeMapAddress(locationData));
                  onClose();
                }}
              >
                <Check size={16} /> Confirm This Location
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
