import { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../services/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    // Check if Firebase is configured with real values
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    const isDemoMode = !apiKey || apiKey === 'demo' || apiKey === 'demo-key';

    if (isDemoMode) {
      // Demo mode - use localStorage simulation
      setFirebaseReady(false);
      const storedUser = localStorage.getItem('syncngo_demo_user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
      setLoading(false);
      return;
    }

    // Real Firebase mode
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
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
      // Demo mode - simulate login
      const demoUser = {
        uid: `demo-${Date.now()}`,
        email: `${role}@syncngo.demo`,
        role,
        isDemo: true,
      };
      localStorage.setItem('syncngo_demo_user', JSON.stringify(demoUser));
      setUser(demoUser);
      return;
    }

    // Real Firebase login
    localStorage.setItem('syncngo_role', role);
    const result = await signInAnonymously(auth);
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
      localStorage.removeItem('syncngo_demo_user');
      setUser(null);
      return;
    }

    await auth.signOut();
    localStorage.removeItem('syncngo_role');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginAsRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
