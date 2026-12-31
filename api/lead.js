// Receives a lead from the widget. Delivery is off until these env vars are set in Vercel:
//   Email (Resend): RESEND_API_KEY, LEAD_INBOX (comma-separated), optional LEAD_FROM
//   Text (Twilio):  TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM, LEAD_SMS_TO
// Leads only ever go to those configured addresses, never to an address sent by the browser.
const clip = (v, n = 120) => String(v ?? '').replace(/[\r\n]+/g, ' ').slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.status(405).json({ ok: false }); return; }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== 'object') { res.status(400).json({ ok: false, error: 'bad body' }); return; }

  const phone = clip(b.phone, 15).replace(/\D/g, '');
  const zip = clip(b.zip, 10);
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(phone) || !/^\d{5}$/.test(zip) || !clip(b.name).trim()) {
    res.status(400).json({ ok: false, error: 'invalid lead' }); return;
  }
  const fmt = `(${phone.slice(0, 3)}) ${phone.slice(3, 6)}-${phone.slice(6)}`;
  const stairs = b.stairs && typeof b.stairs === 'object' ? `${clip(b.stairs.w, 4)} ft wide, ${clip(b.stairs.pos, 20)}` : 'None';
  const lines = [
    `New deck lead for ${clip(b.builder, 60)}`,
    '',
    `Name: ${clip(b.name, 80)}`,
    `Phone: ${fmt}`,
    `ZIP: ${zip}`,
    `Quoted: ${clip(b.price, 40)}${b.tear && b.newPrice ? ` (new deck ${clip(b.newPrice, 40)} plus tear-down ${clip(b.tear.price, 40)})` : ''}`,
    `Shape: ${clip(b.shape, 20)}`,
    `Size: ${clip(b.w, 4)} x ${clip(b.d, 4)} ft${+b.wing ? ` + ${clip(b.wing, 4)} ft wing` : ''}, ${clip(b.area, 6)} sq ft`,
    `Material: ${clip(b.material, 30)}, ${clip(b.color, 30)}`,
    `Height: ${clip(b.height, 40)}`,
    `Railing: ${+b.railFt ? `${clip(b.railFt, 5)} ft, ${clip(b.railStyle, 20)}` : 'None'}`,
    `Stairs: ${stairs}`,
    `Tear-down: ${b.tear && typeof b.tear === 'object' ? `${clip(b.tear.area, 5)} sq ft, ${clip(b.tear.height, 20)}, ${clip(b.tear.price, 40)}` : 'No'}`,
    `Compared: ${Array.isArray(b.compared) ? b.compared.slice(0, 3).map((x) => clip(x, 30)).join(', ') : ''}`
  ];
  const sent = { email: false, sms: false };
  const env = process.env;

  if (env.RESEND_API_KEY && env.LEAD_INBOX) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.LEAD_FROM || 'Deck leads <onboarding@resend.dev>',
          to: env.LEAD_INBOX.split(',').map((x) => x.trim()).filter(Boolean),
          subject: `New deck lead: ${clip(b.name, 60)}, ${clip(b.price, 40)}`,
          text: lines.join('\n')
        })
      });
      sent.email = r.ok;
    } catch { /* keep going */ }
  }

  if (env.TWILIO_SID && env.TWILIO_TOKEN && env.TWILIO_FROM && env.LEAD_SMS_TO) {
    try {
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_SID}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + Buffer.from(`${env.TWILIO_SID}:${env.TWILIO_TOKEN}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          From: env.TWILIO_FROM,
          To: env.LEAD_SMS_TO,
          Body: `New deck lead: ${clip(b.name, 40)}, ${fmt}, ZIP ${zip}. ${clip(b.area, 6)} sq ft ${clip(b.material, 30)}, quoted ${clip(b.price, 40)}${b.tear ? ' incl. tear-down' : ''}.`
        })
      });
      sent.sms = r.ok;
    } catch { /* keep going */ }
  }

  res.status(200).json({ ok: true, sent });
}
