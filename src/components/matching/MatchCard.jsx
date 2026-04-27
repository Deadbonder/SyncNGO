export default function MatchCard({ match, onApprove, onReject }) {
  return (
    <div className="bg-white p-4 rounded-lg shadow mb-3 border border-gray-200">
      <div className="flex justify-between items-center">
        <div>
          <p className="font-bold">{match.volunteerName}</p>
          <p className="text-sm text-gray-500">
            {match.distance} km away • Score: {match.score}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onApprove(match.volunteerId)}
            className="px-3 py-1 bg-green-600 text-white rounded text-sm"
          >
            ✓ Approve
          </button>
          <button
            onClick={() => onReject(match.volunteerId)}
            className="px-3 py-1 bg-red-100 text-red-600 rounded text-sm"
          >
            ✕ Reject
          </button>
        </div>
      </div>

      <div className="mt-2 flex gap-4 text-xs">
        <span>📍 Proximity: {Math.round(match.proximityScore * 100)}%</span>
        <span>⏱️ Available: {match.availabilityScore ? 'Yes' : 'No'}</span>
        <span>🎯 Skills: {Math.round(match.skillScore * 100)}%</span>
      </div>
    </div>
  );
}