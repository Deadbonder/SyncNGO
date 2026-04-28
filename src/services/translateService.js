const API_KEY = import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY;
const ENDPOINT = 'https://translation.googleapis.com/language/translate/v2';

// Detect language from text (simple heuristic-based detection)
function detectLanguage(text) {
  // Hindi Unicode range: 0x0900 - 0x097F
  const hindiPattern = /[\u0900-\u097F]/;
  if (hindiPattern.test(text)) {
    return 'hi';
  }
  return 'en';
}

export async function translateText(text, targetLang = 'en') {
  // If no API key or demo mode, return original text
  if (!API_KEY || API_KEY === 'demo' || API_KEY === 'demo-key') {
    // In demo mode, still do basic language detection
    const detectedLang = detectLanguage(text);
    console.log(`Translate (demo): detected ${detectedLang}, returning original`);
    if (detectedLang !== 'en' && targetLang === 'en') {
      console.log('Note: Hindi detected, but translation API not available in demo mode');
    }
    return text;
  }

  // Auto-detect source language
  const detectedLang = detectLanguage(text);
  const sourceLang = detectedLang === 'en' ? 'en' : 'hi';

  // Skip translation if already in target language
  if (sourceLang === targetLang) {
    return text;
  }

  try {
    const response = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text,
        source: sourceLang,
        target: targetLang,
        format: 'text',
      }),
    });

    if (!response.ok) {
      throw new Error(`Translate API error: ${response.status}`);
    }

    const data = await response.json();
    return data.data.translations[0].translatedText;
  } catch (err) {
    console.error('Translate API failed, using original text:', err);
    return text; // Fallback: return original text
  }
}