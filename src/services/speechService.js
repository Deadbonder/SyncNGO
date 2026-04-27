const API_KEY = import.meta.env.VITE_GOOGLE_SPEECH_API_KEY;
const ENDPOINT = 'https://speech.googleapis.com/v1/speech:recognize';

export async function transcribeAudio(audioBlob) {
  // WARNING: Audio Format Trap - Google prefers WEBM_OPUS or FLAC
  // MediaRecorder typically outputs webm/opus, configure accordingly
  const audioBase64 = await blobToBase64(audioBlob);

  const requestBody = {
    config: {
      encoding: 'WEBM_OPUS',  // Must match what MediaRecorder produces
      sampleRateHertz: 48000,
      languageCode: 'en-US',
    },
    audio: {
      content: audioBase64,
    },
  };

  const response = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  const data = await response.json();

  if (data.results && data.results.length > 0) {
    return data.results[0].alternatives[0].transcript;
  }

  throw new Error('No speech recognized');
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}