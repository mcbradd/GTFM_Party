import { gripTolerance, millGrips, nearerPier, type Pier } from "./airspace";
import { pitch, required } from "./collapse";
import { groundRoles, hasAscentKit, hasLandOption } from "./raceChoices";
import { highTools } from "./raceTools";
import { bank, type Point, type Prop, type river } from "./river";

type Race = ReturnType<typeof river>;
type Runner = Race["racers"][number];
type Controls = { up: boolean; down: boolean; jumpButton: boolean; direction: number };
type Phase = "hold" | "drop" | "release" | "landing" | "reset" | "walk";

export function millRoute() {
  return {
    side: undefined as Pier | undefined,
    aim: undefined as number | undefined,
    preferred: undefined as Pier | undefined,
    gallery: undefined as { y: number; side: number } | undefined,
    phase: undefined as Phase | undefined,
    key: undefined as string | undefined,
    attempts: new Map<Prop, number>(),
    pursuits: new Map<Prop, { first: number; steps: number }>(),
    pursuing: undefined as Prop | undefined,
    recovering: false,
    jumpedFrom: -1,
    steps: 0,
    direction: 0,
  };
}
type Route = ReturnType<typeof millRoute>;

// Choose at a main landing and keep that choice through the jump.
// The wider timber ledges overlap, the faster stone outcrops require steering.
export function galleryStep(scene: Race, seat: number, route?: Route) {
  const r = scene.racers[seat];
  const { terrain } = scene;
  if (
    terrain.generation < 8 ||
    r.layer ||
    r.rested >= bank ||
    r.rested <= terrain.base ||
    r.rising ||
    r.tether ||
    r.mode ||
    r.finished
  )
    return;
  // A contested chalk pickup can arrive on a projecting balcony after
  // takeoff. Walk the actual gallery until a main pier is available.
  // Aiming for the ground-level pier out here can walk straight off it.
  if (
    hasAscentKit(r) &&
    !(r.chalk && terrain.shelves.some((s) => s.kind === "balcony" && s.y === r.rested))
  )
    return;
  const p = r.body.translation();
  const cap = terrain.shelves.find(
    (s) =>
      (s.kind === "mill" || s.kind === "viaduct") &&
      s.y < r.rested &&
      s.bearings[0].floor >= r.rested,
  );
  if (!cap || p.x < cap.x - 250 || p.x > cap.x + cap.width + 250) return;
  const bearing = cap.bearings[0];
  const onDeck = r.rested === bearing.floor;
  const choices = terrain.shelves.filter(
    (s) => s.kind === "balcony" && s.y < r.rested && r.rested - s.y <= 75,
  );
  const center = (s: { x: number; width: number }) => s.x + s.width / 2;
  const sideOf = (x: number) => Math.sign(x - bearing.x);
  const timber = choices.find((s) => s.rigidity === 8);
  let side = sideOf(p.x);
  if (onDeck && timber) {
    // Players can take either side. Offer the forgiving side from the full deck.
    side = sideOf(center(timber));
    if (route) {
      if (route.gallery?.y !== cap.y) {
        const level = Math.round((bank - cap.y) / pitch);
        const roll = Math.imul(terrain.seed + seat * 97 + level * 181, 0x45d9f3b) >>> 16;
        const crowd = scene.racers.filter(
          (other) =>
            other !== r &&
            !other.finished &&
            other.rested <= r.rested &&
            other.rested > cap.y &&
            sideOf(other.body.translation().x) === side,
        ).length;
        // Weigh congestion, approach distance and the saved jump on stone.
        if ((roll % 10) + 2 * crowd + (sideOf(p.x) !== side ? 1 : 0) >= 6) side *= -1;
        route.gallery = { y: cap.y, side };
      }
      side = route.gallery.side;
    }
  }
  const next = choices.find((s) => sideOf(center(s)) === side);
  if (!onDeck) {
    const current = terrain.shelves.find(
      (s) => s.kind === "balcony" && s.y === r.rested && sideOf(center(s)) === side,
    );
    if (!current) return;
    // Step fully onto the stone before steering toward the opposite lip.
    // At the capsule edge, reversing on the takeoff tick can lose support.
    if (
      Math.abs(p.y + 24 - current.y) <= 5 &&
      (p.x < current.x + 14 || p.x > current.x + current.width - 14) &&
      Math.abs(r.body.linvel().y) < 120
    ) {
      const delta = center(current) - p.x;
      return { direction: Math.sign(delta), delta, side, jump: false, steer: false };
    }
  }
  const ready = scene.launchReady(r, p) && !r.stride;
  const stone = next?.rigidity === 10;
  // The outer end of a timber can extend past the cap. Get both
  // feet under solid decking before advising a vertical jump.
  const target = !next
    ? Math.max(cap.x + 40, Math.min(cap.x + cap.width - 40, p.x))
    : stone
      ? center(next)
      : bearing.x + side * 120;
  const delta = target - p.x;
  const steer = stone && !onDeck;
  const direction = Math.abs(delta) > (stone ? 7 : 20) ? Math.sign(delta) : 0;
  const jump = ready && (!direction || steer);
  return { direction, delta, side, jump, steer };
}

function planted(scene: Race, r: Runner, p: Point) {
  return !r.ascending && Math.abs(p.y + 24 - r.rested) <= 2 && scene.launchReady(r, p);
}

function chalkOpportunity(scene: Race, r: Runner, p: Point) {
  if (
    r.rested >= bank ||
    r.rested <= scene.terrain.base ||
    r.layer ||
    !r.chalk?.doses ||
    r.rising ||
    r.tether ||
    r.mode ||
    r.cargo ||
    r.rig ||
    r.liftTicks ||
    !planted(scene, r, p) ||
    [...r.tools.keys()].some((role) => highTools.has(role)) ||
    scene.ropeAt(p, r)
  )
    return;
  if (
    !scene.terrain.shelves.some(
      (s) => s.kind === "viaduct" && s.y === r.rested && p.x >= s.x && p.x <= s.x + s.width,
    )
  )
    return;
  return millGrips(scene.terrain, r.rested);
}

const maxSteps = 12;
// At full sprint plus all five travel effects (420 + 78 + 108 + 67 + 98 + 65).
const maxSpeed = 836;

// Read only. Draft checks can run between packets, and advice is drawn after
// movement. Neither may count a step, latch a side or consume a drop edge.
export function recoverySite(scene: Race, seat: number, route: Route) {
  const r = scene.racers[seat];
  if (
    r.rested > scene.terrain.base ||
    r.finished ||
    r.assists.size >= required ||
    r.rising ||
    r.tether ||
    r.mode ||
    r.cargo ||
    r.liftTicks ||
    r.powered ||
    r.standing ||
    r.dropShelf >= 0 ||
    r.dropping !== undefined ||
    (scene.requireSwitch && !r.switched) ||
    (scene.parcel && !r.collected) ||
    (scene.snackGoal && scene.snackCount(r) < scene.snackGoal)
  )
    return;
  const { terrain } = scene;
  const roof = terrain.shelves.find((s) => s.kind === "mill");
  const surface = r.layer ? terrain.ledges[r.layer - 1] : roof;
  if (!roof || !surface || r.rested !== surface.y) return;
  const p = r.body.translation();
  if (p.x < surface.x || p.x > surface.x + surface.width) return;
  const stable = planted(scene, r, p) && !r.jumpBuffer && !r.stride;
  const below = r.layer > 1 ? terrain.ledges[r.layer - 2] : roof;
  const speed = Math.abs(r.body.linvel().x);
  const margin = 14 + speed * scene.dt;
  const safeDrop =
    !!r.layer &&
    stable &&
    below.y > surface.y &&
    p.x >= below.x + margin &&
    p.x <= below.x + below.width - margin;
  let item: Prop | undefined;
  for (const role of groundRoles) {
    const candidate = r.tools.get(role);
    if (!candidate || candidate.creator !== seat || r.assists.has(candidate.useKey)) continue;
    const continuing =
      route.phase === "walk" && route.key === candidate.useKey && route.steps < maxSteps;
    if (!continuing && (route.attempts.get(candidate) ?? 0) >= 2) continue;
    item = candidate;
    break;
  }
  let direction = 0;
  if (stable && !r.layer && item) {
    const sign = p.x < roof.x + roof.width / 2 ? 1 : -1;
    const space = sign > 0 ? roof.x + roof.width - p.x : p.x - roof.x;
    if (space > margin + maxSpeed * scene.dt * maxSteps) direction = sign;
  }
  // The final jump in place can still brake or glide on descent. A sail
  // requires lateral steering on the way to the flag. Never loop a jump.
  const fresh = !r.descending && (r.ascending || r.layer > route.jumpedFrom);
  const nextJump = fresh && r.layer < terrain.ledges.length;
  const summitJump = fresh && !r.ascending && r.layer === terrain.ledges.length;
  const airborne =
    fresh &&
    (["sail", "brake", "glide"] as const).some((role) => {
      if (role === "sail" && !nextJump) return false;
      const tool = r.tools.get(role);
      return tool?.creator === seat && !r.assists.has(tool.useKey);
    });
  return { stable, safeDrop, item, direction, airborne, nextJump, summitJump };
}

// Called once per ordered step on every peer, before creating the controls.
// Only simulation state can change a CPU's aim or start a recovery action.
export function advanceMillRoute(
  scene: Race,
  seat: number,
  route: Route,
  controls: Controls,
  cpu: boolean,
) {
  const r = scene.racers[seat],
    p = r.body.translation();
  const prior = route.phase,
    key = route.key;
  route.pursuing = undefined;
  const site = cpu && !r.typing ? recoverySite(scene, seat, route) : undefined;
  if (r.rested <= scene.terrain.base) {
    if (r.ascending) route.jumpedFrom = Math.max(route.jumpedFrom, r.layer);
  } else {
    route.recovering = false;
    route.jumpedFrom = -1;
  }
  route.aim = route.phase = route.key = undefined;
  route.direction = 0;
  if (
    route.side &&
    (r.finished ||
      r.rested >= bank ||
      r.rested <= scene.terrain.base ||
      !scene.terrain.shelves.some(
        (s) => s.kind === "viaduct" && s.y === r.rested && p.x >= s.x && p.x <= s.x + s.width,
      ))
  )
    route.side = undefined;
  const grips = !r.finished && !r.typing && chalkOpportunity(scene, r, p);
  route.preferred = grips ? nearerPier(grips, p.x, route.preferred) : undefined;
  if (!cpu || r.finished || r.typing) return;
  if (grips) {
    if (!route.side || grips[route.side] === undefined) {
      const near = r.assists.size >= required ? nearerPier(grips, p.x) : undefined;
      route.side =
        near ??
        (grips.right !== undefined ? "right" : grips.left !== undefined ? "left" : undefined);
    }
    if (route.side) route.aim = grips[route.side];
    else route.phase = "hold";
  } else if (
    route.side &&
    r.chalk &&
    !r.rising &&
    !r.rig &&
    !r.cargo &&
    !r.mode &&
    !r.tether &&
    ![...r.tools.keys()].some((role) => highTools.has(role)) &&
    !planted(scene, r, p)
  ) {
    // Rising ends above the cap. Keep the same lateral target through the
    // ballistic tail, before land() records the next floor and restores lift.
    route.aim = millGrips(scene.terrain, r.rested)[route.side];
  }
  if (!site || site.airborne) return;
  const { stable, safeDrop, item, direction } = site;
  // Check ordinary opportunities before leaving the roof. Once underway
  // a placement can still pay off on a higher landing even after the last
  // claim. A failed jump or the summit ends this first ascent.
  if (
    !route.recovering &&
    site.nextJump &&
    (r.layer || r.ascending || (!item && hasLandOption(scene, seat)))
  )
    return;
  route.recovering = true;
  route.key = item?.useKey;
  if (controls.down) route.phase = "release";
  else if (!stable) route.phase = "landing";
  else if (!item) route.phase = "hold";
  else if (r.layer) route.phase = safeDrop ? "drop" : "hold";
  else if (!direction) route.phase = "hold";
  else if (prior === "walk" && key === item.useKey && route.steps < maxSteps) {
    route.phase = "walk";
    route.direction = direction;
    route.steps++;
  } else if (prior !== "reset" || key !== item.useKey || r.momentum) {
    route.phase = "reset";
  } else {
    route.phase = "walk";
    route.direction = direction;
    route.attempts.set(item, (route.attempts.get(item) ?? 0) + 1);
    route.steps = 1;
  }
}

export function releaseHint(controls: Controls) {
  return controls.direction
    ? "Stop"
    : controls.up
      ? "Release ↑"
      : controls.jumpButton
        ? "Release jump"
        : controls.down
          ? "Release ↓"
          : "";
}

export function chalkCue(scene: Race, seat: number, route: Route, controls: Controls) {
  const r = scene.racers[seat],
    p = r.body.translation();
  const grips = chalkOpportunity(scene, r, p);
  if (!grips) return;
  const { left, right } = grips;
  if (left === undefined && right === undefined) return { hint: "No supported pier" };
  const label =
    left === undefined ? "Right pier" : right === undefined ? "Left pier" : "Both piers";
  const side = nearerPier(grips, p.x, route.preferred);
  if (!side) return { hint: label + " · Stop at mark" };
  const delta = grips[side]! - p.x;
  if (Math.abs(delta) > gripTolerance) {
    const distance = (delta < 0 ? "← " : "→ ") + Math.round(Math.abs(delta));
    return { hint: label + " · " + distance + " · Stop at mark", direction: Math.sign(delta) };
  }
  const ready =
    !r.jumpBuffer && !r.stride && millGrips(scene.terrain, r.rested, p)[side] !== undefined;
  const action =
    releaseHint(controls) || (ready ? "Hold ↑ Chalk ×" + r.chalk!.doses : "Wait for footing");
  return { hint: label + " · " + action };
}
