import assert from 'node:assert/strict';
import {createServer} from 'vite';
import R from '@dimforge/rapier2d-deterministic-compat';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const srv=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},plugins:[{name:'qa-world',enforce:'pre',transform(code,id){
 if(!id.endsWith('/edition/river.ts'))return;
 const key='    terrain,\n    launchReady,';assert.equal(code.split(key).length,2);return code.replace(key,key+'\n    qaWorld:world,');
}}]});
try{
 await R.init();const load=n=>srv.ssrLoadModule('/src/games/edition/'+n+'.ts');
 const {river,courseBounds}=await load('river'),{field}=await load('collapse'),{millGrips}=await load('airspace');
 assert.doesNotThrow(()=>field(0,320,2760,()=>320,{upperOffset:124,landingWidth:608}));
 assert.throws(()=>field(0,320,2760,()=>320,{upperOffset:125,landingWidth:608}),/Insufficient bearing/);
 let starts=0,casts=0,bearings=0,boundary=0,grips=0;const shapes=[],missing=[];
 for(let seed=0;seed<126;seed++){
  const w=river(undefined,undefined,()=>{},courseBounds,seed,false,10);
  try{
   w.lineUp();w.startRace();const t=w.terrain,phase=(Math.floor(seed/6)+seed)%3;
   assert.equal(t.upperOffset,[24,104,124][phase]);assert.equal(t.generation,10);
   const decks=t.shelves.filter(s=>s.kind==='viaduct').sort((a,b)=>b.y-a.y);
   assert.equal(decks.length,6);assert.equal(decks[0].width,608);
   for(const p of w.racers){const at=p.body.translation();assert.equal(at.x,135);assert.equal(at.y,294);starts++;}
   for(const s of t.shelves)for(const b of s.bearings){
    if(b.foot==='bank'||b.foot==='bed')continue;
    assert(t.shelves.some(p=>p.kind===b.foot&&p.y===b.floor&&b.x-b.half>=p.x&&b.x+b.half<=p.x+p.width));bearings++;
   }
   if(t.upperOffset===124){assert.equal(decks[1].bearings[0].x+180,decks[0].x+608);boundary++;}
   for(const floor of [320,...decks.map(d=>d.y)]){
    const g=millGrips(t,floor);
    if(floor!==320)assert(g.left!==undefined&&g.right!==undefined,JSON.stringify({seed,floor,g}));
    if(g.left===undefined||g.right===undefined)missing.push([seed,floor,g.left??null,g.right??null]);
    for(const side of ['left','right'])if(g[side]!==undefined){
     const here=millGrips(t,floor,{x:g[side],y:floor-24});assert.equal(here[side],g[side]);grips++;
    }
   }
   for(const p of [...decks,...t.ledges]){
    const y=p.y+(p.kind==='viaduct'?6:5),cx=p.x+p.width/2;
    let col;w.qaWorld.forEachCollider(c=>{const v=c.translation();if(!c.parent()&&Math.abs(v.x-cx)<0.01&&Math.abs(v.y-y)<0.01)col=c;});
    assert(col,JSON.stringify({seed,p}));
    for(const x of [p.x+1,cx,p.x+p.width-1]){
     const hit=col.castRay(new R.Ray({x,y:p.y-5},{x:0,y:1}),12,true);
     assert(Math.abs(hit-5)<0.01);casts++;
    }
   }
   shapes.push([seed,t.path.creek.right-t.path.creek.left,t.upperOffset]);
  }finally{w.dispose();}
 }
 writeFileSync(process.argv[2],JSON.stringify({src:execFileSync('git',['rev-parse','HEAD:src'],{encoding:'utf8'}).trim(),starts,casts,bearings,boundary,grips,missing,shapes},null,2)+'\n');
}finally{await srv.close();}
