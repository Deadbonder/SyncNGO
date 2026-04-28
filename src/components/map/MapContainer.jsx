import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

function MapCenterSetter({ center }) {
  const map = useMap();
  if (center) {
    map.setView(center, map.getZoom(), { animate: true });
  }
  return null;
}

export default function MapContainerComponent({ children, center = [0, 0], zoom = 13 }) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-full w-full"
      zoomControl={true}
      attributionControl={true}
      whenReady={() => {
        // Ensure map is centered correctly on load
        const map = MapContainer.getMap?.();
      }}
    >
      <MapCenterSetter center={center} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {children}
    </MapContainer>
  );
}