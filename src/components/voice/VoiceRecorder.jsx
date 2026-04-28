import { useState, useRef } from 'react';

export default function VoiceRecorder({ onRecordingComplete }) {
  const [isRecording, setIsRecording] = useState(false);
  const [timer, setTimer] = useState(0);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const cleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
  };

  const resetState = () => {
    cleanup();
    setError(null);
    setProcessing(false);
    setIsRecording(false);
    setTimer(0);
  };

  const startRecording = async () => {
    try {
      setError(null);
      cleanup(); // Clean up any previous state

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Determine supported mime type
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = '';
        }
      }

      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Guard against double-triggering
        if (mediaRecorderRef.current !== mediaRecorder) return;

        setIsRecording(false);
        setProcessing(true);

        // Clean up stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }

        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });

        try {
          await onRecordingComplete(blob);
        } catch (err) {
          console.error('Processing failed:', err);
          setError('Processing failed. Tap mic to retry.');
        } finally {
          setProcessing(false);
        }
      };

      mediaRecorder.onerror = (e) => {
        console.error('MediaRecorder error:', e.error);
        // Don't cleanup here - onstop will be called and will handle it
        setError('Recording failed. Tap mic to retry.');
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setTimer(0);

      timerRef.current = setInterval(() => {
        setTimer(t => t + 1);
      }, 1000);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setError('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    clearInterval(timerRef.current);
    setIsRecording(false);
    setTimer(0);
  };

  const handleClick = () => {
    if (error || processing) {
      resetState();
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onMouseDown={startRecording}
        onMouseUp={stopRecording}
        onMouseLeave={() => isRecording && stopRecording()}
        onTouchStart={startRecording}
        onTouchEnd={stopRecording}
        onClick={handleClick}
        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
          isRecording
            ? 'bg-red-600 shadow-lg shadow-red-500/50 animate-pulse'
            : processing
              ? 'bg-amber-600 shadow-lg shadow-amber-500/50'
              : error
                ? 'bg-slate-800 border-2 border-red-500/50 hover:border-red-500'
                : 'bg-slate-800 border-2 border-slate-700 hover:border-emerald-500/50'
        }`}
      >
        {isRecording ? (
          <div className="w-10 h-10 rounded-full bg-white scale-90 animate-pulse" />
        ) : processing ? (
          <svg className="w-8 h-8 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        ) : (
          <div className={`w-10 h-10 rounded-full ${error ? 'bg-slate-600' : 'bg-red-500'} transition-colors`} />
        )}
      </button>

      <p className={`mt-4 text-sm font-mono ${isRecording ? 'text-red-400' : error ? 'text-red-400' : 'text-slate-500'}`}>
        {error || (isRecording ? `Recording... ${timer}s` : processing ? 'Processing...' : 'Hold to record')}
      </p>

      {isRecording && (
        <div className="flex items-center gap-2 mt-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-xs font-mono text-slate-500">Release to process</span>
        </div>
      )}

      {error && (
        <p className="mt-1 text-xs font-mono text-slate-500">Tap to reset and try again</p>
      )}
    </div>
  );
}