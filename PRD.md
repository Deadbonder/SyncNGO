# SyncNGO - Product Requirements Document

## 1. Vision & Problem Statement

**Problem:** NGO field operations suffer from delayed need reporting and inefficient volunteer allocation, leading to slow response times and wasted resources.

**Solution:** SyncNGO is a centralized platform connecting Field Workers → Volunteers → Coordinators through real-time need capture, AI-powered processing, and intelligent volunteer matching.

**Core Promise:** Reduce response time from hours to minutes by capturing field needs instantly and matching them with the right volunteers automatically.

---

## 2. User Roles

### 2.1 Field Worker
- Submits needs via voice (primary), text, or image
- Works in areas with poor connectivity (offline-first)
- No technical expertise required
- **Key actions:** Submit need, view own submissions, receive confirmation

### 2.2 Volunteer
- Receives matched tasks based on location/skill/availability
- Navigates to need location
- Updates task status (en route, on-site, completed)
- **Key actions:** Update availability, receive tasks, mark completion

### 2.3 Coordinator
- Reviews AI-suggested matches before approval
- Can manually override matches
- Monitors all active needs and volunteer movements
- Generates post-incident reports
- **Key actions:** Approve/reject matches, view dashboard, export reports

---

## 3. Core Features (MUST HAVE)

### 3.1 Voice-Based Reporting
- One-click record button on Field Worker dashboard
- Uses Google Speech-to-Text API for transcription
- Auto-detects language → translates to English via Google Translate
- Gemini API extracts structured JSON: `{ needType, urgency, location, description }`
- **Urgency mapping:** Voice tone/loudness + keywords → High/Medium/Low

### 3.2 Live Map Dashboard
- OpenStreetMap via react-leaflet (no API key required)
- Need pins with color coding:
  - 🔴 Red = High urgency (critical)
  - 🟡 Yellow = Medium urgency
  - 🟢 Green = Low urgency
- Volunteer location markers (different icon)
- Static resource pins: Hospitals, Shelters, Food centers
- Real-time updates via Firestore listeners

### 3.3 Volunteer Matching System (Rule-Based)
Match score = weighted formula:
```
score = (0.4 × proximityScore) + (0.3 × availabilityScore) + (0.3 × skillMatch)
```
- **Proximity:** Haversine distance calculation (closer = higher)
- **Availability:** Online status + current task load
- **Skill Match:** Need category vs volunteer skills tags

Top 3 candidates shown to Coordinator for approval.

### 3.4 Coordinator Dashboard
- List view + map view toggle
- Need card shows: type, urgency, location, time submitted, matched volunteers
- Approve/Reject buttons per match suggestion
- Manual volunteer reassignment option
- Pending approvals badge count

### 3.5 Auto Reporting System
On task completion:
- Timestamp: submitted → assigned → completed
- Resources used (text field)
- Task outcome notes
- Auto-generate summary card
- Export as formatted text/JSON for NGO records

### 3.6 SOS Emergency Button
- Floating button on Field Worker dashboard (bottom-right, always visible)
- **Long-press activation** (2 seconds) with circular progress indicator
- Device vibration during hold (if supported)
- On success: creates HIGH urgency need with `isSOS: true`
- GPS coordinates auto-captured
- States: IDLE (gray) → HOLDING (progress fill + vibration) → SUBMITTED (pulse + check) → ACTIVE (solid red until acknowledged)
- Prevents accidental triggers with intentional 2s hold

### 3.7 Urgency Detection Rules

---

## 4. Extra Features (High Impact, Simple to Implement)

### 4.1 Offline Mode (PWA with Service Worker)
- Field Worker submits voice even without internet
- IndexedDB stores pending submissions locally
- Auto-syncs when connection restored
- Visual indicator shows "offline" vs "synced" status

### 4.2 Image Upload Support
- Camera capture option in need submission
- Images stored in Firebase Storage (or base64 in Firestore for prototype)
- Helps coordinators verify need before dispatch

### 4.3 Response Time Tracking
- Backend timestamps at each stage
- Display: "Need reported 5 min ago | Assigned 2 min ago | Response time: 12 min"
- Color-coded speed indicator

### 4.4 Smart Notifications (Push)
- Volunteers get notified only for nearby relevant tasks
- Coordinator approval triggers push to selected volunteer
- Uses Firebase Cloud Messaging (FCM) - free tier

### 4.5 Resource Mapping Layer
- Toggle layer to show static pins:
  - 🏥 Hospitals (red medical icon)
  - 🏠 Shelters (house icon)
  - 🍎 Food centers (apple/food icon)
- Pre-seeded coordinates in Firestore or hardcoded config

---

## 5. Product Flow (User Journey)

```
[Field Worker]                [System]                    [Coordinator]           [Volunteer]
     |                            |                            |                       |
     |-- Voice/Text/Image ------>|                            |                       |
     |                            |-- AI Process --->         |                       |
     |                            |                            |                       |
     |                            |-- Pin on Map ----->       |                       |
     |                            |                            |                       |
     |                            |-- Match Suggestions ------>|                       |
     |                            |                            |-- Approve --->        |
     |                            |                            |                       |-- Notify
     |                            |                            |                       |
     |                            |                            |<-- Manual Override -- |
     |                            |                            |                       |
     |<-- Confirmation            |                            |                       |
     |                            |                            |                       |-- Directions
     |                            |                            |                       |
     |                            |<-- Mark Complete ---------|                       |
     |                            |                            |                       |
     |                            |-- Generate Report ------> |                       |
```

---

## 6. Urgency Detection Rules

| Input Signal | Urgency |
|-------------|---------|
| Keywords: "urgent", "emergency", "critical", "dying", "immediate" | HIGH |
| Loud voice amplitude + distress keywords | HIGH |
| Keywords: "soon", "needed", "waiting" | MEDIUM |
| Calm description, general needs | LOW |
| Default (no keywords detected) | MEDIUM |

---

## 7. Need Categories (Tags)

| Category | Examples |
|----------|----------|
| medical | injury, illness, medication, ambulance |
| food | hunger, meals, supplies, water |
| shelter | roof, rain, cold, housing |
| rescue | trapped, evacuation, stranded |
| supplies | clothes, blankets, essentials |
| other | general help needed |

---

## 8. Success Metrics (Prototype Level)

- Voice submission → processed < 30 seconds
- Match suggestions generated < 10 seconds
- Coordinator approval → volunteer notification < 5 seconds
- End-to-end response: need reported → volunteer dispatched < 2 minutes (ideal)
- Offline submissions sync within 10 seconds of reconnect