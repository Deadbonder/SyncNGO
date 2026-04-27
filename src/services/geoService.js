const API_KEY = import.meta.env.VITE_LOCATIONIQ_API_KEY;
const REVERSE_ENDPOINT = 'https://us1.locationiq.com/v1/reverse.php';
const FORWARD_ENDPOINT = 'https://us1.locationiq.com/v1/search.php';

/**
 * Reverse geocode: Convert lat/lng to address string
 */
export async function reverseGeocode(lat, lng) {
  if (!API_KEY || API_KEY === 'demo') {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }

  try {
    const response = await fetch(
      `${REVERSE_ENDPOINT}?key=${API_KEY}&lat=${lat}&lon=${lng}&format=json`
    );
    const data = await response.json();
    return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch (err) {
    console.error('Reverse geocoding failed:', err);
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

/**
 * Forward geocode: Convert address string to lat/lng
 */
export async function forwardGeocode(address) {
  if (!API_KEY || API_KEY === 'demo') {
    return null;
  }

  try {
    const response = await fetch(
      `${FORWARD_ENDPOINT}?key=${API_KEY}&q=${encodeURIComponent(address)}&format=json&limit=1`
    );
    const data = await response.json();
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
      };
    }
    return null;
  } catch (err) {
    console.error('Forward geocoding failed:', err);
    return null;
  }
}