import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

function MapCenterController({ center }) {
  const map = useMap();
  const prevCenterRef = useRef(null);

  useEffect(() => {
    if (!center) return;
    const centerKey = `${center[0]},${center[1]}`;
    if (centerKey !== prevCenterRef.current) {
      map.setView(center, map.getZoom(), { animate: true, duration: 0.5 });
      prevCenterRef.current = centerKey;
    }
  }, [center, map]);

  return null;
}

function MapResizeTrigger({ resizeKey }) {
  const map = useMap();

  // Re-invalidate whenever resizeKey changes (e.g. view toggle) or on mount
  useEffect(() => {
    // Leaflet doesn't know its size when container was hidden.
    // Wait a tick for DOM to settle, then force a resize recalc.
    const timer = setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 100);
    return () => clearTimeout(timer);
  }, [map, resizeKey]);

  // Also watch for container size changes via ResizeObserver
  useEffect(() => {
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [map]);

  return null;
}

export default function MapContainerComponent({ children, center = [0, 0], zoom = 13, resizeKey }) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-full w-full"
      zoomControl={true}
      attributionControl={true}
      style={{ height: '100%', width: '100%', minHeight: '200px' }}
    >
      <MapCenterController center={center} />
      <MapResizeTrigger resizeKey={resizeKey} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {children}
    </MapContainer>
  );
}