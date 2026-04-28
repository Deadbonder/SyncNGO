const API_KEY = import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY;
const ENDPOINT = 'https://translation.googleapis.com/language/translate/v2';

export async function translateText(text, targetLang = 'en') {
  // If no API key or demo mode, return original text
  if (!API_KEY || API_KEY === 'demo' || API_KEY === 'demo-key') {
    console.log('Translate: using demo mode, returning original text');
    return text;
  }

  try {
    const response = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text,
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