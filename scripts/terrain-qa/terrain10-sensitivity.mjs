import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {classify} from '../level-study/piers.mjs';
const [root,base,candidate,out]=process.argv.slice(2);
const manifest=JSON.parse(readFileSync(join(root,base,'manifest.json')));
const read=(group,room)=>JSON.parse(gunzipSync(readFileSync(join(root,group,room+'.json.gz')))).rows;
function side(r,cut){return r.racers.map((p,i)=>p.finish!=null&&p.finish<=cut?classify(p,i,r.geometry):null);}
const pair=s=>s.includes('left')&&s.includes('right');
const first=r=>Math.min(...r.racers.map(p=>p.finish??Infinity));
const median=a=>{a.sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
const times=[[],[],[],[]],long=[[0,0],[0,0]],wet=[[0,0],[0,0]],gains=[],losses=[];let joint=0,oldCut=0;
for(const room of manifest.rooms){
 const a=read(base,room),b=read(candidate,room);
 for(let turn=1;turn<=6;turn++){
  const x=a.find(r=>r.turn===turn),y=b.find(r=>r.turn===turn);
  if(!x||!y||x.censored||y.censored)continue;joint++;
  const fa=first(x),fb=first(y),pa=pair(side(x,fa+120)),pb=pair(side(y,fb+120)),pc=pair(side(y,fa+120));oldCut+=Number(pc);
  const la=Math.max(...x.racers.map(p=>p.finish)),lb=Math.max(...y.racers.map(p=>p.finish));
  [fa,fb,la,lb].forEach((n,i)=>times[i].push(n));
  if(pa!==pb)(pb?gains:losses).push({room,turn,first:[fa,fb],last:[la,lb],live:pa,candidate:pb,atLiveCutoff:pc});
  for(const [j,row] of [x,y].entries())for(const p of row.racers){
   const ranges=[[row.shore.near,row.shore.far],[row.geometry.path.creek.left,row.geometry.path.creek.right]];
   for(const [k,[left,right]] of ranges.entries()){
    const ticks=p.waterTicks[k],supported=(p.supports??[]).some(s=>Math.max(s[4],s[5])>=left&&Math.min(s[4],s[5])<=right);
    wet[j][k]+=ticks;long[j][k]+=Number(ticks>36&&!supported);
   }
  }
 }
}
writeFileSync(out,JSON.stringify({joint,oldCut,medianFirst:times.slice(0,2).map(median),medianLast:times.slice(2).map(median),long,wet,
 longRateDelta:long[1].map((n,i)=>(n-long[0][i])/(joint*6)),gains,losses},null,2)+'\n');
