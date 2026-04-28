import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNeeds } from '../../hooks/useNeeds';
import { useVolunteers } from '../../hooks/useVolunteers';
import MapContainer from '../../components/map/MapContainer';
import NeedMarker from '../../components/map/NeedMarker';
import VolunteerMarker from '../../components/map/VolunteerMarker';
import MatchCard from '../../components/matching/MatchCard';
import { db } from '../../services/firebase';
import { doc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getTopMatches } from '../../services/matchingService';

export default function CoordinatorDashboard() {
  const { user, logout } = useAuth();
  // useNeeds already sorts: SOS first, then newest first (client-side, no index required)
  const { needs, error: needsError } = useNeeds();
  const { volunteers } = useVolunteers(true);
  const [selectedNeed, setSelectedNeed] = useState(null);
  const [matches, setMatches] = useState([]);
  const [recentAction, setRecentAction] = useState(null);
  const [mapCenter, setMapCenter] = useState([0, 0]);
  const [viewMode, setViewMode] = useState('map'); // 'list' | 'map'

  // Get user's GPS location for map center
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMapCenter([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        // Keep default center if GPS fails
      }
    );
  }, []);

  const handleNeedClick = (need) => {
    setSelectedNeed(need);
    // Show volunteers even if need has no location — enables manual assignment
    const topMatches = getTopMatches(volunteers, need);
    setMatches(topMatches);
  };

  const handleApprove = async (volunteerId) => {
    if (!selectedNeed) return;
    try {
      const needRef = doc(db, 'needs', selectedNeed.id);

      // 1. Update the need: mark as assigned
      await updateDoc(needRef, {
        assignedTo: volunteerId,
        status: 'assigned',
        approvedBy: user?.uid,
      });

      // 2. Create a task in the tasks/ collection
      await addDoc(collection(db, 'tasks'), {
        needId: selectedNeed.id,
        volunteerId,
        coordinatorId: user?.uid,
        status: 'assigned',
        assignedAt: serverTimestamp(),
      });

      setRecentAction({ type: 'success', message: 'Volunteer assigned!' });
      setSelectedNeed(null);
      setMatches([]);
    } catch (err) {
      console.error('Approve failed:', err);
      setRecentAction({ type: 'error', message: 'Failed to assign — check console' });
    }
    setTimeout(() => setRecentAction(null), 4000);
  };

  const handleDispatch = async (volunteerId) => {
    if (!selectedNeed) return;
    try {
      const needRef = doc(db, 'needs', selectedNeed.id);

      await updateDoc(needRef, {
        assignedTo: volunteerId,
        status: 'assigned',
        approvedBy: user?.uid,
        isSOS: true,
      });

      await addDoc(collection(db, 'tasks'), {
        needId: selectedNeed.id,
        volunteerId,
        coordinatorId: user?.uid,
        status: 'assigned',
        assignedAt: serverTimestamp(),
      });

      setRecentAction({ type: 'sos', message: 'Emergency dispatch confirmed!' });
      setSelectedNeed(null);
      setMatches([]);
    } catch (err) {
      console.error('Dispatch failed:', err);
      setRecentAction({ type: 'error', message: 'Dispatch failed — check console' });
    }
    setTimeout(() => setRecentAction(null), 4000);
  };

  const handleReject = (volunteerId) => {
    // Remove this volunteer from current match suggestions
    setMatches(prev => prev.filter(m => m.volunteerId !== volunteerId));
  };

  const pendingCount = needs.filter(n => n.status === 'pending').length;
  const sosCount = needs.filter(n => n.isSOS).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative overflow-hidden">
      {/* Background texture */}
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
      }} />

      {/* Action notification */}
      {recentAction && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl border shadow-2xl animate-slide-down ${
          recentAction.type === 'sos'
            ? 'bg-red-600/90 border-red-500 text-white'
            : recentAction.type === 'error'
            ? 'bg-red-700/90 border-red-600 text-white'
            : 'bg-purple-600/90 border-purple-500 text-white'
        }`}>
          <span className="font-mono text-sm">{recentAction.message}</span>
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            </div>
            <div>
              <h1 className="font-mono text-lg font-bold text-white tracking-tight">Command Center</h1>
              <p className="text-xs text-slate-500 font-mono">{user?.email || user?.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400">Pending</span>
                <span className="px-2 py-0.5 bg-amber-600/20 border border-amber-500/30 rounded text-amber-400 text-xs font-mono font-bold">
                  {pendingCount}
                </span>
              </div>
              {sosCount > 0 && (
                <div className="px-3 py-1.5 bg-red-600/20 border border-red-500/30 rounded-lg flex items-center gap-2 animate-pulse">
                  <span className="text-xs font-mono text-red-400">SOS</span>
                  <span className="px-2 py-0.5 bg-red-600 rounded text-white text-xs font-mono font-bold">
                    {sosCount}
                  </span>
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className="px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all text-sm font-mono"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main content — full map + right sidebar */}
      <div className="flex-1 flex relative z-10">
        {/* Map - always visible, takes remaining space */}
        <div className="flex-1 relative">
          <MapContainer center={mapCenter} zoom={13}>
            {needs.map(need => (
              <NeedMarker key={need.id} need={need} onClick={handleNeedClick} />
            ))}
            {volunteers.map(vol => (
              <VolunteerMarker key={vol.id} volunteer={vol} />
            ))}
          </MapContainer>

          {/* Map legend */}
          <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-sm border border-slate-800 rounded-lg p-3">
            <div className="flex items-center gap-4 text-xs font-mono">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-slate-400">SOS</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-slate-400">High</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-slate-400">Low</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-slate-400">Volunteer</span>
              </div>
            </div>
          </div>

          {/* Map-only mode button */}
          {selectedNeed && (
            <button
              onClick={() => setSelectedNeed(null)}
              className="absolute top-4 right-4 px-3 py-2 bg-slate-800/90 backdrop-blur-sm border border-slate-700 rounded-lg text-xs font-mono text-slate-400 hover:text-white transition-all"
            >
              ✕ Close detail
            </button>
          )}
        </div>

        {/* Right panel - shows selected need with matches, or pending list */}
        <div className="w-[420px] bg-slate-900/80 backdrop-blur-sm border-l border-slate-800 flex flex-col overflow-hidden">
          {/* Pending header */}
          <div className="p-4 border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-1 h-6 bg-amber-500 rounded-full" />
              <span className="font-mono text-sm font-bold text-white uppercase">Pending</span>
              <span className="px-2 py-0.5 bg-amber-600/20 border border-amber-500/30 rounded text-amber-400 text-xs font-mono font-bold">
                {pendingCount}
              </span>
            </div>
          </div>

          {/* Scrollable content area */}
          <div className="flex-1 overflow-y-auto">
            {selectedNeed ? (
              /* Selected need detail */
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-white uppercase">{selectedNeed.type}</span>
                    {selectedNeed.isSOS && (
                      <span className="px-2 py-0.5 bg-red-600/20 border border-red-500/30 rounded text-red-400 text-xs font-mono font-bold animate-pulse">SOS</span>
                    )}
                  </div>
                  <button
                    onClick={() => setSelectedNeed(null)}
                    className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-all"
                  >
                    <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className={`mb-3 p-3 rounded-lg border ${
                  selectedNeed.urgency === 'high' ? 'bg-red-950/30 border-red-500/30' :
                  selectedNeed.urgency === 'medium' ? 'bg-amber-950/30 border-amber-500/30' :
                  'bg-emerald-950/30 border-emerald-500/30'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">Urgency</span>
                    <span className={`text-sm font-mono font-bold ${
                      selectedNeed.urgency === 'high' ? 'text-red-400' :
                      selectedNeed.urgency === 'medium' ? 'text-amber-400' :
                      'text-emerald-400'
                    }`}>{selectedNeed.urgency.toUpperCase()}</span>
                  </div>
                  {selectedNeed.location && (
                    <div className="flex items-center gap-1 mt-1.5 text-xs text-slate-500">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      </svg>
                      <span className="font-mono">{selectedNeed.location.lat?.toFixed(4)}, {selectedNeed.location.lng?.toFixed(4)}</span>
                    </div>
                  )}
                </div>

                <p className="text-slate-300 text-xs leading-relaxed mb-4">{selectedNeed.description}</p>

                <div className="border-t border-slate-800 pt-3">
                  <h4 className="text-xs font-mono text-slate-500 mb-2 uppercase">
                    {selectedNeed.isSOS ? 'Emergency Matches (Top 5)' : 'Suggested Matches (Top 3)'}
                  </h4>
                  {matches.length === 0 ? (
                    <div className="py-6 text-center">
                      <p className="text-slate-500 font-mono text-xs mb-1">No matches found</p>
                      <p className="text-slate-600 font-mono text-xs">Volunteers may not have location set</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {matches.map(match => (
                        <MatchCard
                          key={match.volunteerId}
                          match={match}
                          onApprove={selectedNeed.isSOS ? handleDispatch : handleApprove}
                          onReject={handleReject}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Pending needs list */
              <div className="p-3 space-y-2">
                {needs.filter(n => n.status === 'pending').length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center mb-3">
                      <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                      </svg>
                    </div>
                    <p className="text-slate-500 font-mono text-xs">No pending needs</p>
                    <p className="text-slate-600 font-mono text-xs mt-1">All needs have been assigned</p>
                  </div>
                ) : (
                  needs.filter(n => n.status === 'pending').map((need, index) => (
                    <button
                      key={need.id}
                      onClick={() => handleNeedClick(need)}
                      className="w-full text-left p-3 rounded-xl border border-slate-700/50 bg-slate-800/30 hover:bg-slate-800/60 hover:border-slate-600 transition-all animate-fade-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-white uppercase">{need.type}</span>
                          {need.isSOS && (
                            <span className="px-2 py-0.5 bg-red-600/20 border border-red-500/30 rounded text-red-400 text-xs font-mono font-bold animate-pulse">SOS</span>
                          )}
                        </div>
                        <span className={`text-xs font-mono font-bold ${
                          need.urgency === 'high' ? 'text-red-400' :
                          need.urgency === 'medium' ? 'text-amber-400' :
                          'text-emerald-400'
                        }`}>{need.urgency.toUpperCase()}</span>
                      </div>
                      <p className="text-xs text-slate-400 font-mono line-clamp-1">{need.description}</p>
                      {need.location && (
                        <div className="flex items-center gap-1 mt-1.5 text-xs text-slate-600">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          </svg>
                          <span>{need.location.lat?.toFixed(3)}, {need.location.lng?.toFixed(3)}</span>
                        </div>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
        .animate-fade-in { animation: fade-in 0.35s ease-out forwards; opacity: 0; }
      `}</style>
    </div>
  );
}