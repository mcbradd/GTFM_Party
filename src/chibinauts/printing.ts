import type { Idea } from "../games/edition/river.ts";
import { coursePiece, describe, suggestions } from "../games/edition/words.ts";

// Additional workshop shapes inherit the upstream material and adjective rules.
const shapes: Record<string, [string, number, number]> = {
  cork: ["wooden block", 44, 36],
  pan: ["plate", 64, 16],
  tray: ["plate", 112, 13],
  "frying pan": ["plate", 72, 15],
  swarm: ["bee", 66, 43],
};
export function proof(text: string, facing = 1, target?: Idea): Idea {
  const phrase = text.trim().toLowerCase();
  const extra = Object.keys(shapes)
    .sort((a, b) => b.length - a.length)
    .find((n) => phrase === n || phrase.endsWith(" " + n));
  let p: Idea;
  if (extra) {
    const [base, w, h] = shapes[extra];
    p = describe(phrase.slice(0, -extra.length) + base);
    Object.assign(p, {
      name: phrase,
      word: extra,
      w,
      h,
      metal: extra.endsWith("pan") || extra === "tray",
      round: false,
      oneWay: true,
      noise: extra.endsWith("pan") ? 260 : 0,
    });
  } else {
    p = coursePiece(phrase, target) ?? describe(phrase, target);
  }
  if (p.sleeping) p.magnetic = false;
  if (p.modifiers.includes("padded")) p.noise = 0;
  if (p.instrument === "drum" && !p.fixed && !p.heavy) p.handling = "carry";
  if (p.word === "sled") {
    p.roadRide = true;
    p.handling = "push";
  }
  if (facing < 0) {
    p.speed *= -1;
    p.conveyor *= -1;
    if (p.outlet === "right") p.outlet = "left";
    else if (p.outlet === "left") p.outlet = "right";
  }
  // Printed platforms allow the slower, street-level route through underneath.
  if (!p.round) p.oneWay = true;
  return p;
}

export function hint(p: Idea) {
  if (p.sleeping) return "Asleep until a sound reaches it";
  if (p.modifiers.includes("padded")) return "Muffles the bell";
  if (p.word.endsWith("pan") || p.instrument === "drum") return "Impact wakes nearby sleepers";
  if (p.noise) return "Wakes sleepers in earshot";
  if (p.magnetic) return "Pulls loose metal, leaves wood alone";
  if (p.airflow) return "A breeze pushes nearby cargo";
  if (p.bouncy || p.launchSpeed) return "Land on top to spring up";
  if (p.conveyor) return "Carries riders " + (p.conveyor > 0 ? "right" : "left");
  if (p.switchedOff) return "Use nearby to switch on";
  if (p.glow) return "Lures the fireflies";
  if (p.thrust) return "Touch for a midair jump";
  if (p.pickupOnly && p.fallSpeed) return "Glide to your next landing";
  if (p.pickupOnly && p.balloonLift) return "Touch for lift";
  if (p.pickupOnly) return "Touch for a sprint";
  if (p.heavy) return "Weighs down lifts and cracks ice";
  if (p.waterRide || p.floating) return "Floats in water";
  if (p.flying) return p.speed ? "Fly across on its back" : "Hovers in place";
  if (p.handling === "carry") return "Grab it or leave it for a rival";
  if (p.metal) return "Attracted to magnets";
  if (p.fixed) return "Fixed foothold · Jump onto it";
  return "Push it into place";
}
export function repair(text: string) {
  return "Try " + (suggestions(text)[0] ?? "a tiny crate") + " or change the spelling";
}
export function inspect(text: string) {
  try {
    return hint(proof(text));
  } catch {
    return repair(text);
  }
}
export type Stamp = { phrase: string; x: number; y: number; facing: number; target?: number };
export const reach = 200;
export function footprint(p: Idea, x: number, y: number) {
  return (
    x >= p.w / 2 &&
    x <= 1000 - p.w / 2 &&
    y >= p.h / 2 &&
    y + p.h / 2 <= 318 &&
    x - p.w / 2 > 95 &&
    x + p.w / 2 < 902
  );
}
