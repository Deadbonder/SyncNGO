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
  const [recentAlert, setRecentAlert] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);

  useEffect(() => {
    console.log('FieldWorkerDashboard: user changed:', user);
    if (!user?.uid) return;

    console.log('Setting up Firestore listener for:', user.uid);
    const q = query(collection(db, 'needs'), where('submittedBy', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      console.log('Firestore snapshot received:', snapshot.docs.length, 'docs');
      setNeeds(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
      })));
    }, (error) => {
      console.error('Firestore listener error:', error);
      setDebugInfo('Firestore error: ' + error.message);
    });

    setOfflineCount(getPendingNeeds().length);

    return unsubscribe;
  }, [user?.uid]);

  useEffect(() => {
    if (needs.length > 0) {
      const lastNeed = needs[0];
      if (lastNeed.status === 'assigned') {
        setRecentAlert({ type: 'success', message: 'Need assigned to volunteer!' });
        setTimeout(() => setRecentAlert(null), 4000);
      }
    }
  }, [needs]);

  const handleSOS = async () => {
    console.log('handleSOS called');
    setDebugInfo('Getting GPS location...');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      console.log('GPS obtained:', pos.coords.latitude, pos.coords.longitude);
      try {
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
        const docRef = await addDoc(collection(db, 'needs'), sosNeed);
        console.log('SOS submitted, doc ID:', docRef.id);
        setRecentAlert({ type: 'sos', message: 'SOS broadcast sent!' });
        setTimeout(() => setRecentAlert(null), 4000);
        setDebugInfo(null);
      } catch (err) {
        console.error('SOS submit error:', err);
        setDebugInfo('Error: ' + err.message);
      }
    }, (err) => {
      console.error('GPS failed:', err);
      setDebugInfo('GPS error: ' + err.message);
    });
  };

  const handleSubmitNeed = async (needData) => {
    console.log('handleSubmitNeed called with:', needData);
    setDebugInfo('Getting GPS location...');

    navigator.geolocation.getCurrentPosition(async (pos) => {
      console.log('GPS obtained for need:', pos.coords.latitude, pos.coords.longitude);
      try {
        const docRef = await addDoc(collection(db, 'needs'), {
          ...needData,
          isSOS: false,
          status: 'pending',
          location: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          submittedBy: user?.uid,
          createdAt: new Date(),
        });
        console.log('Need submitted, doc ID:', docRef.id);
        setRecentAlert({ type: 'success', message: 'Need submitted successfully' });
        setTimeout(() => setRecentAlert(null), 4000);
        setDebugInfo(null);
      } catch (err) {
        console.error('Need submit error:', err);
        setDebugInfo('Error: ' + err.message);
      }
    }, (err) => {
      console.error('GPS failed:', err);
      setDebugInfo('GPS error: ' + err.message);
    });
  };

  const syncOffline = async () => {
    const pending = getPendingNeeds();
    console.log('Syncing', pending.length, 'offline needs');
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
    <div className="min-h-screen bg-slate-950 text-slate-100 relative overflow-hidden">
      {/* Background texture */}
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
      }} />

      {/* Alert toast */}
      {recentAlert && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl border shadow-2xl animate-slide-down ${
          recentAlert.type === 'sos'
            ? 'bg-red-600/90 border-red-500 text-white'
            : 'bg-emerald-600/90 border-emerald-500 text-white'
        }`}>
          <span className="font-mono text-sm">{recentAlert.message}</span>
        </div>
      )}

      {/* Debug info */}
      {debugInfo && (
        <div className="fixed top-20 right-4 z-50 px-4 py-2 bg-amber-600/90 border border-amber-500 rounded-lg">
          <span className="font-mono text-sm text-white">{debugInfo}</span>
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="font-mono text-lg font-bold text-white tracking-tight">Field Worker</h1>
              <p className="text-xs text-slate-500 font-mono">{user?.email || user?.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {offlineCount > 0 && (
              <button
                onClick={syncOffline}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600/20 border border-amber-500/30 rounded-lg text-amber-400 hover:bg-amber-600/30 transition-all"
              >
                <svg className="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span className="text-sm font-mono">{offlineCount} pending</span>
              </button>
            )}
            <button
              onClick={logout}
              className="px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all text-sm font-mono"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Report section */}
        <section className="mb-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/50" />
            <h2 className="font-mono text-xl font-bold text-white">Report a Need</h2>
          </div>
          <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800 rounded-2xl p-6">
            <NeedForm onSubmit={handleSubmitNeed} />
          </div>
        </section>

        {/* Submissions */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-slate-600 rounded-full" />
            <h2 className="font-mono text-xl font-bold text-white">My Submissions</h2>
            <span className="px-2 py-1 bg-slate-800 rounded text-xs font-mono text-slate-400">{needs.length}</span>
          </div>

          {needs.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800/50 flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <p className="text-slate-500 font-mono text-sm">No submissions yet</p>
              <p className="text-slate-600 text-xs mt-1">Your reported needs will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {needs.map((need, index) => (
                <div
                  key={need.id}
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <NeedCard need={need} />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* SOS Button */}
      <SOSButton onSOS={handleSOS} />

      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
        .animate-fade-in { animation: fade-in 0.4s ease-out forwards; opacity: 0; }
      `}</style>
    </div>
  );
}