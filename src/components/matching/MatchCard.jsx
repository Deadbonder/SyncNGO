export default function MatchCard({ match, onApprove, onReject }) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 hover:border-slate-600 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="font-mono text-sm font-bold text-white">{match.volunteerName}</p>
          <p className="text-xs text-slate-500 font-mono mt-1">
            <span className="text-emerald-400">{match.distance?.toFixed(1)}</span> km away
          </p>
        </div>
        <div className="px-3 py-1 bg-purple-600/20 border border-purple-500/30 rounded">
          <span className="text-xs font-mono text-purple-400 font-bold">{Math.round(match.score)}%</span>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
          <span className="text-xs text-slate-500 font-mono">Distance</span>
          <p className="text-sm font-mono text-emerald-400">{Math.round(match.proximityScore * 100)}%</p>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
          <span className="text-xs text-slate-500 font-mono">Available</span>
          <p className={`text-sm font-mono ${match.availabilityScore ? 'text-emerald-400' : 'text-slate-500'}`}>
            {match.availabilityScore ? 'Yes' : 'No'}
          </p>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
          <span className="text-xs text-slate-500 font-mono">Skills</span>
          <p className="text-sm font-mono text-blue-400">{Math.round(match.skillScore * 100)}%</p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => onApprove(match.volunteerId)}
          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-mono text-sm font-medium transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Approve
        </button>
        <button
          onClick={() => onReject(match.volunteerId)}
          className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-400 rounded-lg font-mono text-sm transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}