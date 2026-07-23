# 🏥 Queue Cure — Smart Clinic Queue Management System

> Real-time clinic queue management system that eliminates paper tokens, reduces patient wait times, and streamlines clinic operations with live queue tracking.

Built for **Queue Cure '26 Hackathon** on [Wooble](https://wooble.org)

---

## 🎯 Problem Statement

**76% of India's 1.5 million clinics still run on paper token slips and shouting.**

- Patients wait 2–3 hours with zero visibility
- Doctors have no dashboard
- Receptionists manage everything from memory

**Queue Cure solves this** with a real-time, digital queue management system.

---

## 🚀 Features

### Screen 1 — Receptionist Panel (`/receptionist`)
- ➕ **Add Patient** — Issue digital tokens with auto-incrementing numbers
- 📢 **Call Next** — One-click to move to next patient
- ⏱️ **Set Consultation Time** — Configure average consultation duration
- ⏭️ **Skip/Remove** — Flexible queue management
- 📊 **Live Stats** — Total tokens, waiting, completed, avg time
- 🔄 **Reset Queue** — Clear all data with confirmation

### Screen 2 — Patient Waiting Room (`/patient`)
- 🔢 **Current Token Display** — Large, animated current token number
- 📋 **Queue List** — All waiting patients with positions
- ⏳ **Estimated Wait Time** — Dynamically calculated from real data
- 🕐 **Live Clock** — Real-time clock display
- 📺 **TV/Display Ready** — Designed for waiting room screens

### 🔄 Live Sync
- **WebSocket-powered** — Both screens update instantly
- **No page refresh needed** — Changes propagate in real-time
- **Connection status indicator** — Visual feedback on connection state
- **Auto-reconnect** — Handles network interruptions gracefully

---

## 🧠 Technical Architecture

```
┌─────────────────────┐     WebSocket      ┌─────────────────────┐
│   Receptionist      │◄──────────────────►│                     │
│   Browser Tab       │                     │   Custom Next.js    │
│   (Socket.IO Client)│                     │   Server            │
└─────────────────────┘                     │                     │
                                            │   ┌─────────────┐  │
┌─────────────────────┐     WebSocket      │   │  Socket.IO   │  │
│   Patient Display   │◄──────────────────►│   │  Server      │  │
│   Browser Tab       │                     │   └─────────────┘  │
│   (Socket.IO Client)│                     │                     │
└─────────────────────┘                     │   ┌─────────────┐  │
                                            │   │  In-Memory   │  │
                                            │   │  Queue Store  │  │
                                            │   └─────────────┘  │
                                            └─────────────────────┘
```

---

## 📡 Socket Event Diagram

### Client → Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `queue:addPatient` | `{ name: string }` | Add a new patient to the queue |
| `queue:callNext` | — | Complete current patient & call next |
| `queue:skipPatient` | `{ patientId: string }` | Move patient to end of queue |
| `queue:removePatient` | `{ patientId: string }` | Remove patient from queue |
| `queue:setAvgTime` | `{ minutes: number }` | Set average consultation time |
| `queue:reset` | — | Reset entire queue |
| `queue:getEstimatedWait` | `{ tokenNumber: number }` | Get estimated wait (with callback) |

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `queue:state` | `QueueState` | Full queue state broadcast |
| `queue:patientAdded` | `{ patient, estimatedWait }` | New patient confirmation |
| `queue:tokenCalled` | `{ patient, tokenNumber }` | Token called notification |
| `queue:queueEmpty` | `{ message }` | Queue is empty |
| `queue:error` | `{ message }` | Error notification |
| `queue:reset` | `{ message }` | Queue reset confirmation |

### Data Flow

```
Receptionist clicks "Call Next"
        │
        ▼
Client emits `queue:callNext`
        │
        ▼
Server: Mark current patient as "completed"
Server: Record consultation duration in history
Server: Find next waiting patient (sorted by token#)
Server: Mark as "in-consultation"
Server: Recalculate dynamic average time
        │
        ▼
Server broadcasts `queue:state` to ALL clients
Server broadcasts `queue:tokenCalled` to ALL clients
        │
        ▼
All connected clients update simultaneously
(Receptionist Panel + Patient Display + Any other tabs)
```

---

## ⏱️ Wait Time Calculation

Wait times are **computed from real data**, not hardcoded:

```
dynamicAvgTime = weightedMovingAverage(last 5 consultation durations)

estimatedWait(token) = currentPatientRemainingTime + (tokensAhead × dynamicAvgTime)

where:
  currentPatientRemainingTime = max(0, dynamicAvgTime - timeElapsedSinceCalled)
  tokensAhead = count of waiting patients with tokenNumber < this token
```

**Key decisions:**
- Uses **weighted moving average** of last 5 consultations (recent data weighted more)
- Falls back to **manually set avg time** when no history exists
- Updates after **each completed consultation**
- Stores up to **20 historical data points**

---

## 🛡️ Concurrency & Edge Cases

### Handled Edge Cases:

1. **Simultaneous "Call Next" clicks** — Server processes sequentially; Socket.IO serializes events per connection
2. **Empty queue** — "Call Next" emits `queue:queueEmpty`; button disabled on client
3. **Patient removal during consultation** — Current token resets to null
4. **Network disconnection** — Auto-reconnect with exponential backoff; connection status shown
5. **Race condition on token numbers** — Server-side sequential assignment; no client-side token generation
6. **Browser tab closure** — Socket disconnects cleanly; queue state preserved server-side
7. **Multiple receptionist tabs** — All receive same broadcast; state always in sync
8. **Rapid patient additions** — Server handles sequentially; unique IDs prevent collisions
9. **Skip + Call Next race** — Server-side state is single-threaded (Node.js event loop)
10. **Zero consultation history** — Falls back to manually configured average time

### Concurrency Strategy:
- **Single Node.js process** = single-threaded event loop = natural serialization
- **Server-authoritative state** — clients never mutate state directly
- **Broadcast pattern** — `io.emit()` ensures all clients see the same state
- **Idempotent state broadcasts** — clients always receive full state, not deltas

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Next.js 15** | Full-stack React framework |
| **TypeScript** | Type safety across client & server |
| **Socket.IO** | Real-time bidirectional communication |
| **Framer Motion** | Smooth animations & transitions |
| **Custom HTTP Server** | Socket.IO + Next.js integration |
| **CSS Modules** | Scoped, maintainable styling |

---

## 📦 Getting Started

### Prerequisites
- Node.js 18+ 
- npm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd queue-cure

# Install dependencies
npm install

# Start development server
npm run dev
```

### Usage

1. Open **Receptionist Panel**: [http://localhost:3000/receptionist](http://localhost:3000/receptionist)
2. Open **Patient Display**: [http://localhost:3000/patient](http://localhost:3000/patient)
3. Add patients, call tokens, and watch both screens sync in real-time!

> 💡 **Tip**: Open both URLs side by side to see the live sync in action.

---

## 📁 Project Structure

```
queue-cure/
├── server.ts                    # Custom Next.js + Socket.IO server
├── app/
│   ├── layout.tsx              # Root layout with SocketProvider
│   ├── globals.css             # Global design system
│   ├── page.tsx                # Landing page
│   ├── page.module.css         # Landing page styles
│   ├── context/
│   │   └── SocketContext.tsx    # Socket.IO React context + hooks
│   ├── components/
│   │   ├── ToastContainer.tsx  # Toast notification component
│   │   └── ConnectionStatus.tsx # Live connection indicator
│   ├── receptionist/
│   │   ├── page.tsx            # Receptionist dashboard
│   │   └── receptionist.module.css
│   └── patient/
│       ├── page.tsx            # Patient waiting room display
│       └── patient.module.css
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🏆 Evaluation Criteria Coverage

| Criteria | Weight | Implementation |
|----------|--------|---------------|
| Live queue updates across both screens | 40% | Socket.IO with `io.emit()` broadcasting to all clients |
| Wait time from real data | 25% | Dynamic weighted moving average of actual consultation durations |
| Receptionist screen is fast & mistake-proof | 20% | Auto-focus, disabled states, confirmation dialogs, instant feedback |
| Thought process on concurrency & edge cases | 15% | Documented above — 10 edge cases + concurrency strategy |

---

## 📄 License

Built for Queue Cure '26 Hackathon on Wooble.

---

Made with ❤️ for better healthcare experiences.
