#!/usr/bin/env node
// Schedule the approved rows in Postiz. Drafts only unless --live.
// Usage: node scripts/schedule-week.js --plan out/2026-12-28/plan.json --approved approved.json [--live] [--time 14:00]
// approved.json = ["2026-12-28", "2026-12-29", ...] (dates whose Approve box is ticked), or {"dates":[...]}
const fs = require('fs');
const postiz = require('../lib/postiz');
const cfgPath = require('path').join(__dirname, '..', 'config', 'postiz.json');

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : []).filter(x => x.length));
const planFile = args.plan; if (!planFile) { console.error('need --plan'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
let approved = args.approved ? JSON.parse(fs.readFileSync(args.approved, 'utf8')) : [];
if (approved.dates) approved = approved.dates;
const live = !!args.live;
const timeUtc = args.time || '14:00'; // 19:30 IST
const log = (m) => console.error('[schedule] ' + m);

async function loadConfig() {
  let cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
  if (!cfg.channels || !cfg.boards) {
    const list = await postiz.integrations();
    const ch = postiz.mapChannels(list);
    cfg.channels = Object.fromEntries(Object.entries(ch).filter(([, v]) => v).map(([k, v]) => [k, v.id]));
    if (ch.pinterest) {
      try {
        const boards = await postiz.trigger(ch.pinterest.id, 'getBoards');
        const arr = boards.output || boards;
        cfg.boards = Object.fromEntries((arr || []).map(b => [b.name || b.label, b.id || b.value]));
      } catch (e) { log('could not read Pinterest boards: ' + e.message); cfg.boards = {}; }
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
    if (cfg.channels.instagram) await tryPost('instagram', () => postiz.createPost({ content: r.captions.feed, mediaUrls: r.media.feed, integrationId: cfg.channels.instagram, date: when, settings: { post_type: 'post' }, draft: !live }));
    if (cfg.channels.facebook) await tryPost('facebook', () => postiz.createPost({ content: r.captions.facebook, mediaUrls: r.media.feed, integrationId: cfg.channels.facebook, date: when, draft: !live }));
    if (cfg.channels.threads) await tryPost('threads', () => postiz.createPost({ content: r.captions.threads, mediaUrls: r.media.thread.slice(0, 1), integrationId: cfg.channels.threads, date: when, draft: !live }));
    if (cfg.channels.pinterest) {
      const boardId = cfg.boards && (cfg.boards[r.captions.board] || Object.values(cfg.boards)[0]);
      await tryPost('pinterest', () => postiz.createPost({ content: r.captions.pin.description, mediaUrls: r.media.pin.slice(0, 1), integrationId: cfg.channels.pinterest, date: when, settings: { title: r.captions.pin.title, link: r.captions.pin.link, board: boardId }, draft: !live }));
    }
    results.push({ date: r.date, status: live ? 'scheduled' : 'draft', ids });
  }
  console.log(JSON.stringify({ monday: plan.monday, live, results }, null, 2));
})().catch(e => { console.error('[schedule] FAILED: ' + e.message); process.exit(1); });
