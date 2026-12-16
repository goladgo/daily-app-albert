import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export const maxDuration = 60;

const PROMPT = `You are a nutrition estimator. The photo may show a plated meal, a packaged food (box, wrapper, bag, bottle, can), or a Nutrition Facts label.
- Packaged food with a visible Nutrition Facts panel: read the printed values exactly. Use the per-serving numbers and, if the package shows servings per container or the photo shows a multi-pack, assume ONE serving or ONE item unless the user note says otherwise. Put the serving in the name, e.g. "Jimmy Dean Sausage, Egg & Cheese Croissant (1 sandwich)".
- Packaged food with only the front of the box visible: identify the brand and product from the text and use the label values you know for that exact product. Say "(from box, verify)" in the name if you are not sure.
- Plated or unpackaged food: list each distinct food or drink and estimate portion size from visual cues (plate, utensils, hands).
Reply with ONLY JSON, no prose, in this exact shape:
{"items":[{"name":"short food name with portion","calories":number,"protein":number,"carbs":number,"fat":number}]}
Grams for protein, carbs, fat. Use whole numbers. If you cannot see any food or label, return {"items":[]}.`;

export async function POST(req) {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Photo estimates are not set up yet (AI_GATEWAY_API_KEY missing).' }, { status: 503 });
  }
  const { image, note } = await req.json();
  if (typeof image !== 'string' || !image.startsWith('data:image/')) {
    return NextResponse.json({ error: 'image data URL required' }, { status: 400 });
  }
  if (image.length > 3_500_000) {
    return NextResponse.json({ error: 'Image too large' }, { status: 413 });
  }
  const model = process.env.FOOD_AI_MODEL || 'google/gemini-2.5-flash';
  try {
    const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: PROMPT + (note ? `\nUser note: ${String(note).slice(0, 200)}` : '') },
              { type: 'image_url', image_url: { url: image } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      console.error('AI gateway error', res.status, t.slice(0, 500));
      let msg = '';
      try { msg = JSON.parse(t)?.error?.message || ''; } catch (e) {}
      const billing = res.status === 402 || res.status === 403;
      return NextResponse.json(
        { error: billing && msg ? `AI Gateway says: ${msg}` : `AI request failed (${res.status})${msg ? `: ${msg}` : ''}` },
        { status: 502 }
      );
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || '';
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : { items: [] };
    const items = (Array.isArray(parsed.items) ? parsed.items : []).slice(0, 15).map((i) => ({
      name: String(i.name || 'Food').slice(0, 120),
      calories: Math.max(0, Math.round(Number(i.calories) || 0)),
      protein: Math.max(0, Math.round(Number(i.protein) || 0)),
      carbs: Math.max(0, Math.round(Number(i.carbs) || 0)),
      fat: Math.max(0, Math.round(Number(i.fat) || 0)),
    }));
    return NextResponse.json({ items });
  } catch (e) {
    return NextResponse.json({ error: 'Could not read that photo. Try again or enter it manually.' }, { status: 500 });
  }
}
