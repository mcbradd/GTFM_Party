import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {classify} from '../level-study/piers.mjs';
const [root,base,candidate,out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
function load(group){
 const dir=join(root,group),read=f=>readFileSync(join(dir,f)),m=JSON.parse(read('manifest.json'));
 const events=read('events.jsonl').toString().trim().split(/\r?\n/).map(JSON.parse),done=events.pop();
 assert(done.complete);const rows=new Map();
 for(const room of m.rooms){
  const bytes=read(room+'.json.gz'),event=events.find(e=>e.room===room);assert.equal(sha(bytes),event.sha256);
  const raw=JSON.parse(gunzipSync(bytes));assert.equal(raw.room,room);
  for(const r of raw.rows){
   assert([5,6].includes(r.openingState.builds.length));
   assert.deepEqual(r.openingState,{props:0,parcel:false,switch:false,snacks:0,builds:r.openingState.builds.map(()=>0)});
   assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.split('.')[1])),[r.profile,null,[],false,0]);
  }
  rows.set(room,raw.rows);
 }
 return {m,rows};
}
function close(r,cut){
 if(!r||r.censored)return false;
 const first=Math.min(...r.racers.map(p=>p.finish??Infinity));
 const sides=r.racers.map((p,i)=>p.finish!=null&&p.finish<=(cut??first+120)?classify(p,i,r.geometry):null);
 return sides.includes('left')&&sides.includes('right');
}
const a=load(base),b=load(candidate);assert.deepEqual([...a.rows.keys()].sort(),[...b.rows.keys()].sort());
let pa=0,pb=0,joint=0,oldCut=0,fullA=0,fullB=0;const effects=[],changes=[],delays=[],slow=[],stalls=[];
for(const room of [...a.rows.keys()].sort((x,y)=>x-y)){
 const ar=a.rows.get(room),br=b.rows.get(room);fullA+=Number(ar.length===6&&!ar.at(-1).censored);fullB+=Number(br.length===6&&!br.at(-1).censored);
 let effect=0;
 for(let turn=1;turn<=6;turn++){
  const x=ar.find(r=>r.turn===turn),y=br.find(r=>r.turn===turn),u=close(x),v=close(y);
  pa+=Number(u);pb+=Number(v);effect+=Number(v)-Number(u);
  if(u!==v)changes.push([room,turn,u,v]);
  if(y?.censored&&!x?.censored)stalls.push([room,turn,y.racers.flatMap((p,i)=>p.finish==null?[[i+1,p.assists,p.at,p.used]]:[])]);
  if(!x||!y||x.censored||y.censored)continue;
  joint++;const first=Math.min(...x.racers.map(p=>p.finish));oldCut+=Number(close(y,first+120));
  for(let i=0;i<6;i++){const d=y.racers[i].finish-x.racers[i].finish;delays.push(d);if(x.wpm[i]<30)slow.push(d);}
 }
 effects.push([room,effect]);
}
let seed=0x743abc21;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const strata=Array.from({length:7},(_,i)=>effects.filter(([r])=>r%7===i));assert(strata.every(s=>s.length));
const boot=[];for(let i=0;i<2500;i++){let n=0;for(const s of strata)for(let j=0;j<s.length;j++)n+=s[Math.floor(rand()*s.length)][1];boot.push(n/(effects.length*6));}boot.sort((x,y)=>x-y);
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
writeFileSync(out,JSON.stringify({base,candidate,rooms:effects.length,scheduled:effects.length*6,joint,pa,pb,delta:(pb-pa)/(effects.length*6),interval:[boot[62],boot[2437]],oldCut,fullA,fullB,meanDelay:mean(delays),slowDelay:mean(slow),changes,stalls},null,2)+'\n');
