// AI deck mockup: takes a homeowner's photo and returns an edited "after" image from OpenAI.
// Needs OPENAI_API_KEY in the Vercel project. Optional: OPENAI_IMAGE_MODEL, REDO_HOURLY_PER_IP, REDO_DAILY_CAP.
// Limits below are per server instance, so they slow abuse but are not a hard cap.
// Set a monthly usage limit in your OpenAI dashboard as the real safety net.

const hits = new Map();
let day = '', dayCount = 0;

const MATERIALS = { pt: 'pressure-treated wood', cedar: 'cedar wood', composite: 'composite' };
const RAILS = {
  wood: 'a matching wood railing with square balusters',
  aluminum: 'a black aluminum railing with thin vertical balusters',
  cable: 'black posts with horizontal stainless steel cable railing',
  glass: 'glass panel railing with slim black posts',
  none: 'no railing'
};
const clean = (v, n = 40) => String(v ?? '').replace(/[^\w\s,.-]/g, '').slice(0, n).trim();

function buildPrompt(b) {
  const material = MATERIALS[b.mat] || 'composite';
  const color = clean(b.color, 30).toLowerCase() || 'natural';
  const rail = RAILS[b.rail] || RAILS.aluminum;
  const stairs = b.stairs ? 'Include a set of wide stairs from the deck down to the yard.' : '';
  const keep = 'Keep the house, siding, windows, doors, yard, plants, trees, sky, lighting and camera angle exactly the same. Photorealistic, natural daylight, like a professional contractor portfolio photo. Do not add furniture, people, text, logos or watermarks.';
  if (b.mode === 'new') {
    const w = Math.min(40, Math.max(8, +b.w || 16)), d = Math.min(30, Math.max(6, +b.d || 12));
    const height = b.raised ? 'raised about 3 feet off the ground on posts' : 'low, close to ground level';
    return `This is a photo of a house and backyard. Add a new deck attached to the house, about ${w} feet wide and ${d} feet deep, ${height}, placed where a deck would naturally go. Use new ${color} ${material} deck boards, matching fascia boards, and ${rail}. ${stairs} ${keep}`;
  }
  return `This is a photo of a house with an existing deck. Show the same deck completely rebuilt as a brand-new deck. Keep the deck's footprint, shape, size, height and position the same. Replace all deck boards with new ${color} ${material} boards, use new matching fascia boards and clean posts, and replace the railing with ${rail}. ${stairs} ${keep}`;
}

async function callOpenAI(key, model, imgBuf, prompt, full) {
  const fd = new FormData();
  fd.append('model', model);
  fd.append('image', new Blob([imgBuf], { type: 'image/jpeg' }), 'deck.jpg');
  fd.append('prompt', prompt);
  if (full) { fd.append('size', 'auto'); fd.append('quality', 'medium'); fd.append('output_format', 'jpeg'); }
  const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.status(405).json({ ok: false }); return; }
  const key = process.env.OPENAI_API_KEY;
  if (!key) { res.status(503).json({ ok: false, error: 'not_configured' }); return; }

  // simple limits
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now(), perHour = +process.env.REDO_HOURLY_PER_IP || 6, cap = +process.env.REDO_DAILY_CAP || 150;
  const recent = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  if (recent.length >= perHour || dayCount >= cap) { res.status(429).json({ ok: false, error: 'rate_limited' }); return; }

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b.image !== 'string') { res.status(400).json({ ok: false, error: 'no_image' }); return; }
  const m = b.image.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/);
  if (!m) { res.status(400).json({ ok: false, error: 'bad_image' }); return; }
  const imgBuf = Buffer.from(m[2], 'base64');
  if (imgBuf.length > 4 * 1024 * 1024) { res.status(413).json({ ok: false, error: 'too_large' }); return; }

  recent.push(now); hits.set(ip, recent); dayCount++;
  const model = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.5-sunburst';
  const prompt = buildPrompt(b);
  try {
    let out = await callOpenAI(key, model, imgBuf, prompt, true);
    // If the model rejects an optional setting, retry once with only the required fields.
    if (!out.ok && out.status === 400 && /size|quality|output_format|parameter/i.test(JSON.stringify(out.j))) out = await callOpenAI(key, model, imgBuf, prompt, false);
    const b64 = out.j && out.j.data && out.j.data[0] && out.j.data[0].b64_json;
    if (!out.ok || !b64) {
      const msg = (out.j && out.j.error && out.j.error.message) || 'generation_failed';
      const code = /safety|moderation|rejected/i.test(msg) ? 'blocked' : 'generation_failed';
      console.error('openai error', out.status, msg);
      res.status(502).json({ ok: false, error: code });
      return;
    }
    const fmt = /png/i.test(String(out.j.output_format || '')) ? 'png' : 'jpeg';
    res.status(200).json({ ok: true, image: `data:image/${fmt};base64,${b64}` });
  } catch (err) {
    console.error(err);
    res.status(502).json({ ok: false, error: 'generation_failed' });
  }
}
