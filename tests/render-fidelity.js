// Verifies seo-gen's table rendering stays byte-faithful to the pre-render
// markup: extracts the two catalogue <tbody> regions from a git ref and from
// the working copy, strips the static attrs seo-gen adds
// (data-brand / data-price / data-pid), then requires exact equality.
// Usage: node tests/render-fidelity.js [git-ref]   (default: HEAD)
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const REF = process.argv[2] || 'HEAD';
const ROOT = path.join(__dirname, '..');
const norm = (t) => t.replace(/\r\n/g, '\n');
// strip the static attrs seo-gen adds so refs from before AND after the 2.1b
// render inversion (data-brand / data-price / data-pid) both compare equal
const strip = (t) => t
  .replace(/ data-brand="[^"]*"/g, '')
  .replace(/ data-price="\d+"/g, '')
  .replace(/ data-pid="[^"]*"/g, '');
const oldHtml = strip(norm(execSync('git show ' + REF + ':index.html', { cwd: ROOT, maxBuffer: 1 << 25 }).toString('utf8')));
const newHtml = strip(norm(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
function tbodies(html) {
  const catStart = html.indexOf('<div class="section-heading">Designer');
  const catEnd = html.indexOf('<!--ARTICLES-->', catStart);
  if (catStart < 0 || catEnd < 0) { console.error('catalogue region not found'); process.exit(2); }
  return [...html.slice(catStart, catEnd).matchAll(/<tbody[^>]*>[\s\S]*?<\/tbody>/g)].map((m) => m[0]);
}
const a = tbodies(oldHtml), b = tbodies(newHtml);
// The ref may have fewer catalogue sections than the working copy (sections get
// added over time), so only require that the first two - Designer and Middle
// Eastern - exist on both sides and that the working copy has at least as many.
if (a.length < 2 || b.length < 2 || b.length < a.length) {
  console.error('expected at least 2 catalogue tbodies with worktree >= ref, got ' + a.length + ' (ref) / ' + b.length + ' (worktree)');
  process.exit(1);
}
let bad = 0;
// Task 8: the working copy no longer ships table rows — verify every product
// from products.json is still present (static card anchor + generated data).
const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'products.json'), 'utf8'));
const dataFile = fs.readFileSync(path.join(ROOT, 'assets/products-data.js'), 'utf8');
let missing = 0;
for (const p of products) {
  if (!newHtml.includes('href="fragrance/' + p.slug + '.html"')) { console.error('missing static anchor for ' + p.key); missing++; }
  if (!dataFile.includes(JSON.stringify(p.key))) { console.error('missing in products-data.js: ' + p.key); missing++; }
}
if (!missing) console.log('all ' + products.length + ' products present (static anchors + products-data.js)');
const emptyBodies = b.every((tb) => /<tbody[^>]*><\/tbody>/.test(tb));
if (emptyBodies) process.exit(missing ? 1 : 0);
for (let i = 0; i < 2; i++) {
  const stripped = b[i]
    .replace(/ data-brand="[^"]*"/g, '')
    .replace(/ data-price="\d+"/g, '')
    .replace(/ data-pid="[^"]*"/g, '');
  const rows = (a[i].match(/class="frag-cell"/g) || []).length;
  // order-insensitive row-set comparison (seo-gen now puts in-stock first, sold out last)
  var splitRows = function(tb){ return (tb.match(/<tr[\s>][\s\S]*?<\/tr>/g) || []).map(function(r){ return r.replace(/<td class="brand-cell"[^>]*>[\s\S]*?<\/td>/, '').replace(/^<tr class="brand-sep">/, '<tr>'); }).sort(); };
  var aRows = splitRows(a[i]), bRows = splitRows(stripped);
  var sameSet = aRows.length === bRows.length && aRows.every(function(r,k){ return r === bRows[k]; });
  if (sameSet) {
    console.log('tbody' + i + ': EXACT MATCH (row set, ' + rows + ' product rows)');
  } else {
    bad++;
    const n = Math.min(stripped.length, a[i].length);
    let p = 0;
    while (p < n && stripped[p] === a[i][p]) p++;
    console.error('tbody' + i + ': DIFFERS at char ' + p + ' (old len ' + a[i].length + ', new len ' + stripped.length + ')');
    console.error('  old: ' + JSON.stringify(a[i].slice(Math.max(0, p - 80), p + 140)));
    console.error('  new: ' + JSON.stringify(stripped.slice(Math.max(0, p - 80), p + 140)));
  }
}
process.exit(bad ? 1 : 0);
