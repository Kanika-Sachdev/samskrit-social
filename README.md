# samskrit-social

The social media machine for samskritsamhita.org. It reads checked verses from the site, renders them into brand posts, and schedules them through Postiz after Kanika's approval. Plan: `claude/social-media-plan.md` in the Samskrit Samhita project; spec: `claude/spec-social-machine.md`.

Nothing here writes to the site. Nothing here contains a secret: keys come from the environment.

## How a week runs
1. **Friday 18:00 IST, build.** `node scripts/build-week.js --monday <next Monday> --history history.json`
   picks 7 items (new checked books first, then verses by weighted rotation), renders PNGs, uploads them to Postiz, and writes `out/<monday>/plan.json` and `sheet-rows.json`. The scheduled task then copies the rows into a new tab of the approval sheet and emails Kanika.
2. **Weekend.** Kanika ticks Approve on the rows she wants.
3. **Monday 10:00 IST, schedule.** `node scripts/schedule-week.js --plan out/<monday>/plan.json --approved approved.json --live`
   creates the posts in Postiz for 19:30 IST on each date (Instagram + Facebook carousel, Threads card, Pinterest pin). Without `--live` it creates drafts only.

`history.json` is built by the task from the sheet's earlier tabs: `{ "posted": [nodeIds], "skipped": { nodeId: count }, "announced": [bookSlugs], "excluded": [nodeIds] }`.

## Data sources (read only)
- `GET /api/books?limit=200`: all books.
- `GET /book/<slug>` contains "checked by our team" only for checked books. This is the postable gate.
- `GET /api/books/<slug>/structure`: full tree with verse content (Devanagari, IAST, English and Hindi meanings).
- `GET /api/books/<slug>/node/<nodeId>`: one verse with ByT5 tokens and word alignment.
- `POST /api/shloka/byt5-word`: the pop-up meaning for one word, exactly as the site shows it.

## Formats
- Daily (Mon to Sat): carousel, 1080x1350: verse, words (6 per slide), meaning with Hindi.
- Sunday: Pada by Pada: the same plus a closing slide.
- Pinterest: single card 1000x1500 with verse, IAST, English and Hindi meaning; title and link in the pin.
- Threads: single card 1080x1350 plus a short text with the link.
- New on the shelf: book card when a checked book first appears.

## Environment
- `POSTIZ_API_KEY`, `POSTIZ_API_URL` (self-hosted: `https://postiz.samskritsamhita.org/api`; the CLI appends `/public/v1` itself). In cloud sessions the CLI needs `NODE_USE_ENV_PROXY=1`, which lib/postiz.js sets.
- `CHROMIUM_PATH` optional; defaults to the Playwright chromium in /opt/pw-browsers.
- Network must reach samskritsamhita.org, cdn.samskritsamhita.org and postiz.samskritsamhita.org.

## Rules baked in
- Only checked books. No famous-verse exception.
- Captions are fixed templates; no generated words. No em dashes.
- A verse without both meanings, or a prose unit, is skipped.
- A verse Kanika skips twice is dropped.
- `config/demand.json` sets book weights, famous verses to pull forward, and festival dates (verify the dates each January).
