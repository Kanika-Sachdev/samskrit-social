// Fixed caption templates. No generated words: everything comes from the site's checked data.
// Rule: no em dashes anywhere.
const TAGS = ['#Sanskrit', '#Samskrit', '#SanskritLiterature'];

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
  return [refLine(v), '', cleanDev(v.dev), '', v.en, '', v.hi, '', `Read it word by word: ${url}`, '', [...TAGS, bookTag(v.book), '#संस्कृत'].filter(Boolean).join(' ')].join('\n');
}
// Threads: short, link is clickable. 500 character limit.
function threads(v, url) {
  const parts = [refLine(v), '', cleanDev(v.dev), '', v.en, '', `Read it word by word: ${url}`];
  let t = parts.join('\n');
  if (t.length > 480) t = [refLine(v), '', cleanDev(v.dev), '', `Read it word by word: ${url}`].join('\n');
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
  return [`New on the shelf: ${b.titleEn}${b.author ? ' · ' + b.author : ''}`, '', b.desc, '', b.descHi || '', '', `Read it free: ${url}`, '', [...TAGS, bookTag(b.titleEn), '#संस्कृत'].filter(Boolean).join(' ')].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}
function bookThreads(b, url) {
  let t = [`New on the shelf: ${b.titleEn}${b.author ? ' · ' + b.author : ''}`, '', b.desc, '', `Read it free: ${url}`].join('\n');
  if (t.length > 480) t = [`New on the shelf: ${b.titleEn}`, '', b.desc.slice(0, 300) + '...', '', `Read it free: ${url}`].join('\n');
  return t;
}
function bookPin(b, url) {
  return { title: `${b.titleEn} in Sanskrit with English and Hindi | Samskrit Samhita`.slice(0, 100), description: (b.desc || '').slice(0, 780), link: url };
}

module.exports = { feed, threads, pin, bookFeed, bookThreads, bookPin, bookTag };
