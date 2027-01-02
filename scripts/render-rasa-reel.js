#!/usr/bin/env node
// One rasa of the Natyashastra with a few seconds of a public-domain film (Sachin's idea, 29 Dec 2026).
// node scripts/render-rasa-reel.js --config config/rasa/adbhuta.json --film <folder with the cut clips> --out out/adbhuta.mp4 [--stills 1,4,7]
const fs=require('fs'),path=require('path');const {execFileSync}=require('child_process');const {chromium}=require('playwright');const site=require('../lib/site');
const a=Object.fromEntries(process.argv.slice(2).map((x,i,r)=>x.startsWith('--')?[x.slice(2),r[i+1]]:[]).filter(x=>x.length));
(async()=>{
  const c=JSON.parse(fs.readFileSync(a.config,'utf8'));const v=(await site.verses(c.slug)).find(x=>x.nodeId===c.nodeId);if(!v)throw new Error('line not found');if(!await site.isChecked(c.slug))throw new Error('book is not marked checked');
  const toks=[];for(const t of v.dev.trim().replace(/([।॥])/g,' $1 ').trim().split(/\s+/)){if(/^[।॥०-९|]+$/.test(t))toks[toks.length-1].p=(toks[toks.length-1].p||'')+t;else toks.push({i:toks.length,s:t})}
  if(c.lines.flat().length!==toks.length)throw new Error('lines do not cover all words');
  const work=a.out.replace(/\.mp4$/,'-layers');fs.mkdirSync(work,{recursive:true});
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});const p=await b.newPage({viewport:{width:1080,height:1920}});
  await p.goto('file://'+path.resolve(__dirname,'..','templates','rasa-reel.html'));
  const ids=await p.evaluate(d=>window.__render(d),{...c,lines:c.lines.map(l=>l.map(i=>toks[i]))});
  for(const id of ids)await p.locator(`#${id} .layer`).screenshot({path:path.join(work,id+'.png'),omitBackground:true});await b.close();
  fs.writeFileSync(path.join(work,'spec.json'),JSON.stringify({...c,out:path.resolve(a.out),film:path.resolve(a.film),stills:a.stills?a.stills.split(',').map(Number):null}));
  execFileSync('python3',[path.join(__dirname,'compose_rasa_reel.py'),path.join(work,'spec.json')],{stdio:'inherit'});
})().catch(e=>{console.error(e);process.exit(1)});
