import { detectHinglish } from './speechService';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

export async function extractNeedData(text) {
  // If no API key or demo mode, use fallback
  if (!API_KEY || API_KEY === 'demo' || API_KEY === 'demo-key') {
    console.log('AI Extract: using demo mode fallback');
    return fallbackExtract(text);
  }

  try {
    // Add Hinglish detection to prompt
    const isHinglish = detectHinglish(text);
    const langHint = isHinglish ? ' (Note: This may be in Hinglish - mixed Hindi in romanized format)' : '';

    const prompt = `You are an NGO field report analyzer. Extract from the following text:
- type: one of [medical, food, shelter, rescue, supplies, other]
- urgency: one of [high, medium, low]
- location: any location mentioned (or "unknown")
- description: brief summary${langHint}

Return ONLY valid JSON like: {"type":"medical","urgency":"high","location":"near tent 5","description":"..."}

Text: "${text}"`;

    const response = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { response_mime_type: 'application/json' },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    let textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (textResponse) {
      textResponse = textResponse.replace(/```json\n?|```\n?/g, '').trim();
    }

    return JSON.parse(textResponse);
  } catch (err) {
    console.error('AI Extract failed, using fallback:', err);
    return fallbackExtract(text);
  }
}

function fallbackExtract(text) {
  const lowerText = text.toLowerCase();
  let type = 'other';
  let urgency = 'medium';

  // Hinglish detection
  const isHinglish = detectHinglish(text);

  // Medical keywords (including Hinglish)
  if (/medical|injury|ambulance|sick|doctor|hospital|dawai|daawai|ilaj|treatment/i.test(lowerText)) {
    type = 'medical';
  }
  // Food keywords (including Hinglish)
  else if (/food|hunger|meal|water|hungry|thirsty|khana|pani|roti|sabzi/i.test(lowerText)) {
    type = 'food';
  }
  // Shelter keywords (including Hinglish)
  else if (/shelter|roof|rain|housing|tent|jhopri|chhaya|makan|ghadi/i.test(lowerText)) {
    type = 'shelter';
  }
  // Rescue keywords (including Hinglish)
  else if (/rescue|trapped|evacuation|help|sos|emergency|naukri|save|bacna|bacha| Bachao/i.test(lowerText)) {
    type = 'rescue';
  }
  // Supplies keywords (including Hinglish)
  else if (/supplies|clothes|blanket|equipment|kapda|kambal|chesra|sewan|samagri/i.test(lowerText)) {
    type = 'supplies';
  }

  // Urgency detection (including Hinglish)
  if (/urgent|emergency|critical|dying|immediate|sos|jaldi|tawaja|critical|bahut|adhik/i.test(lowerText)) {
    urgency = 'high';
  }
  else if (/low|minor|small|not urgent|kam|thoda|chhota/i.test(lowerText)) {
    urgency = 'low';
  }

  // Try to extract location from text
  let location = 'unknown';
  const locationPatterns = [
    /(?:near|in|at|around|here|there)\s+([A-Za-z0-9\s]+?)(?:\s|,|\.|and|$)/i,
    /location[:\s]+([A-Za-z0-9\s]+?)(?:\s|,|\.|and|$)/i,
    /(?:tent|house|building|school|church|mandir|mosque|shop|store|floor|room|area)\s+([^,.\n]+)/i,
    /([A-Za-z]+(?:nagar|ganj|chowk|bazaar|puram|colony|gate|marg|road|street|hamlet|village))/i,
  ];

  for (const pattern of locationPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      location = match[1].trim();
      if (location.length > 3 && location.length < 50) break;
    }
  }

  // Translate Hinglish to English for description
  let description = translateHinglishToEnglish(text);
  description = description.slice(0, 150);

  return { type, urgency, location, description };
}

// Translate romanized Hinglish/Hindi words to English
function translateHinglishToEnglish(text) {
  if (!text) return text;

  // Common Hinglish to English translations (ordered by specificity)
  const replacements = [
    // Medical terms
    [/\bdawai\b/gi, 'medicine'],
    [/\bdaawai\b/gi, 'medicine'],
    [/\bilaj\b/gi, 'treatment'],
    [/\bbimar\b/gi, 'sick'],
    // Food terms
    [/\bkhana\b/gi, 'food'],
    [/\bpani\b/gi, 'water'],
    [/\broti\b/gi, 'bread'],
    [/\bsabzi\b/gi, 'vegetables'],
    [/\bbhukkh\b/gi, 'hungry'],
    [/\bpyas\b/gi, 'thirsty'],
    // Shelter terms
    [/\bjhopdi\b/gi, 'tent'],
    [/\bjhopri\b/gi, 'tent'],
    [/\bchhaya\b/gi, 'shelter'],
    [/\bmakan\b/gi, 'house'],
    [/\bghadi\b/gi, 'house'],
    // Urgency/quantity
    [/\bjaldi\b/gi, 'quickly'],
    [/\btawaja\b/gi, 'urgent'],
    [/\bbahut\b/gi, 'very'],
    [/\badhik\b/gi, 'more'],
    [/\bjarurat\b/gi, 'need'],
    // Common grammar words (apply last)
    [/\bhain\b/gi, 'are'],
    [/\bhai\b/gi, 'is'],
    [/\bmein\b/gi, 'in'],
    [/\bse\b/gi, 'with'],
    [/\bko\b/gi, 'to'],
    [/\bna\b/gi, 'not'],
    [/\baur\b/gi, 'and'],
    [/\ble\b/gi, 'take'],
    [/\bde\b/gi, 'give'],
    [/\btha\b/gi, 'was'],
    [/\bthi\b/gi, 'was'],
    [/\bthe\b/gi, 'were'],
    [/\brha\b/gi, 'is'],
    [/\brhi\b/gi, 'is'],
    [/\bho\b/gi, 'is'],
    [/\bnahi\b/gi, 'not'],
    [/\bsirf\b/gi, 'only'],
    [/\bbas\b/gi, 'only'],
    [/\bbhi\b/gi, 'also'],
    [/\btab\b/gi, 'then'],
    [/\bja\b/gi, 'go'],
    [/\bkarna\b/gi, 'do'],
    [/\bhona\b/gi, 'happen'],
    [/\bchahiye\b/gi, 'needed'],
    [/\bchahiyee\b/gi, 'needed'],
    [/\bka\b/gi, 'of'],
    [/\bki\b/gi, 'of'],
    [/\bke\b/gi, 'of'],
  ];

  let translated = text;
  for (const [pattern, replacement] of replacements) {
    translated = translated.replace(pattern, replacement);
  }

  return translated;
}