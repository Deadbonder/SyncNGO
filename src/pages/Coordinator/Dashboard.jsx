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
  const { volunteers: availableVolunteers } = useVolunteers(true);
  // ALL volunteers (for manual override when no matches)
  const { volunteers: allVolunteers } = useVolunteers(false);
  const [selectedNeed, setSelectedNeed] = useState(null);
  const [matches, setMatches] = useState([]);
  const [recentAction, setRecentAction] = useState(null);
  const [mapCenter, setMapCenter] = useState([0, 0]);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [manualSearch, setManualSearch] = useState('');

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

  // No longer needed - MapResizeTrigger handles this via resizeKey

  const handleNeedClick = (need) => {
    setSelectedNeed(need);
    setManualSearch('');
    if (need.location) {
      setMapCenter([need.location.lat, need.location.lng]);
      const topMatches = getTopMatches(availableVolunteers, need);
      setMatches(topMatches);
    } else {
      setMatches([]);
    }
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

      {/* Main content */}
      <div className="flex-1 flex relative z-10">
        {/* Map - toggled by viewMode */}
        <div className={`relative transition-all duration-200 ${viewMode === 'list' ? 'w-0 h-0 overflow-hidden' : 'flex-1'}`}>
          <div id="coordinator-map-container" style={{ height: '100%', width: '100%', minHeight: viewMode === 'map' ? 'calc(100vh - 73px)' : '0' }}>
            <MapContainer
              center={
                selectedNeed?.location
                  ? [selectedNeed.location.lat, selectedNeed.location.lng]
                  : mapCenter
              }
              zoom={13}
              resizeKey={viewMode}
            >
            {needs.map(need => (
              <NeedMarker key={need.id} need={need} onClick={handleNeedClick} />
            ))}
            {availableVolunteers.map(vol => (
              <VolunteerMarker key={vol.id} volunteer={vol} />
            ))}
          </MapContainer>
          </div>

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
        </div>

        {/* Sidebar */}
        <div className="w-96 shrink-0 bg-slate-900/50 backdrop-blur-sm border-l border-slate-800 overflow-y-auto flex flex-col">
          {/* View toggle + pending header */}
          <div className="p-4 border-b border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 bg-amber-500 rounded-full" />
                <span className="font-mono text-sm font-bold text-white uppercase">Pending Needs</span>
                <span className="px-2 py-0.5 bg-amber-600/20 border border-amber-500/30 rounded text-amber-400 text-xs font-mono font-bold">
                  {pendingCount}
                </span>
              </div>
              <button
                onClick={() => setViewMode(v => v === 'map' ? 'list' : 'map')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-mono text-slate-400 transition-all"
              >
                {viewMode === 'map' ? 'List View' : 'Map View'}
              </button>
            </div>
          </div>

          {/* Pending needs list */}
          <div className="flex-1 overflow-y-auto">
            {needs.filter(n => n.status === 'pending').length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-center p-6">
                <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center mb-3">
                  <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <p className="text-slate-500 font-mono text-xs">No pending needs</p>
                <p className="text-slate-600 font-mono text-xs mt-1">All needs have been assigned</p>
              </div>
            ) : (
              <div className="p-3 space-y-2">
                {needs.filter(n => n.status === 'pending').map((need, index) => (
                  <button
                    key={need.id}
                    onClick={() => handleNeedClick(need)}
                    className={`w-full text-left p-3 rounded-xl border transition-all animate-fade-in ${
                      selectedNeed?.id === need.id
                        ? 'bg-purple-600/20 border-purple-500/50'
                        : 'bg-slate-800/40 border-slate-700/50 hover:border-slate-600'
                    }`}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white uppercase">{need.type}</span>
                        {need.isSOS && (
                          <span className="px-2 py-0.5 bg-red-600/20 border border-red-500/30 rounded text-red-400 text-xs font-mono font-bold animate-pulse">
                            SOS
                          </span>
                        )}
                      </div>
                      <span className={`text-xs font-mono font-bold ${
                        need.urgency === 'high' ? 'text-red-400' :
                        need.urgency === 'medium' ? 'text-amber-400' :
                        'text-emerald-400'
                      }`}>
                        {need.urgency.toUpperCase()}
                      </span>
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
                ))}
              </div>
            )}
          </div>

          {/* Selected need detail panel */}
          <div className="border-t border-slate-800">
            {selectedNeed ? (
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-white uppercase">{selectedNeed.type}</span>
                    {selectedNeed.isSOS && (
                      <span className="px-2 py-0.5 bg-red-600/20 border border-red-500/30 rounded text-red-400 text-xs font-mono font-bold animate-pulse">SOS</span>
                    )}
                  </div>
                  <button
                    onClick={() => setSelectedNeed(null)}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-all"
                  >
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                </div>

                <p className="text-slate-300 text-xs leading-relaxed mb-3 line-clamp-2">{selectedNeed.description}</p>

                {/* Images attached to this need */}
                {selectedNeed.images && selectedNeed.images.length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-2">
                      <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs font-mono text-slate-500">{selectedNeed.images.length} photo{selectedNeed.images.length > 1 ? 's' : ''} attached</span>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {selectedNeed.images.map((img, i) => (
                        <button
                          key={i}
                          onClick={() => window.open(img, '_blank')}
                          className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-600 hover:border-amber-500 transition-all group"
                        >
                          <img src={img} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center transition-all">
                            <svg className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-800 pt-3">
                  {matches.length > 0 ? (
                    <>
                      <h4 className="text-xs font-mono text-slate-500 mb-2 uppercase">
                        {selectedNeed.isSOS ? 'Emergency Matches (Top 5)' : 'Suggested Matches (Top 3)'}
                      </h4>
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
                    </>
                  ) : (
                    <>
                      <h4 className="text-xs font-mono text-slate-500 mb-2 uppercase">
                        Manual Override — Assign Volunteer
                      </h4>
                      {selectedNeed.location ? (
                        <p className="text-xs text-amber-500 font-mono mb-3">No auto-matches found. Assign a volunteer manually below.</p>
                      ) : (
                        <p className="text-xs text-amber-500 font-mono mb-3">This need has no GPS — assign manually below.</p>
                      )}
                      {/* Search volunteers */}
                      <div className="mb-3">
                        <input
                          type="text"
                          value={manualSearch}
                          onChange={(e) => setManualSearch(e.target.value)}
                          placeholder="Search volunteers..."
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-300 placeholder-slate-600 focus:border-purple-500 focus:outline-none"
                        />
                      </div>
                      {/* Volunteer list */}
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {allVolunteers
                          .filter(v => !manualSearch || (v.name || v.email || '').toLowerCase().includes(manualSearch.toLowerCase()))
                          .map(vol => (
                            <div key={vol.id} className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-3">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-mono text-sm font-bold text-white">{vol.name || vol.email || 'Unknown'}</p>
                                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                                    {vol.location ? (
                                      <span className="text-emerald-400">Location set</span>
                                    ) : (
                                      <span className="text-amber-400">No location</span>
                                    )}
                                    {' · '}
                                    <span className={vol.availability === 'available' ? 'text-emerald-400' : 'text-slate-500'}>
                                      {vol.availability || 'unknown'}
                                    </span>
                                  </p>
                                </div>
                                <button
                                  onClick={() => selectedNeed.isSOS ? handleDispatch(vol.id) : handleApprove(vol.id)}
                                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-mono text-xs font-medium transition-all"
                                >
                                  Assign
                                </button>
                              </div>
                            </div>
                          ))}
                        {allVolunteers.length === 0 && (
                          <p className="text-xs text-slate-600 font-mono text-center py-4">No volunteers in system</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center">
                <p className="text-slate-500 font-mono text-xs">Select a pending need to view matches</p>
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