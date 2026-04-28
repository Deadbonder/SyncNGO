const API_KEY = import.meta.env.VITE_GOOGLE_SPEECH_API_KEY;
const ENDPOINT = 'https://speech.googleapis.com/v1/speech:recognize';

export async function transcribeAudio(audioBlob) {
  // If no API key or demo mode, use Web Speech API fallback
  if (!API_KEY || API_KEY === 'demo' || API_KEY === 'demo-key') {
    return await transcribeWithWebSpeech();
  }

  try {
    const audioBase64 = await blobToBase64(audioBlob);

    const requestBody = {
      config: {
        encoding: 'WEBM_OPUS',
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

    if (!response.ok) {
      throw new Error(`Speech API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.results && data.results.length > 0) {
      return data.results[0].alternatives[0].transcript;
    }

    throw new Error('No speech recognized');
  } catch (err) {
    console.error('Speech API failed, using fallback:', err);
    return await transcribeWithWebSpeech();
  }
}

// Fallback using Web Speech API
function transcribeWithWebSpeech() {
  return new Promise((resolve, reject) => {
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      resolve(transcript);
    };

    recognition.onerror = (err) => {
      reject(new Error('Web Speech recognition failed: ' + err.error));
    };

    recognition.onend = () => {
      reject(new Error('No speech detected'));
    };

    // Start recognition - user needs to have microphone permission
    try {
      recognition.start();
      // Auto-stop after 5 seconds
      setTimeout(() => recognition.stop(), 5000);
    } catch (e) {
      reject(new Error('Speech recognition not available'));
    }
  });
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