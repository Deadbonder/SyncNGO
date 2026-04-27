import { useState, useRef } from 'react';

export default function VoiceRecorder({ onRecordingComplete }) {
  const [isRecording, setIsRecording] = useState(false);
  const [timer, setTimer] = useState(0);
  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      mediaRecorderRef.current = mediaRecorder;

      const chunks = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await onRecordingComplete(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setTimer(t => t + 1);
      }, 1000);
    } catch (err) {
      console.error('Failed to start recording:', err);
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
      <p className={`mt-4 text-sm font-mono ${isRecording ? 'text-red-400' : 'text-slate-500'}`}>
        {isRecording ? `Recording... ${timer}s` : 'Hold to record'}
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