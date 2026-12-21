// Turn site data into slide lists. Pure functions, no network.
const WORDS_PER_SLIDE = 6;

function chunk(arr, n) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; }

// Daily carousel for Instagram and Facebook (Kanika, 21 Dec): verse, meaning of the whole verse,
// word by word (1 or 2 slides), then the end card (the same as the reels' last frame).
function dailyCarousel(v) {
  const slides = [{ type: 'verse', book: v.book, ref: v.ref, dev: v.dev, iast: v.iast }];
  slides.push({ type: 'meaning', book: v.book, ref: v.ref, meaning: v.en, hindi: v.hi });
  const words = (v.words || []).filter(w => w.en);
  if (words.length) {
    // Spread words evenly so no slide holds a lone word (7 words -> 4 + 3, not 6 + 1).
    const n = Math.ceil(words.length / WORDS_PER_SLIDE);
    chunk(words, Math.ceil(words.length / n)).forEach(ws => slides.push({ type: 'words', words: ws }));
  }
  slides.push({ type: 'end' });
  return slides;
}

// Sunday Pada by Pada: the same shape as the daily carousel.
function padaByPada(v) { return dailyCarousel(v); }

// Single card: Pinterest, Threads, Facebook fallback. Verse, IAST, English meaning (and Hindi if it fits).
function card(v) {
  return [{ type: 'card', book: v.book, ref: v.ref, dev: v.dev, iast: v.iast, meaning: v.en, hindi: v.hi }];
}

// New on the shelf book card.
function bookCard(b, opts = {}) {
  const meta = [b.total ? `${b.total} ${b.verseLabel ? b.verseLabel.toLowerCase() + 's' : 'verses'}` : null, 'Sanskrit text, word by word, English and Hindi', 'Checked by our team'].filter(Boolean).join('  ·  ');
  return [{ type: 'book', ground: opts.ground || 'dark', title: b.title, titleEn: b.titleEn, author: b.author, desc: b.desc, cover: opts.cover === false ? null : b.cover, meta, cta: 'Read it free' }];
}

module.exports = { dailyCarousel, padaByPada, card, bookCard };
