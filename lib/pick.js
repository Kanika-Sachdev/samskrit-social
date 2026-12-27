// Choose the week's items from the live site, the demand config and the history.
// history = { posted: [nodeId], skipped: { nodeId: count }, announced: [bookSlug], excluded: [nodeId] }
const site = require('./site');
const demand = require('../config/demand.json');

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isoDate(d) { return d.toISOString().slice(0, 10); }
function addDays(d, n) { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; }

function displayName(slug, b) { return demand.displayNames[slug] || (b && (b.titleEn || b.titleRoman)) || slug; }

// Verse ref like "Shloka 12" or "Ullasa 1 · Karika 3".
const DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 };
const ORD = ['प्रथम', 'द्वितीय', 'तृतीय', 'चतुर्थ', 'पञ्चम', 'षष्ठ', 'सप्तम', 'अष्टम', 'नवम', 'दशम', 'एकादश', 'द्वादश', 'त्रयोदश', 'चतुर्दश', 'पञ्चदश'];
// Section names in plain English letters: "Shiksha Valli (śikṣāvallī)" -> "Shiksha Valli", "एकादशोऽनुवाकः" -> "Anuvaka 11".
function sectionName(t) {
  const x = String(t || '').normalize('NFC').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (!/[\u0900-\u097F]/.test(x)) return /^shanti pa/i.test(x) ? 'Peace chant' : x;
  if (/शान्तिपाठ/.test(x)) return 'Peace chant';
  const kind = /नुवाक/.test(x) ? 'Anuvaka' : /अध्याय/.test(x) ? 'Chapter' : null;
  const k = ORD.map((o, i) => [o, i + 1]).filter(([o]) => x.startsWith(o)).sort((a, b) => b[0].length - a[0].length)[0];
  return kind && k ? `${kind} ${k[1]}` : x;
}
// In the Upanishads the site's title is the verse text itself, so take the printed number from the verse end.
function refOf(v) {
  const flat = t => String(t || '').normalize('NFC').replace(/\s+/g, '');
  const secs = (v.ancestors || []).map(sectionName);
  let last = v.title;
  if (/[\u0900-\u097F]/.test(v.title || '') && flat(v.dev).startsWith(flat(v.title).slice(0, 12))) {
    const n = String(v.dev).match(/[॥।]\s*([०-९]+)\s*[॥।][^०-९]*$/);
    last = n ? 'Verse ' + [...n[1]].map(d => DIGITS[d]).join('') : /शा(न्तिः|ंतिः)\s*(॥|।)?\s*$/.test(v.dev.trim()) ? 'Peace chant' : null;
  }
  if (last && /[\u0900-\u097F]/.test(last) && last.length > 24) last = null; // text, not a reference
  return [...secs, last].filter((x, i, a) => x && x !== a[i - 1]).join(' · ');
}

function usable(v, history) {
  if (!v.dev || !v.en || !v.hi) return false;
  if (v.isProse) return false;
  if ((history.posted || []).includes(v.nodeId)) return false;
  if ((history.excluded || []).includes(v.nodeId)) return false;
  if ((history.skipped || {})[v.nodeId] >= 2) return false;
  return true;
}

async function checkedBooks() {
  const all = await site.books();
  const out = [];
  for (const b of all) {
    if (!b.published) continue;
    if (await site.isChecked(b.slug)) out.push(b);
  }
  return out;
}

// Weighted round robin over books: returns an ordered list of slugs for n slots.
function rotation(slugs, n, offset = 0) {
  const w = slugs.map(s => demand.weights[s] ?? 1);
  const order = [];
  const credit = slugs.map(() => 0);
  let i = 0;
  while (order.length < n + offset && i < 1000) {
    slugs.forEach((s, k) => { credit[k] += w[k]; });
    const k = credit.indexOf(Math.max(...credit));
    credit[k] -= Math.max(...w) || 1;
    order.push(slugs[k]);
    i++;
  }
  return order.slice(offset);
}

/**
 * plan({ monday: '2026-12-28', history }) ->
 * { items: [{ date, day, kind: 'verse'|'book', format: 'carousel'|'pada'|'book', slug, book, nodeId, ref, dev, iast, en, hi, words? , bookMeta? }] }
 * Monday to Saturday: daily carousel. Sunday: Pada by Pada. New checked books not yet announced take the first slots.
 */
async function plan({ monday, history = {}, days = 7, fetchWords = true, log = () => {} }) {
  const start = new Date(monday + 'T00:00:00Z');
  const books = await checkedBooks();
  log(`checked books: ${books.map(b => b.slug).join(', ')}`);
  const slugs = books.map(b => b.slug).sort((a, b) => (demand.weights[b] ?? 1) - (demand.weights[a] ?? 1));
  const bySlug = Object.fromEntries(books.map(b => [b.slug, b]));

  const items = [];
  // 1. Book announcements: at most one per week (demand.maxBooksPerWeek), slotted on Thursday so the week opens with a verse.
  const maxBooks = demand.maxBooksPerWeek ?? 1;
  const toAnnounce = slugs.filter(s => !(history.announced || []).includes(s)).slice(0, maxBooks);
  const bookItems = [];
  for (const s of toAnnounce) {
    const b = await site.book(s);
    bookItems.push({ kind: 'book', format: 'book', slug: s, book: displayName(s, b), bookMeta: { slug: s, title: b.title, titleEn: displayName(s, b), author: b.author || (b.poet && b.poet.nameRoman) || '', desc: b.description, descHi: b.descriptionHin, cover: b.coverImageUrl, total: b.totalShlokas, verseLabel: b.verseLabel } });
  }
  // 2. Verses by weighted rotation, each book in reading order (famous first).
  const cache = {};
  const nextVerse = async (slug) => {
    if (!cache[slug]) cache[slug] = await site.verses(slug, bySlug[slug]);
    const list = cache[slug];
    const famous = (demand.famous[slug] || []);
    const pick = list.find(v => famous.includes(v.nodeId) && usable(v, history) && !items.some(i => i.nodeId === v.nodeId))
      || list.find(v => usable(v, history) && !items.some(i => i.nodeId === v.nodeId));
    return pick || null;
  };
  const weekOffset = Math.floor((start - new Date('2026-12-28T00:00:00Z')) / (7 * 864e5)); // vary the rotation start week to week
  const rot = rotation(slugs, days, Math.max(0, weekOffset) % Math.max(1, slugs.length));
  let r = 0;
  const verseSlots = days - bookItems.length;
  while (items.length < verseSlots && r < rot.length * 3) {
    const slug = rot[r % rot.length]; r++;
    const v = await nextVerse(slug);
    if (!v) continue;
    items.push({ kind: 'verse', slug, book: displayName(slug, bySlug[slug]), nodeId: v.nodeId, ref: refOf(v), dev: v.dev, iast: v.iast, en: v.en, hi: v.hi, contentId: v.contentId });
  }
  // Slot the book card(s) on Thursday (index 3) when the week is long enough, else at the end.
  bookItems.forEach((b, k) => items.splice(Math.min(3 + k, items.length), 0, b));
  // 3. Dates, formats, calendar preferences.
  items.forEach((it, i) => {
    const d = addDays(start, i);
    it.date = isoDate(d);
    it.day = DAYS[d.getUTCDay()];
    if (it.kind === 'verse') it.format = it.day === 'Sun' ? 'pada' : 'carousel';
  });
  // Calendar: if a festival falls this week and names a nodeId, swap it in on that day.
  for (const c of demand.calendar || []) {
    const idx = items.findIndex(it => it.date === c.date);
    if (idx < 0 || !c.nodeIds || !c.nodeIds.length) continue;
    const slug = (c.prefer || [])[0];
    if (!slug || !bySlug[slug]) continue;
    if (!cache[slug]) cache[slug] = await site.verses(slug, bySlug[slug]);
    const v = cache[slug].find(x => c.nodeIds.includes(x.nodeId));
    if (v && !(history.posted || []).includes(v.nodeId)) {
      items[idx] = { ...items[idx], kind: 'verse', slug, book: displayName(slug, bySlug[slug]), nodeId: v.nodeId, ref: refOf(v), dev: v.dev, iast: v.iast, en: v.en, hi: v.hi, contentId: v.contentId, note: c.name };
    }
  }
  // 4. Words for the verses.
  if (fetchWords) {
    for (const it of items) {
      if (it.kind !== 'verse') continue;
      it.words = await site.words(it.slug, it.nodeId);
      log(`${it.date} ${it.book} ${it.ref}: ${it.words.filter(w => w.en).length} words`);
    }
  }
  return { monday, items };
}

module.exports = { plan, checkedBooks, rotation, refOf, displayName };
