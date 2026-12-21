import fs from "node:fs";
import {resolve} from 'node:path';
import {server} from "./host.mjs";
import {prepare} from "./drive.mjs";
import {reader} from "./read.mjs";
import inputs from "./inputs.json" with {type:"json"};

const out=resolve(process.argv[2] || 'test-results/mill-controls/frames');
fs.mkdirSync(out,{recursive:true});
const b=await server(4554);
const rows=[];
async function take(id,portrait,dual=false){
 const task=structuredClone(inputs[id]);task.portrait=portrait;
 if(dual){
    task.humans=[0,1];
    // Keep the peer neutral during its own typing pauses. Submit using the
    // editor form without taking keyboard focus from the adjacent browser.
    const guest=task.reference[0][1];
    for(const t of Object.keys(guest.moves)) if(guest.moves[t]===256)guest.moves[t]=0;
   }
 const viewport=portrait?{width:390,height:844}:{width:1440,height:900};
 const page=await b.open(task,prepare,{viewport,deviceScaleFactor:1,reducedMotion:portrait?'reduce':'no-preference',hasTouch:portrait});
 try{
   for(let i=0;i<=task.maker;i++){
     await page.evaluate(()=>qa.start());
     if(i<task.maker)await page.evaluate(()=>qa.run());
   }
   await page.evaluate(reader,{at:task.at,cross:id===187409,top:id===11551?3980:false});
   if(dual)await page.evaluate(reader,{at:2460,seat:1});
   const shots=id===187409?[2056,2057,2325,2350,2355,2410,2598,2662,2729,2880,2962]:
     [2231,2264,2270,2281,2514,2524,2550,3400,4031,4100,4188,4198,4218,4228,4246,4256,4276,4286,4500];
   if(dual){shots.length=0;shots.push(2524,2780,3800,4040,4198,4276,4286)}
   for(const tick of shots){
     const item=await page.evaluate(tick=>{
       qa.run(tick);
       qa.paintOnce();qa.guest?.paintOnce();
       const {ticks,goal,maker,hash}=qa.state();
       const state=qa.trace.at(-1);
       return {ticks,maker,hash,goal,controls:qa.keys,
         guest:qa.guest?.state().goal,guestKeys:qa.guest?.keys,
         actors:state.map(s=>[s[3],s[4],s[10],s[5],s[7],s[8],s[13]])};
     },tick);
     const stem=id+'-'+(dual?'paired':portrait?'portrait':'wide')+'-'+tick;
     if(!dual)await page.screenshot({path:resolve(out,stem+'.png')});
     if(dual){
       await page.locator('#peer').screenshot({path:resolve(out,stem+'-P2.png')});
       await page.evaluate(()=>scrollTo(0,0));
       await page.screenshot({path:resolve(out,stem+'-P1.png')});
     }
     rows.push({stem,id,viewport,portrait,...item});
     console.log(stem,item.goal,item.guest??"");
   }
 }finally{await page.close()}
}
try{
 if(process.argv[3]==="paired")await take(11551,false,true);else await Promise.all([take(187409,true),take(187409,false),take(11551,true),take(11551,false),take(11551,false,true)]);
}finally{
 fs.writeFileSync(resolve(out,process.argv[3]==='paired'?'paired.json':'frames.json'),JSON.stringify(rows,null,2));await b.close()
}
