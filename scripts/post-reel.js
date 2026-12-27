#!/usr/bin/env node
// Schedule one reel on Instagram with an Instagram sound. Refuses to run twice for the same folder.
// node scripts/post-reel.js --dir posts/<folder> --date 2026-12-26T14:00:00.000Z --audio <id> --q "<words that find it>" [--type music --volume 40]
const fs=require('fs'),path=require('path');const pz=require('../lib/postiz');
const a=Object.fromEntries(process.argv.slice(2).map((x,i,r)=>x.startsWith('--')?[x.slice(2),r[i+1]]:[]).filter(x=>x.length));
(async()=>{
  const done=path.join(a.dir,'result.json');if(fs.existsSync(done))throw new Error('already scheduled: '+fs.readFileSync(done,'utf8'));
  if(new Date(a.date)<new Date(Date.now()+5*60e3))throw new Error('date is in the past or too close');
  const ig=pz.mapChannels(await pz.integrations()).instagram;if(!ig||(ig.identifier||ig.providerIdentifier)!=='instagram')throw new Error('Instagram (Facebook Business) channel not found');
  const day=a.date.slice(0,10);const has=JSON.stringify(await pz.listPosts(day+'T00:00:00Z',day+'T23:59:59Z'));
  const caption=fs.readFileSync(path.join(a.dir,'caption.txt'),'utf8').trim();if(has.includes(caption.split('\n')[0]))throw new Error('a post with this caption already exists that day');
  let s=null;const seen=[];for(const q of a.q.split('|')){const r=await pz.trigger(ig.id,'audioSearch',{q,type:a.type||'original_sound'});const list=Array.isArray(r)?r:(r.output||[]);seen.push(q+': '+list.map(x=>x.id+' '+x.title).join(', '));s=(Array.isArray(list)?list:[]).find(x=>String(x.id)===a.audio);if(s)break}if(!s)throw new Error('sound not found: '+seen.join(' ; ').slice(0,900));
  const url=await pz.upload(path.join(a.dir,'reel.mp4'));if(!/\.mp4$/.test(url))throw new Error('unexpected upload path '+url);
  const res=await pz.createPost({content:caption,mediaUrls:[url],integrationId:ig.id,date:a.date,settings:{post_type:'post',audio:{id:s.id,title:s.title,artist:s.artist,audio_volume:+(a.volume||100),video_volume:0}}});
  const out={date:a.date,audio:{id:s.id,title:s.title,artist:s.artist},media:url,postiz:res};fs.writeFileSync(done,JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));
})().catch(e=>{console.error('FAILED: '+e.message);process.exit(1)});
