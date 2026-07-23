"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [loginType, setLoginType] = useState<"admin" | "patient">("admin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Admin login state
  const [adminData, setAdminData] = useState({
    email: "",
    otp: "",
  });
  const [adminOtpSent, setAdminOtpSent] = useState(false);
  const [adminOtpSending, setAdminOtpSending] = useState(false);

  // Patient login state
  const [patientData, setPatientData] = useState({
    email: "",
    otp: "",
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);

  const handleSendAdminOTP = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminData.email)) {
      setError("Please enter a valid email address");
      return;
    }

    setError("");
    setAdminOtpSending(true);

    try {
      const response = await fetch("/api/auth/admin/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: adminData.email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP");
      }

      setAdminOtpSent(true);
      
      // Show OTP in dev mode
      if (data.otp) {
        alert(`OTP sent to your email!\n\nFor testing: ${data.otp}\n\n(OTP is shown only in development mode)`);
      } else {
        alert(`OTP sent successfully to ${adminData.email}\nPlease check your email inbox.`);
      }
    } catch (err: any) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setAdminOtpSending(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/admin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "OTP verification failed");
      }

      // Store token
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("userType", "admin");
      localStorage.setItem("adminData", JSON.stringify(data.admin));

      // Redirect to receptionist panel
      router.push("/receptionist");
    } catch (err: any) {
      setError(err.message || "OTP verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientData.email)) {
      setError("Please enter a valid email address");
      return;
    }

    setError("");
    setOtpSending(true);

    try {
      const response = await fetch("/api/auth/patient/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: patientData.email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP");
      }

      setOtpSent(true);
      alert(`OTP sent successfully to ${patientData.email}\nPlease check your email inbox.`);
    } catch (err: any) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setOtpSending(false);
    }
  };

  const handlePatientLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/patient/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patientData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "OTP verification failed");
      }

      // Store token
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("userType", "patient");
      localStorage.setItem("patientEmail", data.email);

      // Redirect to patient dashboard
      router.push("/patient");
    } catch (err: any) {
      setError(err.message || "OTP verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.loginCard}>
        {/* Logo & Header */}
        <div className={styles.header}>
          <Link href="/" className={styles.logo}>
            <div className={styles.logoIcon}>🏥</div>
            <span className={styles.logoText}>Queue Cure</span>
          </Link>
          <h1 className={styles.title}>Welcome Back</h1>
          <p className={styles.subtitle}>Sign in to continue to your dashboard</p>
        </div>

        {/* Login Type Toggle */}
        <div className={styles.toggleContainer}>
          <button
            type="button"
            className={`${styles.toggleBtn} ${loginType === "admin" ? styles.active : ""}`}
            onClick={() => {
              setLoginType("admin");
              setError("");
              setAdminOtpSent(false);
            }}
          >
            Admin Login
          </button>
          <button
            type="button"
            className={`${styles.toggleBtn} ${loginType === "patient" ? styles.active : ""}`}
            onClick={() => {
              setLoginType("patient");
              setError("");
            }}
          >
            Patient Login
          </button>
        </div>

        {error && (
          <div className={styles.errorAlert}>
            {error}
          </div>
        )}

        {/* Admin Login Form */}
        {loginType === "admin" && (
          <form onSubmit={handleAdminLogin} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="admin-email">Admin Email Address</label>
              <div className={styles.mobileInputGroup}>
                <input
                  id="admin-email"
                  type="email"
                  placeholder="admin@example.com"
                  value={adminData.email}
                  onChange={(e) => setAdminData({ ...adminData, email: e.target.value })}
                  required
                  disabled={loading || adminOtpSent}
                />
                {!adminOtpSent && (
                  <button
                    type="button"
                    onClick={handleSendAdminOTP}
                    className={styles.otpBtn}
                    disabled={adminOtpSending || !adminData.email}
                  >
                    {adminOtpSending ? "Sending..." : "Send OTP"}
                  </button>
                )}
              </div>
            </div>

            {adminOtpSent && (
              <>
                <div className={styles.formGroup}>
                  <label htmlFor="admin-otp">Enter OTP</label>
                  <input
                    id="admin-otp"
                    type="text"
                    placeholder="6-digit OTP from email"
                    maxLength={6}
                    value={adminData.otp}
                    onChange={(e) => setAdminData({ ...adminData, otp: e.target.value.replace(/\D/g, "") })}
                    required
                    disabled={loading}
                    autoFocus
                  />
                  <p className={styles.otpHint}>Check your email inbox for the OTP code</p>
                </div>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading ? "Verifying..." : "Verify & Login"}
                </button>

                <button
                  type="button"
                  className={styles.resendBtn}
                  onClick={() => {
                    setAdminOtpSent(false);
                    setAdminData({ ...adminData, otp: "" });
                  }}
                  disabled={loading}
                >
                  Change Email Address
                </button>
              </>
            )}
          </form>
        )}

        {/* Patient Login Form */}
        {loginType === "patient" && (
          <form onSubmit={handlePatientLogin} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="patient-email">Patient Email Address</label>
              <div className={styles.mobileInputGroup}>
                <input
                  id="patient-email"
                  type="email"
                  placeholder="patient@example.com"
                  value={patientData.email}
                  onChange={(e) => setPatientData({ ...patientData, email: e.target.value })}
                  required
                  disabled={loading || otpSent}
                />
                {!otpSent && (
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    className={styles.otpBtn}
                    disabled={otpSending || !patientData.email}
                  >
                    {otpSending ? "Sending..." : "Send OTP"}
                  </button>
                )}
              </div>
            </div>

            {otpSent && (
              <>
                <div className={styles.formGroup}>
                  <label htmlFor="patient-otp">Enter OTP</label>
                  <input
                    id="patient-otp"
                    type="text"
                    placeholder="6-digit OTP from email"
                    maxLength={6}
                    value={patientData.otp}
                    onChange={(e) => setPatientData({ ...patientData, otp: e.target.value.replace(/\D/g, "") })}
                    required
                    disabled={loading}
                    autoFocus
                  />
                  <p className={styles.otpHint}>Check your email inbox for the OTP code</p>
                </div>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading ? "Verifying..." : "Verify & Login"}
                </button>

                <button
                  type="button"
                  className={styles.resendBtn}
                  onClick={() => {
                    setOtpSent(false);
                    setPatientData({ ...patientData, otp: "" });
                  }}
                  disabled={loading}
                >
                  Change Email Address
                </button>
              </>
            )}
          </form>
        )}

        {/* Footer */}
        <div className={styles.footer}>
          <Link href="/" className={styles.backLink}>
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
