import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import connectDB from "./lib/mongodb";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// ─── In-Memory Queue Store ────────────────────────────────────────────────────
export interface Patient {
  id: string;
  name: string;
  tokenNumber: number;
  status: "waiting" | "in-consultation" | "completed";
  addedAt: number; // timestamp
  calledAt?: number; // timestamp when called
  completedAt?: number; // timestamp when completed
}

export interface QueueState {
  patients: Patient[];
  currentToken: number | null;
  nextTokenNumber: number;
  avgConsultationTime: number; // in minutes
  consultationHistory: number[]; // actual consultation durations in ms
  isActive: boolean;
}

const queueState: QueueState = {
  patients: [],
  currentToken: null,
  nextTokenNumber: 1,
  avgConsultationTime: 10, // default 10 minutes
  consultationHistory: [],
  isActive: true,
};

// ─── Helper Functions ─────────────────────────────────────────────────────────

function getWaitingPatients(): Patient[] {
  return queueState.patients.filter((p) => p.status === "waiting");
}

function getCurrentPatient(): Patient | undefined {
  return queueState.patients.find((p) => p.status === "in-consultation");
}

function getCompletedPatients(): Patient[] {
  return queueState.patients.filter((p) => p.status === "completed");
}

function calculateDynamicAvgTime(): number {
  if (queueState.consultationHistory.length === 0) {
    return queueState.avgConsultationTime * 60 * 1000; // convert minutes to ms
  }
  // Use weighted moving average — recent consultations weighted more
  const history = queueState.consultationHistory;
  const recentCount = Math.min(history.length, 5);
  const recentSlice = history.slice(-recentCount);
  const sum = recentSlice.reduce((a, b) => a + b, 0);
  return sum / recentSlice.length;
}

function calculateEstimatedWait(tokenNumber: number): number {
  const waiting = getWaitingPatients();
  const currentPatient = getCurrentPatient();

  const tokensAhead = waiting.filter(
    (p) => p.tokenNumber < tokenNumber
  ).length;

  const avgTimeMs = calculateDynamicAvgTime();

  // If there's a current patient, estimate remaining time for them
  let currentRemaining = 0;
  if (currentPatient && currentPatient.calledAt) {
    const elapsed = Date.now() - currentPatient.calledAt;
    currentRemaining = Math.max(0, avgTimeMs - elapsed);
  }

  // Total wait = remaining for current + (tokens ahead * avg time)
  return currentRemaining + tokensAhead * avgTimeMs;
}

function buildPublicState() {
  return {
    patients: queueState.patients,
    currentToken: queueState.currentToken,
    currentPatient: getCurrentPatient() || null,
    waitingPatients: getWaitingPatients(),
    completedPatients: getCompletedPatients(),
    nextTokenNumber: queueState.nextTokenNumber,
    avgConsultationTime: queueState.avgConsultationTime,
    dynamicAvgTimeMs: calculateDynamicAvgTime(),
    totalWaiting: getWaitingPatients().length,
    totalCompleted: getCompletedPatients().length,
    totalPatients: queueState.patients.length,
    isActive: queueState.isActive,
  };
}

// ─── Server Setup ─────────────────────────────────────────────────────────────

app.prepare().then(async () => {
  // Connect to MongoDB (non-blocking for development)
  connectDB().catch((error) => {
    console.error('⚠️  MongoDB Connection Failed:', error.message);
    console.log('⚠️  Server will continue without MongoDB. Some features may not work.');
  });

  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  // ─── Socket Events ───────────────────────────────────────────────────────

  io.on("connection", (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Send current state immediately on connection
    socket.emit("queue:state", buildPublicState());

    // ── Add Patient ──────────────────────────────────────────────────────
    socket.on("queue:addPatient", (data: { name: string }) => {
      if (!data.name || data.name.trim() === "") {
        socket.emit("queue:error", { message: "Patient name is required" });
        return;
      }

      const patient: Patient = {
        id: `patient-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: data.name.trim(),
        tokenNumber: queueState.nextTokenNumber,
        status: "waiting",
        addedAt: Date.now(),
      };

      queueState.patients.push(patient);
      queueState.nextTokenNumber++;

      console.log(
        `✅ Patient added: ${patient.name} (Token #${patient.tokenNumber})`
      );

      // Broadcast updated state to ALL connected clients
      io.emit("queue:state", buildPublicState());
      io.emit("queue:patientAdded", {
        patient,
        estimatedWait: calculateEstimatedWait(patient.tokenNumber),
      });
    });

    // ── Call Next Patient ────────────────────────────────────────────────
    socket.on("queue:callNext", () => {
      // First, complete the current patient if any
      const currentPatient = getCurrentPatient();
      if (currentPatient) {
        currentPatient.status = "completed";
        currentPatient.completedAt = Date.now();

        // Record actual consultation duration
        if (currentPatient.calledAt) {
          const duration = currentPatient.completedAt - currentPatient.calledAt;
          queueState.consultationHistory.push(duration);
          // Keep only last 20 entries
          if (queueState.consultationHistory.length > 20) {
            queueState.consultationHistory.shift();
          }
        }
      }

      // Find next waiting patient
      const waitingPatients = getWaitingPatients();
      if (waitingPatients.length === 0) {
        queueState.currentToken = null;
        io.emit("queue:state", buildPublicState());
        io.emit("queue:queueEmpty", {
          message: "No more patients in the queue",
        });
        return;
      }

      // Sort by token number and get the first one
      waitingPatients.sort((a, b) => a.tokenNumber - b.tokenNumber);
      const nextPatient = waitingPatients[0];
      nextPatient.status = "in-consultation";
      nextPatient.calledAt = Date.now();
      queueState.currentToken = nextPatient.tokenNumber;

      console.log(
        `📢 Calling Token #${nextPatient.tokenNumber}: ${nextPatient.name}`
      );

      // Broadcast updated state to ALL connected clients
      io.emit("queue:state", buildPublicState());
      io.emit("queue:tokenCalled", {
        patient: nextPatient,
        tokenNumber: nextPatient.tokenNumber,
      });
    });

    // ── Skip Patient ─────────────────────────────────────────────────────
    socket.on("queue:skipPatient", (data: { patientId: string }) => {
      const patient = queueState.patients.find((p) => p.id === data.patientId);
      if (patient && patient.status === "waiting") {
        // Move to end of queue by giving a new higher token number
        patient.tokenNumber = queueState.nextTokenNumber;
        queueState.nextTokenNumber++;
        console.log(`⏭️ Patient skipped: ${patient.name}`);
        io.emit("queue:state", buildPublicState());
      }
    });

    // ── Remove Patient ───────────────────────────────────────────────────
    socket.on("queue:removePatient", (data: { patientId: string }) => {
      const index = queueState.patients.findIndex(
        (p) => p.id === data.patientId
      );
      if (index !== -1) {
        const removed = queueState.patients.splice(index, 1)[0];
        console.log(`❌ Patient removed: ${removed.name}`);

        if (
          queueState.currentToken === removed.tokenNumber &&
          removed.status === "in-consultation"
        ) {
          queueState.currentToken = null;
        }

        io.emit("queue:state", buildPublicState());
      }
    });

    // ── Update Average Consultation Time ─────────────────────────────────
    socket.on("queue:setAvgTime", (data: { minutes: number }) => {
      if (data.minutes > 0 && data.minutes <= 120) {
        queueState.avgConsultationTime = data.minutes;
        console.log(`⏱️ Avg consultation time set to ${data.minutes} min`);
        io.emit("queue:state", buildPublicState());
      }
    });

    // ── Get Estimated Wait ───────────────────────────────────────────────
    socket.on(
      "queue:getEstimatedWait",
      (data: { tokenNumber: number }, callback) => {
        const waitMs = calculateEstimatedWait(data.tokenNumber);
        if (typeof callback === "function") {
          callback({ estimatedWaitMs: waitMs });
        }
      }
    );

    // ── Reset Queue ──────────────────────────────────────────────────────
    socket.on("queue:reset", () => {
      queueState.patients = [];
      queueState.currentToken = null;
      queueState.nextTokenNumber = 1;
      queueState.consultationHistory = [];
      console.log("🔄 Queue has been reset");
      io.emit("queue:state", buildPublicState());
      io.emit("queue:reset", { message: "Queue has been reset" });
    });

    // ── Disconnect ───────────────────────────────────────────────────────
    socket.on("disconnect", () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });

  httpServer.listen(port, () => {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   🏥  Queue Cure - Clinic Queue Management System            ║
║                                                              ║
║   🌐  Server:        http://${hostname}:${port}                  ║
║   👩‍⚕️  Receptionist:   http://${hostname}:${port}/receptionist     ║
║   🧑‍🤒  Patient View:   http://${hostname}:${port}/patient           ║
║                                                              ║
║   📡  Socket.IO:     Connected & Ready                       ║
║   🔄  Live Sync:     Enabled                                 ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
    `);
  });
});
