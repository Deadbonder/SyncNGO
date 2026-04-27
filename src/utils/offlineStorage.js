const PENDING_NEEDS_KEY = 'syncngo_pending_needs';

export function savePendingNeed(need) {
  const pending = getPendingNeeds();
  pending.push({ ...need, savedAt: Date.now() });
  localStorage.setItem(PENDING_NEEDS_KEY, JSON.stringify(pending));
}

export function getPendingNeeds() {
  const data = localStorage.getItem(PENDING_NEEDS_KEY);
  return data ? JSON.parse(data) : [];
}

export function removePendingNeed(savedAt) {
  const pending = getPendingNeeds().filter(n => n.savedAt !== savedAt);
  localStorage.setItem(PENDING_NEEDS_KEY, JSON.stringify(pending));
}

export function clearAllPending() {
  localStorage.removeItem(PENDING_NEEDS_KEY);
}

export function isOffline() {
  return !navigator.onLine;
}
