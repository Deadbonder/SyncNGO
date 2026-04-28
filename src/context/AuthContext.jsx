import { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../services/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

const AuthContext = createContext(null);

// Consistent demo user ID - persists across ALL sessions/logouts
// This ensures data visibility across dashboards and after logout
const DEMO_USER_ID = 'syncngo-demo-universal-001';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    if (isDemoMode) {
      setFirebaseReady(false);
      // Use persistent demo user ID from localStorage
      const storedUser = localStorage.getItem('syncngo_demo_user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        parsed.uid = DEMO_USER_ID; // Ensure consistent UID
        setUser(parsed);
      }
      setLoading(false);
      return;
    }

    // Real Firebase mode:
    // We ALWAYS listen for auth state and ensure we have a Firebase session.
    // This is critical because Firestore security rules require
    // request.auth != null — without an active Firebase auth session,
    // onSnapshot returns 0 docs (permission-denied) after refresh.
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Firebase session is alive. Restore or create demo user.
        const storedUser = localStorage.getItem('syncngo_demo_user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          parsed.uid = DEMO_USER_ID;
          parsed.firebaseUid = firebaseUser.uid;
          setUser(parsed);
        } else {
          // First-time login, shouldn't normally hit this after loginAsRole
          const demoUser = {
            uid: DEMO_USER_ID,
            email: firebaseUser.email || 'demo@syncngo.demo',
            role: localStorage.getItem('syncngo_role') || 'field_worker',
            firebaseUid: firebaseUser.uid,
          };
          localStorage.setItem('syncngo_demo_user', JSON.stringify(demoUser));
          setUser(demoUser);
        }
        setFirebaseReady(true);
        setLoading(false);
      } else {
        // No Firebase session (page refresh killed it, or first visit).
        // If we have a stored user, we need to re-authenticate silently.
        const storedUser = localStorage.getItem('syncngo_demo_user');
        if (storedUser) {
          console.log('[Auth] Stored user found but no Firebase session — re-authenticating...');
          try {
            await signInAnonymously(auth);
            // onAuthStateChanged will fire again with the new firebaseUser,
            // so we don't set state here — let the next callback handle it.
          } catch (err) {
            console.error('[Auth] Re-auth failed:', err);
            // Still show the UI with stored user, but reads/writes will fail
            const parsed = JSON.parse(storedUser);
            parsed.uid = DEMO_USER_ID;
            setUser(parsed);
            setLoading(false);
          }
        } else {
          // No stored user and no Firebase session = truly logged out
          setUser(null);
          setLoading(false);
        }
      }
    });

    return unsubscribe;
  }, []);

  const loginAsRole = async (role) => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    // Always use consistent demo user ID for data persistence
    const demoUser = {
      uid: DEMO_USER_ID,
      email: `${role}@syncngo.demo`,
      role,
      isDemo: true,
    };
    localStorage.setItem('syncngo_demo_user', JSON.stringify(demoUser));
    setUser(demoUser);
    console.log('[Auth] Login:', role, 'UID:', DEMO_USER_ID);

    // For non-demo mode, also sign in to Firebase for Firestore access
    if (!isDemoMode) {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.warn('[Auth] Firebase anon sign-in failed:', err);
      }
    }
  };

  const logout = async () => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    // Clear localStorage so re-auth loop doesn't trigger on next visit
    localStorage.removeItem('syncngo_demo_user');
    localStorage.removeItem('syncngo_role');
    console.log('[Auth] Logout — cleared stored user');

    // For non-demo mode, sign out of Firebase
    if (!isDemoMode) {
      try {
        await auth.signOut();
      } catch (err) {
        console.warn('[Auth] Firebase sign-out failed:', err);
      }
    }

    // Clear React state to reflect logged-out status
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginAsRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);