import { key } from "./tasks.mjs";

// Independent counterexamples to the peer heuristic. Evaluate the positive
// mechanism on each run, never dismiss a whole alert category by word alone.
function alternate(row, family) {
  const a = row.logic.attributes;
  if (row.card && a.lootKind === "card" && a.pickupOnly && family === "fragile")
    return "A collectible illustration has a card body. The pictured material must not break the card.";
  if (a.thrust > 0 && a.pickupOnly && ["rebound", "belt", "switch"].includes(family))
    return "The propulsion pickup supplies thrust. It is neither a floor conveyor nor a switch pad.";
  if (a.rocketMotor && a.waitForDriver && family === "propel")
    return "The rocket motor waits for the rider. A parked board must not drive away.";
  if (
    a.drinkable &&
    a.vessel &&
    a.pickupOnly &&
    family === "eat" &&
    row.simulation.pickup?.[1] === "111111"
  )
    return "The serving is drunk from its vessel. Both pickup waves earned credit. A second edible interaction would double-count it.";
  if (
    a.electrical === "switch" &&
    a.courseControl === "lever" &&
    a.switchedOff &&
    ["conduct", "belt"].includes(family)
  )
    return "An open switch interrupts the circuit. The control is not the belt it powers.";
  if (a.doorway && a.entrance === "gate" && a.gateHeight > 0 && family === "climb")
    return "The gate opens through the wall. Adding a climb would bypass the gate.";
  if (a.treasure && a.lootKind === "gem" && a.pickupOnly && family === "climb")
    return "The gem is collectible treasure. A pickup is not climbable terrain.";
  if (row.library && a.role === "wizard" && a.flying && a.speed && family === "carry")
    return "Self-propelled flying actor. Carrying it as passive cargo conflicts with independent flight.";
  if (a.bouncy && a.launchSpeed > 0 && a.courseSurface && family === "belt")
    return "A launch pad redirects motion vertically. A lateral belt would alter the landing.";
  if (a.hasBelt && a.conveyor && a.courseSurface && family === "rebound")
    return "This moving surface transports horizontally. Rebound would eject the rider.";
  return null;
}

export function reviewer(report, designs) {
  const identities = new Map();
  for (const r of report.rows) {
    const k = r.views.identity?.key;
    if (!k) continue;
    if (!identities.has(k)) identities.set(k, new Set());
    identities.get(k).add(r.useKey);
  }
  const visualCache = new Map();
  const others = new Map();
  for (const r of report.rows) {
    if (r.kind !== "noun" || !r.views.idle) continue;
    const k = r.views.idle.key;
    if (!others.has(k)) others.set(k, []);
    others.get(k).push(r);
  }
  function cue(r) {
    if (visualCache.has(r.id)) return visualCache.get(r.id);
    const f = r.views.identity;
    const ok =
      f &&
      f.ink > 10 &&
      f.font >= 10 &&
      f.labels[0] === r.noun &&
      f.labels[1] === f.role &&
      identities.get(f.key)?.size === 1;
    visualCache.set(r.id, ok);
    return ok;
  }
  return (ticket, r) => {
    if (
      !r?.views.idle?.area ||
      !r.recognition?.idle ||
      !r.simulation?.tick ||
      r.simulation.failures.length ||
      !r.logic?.checks.every((c) => c.ok)
    )
      return null;
    const i = ticket.issue;
    const result = (reason) => ({
      reason,
      caseId: r.id,
      art: r.views.idle.key,
      identity: r.views.identity?.key,
      contract: key(r.logic.checks),
      tick: r.simulation.tick,
    });
    if (i.type === "candidate") {
      const family =
        String(i.detail).match(/^Missing (\w+) compared/)?.[1] ??
        (String(i.detail).startsWith("Meaning suggests fragile") ? "fragile" : null);
      const why = family && alternate(r, family);
      if (why) return result(why);
    }
    if (i.type === "lookalike" && cue(r)) {
      const peers = others.get(r.views.idle.key) ?? [];
      if (!peers.every((p) => p.useKey === r.useKey || cue(p))) return null;
      const overlapping = peers.filter((p) => p.useKey !== r.useKey);
      if (!overlapping.length)
        return result("No other noun with independent credit shares the art after repair.");
      return {
        ...result(
          "Shared base art. The inspected noun and role have independently rendered, unique captions for every conflicting credit key. Label-free ambiguity remains documented.",
        ),
        role: r.views.identity.role,
        distinctFrom: overlapping.length,
      };
    }
    if (i.type === "recognition" && cue(r)) {
      const expected = designs.get(r.word);
      if (!expected || expected.image !== r.views.idle.key) return null;
      return result(expected.cue);
    }
    return null;
  };
}
