import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

function createVolunteerIcon(available) {
  const color = available ? '#3B82F6' : '#9CA3AF';
  return L.divIcon({
    html: `<svg width="24" height="24" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill="${color}" stroke="white" stroke-width="2"/>
    </svg>`,
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export default function VolunteerMarker({ volunteer, onClick }) {
  if (!volunteer.location?.lat) return null;

  return (
    <Marker
      position={[volunteer.location.lat, volunteer.location.lng]}
      icon={createVolunteerIcon(volunteer.availability === 'available')}
      eventHandlers={{ click: () => onClick && onClick(volunteer) }}
    >
      <Popup>
        <div className="font-sans">
          <p className="font-bold">{volunteer.name || 'Volunteer'}</p>
          <p className="text-sm">{volunteer.availability || 'unknown'}</p>
        </div>
      </Popup>
    </Marker>
  );
}
