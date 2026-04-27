import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

export function useVolunteers(availableOnly = false) {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = collection(db, 'users');
    if (availableOnly) {
      q = query(q, where('role', '==', 'volunteer'), where('availability', '==', 'available'));
    } else {
      q = query(q, where('role', '==', 'volunteer'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const volunteersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setVolunteers(volunteersData);
      setLoading(false);
    });

    return unsubscribe;
  }, [availableOnly]);

  return { volunteers, loading };
}
