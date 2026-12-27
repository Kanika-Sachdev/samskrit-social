#!/usr/bin/env node
// Schedule one ready carousel on Instagram and Facebook (all slides) and Threads (single card). Refuses to run twice for the same folder.
// node scripts/post-carousel.js --dir posts/week-1/satyameva --date 2026-12-29T14:00:00.000Z
const fs=require('fs'),path=require('path');const pz=require('../lib/postiz');
const a=Object.fromEntries(process.argv.slice(2).map((x,i,r)=>x.startsWith('--')?[x.slice(2),r[i+1]]:[]).filter(x=>x.length));
(async()=>{
  const done=path.join(a.dir,'result.json');if(fs.existsSync(done))throw new Error('already scheduled: '+fs.readFileSync(done,'utf8'));
  if(new Date(a.date)<new Date(Date.now()+5*60e3))throw new Error('date is in the past or too close');
  const rd=f=>fs.readFileSync(path.join(a.dir,f),'utf8').trim();const day=a.date.slice(0,10);
  if(JSON.stringify(await pz.listPosts(day+'T00:00:00Z',day+'T23:59:59Z')).includes(rd('caption.txt').split('\n')[0]))throw new Error('a post with this caption already exists that day');
  const ch=pz.mapChannels(await pz.integrations());for(const k of ['instagram','facebook','threads'])if(!ch[k])throw new Error('channel missing: '+k);
  const pngs=fs.readdirSync(a.dir).filter(f=>f.endsWith('.png')).sort();const slides=pngs.filter(f=>!f.startsWith('card')),card=pngs.find(f=>f.startsWith('card'));if(slides.length<2||!card)throw new Error('slides or card missing');
  const urls=[];for(const f of slides)urls.push(await pz.upload(path.join(a.dir,f)));const cardUrl=await pz.upload(path.join(a.dir,card));
  const out={date:a.date,media:urls,card:cardUrl,posts:{},errors:{}};
  for(const [k,o] of [['instagram',{content:rd('caption.txt'),mediaUrls:urls,settings:{post_type:'post'}}],['facebook',{content:rd('caption-facebook.txt'),mediaUrls:urls}],['threads',{content:rd('caption-threads.txt'),mediaUrls:[cardUrl]}]]){
    try{out.posts[k]=await pz.createPost({...o,integrationId:ch[k].id,date:a.date})}catch(e){out.errors[k]=e.message}
    fs.writeFileSync(done,JSON.stringify(out,null,2));
  }
  console.log(JSON.stringify(out,null,2));if(Object.keys(out.errors).length)process.exit(1);
})().catch(e=>{console.error('FAILED: '+e.message);process.exit(1)});
