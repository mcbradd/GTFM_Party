// Keep the host and word rules intact. Only the experiment's local directional
// input differs. Take the first launch where the normal controller would stand.
import assert from "node:assert/strict";
import { observeSupply, scenario } from "./approach.mjs";

export const gear = [
  ["fan", "equip fan"],
  ["lift", "equip balloon"],
  ["vault", "equip pole"],
  ["step", "equip steps"],
  ["spring", "equip spring"],
  ["bounce", "equip ball"],
].map(([mechanic, word]) => ({ mechanic, word }));
export const allocation = [
  [3, 0, 4, 1, 5, 2],
  [1, 2, 5, 0, 4, 3],
  [5, 2, 1, 4, 0, 3],
  [0, 3, 2, 5, 1, 4],
  [4, 5, 1, 2, 3, 0],
  [3, 1, 0, 2, 4, 5],
  [2, 4, 5, 1, 3, 0],
  [4, 0, 2, 3, 1, 5],
  [1, 3, 4, 0, 5, 2],
  [0, 5, 3, 4, 2, 1],
  [2, 1, 3, 5, 0, 4],
  [5, 4, 0, 3, 2, 1],
];
export const xs = [3044, 3052, 3064, 3072, 3080, 3088, 3096, 3108, 3116];
export const ys = [237, 210, 175, 120, 78, 52];
export function variants(profile, recipe, priorRecipe) {
  const bag = Math.max(xs[recipe % 9], scenario(profile, 1).bag);
  const site = { stone: 3170, bag, y: ys[Math.floor(recipe / 9)] };
  const field = { site, mixed: true };
  return {
    base: {},
    prior: { site: scenario(profile, priorRecipe) },
    stock: { site },
    trial: field,
    low: { ...field, site: { ...site, y: 305 } },
    mirror: { ...field, site: { ...site, bag: 6160 - bag } },
    rotate1: { ...field, shift: 1 },
    rotate2: { ...field, shift: 2 },
    kit1: { ...field, kits: gear, kitShift: 0 },
    kit2: { ...field, kits: gear, kitShift: 3 },
  };
}

const treatment = `
    const phase=approach(s.i);
    const active=phase && !r.trace?.launch && chalkSupply(scene,s.i);
    const seek = !active && approachChalk(scene, s.i, mill, ticks + 1, s);
    if(active && r.rested===bank && p.x>=scene.terrain.mill && !r.mode && !r.cargo && !r.tether){
      r.trace.launchPlan??=ticks+1;
    }
    if(phase && r.trace?.launch && r.trace.route.length===1 && !r.tether &&
       r.rising && r.rising.tool!=="climb" && r.rested===bank &&
       !r.layer && !r.cargo && !r.mode && !r.trace.airEnded) {
      const bag=chalkSupply(scene,s.i);
      const at=bag?.body.translation();
      if(at && p.y>=at.y-40){
        const motion=r.rising;
        const supported=motion.tool==="step";
        const axis=motion.x+(motion.hook.x-motion.x)*Math.max(0,Math.min(1,(motion.start-p.y)/motion.rise));
        const dx=at.x-p.x;
        let steer=phase===1||Math.abs(dx)<=3?0:Math.sign(dx);
        if(supported && steer*(p.x-axis)>=16)steer=0;
        const a=r.trace.air??={first:ticks+1,tool:motion.tool,active:0,changed:0,left:0,right:0,neutral:0};
        a.active++;
        a.changed+=Number(direction!==steer);
        a[steer<0?"left":steer>0?"right":"neutral"]++;
        a.last=ticks+1;
        direction=steer;
      }else r.trace.airEnded=ticks+1;
    }
`;
// Post-step proximity is an observation. Only the production usedPickups
// entry and receipt establish that the racer was actually supplied.
const sample = `
    if(t.launch && t.route.length<=1 && t.firstBag && (!t.touch||t.touch[0]===ticks)){
      const item=chalkBag();
      if(item && scene.objectLayer(item)===r.layer){
        const at=item.body.translation();
        const gap=r.shape.contactCollider(item.body.collider(0),180)?.distance;
        if(gap!=null && (!t.nearest||gap<t.nearest[3]))t.nearest=[ticks,p.x,p.y,gap,at.x,at.y];
        if(!t.levelAt && p.y<=at.y)t.levelAt=[ticks,p.x,p.y,at.x,at.y];
      }
    }
`;
export function observeFlight(s, id) {
  const normal = observeSupply(s, id);
  if (!id.endsWith("/edition/party.ts")) return normal;
  let source = normal;
  function patch(key, value) {
    const [a, b, ...extra] = source.split(key);
    assert.ok(b && !extra.length, key);
    source = a + value + b;
  }
  patch("const seek = approachChalk(scene, s.i, mill, ticks + 1, s);", treatment);
  patch(
    "return kits?.[(kitSchedule[6*block+maker][i]+shift)%6];",
    "return kits?.[(" +
      JSON.stringify(allocation) +
      "[6*block+maker][i]+globalThis.study.kitShift)%6];",
  );
  patch("if (r.typing) t.typing++;", sample + "\nif (r.typing) t.typing++;");
  return source;
}
