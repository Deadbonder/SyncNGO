import { useState, useRef } from 'react';

export default function VoiceRecorder({ onRecordingComplete }) {
  const [isRecording, setIsRecording] = useState(false);
  const [timer, setTimer] = useState(0);
  const [error, setError] = useState(null);
  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Try opus first, fallback to default
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = ''; // Let browser choose
        }
      }

      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = mediaRecorder;

      const chunks = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
        try {
          await onRecordingComplete(blob);
        } catch (err) {
          console.error('Processing error:', err);
          setError('Processing failed. Try again.');
        }
      };
      mediaRecorder.onerror = (e) => {
        console.error('Recording error:', e);
        setError('Recording failed');
      };

      mediaRecorder.start();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setTimer(t => t + 1);
      }, 1000);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setError('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      clearInterval(timerRef.current);
      setIsRecording(false);
      setTimer(0);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onMouseDown={startRecording}
        onMouseUp={stopRecording}
        onMouseLeave={stopRecording}
        onTouchStart={startRecording}
        onTouchEnd={stopRecording}
        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer group ${
          isRecording
            ? 'bg-red-600 shadow-lg shadow-red-500/50 animate-pulse'
            : 'bg-slate-800 border-2 border-slate-700 hover:border-emerald-500/50 hover:bg-slate-700'
        }`}
      >
        <div className={`w-10 h-10 rounded-full transition-all duration-300 ${
          isRecording ? 'bg-white scale-90' : 'bg-red-500 group-hover:bg-emerald-500'
        }`} />
      </button>
      <p className={`mt-4 text-sm font-mono ${isRecording ? 'text-red-400' : error ? 'text-red-400' : 'text-slate-500'}`}>
        {error || (isRecording ? `Recording... ${timer}s` : 'Hold to record')}
      </p>
      {isRecording && (
        <div className="flex items-center gap-2 mt-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-xs font-mono text-slate-500">Release to process</span>
        </div>
      )}
    </div>
  );
}