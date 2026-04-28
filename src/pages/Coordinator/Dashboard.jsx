import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNeeds } from '../../hooks/useNeeds';
import { useVolunteers } from '../../hooks/useVolunteers';
import MapContainer from '../../components/map/MapContainer';
import NeedMarker from '../../components/map/NeedMarker';
import VolunteerMarker from '../../components/map/VolunteerMarker';
import MatchCard from '../../components/matching/MatchCard';
import { db } from '../../services/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { getTopMatches } from '../../services/matchingService';

export default function CoordinatorDashboard() {
  const { user, logout } = useAuth();
  const { needs } = useNeeds();
  const { volunteers } = useVolunteers(true);
  const [selectedNeed, setSelectedNeed] = useState(null);
  const [matches, setMatches] = useState([]);
  const [recentAction, setRecentAction] = useState(null);
  const [mapCenter, setMapCenter] = useState([0, 0]);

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
    if (need.location) {
      const topMatches = getTopMatches(volunteers, need);
      setMatches(topMatches);
    } else {
      setMatches([]);
    }
  };

  const handleApprove = async (volunteerId) => {
    if (!selectedNeed) return;
    await updateDoc(doc(db, 'needs', selectedNeed.id), {
      assignedTo: volunteerId,
      status: 'assigned',
      approvedBy: user?.uid,
    });
    setRecentAction({ type: 'success', message: 'Volunteer assigned!' });
    setSelectedNeed(null);
    setMatches([]);
    setTimeout(() => setRecentAction(null), 3000);
  };

  const handleDispatch = async (volunteerId) => {
    if (!selectedNeed) return;
    await updateDoc(doc(db, 'needs', selectedNeed.id), {
      assignedTo: volunteerId,
      status: 'assigned',
      approvedBy: user?.uid,
      isSOS: true,
    });
    setRecentAction({ type: 'sos', message: 'Emergency dispatch confirmed!' });
    setSelectedNeed(null);
    setMatches([]);
    setTimeout(() => setRecentAction(null), 3000);
  };

  // Sort: SOS first, then by createdAt
  const sortedNeeds = [...needs].sort((a, b) => {
    if (a.isSOS && !b.isSOS) return -1;
    if (!a.isSOS && b.isSOS) return 1;
    return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
  });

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
        {/* Map - center on user's location */}
        <div className="flex-1 relative">
          <MapContainer center={mapCenter} zoom={13}>
            {sortedNeeds.map(need => (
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
        </div>

        {/* Sidebar */}
        <div className="w-96 bg-slate-900/50 backdrop-blur-sm border-l border-slate-800 overflow-y-auto">
          {selectedNeed ? (
            <div className="p-5">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-bold text-white uppercase">
                    {selectedNeed.type}
                  </span>
                  {selectedNeed.isSOS && (
                    <span className="px-3 py-1 bg-red-600 text-white text-xs font-mono font-bold rounded animate-pulse">
                      SOS
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedNeed(null)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-all"
                >
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className={`mb-4 p-3 rounded-lg border ${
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
                  }`}>
                    {selectedNeed.urgency.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-mono text-slate-400">Status</span>
                  <span className="text-sm font-mono text-slate-300">{selectedNeed.status}</span>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-xs font-mono text-slate-500 mb-2 uppercase">Description</h4>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {selectedNeed.description}
                </p>
              </div>

              {selectedNeed.location && (
                <div className="mb-6 p-3 bg-slate-800/50 rounded-lg">
                  <h4 className="text-xs font-mono text-slate-500 mb-2">Coordinates</h4>
                  <span className="text-sm font-mono text-slate-300">
                    {selectedNeed.location.lat?.toFixed(6)}, {selectedNeed.location.lng?.toFixed(6)}
                  </span>
                </div>
              )}

              <div className="border-t border-slate-800 pt-5">
                <h4 className="text-xs font-mono text-slate-500 mb-3 uppercase">
                  {selectedNeed.isSOS ? 'Emergency Matches (Top 5)' : 'Suggested Matches (Top 3)'}
                </h4>

                {matches.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 font-mono text-sm">
                    No matches available
                  </div>
                ) : (
                  <div className="space-y-3">
                    {matches.map(match => (
                      <MatchCard
                        key={match.volunteerId}
                        match={match}
                        onApprove={selectedNeed.isSOS ? handleDispatch : handleApprove}
                        onReject={() => {}}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <div className="w-20 h-20 rounded-2xl bg-slate-800/50 flex items-center justify-center mb-6">
                <svg className="w-10 h-10 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <p className="text-slate-500 font-mono text-sm mb-2">No need selected</p>
              <p className="text-slate-600 font-mono text-xs">Click a marker on the map to view details and matches</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slide-down {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
      `}</style>
    </div>
  );
}