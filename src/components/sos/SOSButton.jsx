import { useState, useRef, useEffect } from 'react';

export default function SOSButton({ onSOS }) {
  const [state, setState] = useState('idle');
  const progressRef = useRef(0);
  const animationRef = useRef(null);

  const startHold = () => {
    setState('holding');
    progressRef.current = 0;

    if (navigator.vibrate) navigator.vibrate(50);

    const startTime = Date.now();
    const duration = 2000;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      progressRef.current = Math.min(elapsed / duration, 1);

      if (progressRef.current >= 1) {
        setState('submitted');
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
        onSOS();
        setTimeout(() => setState('idle'), 3000);
      } else {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  const cancelHold = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    setState('idle');
    progressRef.current = 0;
  };

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const circumference = 2 * Math.PI * 36;

  const getButtonStyle = () => {
    const base = 'w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer';
    if (state === 'idle') return `${base} bg-slate-800 border-2 border-red-500/50 hover:border-red-500 hover:bg-slate-700 shadow-lg shadow-red-500/10`;
    if (state === 'holding') return `${base} bg-red-600 border-2 border-red-400 shadow-lg shadow-red-500/50 animate-pulse`;
    if (state === 'submitted') return `${base} bg-emerald-600 border-2 border-emerald-400 shadow-lg shadow-emerald-500/50`;
    return base;
  };

  return (
    <div className="fixed bottom-8 right-8 z-50">
      <div className="relative">
        {/* Progress ring */}
        {state === 'holding' && (
          <svg className="absolute -inset-2 w-24 h-24" viewBox="0 0 96 96">
            <circle
              cx="48" cy="48" r="36"
              fill="none"
              stroke="#EF4444"
              strokeWidth="3"
              strokeDasharray={`${progressRef.current * circumference} ${circumference}`}
              transform="rotate(-90 48 48)"
              strokeLinecap="round"
              className="transition-all duration-100"
            />
          </svg>
        )}

        <button
          className={getButtonStyle()}
          onMouseDown={startHold}
          onMouseUp={cancelHold}
          onMouseLeave={cancelHold}
          onTouchStart={startHold}
          onTouchEnd={cancelHold}
        >
          {state === 'idle' && (
            <span className="font-mono text-sm font-bold text-red-400 tracking-wider">SOS</span>
          )}
          {state === 'holding' && (
            <span className="font-mono text-sm font-bold text-white">
              {Math.ceil((1 - progressRef.current) * 2)}s
            </span>
          )}
          {state === 'submitted' && (
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      </div>

      <p className="text-xs text-center mt-3 font-mono text-slate-500">
        {state === 'idle' && 'Hold 2s emergency'}
        {state === 'holding' && 'Keep holding...'}
        {state === 'submitted' && 'SOS activated!'}
      </p>
    </div>
  );
}