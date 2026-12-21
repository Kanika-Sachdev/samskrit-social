// Thin wrapper over the Postiz CLI. Needs POSTIZ_API_KEY (and POSTIZ_API_URL for self-hosted) in the environment.
const { execFile } = require('child_process');

function run(args, { json = true } = {}) {
  return new Promise((resolve, reject) => {
    execFile('postiz', args, { env: { NODE_USE_ENV_PROXY: '1', ...process.env }, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(`postiz ${args[0]} failed: ${(stderr || stdout || err.message).toString().slice(0, 4000)}`));
      if (!json) return resolve(stdout);
      // The CLI sometimes prints a header line before the JSON.
      const s = stdout.toString();
      const i = Math.min(...['{', '['].map(ch => { const k = s.indexOf(ch); return k < 0 ? Infinity : k; }));
      try { resolve(JSON.parse(s.slice(i))); } catch (e) { reject(new Error(`postiz ${args[0]}: could not parse output: ${s.slice(0, 300)}`)); }
    });
  });
}

async function status() { return run(['auth:status'], { json: false }); }
async function integrations() { return run(['integrations:list']); }
async function integrationSettings(id) { return run(['integrations:settings', id]); }
async function trigger(id, method, data) { return run(['integrations:trigger', id, method, ...(data ? ['-d', JSON.stringify(data)] : [])]); }
async function upload(file) { const r = await run(['upload', file]); if (!r || !r.path) throw new Error('upload returned no path'); return r.path; }

// Create one post (or a draft). mediaUrls must be Postiz upload paths. date = ISO string in UTC.
async function createPost({ content, mediaUrls = [], integrationId, date, settings, draft = false }) {
  const args = ['posts:create', '-c', content, '-s', date, '-i', integrationId];
  if (mediaUrls.length) args.push('-m', mediaUrls.join(','));
  if (settings) args.push('--settings', JSON.stringify(settings));
  if (draft) args.push('-t', 'draft');
  return run(args);
}
async function listPosts(startDate, endDate) { return run(['posts:list', ...(startDate ? ['--startDate', startDate, '--endDate', endDate] : [])]); }
async function deletePost(id) { return run(['posts:delete', id], { json: false }); }
async function analytics(integrationId, days = 30) { return run(['analytics:platform', integrationId, '-d', String(days)]); }

// Map our channel names to integration ids by provider identifier.
function mapChannels(list) {
  const by = (ids) => (list || []).find(i => ids.includes(i.identifier || i.providerIdentifier));
  return {
    facebook: by(['facebook', 'facebook-page']),
    instagram: by(['instagram', 'instagram-standalone']),
    threads: by(['threads']),
    pinterest: by(['pinterest']),
  };
}

module.exports = { run, status, integrations, integrationSettings, trigger, upload, createPost, listPosts, deletePost, analytics, mapChannels };
