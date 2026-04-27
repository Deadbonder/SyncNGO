import { useState, useEffect } from 'react';
import NeedForm from '../../components/needs/NeedForm';
import NeedCard from '../../components/needs/NeedCard';
import SOSButton from '../../components/sos/SOSButton';
import { db } from '../../services/firebase';
import { collection, addDoc, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { getPendingNeeds, removePendingNeed } from '../../utils/offlineStorage';

export default function FieldWorkerDashboard() {
  const { user, logout } = useAuth();
  const [needs, setNeeds] = useState([]);
  const [offlineCount, setOfflineCount] = useState(0);

  useEffect(() => {
    if (!user?.uid) return;

    // Load own needs
    const q = query(collection(db, 'needs'), where('submittedBy', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNeeds(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
      })));
    });

    // Check offline pending
    setOfflineCount(getPendingNeeds().length);

    return unsubscribe;
  }, [user?.uid]);

  const handleSOS = async () => {
    // Get GPS location
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const sosNeed = {
        type: 'rescue',
        urgency: 'high',
        isSOS: true,
        status: 'pending',
        location: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        description: 'SOS EMERGENCY - Immediate assistance required',
        submittedBy: user?.uid,
        createdAt: new Date(),
      };
      await addDoc(collection(db, 'needs'), sosNeed);
    }, (err) => {
      console.error('GPS failed:', err);
    });
  };

  const handleSubmitNeed = async (needData) => {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      await addDoc(collection(db, 'needs'), {
        ...needData,
        isSOS: false,
        status: 'pending',
        location: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        submittedBy: user?.uid,
        createdAt: new Date(),
      });
    });
  };

  const syncOffline = async () => {
    const pending = getPendingNeeds();
    for (const need of pending) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        await addDoc(collection(db, 'needs'), {
          ...need,
          location: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          createdAt: new Date(need.savedAt),
        });
        removePendingNeed(need.savedAt);
        setOfflineCount(getPendingNeeds().length);
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-green-600 p-4 text-white flex justify-between">
        <h1 className="text-xl font-bold">Field Worker</h1>
        <button onClick={logout} className="text-sm hover:underline">Logout</button>
      </div>

      {offlineCount > 0 && (
        <div className="bg-yellow-100 p-2 text-center">
          <span className="text-yellow-800">{offlineCount} needs pending sync</span>
          <button onClick={syncOffline} className="ml-2 text-blue-600 underline">Sync Now</button>
        </div>
      )}

      <div className="p-4">
        <h2 className="font-bold mb-2">Report a Need</h2>
        <NeedForm onSubmit={handleSubmitNeed} />
      </div>

      <div className="p-4">
        <h2 className="font-bold mb-2">My Submissions</h2>
        {needs.map(need => (
          <NeedCard key={need.id} need={need} />
        ))}
      </div>

      <SOSButton onSOS={handleSOS} />
    </div>
  );
}
