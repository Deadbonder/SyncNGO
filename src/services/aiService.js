const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

export async function extractNeedData(text) {
  const prompt = `You are an NGO field report analyzer. Extract from the following text:
- type: one of [medical, food, shelter, rescue, supplies, other]
- urgency: one of [high, medium, low]
- location: any location mentioned (or "unknown")
- description: brief summary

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

  const data = await response.json();
  let textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

  // WARNING 2: Gemini JSON Trap - strip markdown backticks before parsing
  if (textResponse) {
    textResponse = textResponse.replace(/```json\n?|```\n?/g, '').trim();
  }

  try {
    return JSON.parse(textResponse);
  } catch {
    // Fallback: regex-based keyword extraction
    return fallbackExtract(text);
  }
}

function fallbackExtract(text) {
  const lowerText = text.toLowerCase();
  let type = 'other';
  let urgency = 'medium';

  if (/medical|injury|ambulance|sick/i.test(lowerText)) type = 'medical';
  else if (/food|hunger|meal|water/i.test(lowerText)) type = 'food';
  else if (/shelter|roof|rain|housing/i.test(lowerText)) type = 'shelter';
  else if (/rescue|trapped|evacuation/i.test(lowerText)) type = 'rescue';
  else if (/supplies|clothes|blanket/i.test(lowerText)) type = 'supplies';

  if (/urgent|emergency|critical|dying|immediate/i.test(lowerText)) urgency = 'high';
  else if (/low|minor|small/i.test(lowerText)) urgency = 'low';

  return { type, urgency, location: 'unknown', description: text.slice(0, 100) };
}