// Focused demonstrations for #3. Run from a clean checkout of the candidate.
import assert from "node:assert/strict";
import fs from "node:fs";
import {resolve} from "node:path";
import {execFileSync} from 'node:child_process';
import {gzipSync} from "node:zlib";
import {createHash} from 'node:crypto';
import {server} from "./host.mjs";
import {prepare} from "./drive.mjs";
import {reader} from "./read.mjs";
import inputs from "./inputs.json" with {type:"json"};
const out=resolve(process.argv[2]??'test-results/mill-controls');
fs.mkdirSync(out,{recursive:true});
const tree=execFileSync('git',['rev-parse','HEAD:src'],{encoding:'utf8'}).trim();
const b=await server(4557);
const save=(file,s)=>{
 const bytes=gzipSync(s);
 fs.writeFileSync(resolve(out,file+'.gz'),bytes);
 return createHash('sha256').update(s).digest('hex');
};
const score=(ticks,maker)=>{
 const beats=ticks.map(t=>t===null?0:ticks.filter(other=>other===null||other>t).length);
 const adjustment=ticks[maker]===null?-5:1;
 return {beats,adjustment,points:beats.map((x,i)=>x+(i===maker?adjustment:0))};
};
async function check(id,mode){
 const task=structuredClone(inputs[id]),mixed=id===80849;
 const name=id+'-'+mode;
 if(mixed){
   task.extraJump=4;
   task.seconds=60;
   const a=task.reference[3][0],g=task.reference[3][1];
   // Delay the host's sprint to the exit for a contested build. Both
   // appointments are fixed before starting the match, independent of drafts.
   for(const [t,m] of Object.entries(a.moves).reverse())if(t>3501){a.moves[+t+440]=m;delete a.moves[t]}
   a.moves[3710]=256;a.moves[3880]=0;a.words[3880]='equip skis';
   g.words[621]=g.words[762];delete g.words[762];
   task.kits={3:[null,null,"equip broom","equip windmill","equip trampoline","equip balloon"]};
 }
 const p=await b.open(task,prepare);
 try{
 let totals=Array(6).fill(0),checked=0;
 const prior=[];
 for(let maker=0;maker<=task.maker;maker++){
   await p.evaluate(()=>qa.start());
   if(maker===task.maker&&!mixed)await p.evaluate(reader,{at:task.at,other:mode==='right',cross:mode==='cross',top:mode==='top'?3980:false});
   const geometry=await p.evaluate(at=>{qa.run(at);return qa.geometry()},id===11551?2260:id===187409?2330:id===41795?2510:2250);
   const row=await p.evaluate(()=>{qa.run();return qa.result()});
   const scoring=score(row.finish,maker);
   totals=totals.map((x,i)=>x+scoring.points[i]);
   assert.deepEqual(totals,row.totals);
   if(mixed){assert.deepEqual(row.preOverride,row.finish);assert.equal(row.compared,row.ticks+1);checked+=row.compared}
   if(maker<task.maker){prior.push(row.finish);continue}
   const raw=await p.evaluate(()=>JSON.stringify(qa.trace));
   const trace=JSON.parse(raw);
   const hashes={host:save(name+'.host',raw),actions:save(name+'.actions',JSON.stringify(row))};
   const who=mixed?4:0,all=trace.map(r=>r[who]);
   const launches=all.flatMap((s,i)=>s[10]&&s[10]!==all[i-1]?.[10]?
     [[i,s[10],s[21],s[11],s[5],s[12]]]:[]);
   const landings=[];
   for(const [i,tool,,x,dose,hook]of launches){
     if(tool!=='climbing chalk')continue;
     assert.equal(dose,all[i-1][5]-1);
     assert.equal(all[i][13],4);
     assert(!(all[i-1][13]&4));
     const landing=all.findIndex((s,k)=>k>i&&s[9]===hook+24&&s[15]);
     assert(landing>i&&landing<i+340);
     assert(Math.min(Math.abs(x-2846),Math.abs(x-3110))<=14);
     landings.push(landing);
   }
   const roof=all.findIndex(s=>s[9]===-2305);
   const walk=all.findIndex((s,t)=>t>=roof&&s[7].length>=3);
   assert(roof>0&&walk>roof&&all[roof][7].length===2&&all[walk][2]===0);
   const drop=all.flatMap((s,t)=>s[13]&8&&!(all[t-1]?.[13]&8)?[t]:[]);
   assert(row.finish[who]&&row.finish.every(Boolean));
   const result={name,hash:row.hash,maker,seat:who,prior,finish:row.finish,...scoring,totals,
     launches,landings,roof,credits:all[roof][7],drop,walk,credited:all[walk][7],hashes};
   if(mixed){
     hashes.guest=save(name+'.guest',await p.evaluate(()=>JSON.stringify(qa.guest.trace)));
     assert.equal(hashes.host,hashes.guest);
     const response=row.replies.filter(r=>r[2]===who&&r[1]>roof);
     assert.deepEqual(response.map(r=>r.slice(3)),[['equip skis',2,2],['equip bicycle',2,3]]);
     assert.deepEqual(drop.length,1);
     const reset=await p.evaluate(()=>{
       qa.start();qa.run(90);
       return [qa.trace.length,JSON.stringify(qa.trace)===JSON.stringify(qa.guest.trace),
         qa.trace[0].every(s=>!s[0]&&!s[1]&&!s[2]&&!s[5]&&!s[6].length&&!s[7].length&&s[8]===null&&!s[16].length&&!s[22]&&s[23]===-1&&!s[24]&&!s[25]&&!s[26].length)];
     });
     assert.deepEqual(reset,[91,true,true]);
     Object.assign(result,{checked,reset,response,draws:row.draws.filter(r=>r[6]),
       movement:all.flatMap((s,t)=>t>roof&&s[1]!==all[t-1][1]?[[t,s[1],s[2]]]:[])});
   }else{
     assert(row.finish[0]<=5400);
     const cues=row.history[0].goals.filter(([t])=>t>=task.at);
     const first=cues.find(([,s])=>s.includes('Both piers'));
     assert(first&&first[0]<launches.find(x=>x[1]==='climbing chalk')[0]);
     const stops=cues.filter(([,s])=>s.includes('Both piers · Stop ·'));
     assert(stops.length&&cues.some(([,s])=>s.includes('Release ↑')));
     for(const [t,s]of cues){
       if(s.includes('You finished'))continue;
       assert(s.includes("P1 ·")&&s.includes("Reach the red flag")&&s.includes(all[t][7].length+"/3"),s);
       if(/Climbing ·|Hold ↑ Chalk|Release ↑|Both piers · Stop ·/.test(s))assert(!/[←→]/.test(s),s);
       if(s.includes("Hold ↑ Chalk"))assert(s.includes("×"+all[t][5])&&all[t][15]&&!all[t][13],s);
       if(s.includes("Finish typing"))assert(!/Hold ↑|Tap ↓|Walk with/.test(s),s);
     }
     const side=launches.filter(x=>x[1]==='climbing chalk').map(x=>x[3]<2978?'L':'R').join('');
     if(id!==11551){
       assert.deepEqual(launches.slice(0,2).map(a=>a.slice(1,3)),[['grappling gun',3],['equip pole',0]]);
       assert.equal(launches[0][4],6);
       assert.equal(side,mode==='cross'?'LRRRR':mode==='right'?'RRRRR':'LLLLL');
     }else if(mode==='top'){
       assert.equal(drop.length,3);
       assert.deepEqual(drop.map(t=>all[t][2]),[3,2,1]);
       for(const phrase of ['Tap ↓','Release ↓'])assert.equal(cues.filter(([,s])=>s.includes(phrase)).length,3);
     }
     assert.deepEqual(geometry.grips,{left:2846,right:3110});
     if(id===11551)assert.deepEqual(geometry.bank,{right:3110});
     assert.deepEqual(geometry.mid.map(x=>x[2]),['left','left','left','right']);
     assert.equal(geometry.mid[0][1],undefined);
     const overlap=trace.map(([a,...rivals])=>rivals.map(b=>a[10]==='climbing chalk'&&b[10]==='climbing chalk'&&Math.abs(a[4]-b[4])<30?
       Math.abs(a[3]-b[3])<15?'stack':'split':null).find(Boolean));
     if(mode==='cross')assert(overlap.includes('stack')&&overlap.includes('split'));
     Object.assign(result,{first,side,grips:geometry,stack:overlap.indexOf('stack'),split:overlap.indexOf('split'),
       recovery:cues.filter(([,s])=>/Try equip|Tap ↓|Release ↓|Walk with/.test(s))});
   }
   fs.writeFileSync(resolve(out,name+'.json'),JSON.stringify(result));
   return result;
 }
 }finally{await p.close()}
}
try{
 const panel=[[11551,'near'],[11551,'top'],[187409,'near'],[187409,'cross'],[41795,'near'],[41795,'right'],[80849,'mixed']];
 const races=[];
 for(let i=0;i<panel.length;i+=3){
   const results=await Promise.allSettled(panel.slice(i,i+3).map(([id,mode])=>check(id,mode)));
   for(const r of results)if(r.status==='rejected')console.error(r.reason);else{races.push(r.value);console.log(r.value.name,r.value.finish)}
 }
 assert.equal(races.length,panel.length);
 fs.writeFileSync(resolve(out,'checks.json'),JSON.stringify({tree,races},null,2));
}finally{await b.close()}
