export default function MatchCard({ match, onApprove, onReject }) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-3 hover:border-slate-600 transition-all">
      <div className="flex justify-between items-start mb-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-sm font-bold text-white">{match.volunteerName}</p>
            {!match.hasLocation && (
              <span className="px-1.5 py-0.5 bg-slate-700 border border-slate-600 rounded text-slate-500 text-xs font-mono">No GPS</span>
            )}
          </div>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            {match.distance != null
              ? <><span className="text-emerald-400">{match.distance}</span> km away</>
              : <span className="text-slate-600">Location unknown</span>
            }
          </p>
        </div>
        <div className="px-2.5 py-1 bg-purple-600/20 border border-purple-500/30 rounded">
          <span className="text-xs font-mono text-purple-400 font-bold">{Math.round(match.score)}%</span>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        <div className="bg-slate-900/50 rounded-lg p-1.5 text-center">
          <span className="text-xs text-slate-500 font-mono">Dist</span>
          <p className={`text-xs font-mono font-bold ${match.proximityScore > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
            {Math.round(match.proximityScore * 100)}%
          </p>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-1.5 text-center">
          <span className="text-xs text-slate-500 font-mono">Avail</span>
          <p className={`text-xs font-mono font-bold ${match.availabilityScore ? 'text-emerald-400' : 'text-red-400'}`}>
            {match.availabilityScore ? 'Yes' : 'No'}
          </p>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-1.5 text-center">
          <span className="text-xs text-slate-500 font-mono">Skill</span>
          <p className="text-xs font-mono text-blue-400 font-bold">{Math.round(match.skillScore * 100)}%</p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => onApprove(match.volunteerId)}
          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-mono text-xs font-medium transition-all flex items-center justify-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Approve
        </button>
        <button
          onClick={() => onReject(match.volunteerId)}
          className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-400 rounded-lg font-mono text-xs transition-all"
          title="Dismiss this volunteer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}