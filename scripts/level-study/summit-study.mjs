// Compare legal six-racer timing choices, with normal host admission and movement.
import assert from "node:assert/strict";
import { observeSupply, scenario } from "./approach.mjs";

// Accepted centers on the mill roof. Each nonempty choice occupies the
// glide pickup family for all six drafters and has its own live collider.
export const placements = [null, ["wings",2900,-2322.5], ["umbrella",3070,-2332], ["parachute",2900,-2331]];
export const aid = ["fast conveyor",500,320];
export const runways = [["fast conveyor",2500,304],["fast conveyor",1200,304]];
export function variants(profile,recipe,priorRecipe) {
  const site=scenario(profile,recipe%2);
  const extras=placements[recipe>>1] ? [placements[recipe>>1]] : [];
  const mixed={site,extras,mixed:true};
  return {
    base:{}, prior:{site:scenario(profile,priorRecipe)}, stock:{site,extras}, trial:mixed,
    aid:{...mixed,extras:[...extras,aid]},
    runway:{...mixed,extras:[...extras,runways[profile%2]]},
    pier:{...mixed,pier:true},
    near:{...mixed,site:{...site,bag:scenario(profile,1).bag}},
    far:{...mixed,site:{...site,bag:3270}},
    native:{...mixed,native:true},
    rotate1:{...mixed,shift:1}, rotate2:{...mixed,shift:2},
  };
}

const controls=`
    const role = approach(s.i);
    const creek = scene.terrain.path?.creek;
    const ownedKit = own.some(item => firesLine(item.name) ||
      (item.fieldTool && highTools.has(item.fieldTool)));
    const eligible = role && creek && p.x>creek.right+35 && ownedKit &&
      runner.assists.size<required && goal===scene.flag;
    if (eligible) runner.trace.eligible ??= ticks;
    for (const options of buildPriorities(scene, s.i, route, offset === 0)) {
      if (eligible && choices.land.includes(options[0]) && options.every(x=>choices.land.includes(x))) {
        runner.trace.opportunity ??= ticks;
        if (role===2 && (runner.rested===-1 || runner.rested> (globalThis.study.pier ? bank-1 : scene.terrain.base))) {
          runner.trace.defer ??= ticks;
          break;
        }
        const preferred=globalThis.study.native ? options : [...options].sort((a,b)=>a.length-b.length);
        if(choose(preferred)){
          drafts[s.i].observation.plan=role;
          break;
        }
        runner.trace.noOption ??= ticks;
      } else if (choose(options)) break;
    }
`;
const trace=`
    if(!t.credits || t.credits.at(-1)[1].length!==r.assists.size)
      (t.credits??=[]).push([ticks,[...r.assists],r.layer,r.rested,p.x,r.activeTool]);
    if(!t.layers || t.layers.at(-1)[1]!==r.layer)
      (t.layers??=[]).push([ticks,r.layer,r.assists.size,r.rested,p.x]);
    if(r.rested===base && !t.roof)t.roof={tick:ticks,credits:r.assists.size,x:p.x};
    if(!t.depart && t.roof && (r.ascending || r.layer))
      t.depart=[ticks,r.assists.size,p.x,r.layer];
    if(!t.third && r.assists.size>=required)
      t.third=[ticks,r.layer,r.rested,p.x,p.y,r.activeTool];
    if (r.standing?.conveyor && r.standing.creator===undefined) {
      t.belt ??= [ticks,p.x,0,0];
      t.belt[2]++;
      if (r.typing)t.belt[3]++;
    }
    if(r.sharedRoof)t.sharedRoof=r.sharedRoof;
`;
export function observeSummit(source,id){
  const normal=observeSupply(source,id);
  if(id.endsWith("/edition/river.ts")){
    const key="if (fuel || canopy) equip(r, item, personal || built);";
    assert.equal(source.split(key).length,2);
    return source.replace(key,key + `
      if(canopy && !personal && !built && globalThis.study.extras?.some(([name])=>name===item.name))
        r.sharedRoof ??= [raceTick,item.name,x,r.layer];
    `);
  }
  if(id.endsWith("/edition/cpuCourses.ts")) {
    const key="const course={...original,layout:";
    assert.equal(normal.split(key).length,2);
    return normal.replace(key, "pieces.push(...(globalThis.study.extras ?? []));\n"+key);
  }
  if(!id.endsWith("/edition/party.ts"))return normal;
  let s=normal;
  function patch(key,value){
    const [a,b,...extra]=s.split(key);
    assert.ok(b && !extra.length,key);
    s=a+value+b;
  }
  const build='for (const options of buildPriorities(scene, s.i, route, offset === 0))';
  const end='if (choose(options)) break;\n    }';
  const left=s.indexOf(build),right=s.indexOf(end,left);
  assert(left>0&&right>left);
  patch(s.slice(left,right+end.length),controls);
  const start='scene.draws.push(observation);';
  patch(start, start + `
    observation.at=[p.x,p.y,runner.rested,runner.layer,runner.assists.size];
  `);
  const submitted='Object.assign(draft.observation,{submitted:ticks,accepted:own.length>count});';
  patch(submitted, submitted+`
    if(own.length>count){
      const item=own.at(-1), spot=item.body.translation();
      draft.observation.prop=[item.useKey,item.fieldTool,spot.x,spot.y,scene.objectLayer(item)];
    }
  `);
  patch("if (r.typing) t.typing++;",trace+"\nif (r.typing) t.typing++;");
  return s;
}
