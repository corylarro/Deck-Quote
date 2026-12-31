// Run with: node tests/totals.test.cjs
// Checks that a quote total always equals the sum of its displayed line items.
const assert = require('assert');
global.window = {};
global.location = { search: '' };
require('vm').runInThisContext(require('fs').readFileSync(require('path').join(__dirname, '../config.js'), 'utf8'));
const DQ = window.DQ;

// The case from the bug report: 16 x 12 raised composite with tear-down.
const known = DQ.priceLines([{ key: 'new', lo: 17040, hi: 25370 }, { key: 'tear', lo: 1150, hi: 2880 }]);
assert.strictEqual(known.items[0].text, '$17,000 to $25,400');
assert.strictEqual(known.items[1].text, '$1,200 to $2,900');
assert.strictEqual(known.text, '$18,200 to $28,300');

// Random line items: the shown total must match the sum of the shown parts.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 5000; i++) {
  const lines = [{ lo: rnd() * 60000, hi: 0 }];
  lines[0].hi = lines[0].lo * (1 + rnd());
  if (rnd() < 0.6) { const lo = 1000 + rnd() * 8000; lines.push({ lo, hi: lo * (1 + rnd()) }); }
  const pr = DQ.priceLines(lines);
  const shown = pr.items.map((l) => DQ.parseRange(l.text));
  const total = DQ.parseRange(pr.text);
  assert.strictEqual(total[0], shown.reduce((t, s) => t + s[0], 0));
  assert.strictEqual(total[1], shown.reduce((t, s) => t + s[1], 0));
}
console.log('totals ok: 5001 cases');

// Share links: short format round-trips, and old long base64 links still decode.
const cfg = DQ.merge({ name: 'Ridge & Co_.', phone: '503 555 1234', color: '#2A6FDB', sample: false,
  rates: { pt: [40, 55], cedar: [55, 75], composite: [70, 95] }, rail: { aluminum: [80, 120] }, teardown: { rate: [6, 14] } });
const short = DQ.encode(cfg);
assert.ok(short.length < 120, 'short link token is ' + short.length + ' chars');
assert.deepStrictEqual(DQ.decode(short), cfg);
assert.deepStrictEqual(DQ.decode(short.replace(/\+/g, ' ')), cfg);
const legacy = Buffer.from(JSON.stringify(cfg)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
assert.ok(legacy.length > 400);
assert.deepStrictEqual(DQ.decode(legacy), cfg);
console.log('links ok: short ' + short.length + ' chars vs legacy ' + legacy.length);
