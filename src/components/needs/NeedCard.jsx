export default function NeedCard({ need }) {
  const urgencyStyles = {
    high: {
      border: 'border-red-500/50',
      bg: 'bg-red-950/30',
      badge: 'bg-red-600 text-white',
      glow: 'shadow-red-500/20',
      indicator: 'bg-red-500',
      pulse: true,
    },
    medium: {
      border: 'border-amber-500/50',
      bg: 'bg-amber-950/30',
      badge: 'bg-amber-600 text-white',
      glow: 'shadow-amber-500/20',
      indicator: 'bg-amber-500',
      pulse: false,
    },
    low: {
      border: 'border-emerald-500/50',
      bg: 'bg-emerald-950/30',
      badge: 'bg-emerald-600 text-white',
      glow: 'shadow-emerald-500/20',
      indicator: 'bg-emerald-500',
      pulse: false,
    },
  };

  const style = urgencyStyles[need.urgency] || urgencyStyles.low;

  return (
    <div className={`relative rounded-xl border ${style.border} ${style.bg} p-4 overflow-hidden transition-all duration-200 hover:scale-[1.01] group`}>
      {/* Urgency indicator bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${style.indicator}`} />

      {/* SOS badge */}
      {need.isSOS && (
        <div className="absolute -top-1 -right-1 px-3 py-1 bg-red-600 text-white text-xs font-mono font-bold rounded-bl-lg animate-pulse">
          SOS
        </div>
      )}

      {/* Content */}
      <div className="pl-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-white uppercase tracking-wide">
              {need.type}
            </span>
            <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${style.badge}`}>
              {need.urgency}
            </span>
          </div>
          <span className={`text-xs font-mono ${need.status === 'assigned' ? 'text-emerald-400' : 'text-slate-500'}`}>
            {need.status}
          </span>
        </div>

        <p className="text-slate-400 text-sm mt-2 leading-relaxed">
          {need.description}
        </p>

        {need.location && (
          <div className="flex items-center gap-2 mt-3 text-xs text-slate-500">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="font-mono">
              {need.location.lat?.toFixed(4)}, {need.location.lng?.toFixed(4)}
            </span>
          </div>
        )}

        {need.images && need.images.length > 0 && (
          <div className="flex items-center gap-2 mt-3">
            <div className="flex -space-x-2">
              {need.images.slice(0, 3).map((img, i) => (
                <div key={i} className="w-10 h-10 rounded-lg border-2 border-slate-800 overflow-hidden bg-slate-800">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
            {need.images.length > 3 && (
              <span className="text-xs text-slate-500 font-mono">+{need.images.length - 3}</span>
            )}
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-slate-800/50 flex items-center justify-between">
          <span className="text-xs text-slate-600 font-mono">
            {need.createdAt?.toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
          {need.status === 'pending' && (
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Awaiting response
            </span>
          )}
          {need.status === 'assigned' && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Volunteer assigned
            </span>
          )}
        </div>
      </div>
    </div>
  );
}