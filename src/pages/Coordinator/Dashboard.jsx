import { useState } from 'react';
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
    setSelectedNeed(null);
    setMatches([]);
  };

  const handleDispatch = async (volunteerId) => {
    // For SOS: immediate dispatch
    if (!selectedNeed) return;
    await updateDoc(doc(db, 'needs', selectedNeed.id), {
      assignedTo: volunteerId,
      status: 'assigned',
      approvedBy: user?.uid,
      isSOS: true,
    });
    setSelectedNeed(null);
    setMatches([]);
  };

  // Sort needs: SOS first, then by createdAt
  const sortedNeeds = [...needs].sort((a, b) => {
    if (a.isSOS && !b.isSOS) return -1;
    if (!a.isSOS && b.isSOS) return 1;
    return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
  });

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-purple-600 p-4 text-white flex justify-between">
        <h1 className="text-xl font-bold">Coordinator Dashboard</h1>
        <div className="flex gap-2">
          <span className="bg-white text-purple-600 px-2 py-1 rounded text-sm">
            Pending: {needs.filter(n => n.status === 'pending').length}
          </span>
          <button onClick={logout} className="text-sm hover:underline">Logout</button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Map */}
        <div className="flex-1 relative">
          <MapContainer>
            {sortedNeeds.map(need => (
              <NeedMarker key={need.id} need={need} onClick={handleNeedClick} />
            ))}
            {volunteers.map(vol => (
              <VolunteerMarker key={vol.id} volunteer={vol} />
            ))}
          </MapContainer>
        </div>

        {/* Sidebar - Need details + matches */}
        <div className="w-96 bg-white border-l overflow-y-auto">
          {selectedNeed ? (
            <div className="p-4">
              <div className="flex justify-between mb-4">
                <h2 className="font-bold text-lg">
                  {selectedNeed.isSOS && <span className="text-red-600">⚠️ SOS </span>}
                  {selectedNeed.type?.toUpperCase()}
                </h2>
                <button onClick={() => setSelectedNeed(null)} className="text-gray-400">✕</button>
              </div>

              <div className={`p-3 rounded mb-4 ${
                selectedNeed.urgency === 'high' ? 'bg-red-50 border-red-200' :
                selectedNeed.urgency === 'medium' ? 'bg-yellow-50 border-yellow-200' :
                'bg-green-50 border-green-200'
              }`}>
                <p><strong>Urgency:</strong> {selectedNeed.urgency}</p>
                <p><strong>Status:</strong> {selectedNeed.status}</p>
                {selectedNeed.address && <p><strong>Location:</strong> {selectedNeed.address}</p>}
              </div>

              <p className="text-sm mb-4">{selectedNeed.description}</p>

              <h3 className="font-bold mb-2">
                {selectedNeed.isSOS ? 'Top 5 Volunteers (Pre-matched)' : 'Top 3 Suggested'}
              </h3>
              {matches.length === 0 ? (
                <p className="text-gray-500">No matches available</p>
              ) : (
                matches.map(match => (
                  <MatchCard
                    key={match.volunteerId}
                    match={match}
                    onApprove={selectedNeed.isSOS ? handleDispatch : handleApprove}
                    onReject={() => {}}
                  />
                ))
              )}
            </div>
          ) : (
            <div className="p-4 text-gray-500 text-center">
              Select a need on the map to view matches
            </div>
          )}
        </div>
      </div>
    </div>
  );
}