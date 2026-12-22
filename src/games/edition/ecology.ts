import R from "@dimforge/rapier2d-deterministic-compat";
import type { Feature } from "./landform";
import { discharge, reactiveCharge } from "./placement";
import { outlet, type Point, type Prop } from "./river";
import type { Coating } from "./surfaces";

// The seed is immutable. Only the round's copy owns reaction clocks, in physics ticks.
export type EcologyNode = Feature & {
  ruined: boolean;
  burn: number;
  blast: number;
  wet: number;
  frost: number;
  lit: number;
  shake: number;
  bloom: number;
  wind: number;
  coating?: Coating;
  spray: number;
  sprayedFrom?: Point;
};

function fresh(feature: Feature): EcologyNode {
  return {
    ...feature,
    ruined: false,
    burn: 0,
    blast: 0,
    wet: 0,
    frost: 0,
    lit: 0,
    shake: 0,
    bloom: 0,
    wind: 0,
    coating: undefined,
    spray: 0,
    sprayedFrom: undefined,
  };
}

type Layer = (item: Prop) => number;
type Credit = (seat: number, item: Prop) => void;
type Clear = (from: Point, to: Point) => boolean;
type Signal =
  | "heat"
  | "blast"
  | "water"
  | "freeze"
  | "power"
  | "glow"
  | "magnet"
  | "noise"
  | "impact"
  | "pollen"
  | "clean"
  | "repair"
  | "gust"
  | "east"
  | "west"
  | Coating;
type Signals = Partial<Record<Signal, Prop[]>>;
type Reaction = {
  tick: number;
  id: number;
  effect: Signal | "spread" | "collapse" | "extinguish" | "detonate";
  from?: number;
  seats: number[];
};

function nearest(at: Point, f: Feature) {
  return {
    x: Math.max(f.x - f.width / 2, Math.min(f.x + f.width / 2, at.x)),
    y: Math.max(f.y - f.height, Math.min(f.y, at.y)),
  };
}

function separation(a: Feature, b: Feature) {
  const dx = Math.max(0, Math.abs(a.x - b.x) - (a.width + b.width) / 2);
  const dy = Math.max(0, a.y - a.height - b.y, b.y - b.height - a.y);
  return Math.hypot(dx, dy);
}

const decay = (ticks: number) => Math.max(0, ticks - 1);
const byId = (a: Feature, b: Feature) => a.id - b.id;

export function createEcology(features: readonly Feature[]) {
  const nodes = features.map(fresh);
  const history: Reaction[] = [];
  const sites = nodes
    .map((node) => ({
      node,
      shape: new R.Cuboid(node.width / 2, node.height / 2),
      center: { x: node.x, y: node.y - node.height / 2 },
      neighbors: nodes
        .filter((other) => other !== node)
        .sort(byId)
        .map((other) => ({ other, gap: separation(node, other) }))
        .filter(({ gap }) => gap <= 285),
    }))
    .sort((a, b) => byId(a.node, b.node));
  const hoses = new Map<Prop, EcologyNode>();
  let spent = new WeakSet<Prop>();
  let tick = 0;

  function reset() {
    for (const [i, node] of nodes.entries()) Object.assign(node, fresh(features[i]));
    spent = new WeakSet();
    history.length = 0;
    tick = 0;
    hoses.clear();
  }

  // Aim at the nearest exposed part of the burning feature. The river supplies
  // the same solid-terrain and build ray filter used for object-to-object hoses.
  function aim(item: Prop, layer: Layer, clear: Clear, fire = false) {
    if (!item.spray || item.spent || layer(item)) return false;
    const p = item.body.translation();
    let target: EcologyNode | undefined,
      distance = Infinity;
    for (const { node } of sites) {
      if (!node.burn) continue;
      const to = nearest(p, node);
      const d = Math.hypot(p.x - to.x, p.y - to.y);
      if (d <= item.spray && d < distance && (!d || clear(p, to))) {
        target = node;
        distance = d;
      }
    }
    if (target && fire) hoses.set(item, target);
    return !!target;
  }

  function step(items: readonly Prop[], layer: Layer, credit: Credit) {
    if (!sites.length) return;
    tick++;
    const inputs: Signals[] = sites.map(() => ({}));

    const repairs = new Set<Prop>();
    const charges = new Set<Prop>();

    // Sample real colliders once per source/target pair. Cards have no physical
    // output. A water pickup splashes once, only after the race has awarded it.
    for (const item of items) {
      if (
        item.miniature ||
        item.broken ||
        item.switchedOff ||
        item.sleeping ||
        (item.needsPower && !item.energized) ||
        !item.body.isEnabled() ||
        (item.pickupOnly && !(item.waterDrop && item.spent)) ||
        spent.has(item)
      )
        continue;
      const blast = !!item.burstTicks || item.blast === 40;
      const charge = reactiveCharge(item) && item.burstTicks === undefined;
      const coating = item.applies ?? item.coating;
      const v = item.heavy && !item.fixed && item.body.linvel();
      const impact = v && v.x * v.x + v.y * v.y > 145 * 145;
      if (
        !blast &&
        !charge &&
        !item.burning &&
        !item.wet &&
        !item.waterDrop &&
        !item.cold &&
        !item.airflow &&
        !item.powerSource &&
        !item.glow &&
        !item.noise &&
        !item.magnetic &&
        !item.pollinator &&
        !item.cleaner &&
        !item.repairs &&
        !impact &&
        !coating &&
        !hoses.has(item)
      )
        continue;
      if (layer(item)) continue;
      if (item.burstTicks || item.waterDrop) spent.add(item);
      const p = item.body.translation();
      const range =
        Math.max(425, item.glow, item.noise, item.spray) + Math.hypot(item.w, item.h) / 2;
      const wind = item.airflow && item.streams ? outlet(item) : undefined;
      for (const [index, { node, shape, center }] of sites.entries()) {
        if (
          Math.abs(p.x - center.x) > range + node.width / 2 ||
          Math.abs(p.y - center.y) > range + node.height / 2
        )
          continue;
        const add = (signal: Signal) => {
          const signals = inputs[index];
          signals[signal] ??= [];
          signals[signal].push(item);
        };
        if (hoses.get(item) === node) add("water");
        const contact = item.body.collider(0).contactShape(shape, center, 0, range);
        if (!contact) continue;
        const d = contact.distance;
        if (blast && d <= 120) add("blast");
        if (charge && ((node.blast === 24 && d <= 120) || (node.burn >= 48 && d <= 35)))
          charges.add(item);
        if (item.burning && d <= 28) add("heat");
        if ((item.wet && d <= 12) || (item.waterDrop && d <= 60)) add("water");
        if (item.cold && d <= 24) add("freeze");
        if (item.powerSource && d <= 40) add("power");
        if (item.glow && d <= item.glow) add("glow");
        if (item.magnetic && d <= 300 && node.kind === "building") add("magnet");
        if (item.noise && d <= item.noise) add("noise");
        if (item.pollinator && d <= 60 && node.kind === "tree") add("pollen");
        if (d <= 8) {
          if (impact) add("impact");
          if (item.cleaner) add("clean");
          if (item.repairs) add("repair");
          if (coating) add(coating);
        }
        // Clip each stream at the obstruction measured by the race itself.
        if (wind && item.streams && d <= wind.reach) {
          const heading = wind.angle + item.body.rotation();
          const x = Math.cos(heading),
            y = Math.sin(heading);
          for (const [i, length] of item.streams.entries()) {
            const cross = wind.side(i);
            const ray = new R.Ray(
              {
                x: p.x + x * wind.offset - y * cross,
                y: p.y + y * wind.offset + x * cross,
              },
              { x, y },
            );
            if (length > 0 && shape.intersectsRay(ray, center, 0, length)) {
              if (Math.abs(x) > 0.5) add(x > 0 ? "east" : "west");
              else add("gust");
              break;
            }
          }
        }
      }
    }

    const credited = new Set<Prop>();
    const next = sites.map(({ node: n, neighbors }, i) => {
      const input = inputs[i];
      const out = { ...n };
      function record(effect: Reaction["effect"], sources?: Prop[], from?: number) {
        const seats = new Set<number>();
        for (const source of sources ?? []) {
          if (source.creator === undefined) continue;
          seats.add(source.creator);
          // The contact winner owns pickup/spray use. The race credits those
          // in its normal ledger, even when a rival supplied the item.
          if (!source.pickupOnly && !source.spray) credited.add(source);
        }
        history.push({ tick, id: n.id, effect, from, seats: [...seats].sort() });
        if (history.length > 96) history.shift();
      }
      for (const key of ["blast", "spray", "wet", "frost", "lit", "shake", "bloom"] as const)
        out[key] = decay(n[key]);
      const burst = neighbors.find(({ other, gap }) => other.blast === 24 && gap <= 140);
      // Pressure always wins. Fire can be stopped by simultaneous cooling.
      if (n.ruined) {
        if (!n.blast && input.repair && !input.blast && !burst) {
          Object.assign(out, fresh(n));
          for (const item of input.repair) repairs.add(item);
          record("repair", input.repair);
        }
        return out;
      }
      const collapse = (explodes: boolean) => {
        Object.assign(out, fresh(n), { ruined: true, blast: explodes ? 36 : 0 });
      };
      if (burst || input.blast || (input.impact && n.frost)) {
        collapse(!!burst || !!input.blast);

        record(
          burst || input.blast ? "blast" : "impact",
          input.blast ?? input.impact,
          burst?.other.id,
        );
        return out;
      }
      out.wind = Math.sign((input.east?.length ?? 0) - (input.west?.length ?? 0));
      if (out.wind && out.wind !== n.wind) {
        const direction = out.wind > 0 ? "east" : "west";
        record(direction, input[direction]);
      }
      const coating =
        input.clean || input.water
          ? undefined
          : input.muddy
            ? "muddy"
            : input.gluey
              ? "gluey"
              : input.oily
                ? "oily"
                : n.coating;
      if (coating !== n.coating) {
        const effect = coating ?? (input.clean ? "clean" : "water");
        record(effect, input[effect]);
        out.coating = coating;
      }
      if (input.water) {
        out.wet = 120;
        if (!n.wet || n.burn) record(n.burn ? "extinguish" : "water", input.water);
        const hose = input.water
          .filter((s) => hoses.has(s))
          .map((s) => s.body.translation())
          .sort((a, b) => a.x - b.x || a.y - b.y)[0];
        if (hose) {
          out.spray = 21;
          out.sprayedFrom = { x: hose.x, y: hose.y };
        }
      }
      if (input.freeze) {
        out.frost = 120;
        if (!n.frost) record("freeze", input.freeze);
      }
      if (input.noise || input.impact || input.magnet || input.gust) {
        out.shake = 40;
        if (!n.shake) {
          const signal = input.impact
            ? "impact"
            : input.noise
              ? "noise"
              : input.magnet
                ? "magnet"
                : "gust";
          record(signal, input[signal]);
        }
      }
      if (input.power || input.glow) {
        out.lit = 120;
        if (!n.lit) {
          const signal = input.power ? "power" : "glow";
          record(signal, input[signal]);
        }
      }
      if (n.kind === "tree" && (input.pollen || (out.wet && out.lit))) {
        out.bloom = 120;
        if (!n.bloom) record("pollen", input.pollen);
      }
      if (out.frost || out.wet || coating === "muddy") {
        out.burn = 0;
        return out;
      }
      const ember = neighbors.find(
        ({ other, gap }) =>
          other.burn >= 48 && gap <= (other.wind * (n.x - other.x) > 0 ? 285 : 110),
      );
      if (n.burn || input.heat || ember) {
        out.burn += coating === "oily" ? 3 : out.wind ? 2 : 1;
        if (!n.burn) {
          if (input.heat) record("heat", input.heat);
          else record("spread", undefined, ember?.other.id);
        }
        if (out.burn >= 240) {
          const explosive = n.kind === "building" || coating === "oily";
          collapse(explosive);
          record(explosive ? "detonate" : "collapse");
        }
      }
      return out;
    });
    // Commit together. A newly ignited feature or charge can never trigger
    // its neighbor in this tick, irrespective of creation or seat order.
    for (const [i, { node }] of sites.entries()) Object.assign(node, next[i]);
    for (const item of charges) discharge(item);
    for (const item of repairs) spent.add(item);

    for (const item of credited) if (item.creator !== undefined) credit(item.creator, item);
    hoses.clear();
  }
  return { nodes, history, step, reset, aim };
}
