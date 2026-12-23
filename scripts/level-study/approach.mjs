// Loop 2. Issue legal maker layouts and local decisions to the unchanged host.
import assert from "node:assert/strict";

const MAKER = `
    const site=globalThis.study.site;
    const pieces=[...original.layout[1]];
    if(site?.stone)pieces.push(onBank(coursePiece("stone").name,site.stone));
    if(site?.umbrella)pieces.push(onBank(coursePiece("umbrella").name,site.umbrella));
    if(site?.bag)pieces.push(["climbing chalk",site.bag,site.y??305]);
    const course={...original,layout:[original.layout[0],pieces]};
`;
const CODE = `
  function approach(i){
    const task=globalThis.study;
    if(!task.mixed)return 0;
    return (kitSchedule[6*task.block+maker][i]+(task.shift??0))%3;
  }
  function chalkBag(){
    return scene.props.find(x=>x.climbingChalk&&!x.spent&&x.body.isEnabled());
  }
  function seeking(i,p){
    const r=scene.racers[i];
    if(!approach(i)||r.chalk||r.rising||r.tether||r.mode||r.cargo||r.layer||
      r.rested!==bank||p.x<scene.terrain.mill||p.y>bank)return;
    const item=chalkBag();
    if(!item||r.usedPickups.has(item)||scene.objectLayer(item)!==r.layer)return;
    if(approach(i)===2&&!r.trace?.fallback&&Math.abs(p.x-scene.terrain.mill-320)>=10)return;
    return item.body.translation();
  }
`;
const AIM = `
    const focus=seeking(seat,p);
    if(focus) aim=focus.x;
`;
const CONTROLS = `
    const bag=goal===scene.flag&&started&&seeking(s.i,p);
    if(bag){
      r.trace.seek??=ticks+1;
      if(approach(s.i)===2)r.trace.fallback??=ticks+1;
      r.trace.seeking=(r.trace.seeking??0)+1;
      const dx=bag.x-p.x;
      direction=Math.abs(dx)<5 ? 0:Math.sign(dx);
      // Walk to the bag before releasing the ordinary launch. A jump is
      // still a normal button press and can launch a previously built tool.
      up=!s.up&&r.grace>0&&(
          (Math.abs(dx)<35&&bag.y<p.y-26)||
          (Math.abs(dx)>12&&Math.abs(r.body.linvel().x)<10)||
          scene.terrain.jumpAhead(p.x,p.y+24,direction));
    }
`;
const TRACE = `
    if(p.x>=mill)t.entryTick??=ticks;
    if(!t.firstBag){
      const bag=chalkBag();
      if(bag){
        const b=bag.body.translation();
        t.firstBag=[ticks,b.x,b.y,bag.creator??null,p.x,p.y,scene.objectLayer(bag)];
      }
    }
    if(r.chalk&&!t.touch){
      const b=r.chalk.item.body.translation();
      t.touch=[ticks,p.x,p.y,b.x,b.y,r.chalk.item.creator??null,r.chalk.doses,r.layer];
    }
    if(!t.launch&&(r.tether||r.rising)){
      t.launch=[ticks,p.x,p.y,!!r.tether,r.usedPickups.has(chalkBag())];
    }
`;
const REPORT = `
      approach:seats.map(s=>approach(s.i)),
      arrivals:scene.props.filter(p=>p.climbingChalk||p.word==="umbrella"||p.word==="stone").map(p=>[p.name,p.creator??null,p.body.translation().x,p.body.translation().y,p.spent??false,scene.objectLayer(p)]),
`;
function clearance(profile) {
  const room = Math.floor(profile / 6),
    family = profile % 6;
  return family % 2
    ? 660 + 1280 + (family % 3) * 38 + 610 + ((profile * 137 + room) % 7) * 30 + 176 + 66
    : 0;
}
export function scenario(profile, index) {
  const logEnd = clearance(profile);
  const near = Math.max(2980, logEnd + 25);
  const plans = [
    { bag: 3270 },
    { bag: near },
    { bag: 3080, y: 237 },
    { bag: 3270, y: 237 },
    { umbrella: Math.max(3080, logEnd + 42) },
    { bag: near, y: 237 },
    { umbrella: Math.max(3048, logEnd + 42) },
    { bag: 3114 },
  ];
  return { stone: 3170, ...plans[index % plans.length] };
}
export function variants(profile, index) {
  const site = scenario(profile, index);
  const center = site.umbrella ? { stone: 3170, umbrella: 3340 } : { stone: 3170, bag: 3080 };
  const remote = site.umbrella
    ? { stone: 3170, umbrella: Math.max(3052, clearance(profile) + 42) }
    : { stone: 3170, bag: 3290 };
  return {
    base: {},
    stock: { site },
    trial: { site, mixed: true },
    center: { site: center, mixed: true },
    clear: { site: { ...site, stone: 3350 }, mixed: true },
    rotate1: { site, mixed: true, shift: 1 },
    rotate2: { site, mixed: true, shift: 2 },
    remote: { site: remote, mixed: true },
  };
}
export function observeApproach(source, id) {
  return observe(source, id, true);
}
// Panel collection observes the normal controller. Do not even inject the
// discovery target overrides into a release comparison.
export function observeSupply(source, id) {
  return observe(source, id, false);
}
function observe(source, id, discovery) {
  function patch(key, next) {
    const s = source.split(key);
    assert.equal(s.length, 2, key);
    source = s[0] + next + s[1];
  }
  const after = (key, s) => patch(key, key + "\n" + s);
  if (id.endsWith("/edition/cpuCourses.ts")) {
    patch("const course = courses[", "const original = courses[");
    after(
      "const original = courses[(maker - 1 + rematches + courses.length) % courses.length];",
      MAKER,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  after('const chalkClaim = creationWords(crossingPiece("climbing chalk")!);', CODE);
  if (discovery) {
    after("if (grip) aim = millRoutes[seat].aim ?? aim;", AIM);
    patch("} else if (s.pad >= 0) {", CONTROLS + "\n} else if (s.pad >= 0) {");
  }
  after(
    "const t = r.trace ??= {route:[], actions:{}, waterTicks:[0,0], typing:0, chalk:0};",
    TRACE,
  );
  after("globalThis.emitRace({", REPORT);
  // Reject invalid input before the host can pause for an editor correction.
  after("if (!loadLayout(hash)) {", 'throw new Error("Rejected course "+hash);');
  return source;
}
