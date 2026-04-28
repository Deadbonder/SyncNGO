import { useState } from 'react';
import VoiceRecorder from '../voice/VoiceRecorder';
import ProcessingIndicator from '../voice/ProcessingIndicator';
import { transcribeAudio, SUPPORTED_LANGUAGES } from '../../services/speechService';
import { translateText } from '../../services/translateService';
import { extractNeedData } from '../../services/aiService';
import { savePendingNeed, isOffline } from '../../utils/offlineStorage';

const LANGUAGE_LABELS = {
  'en-US': 'English',
  'hi-IN': 'हिंदी (Hindi)',
  'bn-IN': 'বাংলা (Bengali)',
  'ta-IN': 'தமிழ் (Tamil)',
  'te-IN': 'తెలుగు (Telugu)',
  'mr-IN': 'मराठी (Marathi)',
  'gu-IN': 'ગુજરાતી (Gujarati)',
  'ml-IN': 'മലയാളം (Malayalam)',
  'kn-IN': 'ಕನ್ನಡ (Kannada)',
  'hi-en': '🔤 Hinglish (Mix)',
};

export default function NeedForm({ onSubmit }) {
  const [stage, setStage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [selectedLang, setSelectedLang] = useState('en-US');

  const handleRecordingComplete = async (audioBlob) => {
    setError(null);
    try {
      setStage('Transcribing');

      // For Hinglish mode, use both Hindi and English recognition
      let transcript;
      if (selectedLang === 'hi-en') {
        // Try Hindi first, then English, merge results
        try {
          transcript = await transcribeAudio(audioBlob, 'hi-IN');
        } catch {
          transcript = await transcribeAudio(audioBlob, 'en-US');
        }
      } else {
        transcript = await transcribeAudio(audioBlob, selectedLang);
      }
      console.log('Transcript:', transcript);

      setStage('Translating');
      const translated = await translateText(transcript);
      console.log('Translated:', translated);

      setStage('Analyzing');
      const extracted = await extractNeedData(translated);
      console.log('Extracted:', extracted);

      setPreview({
        ...extracted,
        transcript,
        originalTranscript: transcript,
      });
      setStage(null);
    } catch (err) {
      console.error('Processing failed:', err);
      setError(err.message || 'Processing failed. Please try again.');
      setStage(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!preview) return;

    if (isOffline()) {
      savePendingNeed(preview);
      alert('Saved offline. Will sync when connected.');
      setPreview(null);
      return;
    }

    onSubmit(preview);
    setPreview(null);
  };

  const handleCancel = () => {
    setPreview(null);
    setError(null);
  };

  return (
    <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50">
      {!preview ? (
        <>
          {error && (
            <div className="mb-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg">
              <p className="text-red-400 text-sm font-mono">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-xs text-red-500 mt-1 hover:text-red-400"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Language selector */}
          <div className="mb-4">
            <label className="text-xs font-mono text-slate-500 mb-2 block">Select Language:</label>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-300 focus:border-emerald-500 focus:outline-none"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
            {selectedLang === 'hi-en' && (
              <p className="text-xs text-amber-400 mt-1">
                🔤 Hinglish mode: Speak in mixed Hindi-English for best results
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/20 flex items-center justify-center">
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <p className="text-sm text-slate-400 font-mono">
              Describe in {LANGUAGE_LABELS[selectedLang] || selectedLang}
            </p>
          </div>

          <VoiceRecorder onRecordingComplete={handleRecordingComplete} />
          {stage && <ProcessingIndicator stage={stage} />}

          <div className="mt-3 text-xs text-slate-600 text-center space-y-1">
            <p>Supports: English, Hindi, Hinglish, Bengali, Tamil, Telugu, Marathi</p>
            <p>Best for humanitarian contexts: medical, food, rescue, shelter needs</p>
          </div>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-1 bg-emerald-600/20 border border-emerald-500/30 rounded text-emerald-400 text-xs font-mono font-medium uppercase">
                {preview.type}
              </span>
              <span className={`px-2 py-1 rounded text-xs font-mono font-medium uppercase ${
                preview.urgency === 'high' ? 'bg-red-600/20 border border-red-500/30 text-red-400' :
                preview.urgency === 'medium' ? 'bg-amber-600/20 border border-amber-500/30 text-amber-400' :
                'bg-emerald-600/20 border border-emerald-500/30 text-emerald-400'
              }`}>
                {preview.urgency}
              </span>
              {preview.description?.includes('[Hinglish]') && (
                <span className="px-2 py-1 bg-amber-600/20 border border-amber-500/30 rounded text-amber-400 text-xs font-mono">
                  🔤 Hinglish
                </span>
              )}
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">"{preview.description?.replace('[Hinglish]', '')}"</p>
            {preview.transcript && preview.transcript !== preview.description?.replace('[Hinglish]', '') && (
              <p className="text-xs text-slate-500 mt-2 italic">Original: "{preview.transcript}"</p>
            )}
            {preview.location && preview.location !== 'unknown' && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-700/50">
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                <span className="text-xs text-slate-500 font-mono">{preview.location}</span>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-mono font-medium transition-all shadow-lg shadow-emerald-600/30 hover:shadow-emerald-500/40 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Submit Need
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-mono transition-all"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}