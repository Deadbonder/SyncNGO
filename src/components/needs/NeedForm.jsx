import { useState } from 'react';
import VoiceRecorder from '../voice/VoiceRecorder';
import ProcessingIndicator from '../voice/ProcessingIndicator';
import { transcribeAudio } from '../../services/speechService';
import { translateText } from '../../services/translateService';
import { extractNeedData } from '../../services/aiService';
import { savePendingNeed, isOffline } from '../../utils/offlineStorage';

export default function NeedForm({ onSubmit }) {
  const [stage, setStage] = useState(null);
  const [preview, setPreview] = useState(null);

  const handleRecordingComplete = async (audioBlob) => {
    try {
      setStage('Transcribing');
      const transcript = await transcribeAudio(audioBlob);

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

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      {!preview ? (
        <>
          <VoiceRecorder onRecordingComplete={handleRecordingComplete} />
          {stage && <ProcessingIndicator stage={stage} />}
        </>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="bg-gray-50 p-3 rounded">
            <p><strong>Type:</strong> {preview.type}</p>
            <p><strong>Urgency:</strong> {preview.urgency}</p>
            <p><strong>Location:</strong> {preview.location}</p>
            <p className="text-sm text-gray-500 mt-2"><em>"{preview.description}"</em></p>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2 bg-green-600 text-white rounded">
              Submit Need
            </button>
            <button type="button" onClick={() => setPreview(null)} className="flex-1 py-2 bg-gray-300 rounded">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
