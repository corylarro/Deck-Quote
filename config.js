// Shared builder config: defaults, plus encode/decode for links and embeds.
// A builder's settings travel in the URL as ?b=<base64url JSON>, so no database is needed for the demo.
(function () {
  const DEFAULTS = {
    name: 'Ridgeline Decks',
    phone: '(503) 555-0142',
    color: '#b8541f',
    sample: true,
    rates: { pt: [32, 45], cedar: [48, 65], composite: [60, 85] },
    raised: [8, 14],
    rail: { wood: [45, 70], aluminum: [70, 110], cable: [90, 140], glass: [150, 250] },
    stairs: [1400, 2400],
    stairsPerFt: [300, 500],
    shape: { l: 6, two: 12 },
    // Tear-down of an existing deck: per sq ft (labor, demo, haul-away), a minimum job charge,
    // and extra per sq ft for raised and second-story decks.
    teardown: { rate: [5, 12], min: [1000, 1500], raised: [1, 3], second: [4, 8] }
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const num = (v, d) => (Number.isFinite(+v) && +v >= 0 ? +v : d);
  const pair = (v, d) => (Array.isArray(v) && v.length === 2 ? [num(v[0], d[0]), num(v[1], d[1])] : d);

  // (503) 555-0177 style for 10-digit US numbers; anything else is kept as typed.
  function formatPhone(v) {
    let d = String(v).replace(/\D/g, '');
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : v;
  }

  function merge(raw) {
    const c = clone(DEFAULTS);
    if (!raw || typeof raw !== 'object') return c;
    if (typeof raw.name === 'string' && raw.name.trim()) c.name = raw.name.trim().slice(0, 60);
    if (typeof raw.phone === 'string') c.phone = formatPhone(raw.phone.trim().slice(0, 30));
    if (typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color)) c.color = raw.color.toLowerCase();
    if (typeof raw.sample === 'boolean') c.sample = raw.sample;
    for (const k of Object.keys(c.rates)) c.rates[k] = pair(raw.rates && raw.rates[k], c.rates[k]);
    c.raised = pair(raw.raised, c.raised);
    for (const k of Object.keys(c.rail)) c.rail[k] = pair(raw.rail && raw.rail[k], c.rail[k]);
    c.stairs = pair(raw.stairs, c.stairs);
    c.stairsPerFt = pair(raw.stairsPerFt, c.stairsPerFt);
    if (raw.shape) { c.shape.l = num(raw.shape.l, c.shape.l); c.shape.two = num(raw.shape.two, c.shape.two); }
    if (raw.teardown) for (const k of Object.keys(c.teardown)) c.teardown[k] = pair(raw.teardown[k], c.teardown[k]);
    return c;
  }

  // Share links. New links use a short format: only the fields that differ from the defaults,
  // with one-letter keys, e.g. ".nAcme+Decks_p5035550100_c2a6fdb_s0_C70-95". Old base64 links still decode.
  const PAIRS = { A: 'rates.pt', B: 'rates.cedar', C: 'rates.composite', D: 'raised', E: 'rail.wood', F: 'rail.aluminum',
    G: 'rail.cable', H: 'rail.glass', I: 'stairs', J: 'stairsPerFt', K: 'teardown.rate', L: 'teardown.min', M: 'teardown.raised', N: 'teardown.second' };
  const SINGLES = { l: 'shape.l', t: 'shape.two' };
  const at = (o, path) => path.split('.').reduce((v, k) => v[k], o);
  const put = (o, path, v) => { const ks = path.split('.'), last = ks.pop(); ks.reduce((x, k) => (x[k] = x[k] || {}), o)[last] = v; };
  // Letters, digits and spaces stay as they are; every other byte becomes ~XX, so the separators stay free.
  function escText(t) {
    let out = '';
    new TextEncoder().encode(t).forEach((b) => { const ch = String.fromCharCode(b); out += /[A-Za-z0-9 ]/.test(ch) ? ch : '~' + b.toString(16).padStart(2, '0'); });
    return out;
  }
  function unescText(t) {
    const bytes = [];
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '~') { bytes.push(parseInt(t.substr(i + 1, 2), 16)); i += 2; } else bytes.push(t.charCodeAt(i));
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  function encode(cfg) {
    const c = merge(cfg), D = DEFAULTS, f = [];
    if (c.name !== D.name) f.push('n' + escText(c.name));
    if (c.phone !== D.phone) { const d = c.phone.replace(/\D/g, ''); f.push('p' + (d.length === 10 && formatPhone(d) === c.phone ? d : escText(c.phone))); }
    if (c.color.toLowerCase() !== D.color) f.push('c' + c.color.slice(1).toLowerCase());
    if (c.sample !== D.sample) f.push('s' + (c.sample ? 1 : 0));
    for (const [k, path] of Object.entries(PAIRS)) { const v = at(c, path), d = at(D, path); if (v[0] !== d[0] || v[1] !== d[1]) f.push(k + v[0] + '-' + v[1]); }
    for (const [k, path] of Object.entries(SINGLES)) { const v = at(c, path); if (v !== at(D, path)) f.push(k + v); }
    return ('.' + f.join('_')).replace(/ /g, '+');
  }

  function decodeShort(str) {
    const raw = {};
    str.slice(1).replace(/\+/g, ' ').split('_').forEach((field) => {
      const k = field[0], v = field.slice(1);
      if (!k) return;
      if (k === 'n') raw.name = unescText(v);
      else if (k === 'p') raw.phone = unescText(v);
      else if (k === 'c') raw.color = '#' + v;
      else if (k === 's') raw.sample = v === '1';
      else if (PAIRS[k]) put(raw, PAIRS[k], v.split('-').map(Number));
      else if (SINGLES[k]) put(raw, SINGLES[k], +v);
    });
    return merge(raw);
  }

  function decode(str) {
    try {
      if (str[0] === '.') return decodeShort(str);
      const b = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = Uint8Array.from(b, (ch) => ch.charCodeAt(0));
      return merge(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (_) {
      return merge(null);
    }
  }
  // A ?b= value as read from the URL, made safe to put back into a link (spaces as +).
  const q = (b) => encodeURIComponent(b).replace(/%20/g, '+');

  // Branding comes only from the link being viewed (?b=...), never from storage,
  // so one builder's setup can't carry over to the plain demo.
  function current() {
    const p = new URLSearchParams(location.search).get('b');
    return p ? decode(p) : merge(null);
  }

  // Tear-down price range for an old deck of `area` sq ft. height: 'low', 'raised' or 'second'.
  function teardown(cfg, area, height) {
    const t = cfg.teardown, add = height === 'second' ? t.second : height === 'raised' ? t.raised : [0, 0];
    return [0, 1].map((i) => Math.max(t.min[i], area * (t.rate[i] + add[i])));
  }
  const TEAR_HEIGHTS = { low: 'low to the ground', raised: 'raised', second: 'second story' };

  // Accessibility: a builder can pick any brand color, so darken it until white text on it,
  // and it as text on the light page background, both reach 4.5:1 (WCAG 2.2 AA).
  function lum(rgb) {
    const c = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function accent(hex) {
    let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const bg = lum([243, 244, 245]);
    for (let i = 0; i < 60 && (bg + 0.05) / (lum(rgb) + 0.05) < 4.6; i++) rgb = rgb.map((v) => Math.floor(v * 0.95));
    return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  // Accent for the dark header (house icon, phone, header links): lighten the brand color
  // until it reaches 4.5:1 against the header background. The sample builder keeps its original tint.
  function accentDark(hex) {
    if (hex.toLowerCase() === DEFAULTS.color) return '#f0a070';
    let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const bg = lum([23, 25, 28]);
    for (let i = 0; i < 60 && (lum(rgb) + 0.05) / (bg + 0.05) < 4.6; i++) rgb = rgb.map((v) => Math.ceil(v + (255 - v) * 0.08));
    return '#' + rgb.map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('');
  }
  // Sets --accent (light backgrounds) and --accent-hi (dark header) for a brand color.
  function brand(hex) {
    document.documentElement.style.setProperty('--accent', accent(hex));
    document.documentElement.style.setProperty('--accent-hi', accentDark(hex));
  }

  // Pricing. Each line item is rounded to the nearest $100 first, and the total is the sum of
  // the rounded lines, so the parts shown always add up to the total shown.
  const r100 = (v) => Math.round(v / 100) * 100;
  const money = (v) => '$' + r100(v).toLocaleString('en-US');
  const range = (lo, hi) => money(lo) + ' to ' + money(hi);
  function priceLines(lines) {
    const items = lines.filter(Boolean).map((l) => {
      const lo = r100(l.lo), hi = r100(l.hi);
      return Object.assign({}, l, { lo, hi, text: range(lo, hi) });
    });
    const lo = items.reduce((t, l) => t + l.lo, 0), hi = items.reduce((t, l) => t + l.hi, 0);
    console.assert(lo === items.reduce((t, l) => t + l.lo, 0) && lo % 100 === 0 && hi % 100 === 0, 'total must equal the sum of line items');
    return { items, lo, hi, text: range(lo, hi) };
  }
  // "$17,000 to $25,400" -> [17000, 25400]
  const parseRange = (t) => (String(t).match(/\$[\d,]+/g) || []).map((m) => +m.replace(/[$,]/g, ''));

  // Name each group of choices after its heading, so screen readers announce "Material, group" etc.
  function groups(root) {
    (root || document).querySelectorAll('.grp > h2').forEach((h, i) => {
      if (!h.id) h.id = 'grp-h' + i;
      h.parentElement.setAttribute('role', 'group');
      h.parentElement.setAttribute('aria-labelledby', h.id);
    });
    (root || document).querySelectorAll('.sub small + .g3').forEach((g) => {
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', g.previousElementSibling.textContent);
    });
  }

  window.DQ = { DEFAULTS, merge, encode, decode, q, current, formatPhone, teardown, TEAR_HEIGHTS, accent, accentDark, brand, money, range, priceLines, parseRange, groups };
})();
