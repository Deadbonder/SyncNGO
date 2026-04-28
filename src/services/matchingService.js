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
  // Always return volunteers even without location — enables manual assignment
  if (!volunteers || volunteers.length === 0) return [];

  const scored = volunteers.map(v => {
    // If volunteer has no location, use worst-case distance (maxDist) → proximity = 0
    const hasLocation = v.location?.lat && v.location?.lng;
    const distances = volunteers
      .filter(x => x.location?.lat && x.location?.lng)
      .map(x => getDistance(need.location.lat, need.location.lng, x.location.lat, x.location.lng));
    const maxDist = distances.length > 0 ? Math.max(...distances, 1) : 1000;

    let proximityScore = 0;
    if (hasLocation) {
      const d = getDistance(need.location.lat, need.location.lng, v.location.lat, v.location.lng);
      proximityScore = 1 - (d / maxDist);
    }

    const availabilityScore = v.availability === 'available' ? 1 : 0;
    const skillScore = 0.5; // default middle ground

    const totalScore = (0.4 * proximityScore) + (0.3 * availabilityScore) + (0.3 * skillScore);

    return {
      volunteerId: v.id,
      volunteerName: v.name || v.email || 'Unknown Volunteer',
      score: Math.round(totalScore * 100) / 100,
      distance: hasLocation ? Math.round(getDistance(need.location.lat, need.location.lng, v.location.lat, v.location.lng) * 10) / 10 : null,
      proximityScore,
      availabilityScore,
      skillScore,
      hasLocation,
    };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, need.isSOS ? 5 : limit);
}