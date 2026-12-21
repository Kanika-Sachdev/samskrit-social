#!/usr/bin/env node
// After a Monday scheduling run: record what went out and what Kanika left unticked.
// Usage: node scripts/update-history.js --plan out/2026-12-28/plan.json --approved 2026-12-28,2026-12-29 [--history history.json]
// posted: nodeIds that were scheduled (never picked again). announced: book slugs whose card went out.
// skipped: nodeId -> count of weeks it was offered and left unticked (dropped after 2). excluded: never offer (set by hand).
const fs = require('fs');
const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : []).filter(x => x.length));
if (!args.plan) { console.error('need --plan'); process.exit(2); }
const histPath = args.history || 'history.json';
const plan = JSON.parse(fs.readFileSync(args.plan, 'utf8'));
let approved = [];
if (args.approved) {
  if (fs.existsSync(args.approved)) { approved = JSON.parse(fs.readFileSync(args.approved, 'utf8')); if (approved.dates) approved = approved.dates; }
  else approved = String(args.approved).split(',').map(s => s.trim()).filter(Boolean);
}
const h = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf8')) : {};
h.posted = h.posted || []; h.announced = h.announced || []; h.skipped = h.skipped || {}; h.excluded = h.excluded || []; h.weeks = h.weeks || [];
let posted = 0, skipped = 0;
for (const r of plan.rows) {
  const ok = approved.includes(r.date);
  if (r.kind === 'book') { if (ok && !h.announced.includes(r.slug)) h.announced.push(r.slug); continue; }
  if (!r.nodeId) continue;
  if (ok) { if (!h.posted.includes(r.nodeId)) h.posted.push(r.nodeId); delete h.skipped[r.nodeId]; posted++; }
  else { h.skipped[r.nodeId] = (h.skipped[r.nodeId] || 0) + 1; skipped++; }
}
h.weeks.push({ monday: plan.monday, approved, updated: new Date().toISOString() });
fs.writeFileSync(histPath, JSON.stringify(h, null, 2) + '\n');
console.log(JSON.stringify({ history: histPath, posted, skipped, totalPosted: h.posted.length, announced: h.announced }));
