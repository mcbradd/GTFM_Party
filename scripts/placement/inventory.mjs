import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inventory, runtime } from "../item-qa/catalog.mjs";
import { idle, sample } from "../item-qa/simulation.mjs";

const dir = "test-results/placement";
mkdirSync(dir, { recursive: true });
const g = await runtime();
try {
  const inv = inventory(g);
  const { toolNames, hooks } = await g.server.ssrLoadModule("/src/games/edition/raceTools.ts");
  const { reactiveCharge } = await g.server.ssrLoadModule("/src/games/edition/placement.ts");
  const entries = new Set([
    ...inv.rows.map((r) => r.input),
    ...inv.forms.map((f) => f.alias),
    ...hooks,
    ...[...toolNames.keys()].map((x) => "equip " + x),
    "small ladder",
    "loose ladder",
    "loose ice",
    "fixed ladder",
    "long zip line",
    "loose plank",
    "collectible bomb",
    "collectible fan",
  ]);
  const grouped = new Map(),
    counts = {},
    cases = [];
  function sig(p) {
    if (!p) return "-";
    const base = p.fieldTool
      ? "gear-" + p.fieldTool
      : p.miniature
        ? "picture"
        : p.pickupOnly
          ? "pickup"
          : p.fixed
            ? "anchor"
            : p.flying
              ? "flight"
              : p.floating
                ? "float"
                : "sink";
    return [
      base,
      p.art,
      p.material,
      p.climbPath,
      p.trigger,
      p.landform,
      reactiveCharge(p) ? "charge" : "",
      p.lootKind,
      ...[
        "waterRide",
        "roadRide",
        "animal",
        "flame",
        "flammable",
        "bouncy",
        "launchSpeed",
        "hasBelt",
        "hasMagnet",
        "hasWind",
        "liftRate",
        "diving",
        "lootContainer",
        "passage",
        "grows",
        "hatchesTo",
        "cooksTo",
        "round",
        "oneWay",
        "edible",
        "drinkable",
        "needsPower",
        "linked",
        "spray",
        "instrument",
        "jumpSpeed",
        "speed",
        "thrust",
        "magnetic",
        "iceGrip",
      ].filter((k) => p[k]),
    ]
      .filter(Boolean)
      .join("/");
  }
  // Keep aliases in the table. Simulate distinct physical variants even
  // when the visible role matches (e.g. short and tall wooden ladders).
  const variants = new Map();
  function cover(word, mode, p) {
    if (!p) return;
    const key = JSON.stringify([
      mode,
      sig(p),
      p.w,
      p.h,
      p.density,
      p.friction,
      p.handling,
      p.heavy,
      p.speed,
      p.jumpSpeed,
      p.launchSpeed,
      p.thrust,
      p.airflow,
      p.conveyor,
      p.liftRate,
      p.mountAction,
      p.fallSpeed,
      p.initialAngle,
      p.switchedOff,
      p.sleeping,
      p.oneWay,
      p.placeOnWater,
      p.locked,
      p.ballStyle,
      p.coating,
      p.rocketMotor,
    ]);
    if (!variants.has(key)) variants.set(key, { word, mode, signature: sig(p), inputs: [] });
    variants.get(key).inputs.push(word);
  }
  for (const w of entries) {
    const maker = g.coursePiece(w),
      racer = g.crossingPiece(w);
    cover(w, "maker", maker);
    cover(w, "racer", racer);
    const a = sig(maker),
      b = sig(racer),
      k = a + " | " + b;
    counts[a.split("/")[0]] = (counts[a.split("/")[0]] || 0) + 1;
    if (!grouped.has(k)) grouped.set(k, []);
    grouped.get(k).push(w);
  }
  const table = [...grouped].map(([k, v]) => k + " | " + v.join(", ")).join("\n") + "\n";
  writeFileSync(dir + "/inventory.txt", table);
  console.log(entries.size, counts, grouped.size);
  const errors = [];
  function probe(word, mode, signature) {
    const s = g.river(undefined, undefined, undefined, g.courseBounds, 0);
    const trace = { word, mode, signature };
    cases.push(trace);
    try {
      s.lineUp();
      const race = mode !== "maker";
      if (race) assert(s.buildCrossing(0, word, mode === "shared"), "clear build rejected");
      else s.drop(g.coursePiece(word), { x: 500, y: 165 });
      s.startRace();
      const p = race ? s.buildsBySeat[0][0] : s.props[0];
      assert.equal(sig(p), signature);
      assert.equal(s.racers.length, 6);
      const role = signature.split("/")[0];
      const loose = ["sink", "float", "flight"].includes(role);
      // Isolate release over a clear channel from the automatic shore target.
      if (loose) p.body.setTranslation({ x: 500, y: 160 }, true);
      trace.start = sample(p.body);
      let low = 0;
      for (let i = 0; i < (loose ? 145 : 12); i++) {
        s.race(idle);
        if (!p.body.isValid()) break;
        low = Math.max(low, p.body.translation().y);
      }
      trace.deepest = low;
      trace.end = p.body.isValid() ? sample(p.body) : null;
      assert(s.racers.every((r) => sample(r.body).every(Number.isFinite)));
      if (trace.end) assert(trace.end.every(Number.isFinite));
      if (!loose)
        assert.deepEqual(trace.end?.slice(0, 2), trace.start.slice(0, 2), "unpowered displacement");
      else if (role === "flight") assert(low < g.water, "free flight submerged");
      else {
        assert(low > 230, "gravity missing");
        const bottom = low + p.h / 2;
        const onBank =
          trace.end &&
          (trace.end[0] - p.w / 2 <= s.terrain.near || trace.end[0] + p.w / 2 >= s.terrain.far);
        if (bottom < g.water - 1) {
          assert(onBank && Math.abs(bottom - g.bank) < 2, "stopped without a bank");
        } else if (role === "float") {
          assert(trace.end, "lost buoyant body");
          const foot = trace.end[1] + p.h / 2;
          if (p.diving && p.speed) assert(foot >= g.riverbed - 2, "active dive");
          else if (p.jumpSpeed) assert(foot < g.riverbed - 1, "jumper stranded");
          else assert(foot < g.riverbed - 1 && foot >= g.water - 12, "buoyancy");
        }
      }
    } catch (e) {
      trace.error = e.message;
      errors.push(trace);
    } finally {
      s.dispose();
    }
  }
  writeFileSync(dir + "/coverage.json", JSON.stringify([...variants.values()]));
  console.log(variants.size, "distinct maker or racer placements");
  for (const { word, mode, signature } of variants.values()) {
    if (mode === "maker") probe(word, mode, signature);
    else for (const view of ["shared", "private"]) probe(word, view, signature);
  }
  writeFileSync(dir + "/outcomes.json", JSON.stringify(cases, null, 2));
  console.log(cases.length, "six-seat probes,", errors.length, "failures");
  for (const e of errors.slice(0, 20)) console.error(e.word, e.mode, e.signature, e.error, e.end);
  if (table !== readFileSync("docs/placement-inventory.txt", "utf8").replaceAll("\r", "")) {
    console.error(
      "Inventory drift. Review test-results/placement/inventory.txt against the consensus table.",
    );
    process.exitCode = 1;
  }
  if (errors.length) process.exitCode = 1;
} finally {
  await g.server.close();
}
