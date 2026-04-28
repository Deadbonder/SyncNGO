import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

// Modern Firestore initialization with persistent cache + multi-tab support.
// Replaces the deprecated enableIndexedDbPersistence() API.
// persistentMultipleTabManager allows multiple browser tabs to share the
// same IndexedDB cache without the "failed-precondition" error.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});

export const storage = getStorage(app);

// Enable Auth persistence (survives browser refresh) - must be after auth is defined
setPersistence(auth, browserLocalPersistence).catch((err) => {
  if (err.code === 'firebase Persistence error' || err.message?.includes('persistence')) {
    console.warn('Auth persistence:', err.message);
  } else {
    console.error('Auth persistence error:', err.code, err.message);
  }
});

export default app;