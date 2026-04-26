# SyncNGO - Architecture Document

## 1. System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React + Vite)                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  Field Worker │  │   Volunteer   │  │  Coordinator  │  │   Shared UI   │   │
│  │   Dashboard   │  │   Dashboard   │  │   Dashboard   │  │  (Map/Layout)  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         FIREBASE FREE TIER                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │    Auth      │  │   Firestore   │  │   Storage    │  │    Hosting    │   │
│  │  (3 roles)   │  │  (Real-time)  │  │  (Images)    │  │  (Static/CDN) │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           EXTERNAL APIs                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ Google        │  │ Google       │  │  Gemini API   │  │ LocationIQ   │   │
│  │ Speech-to-Text│  │ Translate    │  │  (JSON tag)   │  │ (Geocoding)  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │              OpenStreetMap + react-leaflet (NO API KEY)             │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack

| Layer | Technology | Notes |
|-------|------------|-------|
| Frontend | React 18 + Vite | Fast dev server, PWA ready |
| State | React Context + useReducer | Simple, no Redux needed |
| Styling | Tailwind CSS | Rapid UI development |
| Maps | react-leaflet + OpenStreetMap | Free, no API key |
| Geocoding | LocationIQ API | Free tier (5000 req/day) |
| Backend | Firebase (Auth, Firestore, Storage, Hosting) | Free tier |
| Speech | Google Speech-to-Text API | Cloud API |
| Translation | Google Translate API | Basic tier |
| AI Tagging | Gemini API | Simple JSON extraction |
| Offline | Workbox (Service Worker) | PWA offline support |

---

## 3. Folder Structure

```
syncngo/
├── public/
│   ├── manifest.json           # PWA manifest
│   └── sw.js                   # Service worker for offline
├── src/
│   ├── main.jsx               # Entry point
│   ├── App.jsx                # Router + Auth check
│   ├── index.css              # Tailwind imports
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.jsx     # Top navigation
│   │   │   ├── Sidebar.jsx    # Role-based menu
│   │   │   └── Layout.jsx     # Shared layout wrapper
│   │   ├── map/
│   │   │   ├── MapContainer.jsx    # Leaflet map wrapper
│   │   │   ├── NeedMarker.jsx      # Colored need pins
│   │   │   ├── VolunteerMarker.jsx  # Volunteer icons
│   │   │   └── ResourceLayer.jsx   # Static resource pins
│   │   ├── voice/
│   │   │   ├── VoiceRecorder.jsx   # Record button + visualizer
│   │   │   └── ProcessingIndicator.jsx
│   │   ├── needs/
│   │   │   ├── NeedCard.jsx        # Need summary card
│   │   │   ├── NeedForm.jsx        # Submit form (voice/text/image)
│   │   │   └── NeedList.jsx        # List view of needs
│   │   ├── matching/
│   │   │   ├── MatchCard.jsx       # Suggested match with score
│   │   │   └── MatchActions.jsx    # Approve/Reject buttons
│   │   └── common/
│   │       ├── Button.jsx
│   │       ├── Badge.jsx
│   │       ├── Modal.jsx
│   │       └── LoadingSpinner.jsx
│   │
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── FieldWorker/
│   │   │   └── Dashboard.jsx       # Submit needs, view own
│   │   ├── Volunteer/
│   │   │   └── Dashboard.jsx       # View tasks, update status
│   │   └── Coordinator/
│   │       └── Dashboard.jsx       # Approve matches, view all
│   │
│   ├── services/
│   │   ├── firebase.js            # Firebase initialization
│   │   ├── speechService.js      # Google Speech-to-Text wrapper
│   │   ├── translateService.js   # Google Translate wrapper
│   │   ├── aiService.js          # Gemini API tagging
│   │   ├── geoService.js         # LocationIQ geocoding
│   │   └── matchingService.js     # Rule-based matching algorithm
│   │
│   ├── hooks/
│   │   ├── useAuth.js            # Auth context hook
│   │   ├── useNeeds.js           # Firestore needs listener
│   │   ├── useVolunteers.js      # Volunteer data listener
│   │   └── useOfflineSync.js     # IndexedDB + sync logic
│   │
│   ├── context/
│   │   ├── AuthContext.jsx       # User auth state
│   │   ├── NeedsContext.jsx      # Needs global state
│   │   └── NotificationContext.jsx
│   │
│   └── utils/
│       ├── urgencyDetector.js    # Keyword + amplitude analysis
│       ├── distanceCalculator.js # Haversine formula
│       └── formatters.js         # Date/time formatting
│
├── firebase.json
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 4. Database Schema (Firestore)

### Collection: `users`
```
users/{uid}
├── role: "field_worker" | "volunteer" | "coordinator"
├── name: string
├── email: string
├── location: { lat: number, lng: number }  // For volunteers/coordinators
├── skills: string[]  // For volunteers only
├── availability: "available" | "busy" | "offline"
├── currentTaskId: string | null
├── fcmToken: string
├── createdAt: timestamp
└── updatedAt: timestamp
```

### Collection: `needs`
```
needs/{needId}
├── type: "medical" | "food" | "shelter" | "rescue" | "supplies" | "other"
├── urgency: "high" | "medium" | "low"
├── isSOS: boolean  // true for SOS emergency, false for normal needs
├── status: "pending" | "assigned" | "in_progress" | "completed" | "cancelled"
├── description: string
├── location: { lat: number, lng: number }
├── address: string  // Reverse geocoded
├── submittedBy: uid  // Field worker
├── assignedTo: uid | null  // Volunteer
├── approvedBy: uid | null  // Coordinator
├── images: string[]  // Storage URLs
├── voiceUrl: string | null
├── transcript: string
├── responseTimeline: {
│     reportedAt: timestamp
│     assignedAt: timestamp | null
│     enRouteAt: timestamp | null
│     completedAt: timestamp | null
│   }
├── resourcesUsed: string
├── outcomeNotes: string
├── matchedVolunteers: uid[]  // Top 3 suggested (Top 5 for SOS)
├── createdAt: timestamp
└── updatedAt: timestamp
```

### Collection: `tasks` (derived from needs with assigned volunteer)
```
tasks/{taskId}
├── needId: string
├── volunteerId: string
├── coordinatorId: string  // Who approved
├── status: "assigned" | "en_route" | "on_site" | "completed"
├── assignedAt: timestamp
├── startedAt: timestamp | null
├── completedAt: timestamp | null
└── notes: string
```

### Collection: `resources` (static pins)
```
resources/{resourceId}
├── type: "hospital" | "shelter" | "food_center"
├── name: string
├── location: { lat: number, lng: number }
├── address: string
├── capacity: number | null
└── contact: string
```

### Collection: `activity_log` (for reporting)
```
activity_log/{logId}
├── type: "need_submitted" | "match_approved" | "task_completed"
├── needId: string
├── userId: string
├── timestamp: timestamp
└── details: object
```

---

## 5. API Integrations

### 5.1 Google Speech-to-Text
- **Endpoint:** `https://speech.googleapis.com/v1/speech:recognize`
- **Use:** Convert voice recordings to text
- **Fallback:** Show text input if API fails

### 5.2 Google Translate
- **Endpoint:** `https://translation.googleapis.com/language/translate/v2`
- **Use:** Translate non-English speech to English
- **Fallback:** Use original transcript if translation fails

### 5.3 Gemini API (AI Tagging)
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`
- **Prompt:** Extract `{type, urgency, location, keyDetails}` from text
- **Fallback:** Regex-based keyword extraction if API fails

### 5.4 LocationIQ Geocoding
- **Endpoint:** `https://us1.locationiq.com/v1/reverse.php`
- **Use:** Convert lat/lng to address string
- **Also:** Convert text location to lat/lng (forward geocoding)
- **Fallback:** Use IP-based approximate location

### 5.5 OpenStreetMap (No API Key)
- **Tiles:** `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- **Attribution:** Required for OSM usage

---

## 6. Offline Strategy (PWA)

```
┌─────────────────────────────────────────────────┐
│                   Service Worker                │
│                                                 │
│  ┌─────────────┐    ┌─────────────┐            │
│  │ Cache First │    │ Network     │            │
│  │ (Static)    │    │ Fallback    │            │
│  └─────────────┘    └─────────────┘            │
│         │                  │                   │
│         ▼                  ▼                   │
│  ┌─────────────────────────────────────────┐  │
│  │           IndexedDB (Local DB)           │  │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐   │  │
│  │  │ Pending │  │ Cached  │  │ User    │   │  │
│  │  │ Needs   │  │ Needs   │  │ Session │   │  │
│  │  └─────────┘  └─────────┘  └─────────┘   │  │
│  └─────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

**Sync Flow:**
1. User submits need offline → stored in IndexedDB `pending_needs`
2. Service Worker detects online → reads `pending_needs`
3. Submits each to Firestore → marks synced in IndexedDB
4. UI shows "Synced" badge when upload complete

---

## 7. Architect's Warnings (Hackathon Traps to Avoid)

### Warning 1: Audio Format Trap
**File:** `src/services/speechService.js`
**Problem:** Browser's MediaRecorder outputs .webm or .ogg. Google Speech-to-Text is picky and prefers LINEAR16 or FLAC.
**Fix:** Configure API to accept WEBM_OPUS, or use Web Speech API as fallback.
```javascript
const config = {
  config: {
    encoding: 'WEBM_OPUS',  // or 'FLAC'
    sampleRateHertz: 48000,
    languageCode: 'en-US',
  }
};
```

### Warning 2: Gemini JSON Trap
**File:** `src/services/aiService.js`
**Problem:** Gemini wraps JSON responses in markdown backticks (`` `json {...}` ``). Direct JSON.parse() crashes.
**Fix:** Strip backticks before parsing:
```javascript
const cleanResponse = response.text().replace(/```json\n?|```\n?/g, '');
const parsed = JSON.parse(cleanResponse);
```
OR use Gemini SDK's `response_mime_type: "application/json"` configuration.

### Warning 3: Push Notification Trap
**File:** Skip FCM entirely
**Problem:** Setting up Firebase Cloud Messaging requires VAPID keys, service worker permissions, and handles browser blocks. Takes 6+ hours.
**Fix:** Use Firestore `onSnapshot` + toast alert + sound instead:
```javascript
useEffect(() => {
  const unsubscribe = onSnapshot(tasksRef, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        showToast('New task assigned!');
        playNotificationSound();
      }
    });
  });
  return unsubscribe;
}, []);
```

---

## 8. Security Rules (Firestore)

```javascript
// Users can only read/write their own document
match /users/{uid} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}

// Field workers can only create needs
match /needs/{needId} {
  allow create: if request.auth != null &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'field_worker';
  allow read: if request.auth != null;
  allow update: if request.auth != null;
}

// Volunteers can only update their assigned tasks
match /tasks/{taskId} {
  allow read: if request.auth != null;
  allow update: if request.auth != null &&
    resource.data.volunteerId == request.auth.uid;
}

// Coordinators can read all, update needs/tasks
match /needs/{needId} {
  allow update: if request.auth != null &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'coordinator';
}
```

---

## 9. Environment Variables

```env
# Firebase
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Google APIs
VITE_GOOGLE_SPEECH_API_KEY=
VITE_GOOGLE_TRANSLATE_API_KEY=
VITE_GEMINI_API_KEY=

# LocationIQ
VITE_LOCATIONIQ_API_KEY=
```

---

## 10. Deployment

- **Hosting:** Firebase Hosting (free tier)
- **Build:** `npm run build` → `dist/` folder
- **Domain:** Can connect custom domain or use Firebase subdomain
- **CDN:** Firebase serves static assets globally

---

## 10. Performance Targets

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 1.5s |
| Time to Interactive | < 3s |
| Lighthouse Score | > 80 |
| Offline startup | < 500ms |
| Firestore listener latency | < 200ms |