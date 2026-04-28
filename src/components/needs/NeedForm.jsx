import { useState, useRef } from 'react';
import VoiceRecorder from '../voice/VoiceRecorder';
import ProcessingIndicator from '../voice/ProcessingIndicator';
import { transcribeAudio } from '../../services/speechService';
import { translateText } from '../../services/translateService';
import { extractNeedData } from '../../services/aiService';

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
  const [inputMode, setInputMode] = useState('voice'); // 'voice' | 'text' | 'image'
  const [stage, setStage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [selectedLang, setSelectedLang] = useState('en-US');
  const [textInput, setTextInput] = useState('');
  const [imageData, setImageData] = useState(null); // base64 string
  const [imageCaption, setImageCaption] = useState('');
  const fileInputRef = useRef(null);

  const handleRecordingComplete = async (audioBlob) => {
    setError(null);
    try {
      setStage('Transcribing');

      let transcript;
      if (selectedLang === 'hi-en') {
        try {
          transcript = await transcribeAudio(audioBlob, 'hi-IN');
        } catch {
          transcript = await transcribeAudio(audioBlob, 'en-US');
        }
      } else {
        transcript = await transcribeAudio(audioBlob, selectedLang);
      }

      setStage('Translating');
      const translated = await translateText(transcript);

      setStage('Analyzing');
      const extracted = await extractNeedData(translated);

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

  const handleTextSubmit = async (e) => {
    e?.preventDefault();
    if (!textInput.trim()) return;
    setError(null);

    try {
      setStage('Analyzing');
      // Text mode: skip transcription, go straight to translation → AI
      const translated = await translateText(textInput.trim());
      const extracted = await extractNeedData(translated);

      setPreview({
        ...extracted,
        transcript: textInput.trim(),
        originalTranscript: textInput.trim(),
      });
      setStage(null);
      setTextInput('');
    } catch (err) {
      console.error('Text processing failed:', err);
      setError(err.message || 'Processing failed. Please try again.');
      setStage(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!preview) return;
    onSubmit(preview);
    setPreview(null);
  };

  const handleCancel = () => {
    setPreview(null);
    setError(null);
    setTextInput('');
    setImageData(null);
    setImageCaption('');
  };

  const handleModeSwitch = (mode) => {
    setInputMode(mode);
    setError(null);
    setTextInput('');
    if (mode !== 'image') setImageData(null);
    if (mode !== 'image') setImageCaption('');
  };

  const handleImageCapture = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image too large — max 5MB. Please choose a smaller file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageData(ev.target?.result);
      setError(null);
    };
    reader.onerror = () => {
      setError('Failed to read image. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleImageSubmit = async (e) => {
    e?.preventDefault();
    if (!imageData) return;
    setError(null);

    try {
      setStage('Analyzing');
      // Use caption as description if provided, otherwise AI analyzes just the image
      let textToAnalyze = imageCaption.trim();
      // For image-only, pass the caption to AI. The aiService would ideally
      // receive the image directly, but since base64 + AI is prototype-complex,
      // we use caption as primary and note the image is attached.
      const extracted = await extractNeedData(
        textToAnalyze || 'Image shows a humanitarian need. Please identify the type, urgency, and location.'
      );

      setPreview({
        ...extracted,
        transcript: imageCaption.trim() || '[Image description]',
        originalTranscript: imageCaption.trim() || '[Image — no caption provided]',
        images: [imageData],
      });
      setStage(null);
    } catch (err) {
      console.error('Image processing failed:', err);
      setError(err.message || 'Image analysis failed. Please try again or add a text description.');
      setStage(null);
    }
  };

  return (
    <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50">
      {!preview ? (
        <>
          {error && (
            <div className="mb-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg flex items-start justify-between gap-2">
              <p className="text-red-400 text-sm font-mono">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-400 shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}

          {/* Voice / Text / Image toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-900/60 rounded-lg mb-5 border border-slate-700/50">
            <button
              onClick={() => handleModeSwitch('voice')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md font-mono text-sm font-medium transition-all ${
                inputMode === 'voice'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              Voice
            </button>
            <button
              onClick={() => handleModeSwitch('text')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md font-mono text-sm font-medium transition-all ${
                inputMode === 'text'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Text
            </button>
            <button
              onClick={() => handleModeSwitch('image')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md font-mono text-sm font-medium transition-all ${
                inputMode === 'image'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Image
            </button>
          </div>

          {/* Language selector */}
          <div className="mb-4">
            <label className="text-xs font-mono text-slate-500 mb-2 block">
              {inputMode === 'image' ? 'Caption Language' : inputMode === 'voice' ? 'Speech Language' : 'Input Language'}
            </label>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-slate-300 focus:border-emerald-500 focus:outline-none"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
            {selectedLang === 'hi-en' && (
              <p className="text-xs text-amber-400 mt-1">
                🔤 Hinglish mode: Speak or type in mixed Hindi-English
              </p>
            )}
          </div>

          {/* Voice input mode */}
          {inputMode === 'voice' && (
            <>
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
          )}

          {/* Text input mode */}
          {inputMode === 'text' && (
            <form onSubmit={handleTextSubmit} className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </div>
                  <p className="text-sm text-slate-400 font-mono">
                    Type your need in {LANGUAGE_LABELS[selectedLang] || selectedLang}
                  </p>
                </div>

                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={
                    selectedLang === 'en-US'
                      ? 'e.g. I need water and blankets for 20 families near the community center'
                      : selectedLang === 'hi-IN' || selectedLang === 'hi-en'
                      ? 'उदाहरण: मुझे 20 परिवारों के लिए पानी और कंबल चाहिए'
                      : 'Describe your need here...'
                  }
                  rows={4}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm font-mono text-slate-200 placeholder-slate-600 focus:border-emerald-500 focus:outline-none resize-none leading-relaxed"
                />

                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs text-slate-600 font-mono">
                    {textInput.length > 0 ? `${textInput.length} characters` : 'Be specific about location, urgency, and resources needed'}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={!textInput.trim() || stage}
                className={`w-full py-3 rounded-lg font-mono font-medium transition-all flex items-center justify-center gap-2 ${
                  textInput.trim() && !stage
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30'
                    : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                {stage ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    Analyze & Preview
                  </>
                )}
              </button>
            </form>
          )}

          {/* Image input mode */}
          {inputMode === 'image' && (
            <form onSubmit={handleImageSubmit} className="space-y-4">
              {/* Hidden file input for camera/gallery */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageCapture}
                className="hidden"
              />

              {!imageData ? (
                /* No image yet — show capture button */
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-600/20 flex items-center justify-center">
                      <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <p className="text-sm text-slate-400 font-mono">
                      Take or upload a photo of the situation
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-10 border-2 border-dashed border-slate-600 hover:border-amber-500 rounded-xl flex flex-col items-center justify-center gap-3 transition-all group"
                  >
                    <div className="w-14 h-14 rounded-full bg-slate-800 group-hover:bg-amber-600/20 flex items-center justify-center transition-all">
                      <svg className="w-7 h-7 text-slate-500 group-hover:text-amber-400 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-mono text-slate-400 group-hover:text-slate-300">Tap to capture or upload</p>
                      <p className="text-xs font-mono text-slate-600 mt-1">Camera or gallery • Max 5MB</p>
                    </div>
                  </button>
                </div>
              ) : (
                /* Image captured — show preview + caption */
                <div className="space-y-4">
                  {/* Image preview */}
                  <div className="relative rounded-xl overflow-hidden border border-slate-600">
                    <img
                      src={imageData}
                      alt="Captured need"
                      className="w-full h-48 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImageData(null)}
                      className="absolute top-2 right-2 w-8 h-8 bg-slate-900/80 hover:bg-red-600 rounded-full flex items-center justify-center transition-all"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {/* Caption field */}
                  <div>
                    <p className="text-xs font-mono text-slate-500 mb-2">
                      Add a caption describing the need
                      <span className="text-slate-600 ml-1">(optional)</span>
                    </p>
                    <textarea
                      value={imageCaption}
                      onChange={(e) => setImageCaption(e.target.value)}
                      placeholder={
                        selectedLang === 'en-US'
                          ? 'e.g. Flooding on Main Street, 30 families need rescue'
                          : selectedLang === 'hi-IN' || selectedLang === 'hi-en'
                          ? 'उदाहरण: मेन स्ट्रीट पर बाढ़, 30 परिवारों को बचाना है'
                          : 'Describe what you see in the image...'
                      }
                      rows={3}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm font-mono text-slate-200 placeholder-slate-600 focus:border-emerald-500 focus:outline-none resize-none leading-relaxed"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={stage}
                    className={`w-full py-3 rounded-lg font-mono font-medium transition-all flex items-center justify-center gap-2 ${
                      !stage
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30'
                        : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {stage ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        Analyze & Preview
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          )}
        </>
      ) : (
        /* Preview state */
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-4">
            {preview.images && preview.images.length > 0 && (
              <div className="mb-3 rounded-lg overflow-hidden border border-slate-700">
                <img
                  src={preview.images[0]}
                  alt="Attached"
                  className="w-full h-36 object-cover"
                />
              </div>
            )}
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
              {preview.images && preview.images.length > 0 && (
                <span className="px-2 py-1 bg-amber-600/20 border border-amber-500/30 rounded text-amber-400 text-xs font-mono">
                  📷 Photo attached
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