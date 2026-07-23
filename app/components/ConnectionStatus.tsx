"use client";

import { useSocket } from "../context/SocketContext";
import { motion } from "framer-motion";

export default function ConnectionStatus() {
  const { isConnected } = useSocket();

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "6px 14px",
        borderRadius: "var(--radius-full)",
        background: isConnected
          ? "rgba(34, 197, 94, 0.1)"
          : "rgba(239, 68, 68, 0.1)",
        border: `1px solid ${
          isConnected
            ? "rgba(34, 197, 94, 0.2)"
            : "rgba(239, 68, 68, 0.2)"
        }`,
        fontSize: "12px",
        fontWeight: 500,
        color: isConnected ? "var(--success-400)" : "var(--danger-400)",
      }}
    >
      <span
        className={`connection-dot ${isConnected ? "connected" : "disconnected"}`}
      />
      {isConnected ? "Live" : "Reconnecting..."}
    </motion.div>
  );
}
