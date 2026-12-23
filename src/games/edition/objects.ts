import type { Material } from "./words";

// Preserve module initialization order.

import type { Prop } from "./river";

// Preserve module initialization order.

import type R from "@dimforge/rapier2d-deterministic-compat";

export const signals = ["metal", "water", "heat", "wind", "charge", "sound"] as const;
export const effects = ["lift", "glide", "brake", "east", "west", "drop"] as const;
type Signal = (typeof signals)[number];
type Effect = (typeof effects)[number];
export const stimuli = {
  runner: "near",
  fan: "wind",
  fire: "heat",
  water: "water",
  battery: "charge",
  bell: "sound",
  "steel ball": "metal",
} as const;
type Rule = [string, Signal, Effect];
export type Definition = {
  material: Material;
  w: number;
  h: number;
  color: string;
  idle: string;
  active: string;
  rules: Rule[];
  tests: Rule[];
};

export function objectSpec(data: unknown): Definition {
  if (!Array.isArray(data) || data.length !== 8) throw Error("Expected eight fields");
  const [material, w, h, color, idle, active, rules, tests] = data;
  if (!["wood", "metal", "stone", "glass", "fabric", "ice"].includes(material))
    throw Error("Unknown material");
  if (!Number.isInteger(w) || w < 32 || w > 168 || !Number.isInteger(h) || h < 24 || h > 112)
    throw Error("Width 32–168, height 24–112");
  if (typeof color !== "string" || !/^#[0-9a-f]{6}$/.test(color))
    throw Error("Use lowercase hex color");
  for (const frame of [idle, active]) {
    if (
      typeof frame !== "string" ||
      !/^[.ox+]{8}(\/[.ox+]{8}){7}$/.test(frame) ||
      !frame.includes("x") ||
      !frame.includes("o") ||
      frame.replace(/[./]/g, "").length < 16
    )
      throw Error("Draw two 8 by 8 frames with . o x +");
  }
  if (idle === active) throw Error("Show the response in frame two");
  for (const list of [rules, tests]) {
    if (!Array.isArray(list) || list.length < 2 || list.length > 7)
      throw Error("Need 2–7 rules and matching cases");
    const seen = new Set<string>();
    for (const r of list) {
      if (
        !Array.isArray(r) ||
        r.length !== 3 ||
        typeof r[0] !== "string" ||
        !(list === tests
          ? Object.hasOwn(stimuli, r[0]) || /^[a-z]+(?: [a-z]+){0,2}$/.test(r[0])
          : r[0] === "near" ||
            signals.includes(r[0] as Signal) ||
            /^noun:[a-z]+(?: [a-z]+){0,2}$/.test(r[0])) ||
        !signals.includes(r[1]) ||
        !effects.includes(r[2]) ||
        seen.has(r[0])
      )
        throw Error("Invalid or duplicate trigger");
      seen.add(r[0]);
    }
    if (!seen.has(list === rules ? "near" : "runner"))
      throw Error("Include the racer proximity rule");
  }
  if (new Set(rules.map((r: Rule) => r[2])).size < 2) throw Error("Show two different responses");
  return { material, w, h, color, idle, active, rules, tests };
}

// Each rule belongs to one bucket. Only later buckets receive its signals.
export const layers = ["snapshot", "direct", ...signals, "combine", "motion"] as const;
type Layer = (typeof layers)[number];
type Body = R.RigidBody;
const rank = new Map<string, number>(layers.map((name, i) => [name, i]));
export function react(
  props: readonly Prop[],
  runners: readonly Body[],
  trace?: (stage: Layer) => void,
) {
  if (!props.some((p) => p.objectSpec)) return;
  trace?.("snapshot");
  const positions = new Map<Body, { x: number; y: number }>();
  for (const p of props) positions.set(p.body, p.body.translation());
  for (const r of runners) positions.set(r, r.translation());
  function close(a: Body, b: Body, radius: number) {
    const p = positions.get(a)!,
      q = positions.get(b)!;
    return (p.x - q.x) ** 2 + (p.y - q.y) ** 2 <= radius ** 2;
  }
  const nodes = props.filter((p) => p.objectSpec);
  const seeds = new Map<Prop, Set<string>>();
  const neighbors = new Map<Prop, Prop[]>();
  const buckets = layers.map(() => [] as { p: Prop; rule: Rule }[]);
  const fields = new Map<Prop, Rule[]>();
  for (const p of nodes) {
    p.reacting = false;
    if (p.broken || p.sleeping || p.switchedOff) continue;
    const inputs = new Set<string>();
    seeds.set(p, inputs);
    const adjacent: Prop[] = [];
    neighbors.set(p, adjacent);
    if (runners.some((r) => close(p.body, r, 110))) inputs.add("near");
    for (const q of props) {
      if (q === p || !close(p.body, q.body, 150)) continue;
      if (q.objectSpec) adjacent.push(q);
      inputs.add("noun:" + q.word);
      if (q.metal) inputs.add("metal");
      if (q.burning || q.flame) inputs.add("heat");
      if (q.airflow) inputs.add("wind");
      if (q.wet || q.waterDrop || q.rain) inputs.add("water");
      if (q.powerSource || q.energized) inputs.add("charge");
      if (q.noise) inputs.add("sound");
    }
    fields.set(p, []);
    for (const rule of p.objectSpec!.rules) buckets[rank.get(rule[0]) ?? 1].push({ p, rule });
  }
  for (let i = 1; i < rank.get("combine")!; i++) {
    trace?.(layers[i]);
    for (const { p, rule } of buckets[i]) {
      const [trigger, output] = rule;
      if (!seeds.get(p)!.has(trigger)) continue;
      fields.get(p)!.push(rule);
      p.reacting = true;
      if (rank.get(output)! <= i) continue;
      for (const q of neighbors.get(p)!) seeds.get(q)?.add(output);
    }
  }
  trace?.("combine");
  const moves = new Map<Body, Set<Effect>>();
  for (const [p, fired] of fields) {
    if (!fired.length) continue;
    const effect = p.objectSpec!.rules.findLast((rule) => fired.includes(rule))![2];
    for (const body of positions.keys()) {
      if (body === p.body || !close(body, p.body, 110) || !body.isDynamic()) continue;
      if (!moves.has(body)) moves.set(body, new Set());
      moves.get(body)!.add(effect);
    }
  }
  trace?.("motion");
  for (const [body, applied] of moves) {
    const v = body.linvel();
    const drift = Number(applied.has("east")) - Number(applied.has("west"));
    const push = Number(applied.has("drop")) - Number(applied.has("lift"));
    const x = (applied.has("brake") ? v.x * 0.4 : v.x) + drift * 110;
    const y =
      push < 0
        ? Math.min(v.y, -350)
        : push > 0
          ? Math.max(v.y, 280)
          : applied.has("glide")
            ? Math.min(v.y, 65)
            : v.y;
    body.setLinvel({ x: Math.max(-600, Math.min(600, x)), y }, true);
  }
  return fields;
}
