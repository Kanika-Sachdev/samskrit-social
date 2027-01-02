# Spec: the social media machine (plan v2)

Owner since 21 Dec 2026: the social chat (Sachin's "No coordinator. We are going to manage all social media"). The coordinator and W4 have no social jobs. Plan: https://claude.ai/artifact/WHrLnqpteh7hhL16MeiWbo. Summary: claude/social-media-plan.md. Demand research: claude/social-demand-research.md. Code: https://github.com/Kanika-Sachdev/samskrit-social (private). Review page for the samples: https://claude.ai/artifact/7zP463vb18n91WznWdZZQW.

## Decided by Sachin, 26 Dec 2026 (wins over everything below)

- **Four posts a week in place of seven:** two reels and two carousels, tested for four weeks. The strategy in claude/social-instagram-research-2026-12-26.md is agreed.
- **Reels** use public-domain museum paintings, one word at a time with the site's checked meanings. The sample passed with both Sachin and Kanika on 26 Dec, and **the first reel went live that day at 19:30 IST**: https://www.instagram.com/reel/DhahNi4Kou2/ (Shantakaram, Vishnu Sahasranama; report: reports/2026-12-26-reel.md in the repo). Built with scripts/render-verse-reel.js, posted with scripts/post-reel.js from posts/2026-12-26-shantakaram.
- **Postiz posts everything; Metricool only measures** (brand id 9274133, Instagram, Facebook and Threads linked; only resanskrit can be added as a rival; the others are not professional accounts). Never schedule the same post in both.
- **Sound on reels:** Postiz 2.26.4 can attach an Instagram sound itself (proven live on 26 Dec 2026, reel DhahNi4Kou2): Instagram settings `audio: {id, audio_volume, video_volume}`, tool `audioSearch`; Facebook Business channel only, reels only. Set `video_volume` 0, since our reels are silent.
- **Sound search works live** (26 Dec): Postiz `audioSearch` with data `{q, type: "original_sound" | "music"}` (the key is `q`) returned 11 recitations of Shantakaram. Chosen for the sample: audio id 1541115986597863, "Shri Vishnu Shantakaram Mantra" by @tohyaaron, 25.4 s, 872 reels. Credit him in the caption, since the reel may be labelled as our own original audio. Word start times (s): 3.15, 4.65, 5.85, 6.75, 8.25, 9.7, 10.75, 11.85, 13.3, 14.5, 15.7, 18.15, 19.3, 20.95; end 23.1. Attached to the first reel on 26 Dec and it plays. Instagram's web page labels it "Original audio" by samskritsamhita, so the caption line "Recitation: @tohyaaron" is the only credit: never drop it.
- **Look (approved 26 Dec):** the miniature version, Cleveland Museum of Art 2018.155, Vishnu on Ananta, Chamba, c. 1700, CC0. Movement stays minimal (one slow drift) and the words large, because Sachin found a moving camera takes the eye off the words (scripts/compose_camera_reel.py, config/cameras/). The night and gold close-up of the Met print was also liked and is unused.
- **Font fix (26 Dec):** ā, ī, ū in the English text (Fraunces) were drawn with the line shifted right in every template; fixed in templates/post.css. The images built on 25 Dec for the week of 28 Dec still have the fault, so do not post them.
- **Rasa series (Sachin's idea, 29 Dec; go-ahead 2 Jan for one private sample):** the rasas of the Natyashastra, each shown with a few seconds of a film. Our text (chapter 6, verse 15) has eight; the ninth, Shanta, is an open question for Kanika. Only films free in both India (1965 or earlier) and the USA (by 2 Jan 2027: 1931 or earlier), old prints, never their soundtrack. Each reel uses the rasa's own sentence (adbhuta: node cmxvtcbso00ivu962f8hefjmq) and its own colour and deity from verses 42 to 45. First sample: Adbhuta, Kaliya Mardan (Phalke, 1919), https://commons.wikimedia.org/wiki/File:Kaliya_Mardan,_The_Childhood_of_Krishna,_1919.webm, 490x360, the leap 40:35 to 40:45, the fight under water 41:02 to 41:16 and 43:58 to 44:12, the dance on the hood 44:13 to 44:54 (the main shot). Sachin attaches the file. Nothing is posted before he and Kanika agree and the rights are looked at.
- **Both weekly tasks are paused (Sachin's yes, 28 Dec):** Friday build trig_01XX9He7Z6Skfa3o8H2RFW4f and Monday schedule trig_01Kb9dFofu8YEnK6hfbE2Gzj. Turn them on again only after both are rewritten for two reels and two carousels a week and Sachin agrees.
- **First week of the new plan (Sachin's yes, 27 Dec):** reels Purnamadah (Isha, peace chant) and Saha Navavatu (Katha, Taittiriya; use the Taittiriya copy cmrq91aj305q8qg6j8mx7p82a, its popups carry meanings in context), carousels Satyameva Jayate (Mundaka 3.1.6) and Matru Devo Bhava (Taittiriya, Shiksha Valli, Anuvaka 11, first four sentences only). Files in posts/week-1. Kanika's other mantras (Gayatri, Rigveda 3.62.10; Mahamrityunjaya, Rigveda 7.59.12; Tamaso Ma, Brihadaranyaka 1.3) are on the site in books not yet checked.
- **Popup style (Kanika's idea, 27 Dec):** the whole verse stays on screen, each word lights up and its meaning opens in a white card, as on the site. scripts/render-popup-reel.js, scripts/compose_popup_reel.py, templates/popup-reel.html, config/reels/. Purnamadah uses our own artwork, a gold disc (scripts/make_gold_disc.py), not a painting: a second disc comes out of the first, is taken away, and the first stays whole. Saha Navavatu uses two gold lamps (scripts/make_lamps.py), one lighting the other. Look and carousels approved by Sachin 27 Dec; Saha Navavatu approved the same evening.
- **Sound when there is no good recitation (Sachin, 27 Dec):** quiet Indian devotional instrumental from Instagram's own music, kept low. Purnamadah: "Om" by stereogully (id 1803923983802801). Saha Navavatu: "Bhakthinamam" by Vijay Karthigeyan (id 409195359965000). Both `music`, audio_volume 40. post-reel.js takes --type music --volume 40.
- **Scheduled (Sachin's yes, 27 Dec 21:07; report reports/2026-12-29-week.md), all 19:30 IST:** Tue 29 Dec Satyameva Jayate, Thu 31 Dec Purnamadah reel, Sat 2 Jan Matru Devo Bhava, Sun 3 Jan Saha Navavatu reel. Carousels on Instagram, Facebook and Threads; reels on Instagram only.
- **Recitation gap (27 Dec):** Instagram's attachable sounds hold only four Purnamadah recordings, all yoga or kirtan artists (ids 27120840314201055 Veda Prema, 796552019377192 Shantala, 26397206193313613 Rob and Melissa, 2576698799337984 Proyecto Mantra), and none of Saha Navavatu. Free-licence recitations exist on Wikimedia Commons for Gayatri and Mahamrityunjaya (Free Art License, Rameshvar) and Gayatri (CC0, Wilfredor).
- **Single carousels:** scripts/build-one.js. Upanishad references now read "Mundaka 3 · Khanda 1 · Verse 6" (lib/pick.js refOf).
- **Texts asked of the coordinator:** claude/request-social-texts-2026-12-26.md.
- **Not yet done:** the Friday build still makes seven posts in the old way. Change it before Fri 1 Jan 17:49. The week of 28 Dec (tab 2026-12-28) stays unticked.

## Changes, 21 night to 24 Dec 2026 (these win over everything below them)

- **Captions (24 Dec, Sachin's yes, commit 9c0d741):** the first line is the verse's opening words in plain Roman spelling + "meaning" + book and reference, e.g. "Shuklambaradharam vishnum meaning | Vishnu Sahasranama, Invocation, Shloka 1". References too long for that go on a second line. Five hashtags at most, specific first: book, topic (config/demand.json `topicTags`), #SanskritShloka (verses only; prose gets #SanskritLiterature), #Sanskrit, #संस्कृत. New posts only; the first post stays as it is. Condition from Sachin: keep if reach is better, so compare at month end. There is only one post with the old captions, so it is a weak baseline.
- **Carousel order (Kanika, 21 Dec):** verse, whole-verse meaning, word by word, end card ("Read it word by word", samskritsamhita.org).
- **Channels (config/channels.json):** Instagram, Facebook, Threads on. Pinterest off: Trial access cannot create public Pins. Standard access was requested 21 Dec, still pending on 26 Dec; when approved set `pinterest: true`.
- **Reels off** (Sachin rejected the 21 Dec reel). Waiting for two or three reference reels from him. No more Higgsfield video.
- **Approval sheet:** restricted, Kanika is Editor (checked 22 Dec).
- **Dates:** server move Sun 27 Dec 06:00 IST; social check the same day 17:00. Upanishads now Wed 30 Dec, so the build of Fri 1 Jan is the first that can include Isha and Mandukya; confirm their slugs and marker first.

## Status, 21 Dec 2026 evening (superseded where the section above differs)

**Built and proven end to end (drafts only, then deleted):** live site read (79 books; checked marker scan finds kavya-prakash, arthashastra, dasharupaka, tarkabhasha, natyashastra, nyaya-siddhanta-muktavali, vivekachudamani, vishnu-sahasranama, svapnavasavadattam, uttararamacharita), Playwright render of the daily 3-slide carousel, Pada by Pada, Pinterest card and book card, upload to Postiz, posts on Instagram, Facebook, Threads and Pinterest (both boards). Repo pushed at e71ed41.

**Decisions taken 21 Dec**
- Daily format is a 3-slide carousel (verse / words / meaning), Monday to Saturday; Sunday is Pada by Pada (adds a closing slide). Pinterest and Threads get the single card.
- Source rule: a verse is usable only if its book page carries "checked by our team". The famous-verse (verse-sitemap) allowance is withdrawn.
- Queue order by demand weights in config/demand.json (Vivekachudamani 3, Vishnu Sahasranama 3, Isha 3, Arthashastra 2, Mandukya 2, Kavyaprakasha, Dasharupaka, Natyashastra, Svapnavasavadattam 1, Tarkabhasha and Muktavali 0.5). At most one "New on the shelf" book card a week, on Thursday.
- Isha and Mandukya are already reviewed and go live with the Upanishads on 24 or 25 Dec (coordinator); they enter the queue as soon as their pages carry the marker.
- Sample approval: Sachin's yes stands in for Kanika's. Weekly ticking stays in the sheet (Kanika or Sachin).
- Reels: a four-week test from 10 Jan, one a week on Sunday, "the verse, written" (text animates over a looping background from a one-time Higgsfield bank); decision pending Sachin's credit budget.

**Where things run.** Postiz key is a network secret on the Claude Code **Default** cloud environment, with POSTIZ_API_URL=https://postiz.samskritsamhita.org/api and POSTIZ_API_KEY=proxy-injected as variables and samskritsamhita.org, cdn.samskritsamhita.org on its allowlist. Scheduled tasks created from a chat inside the Project cannot see any of this, so the two tasks are created from a Code session on Default with the repo attached. Definitions: docs/scheduled-tasks.md in the repo (Friday 17:49 IST build, Monday 09:41 IST schedule; posts at 19:30 IST; history.json in the repo; approvals in the Google Sheet; emails to sachinn317 and thelearnerkanika from config/people.json).

**First post, 21 Dec 2026:** Vishnu Sahasranama dhyāna shloka (शुक्लाम्बरधरं), scheduled 18:30 IST on all four channels (Postiz ids: Instagram cmxx86aa2000fqz7cs3ujcob3, Facebook cmxx86aon000gqz7cnqwimkn4, Threads cmxx86b2m000hqz7c8enj35kw, Pinterest cmxx86bih000iqz7cprsksanu). Recorded in history.json. Report: claude/social-first-post.md.

**Scheduled tasks (live):** "SS social: Friday build" trig_01XX9He7Z6Skfa3o8H2RFW4f (Fri 17:49 IST) and "SS social: Monday schedule" trig_01Kb9dFofu8YEnK6hfbE2Gzj (Mon 09:41 IST), both in the Default environment env_01JqLogPMevFd6dFigE2eUaX with Google Sheets and Gmail attached, auto permissions, push notifications on. They clone the repo fresh each run. The two tasks first made from the Code session (trig_01JbPpEUQ75gsALuYKD2FLYH, trig_011gMM5cAAAG68zrmWjYjAha) had no connectors and are paused. A full-path check (claude/social-full-path-check.md) passed: clone, Postiz four channels, site, CDN, Sheets, Gmail.

**Reels (trial, 21 Dec):** scripts/render-reel.js + templates/reel.html render "the verse, written" (pāda by pāda, IAST, meaning, end card) over a ping-pong looped background, 9:16, about 23 s. Three Higgsfield backgrounds made (manuscript, banyan, river; lamp flame was refused), 269 credits left; Sachin is cancelling Higgsfield next month. Downloading them needs d8j0ntlcm91z4.cloudfront.net allowed, or Sachin attaches the files. Not yet in the weekly pipeline.

**Open:** share the sheet with Kanika as Editor. First weekly build Fri 25 Dec, first scheduled week Mon 28 Dec.

---

# Earlier spec (14 to 21 Dec, kept for the account and app details)

## For the coordinator: account setup status (21 Dec 2026)

**21 Dec: Postiz (v2.26.4) is live at https://postiz.samskritsamhita.org with all four channels connected**: Facebook Page "Samskrit Samhita", Instagram @samskritsamhita (Facebook Business route), Pinterest @samskritsamhita, Threads @samskritsamhita. Public API key generated by Sachin and stored out of chat. Lessons for the run sheet: (1) the Valid OAuth Redirect URIs on Facebook Login for Business and the Pinterest app's redirect URI had not persisted from 19 Dec and had to be re-entered and saved; (2) Meta also needed App Domains (`postiz.samskritsamhita.org`, `samskritsamhita.org`) and a Website platform entry on App settings → Basic before the login dialog would load; (3) Threads failed with "No app ID was sent" until THREADS_APP_ID and THREADS_APP_SECRET were set in .env and Postiz restarted.

All accounts and developer apps exist. Nothing below holds a secret; Sachin types every secret into the server's .env himself.

**Accounts (all done)**
| Channel | Handle / name | State |
|---|---|---|
| Instagram | @samskritsamhita | Professional (Business), category Education, bio and link set, red seal avatar. Connected in Postiz |
| Facebook Page | Samskrit Samhita | Created, Education website, linked to the Instagram account, Kanika has full control. Connected in Postiz |
| Threads | @samskritsamhita | Profile imported from Instagram, public. Connected in Postiz |
| Pinterest | @samskritsamhita (business) | Bio, red seal, website samskritsamhita.org claimed, boards "Verses" (id 1135540562236877395) and "Books" (id 1135540562236877397). Connected in Postiz |
| LinkedIn | linkedin.com/company/samskrit-samhita | Exists (linked from the site footer); not in the plan yet |

**Developer apps**
| App | Where | ID | Products / permissions | Redirect URLs | Mode |
|---|---|---|---|---|---|
| Samskrit Samhita Postiz | developers.facebook.com, business portfolio "Samskrit Samhita" | App ID 1148266851179391 | Facebook Login for Business. Standard access on pages_show_list, pages_read_engagement, pages_manage_posts, pages_manage_engagement, read_insights, business_management, instagram_basic, instagram_content_publish, instagram_manage_comments, instagram_manage_insights. Privacy policy /privacy-policy, terms /terms-and-conditions, data deletion /contact, category Education, red seal icon. App Domains postiz.samskritsamhita.org and samskritsamhita.org; Website platform https://postiz.samskritsamhita.org | https://postiz.samskritsamhita.org/integrations/social/facebook and https://postiz.samskritsamhita.org/integrations/social/instagram | **Live** |
| Samskrit Samhita Threads | developers.facebook.com, same portfolio, use case "Access the Threads API" | Threads App ID 1875667483766103 | threads_basic, threads_content_publish, threads_manage_insights (Ready for testing). Threads Tester role granted to @samskritsamhita and accepted | https://postiz.samskritsamhita.org/integrations/social/threads (same URL in Uninstall and Delete callback) | Unpublished on purpose: a tester account can post through it; publishing would need App Review |
| Samskrit Samhita Postiz | developers.pinterest.com (business account) | see app page | Personal API access; use cases Pin creation and scheduling, Reporting | https://postiz.samskritsamhita.org/integrations/social/pinterest | Trial access (enough for the owning account) |

Note: Threads needs its own app because Meta offers the Threads API only to apps created with the Threads use case; it is not a product inside the "Other"-type app. Advanced access and business verification were not requested on either Meta app: standard access covers the admin's own Page and account, in Live mode too.

**Postiz env (set 21 Dec; Sachin typed the values)**
- `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`: from Samskrit Samhita Postiz → App settings → Basic. Serve Facebook and Instagram.
- `THREADS_APP_ID`, `THREADS_APP_SECRET`: from Samskrit Samhita Threads → Use cases → Customize → Settings.
- `PINTEREST_CLIENT_ID`, `PINTEREST_CLIENT_SECRET`: from the Pinterest app page.
- `FRONTEND_URL` / `MAIN_URL` are exactly `https://postiz.samskritsamhita.org`.
- If a channel ever shows as disconnected in Postiz: click it to refresh the token; for Threads the tester invite must show Active under App roles → Roles in the Threads app.
- Postiz channel ids: Pinterest cmxwzjjy40003qz7c35y0wn7j, Facebook cmxwz29k10001mq9067pu01gv, Instagram cmxwz3msw0003mq90aq5l33ms, Threads cmxwzgpp60001qz7ci6wi5oot. Public API base for the CLI: https://postiz.samskritsamhita.org/api (the CLI adds /public/v1). The Pinterest tool is `boards`, not `getBoards`.

**Approval sheet (done)**
- Google Sheet "Samskrit Samhita social approvals", ID `17WuYBidBJdbdBFYfc-heqlbKGnHGpAKEPbswWdSDe8s`, in the Google account connected to Claude. Kanika to be added as Editor by Sachin.
- Tab `Template` (sheetId 0): header row A1:J1 = Date | Day | Format | Ref | Preview | Caption | Link | Approve | Note | Scheduled; frozen and protected (warning only); H2:H40 checkboxes; C2:C40 dropdown Card / Carousel / Book / Reel; A2:A40 formatted yyyy-mm-dd; F and I wrap; rows 2 to 40 at 160 px for `=IMAGE()` previews. 40 rows, 10 columns.
- Tab `Read me`: Kanika's instructions.
- Friday's task duplicates `Template` to a new tab named by the coming Monday (`2026-12-28`), fills rows 2 onward, and emails the link. Monday's task reads column H of that tab and writes column J.

**Server:** Postiz runs on the new Hostinger KVM 2 in Sachin's own account. Dates: first Friday build 25 Dec, first posts Mon 28 Dec.

## Decisions (Sachin, 14 Dec 2026)
1. Approval mode A (ticks each week) for the first four clean weeks, then mode B (template approved once, posts go out unless unticked by Sunday night).
2. Postiz self-hosted with Docker, on the new Hostinger KVM 2.
3. Channels at launch: Instagram, Pinterest, Threads, Facebook Page. YouTube Shorts in phase 2.

## How the repo works (as built, 21 Dec)
- `lib/site.js` reads the public site API only (books, structure, node, byt5-word for the pop-up meanings). No write access, no admin app.
- `lib/pick.js` plans a week: live checked-marker scan, weighted rotation from `config/demand.json`, reading order within a book (famous list first), one book card a week on Thursday, Sunday Pada by Pada, festival swap-ins from the calendar. `history.json` holds posted nodeIds, announced books, skipped counts (dropped after 2) and excluded nodeIds.
- `templates/post.html` + `post.css` render every format; Tiro Devanagari Sanskrit, Fraunces, Inter from @fontsource; two fit passes so no verse line wraps and nothing is cut.
- `lib/captions.js`: fixed templates, no generated words, no em dashes; utm_source per channel.
- `scripts/build-week.js`, `scripts/schedule-week.js` (drafts unless `--live`), `scripts/update-history.js`, `scripts/render-samples.js`.
- `docs/scheduled-tasks.md`: the two task prompts and schedules.

## Not in scope now
YouTube, English narration, hooks and series writing, the Figma launch posts from October, paid reach, LinkedIn. Reels only as the four-week test described above.

## Rasa series: status 2 Jan 2027
- Look approved by Sachin and Kanika on 2 Jan (Adbhuta sample, config/rasa/adbhuta.json). Same design for every rasa: own film, own colour from Natyashastra 6.42 to 6.43.
- Every rasa reel carries the card "One of the eight rasas of the Natyashastra. Some count nine, with shanta, the peaceful." Source: 6.15 (eight) and the bracketed shanta passage in chapter 6 on our site, line 11 (nine).
- Nothing is posted until the film rights are checked and Sachin says yes to posting.
