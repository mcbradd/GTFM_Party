import assert from "node:assert/strict";
import {runtime} from "./item-qa/catalog.mjs";
import {idle} from "./item-qa/simulation.mjs";
const g=await runtime();
const maximum = g.jumpSpeed**2/(2*g.gravity);
function race(test){
 const scene=g.river(undefined,undefined,undefined,g.courseBounds,1);
 try{
  scene.lineUp();
  scene.startRace();
  const run=(ticks,move=()=>({}))=>{
   for(let t=0;t<ticks;t++)scene.race(idle.map((keys,i)=>({...keys,...move(i,t)})));
  };
  run(16);
  test(scene,run);
 }finally{scene.dispose()}
}
const p=(r)=>r.body.translation();
function checkArc(s,run,dir,hold=false){
 const base=s.racers.map(r=>p(r).y);
 const peak=base.map(()=>0);
 const launches=base.map(()=>0);
 const airborne=base.map(()=>false);
 run(320,(i,t)=>{
 const r=s.racers[i];
 const y=base[i]-p(r).y;
 const vy=r.body.linvel().y;
 peak[i]=Math.max(peak[i],y);
 if(y<=0.5&&vy>=-1)airborne[i]=false;
 if(vy<-430&&!airborne[i]){
  launches[i]++;
  airborne[i]=true;
 }else if(vy<-430&&airborne[i])assert(vy>-440,"Repeated launch without landing");
 assert(!r.gripping&&!r.chalkGrip,"Wall grip via jump");
 assert(y<maximum+1,`P${i+1} gained ${y} beyond a single ${maximum} jump`);
 return {direction:dir,jump:hold||!t|| (i>0&&t%(i+1)===0),vertical:-1};
 });
 for(const [i,count] of launches.entries()){
  assert(peak[i]>maximum-3,`P${i+1} jump swallowed ${peak[i]}`);
  if(hold||i===0)assert.equal(count,1,"held jump repeated");
  else assert(count>=2,"landing failed to rearm jump");
 }
 return peak;
}
try{
 race((scene,run)=>checkArc(scene,run,0,true));
 race((scene,run)=>{
  run(170,()=>({direction:1}));
  checkArc(scene,run,1);
 });
 for(const kit of [["equip gloves","equip steps","climbing chalk","equip jetpack","equip fan","equip wing"],["equip helicopter","equip drone","equip balloon","equip pole","equip ball","equip spring"]]){
  race((s,run)=>{
   kit.forEach((word,i)=>assert(s.buildCrossing(i,word,false),word));
   run(170,()=>({direction:1}));
   checkArc(s,run,1);
   assert(s.racers.every(r=>!r.solved.size),"Jump granted cliff credit");
  });
 }
 race((s,run)=>{
  const r=s.racers[0];
  r.fuel.push(100,200,300);
  checkArc(s,run,0);
  assert.equal(r.fuel.length,3,"Jump spent stored fuel in the air");
 });
 console.log("Single jump: held, pulsed, cliff, two equipment rosters and stored fuel passed");
}finally{await g.server.close()}
