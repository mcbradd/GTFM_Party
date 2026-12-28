import assert from "node:assert/strict";
import { rackX, spillChannel, spillRun } from "../../src/games/edition/atlas/spill.ts";
import { spillOpening, spillPack } from "../../src/games/edition/atlas/spillPack.ts";
import { ferryRoute } from "../../src/games/edition/maker/opening.ts";
import { millScreen } from "./millScreen.mjs";

const kit = process.env.SPILL_SUPPLY ?? "G";
function candidates(plan) {
  const channel = spillChannel(plan);
  const normal = spillChannel(plan);
  const initial = channel.read();
  const states = Array.from({ length: 3600 }, (_, i) => {
    const working = channel.step(i === 45 ? { rack: 4 } : {});
    const sealed = normal.step();
    assert.equal(sealed.raftX, initial.raftX);
    return { ...working, repair: sealed.seal, wetTwig: sealed.wet };
  });
  const first = (fn) => states.findIndex(fn) + 1;
  const events = {
    divert: first((s) => s.rackSeat === 4),
    collect: first((s) => s.wetTwig === 1),
    seal: first((s) => s.repair === 1),
    lower: first((s) => s.drop > 0),
    dock: first((s) => s.raftX === plan.mooring),
  };
  assert(
    events.divert === 46 &&
      events.collect > events.divert &&
      events.seal > events.collect &&
      events.seal <= 240,
  );
  assert(events.lower > events.seal && events.dock > events.lower && events.dock < 600);
  for (const tick of [60, 240, 600, 3600]) {
    const a = states[tick - 2],
      b = states[tick - 1];
    assert(b.wheel !== a.wheel);
    assert(b.water !== a.water || b.drop !== a.drop || b.draining !== a.draining);
  }
  assert(
    states.slice(-600).some((s) => s.raftX < 57) && states.slice(-600).some((s) => s.raftX > 61),
  );
  assert(
    states.every(
      (s, i) =>
        s.seal === 0 &&
        Math.abs(s.raftX - (i ? states[i - 1] : initial).raftX) <=
          Math.max(3, plan.speed) / 60 + 1e-9,
    ),
  );
  return { initial, states, events };
}

function control(s, plan, name, r, i) {
  const road = ferryRoute(r, false);
  if (name === "road") return road;
  const use = ["rescue", "spent", "no-current", "loose"].includes(name);
  const delay = use ? (kit === "L" ? 730 : plan.wheelFirst ? 630 : 590) : i % 2 ? 770 : 630;
  const near = (x) => Math.abs(x - r.x) < 0.4;
  return {
    axis: s.tick < delay && r.x > 47.88 ? 0 : road.axis,
    jump: r.x >= 49.45 && r.x < 54 && r.y >= 24,
    pull: use
      ? near(plan.socketX)
      : name === "held" || (["windows", "dry", "line"].includes(name) && near(rackX)),
  };
}
async function checks(check, plan) {
  const missing = await check("no-twig", { twig: false });
  assert.equal(missing.result.rack, null);
  assert.deepEqual(
    missing.result.landings.map(Boolean),
    Array.from({ length: 6 }, (_, i) => i % 2 === Number(!plan.wheelFirst)),
  );
  for (const [name, remove] of [
    ["dry", { flow: false }],
    ["line", { line: false }],
    ["intact", {}],
    ["held", {}],
    ["spent", {}],
    ["no-current", { flow: false }],
    ["loose", { line: false }],
  ]) {
    const { result: r } = await check(name, remove);
    const pushes = name === "loose" && kit === "S";
    assert(
      r.landings.every((t) => Boolean(t) === pushes) && r.punts.every((t) => Boolean(t) === pushes),
    );
    const sealed = ["intact", "held", "spent"].includes(name) || pushes;
    assert.equal(r.seal, sealed ? 1000 : 0);
    assert.equal(
      r.owner,
      name === "spent" ? 0 : name === "loose" || (name === "no-current" && kit === "S") ? 4 : null,
    );
  }
  const rescue = await check("rescue");
  const r = rescue.result;
  assert.equal(r.owner, 4);
  assert.equal(r.rack, null);
  assert(r.landings.every(Boolean) && r.ticks.every((t) => t < 1685));
  assert.equal(r.willow, kit === "L" ? 1 : 0);
  assert.equal(r.seal, kit === "S" ? 1000 : 0);
  assert.equal(r.dislodged, kit !== "S");
  assert(r.punts.every((t) => Boolean(t) === (kit === "S")));
  return rescue;
}
await millScreen({
  id: "spill",
  kit,
  candidates,
  opening: spillOpening,
  installed: spillPack,
  drive: spillRun,
  control,
  gauge: (w) => ({ rack: w.rackSeat, seal: w.perMille, dislodged: w.dislodged }),
  checkWindows: (r) => assert.equal(r.rack, 4),
  checks,
});
