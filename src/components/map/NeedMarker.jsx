import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const urgencyColors = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#22C55E',
};

function createNeedIcon(urgency, isSOS) {
  const color = urgencyColors[urgency] || urgencyColors.medium;
  const pulseAnimation = isSOS ? `
    @keyframes sos-pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.3); opacity: 0.7; }
    }
    .need-marker { animation: sos-pulse 1s infinite; }
  ` : '';

  const svg = `
    <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0C7.163 0 0 7.163 0 16c0 12 16 24 16 24s16-12 16-24C32 7.163 24.837 0 16 0z" fill="${color}"/>
      <circle cx="16" cy="14" r="6" fill="white"/>
    </svg>
  `;

  return L.divIcon({
    html: `<div class="need-marker">${svg}</div>
           <style>${pulseAnimation}</style>`,
    className: '',
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -40],
  });
}

export default function NeedMarker({ need, onClick }) {
  // Only skip if location is truly missing (null/undefined), not just 0
  if (need.location?.lat == null && need.location?.lng == null) return null;

  return (
    <Marker
      position={[need.location.lat, need.location.lng]}
      icon={createNeedIcon(need.urgency, need.isSOS)}
      eventHandlers={{ click: () => onClick && onClick(need) }}
    >
      <Popup>
        <div className="font-sans">
          <p className="font-bold">{need.isSOS ? '⚠️ SOS' : ''} {need.type?.toUpperCase()}</p>
          <p className="text-sm">{need.description}</p>
          <p className="text-xs text-gray-500 mt-1">{need.address}</p>
        </div>
      </Popup>
    </Marker>
  );
}
