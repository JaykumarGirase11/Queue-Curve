"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import styles from "./receptionist.module.css";

interface Patient {
  _id: string;
  tokenNumber: number;
  name: string;
  age: number;
  location: string;
  mobile: string;
  status: "waiting" | "completed" | "cancelled";
  createdAt: string;
  completedAt?: string;
}

export default function ReceptionistPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"waiting" | "completed">("waiting");
  const [formData, setFormData] = useState({ name: "", age: "", location: "", mobile: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [consultationTime, setConsultationTime] = useState(10);
  const [showSettings, setShowSettings] = useState(false);
  const [remainingTime, setRemainingTime] = useState<number | null>(null);
  const [activePage, setActivePage] = useState("queue");
  const timerPatientIdRef = useRef<string | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);
  const autoCompleteRef = useRef<NodeJS.Timeout | null>(null);

  const loadPatients = async () => {
    try {
      const response = await fetch("/api/patients/list");
      const data = await response.json();
      if (data.success) setPatients(data.patients);
    } catch (err) {
      console.error("Failed to load patients:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
    const interval = setInterval(loadPatients, 5000);
    return () => clearInterval(interval);
  }, []);

  const waitingPatients = patients.filter((p) => p.status === "waiting").sort((a, b) => a.tokenNumber - b.tokenNumber);
  const completedPatients = patients.filter((p) => p.status === "completed").sort((a, b) => b.tokenNumber - a.tokenNumber);
  const nowServingPatient = waitingPatients[0] ?? null;

  useEffect(() => {
    if (!nowServingPatient) {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (autoCompleteRef.current) clearTimeout(autoCompleteRef.current);
      timerPatientIdRef.current = null;
      setRemainingTime(null);
      return;
    }
    if (timerPatientIdRef.current === nowServingPatient._id) return;
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (autoCompleteRef.current) clearTimeout(autoCompleteRef.current);
    timerPatientIdRef.current = nowServingPatient._id;
    const timeInMs = consultationTime * 60 * 1000;
    const startTime = Date.now();
    setRemainingTime(consultationTime * 60);
    countdownRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, Math.floor((timeInMs - elapsed) / 1000));
      setRemainingTime(remaining);
      if (remaining === 0 && countdownRef.current) clearInterval(countdownRef.current);
    }, 1000);
    autoCompleteRef.current = setTimeout(async () => {
      try {
        await fetch("/api/patients/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientId: nowServingPatient._id }) });
        showSuccessToast(`${nowServingPatient.name} auto-completed (${consultationTime} min)`);
        timerPatientIdRef.current = null;
        await loadPatients();
      } catch (err) {
        console.error("Auto-complete failed:", err);
      }
    }, timeInMs);
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (autoCompleteRef.current) clearTimeout(autoCompleteRef.current);
    };
  }, [nowServingPatient?._id, consultationTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/patients/add", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formData) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to add patient");
      setPatients((prev) => [...prev, data.patient]);
      setFormData({ name: "", age: "", location: "", mobile: "", email: "" });
      setSubmitting(false);
      showSuccessToast(`Token #${data.patient.tokenNumber} issued successfully`);
      setTimeout(() => loadPatients(), 100);
    } catch (err: any) {
      setError(err.message || "Failed to add patient");
      setSubmitting(false);
    }
  };

  const handleComplete = async (patientId: string, patientName: string) => {
    try {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (autoCompleteRef.current) clearTimeout(autoCompleteRef.current);
      timerPatientIdRef.current = null;
      setRemainingTime(null);
      setPatients((prev) => prev.map((p) => p._id === patientId ? { ...p, status: "completed" as const, completedAt: new Date().toISOString() } : p));
      const response = await fetch("/api/patients/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientId }) });
      if (!response.ok) { await loadPatients(); throw new Error("Failed to complete patient"); }
      showSuccessToast(`${patientName} completed successfully`);
      await loadPatients();
    } catch (err: any) {
      setError(err.message || "Failed to complete patient");
    }
  };

  const showSuccessToast = (message: string) => {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `position: fixed; top: 24px; right: 24px; background: #27ae60; color: white; padding: 14px 24px; border-radius: 6px; font-size: 14px; font-weight: 500; z-index: 10000; box-shadow: 0 4px 16px rgba(0,0,0,0.2);`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = "0"; toast.style.transition = "opacity 0.3s"; setTimeout(() => { if (document.body.contains(toast)) document.body.removeChild(toast); }, 300); }, 2500);
  };

  const handleExport = async () => {
    try {
      const response = await fetch("/api/patients/export");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `queue-cure-patients-${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      showSuccessToast("Excel exported successfully!");
    } catch { alert("Failed to export data"); }
  };

  const formatTime = (seconds: number) => { const m = Math.floor(seconds / 60); const s = String(seconds % 60).padStart(2, "0"); return `${m}:${s}`; };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerLeft}>
            <Link href="/" className={styles.logo}><span style={{ fontSize: "28px" }}>🏥</span><span style={{ fontSize: "22px", fontWeight: "700", color: "#0f172a" }}>Queue<span style={{ color: "#1e40af" }}>Cure</span></span></Link>
            <div className={styles.headerDivider} />
            <h1 className={styles.pageTitle}>Receptionist Panel</h1>
          </div>
          <div className={styles.headerRight}>
            <button onClick={() => setShowSettings(!showSettings)} className="btn btn-ghost btn-sm" style={{ marginRight: "12px" }}>⚙️ Timer: {consultationTime}min</button>
            <button onClick={handleExport} className="btn btn-primary btn-sm" style={{ marginRight: "12px" }}>📥 Export Excel</button>
            <Link href="/patient" className="btn btn-ghost btn-sm">Patient View</Link>
            <Link href="/" className="btn btn-ghost btn-sm">Logout</Link>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        {/* LEFT SIDEBAR NAVIGATION */}
        <div className={styles.sidebar}>
          <div className={styles.sidebarInner}>
            <button
              className={`${styles.sidebarItem} ${activePage === "queue" ? styles.sidebarItemActive : ""}`}
              onClick={() => setActivePage("queue")}
            >
              <span style={{ fontSize: "20px" }}>📋</span>
              <span>Queue Management</span>
            </button>
            <button
              className={`${styles.sidebarItem} ${activePage === "records" ? styles.sidebarItemActive : ""}`}
              onClick={() => setActivePage("records")}
            >
              <span style={{ fontSize: "20px" }}>📄</span>
              <span>Patient Records</span>
            </button>
            <button
              className={`${styles.sidebarItem} ${activePage === "timeline" ? styles.sidebarItemActive : ""}`}
              onClick={() => setActivePage("timeline")}
            >
              <span style={{ fontSize: "20px" }}>📅</span>
              <span>Timeline</span>
            </button>
            <button
              className={`${styles.sidebarItem} ${activePage === "analytics" ? styles.sidebarItemActive : ""}`}
              onClick={() => setActivePage("analytics")}
            >
              <span style={{ fontSize: "20px" }}>📊</span>
              <span>Analytics</span>
            </button>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className={styles.contentArea}>
          {showSettings && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} onClick={() => setShowSettings(false)}>
              <div className="glass-card-static" style={{ maxWidth: "400px", width: "90%", padding: "24px" }} onClick={(e) => e.stopPropagation()}>
                <h2 style={{ marginBottom: "20px", fontSize: "20px", fontWeight: "600" }}>⏱️ Timer Settings</h2>
                <div className="input-group">
                  <label className="input-label" style={{ color: "#64748b" }}>Auto-complete Time (minutes)</label>
                  <input type="number" className="input" min="1" max="60" value={consultationTime} onChange={(e) => setConsultationTime(parseInt(e.target.value) || 10)} style={{ color: "#0f172a", background: "#fff", border: "1px solid #e2e8f0" }} />
                  <p style={{ fontSize: "13px", color: "#64748b", marginTop: "8px" }}>Patient auto-completes after {consultationTime} minutes</p>
                </div>
                <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
                  <button className="btn btn-primary" onClick={() => { showSuccessToast(`Timer set to ${consultationTime} minutes`); setShowSettings(false); }} style={{ flex: 1 }}>Save</button>
                  <button className="btn btn-ghost" onClick={() => setShowSettings(false)} style={{ flex: 1 }}>Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* QUEUE MANAGEMENT PAGE */}
          {activePage === "queue" && (
            <>
              <div className={styles.leftPanel}>
                {nowServingPatient && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: "20px", background: "linear-gradient(135deg, #1e3a5f 0%, #1e40af 100%)", borderRadius: "12px", marginBottom: "20px", boxShadow: "0 4px 12px rgba(30,64,175,0.3)" }}>
                    <div style={{ fontSize: "12px", fontWeight: "600", color: "#93c5fd", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "12px" }}>🟢 Now Serving</div>
                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                      <div style={{ width: "56px", height: "56px", background: "rgba(255,255,255,0.15)", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", fontWeight: "700", color: "#fff" }}>#{nowServingPatient.tokenNumber}</div>
                      <div style={{ flex: 1 }}><div style={{ fontSize: "18px", fontWeight: "600", color: "#fff" }}>{nowServingPatient.name}</div><div style={{ fontSize: "14px", color: "#93c5fd", marginTop: "4px" }}>Age: {nowServingPatient.age} · {nowServingPatient.location}</div></div>
                    </div>
                    {remainingTime !== null && (
                      <div style={{ marginTop: "16px", padding: "12px 16px", background: "rgba(0,0,0,0.2)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "14px", color: "#93c5fd" }}>Auto-complete in</span>
                        <span style={{ fontSize: "24px", fontWeight: "700", color: remainingTime < 60 ? "#fca5a5" : "#fff", fontFamily: "monospace" }}>{formatTime(remainingTime)}</span>
                      </div>
                    )}
                    <button className="btn btn-success btn-sm" onClick={() => handleComplete(nowServingPatient._id, nowServingPatient.name)} style={{ width: "100%", marginTop: "16px", fontWeight: "600" }}>✅ Complete</button>
                  </motion.div>
                )}
                <motion.div className={`glass-card-static ${styles.actionCard}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                  <div className={styles.cardHeader}><h2 className={styles.cardTitle}>Add New Patient</h2></div>
                  {error && <div style={{ padding: "12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", color: "#dc2626", fontSize: "14px", marginBottom: "16px" }}>{error}</div>}
                  <form onSubmit={handleSubmit} className={styles.addForm}>
                    <div className="input-group"><label className="input-label" style={{ color: "#64748b" }}>Patient Name *</label><input type="text" className="input" placeholder="Enter full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required disabled={submitting} style={{ color: "#0f172a", background: "#fff", border: "1px solid #e2e8f0" }} /></div>
                    <div className="input-group"><label className="input-label" style={{ color: "#64748b" }}>Age *</label><input type="number" className="input" placeholder="Enter age" min="1" max="150" value={formData.age} onChange={(e) => setFormData({ ...formData, age: e.target.value })} required disabled={submitting} style={{ color: "#0f172a", background: "#fff", border: "1px solid #e2e8f0" }} /></div>
                    <div className="input-group"><label className="input-label" style={{ color: "#64748b" }}>Location *</label><input type="text" className="input" placeholder="City/Area" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required disabled={submitting} style={{ color: "#0f172a", background: "#fff", border: "1px solid #e2e8f0" }} /></div>
                    <div className="input-group"><label className="input-label" style={{ color: "#64748b" }}>Mobile Number *</label><input type="tel" className="input" placeholder="10-digit mobile number" maxLength={10} value={formData.mobile} onChange={(e) => setFormData({ ...formData, mobile: e.target.value.replace(/\D/g, "") })} required disabled={submitting} style={{ color: "#0f172a", background: "#fff", border: "1px solid #e2e8f0" }} /></div>
                    <div className="input-group"><label className="input-label" style={{ color: "#64748b" }}>Email Address *</label><input type="email" className="input" placeholder="patient@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required disabled={submitting} style={{ color: "#0f172a", background: "#fff", border: "1px solid #e2e8f0" }} /></div>
                    <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: "100%" }}>{submitting ? "Adding..." : "Issue Token"}</button>
                  </form>
                </motion.div>
                <motion.div className={`glass-card-static ${styles.actionCard}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                  <div className={styles.cardHeader}><h2 className={styles.cardTitle}>Queue Statistics</h2></div>
                  <div style={{ display: "grid", gap: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}><span style={{ color: "#64748b", fontSize: "14px" }}>Total Patients</span><strong style={{ color: "#0f172a", fontSize: "18px" }}>{patients.length}</strong></div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px", background: "#fef3c7", borderRadius: "8px" }}><span style={{ color: "#92400e", fontSize: "14px" }}>Waiting</span><strong style={{ color: "#92400e", fontSize: "18px" }}>{waitingPatients.length}</strong></div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px", background: "#dcfce7", borderRadius: "8px" }}><span style={{ color: "#166534", fontSize: "14px" }}>Completed</span><strong style={{ color: "#166534", fontSize: "18px" }}>{completedPatients.length}</strong></div>
                  </div>
                </motion.div>
              </div>
              <div className={styles.rightPanel}>
                <div className={styles.tabs}>
                  <button className={`${styles.tab} ${activeTab === "waiting" ? styles.tabActive : ""}`} onClick={() => setActiveTab("waiting")}>Waiting ({waitingPatients.length})</button>
                  <button className={`${styles.tab} ${activeTab === "completed" ? styles.tabActive : ""}`} onClick={() => setActiveTab("completed")}>Completed ({completedPatients.length})</button>
                </div>
                <div className={styles.patientList}>
                  {loading ? <div style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>Loading patients...</div> : (
                    <AnimatePresence mode="popLayout">
                      {activeTab === "waiting" && waitingPatients.length === 0 && <motion.div className={styles.emptyState} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><span style={{ fontSize: "48px", marginBottom: "16px" }}>📋</span><p style={{ fontSize: "16px", color: "#64748b", marginBottom: "8px" }}>No patients waiting</p><p style={{ fontSize: "14px", color: "#94a3b8" }}>Add a patient using the form</p></motion.div>}
                      {activeTab === "waiting" && waitingPatients.map((patient, index) => (
                        <motion.div key={patient._id} className={styles.patientCard} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -100 }} layout>
                          <div className={styles.patientLeft}>
                            <div className="token-badge">#{patient.tokenNumber}</div>
                            <div className={styles.patientInfo}>
                              <div className={styles.patientName}>{patient.name}</div>
                              <div className={styles.patientMeta}>
                                <span style={{ fontSize: "13px", color: "#64748b" }}>Age: {patient.age} • {patient.location}</span>
                                <span style={{ fontSize: "13px", color: "#64748b" }}>📱 {patient.mobile}</span>
                                {index === 0 && <span style={{ padding: "4px 12px", background: "#dcfce7", color: "#166534", borderRadius: "12px", fontSize: "12px", fontWeight: "600" }}>Now Serving</span>}
                              </div>
                            </div>
                          </div>
                          <div className={styles.patientActions}>{index === 0 ? <button className="btn btn-success btn-sm" onClick={() => handleComplete(patient._id, patient.name)} style={{ fontWeight: "600" }}>Complete</button> : <span style={{ fontSize: "13px", color: "#94a3b8" }}>Position: {index + 1}</span>}</div>
                        </motion.div>
                      ))}
                      {activeTab === "completed" && completedPatients.length === 0 && <motion.div className={styles.emptyState} initial={{ opacity: 0 }} animate={{ opacity: 1 }}><span style={{ fontSize: "48px", marginBottom: "16px" }}>✅</span><p style={{ fontSize: "16px", color: "#64748b" }}>No completed consultations</p></motion.div>}
                      {activeTab === "completed" && completedPatients.map((patient) => (
                        <motion.div key={patient._id} className={`${styles.patientCard} ${styles.patientCompleted}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} layout>
                          <div className={styles.patientLeft}>
                            <div className="token-badge" style={{ opacity: 0.6 }}>#{patient.tokenNumber}</div>
                            <div className={styles.patientInfo}>
                              <div className={styles.patientName}>{patient.name}</div>
                              <div className={styles.patientMeta}>
                                <span style={{ fontSize: "13px", color: "#64748b" }}>Age: {patient.age} • {patient.location}</span>
                                <span style={{ fontSize: "13px", color: "#64748b" }}>📱 {patient.mobile}</span>
                                <span className="status-badge status-completed">Completed</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </>
          )}

          {/* PATIENT RECORDS PAGE */}
          {activePage === "records" && (
            <div style={{ gridColumn: "1 / -1", padding: "24px" }}>
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "24px", fontWeight: "600", color: "#0f172a", marginBottom: "8px" }}>📄 Patient Records</h2>
                <p style={{ color: "#64748b", fontSize: "14px" }}>Complete list of all patients</p>
              </div>

              <div className={styles.rightPanel}>
                <div className={styles.tabs}>
                  <button className={`${styles.tab} ${styles.tabActive}`}>All Patients ({patients.length})</button>
                </div>

                <div className={styles.patientList}>
                  {loading ? (
                    <div style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>Loading...</div>
                  ) : patients.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "60px" }}>
                      <span style={{ fontSize: "48px", display: "block", marginBottom: "16px" }}>📋</span>
                      <p style={{ color: "#64748b", fontSize: "16px" }}>No patient records found</p>
                    </div>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      {patients.sort((a, b) => b.tokenNumber - a.tokenNumber).map((patient) => (
                        <motion.div key={patient._id} className={styles.patientCard} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} layout>
                          <div className={styles.patientLeft}>
                            <div className="token-badge" style={patient.status === "completed" ? { opacity: 0.6 } : {}}>#{patient.tokenNumber}</div>
                            <div className={styles.patientInfo}>
                              <div className={styles.patientName}>{patient.name}</div>
                              <div className={styles.patientMeta}>
                                <span style={{ fontSize: "13px", color: "#64748b" }}>Age: {patient.age} · {patient.location}</span>
                                <span style={{ fontSize: "13px", color: "#64748b" }}>📱 {patient.mobile}</span>
                                {patient.status === "waiting" && <span className="status-badge status-waiting">Waiting</span>}
                                {patient.status === "completed" && <span className="status-badge status-completed">Completed</span>}
                              </div>
                            </div>
                          </div>
                          <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                            {new Date(patient.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TIMELINE PAGE */}
          {activePage === "timeline" && (
            <div style={{ gridColumn: "1 / -1", padding: "24px" }}>
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "24px", fontWeight: "600", color: "#0f172a", marginBottom: "8px" }}>📅 Timeline</h2>
                <p style={{ color: "#64748b", fontSize: "14px" }}>Patient consultation timeline - {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>

              <div style={{ background: "#fff", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
                <div style={{ display: "grid", gap: "20px" }}>
                  {patients.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "60px" }}>
                      <span style={{ fontSize: "48px", display: "block", marginBottom: "16px" }}>📅</span>
                      <p style={{ color: "#64748b", fontSize: "16px" }}>No consultations today</p>
                    </div>
                  ) : (
                    <>
                      <h3 style={{ fontSize: "16px", fontWeight: "600", color: "#0f172a", marginBottom: "12px" }}>Today's Consultations ({patients.length})</h3>
                      {patients.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((patient, index) => (
                        <div key={patient._id} style={{ display: "flex", gap: "16px", paddingBottom: "20px", borderBottom: index !== patients.length - 1 ? "1px solid #e2e8f0" : "none" }}>
                          <div style={{ width: "4px", background: patient.status === "completed" ? "#22c55e" : "#fbbf24", borderRadius: "4px" }}></div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "8px" }}>
                              <div>
                                <div style={{ fontSize: "15px", fontWeight: "600", color: "#0f172a", marginBottom: "4px" }}>Token #{patient.tokenNumber} - {patient.name}</div>
                                <div style={{ fontSize: "13px", color: "#64748b" }}>Age: {patient.age} · {patient.location} · 📱 {patient.mobile}</div>
                              </div>
                              {patient.status === "waiting" && <span className="status-badge status-waiting">Waiting</span>}
                              {patient.status === "completed" && <span className="status-badge status-completed">Completed</span>}
                            </div>
                            <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                              Registered: {new Date(patient.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                              {patient.completedAt && <> · Completed: {new Date(patient.completedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ANALYTICS PAGE */}
          {activePage === "analytics" && (
            <div style={{ gridColumn: "1 / -1", padding: "24px" }}>
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "24px", fontWeight: "600", color: "#0f172a", marginBottom: "8px" }}>📊 Analytics</h2>
                <p style={{ color: "#64748b", fontSize: "14px" }}>Queue performance and statistics</p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "20px", marginBottom: "24px" }}>
                <div style={{ background: "#fff", padding: "24px", borderRadius: "12px", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
                  <div style={{ fontSize: "14px", color: "#64748b", marginBottom: "8px" }}>Total Patients</div>
                  <div style={{ fontSize: "32px", fontWeight: "700", color: "#0f172a" }}>{patients.length}</div>
                </div>
                <div style={{ background: "#fef3c7", padding: "24px", borderRadius: "12px", border: "1px solid #fde68a" }}>
                  <div style={{ fontSize: "14px", color: "#92400e", marginBottom: "8px" }}>Currently Waiting</div>
                  <div style={{ fontSize: "32px", fontWeight: "700", color: "#92400e" }}>{waitingPatients.length}</div>
                </div>
                <div style={{ background: "#dcfce7", padding: "24px", borderRadius: "12px", border: "1px solid #bbf7d0" }}>
                  <div style={{ fontSize: "14px", color: "#166534", marginBottom: "8px" }}>Completed Today</div>
                  <div style={{ fontSize: "32px", fontWeight: "700", color: "#166534" }}>{completedPatients.length}</div>
                </div>
                <div style={{ background: "#dbeafe", padding: "24px", borderRadius: "12px", border: "1px solid #bfdbfe" }}>
                  <div style={{ fontSize: "14px", color: "#1e40af", marginBottom: "8px" }}>Completion Rate</div>
                  <div style={{ fontSize: "32px", fontWeight: "700", color: "#1e40af" }}>{patients.length > 0 ? Math.round((completedPatients.length / patients.length) * 100) : 0}%</div>
                </div>
              </div>

              <div style={{ background: "#fff", borderRadius: "12px", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
                <h3 style={{ fontSize: "16px", fontWeight: "600", color: "#0f172a", marginBottom: "20px" }}>Recent Activity</h3>
                {patients.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px" }}>
                    <span style={{ fontSize: "48px", display: "block", marginBottom: "16px" }}>📊</span>
                    <p style={{ color: "#64748b" }}>No data available</p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "12px" }}>
                    {patients.slice(0, 10).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((patient) => (
                      <div key={patient._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div className="token-badge" style={{ minWidth: "40px", height: "40px", fontSize: "14px", opacity: patient.status === "completed" ? 0.6 : 1 }}>#{patient.tokenNumber}</div>
                          <div>
                            <div style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>{patient.name}</div>
                            <div style={{ fontSize: "12px", color: "#64748b" }}>{new Date(patient.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                        </div>
                        {patient.status === "waiting" && <span className="status-badge status-waiting">Waiting</span>}
                        {patient.status === "completed" && <span className="status-badge status-completed">Completed</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
