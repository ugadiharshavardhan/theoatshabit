import React, { useState, useEffect } from "react";
import { X, Navigation, Check, ShieldAlert } from "lucide-react";
import { getDetailedLocation } from "../lib/geolocation";

export default function LocationVerifierModal({ isOpen, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [locationData, setLocationData] = useState(null);

  const fetchLocation = async () => {
    setLoading(true);
    setErrorMsg("");
    setLocationData(null);
    setStatusText("Initializing GPS...");
    try {
      const data = await getDetailedLocation((progressMsg) => {
        setStatusText(progressMsg);
      });
      setLocationData(data);
      setLoading(false);
    } catch (err) {
      setErrorMsg(err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchLocation();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      style={{ 
        position: "fixed", 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0, 
        backgroundColor: "rgba(0, 0, 0, 0.5)", 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "center", 
        zIndex: 10000, 
        padding: "20px" 
      }} 
      onClick={onClose}
    >
      <div 
        onClick={(e) => e.stopPropagation()} 
        style={{ 
          maxWidth: "550px", 
          width: "90%", 
          padding: "24px", 
          borderRadius: "16px", 
          background: "#ffffff", 
          border: "1px solid rgba(15, 48, 32, 0.1)", 
          color: "#1e1e1e", 
          boxShadow: "0 20px 50px rgba(0,0,0,0.15)",
          maxHeight: "90vh",
          overflowY: "auto"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h3 style={{ margin: 0, fontFamily: "var(--font-title)", fontSize: "1.4rem", color: "#0f3020", display: "flex", alignItems: "center", gap: "10px" }}>
            <Navigation size={20} /> Verify GPS Location
          </h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#666", cursor: "pointer" }}>
            <X size={20} />
          </button>
        </div>

        {loading && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div className="spinner" style={{ margin: "0 auto 15px", border: "3px solid rgba(0,0,0,0.05)", borderTop: "3px solid #0f3020" }}></div>
            <p style={{ color: "#333", fontSize: "0.95rem" }}>{statusText}</p>
          </div>
        )}

        {errorMsg && (
          <div style={{ padding: "20px", background: "rgba(244, 67, 54, 0.05)", border: "1px solid #f44336", borderRadius: "12px", marginBottom: "20px", textAlign: "center" }}>
            <ShieldAlert size={36} color="#f44336" style={{ margin: "0 auto 10px" }} />
            <p style={{ color: "#c62828", fontSize: "0.9rem", margin: "0 0 15px" }}>{errorMsg}</p>
            <button onClick={fetchLocation} className="btn-secondary" style={{ padding: "8px 16px", borderColor: "#f44336", color: "#f44336", background: "transparent", borderRadius: "6px", cursor: "pointer" }}>
              Retry Fetch
            </button>
          </div>
        )}

        {locationData && !loading && (
          <div>
            {/* Map Preview */}
            <div style={{ width: "100%", height: "180px", borderRadius: "12px", overflow: "hidden", marginBottom: "20px", border: "1px solid rgba(0,0,0,0.1)" }}>
              <iframe
                title="Location Map Preview"
                width="100%"
                height="100%"
                frameBorder="0"
                src={`https://maps.google.com/maps?q=${locationData.latitude},${locationData.longitude}&z=15&output=embed`}
                style={{ border: 0 }}
              ></iframe>
            </div>

            {/* Address Details Table */}
            <div style={{ maxHeight: "200px", overflowY: "auto", background: "#f9f9f9", padding: "15px", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.05)", marginBottom: "20px", fontSize: "0.85rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: "8px 15px", lineHeight: "1.5" }}>
                <span style={{ color: "#0f3020", fontWeight: "600" }}>Full Address:</span>
                <span style={{ color: "#333" }}>{locationData.formattedAddress}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>House No:</span>
                <span style={{ color: "#333" }}>{locationData.details.houseNumber || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Street:</span>
                <span style={{ color: "#333" }}>{locationData.details.street || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Area:</span>
                <span style={{ color: "#333" }}>{locationData.details.area || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Landmark:</span>
                <span style={{ color: "#333" }}>{locationData.details.landmark || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>City:</span>
                <span style={{ color: "#333" }}>{locationData.details.city || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>State:</span>
                <span style={{ color: "#333" }}>{locationData.details.state || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Pincode:</span>
                <span style={{ color: "#333" }}>{locationData.details.pincode || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Country:</span>
                <span style={{ color: "#333" }}>{locationData.details.country || "N/A"}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Latitude:</span>
                <span style={{ color: "#333" }}>{locationData.latitude.toFixed(6)}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>Longitude:</span>
                <span style={{ color: "#333" }}>{locationData.longitude.toFixed(6)}</span>

                <span style={{ color: "#0f3020", fontWeight: "600" }}>GPS Accuracy:</span>
                <span style={{ color: "#333" }}>{locationData.accuracy.toFixed(1)} meters</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button 
                type="button" 
                onClick={onClose}
                style={{ padding: "8px 16px", border: "1px solid rgba(0,0,0,0.15)", background: "transparent", color: "#666", borderRadius: "6px", cursor: "pointer", fontSize: "13px" }}
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={() => {
                  onConfirm(`${locationData.formattedAddress} || Map: ${locationData.mapLink}`);
                  onClose();
                }}
                style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 16px", border: "none", background: "#0f3020", color: "#fff", borderRadius: "6px", cursor: "pointer", fontWeight: "600", fontSize: "13px" }}
              >
                <Check size={16} /> Confirm Address
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
