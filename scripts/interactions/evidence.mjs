import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { heat, movement } from "./context.mjs";
import { reactions } from "./reactions.mjs";

export function baseline() {
  const map = new Map();
  for (const line of readFileSync("docs/placement-inventory.txt", "utf8")
    .trimEnd()
    .split(/\r?\n/)) {
    const [maker, racer, words] = line.split(" | ");
    for (const input of words.split(", ")) {
      if (map.has(input)) throw Error("duplicate " + input);
      map.set(input, { maker, shared: racer, private: racer });
    }
  }
  return map;
}
export function judge(row, traces) {
  const failures = [];
  if (row.behavior?.some((b) => row.contract?.some((c) => c.name === b.name)))
    failures.push("duplicate vectors");
  for (const name of ["contract", "behavior"]) {
    const checks = row[name];
    if (!checks?.length) failures.push("missing " + name);
    else
      for (const c of checks) {
        if (
          !c.name ||
          c.expected === undefined ||
          c.actual === undefined ||
          !isDeepStrictEqual(c.expected, c.actual)
        )
          failures.push(c.name ?? name);
      }
  }
  if (row.trace !== undefined) {
    const t = traces[row.trace];
    if (!t || t.mode !== row.mode || t.role !== row.role || !t.end || !t.checks.length)
      failures.push("invalid trace");
    else
      for (const c of t.checks)
        if (c.actual === undefined || !isDeepStrictEqual(c.expected, c.actual))
          failures.push(c.name);
  } else if (row.rule === "placement") failures.push("missing physics");
  return failures;
}
export function coverage(plan) {
  const pending = new Set(plan);
  if (!pending.size || pending.size !== plan.length) throw Error("empty or duplicate plan");
  return {
    accept(key) {
      if (!pending.delete(key)) throw Error("unexpected or duplicate " + key);
    },
    finish() {
      if (pending.size)
        throw Error("missing " + pending.size + " including " + pending.values().next().value);
    },
  };
}

export function queries(g, scene) {
  const cutting = {
    wood: "saw",
    metal: "hacksaw",
    stone: "pickaxe",
    ice: "pickaxe",
    glass: "hammer",
    fabric: "scissors",
  };
  const tools = Object.fromEntries(Object.entries(cutting).map(([k, w]) => [k, g.describe(w)]));
  const master = g.describe("master key");
  return (p, distance) => {
    const target = { ...p, body: { translation: () => ({ x: 0, y: 0 }) } };
    const at = (x) => [...scene.magneticTargets({ x, y: 0 }, undefined, [target])].length;
    const checks = [];
    const add = (name, expected, actual) => checks.push({ name, expected, actual });
    add(
      "magnet at " + distance + ", boundary and overlap",
      [Number(p.material === "metal" && !p.fixed && !p.pickupOnly), 0, 0],
      [at(distance), at(300), at(0)],
    );
    const tool = tools[p.material];
    if (tool)
      add(
        "cut with " + cutting[p.material] + ", reinforced and self",
        [!p.reinforced, false, false],
        [g.canCut(tool, p), g.canCut(tool, { ...p, reinforced: true }), g.canCut(tool, tool)],
      );
    if (p.noise > 0) {
      const hear = (x) => g.audibleAt(p, { x: 0, y: 0 }, { x, y: 0 });
      add("audible to " + p.noise, [true, false], [hear(p.noise), hear(p.noise + 1)]);
    }
    if (p.locked)
      add(
        "master key and broken lock",
        [!p.broken, false],
        [g.keyFits(p, master), g.keyFits({ ...p, broken: true }, master)],
      );
    if (p.unlocks) {
      const lock = { locked: true };
      add(
        "plain lock and broken lock",
        [true, false],
        [g.keyFits(lock, p), g.keyFits({ ...lock, broken: true }, p)],
      );
    }
    heat(g, p, add);
    movement(g, p, add);
    reactions(g, p, add);
    return checks;
  };
}
