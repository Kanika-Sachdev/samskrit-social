#!/usr/bin/env node
// Schedule the approved rows in Postiz. Drafts only unless --live.
// Usage: node scripts/schedule-week.js --plan out/2026-12-28/plan.json --approved 2026-12-28,2026-12-29 [--live] [--time 14:00]
// --approved: comma-separated dates whose Approve box is ticked, or a JSON file ([...] or {"dates":[...]})
const fs = require('fs');
const postiz = require('../lib/postiz');
const path = require('path');
const cfgPath = path.join(__dirname, '..', 'config', 'postiz.json');

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : []).filter(x => x.length));
const planFile = args.plan; if (!planFile) { console.error('need --plan'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
// --approved takes a JSON file (array or {dates:[...]}) or a comma-separated list of dates.
let approved = [];
if (args.approved) {
  if (fs.existsSync(args.approved)) { approved = JSON.parse(fs.readFileSync(args.approved, 'utf8')); if (approved.dates) approved = approved.dates; }
  else approved = String(args.approved).split(',').map(s => s.trim()).filter(Boolean);
}
const live = !!args.live;
const enabled = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'channels.json'), 'utf8')); } catch { return {}; } })();
const on = (ch) => enabled[ch] !== false;
const timeUtc = args.time || '14:00'; // 19:30 IST
const log = (m) => console.error('[schedule] ' + m);

async function loadConfig() {
  let cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
  if (!cfg.channels || !cfg.boards) {
    const list = await postiz.integrations();
    const ch = postiz.mapChannels(list);
    cfg.channels = Object.fromEntries(Object.entries(ch).filter(([, v]) => v).map(([k, v]) => [k, v.id]));
    if (ch.pinterest) {
      cfg.boards = {};
      for (const method of ['getBoards', 'boards']) {
        try {
          const boards = await postiz.trigger(ch.pinterest.id, method);
          const arr = boards.output || boards;
          if (Array.isArray(arr) && arr.length) { cfg.boards = Object.fromEntries(arr.map(b => [b.name || b.label, String(b.id || b.value)])); break; }
        } catch (e) { log(`Pinterest ${method}: ${e.message.split('\n')[0]}`); }
      }
      const handPath = path.join(__dirname, '..', 'config', 'boards.json');
      if (!Object.keys(cfg.boards).length && fs.existsSync(handPath)) { cfg.boards = JSON.parse(fs.readFileSync(handPath, 'utf8')); log('Pinterest boards from config/boards.json'); }
    }
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  }
  return cfg;
}

(async () => {
  const cfg = await loadConfig();
  log(`channels: ${JSON.stringify(cfg.channels)}; boards: ${JSON.stringify(cfg.boards)}; mode: ${live ? 'LIVE' : 'drafts only'}`);
  const results = [];
  for (const r of plan.rows) {
    if (!approved.includes(r.date)) { results.push({ date: r.date, status: 'unticked' }); continue; }
    const when = `${r.date}T${timeUtc}:00Z`;
    const ids = [];
    const tryPost = async (name, fn) => { try { const res = await fn(); const id = (res && (res.id || (res[0] && res[0].id) || (res.postId))) || JSON.stringify(res).slice(0, 60); ids.push(`${name}:${id}`); log(`${r.date} ${name} ok`); } catch (e) { ids.push(`${name}:ERROR ${e.message.slice(0, 120)}`); log(`${r.date} ${name} FAILED ${e.message}`); } };
    if (cfg.channels.instagram && on('instagram')) await tryPost('instagram', () => postiz.createPost({ content: r.captions.feed, mediaUrls: r.media.feed, integrationId: cfg.channels.instagram, date: when, settings: { post_type: 'post' }, draft: !live }));
    if (cfg.channels.facebook && on('facebook')) await tryPost('facebook', () => postiz.createPost({ content: r.captions.facebook, mediaUrls: r.media.feed, integrationId: cfg.channels.facebook, date: when, draft: !live }));
    if (cfg.channels.threads && on('threads')) await tryPost('threads', () => postiz.createPost({ content: r.captions.threads, mediaUrls: r.media.thread.slice(0, 1), integrationId: cfg.channels.threads, date: when, draft: !live }));
    if (cfg.channels.pinterest && on('pinterest')) {
      const boardId = cfg.boards && (cfg.boards[r.captions.board] || Object.values(cfg.boards)[0]);
      await tryPost('pinterest', () => postiz.createPost({ content: r.captions.pin.description, mediaUrls: r.media.pin.slice(0, 1), integrationId: cfg.channels.pinterest, date: when, settings: { title: r.captions.pin.title, link: r.captions.pin.link, board: boardId }, draft: !live }));
    }
    results.push({ date: r.date, status: live ? 'scheduled' : 'draft', ids });
  }
  console.log(JSON.stringify({ monday: plan.monday, live, results }, null, 2));
})().catch(e => { console.error('[schedule] FAILED: ' + e.message); process.exit(1); });
