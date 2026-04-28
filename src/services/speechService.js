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

// Hinglish common words patterns
const HINGLISH_COMMON = [
  'medical', 'doctor', 'hospital', 'ambulance', 'emergency', 'help',
  'food', 'water', 'hungry', 'thirsty', 'meal',
  'shelter', 'tent', 'roof', 'rain', 'house',
  'rescue', 'trapped', 'evacuate', 'save',
  'supplies', 'clothes', 'blanket', 'medicine',
  'urgent', 'important', 'critical', 'sos',
  'location', 'address', 'near', 'here', 'there',
];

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
        languageCode: langCode,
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

    // Clean up any existing recognition instance
    if (window._currentRecognition) {
      try { window._currentRecognition.abort(); } catch (e) {}
    }

    const recognition = new SpeechRecognition();
    window._currentRecognition = recognition;
    recognition.lang = preferredLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    console.log('Using speech recognition with lang:', preferredLang);

    let hasResult = false;

    recognition.onresult = (event) => {
      hasResult = true;
      const transcript = event.results[0][0].transcript;
      const confidence = event.results[0][0].confidence;
      console.log('Speech recognized:', transcript, 'confidence:', confidence);

      // Post-process Hinglish: keep common words as-is, detect Hindi patterns
      const processed = processHinglish(transcript);
      resolve(processed);
    };

    recognition.onerror = (err) => {
      console.error('Web Speech recognition error:', err.error, '(lang:', preferredLang, ')');
      // Only retry once - from Hindi to English
      if (err.error === 'aborted' && preferredLang !== 'en-US') {
        console.log('Retrying with English...');
        // Stop current recognition first
        try { recognition.abort(); } catch (e) {}
        // Start new recognition with English
        recognition.lang = 'en-US';
        try { recognition.start(); } catch (e) {
          reject(new Error('Speech recognition failed to start: ' + e.message));
        }
      } else if (err.error === 'no-speech') {
        // No speech detected - this is not an error, just resolve with empty
        resolve('');
      } else {
        reject(new Error('Speech recognition failed: ' + err.error));
      }
    };

    recognition.onend = () => {
      console.log('Speech recognition ended, hadResult:', hasResult);
      if (!hasResult) {
        resolve(''); // Return empty if no result was captured
      }
    };

    try {
      recognition.start();
      setTimeout(() => {
        if (!hasResult) {
          try { recognition.stop(); } catch (e) {}
        }
      }, 10000);
    } catch (e) {
      reject(new Error('Speech recognition not available: ' + e.message));
    }
  });
}

// Process Hinglish text - normalize spelling, detect language mix
function processHinglish(text) {
  if (!text) return text;

  // Common Hinglish patterns to normalize
  const replacements = [
    [/\bhospital\b/gi, 'hospital'],
    [/\bmedical\b/gi, 'medical'],
    [/\bemergency\b/gi, 'emergency'],
    [/\bsos\b/gi, 'SOS'],
    [/\bhelp\b/gi, 'help'],
    [/\bfood\b/gi, 'food'],
    [/\bwater\b/gi, 'water'],
    [/\bshelter\b/gi, 'shelter'],
    [/\brescue\b/gi, 'rescue'],
    [/\burgent\b/gi, 'urgent'],
    // Hindi transliterations
    [/\bdawai\b/gi, 'medicine'],
    [/\bdaawai\b/gi, 'medicine'],
    [/\bbhasha\b/gi, 'language'],
    [/\bjang\b/gi, 'place'],
    [/\bsamajh\b/gi, 'understand'],
    [/\bbatao\b/gi, 'tell'],
    [/\bkahaan\b/gi, 'where'],
    [/\bkya\b/gi, 'what'],
    [/\bkaisa\b/gi, 'how'],
    [/\bkitna\b/gi, 'how much'],
  ];

  let processed = text;
  for (const [pattern, replacement] of replacements) {
    processed = processed.replace(pattern, replacement);
  }

  return processed;
}

// Detect if text is Hinglish (mix of Hindi romanized + English)
export function detectHinglish(text) {
  if (!text) return false;

  // Count Hindi phonetic words (romanized Hindi common patterns)
  const hindiPhonetic = /(?:aa|ee|ii|oo|uu|ch|sh|th|dh|bh|kh|gh|jh)/i;
  const hasHindiPhonetic = hindiPhonetic.test(text);

  // Common Hinglish indicator words
  const hinglishWords = ['hai', 'hain', 'ka', 'ki', 'ke', 'mein', 'se', 'ko', 'na', 'aur', 'ya', 'le', 'de', 'ki', 'ka', 'tha', 'thi', 'the', 'rha', 'rhi', 'rhe', 'ho', 'hai', 'nahi', 'sirf', 'bas', 'bhi', 'tab', 'ja'];
  const wordCount = text.toLowerCase().split(/\s+/);
  const hinglishWordCount = wordCount.filter(w => hinglishWords.includes(w)).length;

  // If more than 30% words are Hindi phonetic or common Hinglish words, consider it Hinglish
  return hasHindiPhonetic || (hinglishWordCount / wordCount.length > 0.3);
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