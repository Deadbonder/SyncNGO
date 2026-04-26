# SyncNGO Optimization Design Spec
**Date:** 2026-04-27
**Status:** Approved

---

## 1. Overview

Optimized design for SyncNGO hackathon prototype incorporating:
- SOS Button (long-press, safety-first)
- Trimmed 24-hour timeline with parallel sprints
- Architect's Warnings (3 critical trap prevention)

---

## 2. SOS Button Feature

### Behavior
- **Long-press activation** (2 seconds) to prevent accidental triggers
- Circular progress fills around button during hold + device vibration
- On release after 2s → SOS submitted

### State Machine

| State | Visual | Trigger |
|-------|--------|---------|
| IDLE | Gray circle | Waiting |
| HOLDING | Circular progress fills + vibration | 2s hold |
| SUBMITTED | Red pulse + green check | Success |
| ACTIVE | Solid red, stays until acknowledged | Coordinator seen it |

### Schema Addition
```javascript
// needs collection - add isSOS field
{
  isSOS: boolean,   // true = SOS emergency, false = normal need
  // existing fields unchanged
}
```

### Coordinator Map Behavior
- `isSOS === true` → pulsing red CSS animation (distinct from normal high-urgency)
- SOS needs sorted to top of pending queue
- "⚠️ SOS" label displayed

### Fast-Track Approval
- Top 5 volunteers pre-matched (proximity only, no skill filter for SOS)
- Single "Dispatch" button for coordinator
- No coordinator approval needed for broadcast — just acknowledgment tracking

---

## 3. Timeline Optimization (Option B)

### Parallel Sprint Model (Phase 2)

**Hour 6-10: Sprint A + Sprint B run simultaneously**
- Sprint A: Field Worker Dashboard (NeedForm, Voice, SOS button)
- Sprint B: Volunteer Dashboard (Task cards, status updates)

**Hour 10-12: Coordinator + Matching** (sequential, requires both sprints complete)

### Phase Breakdown

| Phase | Hours | Focus | Notes |
|-------|-------|-------|-------|
| Phase 0 | 0-1 | Setup | Unchanged |
| Phase 1 | 1-6 | Core Infrastructure | Auth, DB, Map, Voice |
| Phase 2 | 6-12 | Features (Parallel) | FW + Vol sprints, then Coord |
| Phase 3 | 12-18 | Integration | Basic localStorage offline |
| Phase 4 | 18-22 | Testing | Unchanged |
| Phase 5 | 22-24 | Demo Prep | Unchanged |

### Offline Mode Simplified

| Aspect | Original | Optimized |
|--------|----------|-----------|
| Storage | IndexedDB + Workbox | localStorage (key-value) |
| Sync | Background Service Worker | On-page "Sync Now" button |
| Complexity | High | Low |
| Implementation | Hour 14-16 | Hour 14-16 (saves ~2h) |

### Features Cut from Must-Have → Nice-to-Have

| Feature | Original | Optimized | Time Saved |
|---------|----------|-----------|------------|
| Push Notifications | FCM (6h setup) | Firestore onSnapshot + toast | ~5h |
| Image Storage | Firebase Storage | Base64 in Firestore | ~1h |
| Resource Layer | Dynamic Firestore | Hardcoded config | ~1h |

---

## 4. Architect's Warnings

### Warning 1: Audio Format Trap
**Location:** `speechService.js`
**Problem:** MediaRecorder outputs .webm/.ogg; Google Speech-to-Text prefers LINEAR16/FLAC
**Fix:** Configure API to accept `WEBM_OPUS` OR use Web Speech API as fallback
```javascript
// In speechService.js
const config = {
  config: {
    encoding: 'WEBM_OPUS',  // or 'FLAC'
    sampleRateHertz: 48000,
    languageCode: 'en-US',
  }
};
```

### Warning 2: Gemini JSON Trap
**Location:** `aiService.js`
**Problem:** Gemini wraps JSON in markdown backticks (`` `json {...}` ``)
**Fix:** Strip backticks before parsing
```javascript
// In aiService.js
const cleanResponse = response.text().replace(/```json\n?|```\n?/g, '');
const parsed = JSON.parse(cleanResponse);
```
OR use Gemini SDK's `response_mime_type: "application/json"` option.

### Warning 3: Push Notification Trap
**Location:** Skip FCM entirely
**Problem:** FCM requires VAPID keys, service worker permissions, browser blocks
**Fix:** Use Firestore `onSnapshot` listener + toast alert + sound
```javascript
// In VolunteerDashboard.jsx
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

## 5. Summary of Changes

| File | Changes |
|------|---------|
| PRD.md | Add SOS button feature, update urgency rules |
| Architecture.md | Add `isSOS` field to needs schema, add Architect's Warnings section |
| Implementation_Plan.md | Parallel sprint model, simplified offline, cut features |

---

## 6. Implementation Priority

1. **Phase 0-1:** Firebase + Auth + Map (foundation must be solid)
2. **Phase 2 Sprint A:** Field Worker + SOS button (demo showpiece)
3. **Phase 2 Sprint B:** Volunteer dashboard (runs parallel)
4. **Phase 2 Sequential:** Coordinator + Matching
5. **Phase 3:** Toast notifications instead of FCM
6. **Phase 4-5:** Polish + Demo prep

---

## 7. Success Criteria (Unchanged)

Demo must show:
1. Field Worker submits voice need (10 seconds)
2. Need appears on Coordinator map instantly
3. Coordinator approves match (2 clicks)
4. Volunteer receives task notification
5. Task completion logged with timeline
6. Auto-report generated

**Plus now:** SOS button demonstrates emergency flow with long-press safety.