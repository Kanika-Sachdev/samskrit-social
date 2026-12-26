#!/usr/bin/env node
// "One verse, heard": 9:16 reel. A painting with a slow push in; the verse appears word by word with the
// site's own checked word meanings; then the whole verse; then the end card. Silent: the recitation is attached on Instagram.
// --times 3.15,4.65,... --end 23 --total 25.4: word times taken from the chosen recitation; the full verse opens the reel until the first word.
// node scripts/render-verse-reel.js --only slug/nodeId --image painting.jpg --credit "..." --join "0+1,12+13" --mute 0 --out out/x.mp4
const fs=require('fs'),path=require('path');const {execFileSync}=require('child_process');const {chromium}=require('playwright');
const site=require('../lib/site');const {refOf,displayName}=require('../lib/pick');
const a=Object.fromEntries(process.argv.slice(2).map((x,i,r)=>x.startsWith('--')?[x.slice(2),r[i+1]&&!r[i+1].startsWith('--')?r[i+1]:true]:[]).filter(x=>x.length));
const EXEC=['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].find(p=>fs.existsSync(p));
(async()=>{
  const [slug,nodeId]=a.only.split('/');const v=(await site.verses(slug)).find(x=>x.nodeId===nodeId);if(!v)throw new Error('verse not found');
  if(!await site.isChecked(slug))throw new Error('book is not marked checked');
  const words=await site.words(slug,nodeId);const mute=new Set(String(a.mute??'').split(',').filter(Boolean).map(Number));
  const joins=new Map(String(a.join||'').split(',').filter(Boolean).map(j=>{const n=j.split('+').map(Number);return [n[0],n]}));
  const beats=[];for(let i=0;i<words.length;){const g=joins.get(i)||[i];if(g.length===1&&mute.has(i)){i++;continue}beats.push({dev:g.map(k=>words[k].dev).join(' '),en:g.filter(k=>!mute.has(k)).map(k=>words[k].en).join(' ')});i+=g.length}
  const out=a.out;const work=out.replace(/\.mp4$/,'-layers');fs.mkdirSync(work,{recursive:true});
  const b=await chromium.launch({executablePath:EXEC});const p=await b.newPage({viewport:{width:1080,height:1920}});
  await p.goto('file://'+path.resolve(__dirname,'..','templates','verse-reel.html'));
  const book=(await site.books()).find(x=>x.slug===slug);
  const ids=await p.evaluate(d=>window.__render(d),{label:`${displayName(slug,book)} · ${refOf(v)}`,beats,dev:v.dev,credit:a.credit||'',look:a.look||''});
  for(const id of ids)await p.locator(`#${id} .layer`).screenshot({path:path.join(work,id+'.png'),omitBackground:true});await b.close();
  fs.writeFileSync(path.join(work,'spec.json'),JSON.stringify({beats:beats.length,beat:+(a.beat||1.5),image:path.resolve(a.image),out:path.resolve(out),crop:a.crop||null,camera:a.camera?JSON.parse(fs.readFileSync(a.camera,'utf8')):null,times:a.times?String(a.times).split(',').map(Number):null,end:a.end?+a.end:null,total:a.total?+a.total:null}));
  execFileSync('python3',[path.join(__dirname,a.camera?'compose_camera_reel.py':'compose_verse_reel.py'),path.join(work,'spec.json')],{stdio:'inherit'});
})().catch(e=>{console.error(e);process.exit(1)});
