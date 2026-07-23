# Queue Cure — Socket Event Flow Diagram

> Complete documentation of all WebSocket events, their payloads, and data flow sequences.

---

## 🔌 Connection Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │  Receptionist    │              │  Patient Display │        │
│  │  Browser Tab     │              │  Browser Tab     │        │
│  │                  │              │                  │        │
│  │  ┌────────────┐  │              │  ┌────────────┐  │        │
│  │  │ Socket.IO  │  │              │  │ Socket.IO  │  │        │
│  │  │  Client    │  │              │  │  Client    │  │        │
│  │  └─────┬──────┘  │              │  └─────┬──────┘  │        │
│  └────────┼─────────┘              └────────┼─────────┘        │
│           │                                  │                  │
└───────────┼──────────────────────────────────┼──────────────────┘
            │                                  │
            │         WebSocket (WSS)          │
            │  ┌───────────────────────────┐  │
            └─►│    Socket.IO Server       │◄─┘
               │  (Port 3000)              │
               │                           │
               │  ┌─────────────────────┐  │
               │  │  Event Handlers     │  │
               │  │  • connect          │  │
               │  │  • queue:addPatient │  │
               │  │  • queue:callNext   │  │
               │  │  • queue:skip       │  │
               │  │  • queue:remove     │  │
               │  │  • queue:setAvgTime │  │
               │  │  • queue:reset      │  │
               │  │  • disconnect       │  │
               │  └─────────────────────┘  │
               │                           │
               │  ┌─────────────────────┐  │
               │  │  In-Memory Store    │  │
               │  │  • patients[]       │  │
               │  │  • currentToken     │  │
               │  │  • nextTokenNumber  │  │
               │  │  • history[]        │  │
               │  └─────────────────────┘  │
               └───────────────────────────┘
```

---

## 📡 Event Catalog

### Client → Server Events

| Event Name | Payload | Description | Emitted By |
|-----------|---------|-------------|------------|
| `queue:addPatient` | `{ name: string }` | Add a new patient to queue | Receptionist |
| `queue:callNext` | — | Mark current as completed, call next | Receptionist |
| `queue:skipPatient` | `{ patientId: string }` | Move patient to end of queue | Receptionist |
| `queue:removePatient` | `{ patientId: string }` | Remove patient from queue | Receptionist |
| `queue:setAvgTime` | `{ minutes: number }` | Set average consultation time | Receptionist |
| `queue:reset` | — | Reset entire queue | Receptionist |
| `queue:getEstimatedWait` | `{ tokenNumber: number }` | Request wait time (with callback) | Patient/Receptionist |

### Server → Client Events

| Event Name | Payload | Description | Broadcast Type |
|-----------|---------|-------------|----------------|
| `queue:state` | `QueueState` (full object) | Complete queue state update | All clients |
| `queue:patientAdded` | `{ patient: Patient, estimatedWait: number }` | New patient confirmation | All clients |
| `queue:tokenCalled` | `{ patient: Patient, tokenNumber: number }` | Token called notification | All clients |
| `queue:queueEmpty` | `{ message: string }` | No more patients waiting | All clients |
| `queue:error` | `{ message: string }` | Error notification | Requesting client |
| `queue:reset` | `{ message: string }` | Queue reset confirmation | All clients |

---

## 📋 Data Structures

### Patient Object
```typescript
interface Patient {
  id: string;                    // Unique: "patient-1234567890-abc123"
  name: string;                  // Patient name
  tokenNumber: number;           // Sequential token (1, 2, 3, ...)
  status: "waiting" | "in-consultation" | "completed";
  addedAt: number;               // Timestamp (ms)
  calledAt?: number;             // When moved to "in-consultation"
  completedAt?: number;          // When marked as "completed"
}
```

### Queue State Object
```typescript
interface QueueState {
  patients: Patient[];               // All patients (all statuses)
  currentToken: number | null;       // Currently serving token number
  currentPatient: Patient | null;    // Currently serving patient object
  waitingPatients: Patient[];        // Filtered: status === "waiting"
  completedPatients: Patient[];      // Filtered: status === "completed"
  nextTokenNumber: number;           // Next token to be issued
  avgConsultationTime: number;       // Manual setting (minutes)
  dynamicAvgTimeMs: number;          // Calculated from history (milliseconds)
  totalWaiting: number;              // Count of waiting patients
  totalCompleted: number;            // Count of completed patients
  totalPatients: number;             // Total count (all statuses)
  isActive: boolean;                 // Queue active status
}
```

---

## 🔄 Sequence Diagrams

### 1. Add Patient Flow

```
Receptionist Client          Server                    All Clients
      │                        │                            │
      │ queue:addPatient       │                            │
      │ { name: "John" }       │                            │
      ├───────────────────────►│                            │
      │                        │                            │
      │                        │ Generate patient object    │
      │                        │ • id: unique               │
      │                        │ • tokenNumber: auto        │
      │                        │ • status: "waiting"        │
      │                        │ • addedAt: timestamp       │
      │                        │                            │
      │                        │ Update state               │
      │                        │ • patients.push(patient)   │
      │                        │ • nextTokenNumber++        │
      │                        │                            │
      │                        │ queue:state                │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │                        │ queue:patientAdded         │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │ Toast: "Token #X       │                            │
      │ issued to John"        │                            │
      │                        │                            │
```

### 2. Call Next Token Flow

```
Receptionist Client          Server                    All Clients
      │                        │                            │
      │ queue:callNext         │                            │
      ├───────────────────────►│                            │
      │                        │                            │
      │                        │ Find current patient       │
      │                        │ if (currentPatient) {      │
      │                        │   mark as "completed"      │
      │                        │   record duration          │
      │                        │   update history[]         │
      │                        │ }                          │
      │                        │                            │
      │                        │ Find next waiting patient  │
      │                        │ • sort by tokenNumber      │
      │                        │ • get first                │
      │                        │                            │
      │                        │ if (nextPatient) {         │
      │                        │   status = "in-consultation"│
      │                        │   calledAt = now()         │
      │                        │   currentToken = tokenNum  │
      │                        │ } else {                   │
      │                        │   currentToken = null      │
      │                        │   emit "queue:queueEmpty"  │
      │                        │ }                          │
      │                        │                            │
      │                        │ queue:state                │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │                        │ queue:tokenCalled          │
      │                        │ { patient, tokenNumber }   │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │ Toast: "Token #X       │      Patient Display:      │
      │ - Name is being called"│      Animate to Token #X   │
      │                        │                            │
```

### 3. Skip Patient Flow

```
Receptionist Client          Server                    All Clients
      │                        │                            │
      │ queue:skipPatient      │                            │
      │ { patientId: "abc" }   │                            │
      ├───────────────────────►│                            │
      │                        │                            │
      │                        │ Find patient by ID         │
      │                        │ if (patient.status !=      │
      │                        │     "waiting") return;     │
      │                        │                            │
      │                        │ Assign new token number    │
      │                        │ • patient.tokenNumber =    │
      │                        │   nextTokenNumber          │
      │                        │ • nextTokenNumber++        │
      │                        │                            │
      │                        │ queue:state                │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │ Patient moves to end   │   Queue list re-sorts      │
      │ of list with new token │                            │
      │                        │                            │
```

### 4. Remove Patient Flow

```
Receptionist Client          Server                    All Clients
      │                        │                            │
      │ queue:removePatient    │                            │
      │ { patientId: "abc" }   │                            │
      ├───────────────────────►│                            │
      │                        │                            │
      │                        │ Find patient index         │
      │                        │ if (index !== -1) {        │
      │                        │   patients.splice(index,1) │
      │                        │                            │
      │                        │   if (was currentToken) {  │
      │                        │     currentToken = null    │
      │                        │   }                        │
      │                        │ }                          │
      │                        │                            │
      │                        │ queue:state                │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │ Patient disappears     │   Patient disappears       │
      │ with slide animation   │   from list                │
      │                        │                            │
```

### 5. Set Average Time Flow

```
Receptionist Client          Server                    All Clients
      │                        │                            │
      │ queue:setAvgTime       │                            │
      │ { minutes: 15 }        │                            │
      ├───────────────────────►│                            │
      │                        │                            │
      │                        │ Validate (1-120 minutes)   │
      │                        │ if (valid) {               │
      │                        │   avgConsultationTime = 15 │
      │                        │ } else {                   │
      │                        │   emit "queue:error"       │
      │                        │ }                          │
      │                        │                            │
      │                        │ queue:state                │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │ Settings updated       │   Wait times recalculated  │
      │                        │                            │
```

### 6. Reset Queue Flow

```
Receptionist Client          Server                    All Clients
      │                        │                            │
      │ queue:reset            │                            │
      ├───────────────────────►│                            │
      │                        │                            │
      │                        │ Clear all data             │
      │                        │ • patients = []            │
      │                        │ • currentToken = null      │
      │                        │ • nextTokenNumber = 1      │
      │                        │ • history = []             │
      │                        │                            │
      │                        │ queue:state                │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │                        │ queue:reset                │
      │                        │ { message: "Queue reset" } │
      │                        ├───────────────────────────►│
      │◄───────────────────────┤                            │
      │                        │                            │
      │ Toast: "Queue has      │   All patients cleared     │
      │ been reset"            │                            │
      │                        │                            │
```

### 7. Connection Lifecycle

```
Client                       Server                    All Other Clients
  │                            │                              │
  │ connect()                  │                              │
  ├───────────────────────────►│                              │
  │                            │                              │
  │                            │ Log connection               │
  │                            │ Assign socket.id             │
  │                            │                              │
  │◄───────────────────────────┤ queue:state (immediate)      │
  │ Receive full current state │                              │
  │                            │                              │
  │ [Connected, can now emit]  │                              │
  │                            │                              │
  │        ... operations ...  │                              │
  │                            │                              │
  │ disconnect()               │                              │
  ├───────────────────────────►│                              │
  │                            │                              │
  │                            │ Log disconnection            │
  │                            │ Clean up socket              │
  │                            │                              │
  │                            │ [State persists in memory]   │
  │                            │                              │
```

### 8. Reconnection Flow

```
Client                       Server                    
  │                            │
  │ [Connection lost]          │
  │                            │
  │ Connection status:         │
  │ "Reconnecting..."          │
  │                            │
  │ Auto-retry (exponential    │
  │ backoff: 1s, 2s, 4s...)    │
  │                            │
  │ connect()                  │
  ├───────────────────────────►│
  │                            │
  │◄───────────────────────────┤ queue:state (full sync)
  │                            │
  │ Connection status: "Live"  │
  │ UI updated with latest     │
  │ state                      │
  │                            │
```

---

## 🎯 Event Processing Rules

### Server-Side Rules

1. **Sequential Processing**
   - Node.js single-threaded event loop processes events one at a time
   - No race conditions within a single server instance

2. **State Broadcast Pattern**
   ```typescript
   // Every mutation follows this pattern:
   socket.on("queue:someAction", (data) => {
     // 1. Validate input
     // 2. Mutate state
     // 3. Broadcast to ALL clients
     io.emit("queue:state", buildPublicState());
   });
   ```

3. **Idempotent Operations**
   - All operations check existence before acting
   - Safe to retry or execute multiple times

4. **Error Handling**
   ```typescript
   if (validationFails) {
     socket.emit("queue:error", { message: "Error description" });
     return; // Don't mutate state
   }
   ```

### Client-Side Rules

1. **Listen-Only Pattern**
   - Clients never mutate local state directly
   - Always emit action → receive updated state → render

2. **Optimistic UI** (Not Implemented — Intentionally)
   - We chose **server-authoritative** over optimistic updates
   - Reason: Consistency more important than perceived speed

3. **Toast Notifications**
   - Success actions → Green toast
   - Errors → Red toast
   - Info (token called) → Blue toast

---

## 🔍 Key Implementation Details

### 1. Token Number Generation
```typescript
// Server-side only
const tokenNumber = queueState.nextTokenNumber;
queueState.nextTokenNumber++;
// Clients never generate token numbers
```

### 2. Wait Time Calculation
```typescript
// Hybrid approach
const dynamicAvg = calculateDynamicAvgTime(); // From history
const manualAvg = queueState.avgConsultationTime * 60 * 1000;

// Use dynamic if available, fallback to manual
const avgTimeMs = history.length > 0 ? dynamicAvg : manualAvg;
```

### 3. Consultation Duration Tracking
```typescript
// On "Call Next" — mark previous patient as completed
if (currentPatient?.calledAt) {
  const duration = Date.now() - currentPatient.calledAt;
  queueState.consultationHistory.push(duration);
  
  // Sliding window: keep last 20
  if (queueState.consultationHistory.length > 20) {
    queueState.consultationHistory.shift();
  }
}
```

### 4. State Filtering
```typescript
// Server builds filtered views
function buildPublicState() {
  return {
    patients: queueState.patients,
    waitingPatients: queueState.patients.filter(p => p.status === "waiting"),
    completedPatients: queueState.patients.filter(p => p.status === "completed"),
    currentPatient: queueState.patients.find(p => p.status === "in-consultation"),
    // ... other fields
  };
}
```

---

## 📊 Message Flow Metrics

### Typical Session (10 patients)

| Action | Client→Server | Server→All Clients | Total Messages |
|--------|--------------|-------------------|----------------|
| Add 10 patients | 10 | 20 (state + patientAdded × 10) | 30 |
| Call 10 tokens | 10 | 20 (state + tokenCalled × 10) | 30 |
| Set avg time | 1 | 1 (state) | 2 |
| **Total** | **21** | **41** | **62** |

### Message Size
- `queue:state`: ~2-5 KB (depends on patient count)
- `queue:patientAdded`: ~500 bytes
- `queue:tokenCalled`: ~300 bytes
- Total bandwidth per session: ~200 KB

---

## 🔒 Security Considerations

### Current Implementation
- ❌ No authentication (single clinic, trusted network)
- ✅ Input validation on all events
- ✅ Server-authoritative state (clients can't fake data)
- ✅ No sensitive data in payloads

### Production Recommendations
```typescript
// Add JWT authentication
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (verifyToken(token)) {
    next();
  } else {
    next(new Error("Authentication failed"));
  }
});

// Add role-based access control
socket.on("queue:addPatient", (data) => {
  if (socket.user.role !== "receptionist") {
    return socket.emit("queue:error", { message: "Unauthorized" });
  }
  // ... rest of handler
});
```

---

## 🧪 Testing Socket Events

### Manual Test Commands (Browser Console)

```javascript
// Get socket instance
const socket = io();

// Add patient
socket.emit("queue:addPatient", { name: "Test Patient" });

// Call next
socket.emit("queue:callNext");

// Skip patient
socket.emit("queue:skipPatient", { patientId: "patient-123..." });

// Remove patient
socket.emit("queue:removePatient", { patientId: "patient-123..." });

// Set average time
socket.emit("queue:setAvgTime", { minutes: 15 });

// Reset queue
socket.emit("queue:reset");

// Listen to state updates
socket.on("queue:state", (state) => {
  console.log("Queue state:", state);
});
```

### Automated Test Example

```typescript
import { io } from "socket.io-client";

describe("Queue Socket Events", () => {
  let socket;
  
  beforeAll((done) => {
    socket = io("http://localhost:3000");
    socket.on("connect", done);
  });
  
  afterAll(() => {
    socket.disconnect();
  });
  
  test("should add patient and receive state update", (done) => {
    socket.emit("queue:addPatient", { name: "John Doe" });
    
    socket.once("queue:state", (state) => {
      expect(state.patients).toHaveLength(1);
      expect(state.patients[0].name).toBe("John Doe");
      done();
    });
  });
});
```

---

## 📈 Monitoring & Debugging

### Server-Side Logging
```typescript
io.on("connection", (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  
  socket.on("queue:addPatient", (data) => {
    console.log(`✅ Patient added: ${data.name} (Token #${tokenNumber})`);
  });
  
  socket.on("queue:callNext", () => {
    console.log(`📢 Calling Token #${nextPatient.tokenNumber}`);
  });
  
  socket.on("disconnect", () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});
```

### Client-Side Debugging
```typescript
// Enable Socket.IO debug logs
localStorage.debug = "socket.io-client:socket";
```

---

## 🎓 Learning Resources

- [Socket.IO Documentation](https://socket.io/docs/v4/)
- [WebSocket Protocol RFC 6455](https://tools.ietf.org/html/rfc6455)
- [Real-Time Web Applications Guide](https://web.dev/patterns/web-vitals-patterns/real-time/)

---

Built with ❤️ for Queue Cure '26 Hackathon
