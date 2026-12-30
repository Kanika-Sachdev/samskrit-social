# Access check 2026-12-30

Run after the Cloudflare rule change of 30 Dec 2026. Result: **everything asked for passed**. No errors, no HTTP failures, no Cloudflare challenge page. One thing could not be tested from here (see Limits).

| Test | Result | Error |
|---|---|---|
| Channels, `postiz integrations:list` | ok: 4 channels (Pinterest, Facebook, Instagram, Threads), none disabled | none |
| Channels, `lib/postiz.js` | ok: same 4 | none |
| Posts 30 Dec to 4 Jan, `postiz posts:list` | ok: 5 posts, all QUEUE | none |
| Posts 30 Dec to 4 Jan, `lib/postiz.js` | ok: same 5 | none |
| Instagram `audioSearch` "bhakthinamam", CLI | ok: id 409195359965000 | none |
| Instagram `audioSearch` "bhakthinamam", `lib/postiz.js` | ok: id 409195359965000 | none |
| Image upload (CLI), matrudevo-04.png | ok: fetched back HTTP 200, image/png, 33,974 bytes, identical to the original | none |
| Video upload (CLI), purnamadah/reel.mp4 | ok: fetched back HTTP 200, video/mp4, 1,818,361 bytes, identical to the original | none |
| `lib/site.js` books list | ok: 79 books | none |
| `lib/site.js` isChecked isha-upanishad | ok: true | none |
| Fetch of the uploaded image from outside, without the Postiz login | **not tested** | `getaddrinfo ENOTFOUND postiz.samskritsamhita.org` (this session's network limit, not Cloudflare) |

Posts in the queue: 31 Dec Instagram; 2 Jan Instagram, Facebook, Threads; 3 Jan Instagram. All at 14:00 UTC. Still 5 in QUEUE after the uploads.

## Limits

- **Public fetch of media.** Requests from this session to Postiz have the login added automatically, including the fetch-back of the uploads. So this does not prove that Instagram, Facebook and Threads, which fetch media with no login, get through Cloudflare. Check before 31 Dec 14:00 UTC: open the image address below in a private browser window, and look in Cloudflare security events for blocked requests to `/uploads/`.
- **Large uploads.** The video is only 1.8 MB. Larger files were not tested.
- **Channel refresh.** The channel list has no "needs refresh" field, so that was not visible. The Instagram audio search does show that Instagram's connection works; the other three were only seen as not disabled.

## Test files left in Postiz

Not attached to any post, safe to delete:

- https://postiz.samskritsamhita.org/uploads/2026/12/30/31b10f9d4eaba8bc19527b5ae0ebd1176.png
- https://postiz.samskritsamhita.org/uploads/2026/12/30/5f0c93352adb3dae1094c3bc697a43b32.mp4
