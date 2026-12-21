import assert from 'node:assert/strict';
import {build,preview} from 'vite';
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const config={logLevel:'error',build:{outDir:'test-results/qa-browser-links10',emptyOutDir:true}};
function transform(source,id){
 if(!id.endsWith('/edition/party.ts'))return;
 const key='  if (room) {\n    // Paint the lobby backdrop until the match starts its animation loop.';
 assert.equal(source.split(key).length,2);
 return source.replace(key,`
 globalThis.qaLinks={load(hash){const previous=scene;build(location.origin+location.pathname+hash);
   const t=scene.terrain;return {requested:hash,room:!!room,parsed:replayGeneration(hash),replaced:previous!==scene,seed:t.seed,g:t.generation,offset:t.upperOffset,
    creek:t.path.creek,link:new URL(raceLink(scene)).hash,props:scene.props.map(p=>p.name)};}};
 `+key);
}
await build({...config,plugins:[{name:'qa-link-read',enforce:'pre',transform}]});
const srv=await preview({...config,preview:{port:4557,host:'127.0.0.1',strictPort:true}}),browser=await chromium.launch();
try{
 const page=await browser.newPage();await page.goto(srv.resolvedUrls.local[0]+'?party');await page.waitForFunction(()=>!!globalThis.qaLinks);
 const mk=v=>`#race=${v}.`+encodeURIComponent(JSON.stringify([0,null,[],false,0]));
 const cases=[];
 for(const v of [7,10,7,10,6,10]){
  const r=await page.evaluate(h=>globalThis.qaLinks.load(h),mk(v));
  assert(r.replaced);assert.equal(r.seed,0,JSON.stringify(r));assert.equal(r.g,v,JSON.stringify(r));assert.equal(r.link,mk(v));assert.deepEqual(r.props,[]);cases.push(r);
 }
 writeFileSync(process.argv[2],JSON.stringify(cases,null,2)+'\n');
}finally{await browser.close();await srv.close();}
