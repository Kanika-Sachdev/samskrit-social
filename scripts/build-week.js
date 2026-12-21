#!/usr/bin/env node
// Build the week: pick items, render PNGs, upload to Postiz, write plan.json (rows for the approval sheet).
// Usage: node scripts/build-week.js --monday 2026-12-28 [--history history.json] [--no-upload] [--out out/2026-12-28]
const fs = require('fs');
const path = require('path');
const { plan, refOf, displayName } = require('../lib/pick');
const compose = require('../lib/compose');
const captions = require('../lib/captions');
const site = require('../lib/site');
const { renderSlides, close } = require('../lib/render');

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : []).filter(x => x.length));
const monday = args.monday;
if (!monday) { console.error('need --monday YYYY-MM-DD'); process.exit(2); }
const outDir = path.join(args.out || 'out', monday); // --out is the base folder; the week goes in <out>/<monday>/
const history = args.history && fs.existsSync(args.history) ? JSON.parse(fs.readFileSync(args.history, 'utf8')) : {};
const doUpload = !args['no-upload'];
const log = (m) => console.error('[build] ' + m);

(async () => {
  // --only <slug>/<nodeId> --date YYYY-MM-DD: build a single verse post for that date instead of a week.
  let p;
  if (args.only) {
    const [slug, nodeId] = String(args.only).split('/');
    const date = args.date || monday;
    const vs = await site.verses(slug);
    const v = vs.find(x => x.nodeId === nodeId);
    if (!v) throw new Error(`node ${nodeId} not found in ${slug}`);
    const books = await site.books();
    const words = await site.words(slug, nodeId);
    const d = new Date(date + 'T00:00:00Z');
    const day = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getUTCDay()];
    p = { items: [{ kind: 'verse', slug, book: displayName(slug, books.find(b => b.slug === slug) || {}), nodeId, ref: refOf(v), dev: v.dev, iast: v.iast, en: v.en, hi: v.hi, contentId: v.contentId, words, date, day, format: day === 'Sun' ? 'pada' : 'carousel' }] };
    log(`single post: ${p.items[0].book} · ${p.items[0].ref} on ${date}`);
  } else {
    p = await plan({ monday, history, log });
  }
  const rows = [];
  let postiz = null;
  if (doUpload) postiz = require('../lib/postiz');
  for (const it of p.items) {
    const base = `${it.date}-${it.slug}-${it.nodeId || 'book'}`;
    const media = { feed: [], pin: [], thread: [] };
    let cap = {};
    if (it.kind === 'book') {
      const b = it.bookMeta;
      media.feed = await renderSlides({ size: 'feed', slides: compose.bookCard(b) }, outDir, base + '-feed');
      media.pin = await renderSlides({ size: 'pin', slides: compose.bookCard(b) }, outDir, base + '-pin');
      media.thread = media.feed;
      cap = { feed: captions.bookFeed(b, site.bookUrl(it.slug, 'instagram')), facebook: captions.bookFeed(b, site.bookUrl(it.slug, 'facebook')), threads: captions.bookThreads(b, site.bookUrl(it.slug, 'threads')), pin: captions.bookPin(b, site.bookUrl(it.slug, 'pinterest')), board: 'Books' };
      it.link = site.bookUrl(it.slug);
    } else {
      const v = { ...it, book: it.book };
      const slides = it.format === 'pada' ? compose.padaByPada(v) : compose.dailyCarousel(v);
      media.feed = await renderSlides({ size: 'feed', slides }, outDir, base + '-feed');
      media.pin = await renderSlides({ size: 'pin', slides: compose.card(v) }, outDir, base + '-pin');
      media.thread = await renderSlides({ size: 'feed', slides: compose.card(v) }, outDir, base + '-card');
      cap = { feed: captions.feed(v, site.verseUrl(it.slug, it.nodeId, 'instagram')), facebook: captions.feed(v, site.verseUrl(it.slug, it.nodeId, 'facebook')), threads: captions.threads(v, site.verseUrl(it.slug, it.nodeId, 'threads')), pin: captions.pin(v, site.verseUrl(it.slug, it.nodeId, 'pinterest')), board: 'Verses' };
      it.link = site.verseUrl(it.slug, it.nodeId);
    }
    const uploaded = { feed: [], pin: [], thread: [] };
    if (doUpload) {
      for (const k of Object.keys(media)) for (const f of media[k]) { uploaded[k].push(await postiz.upload(f)); log(`uploaded ${path.basename(f)}`); }
    }
    rows.push({
      date: it.date, day: it.day, format: it.format === 'pada' ? 'Carousel' : it.format === 'book' ? 'Book' : 'Carousel',
      ref: it.kind === 'book' ? `New on the shelf: ${it.book}` : `${it.book} · ${it.ref}`,
      preview: uploaded.feed[0] || '', caption: cap.feed, link: it.link, note: it.note || '',
      nodeId: it.nodeId || null, slug: it.slug, kind: it.kind,
      files: media, media: uploaded, captions: cap,
    });
  }
  await close();
  fs.mkdirSync(outDir, { recursive: true });

  // Weekly reel (posted by hand from the Instagram app with a trending sound): the Sunday verse,
  // rendered silent over a rotating background. Not in rows, so the Monday run never posts it.
  let reel = null;
  const reelOn = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'channels.json'), 'utf8')).reel === true; } catch { return false; } })();
  if (!args.only && !args['no-reel'] && (reelOn || args.reel)) {
    const src = [...rows].reverse().find(r => r.kind === 'verse');
    if (src) {
      const bgs = ['assets/reels/bg/manuscript.mp4', 'brand', 'assets/reels/bg/river.mp4', 'brand', 'assets/reels/bg/banyan.mp4', 'brand'];
      const week = Math.floor(new Date(monday + 'T00:00:00Z').getTime() / (7 * 864e5));
      const bg = bgs[week % bgs.length];
      try {
        const { renderReel } = require('./render-reel');
        const r = await renderReel({ slug: src.slug, nodeId: src.nodeId, bg: bg === 'brand' ? 'brand' : path.join(__dirname, '..', bg), out: path.join(outDir, `${monday}-reel-${src.slug}-${src.nodeId}.mp4`) });
        let video = '', still = '';
        if (doUpload) { video = await postiz.upload(r.out); still = await postiz.upload(r.still); }
        reel = { date: src.date, day: src.day, format: 'Reel', ref: src.ref, slug: src.slug, nodeId: src.nodeId, file: r.out, video, still, seconds: r.seconds, background: bg,
          caption: src.captions.feed, note: 'Post by hand: open the video link on your phone, save it, post it as a Reel in the Instagram app, add a trending or suggested sound, paste the caption.' };
        log(`reel: ${src.ref} (${r.seconds} s, ${bg})`);
      } catch (e) { log('reel failed: ' + e.message); }
    }
  }
  fs.writeFileSync(path.join(outDir, 'plan.json'), JSON.stringify({ monday, rows, reel }, null, 2));
  // Sheet rows (A:J): Date | Day | Format | Ref | Preview | Caption | Link | Approve | Note | Scheduled
  const sheet = rows.map(r => [r.date, r.day, r.format, r.ref, r.preview ? `=IMAGE("${r.preview}")` : '', r.caption, r.link, false, r.note, '']);
  if (reel) sheet.push([reel.date, reel.day, 'Reel', reel.ref, reel.still ? `=IMAGE("${reel.still}")` : '', reel.caption, reel.video, false, reel.note, 'by hand']);
  fs.writeFileSync(path.join(outDir, 'sheet-rows.json'), JSON.stringify(sheet, null, 2));
  console.log(JSON.stringify({ monday, count: rows.length, outDir, items: rows.map(r => `${r.date} ${r.day} ${r.format} ${r.ref}`) }, null, 2));
})().catch(e => { console.error('[build] FAILED: ' + e.message); process.exit(1); });
