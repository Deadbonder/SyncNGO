import { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../services/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

const AuthContext = createContext(null);

// Persistent demo user ID - survives logouts within same browser session
const DEMO_USER_ID = 'demo-user-001';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    if (isDemoMode) {
      setFirebaseReady(false);
      // Use persistent demo user ID
      const storedUser = localStorage.getItem('syncngo_demo_user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        // Ensure demo user has consistent UID
        parsed.uid = DEMO_USER_ID;
        setUser(parsed);
      }
      setLoading(false);
      return;
    }

    // Real Firebase mode - check for persistent anonymous user in localStorage
    const storedUid = localStorage.getItem('syncngo_anonymous_uid');
    if (storedUid) {
      // Restore previous anonymous user
      setUser({
        uid: storedUid,
        email: 'anonymous@syncngo.demo',
        role: localStorage.getItem('syncngo_role') || 'field_worker',
      });
      setLoading(false);
      setFirebaseReady(true);
      return;
    }

    // Real Firebase mode - sign in anonymously
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Persist anonymous UID for session continuity
        localStorage.setItem('syncngo_anonymous_uid', firebaseUser.uid);
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role: localStorage.getItem('syncngo_role') || 'field_worker',
        });
      } else {
        setUser(null);
      }
      setLoading(false);
      setFirebaseReady(true);
    });
    return unsubscribe;
  }, []);

  const loginAsRole = async (role) => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    if (isDemoMode) {
      // Use consistent demo user ID so data persists across role changes
      const demoUser = {
        uid: DEMO_USER_ID,
        email: `${role}@syncngo.demo`,
        role,
        isDemo: true,
      };
      localStorage.setItem('syncngo_demo_user', JSON.stringify(demoUser));
      setUser(demoUser);
      console.log('Demo login:', role, 'UID:', DEMO_USER_ID);
      return;
    }

    // Real Firebase login - persist role and anonymous UID
    localStorage.setItem('syncngo_role', role);
    const result = await signInAnonymously(auth);
    localStorage.setItem('syncngo_anonymous_uid', result.user.uid);
    setUser({
      uid: result.user.uid,
      email: result.user.email,
      role,
    });
  };

  const logout = async () => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    if (isDemoMode) {
      // In demo mode, just clear the role but keep user data for persistence
      const stored = localStorage.getItem('syncngo_demo_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        // Don't clear - keep for demo persistence
        console.log('Demo logout - keeping user data:', parsed.uid);
      }
      // For demo mode, keep user logged in (just for testing)
      return;
    }

    await auth.signOut();
    localStorage.removeItem('syncngo_role');
    localStorage.removeItem('syncngo_anonymous_uid');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginAsRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);