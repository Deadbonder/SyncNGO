import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

export function useVolunteers(availableOnly = false) {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Query ALL volunteers first (for map display)
    // Then filter client-side for availability
    const q = query(collection(db, 'users'), where('role', '==', 'volunteer'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let volunteersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Client-side filter for availability if requested
      if (availableOnly) {
        volunteersData = volunteersData.filter(v => v.availability === 'available');
      }

      setVolunteers(volunteersData);
      setLoading(false);
    }, (error) => {
      console.error('useVolunteers error:', error);
      setLoading(false);
    });

    return unsubscribe;
  }, [availableOnly]);

  return { volunteers, loading };
}