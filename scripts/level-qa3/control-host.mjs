import assert from "node:assert/strict";
import { setup } from "../level-qa2/control-host.mjs";

export { capture, issue, shots, source } from "../level-qa2/control-host.mjs";

function observe(src, id) {
  if (!id.endsWith("/edition/party.ts")) return;
  function add(mark, text) {
    assert.equal(src.split(mark).length, 2, mark);
    src = src.replace(mark, mark + "\n" + text);
  }
  add(
    "lastQueued[seat] = at;",
    "(qa.schedule??=[]).push([seat,ticks,mask,sample,viewed,shared,at]);",
  );
  add(
    "at:[r.body.linvel().x,r.body.linvel().y],",
    `
   axis:r.rising?.tool==="step"?r.rising.x+(r.rising.hook.x-r.rising.x)*Math.max(0,Math.min(1,(r.rising.start-p.y)/r.rising.rise)):null,
   line:scene.ropeAt(p,r)?.tool.creator??null,
   mechanic:r.tether?"line":r.rising?.tool??null,
   landing:r.grace, direction:seats[i].direction,
 `,
  );
  add(
    "const qa=globalThis.qa;",
    "qa.display=()=>displayedTick;qa.camera=()=>view.world({x:500,y:240});",
  );
  return src;
}
export const openServer = () => setup(4552, observe);
