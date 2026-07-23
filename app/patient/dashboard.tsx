"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./patient.module.css";

interface PatientData {
  id: string;
  tokenNumber: number;
  name: string;
  age: number;
  location: string;
  mobile: string;
  patientsAhead: number;
  estimatedMinutes: number;
  estimatedTime: string;
  createdAt: string;
}

export default function PatientDashboard() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");

  // Check if mobile is stored
  useEffect(() => {
    const storedMobile = localStorage.getItem("patientMobile");
    if (storedMobile) {
      setMobile(storedMobile);
      loadPatientData(storedMobile);
    }

    // Request notification permission
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
      if (Notification.permission === "default") {
        Notification.requestPermission().then((permission) => {
          setNotificationPermission(permission);
        });
      }
    }
  }, []);

  // Load patient data
  const loadPatientData = async (mobileNumber: string) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/patients/my-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: mobileNumber }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load token");
      }

      setPatientData(data.patient);
      localStorage.setItem("patientMobile", mobileNumber);

      // Check if notification should be sent
      checkAndSendNotification(data.patient);
    } catch (err: any) {
      setError(err.message || "Failed to load your token");
      setPatientData(null);
    } finally {
      setLoading(false);
    }
  };

  // Check and send notification
  const checkAndSendNotification = useCallback((patient: PatientData) => {
    // Send notification if 15 minutes or less remaining
    if (patient.estimatedMinutes <= 15 && patient.patientsAhead <= 3) {
      sendNotification(patient);
      vibratePhone();
    }
  }, []);

  // Send browser notification
  const sendNotification = (patient: PatientData) => {
    if ("Notification" in window && Notification.permission === "granted") {
      const notification = new Notification("Queue Cure - Your Turn is Near!", {
        body: `Token #${patient.tokenNumber} - ${patient.patientsAhead} patients ahead\n\nसर, आपकी बारी आने वाली है! कृपया तैयार रहें।`,
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: "queue-cure-notification",
        requireInteraction: true,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  };

  // Vibrate phone
  const vibratePhone = () => {
    if ("vibrate" in navigator) {
      // Vibrate pattern: vibrate 200ms, pause 100ms, repeat 3 times
      navigator.vibrate([200, 100, 200, 100, 200]);
    }
  };

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (patientData && mobile) {
      const interval = setInterval(() => {
        loadPatientData(mobile);
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [patientData, mobile]);

  // Cancel appointment
  const handleCancel = async () => {
    if (!patientData) return;

    const confirmCancel = confirm(
      "Are you sure you want to cancel your appointment?\n\nक्या आप अपनी appointment cancel करना चाहते हैं?"
    );

    if (!confirmCancel) return;

    try {
      const response = await fetch("/api/patients/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patientData.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to cancel");
      }

      alert("✅ Appointment cancelled successfully!\n\nआपकी appointment cancel हो गई है।");
      localStorage.removeItem("patientMobile");
      setPatientData(null);
      setMobile("");
    } catch (err: any) {
      alert("❌ " + (err.message || "Failed to cancel appointment"));
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("patientMobile");
    localStorage.removeItem("authToken");
    router.push("/login");
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header} style={{ background: "linear-gradient(135deg, #1e40af, #0891b2)", padding: "20px 32px" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <Link href="/" style={{ fontSize: "24px", fontWeight: "700", color: "white", textDecoration: "none" }}>
              🏥 Queue Cure
            </Link>
            <p style={{ color: "rgba(255,255,255,0.9)", fontSize: "14px", marginTop: "4px" }}>Patient Dashboard</p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              padding: "10px 20px",
              background: "rgba(255,255,255,0.2)",
              border: "1px solid rgba(255,255,255,0.3)",
              borderRadius: "8px",
              color: "white",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "600"
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <main style={{ maxWidth: "800px", margin: "40px auto", padding: "0 20px" }}>
        {!patientData ? (
          <div style={{
            background: "white",
            borderRadius: "16px",
            padding: "40px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            textAlign: "center"
          }}>
            <h2 style={{ fontSize: "24px", marginBottom: "8px", color: "#0f172a" }}>Check Your Token Status</h2>
            <p style={{ color: "#64748b", marginBottom: "24px" }}>Enter your mobile number to view your queue position</p>

            {error && (
              <div style={{
                padding: "12px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                color: "#dc2626",
                fontSize: "14px",
                marginBottom: "20px"
              }}>
                {error}
              </div>
            )}

            <input
              type="tel"
              placeholder="Enter your mobile number"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              style={{
                width: "100%",
                padding: "14px",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                fontSize: "16px",
                marginBottom: "16px"
              }}
            />

            <button
              onClick={() => loadPatientData(mobile)}
              disabled={mobile.length !== 10 || loading}
              style={{
                width: "100%",
                padding: "14px",
                background: "linear-gradient(135deg, #1e40af, #0891b2)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "16px",
                fontWeight: "600",
                cursor: mobile.length === 10 ? "pointer" : "not-allowed",
                opacity: mobile.length === 10 ? 1 : 0.5
              }}
            >
              {loading ? "Loading..." : "Check Status"}
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "20px" }}>
            {/* Token Info Card */}
            <div style={{
              background: "linear-gradient(135deg, #1e40af, #0891b2)",
              borderRadius: "16px",
              padding: "32px",
              color: "white",
              textAlign: "center"
            }}>
              <p style={{ fontSize: "14px", opacity: 0.9, marginBottom: "8px" }}>Your Token Number</p>
              <h1 style={{ fontSize: "64px", fontWeight: "700", margin: "0" }}>#{patientData.tokenNumber}</h1>
              <p style={{ fontSize: "16px", marginTop: "12px" }}>{patientData.name}</p>
            </div>

            {/* Queue Position */}
            <div style={{
              background: "white",
              borderRadius: "16px",
              padding: "24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
            }}>
              <h3 style={{ fontSize: "18px", marginBottom: "16px", color: "#0f172a" }}>Queue Position</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div style={{ padding: "16px", background: "#fef3c7", borderRadius: "12px" }}>
                  <p style={{ fontSize: "13px", color: "#92400e", marginBottom: "4px" }}>Patients Ahead</p>
                  <p style={{ fontSize: "32px", fontWeight: "700", color: "#92400e", margin: "0" }}>
                    {patientData.patientsAhead}
                  </p>
                </div>
                <div style={{ padding: "16px", background: "#dbeafe", borderRadius: "12px" }}>
                  <p style={{ fontSize: "13px", color: "#1e40af", marginBottom: "4px" }}>Estimated Time</p>
                  <p style={{ fontSize: "32px", fontWeight: "700", color: "#1e40af", margin: "0" }}>
                    {patientData.estimatedMinutes}m
                  </p>
                </div>
              </div>
              <p style={{ fontSize: "14px", color: "#64748b", marginTop: "16px", textAlign: "center" }}>
                Approximate time: {formatTime(patientData.estimatedTime)}
              </p>
            </div>

            {/* Patient Details */}
            <div style={{
              background: "white",
              borderRadius: "16px",
              padding: "24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
            }}>
              <h3 style={{ fontSize: "18px", marginBottom: "16px", color: "#0f172a" }}>Your Details</h3>
              <div style={{ display: "grid", gap: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                  <span style={{ color: "#64748b" }}>Age</span>
                  <strong style={{ color: "#0f172a" }}>{patientData.age} years</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                  <span style={{ color: "#64748b" }}>Location</span>
                  <strong style={{ color: "#0f172a" }}>{patientData.location}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                  <span style={{ color: "#64748b" }}>Mobile</span>
                  <strong style={{ color: "#0f172a" }}>{patientData.mobile}</strong>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: "grid", gap: "12px" }}>
              <button
                onClick={handleCancel}
                style={{
                  width: "100%",
                  padding: "14px",
                  background: "white",
                  border: "1px solid #fecaca",
                  borderRadius: "8px",
                  color: "#dc2626",
                  fontSize: "16px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Cancel Appointment
              </button>
              
              <p style={{ fontSize: "13px", color: "#64748b", textAlign: "center", margin: "8px 0" }}>
                Auto-refreshing every 10 seconds • Notifications enabled
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
