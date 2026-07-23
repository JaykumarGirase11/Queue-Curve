"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from "react";
import { io, Socket } from "socket.io-client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Patient {
  id: string;
  name: string;
  tokenNumber: number;
  status: "waiting" | "in-consultation" | "completed";
  addedAt: number;
  calledAt?: number;
  completedAt?: number;
}

export interface QueueState {
  patients: Patient[];
  currentToken: number | null;
  currentPatient: Patient | null;
  waitingPatients: Patient[];
  completedPatients: Patient[];
  nextTokenNumber: number;
  avgConsultationTime: number;
  dynamicAvgTimeMs: number;
  totalWaiting: number;
  totalCompleted: number;
  totalPatients: number;
  isActive: boolean;
}

export interface Toast {
  id: string;
  type: "success" | "error" | "info";
  message: string;
  duration?: number;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  queueState: QueueState;
  toasts: Toast[];
  addPatient: (name: string) => void;
  callNext: () => void;
  skipPatient: (patientId: string) => void;
  removePatient: (patientId: string) => void;
  setAvgTime: (minutes: number) => void;
  resetQueue: () => void;
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
  getEstimatedWait: (tokenNumber: number) => number;
}

const defaultQueueState: QueueState = {
  patients: [],
  currentToken: null,
  currentPatient: null,
  waitingPatients: [],
  completedPatients: [],
  nextTokenNumber: 1,
  avgConsultationTime: 10,
  dynamicAvgTimeMs: 600000,
  totalWaiting: 0,
  totalCompleted: 0,
  totalPatients: 0,
  isActive: true,
};

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  queueState: defaultQueueState,
  toasts: [],
  addPatient: () => {},
  callNext: () => {},
  skipPatient: () => {},
  removePatient: () => {},
  setAvgTime: () => {},
  resetQueue: () => {},
  addToast: () => {},
  removeToast: () => {},
  getEstimatedWait: () => 0,
});

// ─── Provider ─────────────────────────────────────────────────────────────────

export function SocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [queueState, setQueueState] = useState<QueueState>(defaultQueueState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastTimeouts = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // Toast management
  const addToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newToast = { ...toast, id };
    setToasts((prev) => [...prev.slice(-4), newToast]); // Keep max 5 toasts

    const timeout = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimeouts.current.delete(id);
    }, toast.duration || 4000);

    toastTimeouts.current.set(id, timeout);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timeout = toastTimeouts.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      toastTimeouts.current.delete(id);
    }
  }, []);

  // Socket initialization
  useEffect(() => {
    const socketInstance = io({
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketInstance.on("connect", () => {
      console.log("🔌 Connected to Queue Cure server");
      setIsConnected(true);
    });

    socketInstance.on("disconnect", () => {
      console.log("🔌 Disconnected from server");
      setIsConnected(false);
    });

    socketInstance.on("queue:state", (state: QueueState) => {
      setQueueState(state);
    });

    socketInstance.on(
      "queue:patientAdded",
      (data: { patient: Patient; estimatedWait: number }) => {
        addToast({
          type: "success",
          message: `Token #${data.patient.tokenNumber} issued to ${data.patient.name}`,
        });
      }
    );

    socketInstance.on(
      "queue:tokenCalled",
      (data: { patient: Patient; tokenNumber: number }) => {
        addToast({
          type: "info",
          message: `🔔 Token #${data.tokenNumber} - ${data.patient.name} is being called`,
          duration: 6000,
        });
      }
    );

    socketInstance.on("queue:queueEmpty", () => {
      addToast({
        type: "info",
        message: "Queue is empty — no more patients waiting",
      });
    });

    socketInstance.on("queue:error", (data: { message: string }) => {
      addToast({
        type: "error",
        message: data.message,
      });
    });

    socketInstance.on("queue:reset", () => {
      addToast({
        type: "info",
        message: "Queue has been reset",
      });
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
      toastTimeouts.current.forEach((timeout) => clearTimeout(timeout));
    };
  }, [addToast]);

  // Actions
  const addPatient = useCallback(
    (name: string) => {
      if (socket) socket.emit("queue:addPatient", { name });
    },
    [socket]
  );

  const callNext = useCallback(() => {
    if (socket) socket.emit("queue:callNext");
  }, [socket]);

  const skipPatient = useCallback(
    (patientId: string) => {
      if (socket) socket.emit("queue:skipPatient", { patientId });
    },
    [socket]
  );

  const removePatient = useCallback(
    (patientId: string) => {
      if (socket) socket.emit("queue:removePatient", { patientId });
    },
    [socket]
  );

  const setAvgTime = useCallback(
    (minutes: number) => {
      if (socket) socket.emit("queue:setAvgTime", { minutes });
    },
    [socket]
  );

  const resetQueue = useCallback(() => {
    if (socket) socket.emit("queue:reset");
  }, [socket]);

  const getEstimatedWait = useCallback(
    (tokenNumber: number) => {
      const waiting = queueState.waitingPatients;
      const tokensAhead = waiting.filter(
        (p) => p.tokenNumber < tokenNumber
      ).length;

      const avgTimeMs = queueState.dynamicAvgTimeMs;

      let currentRemaining = 0;
      if (queueState.currentPatient?.calledAt) {
        const elapsed = Date.now() - queueState.currentPatient.calledAt;
        currentRemaining = Math.max(0, avgTimeMs - elapsed);
      }

      return currentRemaining + tokensAhead * avgTimeMs;
    },
    [queueState]
  );

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        queueState,
        toasts,
        addPatient,
        callNext,
        skipPatient,
        removePatient,
        setAvgTime,
        resetQueue,
        addToast,
        removeToast,
        getEstimatedWait,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
