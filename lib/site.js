// Read-only access to samskritsamhita.org. Nothing here writes to the site.
const BASE = process.env.SITE_BASE || 'https://samskritsamhita.org';

async function getJson(path) {
  const r = await fetch(BASE + path, { headers: { accept: 'application/json', 'user-agent': 'samskrit-social/1.0' } });
  if (!r.ok) throw new Error(`GET ${path} -> ${r.status}`);
  return r.json();
}
async function getText(path) {
  const r = await fetch(BASE + path, { headers: { 'user-agent': 'samskrit-social/1.0' } });
  if (!r.ok) throw new Error(`GET ${path} -> ${r.status}`);
  return r.text();
}
async function postJson(path, body) {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'samskrit-social/1.0' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`POST ${path} -> ${r.status}`);
  return r.json();
}

// All published books.
async function books() {
  const j = await getJson('/api/books?limit=200');
  return j.books || j;
}

// The site's own signal: the book page says "checked by our team" only for checked books.
async function isChecked(slug) {
  const html = await getText('/book/' + encodeURIComponent(slug));
  return /checked by our team/i.test(html);
}

async function book(slug) { return getJson('/api/books/' + encodeURIComponent(slug)); }

// Full tree with content. Flat books: top-level nodes are verses. Hierarchical: chapters with children.
async function structure(slug) { return getJson('/api/books/' + encodeURIComponent(slug) + '/structure'); }

// Node with byt5 tokens and alignment (needed for word meanings).
async function node(slug, nodeId) { return getJson(`/api/books/${encodeURIComponent(slug)}/node/${nodeId}`); }

// Ordered list of verses in reading order: [{nodeId, title, ref, dev, iast, en, hi, ancestors:[...] }]
async function verses(slug, bookMeta) {
  const tree = await structure(slug);
  const out = [];
  const walk = (nodes, ancestors) => {
    for (const n of nodes || []) {
      const c = n.content;
      if (c && c.devanagariText && (c.unitKind === 'verse' || !c.unitKind || n.type === 'shloka')) {
        out.push({ nodeId: n.id, title: n.titleEn || n.title, ancestors: ancestors.map(a => a.titleEn || a.title), dev: c.devanagariText, iast: c.transliteration, en: c.englishMeaning, hi: c.hindiMeaning, contentId: c.id, isProse: c.unitKind && c.unitKind !== 'verse' });
      }
      if (n.children && n.children.length) walk(n.children, ancestors.concat([n]));
    }
  };
  walk(tree, []);
  return out;
}

// Word-by-word meanings for one verse, exactly as the site's pop-ups show them.
async function words(slug, nodeId) {
  const j = await node(slug, nodeId);
  const c = j.content || {};
  const align = c.byt5WordAlign && c.byt5WordAlign.words;
  const toks = c.byt5Tokens;
  if (!align || !toks) return [];
  const out = [];
  let prev = null;
  for (const w of align) {
    const tokens = w.idx.map(i => { const t = toks[i]; return { tokenIndex: t.tokenIndex, surface: t.surface, lemma: t.lemma, lemmaIast: t.lemmaIast, tag: t.tag, role: t.role, glossEn: t.glossEn, glossHi: t.glossHi }; });
    try {
      const jj = await postJson('/api/shloka/byt5-word', { bookContentId: c.id, wordIndex: w.w, tappedDeva: w.dev, tokens, prevSurface: prev });
      out.push({ dev: w.dev, roman: jj.tappedRoman, en: jj.jointEn, hi: jj.jointHi });
    } catch (e) {
      out.push({ dev: w.dev, roman: null, en: null, hi: null });
    }
    if (tokens.length) prev = tokens[tokens.length - 1].surface;
  }
  return out;
}

function verseUrl(slug, nodeId, channel) {
  const u = `${BASE}/book/${encodeURIComponent(slug)}/node/${nodeId}`;
  return channel ? `${u}?utm_source=${channel}&utm_medium=social&utm_campaign=daily-verse` : u;
}
function bookUrl(slug, channel) {
  const u = `${BASE}/book/${encodeURIComponent(slug)}`;
  return channel ? `${u}?utm_source=${channel}&utm_medium=social&utm_campaign=new-on-the-shelf` : u;
}

module.exports = { books, isChecked, book, structure, node, verses, words, verseUrl, bookUrl, BASE };
