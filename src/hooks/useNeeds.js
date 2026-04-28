import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

export function useNeeds(statusFilter = null) {
  const [needs, setNeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // NOTE: No orderBy here — avoids requiring a composite Firestore index.
    // Sorting is done client-side after the snapshot arrives.
    let q = collection(db, 'needs');
    if (statusFilter) {
      q = query(q, where('status', '==', statusFilter));
    }

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const needsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate(),
        }));
        // Sort client-side: newest first, SOS always at top
        needsData.sort((a, b) => {
          if (a.isSOS && !b.isSOS) return -1;
          if (!a.isSOS && b.isSOS) return 1;
          return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
        });
        setNeeds(needsData);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('[useNeeds] Firestore error:', err.code, err.message);
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [statusFilter ?? 'all']);

  return { needs, loading, error };
}
