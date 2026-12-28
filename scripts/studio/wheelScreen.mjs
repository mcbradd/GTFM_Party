import assert from "node:assert/strict";
import { pegX, pinX, wheelChannel, wheelRun } from "../../src/games/edition/atlas/wheel.ts";
import { wheelOpening, wheelPack } from "../../src/games/edition/atlas/wheelPack.ts";
import { ferryRoute } from "../../src/games/edition/maker/opening.ts";
import { millScreen } from "./millScreen.mjs";

const kit = process.env.WHEEL_SUPPLY ?? "G";
function candidates(plan) {
  const channel = wheelChannel(plan);
  const initial = channel.read();
  const states = Array.from({ length: 3600 }, (_, i) => channel.step(i === 239 ? { pin: 3 } : {}));
  const first = (fn) => states.findIndex(fn) + 1;
  const events = {
    clear: first((w) => w.clear),
    release: first((w) => w.pinSeat === 3),
    wind: first((w) => w.taut),
    dock: first((w) => w.raftX === plan.mooring),
  };
  assert(events.clear > 0 && events.clear < events.release && events.release === 240);
  assert(events.wind > events.release && events.dock > events.wind && events.dock <= 600);
  for (const tick of [60, 240, 600, 3600]) {
    const w = states[tick - 1],
      prev = states[tick - 2];
    assert(w.spin > 0 && w.wheel !== prev.wheel && w.fishX !== prev.fishX);
    if (tick <= 240) assert.equal(w.raftX === initial.raftX, tick < 240);
    else assert.notEqual(w.raftX, prev.raftX);
  }
  assert(states.slice(-600).some((w) => w.taut));
  assert(states.slice(-600).some((w) => !w.taut));
  assert(
    states.every(
      (w, i) => Math.abs(w.raftX - (i ? states[i - 1] : initial).raftX) <= plan.speed / 60 + 1e-9,
    ),
  );

  return { initial, states, events };
}
function control(s, plan, name, r, i) {
  const road = ferryRoute(r, false);
  if (name === "road") return road;
  const rescue = ["rescue", "spent", "pinned", "no-current"].includes(name);
  const delay = (rescue ? plan.wheelFirst : i % 2 === 0) ? 620 : 710;
  const near = (x) => Math.abs(x - r.x) < 0.4;
  return {
    axis: s.tick < delay && r.x > 47.88 ? 0 : road.axis,
    jump: r.x >= 49.45 && r.x < 54 && r.y >= 24,
    pull:
      (name !== "pinned" && near(pinX)) ||
      ((name === "jam" || rescue) && near(pegX)) ||
      (rescue && near(plan.socketX)),
  };
}

async function checks(check) {
  for (const [name, remove] of [
    ["dry", { flow: false }],
    ["guarded", { fish: false }],
    ["line", { line: false }],
    ["jam", {}],
    ["spent", {}],
    ["pinned", {}],
    ["no-current", { flow: false }],
  ]) {
    const { result: r } = await check(name, remove);
    assert(r.landings.every((t) => t === null) && r.punts.every((t) => t === null));
    assert.equal(
      r.owner,
      name === "spent" ? 0 : name === "pinned" || name === "no-current" ? 4 : null,
    );
    assert.equal(r.pin, ["line", "jam", "spent"].includes(name) ? 4 : null);
    if (["jam", "spent", "dry", "no-current"].includes(name)) assert.equal(r.spin, 0);
  }
  const rescue = await check("rescue");
  const r = rescue.result;
  assert.equal(r.owner, 4);
  assert.equal(r.peg, 4);
  assert.equal(r.pin, 4);
  assert(r.landings.every(Boolean));
  assert(r.ticks.every((t) => t < 1685));
  assert.equal(r.willow, kit === "L" ? 1 : 0);
  assert.equal(r.spin > 0, kit !== "S");
  assert.equal(r.punts.every(Boolean), kit === "S");

  return rescue;
}
await millScreen({
  id: "wheel",
  kit,
  candidates,
  opening: wheelOpening,
  installed: wheelPack,
  drive: wheelRun,
  control,
  gauge: (w) => ({ peg: w.pegSeat, pin: w.pinSeat, spin: w.milliRadiansPerSecond }),
  checkWindows: (r) => assert.equal(r.pin, 4),
  checks,
});
