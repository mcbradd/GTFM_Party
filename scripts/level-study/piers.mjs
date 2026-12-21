// Record the exact movement start and the subsequent land() decision separately.
// No route target, rounded post-step coordinate or predicted landing establishes a grip.
export function observePiers(source, id) {
  const patch = (needle, next) => {
    const pieces = source.split(needle);
    if (pieces.length !== 2) throw Error("Observer marker changed in " + id + " " + needle);
    source = pieces[0] + next + pieces[1];
  };
  const before = (n, s) => patch(n, s + "\n" + n);
  const after = (n, s) => patch(n, n + "\n" + s);
  if (id.endsWith("/edition/river.ts")) {
    before(
      "r.rising = { tool, item, tick: 0, rise, start: p.y, x: p.x, hook: target };",
      `
      const startingDoses = r.chalk?.doses;
      const supportAt=(x,y)=>terrain.shelves.map((s,index)=>({index,...s})).filter(s=>
        Math.abs(s.y-y)<0.01 && x>=s.x && x<=s.x+s.width);
      const oldReady=launchReady(r,p);
      if(r.pendingClimb){ r.pendingClimb.failed="other launch"; r.pendingClimb=undefined; }
    `,
    );
    after(
      "r.chalk = undefined;\n        }",
      `
      if (item.climbingChalk){
        const {x,start,hook}=r.rising;
        const lower=supportAt(x,r.rested), targets=supportAt(hook.x,hook.y+24);
        const neutral=anchor(terrain,p,0);
        const entry={
          tick:raceTick,seat,x,start,hook:{...hook},before:startingDoses,after:r.chalk?.doses??0,
          pickup:r.usedPickups.has(item),ready:oldReady,rested:r.rested,layer:r.layer,
          lower:lower.map(s=>s.index),target:targets.map(s=>s.index),
          direction,neutral,grip:hasGrip(terrain,p,hook),credits:r.assists.size
        };
        (r.climbs??=[]).push(entry);
        r.pendingClimb=entry;
      }
    `,
    );
    before(
      "r.body.setLinvel({ x: direction * walkSpeed, y: Math.max(0, r.body.linvel().y) }, true);",
      `
      if(r.pendingClimb){r.pendingClimb.failed="release or grip";r.pendingClimb=undefined;}
    `,
    );
    before(
      "r.rising = undefined;\n      return;\n    }\n    // A held direction",
      `
      if(r.pendingClimb){r.pendingClimb.failed="incompatible action";r.pendingClimb=undefined;}
    `,
    );
    before(
      'if (moved >= rise && !["bounce","vault","spring","thrust"].includes(tool))',
      `
      if (r.pendingClimb){
        if(moved>=rise+3)r.pendingClimb.cleared=raceTick;
        else r.pendingClimb.failed="stopped early";
      }
    `,
    );
    after(
      "r.rested = landing?.y ?? bank;",
      `
      if(r.pendingClimb){
        const record=r.pendingClimb;
        record.landed={tick:raceTick,index:terrain.shelves.indexOf(landing),x,y:r.rested};
        if(!record.cleared || !record.target.includes(record.landed.index))record.failed="wrong landing";
        r.pendingClimb=undefined;
      }
    `,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  after(
    "const t = r.trace ??= {route:[], actions:{}, waterTicks:[0,0], typing:0, chalk:0};",
    `
    if(!t.credits || t.credits.at(-1)[1].length!==r.assists.size)
      (t.credits??=[]).push([ticks,[...r.assists],r.layer,r.rested,p.x,r.activeTool]);
    if(!t.layers || t.layers.at(-1)[1]!==r.layer)
      (t.layers??=[]).push([ticks,r.layer,r.assists.size,r.rested,p.x]);
    if(r.rested===base && !t.roof)t.roof={tick:ticks,credits:r.assists.size,x:p.x};
  `,
  );
  after(
    "globalThis.emitRace({",
    `
    geometry:{base:terrain.base,mill:terrain.mill,ledges:terrain.ledges,path:terrain.path,
      shelves:terrain.shelves,start:terrain.start,flag:terrain.flag,
      generation:terrain.generation,upperOffset:terrain.upperOffset},
  `,
  );
  after(
    "...r.trace, finish:seats[i].finish,",
    `
    climbs:r.climbs??[],decision:r.testDecision,
  `,
  );
  return source;
}

export function classify(p, seat, g) {
  const entry = p.climbs.find(
    (c) => p.route[0] && c.tick > p.route[0][0] && c.before > 0 && c.after === c.before - 1,
  );
  if (
    !entry ||
    entry.failed ||
    !entry.cleared ||
    !entry.landed ||
    entry.cleared < entry.tick ||
    entry.landed.tick < entry.cleared ||
    !entry.pickup ||
    !entry.ready ||
    entry.seat !== seat ||
    entry.direction !== 0 ||
    entry.layer !== 0 ||
    entry.lower.length !== 1 ||
    entry.target.length !== 1 ||
    entry.target[0] !== entry.landed.index ||
    !entry.grip ||
    !entry.neutral ||
    entry.neutral.x !== entry.hook.x ||
    entry.neutral.y !== entry.hook.y
  )
    return null;
  const lower = g.shelves[entry.lower[0]],
    upper = g.shelves[entry.target[0]];
  const { x, hook, start, landed } = entry;
  if (
    lower.kind !== "viaduct" ||
    !["mill", "viaduct"].includes(upper.kind) ||
    Math.abs(start + 24 - lower.y) > 2 ||
    lower.y !== entry.rested ||
    upper.y !== hook.y + 24 ||
    upper.y !== landed.y ||
    upper.y >= lower.y ||
    Math.abs(x - hook.x) >= 32 ||
    x < lower.x ||
    x > lower.x + lower.width ||
    landed.x < upper.x ||
    landed.x > upper.x + upper.width
  )
    return null;
  const matches = [];
  for (const b of upper.bearings) {
    if (b.floor !== lower.y) continue;
    for (const side of [-1, 1]) {
      const center = b.x + side * (147 - 15);
      if (Math.abs(x - center) <= 14) matches.push(side < 0 ? "left" : "right");
    }
  }
  return matches.length === 1 ? matches[0] : null;
}
export function closePiers(r) {
  const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
  const sides = r.racers.map((p, i) =>
    p.finish !== null && p.finish <= first + 120 ? classify(p, i, r.geometry) : null,
  );
  return Number(sides.includes("left") && sides.includes("right"));
}
