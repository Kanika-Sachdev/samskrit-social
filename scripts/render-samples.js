const path = require('path');
const { renderSlides, close } = require('../lib/render');
const c = require('../lib/compose');
const d = require('../samples/data.json');
(async () => {
  const out = path.join(__dirname, '..', 'out', 'samples');
  await renderSlides({ size: 'feed', slides: c.dailyCarousel(d.vivek1) }, out, 'vivek1-daily');
  await renderSlides({ size: 'feed', slides: c.padaByPada(d.kp1) }, out, 'kp1-pada');
  await renderSlides({ size: 'pin', slides: c.card(d.vivek1) }, out, 'vivek1-pin');
  await renderSlides({ size: 'feed', slides: c.bookCard({ ...d.kpBook, cover: 'file://' + require('path').resolve(__dirname, '..', 'samples', 'kp-cover.jpg') }) }, out, 'kp-book');
  await close();
  console.log('done');
})().catch(e => { console.error(e); process.exit(1); });
