# SyncNGO - Smart Resource Allocation

A humanitarian resource allocation platform connecting Field Workers, Volunteers, and Coordinators through real-time need reporting, AI-powered processing, and intelligent volunteer matching.

## Quick Start

```bash
# Install dependencies
npm install

# Create .env.local with your API keys
# (copy from .env.example and fill in real values)

# Start development server
npm run dev

# Open http://localhost:5173
```

## Demo Credentials

Simply click any role button on the login page:
- **Field Worker** - Submit needs via voice/text, access SOS emergency button
- **Volunteer** - View assigned tasks, update status
- **Coordinator** - Approve matches, monitor live map

## Features

| Feature | Description |
|---------|-------------|
| Voice-Based Reporting | One-click voice input → AI processing → structured need |
| Live Map Dashboard | OpenStreetMap with urgency-coded pins (red/yellow/green) |
| SOS Emergency Button | 2-second long-press, GPS auto-capture, instant broadcast |
| Volunteer Matching | Rule-based scoring (proximity 40%, availability 30%, skills 30%) |
| Offline Mode | localStorage fallback, manual sync when back online |
| Auto-Reporting | Complete timeline tracking (reported → assigned → completed) |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Firebase (Auth + Firestore + Storage) |
| Voice | Google Speech-to-Text + Translate |
| AI | Gemini API (JSON tagging) |
| Maps | react-leaflet + OpenStreetMap |
| Geocoding | LocationIQ |

## Architecture Highlights

- **SOS Button**: Long-press (2s) with circular progress, device vibration
- **Matching**: Haversine distance calculation, top 3 volunteers (top 5 for SOS)
- **Offline**: localStorage + manual sync button (NOT IndexedDB for speed)
- **Notifications**: Firestore onSnapshot + toast (skip FCM - saves 6h)

## Environment Variables

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_GOOGLE_SPEECH_API_KEY=
VITE_GOOGLE_TRANSLATE_API_KEY=
VITE_GEMINI_API_KEY=
VITE_LOCATIONIQ_API_KEY=
```

## Project Structure

```
syncngo/
├── src/
│   ├── components/       # UI components (map, voice, needs, matching, sos)
│   ├── context/           # Auth + Toast providers
│   ├── hooks/             # useNeeds, useVolunteers, useTasks
│   ├── pages/             # Login, FieldWorker, Volunteer, Coordinator
│   ├── services/          # Firebase, Speech, Translate, AI, Matching
│   └── utils/             # Offline storage utilities
├── public/                # PWA manifest + service worker
└── scripts/               # Seed data script
```

## Hackathon Tips (From Architect's Warnings)

1. **Audio Format Trap**: Google Speech-to-Text uses WEBM_OPUS encoding (not the default webm)
2. **Gemini JSON Trap**: Strip markdown backticks before JSON.parse()
3. **Push Notification Trap**: Skip FCM entirely - use Firestore onSnapshot + toast

## Demo Flow (Under 3 Minutes)

1. Field Worker → Voice need → Submit
2. Coordinator → See pin on map → Approve match
3. Volunteer → Receive notification → Mark en route
4. Task completes → Timeline recorded → Auto-report generated

## License

MIT