# Queue Cure — Demo Video Script

> 3-minute demo script showcasing all key features and live sync capabilities.

---

## 🎬 Setup Before Recording

### Browser Setup
1. Open **3 browser windows** side by side:
   - Window 1: Landing Page (`http://localhost:3000`)
   - Window 2: Receptionist Panel (`http://localhost:3000/receptionist`)
   - Window 3: Patient Display (`http://localhost:3000/patient`)

2. Zoom level: 80-90% (to fit all three windows)

3. Clear browser cache for fresh experience

4. Start recording with screen recorder (OBS, Loom, QuickTime, etc.)

---

## 📝 Demo Script (3 minutes)

### Part 1: Introduction (20 seconds)

**Screen**: Landing page

**Script**:
> "Hi! This is Queue Cure — a real-time clinic queue management system built for the Queue Cure '26 hackathon."
>
> "The problem we're solving: 76% of Indian clinics still use paper tokens and shouting systems, leaving patients clueless about wait times."
>
> "Let me show you how Queue Cure fixes this with live synchronization across multiple screens."

**Actions**:
- Scroll through landing page briefly
- Hover over key features

---

### Part 2: Receptionist Panel Tour (30 seconds)

**Screen**: Receptionist Panel (`/receptionist`)

**Script**:
> "This is the receptionist panel — designed for speed and mistake-proof operation."
>
> "On the left, we have quick actions: Add Patient, Call Next, and Settings."
>
> "On the right, we see live stats and the patient queue with two tabs: Waiting and Completed."

**Actions**:
- Point to each section as you describe it
- Show the "Live" connection status indicator
- Show the stats cards (Total, Waiting, Completed, Avg Time)

---

### Part 3: Patient Display Tour (20 seconds)

**Screen**: Patient Display (`/patient`)

**Script**:
> "This is the patient waiting room display — perfect for TVs or public screens."
>
> "It shows the current token being served in large format, queue position, and estimated wait times."
>
> "Notice the live clock and the scrolling marquee at the bottom with real-time stats."

**Actions**:
- Point to current token display (large number)
- Highlight queue stats
- Show marquee footer

---

### Part 4: Live Sync Demo — Add Patients (30 seconds)

**Screen**: Split view (Receptionist + Patient Display)

**Script**:
> "Now let's see the magic — live synchronization. Watch both screens as I add patients."

**Actions**:
1. **Add Patient 1**: "Rajesh Kumar"
   - Type in receptionist panel
   - Click "Issue Token #1"
   - **Point out**: Token appears instantly on patient display
   - **Highlight**: Toast notification "Token #1 issued"

2. **Add Patient 2**: "Priya Singh"
   - Same process
   - **Point out**: Now shows 2 patients waiting

3. **Add Patient 3**: "Amit Patel"
   - Same process
   - **Show**: Queue list updating in real-time

**Script after adding**:
> "Notice how both screens update instantly — no page refresh needed. That's WebSocket in action!"

---

### Part 5: Call Next Token Demo (40 seconds)

**Screen**: Split view (Receptionist + Patient Display)

**Script**:
> "Now the receptionist calls the next patient. Watch both screens."

**Actions**:

1. **Call Token #1**
   - Click "Call Next" button in receptionist panel
   - **Point out on patient display**: 
     - Large token number animates to "1"
     - Rajesh Kumar shown as current patient
     - Queue list updates (Token #1 moves to "in-consultation")
   - **Point out toast**: "Token #1 - Rajesh Kumar is being called"
   
2. **Wait 3 seconds** (simulate consultation)

3. **Call Token #2**
   - Click "Call Next" again
   - **Point out**:
     - Token #1 moves to "Completed" tab (switch to show it)
     - Token #2 now showing on patient display
     - Priya Singh is current patient
   - **Highlight**: Smooth animation transition

**Script**:
> "See how the current token updates across all screens simultaneously? The completed patient automatically moves to the 'Completed' tab, and the next patient is called."

---

### Part 6: Wait Time Calculation Demo (20 seconds)

**Screen**: Patient Display (queue list)

**Script**:
> "Notice the 'Estimated Wait Time' column. These are NOT hardcoded values."
>
> "The system calculates wait times dynamically based on actual consultation durations."

**Actions**:
- Point to wait time estimates in queue
- Show how they're different for each patient position
- **Optional**: Go to receptionist panel, show "Dynamic Avg Time" in settings

**Script**:
> "As patients are completed, the system tracks how long each consultation took and adjusts future estimates. That's real data-driven wait times!"

---

### Part 7: Advanced Features Demo (30 seconds)

**Screen**: Receptionist Panel

**Script**:
> "Let me show you a few more features."

**Actions**:

1. **Skip Patient**
   - Hover over a waiting patient
   - Click "Skip" button
   - **Point out**: Patient moves to end of queue with a new token number
   - **Script**: "Receptionists can skip patients who aren't ready yet."

2. **Remove Patient**
   - Click "✕" (remove) button on a patient
   - **Point out**: Patient disappears with smooth animation
   - **Script**: "Or remove no-show patients entirely."

3. **Set Average Time**
   - Go to Settings section
   - Change "Average Consultation Time" to 15 minutes
   - Click "Set"
   - **Point out**: Dynamic avg time updates
   - **Script**: "Receptionists can manually adjust the average consultation time anytime."

---

### Part 8: Connection Status Demo (20 seconds)

**Screen**: Split view

**Script**:
> "Let's test the connection resilience. Watch what happens when I disconnect."

**Actions**:
1. Open browser DevTools → Network tab
2. Set "Offline" mode
3. **Point out**: Connection status changes to "Reconnecting..." (red dot, pulsing)
4. Re-enable network
5. **Point out**: 
   - Connection status back to "Live" (green dot)
   - State syncs immediately
   - Both screens show correct data

**Script**:
> "The system automatically reconnects and syncs the latest state — no manual refresh needed!"

---

### Part 9: Multiple Tabs Demo (15 seconds)

**Screen**: Open duplicate receptionist tab

**Script**:
> "What if multiple receptionists are logged in? Let's see."

**Actions**:
1. Duplicate receptionist tab
2. Add patient from Tab 1
3. **Point out**: Tab 2 updates immediately
4. Add patient from Tab 2
5. **Point out**: Tab 1 updates immediately

**Script**:
> "All tabs stay perfectly in sync — no conflicts, no race conditions."

---

### Part 10: Closing (15 seconds)

**Screen**: Landing page or all three windows

**Script**:
> "That's Queue Cure! A complete, production-ready clinic queue management system with:"
> - "✅ Real-time WebSocket synchronization"
> - "✅ Dynamic wait time calculations from actual data"
> - "✅ Fast, mistake-proof receptionist interface"
> - "✅ Robust handling of edge cases and network issues"
>
> "Built with Next.js, Socket.io, TypeScript, and Framer Motion."
>
> "Thanks for watching! Check out the GitHub repo for code, architecture diagrams, and deployment guide."

**Actions**:
- Show GitHub repo URL on screen (text overlay)
- Show Wooble portfolio link

---

## 🎯 Recording Tips

### Video Settings
- **Resolution**: 1920x1080 (Full HD)
- **Frame Rate**: 30 FPS minimum
- **Format**: MP4 (H.264)
- **Audio**: Clear voiceover (use good mic if possible)

### Editing Tips
1. Add text overlays for key points:
   - "Real-Time Sync ⚡"
   - "Dynamic Wait Times 📊"
   - "Auto-Reconnect 🔄"
   
2. Use arrows or highlights to point at UI elements

3. Add background music (low volume, non-distracting)

4. Include intro screen with:
   - Project name "Queue Cure"
   - Tagline: "Smart Clinic Queue Management"
   - Your name

5. Include outro screen with:
   - GitHub repo link
   - Wooble portfolio link
   - Email/contact

### Alternative: Screen Recording + Voiceover After
- Record screen actions first (no audio)
- Add professional voiceover later
- Easier to fix mistakes

---

## 📹 Quick Demo Checklist

Before recording:
- [ ] Clear browser cache
- [ ] Reset queue (start fresh)
- [ ] Close unnecessary tabs/apps
- [ ] Turn off notifications
- [ ] Set "Do Not Disturb" mode
- [ ] Test microphone audio
- [ ] Check screen resolution
- [ ] Run `npm run dev` and verify everything works
- [ ] Prepare patient names (write them down)
- [ ] Have script open on second monitor

---

## 🎥 Alternative: Animated GIF Demo

For README/portfolio, create short GIFs:

### GIF 1: Add Patient Flow (10 seconds)
- Receptionist adds patient
- Token appears on patient display
- Show toast notification

### GIF 2: Call Next Flow (10 seconds)
- Click "Call Next"
- Both screens update
- Token number animates

### GIF 3: Live Sync (10 seconds)
- Side-by-side view
- Rapid actions in receptionist panel
- Patient display updates instantly

**Tools**: 
- **Windows**: ScreenToGif
- **Mac**: Kap, Gifox
- **Online**: Loom (exports to GIF)

---

## 📊 Demo Metrics to Highlight

In your narration, emphasize:

- **Latency**: < 100ms update time
- **No Refresh**: Zero page reloads needed
- **Auto-Reconnect**: Works even with network interruptions
- **Multi-User**: Multiple tabs stay in sync
- **Real Data**: Wait times calculated from actual consultation durations
- **Professional UI**: Smooth animations, clean design

---

## 🔗 Post-Demo Next Steps

After recording:

1. **Upload to YouTube**
   - Title: "Queue Cure — Real-Time Clinic Queue Management System | Next.js + Socket.io"
   - Description: Full feature list, tech stack, GitHub link
   - Tags: #hackathon #nextjs #socketio #realtime #healthcare

2. **Add to Wooble Portfolio**
   - Embed YouTube video
   - Include GitHub repo link
   - Attach THOUGHT_PROCESS.md and SOCKET_DIAGRAM.md

3. **Share on LinkedIn**
   - Post video with key highlights
   - Tag Queue Cure hackathon organizers
   - Use hashtags: #QueueCure26 #Hackathon #FullStack

4. **Tweet/X Post**
   - Short clip (< 1 min)
   - Highlight live sync feature
   - Link to full demo

---

## ⚡ Quick 1-Minute Demo (For Social Media)

If 3 minutes is too long, here's a rapid version:

1. **0-15s**: Show landing page, explain problem
2. **15-30s**: Add 3 patients, show instant sync
3. **30-45s**: Call next token, show both screens updating
4. **45-55s**: Highlight wait time calculation
5. **55-60s**: Show connection resilience (disconnect/reconnect)

**Caption**: 
> "Queue Cure: Digital clinic queue management with REAL-TIME sync ⚡ No page refresh. No paper tokens. Just instant updates across all screens. Built for Queue Cure '26 Hackathon 🏆 #NextJS #SocketIO #RealTime"

---

**Ready to record?** Follow this script and you'll have a killer demo! 🎬

Built with ❤️ for Queue Cure '26 Hackathon
