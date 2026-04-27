import { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../services/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    });
    return unsubscribe;
  }, []);

  const loginAsRole = async (role) => {
    localStorage.setItem('syncngo_role', role);
    const result = await signInAnonymously(auth);
    setUser({
      uid: result.user.uid,
      email: result.user.email,
      role,
    });
  };

  const logout = async () => {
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
