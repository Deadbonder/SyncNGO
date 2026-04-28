// Haversine distance calculation
function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function calculateMatchScore(volunteer, need, allVolunteers) {
  // Proximity score (40%) - closer is better
  const distances = allVolunteers
    .filter(v => v.location)
    .map(v => getDistance(need.location.lat, need.location.lng, v.location.lat, v.location.lng));

  const maxDist = Math.max(...distances, 1);
  const volunteerDist = getDistance(
    need.location?.lat || 0,
    need.location?.lng || 0,
    volunteer.location?.lat || 0,
    volunteer.location?.lng || 0
  );
  const proximityScore = 1 - (volunteerDist / maxDist);

  // Availability score (30%)
  const availabilityScore = volunteer.availability === 'available' ? 1 : 0;

  // Skill match score (30%) - default middle ground
  const skillScore = 0.5;

  const totalScore = (0.4 * proximityScore) + (0.3 * availabilityScore) + (0.3 * skillScore);

  return {
    volunteerId: volunteer.id,
    volunteerName: volunteer.name || 'Unknown',
    score: Math.round(totalScore * 100) / 100,
    distance: Math.round(volunteerDist * 10) / 10,
    proximityScore,
    availabilityScore,
    skillScore,
  };
}

export function getTopMatches(volunteers, need, limit = 3) {
  if (!need.location) return [];

  const scored = volunteers.map(v => calculateMatchScore(v, need, volunteers));
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, need.isSOS ? 5 : limit); // SOS gets top 5
}