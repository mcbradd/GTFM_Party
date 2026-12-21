// Hold geometry fixed and vary just one prerequisite. The placement
// scenarios exercise these same boundaries with live Rapier colliders.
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

export function heat(g, p, add) {
  const exposed = !p.pickupOnly && !p.miniature;
  const charged = exposed && charges.has(p.useKey);
  const sensitive = exposed && (p.flammable || p.material === "ice" || charged);
  const enabled = () => true;
  const body = { isEnabled: enabled, collider: () => ({ contactCollider: () => ({}) }) };
  const fire = { art: "hearth", burning: true, body };
  const target = { ...p, body };
  const items = [target, fire];
  g.thermalStep(items, (item) => (item === fire ? 1 : 0));
  add("separate layers", 0, target.warmth ?? 0);
  const same = () => 0;
  g.thermalStep(items, same);
  add("hearth contact", sensitive ? 1 : 0, target.warmth ?? 0);
  if (sensitive) {
    target.warmth = 47;
    g.thermalStep(items, same);
    add("ignition threshold", [48, charged ? 36 : 0], [target.warmth, target.burstTicks ?? 0]);
    fire.switchedOff = true;
    g.thermalStep(items, same);
    add("cooling", 47, target.warmth);
  }
}

export function movement(g, p, add) {
  const mode = g.modeFor(p);
  add("pickup cannot be mounted", null, g.modeFor({ ...p, pickupOnly: true }) ?? null);
  if (p.pickupOnly) add("actual pickup", null, mode ?? null);
  if (p.climbPath && !p.pickupOnly) {
    const blocked = (p.climbPath === "cable" && p.broken) || (p.doorway && !p.passage);
    add("climbing access", !blocked, mode === "Climb");
  }
  if (
    !p.pickupOnly &&
    !p.fixed &&
    !p.sleeping &&
    !p.unrideable &&
    !p.doorway &&
    p.trigger !== "device" &&
    !p.climbPath
  ) {
    if (p.mountAction === "Ride") add("saddle", "Ride", mode);
    else if (p.roadRide || ((p.flying || p.waterRide) && (p.mountAction === "Drive" || p.wheels)))
      add("pilot", "Drive", mode);
  }
  if (!mode) return;
  const point = (x, y, progress) =>
    g.modePosition({
      kind: mode,
      item: { ...p, body: { translation: () => ({ x, y }) } },
      progress,
      side: 1,
    });
  const a = point(0, 0, 0),
    b = point(0, 0, 1),
    c = point(100, 40, 1);
  add(
    "follow moving support",
    true,
    Math.abs(c.x - b.x - 100) < 0.001 && Math.abs(c.y - b.y - 40) < 0.001,
  );
  if (mode === "Climb") {
    if (p.climbPath === "cable")
      add("cable end stops", true, b.x > a.x && a.y === b.y && point(0, 0, 0.5).y > a.y);
    else add("climb from foot to cap", true, Math.abs(a.y - b.y - p.h) < 0.01);
  } else {
    add("sleeping transport", false, g.transport({ ...p, sleeping: true }));
    add("no fixed vehicle", false, g.transport({ ...p, fixed: true }));
  }
}
