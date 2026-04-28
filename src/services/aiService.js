const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

export async function extractNeedData(text) {
  // If no API key or demo mode, use fallback
  if (!API_KEY || API_KEY === 'demo' || API_KEY === 'demo-key') {
    console.log('AI Extract: using demo mode fallback');
    return fallbackExtract(text);
  }

  try {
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

  if (/medical|injury|ambulance|sick|doctor|hospital/i.test(lowerText)) type = 'medical';
  else if (/food|hunger|meal|water|hungry/i.test(lowerText)) type = 'food';
  else if (/shelter|roof|rain|housing|tent/i.test(lowerText)) type = 'shelter';
  else if (/rescue|trapped|evacuation|help|sos|emergency/i.test(lowerText)) type = 'rescue';
  else if (/supplies|clothes|blanket|equipment/i.test(lowerText)) type = 'supplies';

  if (/urgent|emergency|critical|dying|immediate|sos/i.test(lowerText)) urgency = 'high';
  else if (/low|minor|small|not urgent/i.test(lowerText)) urgency = 'low';

  // Try to extract location from text
  let location = 'unknown';
  const locationMatch = text.match(/near|in|at|around\s+([A-Za-z0-9\s]+)/i);
  if (locationMatch && locationMatch[1]) {
    location = locationMatch[1].trim();
  }

  return { type, urgency, location, description: text.slice(0, 100) };
}