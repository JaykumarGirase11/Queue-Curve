"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PatientDashboard from "./dashboard";

export default function PatientPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if patient is logged in
    const token = localStorage.getItem("authToken");
    const userType = localStorage.getItem("userType");

    if (token && userType === "patient") {
      setIsAuthenticated(true);
    } else {
      // Redirect to login
      router.push("/login");
    }
    
    setLoading(false);
  }, [router]);

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fafc"
      }}>
        <p style={{ color: "#64748b" }}>Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <PatientDashboard />;
}
