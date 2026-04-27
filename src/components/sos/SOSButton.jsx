import { useState, useRef, useEffect } from 'react';

export default function SOSButton({ onSOS }) {
  const [state, setState] = useState('idle'); // idle, holding, submitted
  const progressRef = useRef(0);
  const animationRef = useRef(null);

  const startHold = () => {
    setState('holding');
    progressRef.current = 0;

    // Vibrate if supported
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    // Animate progress circle
    const startTime = Date.now();
    const duration = 2000; // 2 seconds

    const animate = () => {
      const elapsed = Date.now() - startTime;
      progressRef.current = Math.min(elapsed / duration, 1);

      if (progressRef.current >= 1) {
        // Success - submit SOS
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
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setState('idle');
    progressRef.current = 0;
  };

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const getButtonStyle = () => {
    const base = 'w-16 h-16 rounded-full flex items-center justify-center transition';
    if (state === 'idle') return `${base} bg-gray-400 hover:bg-gray-500`;
    if (state === 'holding') return `${base} bg-red-500`;
    if (state === 'submitted') return `${base} bg-green-500`;
    return base;
  };

  const circumference = 2 * Math.PI * 30; // r=30

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <div className="relative">
        {/* Progress ring */}
        {state === 'holding' && (
          <svg className="absolute -inset-1 w-full h-full" viewBox="0 0 64 64">
            <circle
              cx="32" cy="32" r="30"
              fill="none"
              stroke="#EF4444"
              strokeWidth="4"
              strokeDasharray={`${progressRef.current * circumference} ${circumference}`}
              transform="rotate(-90 32 32)"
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
          {state === 'idle' && <span className="text-white font-bold text-sm">SOS</span>}
          {state === 'holding' && (
            <span className="text-white font-bold">Hold</span>
          )}
          {state === 'submitted' && (
            <span className="text-white text-xl">✓</span>
          )}
        </button>
      </div>
      <p className="text-xs text-center mt-1 text-gray-500">
        {state === 'idle' && 'Hold 2s for emergency'}
        {state === 'holding' && `Hold... ${Math.ceil((1 - progressRef.current) * 2)}s`}
        {state === 'submitted' && 'SOS Sent!'}
      </p>
    </div>
  );
}
