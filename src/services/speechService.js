const API_KEY = import.meta.env.VITE_GOOGLE_SPEECH_API_KEY;
const ENDPOINT = 'https://speech.googleapis.com/v1/speech:recognize';

// Common languages for India/humanitarian context
const SUPPORTED_LANGUAGES = {
  'en-US': 'English',
  'hi-IN': 'Hindi',
  'bn-IN': 'Bengali',
  'ta-IN': 'Tamil',
  'te-IN': 'Telugu',
  'mr-IN': 'Marathi',
  'gu-IN': 'Gujarati',
  'ml-IN': 'Malayalam',
  'kn-IN': 'Kannada',
  'pa-IN': 'Punjabi',
};

export async function transcribeAudio(audioBlob, langCode = 'en-US') {
  // If no API key or demo mode, use Web Speech API with specified language
  if (!API_KEY || API_KEY === 'demo' || API_KEY === 'demo-key') {
    return await transcribeWithWebSpeech(langCode);
  }

  try {
    const audioBase64 = await blobToBase64(audioBlob);

    const requestBody = {
      config: {
        encoding: 'WEBM_OPUS',
        sampleRateHertz: 48000,
        languageCode: langCode, // Use the specified language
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
    console.error('Speech API failed, using Web Speech fallback:', err);
    return await transcribeWithWebSpeech(langCode);
  }
}

// Fallback using Web Speech API - supports Hindi and other Indian languages
function transcribeWithWebSpeech(preferredLang = 'en-US') {
  return new Promise((resolve, reject) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      reject(new Error('Speech recognition not supported in this browser'));
      return;
    }

    const recognition = new SpeechRecognition();

    // Use auto-detection for better results (Android Chrome supports this)
    recognition.lang = preferredLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    // Log available languages for debugging
    console.log('Using speech recognition with lang:', preferredLang);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const confidence = event.results[0][0].confidence;
      console.log('Speech recognized:', transcript, 'confidence:', confidence);
      resolve(transcript);
    };

    recognition.onerror = (err) => {
      console.error('Web Speech recognition error:', err.error);
      // Fall back to English if Hindi fails
      if (preferredLang !== 'en-US') {
        console.log('Retrying with English...');
        recognition.lang = 'en-US';
        recognition.start();
      } else {
        reject(new Error('Speech recognition failed: ' + err.error));
      }
    };

    recognition.onend = () => {
      console.log('Speech recognition ended');
    };

    try {
      recognition.start();
      // Give more time for longer recordings (10 seconds)
      setTimeout(() => {
        if (recognitionStarted) {
          recognition.stop();
        }
      }, 10000);
    } catch (e) {
      reject(new Error('Speech recognition not available: ' + e.message));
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

export { SUPPORTED_LANGUAGES };