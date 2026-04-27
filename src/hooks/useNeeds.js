import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';

export function useNeeds(statusFilter = null) {
  const [needs, setNeeds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = collection(db, 'needs');
    if (statusFilter) {
      q = query(q, where('status', '==', statusFilter));
    }
    q = query(q, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const needsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
      }));
      setNeeds(needsData);
      setLoading(false);
    });

    return unsubscribe;
  }, [statusFilter ? statusFilter : 'all']);

  return { needs, loading };
}
