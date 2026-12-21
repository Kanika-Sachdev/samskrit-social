#!/usr/bin/env node
// "The verse, written": a 9:16 reel of one verse revealed pāda by pāda over a looping background.
// Usage: node scripts/render-reel.js --only <slug>/<nodeId> --bg <background.mp4> --out out/reels/<name>.mp4 [--audio drone.mp3] [--label "..."]
// The background is played forward then backward so any 6 to 10 s clip loops without a jump.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const site = require('../lib/site');
const { refOf, displayName } = require('../lib/pick');

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : []).filter(x => x.length));
const log = m => console.error('[reel] ' + m);
const EXEC = ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].find(p => fs.existsSync(p));

async function renderReel(opts) {
  const { slug, nodeId } = opts;
  const out = opts.out || `out/reels/${slug}-${nodeId}.mp4`;
  const args = { bg: opts.bg, audio: opts.audio, label: opts.label };
  const work = path.join(path.dirname(out), path.basename(out, '.mp4') + '-layers');
  fs.mkdirSync(work, { recursive: true });

  const vs = await site.verses(slug);
  const v = vs.find(x => x.nodeId === nodeId);
  if (!v) throw new Error('verse not found');
  const books = await site.books();
  const label = args.label || `${displayName(slug, books.find(b => b.slug === slug))} · ${refOf(v)}`;

  // 1. Text layers as transparent PNGs.
  const b = await chromium.launch({ executablePath: EXEC, args: ['--font-render-hinting=none'] });
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.resolve(__dirname, '..', 'templates', 'reel.html'));
  const info = await page.evaluate(d => window.__render(d), { label, dev: v.dev, iast: v.iast, en: v.en });
  await page.evaluate(() => document.fonts.ready);
  for (const id of info.layers) await page.locator(`#${id} .layer`).screenshot({ path: path.join(work, `${id}.png`), omitBackground: true });
  await b.close();
  log(`layers: ${info.layers.join(', ')}`);

  // 2. Timeline (seconds). Each pāda gets 1.8 s, then IAST, then meaning, then the end card.
  const T = { label: 0.5 };
  for (let i = 0; i < info.padas; i++) T[`pada${i}`] = 1.2 + i * 1.8;
  const afterPadas = 1.2 + info.padas * 1.8 + 0.6;
  T.iast = afterPadas; T.meaning = afterPadas + 2.0;
  const words = (v.en || '').split(/\s+/).length;
  const textOut = T.meaning + Math.min(9, Math.max(5, words / 4));   // time to read the meaning
  T.end = textOut + 0.4;
  const total = T.end + 3.6;
  log(`duration ${total.toFixed(1)} s`);

  // 3. Compose with ffmpeg: ping-pong background, shade, layers fading in, all text fading out before the end card.
  const inputs = ['-stream_loop', '-1', '-i', path.join(work, 'bgloop.mp4')];
  let bgIn = args.bg;
  if (!bgIn || bgIn === 'brand' || !fs.existsSync(bgIn)) {
    // Free animated background in the brand colours: Night, Midnight and a hint of Deep Red, drifting slowly.
    bgIn = path.join(work, 'brand.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'gradients=s=1080x1920:c0=0x131729:c1=0x1A1F3C:c2=0x3a1420:c3=0x131729:nb_colors=4:speed=0.004:d=8:r=30',
      '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', bgIn]);
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', bgIn, '-filter_complex',
    '[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,setsar=1,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]',
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(work, 'bgloop.mp4')]);
  const order = ['shade', 'label', ...Array.from({ length: info.padas }, (_, i) => `pada${i}`), 'iast', 'meaning', 'end'];
  order.forEach(id => inputs.push('-loop', '1', '-t', String(total), '-i', path.join(work, `${id}.png`)));
  let fc = `[0:v]trim=0:${total},setpts=PTS-STARTPTS[bg0];`;
  let last = 'bg0';
  order.forEach((id, k) => {
    const idx = k + 1;
    let f = `[${idx}:v]format=rgba`;
    if (id !== 'shade') {
      const st = T[id];
      f += `,fade=t=in:st=${st.toFixed(2)}:d=0.8:alpha=1`;
      if (id !== 'end') f += `,fade=t=out:st=${textOut.toFixed(2)}:d=0.6:alpha=1`;
    }
    fc += `${f}[l${idx}];[${last}][l${idx}]overlay=0:0:format=auto[o${idx}];`;
    last = `o${idx}`;
  });
  fc += `[${last}]fade=t=out:st=${(total - 0.6).toFixed(2)}:d=0.6,format=yuv420p[vout]`;
  const audio = args.audio ? ['-i', args.audio] : ['-f', 'lavfi', '-t', String(total), '-i', 'anullsrc=r=48000:cl=stereo'];
  const aIdx = order.length + 1;
  const afilter = args.audio ? ['-filter:a', `atrim=0:${total},loudnorm=I=-20:TP=-2,afade=t=in:d=1.5,afade=t=out:st=${(total - 2).toFixed(2)}:d=2`] : [];
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, ...audio, '-filter_complex', fc, '-map', '[vout]', '-map', `${aIdx}:a`, ...afilter,
    '-t', String(total), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);
  // A still for the approvals sheet preview (the full verse on screen).
  const still = out.replace(/\.mp4$/, '-still.jpg');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String((T.meaning + 1.5).toFixed(1)), '-i', out, '-frames:v', '1', '-q:v', '3', still]);
  return { out, still, seconds: +total.toFixed(1), label };
}

module.exports = { renderReel };

if (require.main === module) {
  const [slug, nodeId] = String(args.only).split('/');
  renderReel({ slug, nodeId, bg: args.bg, audio: args.audio, label: args.label, out: args.out })
    .then(r => console.log(JSON.stringify(r)))
    .catch(e => { console.error(e); process.exit(1); });
}
