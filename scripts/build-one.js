#!/usr/bin/env node
// One carousel for one verse, or for the well-known opening part of a longer passage.
// node scripts/build-one.js --only slug/nodeId --name satyameva [--dev-parts 4 --en-parts 4 --hi-parts 4 --words 8]
const fs=require('fs'),path=require('path');const site=require('../lib/site'),pick=require('../lib/pick'),cap=require('../lib/captions'),c=require('../lib/compose'),{renderSlides,close}=require('../lib/render');
const a=Object.fromEntries(process.argv.slice(2).map((x,i,r)=>x.startsWith('--')?[x.slice(2),r[i+1]]:[]).filter(x=>x.length));
const part=(t,n,re,sep)=>n?t.split(re).slice(0,+n).map(x=>x.trim()).join(sep):t;
(async()=>{
  const [slug,nodeId]=a.only.split('/');if(!await site.isChecked(slug))throw new Error('book is not marked checked');
  const v=(await site.verses(slug)).find(x=>x.nodeId===nodeId);const book=(await site.books()).find(b=>b.slug===slug);
  let words=await site.words(slug,nodeId);if(a.words)words=words.slice(0,+a.words);
  words=words.filter((w,i)=>words.findIndex(x=>x.dev===w.dev&&x.en===w.en)===i); // a repeated word is explained once
  const it={slug,nodeId,book:pick.displayName(slug,book),ref:pick.refOf(v),dev:part(v.dev,a['dev-parts'],/(?<=[।॥])\s*/,'\n'),iast:part(v.iast,a['dev-parts'],/(?<=\|)\s*/,'\n'),en:part(v.en,a['en-parts'],/(?<=\.)\s+/,' '),hi:part(v.hi,a['hi-parts'],/(?<=।)\s+/,' '),words};
  const out=path.join(__dirname,'..','out',a.name);fs.rmSync(out,{recursive:true,force:true});
  const files=await renderSlides({size:'feed',slides:c.dailyCarousel(it)},out,a.name);
  await renderSlides({size:'feed',slides:c.card(a['card-hindi']==='no'?{...it,hi:null}:it)},out,'card');await close();
  const spell=t=>a.opening?t.replace(cap.opening(it.iast),a.opening):t; // --opening: the spelling people really type
  const url=ch=>site.verseUrl(slug,nodeId,ch);const caption=spell(cap.feed(it,url('instagram')));
  fs.writeFileSync(path.join(out,'caption.txt'),caption);
  fs.writeFileSync(path.join(out,'caption-facebook.txt'),spell(cap.feed(it,url('facebook'))));
  fs.writeFileSync(path.join(out,'caption-threads.txt'),spell(cap.threads(it,url('threads'))));
  fs.writeFileSync(path.join(out,'item.json'),JSON.stringify(it,null,1));
  console.log(files.length,'slides\n'+caption+'\n');
})().catch(e=>{console.error(e);process.exit(1)});
