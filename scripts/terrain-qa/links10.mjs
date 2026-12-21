import assert from 'node:assert/strict';
import {createServer} from 'vite';
import R from '@dimforge/rapier2d-deterministic-compat';
import {writeFileSync} from 'node:fs';
const srv=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
 await R.init();const load=n=>srv.ssrLoadModule('/src/games/edition/'+n+'.ts');
 const {river,courseBounds}=await load('river'),{openRace,replayGeneration,replayProfile,raceLink}=await load('raceLink');
 globalThis.location=new URL('http://localhost/');
 const mk=(v,seed)=>`#race=${v}.`+encodeURIComponent(JSON.stringify([seed,null,[],false,0]));
 const cases=[];
 for(const seed of [0,1,2,5,41,84900])for(const v of [4,5,6,7,10]){
  const hash=mk(v,seed),g=v<7?6:v;
  assert.equal(replayGeneration(hash),g);assert.equal(replayProfile(hash),seed);
  const make=()=>river(undefined,undefined,()=>{},courseBounds,seed,false,g),w=make(),other=make();
  try{
   w.lineUp();other.lineUp();assert.equal(openRace(w,mk(g===10?7:10,seed)),false);
   assert(openRace(w,hash));assert.equal(w.props.length,0);
   const copy=new URL(raceLink(w)).hash;assert.equal(replayGeneration(copy),g);assert.equal(replayProfile(copy),seed);
   assert(openRace(other,copy));assert.equal(JSON.stringify(w.terrain),JSON.stringify(other.terrain));
   cases.push([seed,v,g,w.terrain.upperOffset,w.terrain.path.creek.right-w.terrain.path.creek.left]);
  }finally{w.dispose();other.dispose();}
 }
 for(const v of [0,3,8,9,11,99]){assert.equal(replayGeneration(mk(v,0)),undefined);assert.equal(replayProfile(mk(v,0)),undefined);}
 writeFileSync(process.argv[2],JSON.stringify({columns:['seed','version','generation','upperOffset','creekWidth'],cases,rejected:[0,3,8,9,11,99]},null,2)+'\n');
}finally{await srv.close();}
