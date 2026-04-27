export default function ProcessingIndicator({ stage }) {
  const stages = ['Transcribing', 'Translating', 'Analyzing'];
  const currentIndex = stages.indexOf(stage);

  return (
    <div className="flex items-center gap-3 p-4 bg-slate-800/50 border border-slate-700/50 rounded-xl mt-4">
      {stages.map((s, i) => (
        <div key={s} className="flex items-center">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-mono font-bold transition-all ${
            i < currentIndex
              ? 'bg-emerald-600 text-white'
              : i === currentIndex
                ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 animate-pulse'
                : 'bg-slate-700 text-slate-500'
          }`}>
            {i < currentIndex ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              i + 1
            )}
          </div>
          <span className={`ml-3 text-sm font-mono ${
            i <= currentIndex ? 'text-slate-300' : 'text-slate-600'
          }`}>
            {s}
          </span>
          {i < stages.length - 1 && (
            <span className={`mx-3 ${i < currentIndex ? 'text-emerald-600' : 'text-slate-700'}`}>→</span>
          )}
        </div>
      ))}
    </div>
  );
}