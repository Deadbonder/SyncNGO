# SyncNGO - Implementation Plan (24-Hour Hackathon)

## Phase Timing Overview

| Phase | Time | Focus |
|-------|------|-------|
| Phase 0 | Hour 0-1 | Setup & Configuration |
| Phase 1 | Hour 1-6 | Core Infrastructure |
| Phase 2 | Hour 6-12 | Feature Implementation |
| Phase 3 | Hour 12-18 | Integration & Polish |
| Phase 4 | Hour 18-22 | Testing & Refinement |
| Phase 5 | Hour 22-24 | Final Demo Prep |

---

## PHASE 0: Setup & Configuration (Hour 0-1)

### Hour 0-0.5: Project Scaffold

**Tasks:**
- [ ] Create React + Vite project: `npm create vite@latest syncngo -- --template react`
- [ ] Install dependencies:
  ```bash
  npm install firebase react-router-dom react-leaflet leaflet tailwindcss postcss autoprefixer
  npm install -D vercel
  ```
- [ ] Initialize Tailwind: `npx tailwindcss init -p`
- [ ] Create folder structure (per Architecture.md)
- [ ] Set up Firebase project in console (use existing or create new)
- [ ] Add environment variables to `.env.local`

**Deliverable:** Empty shell project runs with `npm run dev`

### Hour 0.5-1: Firebase Config + Auth Skeleton

**Tasks:**
- [ ] Create `src/services/firebase.js` with initialization
- [ ] Set up Auth Context in `src/context/AuthContext.jsx`
- [ ] Create basic Login page with 3 role buttons (Field Worker / Volunteer / Coordinator)
- [ ] Configure Firestore security rules (dev mode first, refine later)
- [ ] Create `.env.example` with all required variables

**Deliverable:** Can log in as any role, Auth state persists

---

## PHASE 1: Core Infrastructure (Hour 1-6)

### Hour 1-2: Database + Basic CRUD

**Tasks:**
- [ ] Create Firestore collections schema (needs, users, tasks, resources)
- [ ] Create `useAuth` hook (current user + role)
- [ ] Create `useNeeds` hook (real-time listener for needs)
- [ ] Create `useVolunteers` hook (active volunteers list)
- [ ] Build placeholder dashboards for 3 roles (navigation + basic layout only)

**Deliverable:** Basic role-based routing works, data can be written/read

### Hour 2-4: Map Integration

**Tasks:**
- [ ] Install `react-leaflet` and configure map in Coordinator dashboard
- [ ] Create `MapContainer.jsx` with OpenStreetMap tiles
- [ ] Build `NeedMarker.jsx` component with color-coded pins (red/yellow/green)
- [ ] Add volunteer markers (blue dot with pulse animation)
- [ ] Create resource layer toggle (hospitals, shelters, food centers)
- [ ] Implement basic reverse geocoding with LocationIQ (show address on pin click)

**Deliverable:** Coordinator sees live map with all pins

### Hour 4-6: Voice Recording Infrastructure

**Tasks:**
- [ ] Create `VoiceRecorder.jsx` component (record button + waveform visualizer)
- [ ] Integrate browser MediaRecorder API
- [ ] Create `speechService.js` wrapper for Google Speech-to-Text
- [ ] Create `translateService.js` wrapper for Google Translate
- [ ] Create `aiService.js` wrapper for Gemini API (JSON tagging)
- [ ] Build `ProcessingIndicator.jsx` (shows "Transcribing → Translating → Analyzing...")

**Deliverable:** Voice input produces structured need object

---

## PHASE 2: Feature Implementation (Hour 6-12)

**Parallel Sprint Model:** Sprint A and Sprint B run simultaneously (Hour 6-10). Coordinator + Matching runs sequential after both complete (Hour 10-12).

### Hour 6-10: PARALLEL SPRINTS

**Sprint A: Field Worker Dashboard** (starts Hour 6)
- [ ] Build NeedForm component with 3 input modes:
  - Voice (primary) - one-click record
  - Text - manual entry fallback
  - Image - camera/gallery upload (base64, not Storage)
- [ ] Integrate voice flow: record → transcribe → translate → AI tag → show preview
- [ ] Add location auto-detection (browser geolocation API)
- [ ] Create offline detection + visual indicator
- [ ] Build "My Submissions" list view
- [ ] Add confirmation screen after submission
- [ ] **Build SOS Button** (embedded in Field Worker dashboard):
  - Long-press (2s) with circular progress animation
  - Vibration on hold (if supported)
  - GPS auto-capture on submit

**Deliverable (Sprint A):** Field Worker can submit needs via voice in < 3 clicks + SOS emergency works

**Sprint B: Volunteer Dashboard** (starts Hour 6, runs parallel)
- [ ] Build "My Tasks" view with task cards
- [ ] Create status update buttons (Accept → En Route → On Site → Completed)
- [ ] Integrate map showing task location + directions link
- [ ] Add availability toggle (Available / Busy / Offline)
- [ ] Create "Task Details" expansion view
- [ ] **Add Firestore onSnapshot listener for real-time task notifications** (skip FCM)
- [ ] Toast alert + sound when new task arrives

**Deliverable (Sprint B):** Volunteer can view assigned tasks and update status

### Hour 10-12: Coordinator + Matching (sequential, requires both sprints done)

**Tasks:**
- [ ] Build need list view with filters (status, urgency, type, SOS)
- [ ] Create MatchCard component showing top 3 volunteers (top 5 for SOS)
- [ ] Implement `matchingService.js` with rule-based scoring:
  - Proximity (40%) - Haversine distance
  - Availability (30%) - online + no current task
  - Skills (30%) - category match
- [ ] Add Approve / Reject buttons with confirmation
- [ ] Create manual override panel (search volunteers, assign directly)
- [ ] Build "Pending Approvals" badge in navbar
- [ ] **SOS needs sorted to top with pulsing red marker**

**Deliverable:** Coordinator can review matches and approve dispatch

---

## PHASE 3: Integration & Polish (Hour 12-18)

### Hour 12-14: Auto-Reporting + Timeline

**Tasks:**
- [ ] Add `responseTimeline` object to need/tasks
- [ ] Update timestamps at each status transition
- [ ] Create `NeedTimeline.jsx` component showing: Reported → Assigned → En Route → Completed
- [ ] Build response time calculator (time from report to completion)
- [ ] Add "Response Speed" badge (green < 15min, yellow < 30min, red > 30min)
- [ ] Create activity_log entries for audit trail

**Deliverable:** Every need has complete timestamp history

### Hour 14-16: Offline Mode (Simplified - localStorage)

**Tasks:**
- [ ] Create PWA manifest with icons
- [ ] Implement basic Service Worker (cache-first for static assets)
- [ ] Create localStorage schema for `pending_needs` (simple key-value, NOT IndexedDB)
- [ ] Modify NeedForm to write to localStorage when offline
- [ ] Build "Sync Now" button for manual sync trigger (NOT background auto-sync)
- [ ] Add visual "Offline Mode" banner + "Pending Sync" count
- [ ] Test offline submission → online sync cycle

**Deliverable:** Field Worker can submit needs without internet (localStorage fallback)

### Hour 16-18: UI Polish + Edge Cases

**Tasks:**
- [ ] Consistent styling across all pages (Tailwind + design tokens)
- [ ] Loading states + skeleton screens for all data fetching
- [ ] Error handling UI (API failures, empty states, network errors)
- [ ] Responsive design (mobile-first, test on phone viewport)
- [ ] Add role-based navbar with logout
- [ ] Create need detail modal/page for full view
- [ ] Add confirmations for destructive actions (cancel need, reassign)

**Deliverable:** App looks complete and handles errors gracefully

---

## PHASE 4: Testing & Refinement (Hour 18-22)

### Hour 18-20: Integration Testing

**Tasks:**
- [ ] Test full flow: Field Worker submits → Coordinator sees → Approves → Volunteer notified
- [ ] Test voice flow with actual microphone input
- [ ] Test offline flow: airplane mode → submit → enable network → verify sync
- [ ] Test matching logic with multiple volunteers at different distances
- [ ] Test all urgency levels display correctly on map
- [ ] Test timestamp tracking end-to-end
- [ ] Fix any bugs found

**Deliverable:** Core flows work without crashes

### Hour 20-22: Performance + Demo Prep

**Tasks:**
- [ ] Optimize map rendering (cluster markers if > 50 pins)
- [ ] Add loading spinners for API calls
- [ ] Create seed data script for demo (5+ needs, 5+ volunteers)
- [ ] Prepare demo script with specific user flows to show
- [ ] Pre-login as each role for quick switching during demo
- [ ] Create screenshot of map with pins for presentation
- [ ] Verify all env variables are set correctly for demo machine

**Deliverable:** App is demo-ready with realistic data

---

## PHASE 5: Final Demo Prep (Hour 22-24)

### Hour 22-23: Final Polish

**Tasks:**
- [ ] Final visual polish (colors, spacing, typography)
- [ ] Create README.md with setup instructions (for judges)
- [ ] Add sample login credentials in README
- [ ] Ensure offline indicator works
- [ ] Test on actual deployment (Firebase Hosting)

### Hour 23-24: Presentation Ready

**Tasks:**
- [ ] Create 2-slide pitch deck (Problem, Solution, Demo flow)
- [ ] Practice demo walkthrough (timer: 5 min)
- [ ] Prepare backup: if API fails, show cached/static demo
- [ ] Verify demo can run on mobile (share local IP for on-device testing)
- [ ] Final git commit with code + updated docs

---

## Critical Path (Must Complete)

```
Hour 0-6:  Auth + Database + Map + Voice Recording
Hour 6-12: Field Worker Form + Volunteer Tasks + Coordinator Matching
Hour 12-18: Auto-Reporting + Offline + UI Polish
Hour 18-24: Testing + Demo Prep
```

## "Nice to Have" Cut List (If Behind Schedule)

| Feature | Priority | Reason |
|---------|----------|--------|
| Push Notifications (FCM) | CUT → Already replaced with Firestore onSnapshot + toast | Takes 6h, toast takes 5min |
| Image upload to Firebase Storage | CUT → Already replaced with base64 in Firestore | Simpler implementation |
| Resource mapping layer (dynamic) | CUT → Replaced with hardcoded config | Static markers sufficient |
| IndexedDB for offline | CUT → Replaced with localStorage | Workbox complexity unjustified |
| Advanced skill matching | Medium | Can default to proximity-only |
| Response time badges | Low | Visual only, not functional |

---

## Verification Checkpoints

After Phase 1 (Hour 6): "Can I see needs on a map?"
After Phase 2 (Hour 12): "Can a field worker submit voice and volunteer receive task?"
After Phase 3 (Hour 18): "Does offline mode work? Is timeline tracked?"
After Phase 4 (Hour 22): "Is it demo-ready with realistic data?"

---

## Environment Setup Checklist

Before starting, ensure you have:
- [ ] Firebase project created with Auth + Firestore enabled
- [ ] Google Cloud account with Speech-to-Text API enabled
- [ ] Gemini API key from Google AI Studio
- [ ] LocationIQ API key (free tier)
- [ ] Node.js 18+ installed
- [ ] Git initialized

---

## Quick Start Commands (Hour 0)

```bash
# Create project
npm create vite@latest syncngo -- --template react
cd syncngo

# Install dependencies
npm install firebase react-router-dom react-leaflet leaflet tailwindcss postcss autoprefixer

# Initialize Tailwind
npx tailwindcss init -p

# Start dev server
npm run dev
```

---

## Success Criteria

Demo must show:
1. Field Worker submits voice need (10 seconds)
2. Need appears on Coordinator map instantly
3. Coordinator approves match (2 clicks)
4. Volunteer receives task notification
5. Task completion logged with timeline
6. Auto-report generated

**Total demo flow: < 3 minutes**