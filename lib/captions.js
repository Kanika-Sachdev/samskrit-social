// Fixed caption templates. No generated words: everything comes from the site's checked data.
// Rule: no em dashes anywhere.
// First line = the words people search for (opening words in plain Roman + "meaning" + the book).
// Hashtags: five at most, specific first (Instagram advises no more than five).
const demand = require('../config/demand.json');
const VERSE_TAGS = ['#SanskritShloka', '#Sanskrit', '#संस्कृत'];
const BOOK_TAGS = ['#SanskritLiterature', '#Sanskrit', '#संस्कृत'];

function tags(slug, title, base) {
  const topic = (demand.topicTags || {})[slug];
  return [...new Set([bookTag(title), topic, ...base].filter(Boolean))].slice(0, 5).join(' ');
}
// IAST to the plain spelling people type: śuklāmbaradharaṃ viṣṇuṃ -> Shuklambaradharam vishnum
function plainRoman(iast) {
  return String(iast || '').normalize('NFC').toLowerCase()
    .replace(/cch/g, '\u0001').replace(/ch/g, '\u0002').replace(/c/g, 'ch').replace(/\u0001/g, 'cch').replace(/\u0002/g, 'ch')
    .replace(/[śṣ]/g, 'sh').replace(/[ṛṝ]/g, 'ri').replace(/ḷ/g, 'l').replace(/m̐/g, 'm')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/['’‘ऽ]/g, '').replace(/[^a-z\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}
// Opening words of the first line: two words, a third if it stays short.
function opening(iast) {
  const first = String(iast || '').split(/\n/).map(l => l.trim()).find(Boolean) || '';
  const w = plainRoman(first.split(/[|।॥]/)[0]).split(' ').filter(Boolean);
  if (w.length > 2 && w[0] === 'om') w.shift(); // people search the words after Om
  let out = w.slice(0, 1);
  for (const x of w.slice(1, 4)) {
    const next = [...out, x].join(' ');
    if (out.length >= 2 && next.length > 28) break;
    if (next.length > 48) break;
    out.push(x);
  }
  const t = out.join(' ');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}
function searchLine(v) {
  const o = opening(v.iast);
  const ref = [v.book, ...String(v.ref || '').split(' · ')].filter(Boolean).join(', ');
  if (!o) return refLine(v);
  const line = `${o} meaning | ${ref}`;
  // Long chapter names go on a second line so the first one stays readable in the feed.
  return line.length <= 90 ? line : `${o} meaning | ${v.book}\n${refLine(v)}`;
}
function verseTags(v) {
  const isVerse = /shloka|karika|verse/i.test(String(v.ref || '').split(' · ').pop());
  return tags(v.slug, v.book, isVerse ? VERSE_TAGS : BOOK_TAGS);
}

function bookTag(titleEn) {
  const t = String(titleEn || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '');
  return t ? '#' + t : '';
}
function cleanDev(dev) {
  return String(dev || '').trim();
}
function refLine(v) {
  return [v.book, v.ref].filter(Boolean).join(' · ');
}

// Instagram and Facebook (carousel). Instagram shows no clickable link; the URL is still copyable.
function feed(v, url) {
  return [searchLine(v), '', cleanDev(v.dev), '', v.en, '', v.hi, '', `Read it word by word: ${url}`, '', verseTags(v)].join('\n');
}
// Threads: short, link is clickable. 500 character limit.
function threads(v, url) {
  const parts = [searchLine(v), '', cleanDev(v.dev), '', v.en, '', `Read it word by word: ${url}`];
  let t = parts.join('\n');
  if (t.length > 480) t = [searchLine(v), '', cleanDev(v.dev), '', `Read it word by word: ${url}`].join('\n');
  return t;
}
// Pinterest: title (max 100) and description (max 800).
function pin(v, url) {
  const title = `${refLine(v)} | Sanskrit verse with meaning`.slice(0, 100);
  let desc = [cleanDev(v.dev), '', v.en, '', 'Sanskrit text, word by word, with English and Hindi meanings. Free at samskritsamhita.org.'].join('\n');
  if (desc.length > 790) desc = desc.slice(0, 787) + '...';
  return { title, description: desc, link: url };
}
// Book card captions.
function bookFeed(b, url) {
  return [`New on the shelf: ${b.titleEn}${b.author ? ' · ' + b.author : ''}`, '', b.desc, '', b.descHi || '', '', `Read it free: ${url}`, '', tags(b.slug, b.titleEn, BOOK_TAGS)].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
function bookThreads(b, url) {
  let t = [`New on the shelf: ${b.titleEn}${b.author ? ' · ' + b.author : ''}`, '', b.desc, '', `Read it free: ${url}`].join('\n');
  if (t.length > 480) t = [`New on the shelf: ${b.titleEn}`, '', b.desc.slice(0, 300) + '...', '', `Read it free: ${url}`].join('\n');
  return t;
}
function bookPin(b, url) {
  return { title: `${b.titleEn} in Sanskrit with English and Hindi | Samskrit Samhita`.slice(0, 100), description: (b.desc || '').slice(0, 780), link: url };
}

module.exports = { feed, threads, pin, bookFeed, bookThreads, bookPin, bookTag, opening, searchLine };
