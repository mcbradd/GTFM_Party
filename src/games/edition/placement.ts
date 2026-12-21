import type { Idea, Prop } from "./river";

const charges = new Set([
  "bomb",
  "grenade",
  "landmine",
  "petard",
  "ammunition",
  "explosive",
  "nuke",
  "gunpowder",
]);

export function reactiveCharge(p: Idea) {
  return !p.pickupOnly && !p.miniature && charges.has(p.useKey);
}

export function discharge(p: Prop) {
  if (p.burstTicks === undefined && reactiveCharge(p)) p.burstTicks = 36;
}

// Resolve together after all six actions. The casing and route remain usable.
// Each collection represents one collision domain (shared or a single seat).
export function thermalStep(items: Prop[], layer: (item: Prop) => number) {
  const fires = items.filter(
    (p) =>
      p.art === "hearth" &&
      p.burning &&
      !p.switchedOff &&
      !p.pickupOnly &&
      p.body.isEnabled() &&
      (!p.needsPower || p.energized),
  );
  for (const p of items) {
    if (p.burstTicks) p.burstTicks--;
    if (p.pickupOnly || p.miniature || !p.body.isEnabled() || (!fires.length && !p.warmth))
      continue;
    if (!p.flammable && p.material !== "ice" && !reactiveCharge(p)) continue;
    const hot = fires.some(
      (f) =>
        f !== p &&
        layer(p) === layer(f) &&
        f.body.collider(0).contactCollider(p.body.collider(0), 6) !== null,
    );
    p.warmth = Math.max(0, Math.min(48, (p.warmth ?? 0) + (hot ? 1 : -1)));
    if (p.warmth === 48) discharge(p);
  }
}
