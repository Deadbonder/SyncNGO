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

    // Real Firebase mode - use persistent localStorage-based user
    // This avoids Firebase Anonymous creating new users on each login
    const storedUser = localStorage.getItem('syncngo_demo_user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      // Use stored UID (which is the DEMO_USER_ID) for consistency
      if (parsed.uid !== DEMO_USER_ID) {
        parsed.uid = DEMO_USER_ID;
        localStorage.setItem('syncngo_demo_user', JSON.stringify(parsed));
      }
      setUser(parsed);
      setLoading(false);
      setFirebaseReady(true);

      // Still set up auth listener for Firebase completeness
      const unsubscribe = onAuthStateChanged(auth, () => {});
      return unsubscribe;
    }

    // No stored user - sign in anonymously (first time)
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Create persistent demo user using Firebase UID
        const demoUser = {
          uid: DEMO_USER_ID, // Always use consistent demo UID
          email: firebaseUser.email || 'demo@syncngo.demo',
          role: localStorage.getItem('syncngo_role') || 'field_worker',
          firebaseUid: firebaseUser.uid, // Keep Firebase UID for reference
        };
        localStorage.setItem('syncngo_demo_user', JSON.stringify(demoUser));
        setUser(demoUser);
      }
      setLoading(false);
      setFirebaseReady(true);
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
    console.log('Login:', role, 'UID:', DEMO_USER_ID);

    // For non-demo mode, also sign in to Firebase for API access
    if (!isDemoMode) {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.warn('Firebase anon sign-in failed:', err);
      }
    }
  };

  const logout = async () => {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    // Keep demo user data for persistence - don't clear on logout
    const stored = localStorage.getItem('syncngo_demo_user');
    if (stored) {
      const parsed = JSON.parse(stored);
      console.log('Logout - preserving user data with UID:', parsed.uid);
    }

    // For non-demo mode, sign out of Firebase
    if (!isDemoMode) {
      try {
        await auth.signOut();
      } catch (err) {
        console.warn('Firebase sign-out failed:', err);
      }
    }

    // Clear React state to reflect logged-out status
    // localStorage preserves data for session restoration
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginAsRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);