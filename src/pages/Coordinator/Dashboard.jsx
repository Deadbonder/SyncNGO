import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNeeds } from '../../hooks/useNeeds';
import { useVolunteers } from '../../hooks/useVolunteers';
import MapContainer from '../../components/map/MapContainer';
import NeedMarker from '../../components/map/NeedMarker';
import VolunteerMarker from '../../components/map/VolunteerMarker';

export default function CoordinatorDashboard() {
  const { user, logout } = useAuth();
  const { needs } = useNeeds();
  const { volunteers } = useVolunteers();
  const [selectedNeed, setSelectedNeed] = useState(null);

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      <div className="bg-purple-600 p-4 text-white flex justify-between">
        <h1 className="text-xl font-bold">Coordinator Dashboard</h1>
        <div className="flex gap-2">
          <span className="bg-white text-purple-600 px-2 py-1 rounded text-sm">
            Needs: {needs.length}
          </span>
          <button onClick={logout} className="text-sm hover:underline">Logout</button>
        </div>
      </div>
      <div className="flex-1 relative">
        <MapContainer center={[0, 0]} zoom={13}>
          {needs.map(need => (
            <NeedMarker key={need.id} need={need} onClick={setSelectedNeed} />
          ))}
          {volunteers.map(vol => (
            <VolunteerMarker key={vol.id} volunteer={vol} />
          ))}
        </MapContainer>
      </div>
      {selectedNeed && (
        <div className="absolute bottom-4 right-4 w-80 bg-white rounded-lg shadow-lg p-4">
          <div className="flex justify-between mb-2">
            <h2 className="font-bold">{selectedNeed.type?.toUpperCase()}</h2>
            <button onClick={() => setSelectedNeed(null)} className="text-gray-400">✕</button>
          </div>
          <p className="text-sm text-gray-600">{selectedNeed.description}</p>
        </div>
      )}
    </div>
  );
}
