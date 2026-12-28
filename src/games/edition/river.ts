import {
  anchorPosition,
  attachmentLabel,
  type Binding,
  contactEnd,
  requiredEnds,
  tie,
  untie,
  wraps,
} from "./attachments";
import { cycleChassis } from "./raceFamilies";

// Landscape simulation

import { createEcology } from "./ecology";
import { groundY } from "./landform";
import { discharge, thermalStep } from "./placement";
import { suitNames, suits } from "./raceSuits";

// Impacts and tool choices

import { impacts } from "./impacts";
import { flightTools, highTools, slot, type Tool, toolNames } from "./raceTools";

// Rapier and physical interactions

import R from "@dimforge/rapier2d-deterministic-compat";
import {
  activationKind,
  cablePoint,
  isEscalator,
  type Mode,
  manualSprayer,
  modeFor,
  modePosition,
  stairLift,
  stairOffset,
  transport,
} from "./actions";
import { airspace, anchor, ascent, climbSpeed, firesLine, type Line, rigs } from "./airspace";
import { ceiling, required } from "./collapse";
import { accepts } from "./food";
import { react } from "./objects";
import { distributePower } from "./power";
import { glowReaches, plateHeight } from "./sensors";
import {
  bank,
  bedDepth,
  type CourseGeneration,
  currentCourseGeneration,
  gap,
  generateTerrain,
  gravity,
  jumpSpeed,
  recoverySpeed,
  trailLength,
  water,
} from "./terrain";

export { bank, gap, gravity, jumpSpeed, water };
export const riverbed = bank + bedDepth;
export type Point = { x: number; y: number };
export type Idea = CoursePiece;

import {
  type CoursePiece,
  clearState,
  coursePiece,
  creationWords,
  describe as describeWord,
  feedPhrase,
  hardCarrySpeed,
  levelWords,
  type MatchClaims,
  personalPiece,
  pickupWeight,
  recoat,
  repaint,
  scrub,
} from "./words";

export { describeWord as describe };

function lockColor(lock: Idea) {
  return lock.lockTint?.name ?? lock.sampleColor;
}
// Match alternate spellings like gray/grey for keys and remote controls.
// Only explicitly painted objects can match by pigment, never by default artwork.
function matchingColor(lock: Idea, source: Idea, tint = lock.lockTint) {
  const hue = tint?.name ?? lock.sampleColor;
  const color = tint?.color ?? lock.color;
  return (
    hue === source.sampleColor ||
    (!!hue &&
      !!source.sampleColor &&
      hue !== "rainbow" &&
      source.sampleColor !== "rainbow" &&
      !!color &&
      color === source.color)
  );
}
export function keyFits(lock: Idea, key: Idea): boolean {
  // The ring's paint is cosmetic. Only the attached keys fit locks.
  if (key.keyRing && key.rewards) return key.rewards.some((part) => keyFits(lock, part));
  return (
    !lock.broken &&
    lock.locked &&
    key.unlocks &&
    (!lockColor(lock) || key.keyType === "master" || matchingColor(lock, key))
  );
}
export function lockHint(lock: Idea) {
  const hue = lockColor(lock);
  return hue ? (/^[aeiou]/.test(hue) ? "an " : "a ") + hue + " key or master key" : "any key";
}
export function flagTask(idea: Idea) {
  if (idea.broken) return "Repair";
  if (idea.locked) return "Unlock";
  if (idea.sensing) return "Activate";
  if (idea.sleeping) return "Wake";
  if (idea.hatchesTo) return "Hatch";
  if (idea.grows) return "Grow";
  if (idea.cooksTo) return "Cook";
  if (idea.thirsty) return "Hydrate";
  if (idea.hungry && idea.maturesTo) return "Raise";
  if (idea.hungry) return "Feed";
  if (
    !idea.paint &&
    !idea.applies &&
    !idea.cleaner &&
    !idea.flame &&
    (idea.coating || idea.painted)
  )
    return "Clean";
  if (idea.unpainted && !idea.waterproof && repaint(idea, "red")) return "Paint";
}
type Transformation = Exclude<ReturnType<typeof flagTask>, "Activate" | undefined>;
export function audibleAt(source: Idea, from: Point, to: Point) {
  return source.noise > 0 && Math.hypot(from.x - to.x, from.y - to.y) <= source.noise;
}
// Lifting bodies keep their chosen tilt. Hang the rope from the lower edge below the center.
export function ropeOffset(carrier: Prop) {
  if (carrier.round) return carrier.h / 2;
  const angle = carrier.body.rotation();
  return Math.min(carrier.h / Math.abs(Math.cos(angle)), carrier.w / Math.abs(Math.sin(angle))) / 2;
}
export function canTurn(idea: Idea) {
  return !!(
    idea.swimming ||
    idea.winged ||
    idea.returns ||
    idea.interest ||
    idea.role ||
    idea.kitchen === "chef" ||
    idea.lift ||
    idea.animal ||
    idea.mood ||
    idea.respondsToFire ||
    idea.noun === "fish"
  );
}
export function canCut(tool: Idea, target: Idea) {
  return (
    tool !== target &&
    !target.reinforced &&
    !!target.material &&
    !!tool.cuts?.includes(target.material)
  );
}
// The visible plume and the optical obstruction share a world-space circle.
export function plume(o: Idea, p: Point, angle: number) {
  const radius = Math.min(54, Math.max(26, o.w * 0.4));
  const top = o.round
    ? o.h / 2
    : (Math.abs(Math.cos(angle)) * o.h + Math.abs(Math.sin(angle)) * o.w) / 2;
  return { x: p.x, y: p.y - top - radius * 0.72, radius };
}
// The renderer uses the same outlet coordinates and blocked distances as the simulation.
export function outlet(idea: Idea) {
  const alongX = idea.outlet === "left" || idea.outlet === "right";
  const width = alongX ? idea.h : idea.w;
  const count = Math.max(3, 2 * Math.ceil(width / 32) + 1);
  return {
    angle:
      idea.outlet === "right"
        ? 0
        : idea.outlet === "left"
          ? Math.PI
          : idea.outlet === "up"
            ? -Math.PI / 2
            : Math.PI / 2,
    offset: (alongX ? idea.w : idea.h) / 2,
    count,
    side: (i: number) => width * ((i + 0.5) / count - 0.5),
    reach: Math.min(425, 285 * idea.airflow),
  };
}
export type Prop = Idea & {
  binding?: Binding;
  bound?: Prop;
  warmth?: number;
  burstTicks?: number;
  spent?: boolean;
  // Stored with the object so dropping, detaching and changing operator
  // cannot reset the next endpoint, boarding or manual activation.
  usedParts?: string[];
  rewardsTaken?: boolean;
  readyAt?: number;
  trip?: { progress: number; direction: number };
  stalled?: number;
  recoil?: Point;
  blast?: number;

  issuedFrom?: Prop;
  landingKit?: Prop;
  // Race builds retain their creator even when they use shared physics.
  creator?: number;
  sprayedFrom?: Point;
  sprayTime?: number;
  hydrated?: boolean;
  streams?: number[];
  body: R.RigidBody;
  heat: number;
  burning: boolean;
  fuel: number;
  grip?: { cargo: number; joint: number; length: number };
};

const rampLip = (halfWidth: number) => Math.min(20, halfWidth);
export function geometry(idea: Idea, inset = 0) {
  if ((idea.art === "ramp" || idea.art === "escalator") && !idea.round) {
    // Match the slope and the short landing. A rectangular hull would
    // let a climber walk on air after turning back from the top.
    const x = idea.w / 2 - inset,
      y = idea.h / 2 - inset,
      lip = rampLip(x);
    return new R.ConvexPolygon(new Float32Array([-x, y, x - lip, -y, x, -y, x, y]), false);
  }
  return idea.round
    ? new R.Ball(idea.w / 2 - inset)
    : new R.Cuboid(idea.w / 2 - inset, idea.h / 2 - inset);
}
function configure(body: R.RigidBody, idea: Idea) {
  const driven = !!idea.outputs.spin;
  // A rotating axle locks translation only. The contact solver can still stop its
  // rotation against a wall or another fixed object without overlapping it.
  body.setBodyType(idea.fixed && !driven ? R.RigidBodyType.Fixed : R.RigidBodyType.Dynamic, true);
  body.setEnabledTranslations(
    !idea.fixed,
    !idea.fixed && (!idea.flying || !!idea.outputs.thrust),
    true,
  );
  body.lockRotations(
    !driven &&
      (!!idea.outputs.thrust ||
        !!idea.fallSpeed ||
        // Climbing paths stay aligned to the world axes. Six approaching
        // racers can push a loose ladder along the bank, but tipping it
        // would leave them climbing in midair. Round rocks can still roll.
        (!!idea.climbPath && !idea.round) ||
        (idea.art === "ladder" && idea.handling === "carry") ||
        !!idea.interest ||
        !!idea.role ||
        idea.kitchen === "chef" ||
        idea.flying ||
        idea.waterRide ||
        (!idea.round &&
          (idea.roadRide || (idea.mountAction === "Ride" && !!idea.riderJumpSpeed))) ||
        !!idea.animal ||
        !!idea.mood ||
        idea.respondsToFire),
    true,
  );
  if (idea.flying) {
    body.setAngvel(0, true);
    body.setLinvel({ x: idea.sleeping ? 0 : body.linvel().x, y: 0 }, true);
  }
  const collider = body.collider(0);
  collider.setEnabled(!idea.passage);
  // Retain geometry for direct per-seat contact checks, but let runners,
  // reach rays and loose objects pass through snacks. Restore on rewrite.
  if (idea.pickupOnly) collider.setCollisionGroups(0);
  else if (!collider.collisionGroups()) collider.setCollisionGroups(0xffffffff);
  collider.setDensity(idea.density);
  collider.setFriction(idea.friction);
  collider.setFrictionCombineRule(
    idea.iceGrip ? R.CoefficientCombineRule.Min : R.CoefficientCombineRule.Average,
  );
  // Jumpers supply their own launch impulse and need reliable footing.
  const rebound =
    idea.coating === "gluey"
      ? 0
      : idea.material === "metal"
        ? 0.25
        : idea.material === "wood"
          ? 0.14
          : 0.06;
  collider.setRestitution(
    idea.bouncy && !idea.riderJumpSpeed ? 0.85 : idea.fixed || idea.mountAction ? 0.03 : rebound,
  );
  body.wakeUp();
}

// The shared course extends half a viewport beyond each original bank.
// Both ledges and the race markers come from the same river cross section.
// At 280 units/s, even a late jump (10 grace ticks) and both capsule
// radii leave the far lip out of reach in one unaided jump. A runner
// can still climb out from the bed. The real barrier is above the bank.
export const walkSpeed = 280;
export type FirstAscent = {
  tick: number;
  tool: Tool | "line";
  item: Prop;
  supplied: boolean;
  target?: Prop;
  first?: number;
  direction?: number;
  neutral?: number;
  advice?: "steer" | "release" | "straight";
  steerAt?: number;
  steerUntil?: number;
  stop?: number;
  end?: "miss" | "closed" | "contact" | "lost" | "past" | "ended" | "unsafe" | "supplied";
};

// Use the same compression, impulse and powered speeds when checking how
// much time remains for an input. The forecast never steps a physics body.
export function riseVelocity(tool: Tool, rise: number, moved: number, t: number, vy: number) {
  const impulse = Math.sqrt(2 * gravity * (rise + 26));
  switch (tool) {
    case "bounce":
      return t < 23 ? 0 : t === 23 ? -impulse : vy;
    case "vault":
      return t < 30 ? -120 : t === 30 ? -Math.sqrt(2 * gravity * (rise - moved + 22)) : vy;
    case "spring":
      return t < 18 ? 0 : t === 18 ? -impulse * 1.026 : vy;
    case "thrust":
      return t < 48 ? -Math.min(795, 110 + t * 28) : vy;
    case "flap":
      return moved < rise && t % 26 === 0 ? -516 : vy;
    case "lift":
      return -Math.min(412, 64 + t * 7);
    case "rotor":
    case "drone":
    case "fan":
      return Math.max(-376, vy - 31);
    default:
      return vy;
  }
}
const actionReach = 44;
const physicsStep = 1 / 120;
const jumpReach = walkSpeed * ((2 * jumpSpeed) / gravity + 10 * physicsStep) + 2 * 14;

export function crossingPiece(text: string) {
  const name = text.trim().toLowerCase();
  const word = name.startsWith("equip ") ? name.slice(6) : name;
  const fieldTool = name.startsWith("equip ") ? toolNames.get(word) : undefined;
  if (fieldTool || rigs.includes(name)) {
    const gear = personalPiece("jetpack");
    if (!gear) return;
    return {
      ...gear,
      rigidity: coursePiece(word)?.rigidity ?? gear.rigidity,
      name,
      word,
      fieldTool,
      useKey: word,
      w: 18,
      h: 18,
      thrust: 0,
      outputs: { ...gear.outputs, thrust: 0 },
      flying: false,
    } as Idea;
  }
  const piece = personalPiece(text);
  const personalDevice =
    piece &&
    (piece.art === "hearth" ||
      piece.hasBelt ||
      piece.hasWind ||
      piece.hasMagnet ||
      (piece.liftRate && !piece.doorway));
  if (
    !piece ||
    piece.lootContainer ||
    piece.linked ||
    (piece.flying && !piece.pickupOnly && !transport(piece)) ||
    (piece.animal && modeFor(piece) !== "Ride") ||
    piece.passage ||
    (piece.trigger &&
      !(
        piece.fixed &&
        piece.trigger === "device" &&
        (piece.bouncy || piece.launchSpeed || personalDevice) &&
        !piece.needsPower &&
        !piece.instrument
      )) ||
    piece.outputs.spin ||
    (piece.climbPath && !piece.fixed && !(piece.art === "ladder" && piece.handling === "carry")) ||
    piece.w > gap * 2 ||
    // Anchored climbs can span the field. Placement checks the actual sky limit.
    // Mobile builds still need clearance above their spawn point.
    piece.h >
      (piece.climbPath
        ? bank - ceiling
        : piece.animal ||
            (piece.noun === "bird" && modeFor(piece) === "Ride") ||
            piece.art === "gust" ||
            piece.ballStyle === "shell"
          ? 240
          : 120)
  )
    return;
  // Personal devices remain switchable but never enter the shared device list.
  if (personalDevice) return piece;
  // A personal pad launches its owner on contact. It cannot be used
  // as one of the maker's shared switches.
  return piece.trigger ? { ...piece, trigger: undefined } : piece;
}

// Keep the existing controls for equipped tools, then use the maker catalog
// (including circuits, gates and collectibles). The dictionary also knows
// physical objects and combinations that aren't eligible for either race role.
export function sandboxPiece(text: string): Idea | undefined {
  const name = text.trim().toLowerCase();
  if (rigs.includes(name) || name.startsWith("equip ")) return crossingPiece(text);
  const piece = coursePiece(text) ?? personalPiece(text);
  // A race card retains the object's original physical description for
  // its illustration. Use that object unless a card was explicitly requested.
  if (
    piece &&
    (!piece.miniature ||
      piece.lootKind !== "card" ||
      piece.modifiers.some((m) => m === "collectible" || m === "collectable"))
  )
    return piece;
  try {
    const free = piece?.miniature ?? describeWord(text, undefined, true);
    // A long free-form name can fit the item but not a switch state.
    // Expose the device action only when both states can be resolved.
    if (free.trigger) {
      try {
        describeWord("triggered", free);
        describeWord("activated", free);
      } catch {
        free.trigger = undefined;
      }
    }
    return { ...free, nextBuilds: piece?.nextBuilds };
  } catch {
    return;
  }
}

export const courseBounds = { left: -500, right: 1500 + trailLength };

// Conservative witnesses for a playable route, using ordinary catalog
// claims and controls. Consumable boosts, mounts and loose scenery still
// work as solutions, but can disappear, so never rely on them here.
const reliableGear = {
  cliff: ["helicopter", "drone", "fan", "wing", "balloon", "jetpack"],
  lake: ["boat", "paddle", "mask", "tube", "board", "fins"],
  hill: ["wheel", "shoe", "bike", "skis", "sail", "car", "brake"],
};
type Stretch = keyof typeof reliableGear;
const routeClaims = new Map<string, Map<string, string>>();
function claimForGear(word: string) {
  const phrase = "equip " + word;
  if (!routeClaims.has(word)) routeClaims.set(word, creationWords(crossingPiece(phrase)!, phrase));
  return routeClaims.get(word)!;
}

export function river(
  onLift?: (carrier: Prop, cargo: Prop) => void,
  onWake?: (source: Prop, target: Prop) => void,
  onWhistle?: (source: Idea) => void,
  bounds = { left: 0, right: 1000 },
  round = 0,
  sandbox = false,
  generation: CourseGeneration = currentCourseGeneration,
  match?: { prior?: MatchClaims; remaining: number },
) {
  const terrain = generateTerrain(
    round,
    bank,
    gap,
    undefined,
    bounds.right >= courseBounds.right,
    sandbox ? 8 : generation,
  );
  const { riverbed, water, near, far, landscape: land } = terrain;
  const ecology = createEcology(land?.features ?? []);
  const lip = land ? groundY(land, near) : bank;
  const midstream = (near + far) / 2;
  const spanWidth = far - near;
  if (spanWidth <= jumpReach) throw new Error("River must exceed unaided jump range");
  const sky = terrain.path ? airspace(terrain, bounds, bank, water) : undefined;
  let raceTick = 0;
  const ropes: Line[] = [];
  function ropeAt(pos: Point, rider: Racer): Line | undefined {
    const near = (p: Point) => Math.abs(p.x - pos.x) < 42 && Math.abs(p.y - pos.y) < 36;
    const shot = ropes.find(
      (line) =>
        (!land || owns(line.tool, rider)) &&
        permitted(line.tool, rider) &&
        available(line.tool, "line") &&
        !rider.ridden.has(line.tool) &&
        near(line.origin) &&
        (line.hit!.item ? line.head.y : line.hit!.top.y) < pos.y,
    );
    if (shot) return shot;
    // A hand-laid route only exists between two actual, immovable knots.
    // Look it up from the binding so removal cannot leave a phantom line.
    for (const tool of [...props, ...crossings[racers.indexOf(rider)]]) {
      const link = tool.binding;
      if (
        (land && !owns(tool, rider)) ||
        !link?.complete ||
        !link.second ||
        link.first.item?.bound === tool ||
        !link.first.body.isFixed() ||
        !link.second.body.isFixed() ||
        !permitted(tool, rider) ||
        !available(tool, "line") ||
        rider.ridden.has(tool)
      )
        continue;
      const a = anchorPosition(link.first),
        b = anchorPosition(link.second);
      const [foot, top] = a.y > b.y ? [a, b] : [b, a];
      const origin = { x: foot.x, y: foot.y - 24 };
      if (foot.y - top.y < 70 || !near(origin)) continue;
      return {
        attachmentPoint: "Multiple",
        rigidity: 3,
        origin,
        tool,
        head: top,
        aim: top,
        hit: { top, point: top },
        ticks: 0,
        binding: link,
      };
    }
  }
  function followAnchor(line: Line) {
    if (line.binding) return line.tool.binding === line.binding;
    const { item, collider } = line.hit!;
    if (!item || !line.local) return true;
    if (!item.body.isValid() || !item.body.isEnabled() || !collider?.isEnabled()) return false;
    const center = item.body.translation(),
      a = item.body.rotation();
    const { x, y } = line.local;
    line.head = {
      x: center.x + x * Math.cos(a) - y * Math.sin(a),
      y: center.y + x * Math.sin(a) + y * Math.cos(a),
    };
    return true;
  }
  const sweep = sky?.sweep;
  const skyTop = terrain.path || land ? ceiling : 0;
  const impact = impacts();
  let world = new R.World({ x: 0, y: gravity });
  let terrainAnchor: R.RigidBody | undefined;
  world.lengthUnit = 40;
  world.timestep = physicsStep;
  const props: Prop[] = [];
  const creek = terrain.path?.creek;
  const channel = (x: number) =>
    creek && x > creek.left - 140 ? creek : { left: terrain.near, right: terrain.far };
  const overWater = (x: number) => !land || (x > near && x < far);
  const basinWater = creek ? new R.Cuboid((creek.right - creek.left) / 2, 150) : undefined;
  const banks = land
    ? []
    : [
        [bounds.left, terrain.near],
        [terrain.far, creek?.left ?? bounds.right],
      ];
  if (creek && terrain.path) {
    banks.push([creek.right, bounds.right]);
    world.createCollider(
      R.ColliderDesc.cuboid((creek.right - creek.left) / 2, 120).setTranslation(
        (creek.left + creek.right) / 2,
        creek.floor + 120,
      ),
    );
    for (const { x, y, width, bottom } of [...terrain.path.solids, ...terrain.shoals])
      world.createCollider(
        R.ColliderDesc.cuboid(width / 2, (bottom - y) / 2).setTranslation(
          x + width / 2,
          (y + bottom) / 2,
        ),
      );
  }
  // A solid trapezoid under each run gives round objects real contact
  // normals, vertical sides at cliffs and no tunnelling through the bed.
  const runs =
    land?.ground.slice(1).flatMap((b, i) => {
      const a = land.ground[i];
      if (a.x === b.x) return [];
      return [{ x: a.x, y: a.y, width: b.x - a.x, endY: b.y, layer: 0 }];
    }) ?? [];
  // Join adjacent convex grades into a single solid. Separate hulls
  // expose a buried vertical side to the capsule as it crests a slope.
  // Never bridge a vertical face, gap or concave valley.
  if (land)
    for (let i = 0; i < runs.length; i++) {
      const first = runs[i];
      // At a valley each grade continues just under its neighbor. This
      // buries both side walls without filling the valley or changing
      // the exposed grade. Never extend past the next segment.
      // Recess each continuation another 9% below its own tangent.
      // Near-parallel grades otherwise leave the buried edge in contact.
      const recess = 0.09;
      const prev = runs[i - 1];
      const overlap =
        prev && prev.x + prev.width === first.x && prev.endY === first.y
          ? Math.min(24, prev.width / 2)
          : 0;
      const left = first.x - overlap;
      const vertices = [first.x, first.y];
      if (overlap)
        vertices.unshift(left, first.y + overlap * (recess - (first.endY - first.y) / first.width));
      let run = first;
      for (;;) {
        vertices.push(run.x + run.width, run.endY);
        const next = runs[i + 1];
        if (
          !next ||
          next.x !== run.x + run.width ||
          next.y !== run.endY ||
          (next.endY - next.y) * run.width < (run.endY - run.y) * next.width
        )
          break;
        run = next;
        i++;
      }
      const after = runs[i + 1];
      const extension =
        after && after.x === run.x + run.width && after.y === run.endY
          ? Math.min(24, after.width / 2)
          : 0;
      const right = run.x + run.width + extension;
      if (extension)
        vertices.push(right, run.endY + extension * (recess + (run.endY - run.y) / run.width));
      vertices.push(right, land.bottom, left, land.bottom);
      const hull = R.ColliderDesc.convexHull(new Float32Array(vertices))!;
      world.createCollider(hull.setFriction(0.74));
    }
  const canopies = ecology.nodes.map((n) =>
    world.createCollider(
      R.ColliderDesc.cuboid(n.width / 2, 4)
        .setTranslation(n.x, n.y - n.height + 4)
        .setCollisionGroups(0),
    ),
  );
  if (land)
    world.createCollider(
      R.ColliderDesc.cuboid((land.right - land.left) / 2, 10).setTranslation(
        (land.right + land.left) / 2,
        land.top - 10,
      ),
    );
  for (const [a, b] of banks)
    world.createCollider(
      R.ColliderDesc.cuboid((b - a) / 2, 120).setTranslation((a + b) / 2, bank + 120),
    );
  for (const x of [bounds.left - 10, bounds.right + 10])
    world.createCollider(R.ColliderDesc.cuboid(10, 600 - skyTop / 2).setTranslation(x, skyTop / 2));
  const shelves = terrain.shelves.map((p) =>
    world.createCollider(
      R.ColliderDesc.cuboid(p.width / 2, 6)
        .setTranslation(p.x + p.width / 2, p.y + 6)
        .setCollisionGroups(0x007f0001),
    ),
  );
  function courierShape() {
    // Steering handles traction. Averaging in bank friction pins falling runners against walls.
    return R.ColliderDesc.capsule(10, 14)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
      .setFriction(0)
      .setFrictionCombineRule(R.CoefficientCombineRule.Min)
      .setDensity(0.5);
  }
  let hero = world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true));
  let courier = world.createCollider(courierShape(), hero);
  const playerGroups = 0x0002ffff;
  // Group one in both halves matches scenery and free objects, excluding
  // runners, held cargo and pass-through pickups from reach and lift tests.
  const terrainGroups = 0x00010001;
  courier.setCollisionGroups(playerGroups);
  let dropping: number | undefined;
  let standing: Prop | undefined;
  function runner(body: R.RigidBody, index: number) {
    const bit = 2 << index;
    const shape = body.collider(0);
    // Only collide with scenery. Each seat has its own one-way platform mask.
    const groups = (bit << 16) | 1;
    shape.setCollisionGroups(groups);
    return {
      body,
      shape,
      attachmentPoint: "Held" as const,
      rigidity: 5 as const,
      bit,
      groups,
      layer: 0,
      jumpBuffer: 0,
      jumpHeld: false,
      ascending: false,
      descending: false,
      dropShelf: -1,
      onBed: false,
      finished: false,
      collected: false,
      switched: false,
      snacks: new Set<Prop>(),
      assists: new Set<string>(),
      solved: new Set<string>(),
      solutions: new Set<string>(),
      gripping: false,
      swimming: false,
      chalkGrip: undefined as Prop | undefined,
      usedPickups: new Set<Prop>(),
      fuel: [] as number[],
      exhaust: 0,
      liftTicks: 0,
      rested: land?.start.y ?? bank,
      powered: false,
      typing: false,
      tether: undefined as Line | undefined,
      firstAscent: undefined as FirstAscent | undefined,
      ridden: new Set<Prop>(),
      tieGround: undefined as Point | undefined,
      chalk: undefined as { item: Prop; doses: 1 } | undefined,
      rig: undefined as Prop | undefined,
      tools: new Map<Tool, Prop>(),
      activeTool: undefined as Tool | undefined,
      rising: undefined as
        | {
            tool: Tool;
            item: Prop;
            tick: number;
            rise: number;
            start: number;
            x: number;
            hook: Point;
          }
        | undefined,
      momentum: 0,
      strokes: 0,
      jetTicks: 0,
      impact: "",
      impactTicks: 0,

      liftSpeed: 0,
      sprint: 0,
      glide: undefined as
        | { word: string; limit: number; airborne: boolean; open: boolean }
        | undefined,
      mode: undefined as Mode | undefined,
      target: undefined as Prop | undefined,
      nearby: undefined as Prop | undefined,
      cargoOptions: [] as Prop[],
      deviceOptions: [] as Prop[],
      chosenCargo: undefined as Prop | undefined,
      chosenDevice: undefined as Prop | undefined,
      cargo: undefined as { item: Prop; joint: number; offset: Point } | undefined,
      facing: 1,
      stride: 0,
      grace: 0,
      launchCooldown: 0,
      launchDrift: 0,
      standing: undefined as Prop | undefined,
      safetyDecks: [] as Point[],
      safetyStage: 0,
      dropping: undefined as number | undefined,
      spawn: body.translation(),
    };
  }
  const racers: ReturnType<typeof runner>[] = [];
  // A personal support occupies the same world coordinates on all peers.
  // A support admits only its owner and that seat’s personal transport.
  const crossings = Array.from({ length: 6 }, () => [] as Prop[]);
  // Append-only network IDs survive removals from the live props array.
  const sharedBuilds: Prop[] = [];
  // Issued vehicles never spend a build slot or satisfy the requirement
  // to use a player's own creations.
  const buildsBySeat = Array.from({ length: 6 }, () => [] as Prop[]);
  // Record the accepted identity once. Toggling a device or spending a
  // pickup must never grant another key or erase its original owner.
  const creations = new WeakMap<
    Prop,
    { seat: number; key: string; used: boolean; cleared?: string }
  >();
  // Each aid can overcome one stretch. Count the actual effect in the
  // stretch, even for a vehicle first boarded or gear first worn elsewhere.
  const launches = new WeakMap<Racer, { item: Prop; at: Point }>();
  const boardedAt = new WeakMap<Mode, number>();
  function solve(seat: number, item: Prop) {
    const r = racers[seat];
    const creation = creations.get(item);
    if (
      !land ||
      !creation ||
      creation.seat !== seat ||
      item.creator !== seat ||
      r.finished ||
      r.solutions.has(creation.key)
    )
      return;
    const p = r.body.translation();
    const c = land.challenges.find((c) => !r.solved.has(c.kind));
    if (!c || p.x < c.left || p.x >= c.right) return;
    const role = item.fieldTool;
    // Ground gear cannot solve a lake by running along its bed. An
    // airborne or amphibious build can work anywhere it actually helps.
    // A launch can also span water or carry a racer up a slope.
    // When wearing both kits, save the launch for the cliff.
    if (role && highTools.has(role) && c.kind !== "cliff") {
      if (
        [...r.tools.keys()].some(
          (t) => !highTools.has(t) && (slot(t) === "water") === (c.kind === "lake"),
        )
      )
        return;
      if (c.kind === "lake" && (p.x <= near || p.y + 24 >= water)) return;
      if (!r.solved.has("cliff") && !leavesRoute(seat, undefined, undefined, item)) return;
    }
    if (role && !highTools.has(role)) {
      if (slot(role) === "water" ? c.kind !== "lake" : c.kind !== "hill") return;
    }
    creation.cleared = c.kind;
    r.solved.add(c.kind);
    r.solutions.add(creation.key);
  }
  function creditUse(seat: number, item: Prop) {
    const r = racers[seat];
    if (
      land &&
      ((item.fieldTool && !highTools.has(item.fieldTool)) ||
        r.tether?.tool === item ||
        (item === r.standing && Math.abs(r.body.linvel().x) > 15) ||
        (item === r.mode?.item &&
          (r.mode.kind === "Climb"
            ? Math.abs((boardedAt.get(r.mode) ?? r.mode.progress) - r.mode.progress) *
                (item.climbPath === "cable" ? item.w : item.h) >=
              12
            : Math.abs(item.body.linvel().x) > 15)) ||
        (item === r.cargo?.item && item.binding?.complete) ||
        (r.usedPickups.has(item) &&
          ((item.thrust && r.exhaust) ||
            (item.balloonLift && r.liftTicks) ||
            (item.fallSpeed && r.glide?.open))))
    )
      solve(seat, item);
    const creation = creations.get(item);
    if (
      !creation ||
      creation.used ||
      creation.seat !== seat ||
      item.creator !== seat ||
      racers[seat].finished
    )
      return;
    creation.used = true;
    racers[seat].assists.add(creation.key);
  }
  // Only called on flag contact. Cross-check the progress display against
  // distinct, physically used items in this seat's current race ledger.
  function usedOwnCreations(seat: number) {
    const r = racers[seat];
    if (land && !land.challenges.every((c) => r.solved.has(c.kind))) return false;
    if (!land && !terrain.path) return !!buildsBySeat[seat].length;
    const assists = land ? r.solutions : r.assists;
    if (assists.size < required) return false;
    const keys = new Set<string>();
    for (const item of buildsBySeat[seat]) {
      const creation = creations.get(item);
      if (!creation?.used || creation.seat !== seat || !assists.has(creation.key)) continue;
      if (land && !creation.cleared) continue;
      keys.add(creation.key);
      if (keys.size >= required) return true;
    }
    return false;
  }
  // Watercraft launch at the shore. Other mounts and vehicles start
  // beside the racer, where they can be boarded immediately.
  function shoreLaunch(idea: Idea) {
    return idea.waterRide && !idea.roadRide;
  }
  // All peers start from the same item-specific target. Use the common start
  // during countdown rather than the individual positions in the lineup.
  function crossingTarget(idea: Idea, racer: Racer, pos: Point): Point {
    const feet = Math.min(
      land ? (overWater(pos.x) ? riverbed : land.bottom) : bank,
      Math.round(pos.y + 24),
    );
    const beside = pos.x + racer.facing * (idea.w / 2 + 24);
    if (manualSprayer(idea) || idea.art === "hearth") return { x: beside, y: feet - idea.h / 2 };
    if (idea.pickupOnly) {
      // Put gear within reach, including when wading or airborne.
      if ((land || terrain.path) && (!staging || idea.fieldTool))
        return { x: pos.x, y: Math.min(pos.y, pos.y + 24 - idea.h / 2) };
      return { x: beside, y: feet - idea.h / 2 };
    }
    if (idea.hasWind && (idea.art === "fan" || idea.art === "gust") && idea.outlet !== "up") {
      // Put a tailwind behind the runner and downdrafts over the crossing.
      if (idea.outlet === "down")
        return { x: feet < bank - 140 ? pos.x : midstream, y: feet - 190 };
      const side = idea.outlet === "left" ? 1 : -1;
      return { x: pos.x + side * (idea.w / 2 + 22), y: feet - idea.h / 2 };
    }
    if (transport(idea)) {
      if (shoreLaunch(idea)) {
        const shore = channel(pos.x).left;

        return { x: shore + idea.w / 2 + 1, y: lip - idea.h / 2 };
      }
      // Hover above a standard crate during lineup. A flying vehicle stays
      // in boarding reach without monopolising the other five seats' bank.
      const clearance = staging && idea.flying ? 72 : 18;
      return { x: pos.x + racer.facing * (idea.w / 2 + 22), y: feet - idea.h / 2 - clearance };
    }
    if (idea.climbPath === "cable")
      return { x: pos.x + racer.facing * (idea.w / 2 - 20), y: feet - 80 };
    if (idea.climbPath) {
      const offset = idea.climbPath === "steps" ? -stairOffset(idea, 0) : 32 * racer.facing;
      return { x: pos.x + offset, y: feet - idea.h / 2 };
    }
    if (
      (idea.bouncy || idea.launchSpeed) &&
      terrain.shelves.some(
        (p) => Math.abs(p.y - feet) < 3 && pos.x >= p.x - 14 && pos.x <= p.x + p.width + 14,
      )
    )
      return { x: pos.x, y: feet - idea.h / 2 };

    // Keep bridges spanning the gap and floating builds over water.
    // Ordinary solids and cargo should appear beside their owner.
    // Small one-way objects (such as a knife) are hand tools in a
    // sandbox. Only send actual spans and watercraft over the channel.
    const span = sandbox ? idea.oneWay && idea.w >= spanWidth : idea.oneWay || idea.hasMagnet;
    if (span || idea.placeOnWater) {
      if (land && pos.x >= near - 180 && pos.x <= far + 140)
        return { x: midstream, y: idea.fixed ? lip - 16 + idea.h / 2 : water - 90 };
      if (!land && feet >= bank - 140 && pos.x <= terrain.far + 128)
        return { x: midstream, y: idea.fixed ? bank - 16 + idea.h / 2 : bank - 90 };
      if (creek && feet >= bank - 140 && pos.x > creek.left - 180 && pos.x < creek.right + 100)
        return {
          x: (creek.left + creek.right) / 2,
          y: idea.fixed ? bank - 16 + idea.h / 2 : feet - idea.h / 2,
        };
    }
    return { x: beside, y: feet - idea.h / 2 };
  }

  const surfaces = [
    ...runs.filter((s) => s.endY === s.y),
    ...banks.map(([x, end]) => ({ x, width: end - x, y: bank, layer: 0 })),
    ...[...(terrain.path?.solids ?? []), ...terrain.shoals, ...terrain.shelves].map((s) => ({
      ...s,
      layer: 0,
    })),
    ...terrain.ledges,
  ];
  // A zip line includes two short end posts. Neither post can float over
  // open water or reach down through a storey to a different play layer.
  function cablePosts(idea: Idea, pos: Point, layer: number) {
    const posts: Point[] = [];
    for (const side of [-1, 1]) {
      const x = pos.x + side * (idea.w / 2 - 10);
      if (land) {
        const y = groundY(land, x);
        if (y - pos.y < cablePoint(idea, 0.5).y + 26 || y - pos.y > 112) return;
        posts.push({ x, y });
        continue;
      }
      const floor = surfaces.find(
        (s) =>
          s.layer === layer &&
          x >= s.x &&
          x <= s.x + s.width &&
          s.y - pos.y >= cablePoint(idea, 0.5).y + 26 &&
          s.y - pos.y <= 112,
      );
      if (!floor) return;
      posts.push({ x, y: floor.y });
    }
    return posts;
  }
  function planted(r: Racer, pos: Point) {
    if (
      !staging &&
      (r.descending ||
        r.dropShelf >= 0 ||
        r.dropping !== undefined ||
        r.mode ||
        Math.abs(r.body.linvel().y) > 16)
    )
      return false;
    if (land && Math.abs(pos.y + 24 - groundY(land, pos.x)) < 4) return true;
    return surfaces.some(
      (s) =>
        s.layer === r.layer &&
        pos.x >= s.x &&
        pos.x <= s.x + s.width &&
        Math.abs(pos.y + 24 - s.y) <= 2,
    );
  }
  type Placement = { idea: Idea; spot: Point };
  function nearestCrossing(
    idea: Idea,
    target: Point,
    owner: Point,
    shared: boolean,
    layer: number,
    pending: Placement[] = [],
  ) {
    const w = idea.w / 2,
      h = idea.h / 2;
    const left = bounds.left + w,
      right = bounds.right - w;
    const top = skyTop + h,
      bottom = (land?.bottom ?? riverbed) - h;
    if (left > right || top > bottom || !Number.isFinite(target.x) || !Number.isFinite(target.y))
      return;
    // Expand obstacles by the footprint so we can test just the centre.
    // A belt's casing can be recessed to keep its tread at walking height.
    // Keep two units between a hanging rider's feet and a support.
    // Exact contact would engage the trolley's obstacle stop.
    const below = idea.climbPath === "cable" ? cablePoint(idea, 0.5).y + 26 : h;
    const bankLimit = idea.fixed && idea.hasBelt ? Math.max(bank - h, bank - 16 + h) : bank - below;
    const blocked = banks.map(([a, b]) => ({
      left: a - w,
      right: b + w,
      top: bankLimit,
      bottom: Infinity,
    }));
    for (const s of runs) {
      if (s.x + s.width < target.x - w - 300 || s.x > target.x + w + 300) continue;
      blocked.push({
        left: s.x - w,
        right: s.x + s.width + w,
        top: Math.max(s.y, s.endY) - below,
        bottom: Infinity,
      });
    }
    for (const s of [...(terrain.path?.solids ?? []), ...terrain.shoals])
      blocked.push({
        left: s.x - w,
        right: s.x + s.width + w,
        top: s.y - below,
        bottom: s.bottom + h,
      });
    if (creek && creek.floor < riverbed)
      blocked.push({
        left: creek.left - w,
        right: creek.right + w,
        top: creek.floor - below,
        bottom: Infinity,
      });
    for (const surface of [...terrain.shelves, ...terrain.ledges]) {
      if (idea.fixed && idea.climbPath === "vertical") continue;
      blocked.push({
        left: surface.x - w,
        right: surface.x + surface.width + w,
        top: surface.y - below,
        bottom: surface.y + 12 + h,
      });
    }
    // A pickup can touch a racer, never another build. Include private
    // footprints too so switching views cannot reveal stacked creations.
    if (!idea.pickupOnly && !idea.climbPath) {
      const positions =
        shared && !staging
          ? racers.filter((r) => !r.finished).map((r) => r.body.translation())
          : [owner];
      for (const p of positions)
        blocked.push({
          left: p.x - 14 - w,
          right: p.x + 14 + w,
          top: p.y - 24 - h,
          bottom: p.y + 24 + h,
        });
    }
    function reserve(item: Idea, p: Point, angle: number) {
      const c = Math.abs(Math.cos(angle)),
        s = Math.abs(Math.sin(angle));
      const dx = w + (item.w * c + item.h * s) / 2 + 1;
      const dy = h + (item.w * s + item.h * c) / 2 + 1;
      blocked.push({
        left: p.x - dx,
        right: p.x + dx,
        top: p.y - dy - (below - h),
        bottom: p.y + dy,
      });
    }
    for (const item of [...props, ...crossings.flat()]) {
      if (!item.body.isEnabled() || (sandbox && item.pickupOnly && item.spent)) continue;
      reserve(item, item.body.translation(), item.round ? 0 : item.body.rotation());
    }
    for (const item of pending) reserve(item.idea, item.spot, 0);

    // For axis-aligned footprints the nearest point is the target, its
    // projection on an edge, or an intersection of edges. No grid search.
    const xs = [Math.max(left, Math.min(right, target.x))];
    const ys = [Math.max(top, Math.min(bottom, target.y))];
    for (const box of blocked) {
      if (box.left >= left && box.left <= right) xs.push(box.left);
      if (box.right >= left && box.right <= right) xs.push(box.right);
      if (box.top >= top && box.top <= bottom) ys.push(box.top);
      if (box.bottom >= top && box.bottom <= bottom) ys.push(box.bottom);
    }
    const rooted = !sandbox && idea.fixed && !idea.pickupOnly && idea.art !== "gust";
    const cable = idea.climbPath === "cable";
    const overlap = Math.min(12, w);
    const bases =
      rooted && !cable
        ? surfaces.filter(
            (s) =>
              s.layer === layer &&
              Math.abs(s.y - h - target.y) <= 32 &&
              s.x <= target.x + w + 64 &&
              s.x + s.width >= target.x - w - 64,
          )
        : [];
    for (const s of bases) {
      ys.push(s.y - h);
      xs.push(s.x - w + overlap, s.x + s.width + w - overlap);
    }
    function supported(x: number, y: number) {
      if (!rooted) return true;
      if (Math.abs(x - target.x) > 64 || Math.abs(y - target.y) > 32) return false;
      if (cable) return !!cablePosts(idea, { x, y }, layer);
      const basin = channel(x);
      // A downward fan hangs on a short overhead frame. Its base still
      // has to meet the bank, a shelf or the bed under the outlet.
      if (idea.art === "fan" && idea.outlet === "down") {
        const floor = basin === creek ? creek!.floor : riverbed;
        const bottom = y + h;
        return (
          (x > basin.left && x < basin.right && floor - bottom <= 288 && !layer) ||
          surfaces.some(
            (s) =>
              s.layer === layer &&
              x >= s.x &&
              x <= s.x + s.width &&
              s.y >= bottom &&
              s.y - bottom <= 208,
          )
        );
      }
      if (
        (idea.oneWay || idea.hasMagnet) &&
        !layer &&
        x > basin.left &&
        x < basin.right &&
        Math.abs(y - h - lip + 16) < 0.01
      )
        return true;
      if (land && Math.abs(y + h - groundY(land, x, idea.w - 0.01)) < 0.01) return true;
      return bases.some(
        (s) =>
          Math.abs(y + h - s.y) < 0.01 &&
          x + w >= s.x + overlap &&
          x - w <= s.x + s.width - overlap,
      );
    }
    let best: Point | undefined;
    let distance = Infinity;
    for (const x of xs) {
      // A support on an incline rests on its uphill edge. Check that
      // projection for every candidate x, including slopes without decks.
      const floor = land ? groundY(land, x, idea.w - 0.01) : undefined;
      for (const y of floor === undefined ? ys : [floor - below, ...ys]) {
        const d = (x - target.x) ** 2 + (y - target.y) ** 2;
        if (
          d >= distance ||
          x < left ||
          x > right ||
          y < top ||
          y > bottom ||
          !supported(x, y) ||
          (floor !== undefined && y + below > floor + 0.01) ||
          blocked.some((b) => x > b.left && x < b.right && y > b.top && y < b.bottom)
        )
          continue;
        best = { x, y };
        distance = d;
        if (!d) return best;
      }
    }
    return best;
  }

  function addRaceItem(
    seat: number,
    idea: Idea,
    spot: Point,
    shared: boolean,
    source?: Prop,
    landingKit?: Prop,
  ) {
    const body = createPropBody(idea, spot, source?.body.rotation() ?? 0);
    const piece: Prop = {
      ...idea,
      body,
      heat: 0,
      burning: idea.flame,
      fuel: 4,
      issuedFrom: source,
      landingKit,
      creator: source ? undefined : seat,
    };
    if (shared) {
      // Use one body for everyone, including contested grabs and vehicles.
      props.push(piece);
      sharedBuilds.push(piece);
      if (!staging) prepareSharedItem(piece);
    } else {
      if (!idea.pickupOnly)
        body
          .collider(0)
          .setCollisionGroups((layerBit(objectLayer(piece)) << 16) | racers[seat].bit);
      crossings[seat].push(piece);
    }
    if (!source && !landingKit) {
      buildsBySeat[seat].push(piece);
      creations.set(piece, { seat, key: piece.useKey, used: false });
    }
    if (
      shared &&
      idea.fixed &&
      !idea.pickupOnly &&
      idea.art !== "gust" &&
      idea.climbPath !== "cable"
    )
      impact.mark({ x: spot.x, y: spot.y + idea.h / 2 }, "solid");
    // A newly built wall can shorten an existing stream.
    if (idea.fixed)
      for (const emitter of shared ? props : crossings[seat])
        if (emitter.hasWind) emitter.streams = undefined;
  }
  // Issued race objectives are not inventions. For player objects keep
  // the same canonical nouns and traversal families as the build ledger.
  const activatedClasses = new Map<string, string[]>();
  function itemClasses(item: Idea) {
    return [...creationWords(item).keys()].filter((k) => k.startsWith("noun:"));
  }
  function classTaken(idea: Idea, except?: Prop) {
    if (creationWords(idea).repeatedNoun) return true;
    const keys = itemClasses(idea);
    return (
      keys.some((k) => activatedClasses.has(k)) ||
      props.some((p) => p !== except && itemClasses(p).some((k) => keys.includes(k)))
    );
  }
  function available(item: Prop, component: string) {
    if (item.usedParts?.includes(component)) return false;
    return itemClasses(item).every(
      (k) => !activatedClasses.has(k) || activatedClasses.get(k) === item.usedParts,
    );
  }
  const operators = new WeakMap<string[], Racer>();
  function permitted(item: Prop, r?: Racer) {
    const owner = item.usedParts && operators.get(item.usedParts);
    return !owner || owner === r;
  }
  function spendPart(item: Prop, component: string, r?: Racer) {
    if (!permitted(item, r)) return false;
    if (!available(item, component)) return false;
    item.usedParts ??= [];
    item.usedParts.push(component);
    if (r) operators.set(item.usedParts, r);
    for (const key of itemClasses(item)) activatedClasses.set(key, item.usedParts);
    return true;
  }
  function sandboxBuild(seat: number, phrase: string, at?: Point) {
    const racer = racers[seat];
    const pos = racer.body.translation();
    const first = sandboxPiece(phrase);
    if (!first) return false;
    // Resolve an entire list before creating any bodies. A matching key or
    // connected machine must travel with the phrase on every peer.
    const pending: Placement[] = [];
    for (const piece of [first, ...(first.nextBuilds ?? []).map(sandboxPiece)]) {
      if (!piece) return false;
      const idea = piece.perRacer ?? piece;
      const target = at ?? crossingTarget(idea, racer, pos);
      const spot = nearestCrossing(idea, target, pos, true, racer.layer, pending);
      if (!spot) return false;
      pending.push({ idea, spot });
    }
    const requested = new Map<string, string>();
    for (const { idea } of pending) {
      if (creationWords(idea).repeatedNoun) return false;
      for (const key of itemClasses(idea)) {
        if (requested.has(key) || activatedClasses.has(key)) return false;
        requested.set(key, idea.word);
      }
    }
    if (!words.claim(seat, requested)) return false;
    for (const { idea, spot } of pending) addRaceItem(seat, idea, spot, true);
    return true;
  }
  // A river instance lasts one level. Claims survive consumption and destruction.
  const words = levelWords(match?.prior);
  const inventory = (Object.keys(reliableGear) as Stretch[]).map((kind) => ({
    kind,
    options: match ? [...reliableGear[kind], ...suitNames[kind]] : reliableGear[kind],
  }));
  // Preserve at least one common candidate for all three stretches,
  // including later faces after the marked cliff. Check before claiming
  // anything so a denied word remains available to another racer.
  function leavesRoute(seat: number, idea?: Idea, request?: Map<string, string>, spend?: Prop) {
    if (!land) return true;
    // Keep six independent choices for each future course, even after the
    // first finish. The last available set here must still fit one racer.
    const reserve = (match?.remaining ?? 0) * racers.length;
    const depleted: Stretch[] = [];
    for (const { kind, options } of inventory) {
      let free = 0;
      for (const word of options) {
        const keys = claimForGear(word);
        if (
          words.conflicts(keys).length ||
          (request && [...keys.keys()].some((k) => request.has(k)))
        )
          continue;
        if (++free > reserve) break;
      }
      if (free < reserve) return false;
      if (free === reserve) depleted.push(kind);
    }
    if (racers.some((r) => r.finished)) return true;
    if (!depleted.length) return true;
    return racers.some((r, i) => {
      // Include accepted equipment waiting for the first physics step.
      const gear = new Map<string, Idea>();
      function put(item: Idea) {
        if (item.fieldTool) gear.set(slot(item.fieldTool), item);
        else if (rigs.includes(item.name)) gear.delete("ascent");
      }
      for (const item of r.tools.values()) put(item);
      for (const item of buildsBySeat[i]) if (!item.spent) put(item);
      if (i === seat && idea) put(idea);
      return depleted.every((kind) => {
        if (kind !== "cliff" && r.solved.has(kind)) return true;
        if (kind === "cliff" && r.safetyDecks.length) return true;
        return [...gear.values()].some((item) => {
          const role = item.fieldTool!;
          if (kind === "cliff")
            return (
              flightTools.has(role) &&
              (r.solved.has(kind) || (item !== spend && !r.solutions.has(item.useKey)))
            );
          if (highTools.has(role) || r.solutions.has(item.useKey)) return false;
          return kind === "lake"
            ? slot(role) === "water" && role !== "waterjet"
            : slot(role) !== "water" && role !== "glide";
        });
      });
    });
  }
  function blocksLastRoute(seat: number, idea: Idea, phrase: string) {
    return !leavesRoute(seat, idea, creationWords(idea, phrase));
  }
  function buildCrossing(seat: number, phrase: string, shared = false, at?: Point) {
    const racer = racers[seat];
    if (!racer || racer.finished) return false;
    if (sandbox) return sandboxBuild(seat, phrase, at);
    const idea = crossingPiece(phrase);
    if (!idea) return false;
    const pos = staging ? start : racer.body.translation();
    if (idea.fixed && idea.climbPath && !planted(racer, pos)) return false;
    const target = crossingTarget(idea, racer, pos);
    let spot = nearestCrossing(idea, target, pos, shared, racer.layer);
    if (idea.climbPath || (spot && transport(idea) && !shoreLaunch(idea))) {
      // The closest free spot can put a ride or staircase beyond a wall.
      // Try the opposite side without bypassing the normal reach check.
      const hull = geometry(idea);
      const reachableFromHere = (at: Point) => {
        if (terrain.layerBelow(at.x, at.y + idea.h / 2, idea.w) !== racer.layer) return false;
        // Test from the common start during countdown, independent of
        // the racer's temporary position in the lineup.
        const contact = racer.shape.shape.contactShape(pos, 0, hull, at, 0, actionReach);
        if (!contact) return false;
        // Climbs can overlap the builder. Match reachDistance for a
        // racer already inside the new route.
        if (contact.distance <= 0 && hull.containsPoint(at, 0, pos)) return true;
        return !reachBlocker(racer.shape, pos, contact.point2);
      };
      if (!spot || !reachableFromHere(spot)) {
        const behind = { x: 2 * pos.x - target.x, y: target.y };
        const alternate = nearestCrossing(idea, behind, pos, shared, racer.layer);
        if (alternate && reachableFromHere(alternate)) spot = alternate;
        else if (idea.fixed && idea.climbPath) return false;
      }
    }
    if (!spot) return false;
    const keys = creationWords(idea, phrase);
    if (!leavesRoute(seat, idea, keys) || !words.claim(seat, keys)) return false;
    addRaceItem(seat, idea, spot, shared);
    return true;
  }
  // Bits 13–15 identify rear terrain. Only the eligible seats see the
  // upper face during descent. This never moves a courier on button press.
  const layerBit = (depth: number) => (depth ? 1 << (12 + depth) : 1);
  const decks: R.Collider[] = [];
  const landingLayers = new WeakMap<Prop, number>();
  function objectLayer(item: Prop) {
    const p = item.body.translation();
    const owner = racers.find((r) => r.cargo?.item === item);
    if (owner) return owner.layer;
    const angle = item.body.rotation();
    const c = Math.abs(Math.cos(angle)),
      s = Math.abs(Math.sin(angle));
    const w = item.round ? item.w : item.w * c + item.h * s;
    const h = item.round ? item.w : item.h * c + item.w * s;
    // The solver can spend one frame partially inside a ledge. Project
    // from the start of that descent so contact can settle before re-layering.
    const travel = Math.max(0, item.body.linvel().y) * physicsStep;
    const prior = terrain.ledges[(landingLayers.get(item) ?? 0) - 1];
    const bottom = p.y + h / 2;
    const settling = prior && bottom <= prior.y + 8 && bottom >= prior.y;
    return terrain.layerBelow(p.x, settling ? prior.y : bottom - travel, w);
  }
  function updateDecks() {
    canopies.forEach((surface, i) => {
      const n = ecology.nodes[i];
      let mask = 0;
      if (!n.ruined)
        for (const r of racers) {
          if (
            r.finished ||
            r.mode ||
            r.descending ||
            Math.abs(r.body.translation().x - n.x) > n.width / 2
          )
            continue;
          // Rapier can integrate across the top before resolving contact
          // on the following tick. Keep that landing enabled if the feet
          // crossed from above. Ascents and requested drops pass through.
          const vy = r.body.linvel().y;
          const priorFeet = r.body.translation().y + 24 - Math.max(0, vy) * physicsStep;
          // A fast landing can still overlap after the solver zeroes vy.
          // Retain only an already admitted seat while it settles.
          const settling = (surface.collisionGroups() & r.bit) !== 0 && Math.abs(vy) < 1;
          if (vy >= -1 && priorFeet <= n.y - n.height + (settling ? 8 : 1)) mask |= r.bit;
        }
      surface.setCollisionGroups(0x00010000 | mask);
    });
    // Shelf undersides admit ascending racers. Each seat independently
    // passes through just its current tread on Down.
    terrain.shelves.forEach((p, i) => {
      let mask = 1;
      for (const r of racers) {
        if (r.finished || r.mode || r.body.linvel().y < -1) continue;
        const feet = r.body.translation().y + 24;
        if (r.dropShelf === i) {
          if (feet <= p.y + 1) continue;
          r.dropShelf = -1;
        }
        if (feet <= p.y + 1) mask |= r.bit;
      }
      const groups = 0x007f0000 | mask;
      if (shelves[i].collisionGroups() !== groups) shelves[i].setCollisionGroups(groups);
    });
    terrain.ledges.forEach((p, i) => {
      let filter = layerBit(p.layer);
      for (const r of racers) {
        if (r.finished || r.mode) continue;
        const feet = r.body.translation().y + 24;
        if (feet > p.y + 1 || r.body.linvel().y < -1) continue;
        if (
          (p.layer === r.layer && !r.descending) ||
          (p.layer === r.layer + 1 && r.ascending) ||
          p.layer === r.layer - 1
        )
          filter |= r.bit;
      }
      decks[i].setCollisionGroups(((0x7f | layerBit(p.layer)) << 16) | filter);
    });
  }
  function landOn(r: Racer, layer: number) {
    r.layer = layer;
    r.ascending = r.descending = false;
    r.groups = (r.bit << 16) | layerBit(layer);
    if (!r.mode) r.shape.setCollisionGroups(r.groups);
  }
  function overSurface(x: number, p: { x: number; width: number }) {
    return x >= p.x - 2 && x <= p.x + p.width + 2;
  }
  function recordLanding(r: Racer) {
    if (r.finished) return;
    if (land) {
      const body = r.mode?.item.body ?? r.body;
      const p = body.translation();
      const feet = p.y + (r.mode ? r.mode.item.h / 2 : 24);
      const floor = groundY(land, p.x);
      if (Math.abs(feet - floor) < 4) {
        r.rested = floor;
        r.powered = r.ascending = r.descending = false;
        return true;
      }
      return false;
    }
    if (r.mode) {
      const craft = r.mode.item;
      if (r.mode.kind === "Climb" || !craft.flying || craft.body.linvel().y < -1) return;
      // A pilot changes layer on touchdown, never on a flyover. Keep
      // the pilot collision-free until Exit restores the new layer mask.
      const hull = craft.body.collider(0);
      const bottom = craft.body.translation().y + craft.h / 2;
      const deck = decks.findIndex((surface, i) => {
        if (bottom > terrain.ledges[i].y + 1) return false;
        const hit = hull.contactCollider(surface, 0.5);
        return hit && hit.normal1.y > 0.65;
      });
      if (deck >= 0 || bottom >= bank - 1) landOn(r, deck + 1);
      return deck === decks.length - 1;
    }
    const velocity = r.body.linvel();
    if (velocity.y < -1) return;
    const { x, y } = r.body.translation();
    // A descending foot can travel several pixels in one step. Resolve
    // that first crossing before the one-way filter tests the next tick.
    // The per-seat collision mask excludes a deliberate drop through.
    const crosses = (p: { x: number; y: number; width: number }, surface: R.Collider) =>
      y + 24 >= p.y - 0.1 &&
      y + 24 <= p.y + 1 + velocity.y * physicsStep &&
      (surface.collisionGroups() & r.bit) !== 0 &&
      // A capsule can balance on the lip even when its center ray misses.
      // Require an actual upward support, never a side or underside hit.
      (overSurface(x, p) || (r.shape.contactCollider(surface, 0.1)?.normal1.y ?? 0) > 0.65);
    const floor = terrain.ledges.find((p, i) => crosses(p, decks[i]));
    const landing = floor ?? terrain.shelves.find((p, i) => crosses(p, shelves[i]));
    if (terrain.path && landing && r.rested - landing.y > ascent) return;
    if (landing && velocity.y > 1) {
      if (velocity.y > 28) impact.mark({ x, y: landing.y }, "solid");
      r.body.setTranslation({ x, y: landing.y - 24 }, true);
      r.body.setLinvel({ x: velocity.x, y: 0 }, true);
    }
    if (!landing && y + 24 < bank - 1) return;
    if (landing || y + 24 >= bank - 1) {
      r.rested = landing?.y ?? bank;
      r.powered = false;
    }
    landOn(r, floor?.layer ?? 0);
  }
  function sharedDeck(item: Prop, layer: number) {
    return (
      layer === 0 &&
      item.fixed &&
      (item.oneWay || item.art === "ramp") &&
      Math.abs(item.body.rotation()) < 0.001
    );
  }
  // Allow a road-level plate plus two units of placement rounding
  // and half a unit of contact tolerance. Taller obstacles keep the usual lip.
  function wheelStep(road: Idea) {
    return road.courseControl === "plate" && road.h <= plateHeight
      ? Math.max(18, road.h + 2.5)
      : 18;
  }
  // Use the highest point under the chassis. Testing against the landing
  // alone makes the wheels pass through the low end of the ramp.
  function roadHeight(road: Prop, at: Point, load: Prop) {
    const top = at.y - road.h / 2;
    if (road.art !== "ramp" || road.round || !load.roadRide) return top;
    const run = road.w - rampLip(road.w / 2);
    const along = load.body.translation().x + load.w / 2 - (at.x - road.w / 2);
    return top + road.h * (1 - Math.min(1, Math.max(0, along / run)));
  }
  // Track the approach side per body and seat, independently of jump credit.
  const abovePlank = new WeakMap<R.RigidBody, number>();
  function platforms() {
    for (const [i, pieces] of crossings.entries()) {
      for (const piece of pieces) {
        if (piece.pickupOnly) continue;
        const r = racers[i];
        const layer = objectLayer(piece);
        landingLayers.set(piece, layer);
        const at = piece.body.translation();
        // An aircraft hovers where its pilot exits. Treat its roof like a
        // shelf so the pilot can jump through the hull and land on top.
        const aircraft = piece.flying && transport(piece);
        const { x, y } = r.body.translation();
        // Keep a descending contact through the physics solver's first
        // penetration. A net may only acquire contact from above.
        const descending =
          piece.landingKit &&
          r.body.linvel().y >= -40 &&
          ((piece.body.collider(0).collisionGroups() >>> 16) & layerBit(layer)) !== 0;
        const allowance = piece.landingKit ? (descending ? 3 : 0) : aircraft ? 1 : 17;
        const below = y + 24 > at.y - piece.h / 2 + allowance;
        // A roof projecting above the next deck must not intercept
        // a jump onto that layer. Use the same landing window as land().
        const next = terrain.ledges[r.layer];
        const crossingLayer =
          aircraft &&
          next &&
          overSurface(x, next) &&
          (decks[r.layer].collisionGroups() & r.bit) !== 0;
        // Fixed platforms allow passage from below. Falling solids always
        // need their gravity contacts. No other seat or cargo shares the bit.
        // A held load keeps its private support contacts but stays out of the
        // owner's foot and action rays. The grip joint disables self-contact.
        // A mid-climb exit overlaps the rungs until the runner steps
        // clear. Keep gravity on the ladder without pushing it sideways.
        const steppingOff = !piece.fixed && piece.climbPath && r.dropping === piece.body.handle;
        if (steppingOff && !piece.body.collider(0).contactCollider(r.shape, 4))
          r.dropping = undefined;
        const active =
          r.cargo?.item !== piece &&
          (!aircraft || (!crossingLayer && r.body.linvel().y >= -1)) &&
          (!piece.landingKit || descending || r.body.linvel().y >= 0) &&
          (piece.fixed || aircraft ? !below && r.dropping !== piece.body.handle : !steppingOff);
        // The owner bit pairs private loads with each other. Fixed supports
        // stay one-way for falling cargo and allow the wheel step for vehicles.
        const solid =
          !piece.fixed ||
          pieces.some(
            (load) =>
              !load.fixed &&
              !load.pickupOnly &&
              objectLayer(load) === layer &&
              ((piece.hasMagnet && load.metal) ||
                load.body.translation().y + load.h / 2 <=
                  roadHeight(piece, at, load) + (transport(load) ? wheelStep(piece) : 5)),
          );
        // Pilots keep their private mask. The separate hull sweep below
        // covers both sides of each cap and the recessed supports.
        const flying = terrain.path && r.mode?.item === piece && piece.flying;
        const membership = flying ? r.bit : (active ? layerBit(layer) : 0) | (solid ? r.bit : 0);
        const shape = piece.body.collider(0);
        shape.setCollisionGroups((membership << 16) | r.bit);
        // Owner bits span all decks. Resolve forces only on this layer.
        shape.setSolverGroups((layerBit(layer) << 16) | layerBit(layer));
        if (!steppingOff && below && r.dropping === piece.body.handle) r.dropping = undefined;
      }
    }
    const players = racers.length ? racers : [{ body: hero, shape: courier, bit: 2, dropping }];
    for (const item of props) {
      if (item.pickupOnly) continue;
      if (item.doorway && racers.length) moveGate(item);
      const shape = item.body.collider(0);
      const angle = item.body.rotation(),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const at = item.body.translation();
      const layer = racers.length ? objectLayer(item) : 0;
      if (racers.length) landingLayers.set(item, layer);
      let mask = 0xffff;
      const thin = item.oneWay && Math.abs(c) > 0.7;
      const previous = abovePlank.get(item.body) ?? 0;
      let above = 0;
      for (const player of players) {
        const p = player.body.translation();
        const depth = ((p.y - at.y) * c - (p.x - at.x) * s) * (c >= 0 ? 1 : -1);
        const penetration = depth + 14 + 10 * Math.abs(c) + item.h / 2;
        // A race-built crossing overlaps the bank with a 16-unit lip.
        // Give every runner the same step allowance as a private crossing.
        const step = (sandbox || item.creator !== undefined) && item.fixed ? 17 : 2;
        if (
          player.dropping === item.body.handle &&
          (depth > item.h / 2 + 24 || !shape.contactCollider(player.shape, 4))
        )
          player.dropping = undefined;
        if (("layer" in player && player.layer !== layer) || player.dropping === item.body.handle) {
          mask &= ~player.bit;
          continue;
        }
        if (!thin) continue;
        // A fast descent can cross the top by more than the lip tolerance
        // before Rapier resolves contact. Keep only a real top contact
        // from above. Never raise the body or grant a jump from this mask.
        if (
          penetration <= 0 ||
          ((previous & player.bit) !== 0 &&
            Math.abs(c) >= walkable &&
            penetration < 14 &&
            (player.shape.contactCollider(shape, 0)?.normal1.y ?? 0) >= walkable)
        )
          above |= player.bit;
        else if (penetration > step) mask &= ~player.bit;
      }
      if (above !== previous) abovePlank.set(item.body, above);
      if (!racers.length) dropping = players[0].dropping;
      // Held pieces touch terrain but cannot pin another runner or block a reach ray.
      // Bits 1–6 identify runners and 7–12 identify their held items. A
      // matching lure can reach the animal's mouth without propping its
      // carrier away from a moving flag. Other cargo stays solid.
      if (item.animal && !item.fixed && item.speed && !item.sleeping) {
        for (const r of racers) {
          const lure = r.cargo?.item;
          if (lure && follows(item, lure, lure)) mask &= ~(r.bit << 6);
        }
      }
      const owner = racers.find((r) => r.cargo?.item === item);
      // Like field shelves, fixed quay decks support personal loads. Give
      // each seat a contact from above without coupling rivals' bodies.
      let membership = layerBit(layer);
      if (item.doorway && racers.length) {
        membership |= 0x7e;
        shape.setSolverGroups((layerBit(layer) << 16) | layerBit(layer));
      }
      if (sharedDeck(item, layer)) {
        for (const [seat, loads] of crossings.entries()) {
          if (
            loads.some(
              (load) =>
                !load.fixed &&
                !load.pickupOnly &&
                !load.flying &&
                objectLayer(load) === layer &&
                load.body.translation().y + load.h / 2 <=
                  roadHeight(item, at, load) + (load.roadRide ? wheelStep(item) : 5),
            )
          )
            membership |= racers[seat].bit;
        }
      }
      const groups = item.binding?.complete
        ? 0
        : owner
          ? (owner.bit << 22) | layerBit(owner.layer)
          : item.body.handle === hand?.handle
            ? playerGroups
            : !racers.length && mask === 0xffff
              ? 0xffffffff
              : (membership << 16) | (mask & 0x1ffe) | 1 | layerBit(layer);
      if (shape.collisionGroups() !== groups) shape.setCollisionGroups(groups);
      if (item.gateHeight && !staging) {
        const roof = item.body.collider(1);
        if (roof.collisionGroups() !== groups) roof.setCollisionGroups(groups);
        if (roof.solverGroups() !== shape.solverGroups())
          roof.setSolverGroups(shape.solverGroups());
      }
    }
  }
  let jumpHeld = false;
  let grace = 0,
    launchCooldown = 0,
    launchDrift = 0,
    won = false;
  const initialStart = terrain.start;
  const initialFlag = {
    attachmentPoint: "Single" as const,
    rigidity: terrain.flag.rigidity,
    x: terrain.far + 224,
    y: bank - 54,
  };
  let start = initialStart,
    flag = initialFlag;
  let singleCreation = false;
  let zoneLeft: number | undefined;
  const zoneWidth = 240;
  let flagSwitch: Prop | undefined;
  let taskFinish = false;
  let secondTask: Prop | undefined;
  let flagCarrier: Prop | undefined;
  let protectedObject: Prop | undefined;
  let requiredCargo: Prop | undefined;
  function loseCargo(prop: Prop) {
    if (requiredCargo !== prop) return;
    if (!hero.isFixed()) lostObject = prop.name;
    requiredCargo = undefined;
  }
  let lostObject: string | undefined;
  function flagSpot(carrier: Prop) {
    return flagAbove(carrier, carrier.body.translation(), carrier.body.rotation());
  }
  function flagAbove(idea: Idea, pos: Point, angle: number) {
    const spot = markerAbove(idea, pos, angle);
    return {
      attachmentPoint: "Single" as const,
      rigidity: terrain.flag.rigidity,
      x: spot.x,
      y: Math.max(72, spot.y),
    };
  }
  function finishPoint() {
    return flagCarrier ? flagSpot(flagCarrier) : flag;
  }
  let unlock:
    | {
        target: string;
        method: Transformation | "blown" | "lit" | "loaded" | "cut" | "removed";
        sources: string[];
      }
    | undefined;
  let firstDone: typeof unlock;
  function pending(prop: Idea) {
    return prop === flagSwitch || prop === secondTask;
  }
  // Keep flagSwitch pointing at the remaining goal regardless of completion order.
  function openFlag(prop: Prop, method: NonNullable<typeof unlock>["method"], sources: string[]) {
    if (!pending(prop)) return;
    if (hero.isFixed()) {
      if (!secondTask) taskFinish = false;
    } else if (taskFinish && (method === "removed" || method === "cut")) {
      lostObject = prop.name;
    } else if (!lostObject) {
      const result: NonNullable<typeof unlock> = { target: prop.word, method, sources };
      if (secondTask) firstDone = result;
      else unlock = result;
    }
    if (prop === flagSwitch) flagSwitch = secondTask;
    secondTask = undefined;
  }
  let parcel: (Point & { layer?: number }) | undefined;
  let parcelCarrier: Prop | undefined;
  function parcelSpot(carrier: Prop) {
    const center = carrier.body.translation();
    if (carrier.climbPath === "cable") {
      const end = cablePoint(carrier, 1);
      return { x: center.x + end.x, y: center.y + end.y };
    }
    // Follow the climber to the upper landing on both freestanding
    // slopes and stairs attached to buildings.
    const x = center.x + (carrier.climbPath === "steps" ? stairOffset(carrier, 1) : 0);
    return markerAbove(carrier, { x, y: center.y }, carrier.body.rotation());
  }
  function markerAbove(carrier: Idea, { x, y }: Point, angle: number) {
    const height = carrier.round
      ? carrier.h
      : Math.abs(Math.sin(angle)) * carrier.w + Math.abs(Math.cos(angle)) * carrier.h;
    return {
      x: Math.max(bounds.left + 20, Math.min(bounds.right - 20, x)),
      y: Math.max(skyTop + 28, Math.min(296, y - height / 2 - 26)),
    };
  }
  function pickup() {
    return parcelCarrier ? parcelSpot(parcelCarrier) : parcel;
  }
  function touchesParcel(at: Point, goal: Point) {
    return Math.abs(at.x - goal.x) < 30 && Math.abs(at.y - goal.y) < 38;
  }
  let collected = false;
  let facing = 1,
    stride = 0;
  let hand: { handle: number; joint: number } | undefined;
  function held() {
    return hand && props.find((p) => p.body.handle === hand!.handle);
  }
  function letGo() {
    if (!hand) return;
    world.removeImpulseJoint(world.getImpulseJoint(hand.joint), true);
    hand = undefined;
  }
  function reachable(item: Prop) {
    if (hero.isFixed() || lostObject || won || !props.includes(item)) return false;
    if (held() === item) return true;
    return reachDistance(item, courier, hero) < Infinity;
  }
  function reachDistance(item: Prop, shape: R.Collider, body: R.RigidBody, support?: R.RigidBody) {
    const target = item.body.collider(0);
    const contact = shape.contactCollider(target, actionReach);
    if (!contact) return Infinity;
    const from = body.translation();
    // The broad rectangular sensor also covers the empty space under
    // the staircase. Only board a tread within reach at foot height.
    if (item.climbPath === "steps" && !item.liftRate && !item.freight) {
      const center = item.body.translation();
      const along = (center.y + item.h / 2 - from.y - 24) / item.h;
      const offset = stairOffset(item, Math.min(1, Math.max(0, along)));
      if (Math.abs(center.x + offset - from.x) > actionReach || along * item.h < -1)
        return Infinity;
    }
    // A dismounted racer can be inside the trunk. The penetration witness
    // may lie below the floor, but there is no intervening space to test.
    if (racers.length && contact.distance <= 0 && target.containsPoint(from))
      return contact.distance;
    const hit = reachBlocker(shape, from, contact.point2, support);
    return !hit || hit.collider.parent()?.handle === item.body.handle ? contact.distance : Infinity;
  }
  function reachBlocker(shape: R.Collider, from: Point, to: Point, support?: R.RigidBody) {
    const ray = new R.Ray(from, { x: to.x - from.x, y: to.y - from.y });
    return world.castRay(
      ray,
      1,
      true,
      undefined,
      racers.length ? shape.collisionGroups() : undefined,
      shape,
      support,
      (collider) => collider.parent()?.handle !== hand?.handle || !hand,
    );
  }
  function pickUp(item: Prop) {
    if (
      hand ||
      !reachable(item) ||
      item.handling !== "carry" ||
      item.burning ||
      item.grip ||
      props.some((p) => p.grip?.cargo === item.body.handle)
    )
      return false;
    hand = attachToRunner(item, hero, courier, facing);
    return !!hand;
  }
  function attachToRunner(item: Prop, hero: R.RigidBody, courier: R.Collider, facing: number) {
    if (pickupWeight(item) === "impossible") return;
    const from = hero.translation(),
      body = item.body;
    const side = Math.sign(body.translation().x - from.x) || facing;
    const offset = { x: side * (19 + item.w / 2), y: Math.min(-4, 5 - item.h / 2) };
    const at = { x: from.x + offset.x, y: from.y + offset.y };
    const shared = racers.length > 0;
    if (!fits(item, at, item, 0, undefined, shared)) return;
    // A private lift must also clear its owner's platforms. The runner's
    // collision mask ignores the other five sets of personal builds.
    const personal = shared && !props.includes(item);
    const groups = personal ? courier.collisionGroups() : shared ? terrainGroups : undefined;
    if (
      personal &&
      world.intersectionWithShape(at, 0, geometry(item, 0.1), undefined, groups, courier, body)
    )
      return;
    const old = body.translation();
    const obstacle = world.castShape(
      old,
      body.rotation(),
      { x: at.x - old.x, y: at.y - old.y },
      geometry(item, 0.3),
      0,
      1,
      false,
      undefined,
      groups,
      courier,
      body,
    );
    if (obstacle) return;
    body.setRotation(0, true);
    body.setTranslation(at, true);
    body.setLinvel(hero.linvel(), true);
    body.setAngvel(0, true);
    const joint = world.createImpulseJoint(
      R.JointData.fixed(offset, 0, { x: 0, y: 0 }, 0),
      hero,
      body,
      true,
    );
    joint.setContactsEnabled(false);

    world.propagateModifiedBodyPositionsToColliders();
    return { handle: body.handle, joint: joint.handle, offset };
  }
  // The requested state and actual opening can differ while a racer,
  // vehicle or loose object is in the frame. Retry after it clears.
  function moveGate(gate: Prop) {
    if (gate.passage !== gate.switchedOff) return;
    const collider = gate.body.collider(0);
    if (gate.switchedOff) {
      const layer = objectLayer(gate);
      // The solver permits a small overlap while resting against the side.
      const inside = (shape: R.Collider) =>
        (shape.contactCollider(collider, 0)?.distance ?? 0) < -0.5;
      const blocked = (p: Prop) =>
        !p.fixed && !p.pickupOnly && objectLayer(p) === layer && inside(p.body.collider(0));
      if (
        racers.some((r) => !r.finished && r.layer === layer && inside(r.shape)) ||
        props.some(blocked) ||
        crossings.some((pieces) => pieces.some(blocked))
      )
        return;
    }
    gate.open = gate.passage = !gate.switchedOff;
    collider.setEnabled(!gate.passage);
    if (gate.gateHeight && !staging) gate.body.collider(1).setEnabled(gate.passage);
    for (const pieces of [props, ...crossings])
      for (const source of pieces) if (source.hasWind) source.streams = undefined;
  }
  function inTransit(item: Prop) {
    if (item.doorway && item.passage === item.switchedOff) return true;
    return !!item.trip?.direction && (!item.switchedOff || item.doorway);
  }
  function busy(item: Prop) {
    return inTransit(item) || raceTick < (item.readyAt ?? 0);
  }
  function manualSwitch(item: Prop) {
    return !staging && !item.courseControl && !(requireSwitch && item.creator === undefined);
  }
  // Picking up a free device reserves it only until drop. A required course
  // switch stays accessible to the entire room, even while someone carries it.
  function canPress(item: Prop, r: Racer) {
    return (
      !manualSwitch(item) || !racers.some((other) => other !== r && other.cargo?.item === item)
    );
  }
  function toggleDevice(item: Prop, automatic = false, r?: Racer) {
    const manual = !automatic && manualSwitch(item);
    if (manual && (!permitted(item, r) || !available(item, "switch"))) return false;
    if (racers.length && !staging && (activationKind(item) !== "toggle" || busy(item)))
      return false;
    if (!changeState(item)) return false;
    if (manual) spendPart(item, "switch", r);
    // A switch has a press/release stroke. A sounding device also waits
    // for its note. Mechanical travel can keep the lock past this tick.
    if (racers.length && !staging) {
      // The longest voice (gong) ends at 0.636s, including its final oscillator.
      const duration = item.noise ? 0.65 : 0.25;
      item.readyAt = raceTick + Math.ceil(duration / physicsStep);
    }
    return true;
  }
  function changeState(item: Prop) {
    if (item.art === "hearth" && racers.length) {
      item.burning = !item.burning;
      item.switchedOff = !item.burning;
      item.glow = item.burning ? item.outputs.glow : 0;
      item.heat = 0;
      return true;
    }
    if ((item.doorway || item.liftRate) && racers.length) {
      item.switchedOff = !item.switchedOff;
      if (item.doorway) moveGate(item);
      return true;
    }
    return edit(item, describeWord(item.switchedOff ? "activated" : "triggered", item));
  }
  function activate(item: Prop) {
    if (!item.trigger || item.locked || !reachable(item)) return false;
    if (!toggleDevice(item)) return false;
    refreshCircuits();
    return true;
  }
  function home() {
    letGo();
    stride = 0;
    dropping = undefined;
    standing = undefined;
    facing = flag.x >= start.x ? 1 : -1;
    hero.setTranslation(start, true);
    world.propagateModifiedBodyPositionsToColliders();
    hero.setLinvel({ x: 0, y: 0 }, true);
    jumpHeld = false;
    grace = launchCooldown = launchDrift = 0;
    won = false;
  }
  home();
  // A normal jump rises about 80 units and the flag accepts a 54-unit
  // vertical margin. An uphill finish must still require a route to it.
  // Moving carriers award contact anywhere on the body, even at the base.
  function separated(from: Point, to: Point, fixed: boolean) {
    return Math.abs(to.x - from.x) >= 250 || (staging && fixed && from.y - to.y >= 140);
  }
  function routeError(at: Point, from?: Point, carrier?: Prop) {
    if (!from && at.x > terrain.near - 15 && at.x < terrain.far + 15)
      return "Start above either bank so a splash is recoverable.";
    if (from && !separated(from, at, !carrier || carrier.fixed))
      return staging && (!carrier || carrier.fixed)
        ? "Move the flag higher or farther across the course."
        : "Move the flag farther away from the start.";
    if (
      at.x < bounds.left + 16 ||
      at.x > bounds.right - 16 ||
      at.y < (from ? 72 : 28) ||
      at.y > bank - 24
    )
      return "Keep the marker in view and above the ground.";
    if (
      props.some(
        (p) =>
          p !== carrier && !p.passage && p.body.collider(0).intersectsShape(courier.shape, at, 0),
      )
    )
      return "Choose an open spot clear of creations.";
    return "";
  }
  function release(prop: Prop) {
    if (hand?.handle === prop.body.handle) letGo();
    for (const carrier of props) {
      const grip = carrier.grip;
      if (grip && (prop === carrier || prop.body.handle === grip.cargo)) {
        world.removeImpulseJoint(world.getImpulseJoint(grip.joint), true);
        carrier.grip = undefined;
      }
    }
  }
  function canLift(carrier: Prop, cargo: Prop) {
    return (
      (carrier.fishing ? cargo.noun === "fish" : !carrier.fixed) &&
      hand?.handle !== cargo.body.handle &&
      !cargo.fixed &&
      !cargo.flying &&
      !cargo.lift &&
      cargo.body.collider(0).mass() <= carrier.lift
    );
  }
  function carry(carrier: Prop) {
    const body = carrier.body;
    const position = body.translation();
    if (carrier.grip) return;
    const hit = cargoBelow(carrier);
    if (!hit) return;
    const target = hit.collider.parent();
    if (!target) return;
    const cargo = props.find((p) => p.body.handle === target.handle);
    if (!cargo || !canLift(carrier, cargo) || props.some((p) => p.grip?.cargo === target.handle))
      return;
    const center = target.translation();
    if (Math.abs(center.x - position.x) > carrier.w * 0.35) return;
    const length = carrier.fishing
      ? Math.max(10, Math.hypot(center.x - position.x, center.y - position.y - ropeOffset(carrier)))
      : Math.max(10, center.y - position.y - hit.timeOfImpact + 10);
    attach(carrier, cargo, length);
    onLift?.(carrier, cargo);
  }
  function cargoBelow(carrier: Prop) {
    const body = carrier.body;
    const position = body.translation();
    return world.castRay(
      new R.Ray(position, { x: 0, y: 1 }),
      ropeOffset(carrier) + (carrier.fishing ? 260 : 52),
      true,
      undefined,
      undefined,
      undefined,
      body,
    );
  }
  // Pull toward the rod at a bounded speed. Obstacles still collide with the catch.
  function reel(rod: Prop) {
    if (!rod.grip) return;
    const fish = props.find((p) => p.body.handle === rod.grip?.cargo);
    if (!fish) return;
    const tip = rod.body.translation(),
      at = fish.body.translation();
    const dy = tip.y + ropeOffset(rod) + fish.h / 2 + 12 - at.y;
    const limit = (delta: number) => Math.max(-150, Math.min(150, delta * 9));
    fish.body.setLinvel({ x: limit(tip.x - at.x), y: limit(dy) - 1300 * world.timestep }, true);
  }
  function attach(carrier: Prop, cargo: Prop, length: number) {
    const body = carrier.body,
      target = cargo.body;
    const offset = ropeOffset(carrier);
    const angle = body.rotation();
    const anchor = { x: offset * Math.sin(angle), y: offset * Math.cos(angle) };
    const joint = world.createImpulseJoint(
      R.JointData.rope(length, anchor, { x: 0, y: 0 }),
      body,
      target,
      true,
    );
    carrier.grip = { cargo: target.handle, joint: joint.handle, length };
  }
  function detachMarkers(prop: Prop) {
    if (prop === flagCarrier) flagCarrier = undefined;
    if (prop === parcelCarrier) {
      parcel = parcelSpot(prop);
      parcelCarrier = undefined;
    }
  }
  function remove(prop: Prop) {
    for (const source of props) {
      const link = source.binding;
      if (link && (source === prop || link.first.item === prop || link.second?.item === prop))
        untie(world, source);
    }
    for (const r of racers) if (r.cargo?.item === prop) releaseCargo(r);
    loseCargo(prop);
    if (prop.body.handle === dropping) dropping = undefined;
    if (prop === protectedObject) {
      if (!hero.isFixed()) lostObject = prop.name;
      protectedObject = undefined;
    }
    detachMarkers(prop);
    if (pending(prop)) openFlag(prop, "removed", []);
    release(prop);
    props.splice(props.indexOf(prop), 1);
    world.removeRigidBody(prop.body);
  }
  function fits(
    idea: Idea,
    pos: Point,
    selected?: Prop,
    angle = 0,
    consumed?: Prop,
    terrainOnly = false,
  ) {
    if (idea.round) angle = 0;
    const cos = Math.abs(Math.cos(angle)),
      sin = Math.abs(Math.sin(angle));
    const halfWidth = (cos * idea.w + sin * idea.h) / 2;
    const halfHeight = (sin * idea.w + cos * idea.h) / 2;
    // Use the same resting-contact tolerance for placement, edits and course replay.
    const inset = staging || selected ? 0.1 : 0;
    const shape = geometry(idea, inset);
    // Editor tolerance is for resting on terrain, never another creation.
    if (staging) {
      const full = geometry(idea);
      for (const item of props) {
        if (item === selected || item === consumed) continue;
        if (item.body.collider(0).contactShape(full, pos, angle, 0.01)) return false;
      }
    }
    // A line can clear the bank while its riders would be underground.
    const depth = idea.climbPath === "cable" ? cablePoint(idea, 0.5).y + 26 : 0;
    if (
      staging &&
      depth &&
      (angle || !cablePosts(idea, pos, terrain.layerBelow(pos.x, pos.y + halfHeight, idea.w)))
    )
      return false;
    const clearance = depth && new R.Cuboid(halfWidth - inset, depth / 2 - inset);
    if (
      staging &&
      (shape.intersectsShape(pos, angle, courier.shape, start, 0) ||
        (!flagCarrier && shape.intersectsShape(pos, angle, courier.shape, flag, 0)))
    )
      return false;
    if (staging && selected && selected === flagCarrier) {
      if (!separated(start, flagAbove(idea, pos, angle), idea.fixed)) return false;
    }
    if (
      pos.x < bounds.left + halfWidth ||
      pos.x > bounds.right - halfWidth ||
      pos.y < skyTop + halfHeight ||
      pos.y + halfHeight > 470
    )
      return false;
    // A fixed vertical route can cross one-way shelves so racers can step off at different heights.
    const throughShelves = staging && idea.fixed && idea.climbPath === "vertical" && angle === 0;
    // While the maker pauses motion, the broad phase still reflects the last step.
    // Check the small set of live colliders at their current transforms instead.
    const ignored = selected?.body.collider(0).handle;
    const meal = consumed?.body.collider(0).handle;
    let open = true;
    world.forEachCollider((collider) => {
      if (
        open &&
        (collider.isEnabled() ||
          (staging && props.some((item) => item.passage && item.body === collider.parent()))) &&
        (!terrainOnly || (collider.collisionGroups() & terrainGroups) === terrainGroups) &&
        // The display lineup disappears at launch. Only the shared spawn blocks building.
        !(staging && racers.some((r) => r.shape.handle === collider.handle)) &&
        collider.handle !== ignored &&
        collider.handle !== meal &&
        !(throughShelves && shelves.includes(collider)) &&
        (collider.intersectsShape(shape, pos, angle) ||
          (clearance &&
            !collider.parent() &&
            !shelves.includes(collider) &&
            !decks.includes(collider) &&
            collider.intersectsShape(clearance, { x: pos.x, y: pos.y + depth / 2 }, 0)))
      )
        open = false;
    });
    return open;
  }
  function edit(
    prop: Prop,
    idea: Idea,
    moveTo?: Point,
    angle = moveTo ? 0 : prop.body.rotation(),
    completed?: Transformation,
    sourceWord?: string,
    consumed?: Prop,
  ) {
    const { body } = prop;
    const resize =
      idea.round !== prop.round ||
      idea.w !== prop.w ||
      idea.h !== prop.h ||
      (idea.art === "ramp" || idea.art === "escalator") !==
        (prop.art === "ramp" || prop.art === "escalator");
    if (!moveTo && prop.name === idea.name) return true;
    if (prop.passage && !idea.passage && !fits(idea, moveTo ?? body.translation(), prop, angle))
      return false;
    if ((resize || moveTo) && !fits(idea, moveTo ?? body.translation(), prop, angle, consumed)) {
      // A new, taller shape may need to rise off its support. Never shift a manual placement.
      if (moveTo || (prop.shaped === idea.shaped && prop.round === idea.round)) return false;
      const extent = (o: Idea) =>
        o.round ? o.h / 2 : (Math.abs(Math.sin(angle)) * o.w + Math.abs(Math.cos(angle)) * o.h) / 2;
      const here = body.translation();
      const rise = extent(idea) - extent(prop);
      if (rise <= 0) return false;
      moveTo = { x: here.x, y: here.y - rise };
      if (!fits(idea, moveTo, prop, angle)) return false;
    }
    if (moveTo || resize) release(prop);
    else if (hand?.handle === body.handle && idea.handling !== "carry") letGo();
    if (moveTo) {
      body.setTranslation(moveTo, true);
      body.setRotation(angle, true);
      world.propagateModifiedBodyPositionsToColliders();
    }
    const collider = body.collider(0);
    if (resize) collider.setShape(geometry(idea));
    if (moveTo || idea.fixed) {
      body.setLinvel({ x: 0, y: 0 }, true);
      body.setAngvel(0, true);
    }
    if (prop.outputs.spin && !idea.outputs.spin) body.setAngvel(0, true);
    configure(body, idea);
    if (
      idea.wet !== prop.wet ||
      idea.flame !== prop.flame ||
      idea.word !== prop.word ||
      (!idea.flammable && !idea.flame)
    ) {
      prop.burning = idea.flame;
      prop.heat = 0;
      prop.fuel = 4;
    }
    if (prop.word !== idea.word) prop.hydrated = false;
    if (pending(prop)) {
      if (completed && flagTask(prop) === completed)
        openFlag(prop, completed, [
          sourceWord ?? (completed === "Paint" ? idea.pigment : idea.word),
        ]);
      else if (!flagTask(idea)) openFlag(prop, "removed", []);
    }
    if (idea.handling !== "carry") loseCargo(prop);
    // Changing a course noun keeps the same body and parcel reference, but a
    // trait unique to the previous noun (e.g. a ball's artwork) must not survive.
    if (racers.length && moveTo && prop.word !== idea.word) {
      for (const key of Object.keys(prop.perRacer ?? describeWord(prop.name))) {
        if (!(key in idea)) Reflect.deleteProperty(prop, key);
      }
    }
    Object.assign(prop, idea);
    prop.perRacer = idea.perRacer;
    prop.streams = undefined;
    prop.sprayTime = 0;
    for (const carrier of props) {
      if (!carrier.grip) continue;
      const cargo = props.find((p) => p.body.handle === carrier.grip!.cargo);
      if (!cargo || !canLift(carrier, cargo)) release(carrier);
    }
    return true;
  }
  function createPropBody(idea: Idea, pos: Point, angle: number) {
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y).setRotation(angle).setCcdEnabled(true),
    );
    world.createCollider(
      new R.ColliderDesc(geometry(idea))
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
        .setRestitutionCombineRule(R.CoefficientCombineRule.Max),
      body,
    );
    configure(body, idea);
    return body;
  }
  function drop(idea: Idea, pos: Point, angle = 0) {
    const body = createPropBody(idea, pos, angle);
    props.push({ ...idea, body, heat: 0, burning: idea.flame, fuel: 4 });
  }
  // Prior editor actions reference this exact object. Rebuild its body on
  // undo and preserve placement order for device labels and equal reach.
  function removeRacePiece(item: Prop) {
    const index = props.indexOf(item);
    if (!staging || index < 0) return;
    const at = item.body.translation();
    const angle = item.body.rotation();
    const anchor = flag;
    const carriesFlag = flagCarrier === item;
    const carriesParcel = parcelCarrier === item;
    const required = requireSwitch;
    const priorGoal = snackGoal;
    if (carriesFlag) {
      const spot = flagSpot(item);
      if (routeError(spot, start, item)) return;
      flag = spot;
    }
    remove(item);
    if (!raceDevices().length) requireSwitch = false;
    snackGoal = Math.min(snackGoal, snackCount());
    return () => {
      item.body = createPropBody(item, at, angle);
      props.splice(index, 0, item);
      if (carriesFlag) {
        flag = anchor;
        flagCarrier = item;
      }
      if (carriesParcel) {
        parcel = undefined;
        parcelCarrier = item;
      }
      requireSwitch = required;
      snackGoal = priorGoal;
    };
  }
  function rainHit(source: Prop, x: number) {
    const y = source.body.translation().y;
    return world.castRay(
      new R.Ray({ x, y }, { x: 0, y: 1 }),
      Math.max(0, 480 - y),
      true,
      undefined,
      undefined,
      undefined,
      source.body,
    );
  }
  function sprayReaches(source: Prop, target: Prop, course?: Prop[]) {
    const from = source.body.translation();
    const point = target.body.translation();
    const distance = Math.hypot(point.x - from.x, point.y - from.y);
    if (!distance || distance > source.spray + Math.hypot(target.w, target.h) / 2) return false;
    const hit = sprayHit(source, from, point, course, source.spray);
    return hit?.collider.parent()?.handle === target.body.handle;
  }
  function sprayHit(source: Prop, from: Point, point: Point, course?: Prop[], reach?: number) {
    const dx = point.x - from.x,
      dy = point.y - from.y;
    const distance = Math.hypot(dx, dy);
    return world.castRay(
      new R.Ray(from, { x: dx / distance, y: dy / distance }),
      reach ?? distance,
      true,
      undefined,
      undefined,
      undefined,
      source.body,
      // A shared hose ignores private builds and racers. A personal hose
      // can only affect its owner's creations. Both respect solid terrain.
      course &&
        ((shape) => {
          const body = shape.parent();
          if (!body) return true;
          const obstacle =
            course.find((item) => item.body === body) ??
            (course !== props ? props.find((item) => item.body === body) : undefined);
          return (
            !!obstacle && !obstacle.pickupOnly && objectLayer(obstacle) === objectLayer(source)
          );
        }),
    );
  }
  function sprayLandscape(source: Prop, course: Prop[], fire = false) {
    return ecology.aim(
      source,
      objectLayer,
      (from, to) => !sprayHit(source, from, to, course),
      fire,
    );
  }
  function showSpray(source: Prop, target: Prop) {
    const { x, y } = source.body.translation();
    target.sprayedFrom = { x, y };
    target.sprayTime = 0.35;
  }
  function reachableFire(source: Prop, course: Prop[]) {
    return course.find(
      (target) =>
        target.burning &&
        target !== source &&
        !target.pickupOnly &&
        objectLayer(target) === objectLayer(source) &&
        sprayReaches(source, target, course),
    );
  }
  function watering() {
    const wet = new Set<Prop>();
    const spent = new Set<Prop>();
    const sources = props.filter((p) => p.rain || p.waterDrop || p.spray || p.wet);
    for (const target of props) {
      if (target.sprayTime) target.sprayTime = Math.max(0, target.sprayTime - world.timestep);
      if (!target.smoky && !target.burning && !target.grows && target.coating !== "muddy") continue;
      const collider = target.body.collider(0);
      if (target.wet || (target.grows && target.hydrated)) wet.add(target);
      if (
        collider.intersectsShape(
          riverWater,
          { x: midstream, y: land ? (riverbed + water) / 2 : water + 150 },
          0,
        ) ||
        (basinWater &&
          creek &&
          collider.intersectsShape(
            basinWater,
            { x: (creek.left + creek.right) / 2, y: water + 150 },
            0,
          ))
      )
        wet.add(target);
      for (const source of sources) {
        if (source === target) continue;
        if (
          source.spray &&
          !manualSprayer(source) &&
          (target.burning || !source.respondsToFire) &&
          !wet.has(target) &&
          sprayReaches(source, target)
        ) {
          showSpray(source, target);
          wet.add(target);
          if (target.grows) target.hydrated = true;
        }
        if (
          (source.waterDrop || source.wet) &&
          collider.contactCollider(source.body.collider(0), 2)
        ) {
          if (target.grows) target.hydrated = true;
          if (source.waterDrop) spent.add(source);
          wet.add(target);
        }
        if (!source.rain) continue;
        const point = target.body.translation();
        const cloud = source.body.translation();
        if (point.y <= cloud.y || Math.abs(point.x - cloud.x) > source.w / 2) continue;
        const hit = rainHit(source, point.x);
        if (hit?.collider.handle === collider.handle) wet.add(target);
      }
    }
    for (const drop of spent) {
      wet.delete(drop);
      remove(drop);
    }
    let event: "sprouted" | "watered" | "cleared" | "washed" | undefined;
    for (const seed of wet) {
      if (seed.smoky) {
        event = "cleared";
        if (seed.mist) {
          remove(seed);
          continue;
        }
        edit(seed, clearState(seed, "smoky"));
      }
      if (seed.coating === "muddy") {
        const washed = recoat(seed);
        if (
          washed &&
          edit(seed, washed, undefined, undefined, washed.painted ? undefined : "Clean")
        )
          event = "washed";
      }
      if (seed.burning) {
        seed.burning = false;
        seed.heat = 0;
        event = "watered";
      }
      if (!seed.grows || seed.grip) continue;
      const here = seed.body.translation();
      const bottom = here.y + seed.h / 2;
      const inWater =
        bottom >= water && here.x > channel(here.x).left && here.x < channel(here.x).right;
      // A falling seed waits for a resting surface. The river itself can anchor roots.
      if (!inWater && !seed.fixed) {
        if (Math.abs(seed.body.linvel().y) > 12) continue;
        const ground = world.castRay(
          new R.Ray(here, { x: 0, y: 1 }),
          seed.h / 2 + 2,
          true,
          undefined,
          undefined,
          undefined,
          seed.body,
        );
        if (!ground) continue;
      }
      const words = [...seed.modifiers, "rooted", seed.grows];
      const plant = describeWord(words.join(" "));
      const base = inWater ? water : bottom;
      if (edit(seed, plant, { x: here.x, y: base - plant.h / 2 - 0.5 }, 0, "Grow"))
        event = "sprouted";
    }
    return event;
  }
  // A larger form rises off its support, even if the original rolled or tipped.
  function growInPlace(current: Prop, next: Idea, action: "Hatch" | "Raise", meal?: Prop) {
    const at = current.body.translation();
    const angle = current.body.rotation();
    const bottom = current.round
      ? current.h / 2
      : (Math.abs(Math.cos(angle)) * current.h + Math.abs(Math.sin(angle)) * current.w) / 2;
    const pos = { x: at.x, y: at.y - Math.max(0, next.h / 2 - bottom) };
    return edit(current, next, pos, 0, action, next.name, meal);
  }
  function heatStep() {
    // Resolve cooling before taking the list of heat sources. Fire spreads one contact at a time.
    const fires = props.filter((p) => p.burning);
    const cooks = props.filter((p) => p.cookRange);
    const brooders = props.filter((p) => p.broodRange);
    const powered = (p: Prop) =>
      p.vessel === "kettle" && p.needsPower && p.energized && !p.sleeping;
    if (!brooders.length && !fires.length && !cooks.length && !props.some(powered)) {
      for (const prop of props) prop.heat = 0;
      return;
    }
    const melting = new Set<Prop>();
    for (const fire of fires) {
      const collider = fire.body.collider(0);
      for (const coolant of props) {
        if (coolant.cold && collider.contactCollider(coolant.body.collider(0), 1)) {
          melting.add(coolant);
          fire.burning = false;
        }
      }

      if (!fire.burning) fire.heat = 0;
    }
    const active = fires.filter((p) => p.burning);
    let burned = false;
    for (const fire of active) {
      if (!hero.isFixed() && fire.body.collider(0).contactCollider(courier, 2)) burned = true;
      if (!fire.flame) fire.fuel -= world.timestep;
    }
    let dried = false;
    let cooked = false;
    let boiled = false;
    let hatch: "hatched" | "crowded" | undefined;
    for (const prop of props) {
      if (prop.hatchesTo && !prop.burning) {
        const at = prop.body.translation();
        const warm =
          !prop.broken &&
          !prop.locked &&
          !prop.sleeping &&
          brooders.some((source) => {
            const from = source.body.translation();
            return Math.hypot(at.x - from.x, at.y - from.y) <= source.broodRange;
          });
        const ready = prop.heat >= 0.75;
        prop.heat = Math.max(0, Math.min(0.75, prop.heat + world.timestep * (warm ? 1 : -2)));
        if (prop.heat < 0.75) continue;
        const young = describeWord([...prop.modifiers, prop.hatchesTo].join(" "));
        if (growInPlace(prop, young, "Hatch")) hatch = "hatched";
        else if (!ready && !hatch) hatch = "crowded";
        continue;
      }
      if (prop.burning || (!prop.wet && !prop.flammable && !prop.cooksTo)) continue;
      const touching = active.some((f) =>
        f.body.collider(0).contactCollider(prop.body.collider(0), 1),
      );
      if (prop.cooksTo || prop.wet) {
        const at = prop.body.translation();
        const heated =
          powered(prop) ||
          touching ||
          cooks.some((cook) => {
            if (cook === prop) return false;
            const p = cook.body.translation();
            return Math.hypot(p.x - at.x, p.y - at.y) <= cook.cookRange;
          });
        prop.heat = Math.max(0, prop.heat + world.timestep * (heated ? 1 : -2));
        if (prop.wet) {
          if (prop.heat >= 1.5 && edit(prop, clearState(prop, "wet"))) dried = true;
          continue;
        }
        if (prop.heat >= 0.6 && prop.cooksTo) {
          const meal = describeWord([...prop.modifiers, prop.cooksTo].join(" "));
          const hadPower = prop.energized;
          if (edit(prop, meal, undefined, undefined, "Cook")) {
            if (meal.vessel) {
              boiled = true;
              if (meal.outputs.noise && (!meal.needsPower || hadPower)) {
                onWhistle?.({ ...meal, noise: meal.outputs.noise });
              }
            } else cooked = true;
          } else prop.heat = 0;
        }
        continue;
      }
      prop.heat = Math.max(0, prop.heat + world.timestep * (touching ? 1 : -2));
      if (prop.heat >= 0.32) prop.burning = true;
    }
    for (const ice of melting) remove(ice);
    for (const fire of active) if (fire.fuel <= 0) remove(fire);
    if (burned) {
      home();
      return "burned";
    }
    if (melting.size) return "quenched";
    if (hatch) return hatch;
    if (dried) return "dried";
    if (boiled) return "boiled";
    if (cooked) return "cooked";
  }
  function serving(food: Idea, live?: Prop) {
    return (
      !food.thirsty &&
      !food.hungry &&
      !food.fixed &&
      !(live ? live.burning : food.flame) &&
      (!live ||
        (live !== protectedObject &&
          live !== flagCarrier &&
          live !== requiredCargo &&
          live !== parcelCarrier &&
          !pending(live)))
    );
  }
  function canFeed(actor: Idea, target: Idea, live?: Prop) {
    return (
      actor.hungry &&
      !actor.thirsty &&
      target.edible &&
      !actor.sleeping &&
      serving(target, live) &&
      accepts(actor.diet, target.flavor)
    );
  }
  function canDrink(actor: Idea, target: Idea, live?: Prop) {
    return actor.thirsty && !actor.sleeping && target.drinkable && serving(target, live);
  }
  const awaitingRoom = new WeakSet<Prop>();
  function feed() {
    if (!props.some((p) => (p.hungry || p.thirsty) && !p.sleeping)) return;
    // Resolve in placement order and reserve each serving at most once.
    const meals = props.filter((p) => p.edible || p.drinkable);
    let event: "fed" | "drank" | "raised" | "needsRoom" | undefined;
    const spent = new Set<Prop>();
    for (const eater of props) {
      if ((!eater.hungry && !eater.thirsty) || eater.sleeping || eater.burning) continue;
      const drinking = eater.thirsty;
      const acceptsItem = drinking ? canDrink : canFeed;
      const mouth = eater.body.collider(0);
      const food = meals.find(
        (p) =>
          !spent.has(p) && acceptsItem(eater, p, p) && mouth.contactCollider(p.body.collider(0), 1),
      );
      if (!food) {
        awaitingRoom.delete(eater);
        continue;
      }
      if (!drinking && eater.grownName) {
        // Reserve the meal only if the adult fits. Its own food can occupy
        // the new silhouette, but adjacent objects and the courier cannot.
        const adult = describeWord(eater.grownName);
        if (growInPlace(eater, adult, "Raise", food)) {
          awaitingRoom.delete(eater);
          spent.add(food);
          event = "raised";
        } else if (!awaitingRoom.has(eater)) {
          awaitingRoom.add(eater);
          event ??= "needsRoom";
        }
        continue;
      }
      const next = drinking ? clearState(eater, "thirsty") : feedPhrase(eater);
      if (edit(eater, next, undefined, undefined, drinking ? "Hydrate" : "Feed", food.name)) {
        spent.add(food);
        event = drinking ? "drank" : "fed";
      }
    }
    for (const food of spent) remove(food);
    return event;
  }
  function follows(actor: Idea, target: Idea, live?: Prop) {
    if (actor.kitchen === "chef" && actor.cookRange && !actor.mood) return !!target.cooksTo;
    if (actor.thirsty) return racers.length ? target.drinkable : canDrink(actor, target, live);
    if (actor.hungry) {
      // Race snacks stay available to every seat, even when used as bait.
      return (
        target.tempting ||
        (racers.length
          ? target.edible && accepts(actor.diet, target.flavor)
          : canFeed(actor, target, live))
      );
    }
    if (actor.respondsToFire) return live ? live.burning : target.flame;
    if (actor.mood === "playful") return target.lure === "toy";
    if (actor.mood === "curious") {
      if (!live || target.fixed) return false;
      const velocity = live.body.linvel();
      return velocity.x ** 2 + velocity.y ** 2 > 400;
    }
    if (actor.interest && !actor.mood) {
      switch (actor.interest) {
        case "treasure":
          return target.treasure;
        case "seeds":
          return !!target.grows;
        case "scary creatures":
          return target.scary;
        case "bees":
          return target.pollinator;
        case "fish":
          return target.noun === "fish";
        case "spacecraft":
          return (
            target.noun === "rocket" ||
            target.art === "plane" ||
            target.art === "shuttle" ||
            target.art === "saucer" ||
            target.art === "helicopter" ||
            target.word === "moon" ||
            target.word === "planet"
          );
        case "sleeping creations":
          return target.sleeping;
        case "flowers":
          return target.art === "flower";
        case "messes":
          return !!target.coating || target.painted;
        case "power sources":
          return target.powerSource;
        case "music":
          return !!target.noise;
        case "books":
          return target.reading;
        case "animals":
          return !!target.animal || target.noun === "bird" || target.noun === "fish";
        case "toys":
          return target.lure === "toy";
        case "people":
          return !!target.role || target.kitchen === "chef" || target.art === "firefighter";
        case "broken creations":
          return target.broken;
        case "tools":
          return !!target.tool || !!target.repairTool;
        case "food":
          return !!target.lure && target.lure !== "toy";
      }
    }
    return target.tempting || (!!actor.seeks && target.lure === actor.seeks);
  }

  function nearestCourier(here: Point) {
    let distance = Infinity;
    let offset = 0;
    function consider(body: R.RigidBody) {
      const p = body.translation();
      const dx = p.x - here.x;
      const d = Math.hypot(dx, p.y - here.y);
      if (d < distance) {
        distance = d;
        offset = dx;
      } else if (d === distance && Math.sign(dx) !== Math.sign(offset)) {
        // Equal pulls from opposite sides cancel regardless of seat order.
        offset = 0;
      }
    }
    if (!racers.length) consider(hero);
    else
      for (const r of racers)
        if (!r.finished && r.layer === terrain.layerBelow(here.x, here.y)) consider(r.body);
    return { distance, offset };
  }
  // A planned drop competes with the real targets without adding a body to the frozen scene.
  function pursuit(prop: Idea, here: Point, opening?: Idea, at?: Point) {
    let focus: Idea | "courier" | undefined;
    const patrol =
      !prop.respondsToFire &&
      !prop.mood &&
      (prop.returns ||
        (prop.winged && !prop.interest && !prop.seeks) ||
        (prop.swimming && !prop.interest) ||
        prop.noun === "bird" ||
        prop.noun === "fish");
    const watchesPlayer = prop.mood === "shy" || prop.mood === "loyal" || prop.mood === "angry";
    let dx = 0;
    let nearest = 500;
    const fearRadius = 205;
    let threat = fearRadius;
    // Follow the courier without continuously pushing them, unless charging.
    if (watchesPlayer && !prop.respondsToFire) {
      const { distance: playerDistance, offset } = nearestCourier(here);
      if (prop.mood === "shy") {
        if (playerDistance < threat) {
          threat = playerDistance;
          dx = -offset;
          focus = "courier";
        }
      } else if (prop.mood === "angry" || Math.abs(offset) > prop.w / 2 + 35) {
        dx = offset;
        focus = "courier";
      }
    }
    function consider(target: Idea, there: Point, live?: Prop) {
      const range = Math.hypot(there.x - here.x, there.y - here.y);
      if (target.scary && !prop.brave && !prop.respondsToFire && range < threat) {
        threat = range;
        focus = target;
        dx = here.x - there.x;
      }
      if (
        patrol ||
        threat < fearRadius ||
        (watchesPlayer && !prop.respondsToFire) ||
        range >= nearest ||
        !follows(prop, target, live)
      )
        return;
      nearest = range;
      focus = target;
      dx = there.x - here.x;
    }
    for (const target of props) {
      if (target !== prop) consider(target, target.body.translation(), target);
    }
    if (opening && at && opening !== prop) consider(opening, at);
    const cruising = racers.length > 0 && prop.flying && !prop.mood && !focus;
    return { dx, focus, fleeing: threat < fearRadius, patrol: patrol || cruising };
  }

  function turnAtBank(prop: Prop) {
    const x = prop.body.translation().x;
    const { left, right } = channel(x);
    const edge = Math.min((right - left) / 2 - 10, prop.w / 2 + 6);
    if ((prop.speed < 0 && x < left + edge) || (prop.speed > 0 && x > right - edge))
      prop.speed *= -1;
  }
  // Outgrowing the grab limit doesn't remove buoyancy. Keep loose loads
  // free to roll on land and leave powered hulls to their own movement rule.
  function floatsFreely(item: Prop) {
    return (
      item.floating &&
      (item.handling === "carry" ||
        (item.handling === "push" &&
          !item.flying &&
          !item.waterRide &&
          !item.roadRide &&
          (!item.animal || item.courseCargo || item.courseSurface)))
    );
  }
  function moveInWater(mount: Prop, autonomous: boolean) {
    const y = mount.body.translation().y;
    if (y + mount.h / 2 <= water || !overWater(mount.body.translation().x)) return;

    if (autonomous && mount.speed) {
      if (!mount.mood) turnAtBank(mount);
      const v = mount.body.linvel();
      const speed = follow(mount) * (mount.coating === "muddy" ? 0.35 : 1);
      mount.body.setLinvel({ x: v.x + (speed - v.x) * 0.36, y: v.y }, true);
    }
    floatBody(mount, y);
  }
  function floatBody(prop: Prop, y: number) {
    const body = prop.body;
    // A floating body displaces water. Extra mass lowers the waterline.
    if (!prop.flying && prop.floating && overWater(body.translation().x)) {
      const v = body.linvel();
      const dive =
        prop.diving &&
        (!prop.waterRide || !!prop.speed) &&
        !prop.sleeping &&
        (!prop.needsPower || prop.energized);
      const depth = y + prop.h / 2 - water - (dive ? 44 : 0);
      // A tall, light load displaces the shallow channel before hitting bottom.
      const draft = Math.min(prop.h * 0.35, (riverbed - water) * 0.62);
      const lift =
        Math.max(0, Math.min(3, depth / draft)) * (prop.heavy ? (prop.animal ? 0.78 : 0.45) : 1);
      body.setLinvel(
        { x: v.x + (18 - v.x) * 0.02, y: v.y + (-1300 * lift - 12 * v.y) * world.timestep },
        true,
      );
      if (!prop.waterRide)
        body.setAngvel(body.angvel() * 0.9 - Math.sin(body.rotation() * 2) * 0.3, true);
    }
  }
  function turnAtEdge(prop: Prop) {
    const x = prop.body.translation().x;
    if (
      (prop.speed < 0 && x < bounds.left + prop.w / 2 + 6) ||
      (prop.speed > 0 && x > bounds.right - 6 - prop.w / 2)
    )
      prop.speed *= -1;
  }

  function follow(prop: Prop) {
    const { dx, patrol, fleeing } = pursuit(prop, prop.body.translation());
    if (patrol && !fleeing) return prop.speed;
    if (Math.abs(dx) < 5) return 0;
    prop.speed = Math.sign(dx) * Math.abs(prop.speed);
    return prop.speed;
  }

  function cutObstacles() {
    // Resolve simultaneous touches before releasing any cargo or destroying colliders.
    const cuts = new Map<Prop, Prop>();
    for (const tool of props) {
      if (!tool.cuts) continue;
      for (const target of props) {
        if (!canCut(tool, target)) continue;
        if (tool.body.collider(0).contactCollider(target.body.collider(0), 0.5)) {
          cuts.set(target, tool);
        }
      }
    }
    for (const [target, tool] of cuts) {
      if (pending(target) && target !== protectedObject) openFlag(target, "cut", [tool.name]);
      remove(target);
    }
    const first = cuts.entries().next().value;
    if (first) return { tool: first[1].word, target: first[0].word, material: first[0].material };
  }

  function coatSurfaces() {
    // Resolve all touches before consuming spills. Cleaning wins simultaneous contacts.
    const cleaners = props.filter((p) => p.cleaner);
    const spills = props.filter((p) => p.applies);
    const paints = props.filter((p) => p.paint);
    const copying = props.some((p) => p.colorChanging);
    if (!cleaners.length && !spills.length && !paints.length && !copying) return;
    // Snapshot non-copying samples before transfers. Two mimics cannot feed
    // each other and a newly painted object becomes a sample next tick.
    const samples = copying
      ? props
          .filter((p) => !p.colorChanging && !p.cleaner && !p.paint && p.sampleColor)
          .map((p) => ({ prop: p, pigment: p.sampleColor }))
      : [];
    const spent = new Set<Prop>();
    let event: "matched" | "painted" | "washed" | "coated" | undefined;
    for (const target of props) {
      if (target.paint || target.applies || target.cleaner || target.burning) continue;
      const collider = target.body.collider(0);
      const touches = (p: Prop) => !!collider.contactCollider(p.body.collider(0), 1);
      const wash = cleaners.some(touches);
      if (wash) {
        if (target.coating || target.painted) {
          const clean = scrub(target);
          if (clean && edit(target, clean, undefined, undefined, "Clean")) event = "washed";
        }
        continue;
      }
      const spill = !target.waterproof && spills.find(touches);
      const brush = !target.waterproof && paints.find(touches);
      const sample =
        target.colorChanging && (!target.needsPower || target.energized) && !brush
          ? samples.find((s) => touches(s.prop))
          : undefined;
      const pigment = brush ? brush.pigment : sample?.pigment;
      if (pigment && !(target.painted && target.pigment === pigment)) {
        const colored = repaint(target, pigment);
        if (
          colored &&
          colored.name !== target.name &&
          edit(target, colored, undefined, undefined, "Paint")
        ) {
          if (brush && brush.paint === "drop") spent.add(brush);
          event = sample ? "matched" : "painted";
        }
      }
      if (!spill) continue;
      const finish = spill.applies;
      if (target.coating === finish) continue;
      const updated = recoat(target, finish);
      if (!updated || !edit(target, updated)) continue;
      spent.add(spill);
      event = "coated";
    }
    for (const spill of spent) remove(spill);
    return event;
  }
  function repairNearby() {
    if (!props.some((p) => p.broken)) return;
    const tools = props.filter((p) => p.repairs);
    let repaired = false;
    for (const target of props) {
      if (!target.broken) continue;
      const tool = tools.find((p) =>
        target.body.collider(0).contactCollider(p.body.collider(0), 1),
      );
      if (
        tool &&
        edit(target, clearState(target, "broken"), undefined, undefined, "Repair", tool.name)
      )
        repaired = true;
    }
    return repaired;
  }
  function unlockNearby() {
    if (!props.some((p) => p.locked)) return;
    const keys = props.filter((p) => p.unlocks);
    let opened = false;
    for (const lock of props) {
      if (!lock.locked) continue;
      const key = keys.find(
        (k) => keyFits(lock, k) && lock.body.collider(0).contactCollider(k.body.collider(0), 1),
      );
      if (key && edit(lock, describeWord("open", lock), undefined, undefined, "Unlock", key.name))
        opened = true;
    }
    return opened;
  }
  function contacts() {
    const cut = cutObstacles();
    // Accumulate before removing any bodies. A pair can have multiple contact points.
    const broken = props.filter((prop) => {
      if (!prop.fragile) return false;
      const collider = prop.body.collider(0);
      let impulse = 0;
      world.contactPairsWith(collider, (other) => {
        world.contactPair(collider, other, (manifold) => {
          for (let i = 0; i < manifold.numContacts(); i++) impulse += manifold.contactImpulse(i);
        });
      });
      return impulse > prop.w * prop.h * 210;
    });
    for (const prop of broken) remove(prop);
    // Glue repairs on contact before its sticky coating consumes the drop.
    const repaired = repairNearby();
    const coating = coatSurfaces();
    const opened = unlockNearby();
    const growth = watering();
    const eaten = feed();
    return (
      heatStep() ??
      (repaired ? "repaired" : undefined) ??
      (opened ? "unlocked" : undefined) ??
      eaten ??
      growth ??
      coating ??
      cut ??
      (broken.length ? "shattered" : undefined)
    );
  }

  // A restored challenge has collider transforms before the first physics
  // step populates the world's spatial index. Inspect those shapes directly.
  function windHit(
    source: Prop,
    ray: R.Ray,
    reach: number,
    restored: boolean,
    personal?: readonly Prop[],
  ) {
    if (!restored)
      return world.castRay(ray, reach, true, undefined, undefined, undefined, source.body);
    let hit: { collider: R.Collider; timeOfImpact: number } | undefined;
    world.forEachCollider((collider) => {
      if (!collider.isEnabled() || collider.parent()?.handle === source.body.handle) return;
      if (racers.length) {
        const parent = collider.parent();
        if (parent) {
          const blocker =
            props.find((p) => p.body.handle === parent.handle) ??
            personal?.find((p) => p.body.handle === parent.handle);
          if (
            !blocker?.fixed ||
            !collider.collisionGroups() ||
            objectLayer(blocker) !== objectLayer(source)
          )
            return;
        } else if (decks.includes(collider) && decks.indexOf(collider) + 1 !== objectLayer(source))
          return;
      }
      const timeOfImpact = collider.castRay(ray, hit?.timeOfImpact ?? reach, true);
      if (timeOfImpact >= 0) hit = { collider, timeOfImpact };
    });
    return hit;
  }
  function traceWind(source: Prop, restored = false, seat?: number) {
    const personal = seat === undefined ? undefined : crossings[seat];
    const { angle, offset, count, side, reach } = outlet(source);
    const heading = angle + source.body.rotation();
    const dx = Math.cos(heading),
      dy = Math.sin(heading);
    const origin = source.body.translation();
    let streams = source.streams;
    if (streams == null) {
      streams = [];
      source.streams = streams;
    }
    const targets = new Map<R.RigidBody, number>();
    for (let i = 0; i < count; i++) {
      const cross = side(i);
      const start = {
        x: origin.x + dx * offset - dy * cross,
        y: origin.y + dy * offset + dx * cross,
      };
      const ray = new R.Ray(start, { x: dx, y: dy });
      if (racers.length) {
        // Only anchored scenery clips the stream. Sample loose objects and
        // runners independently so overlapping players receive equal wind.
        streams[i] ??= windHit(source, ray, reach, true, personal)?.timeOfImpact ?? reach;
        for (const item of personal ?? props) {
          if (
            item.fixed ||
            (personal && item.pickupOnly) ||
            objectLayer(source) !== objectLayer(item) ||
            racers.some((r) => r.cargo?.item === item)
          )
            continue;
          const distance = item.body.collider(0).castRay(ray, streams[i], true);
          if (distance >= 0)
            targets.set(item.body, Math.min(targets.get(item.body) ?? reach, distance));
        }
        for (const r of racers) {
          if (
            (seat !== undefined && racers[seat] !== r) ||
            r.finished ||
            objectLayer(source) !== r.layer
          )
            continue;
          const distance = r.shape.castRay(ray, streams[i], true);
          if (distance >= 0) targets.set(r.body, Math.min(targets.get(r.body) ?? reach, distance));
        }
        continue;
      }
      const hit = windHit(source, ray, reach, restored);
      streams[i] = hit?.timeOfImpact ?? reach;
      const target = hit?.collider.parent();
      if (!target) continue;
      // Wider objects intercept several streams but receive one push.
      targets.set(target, Math.min(targets.get(target) ?? reach, streams[i]));
    }
    return { targets, dx, dy, reach };
  }
  // Remote effects still count as assists, never as personal traversal.
  function forceCredit(source: Prop, target: R.RigidBody) {
    if (source.creator === undefined) return;
    const seat = source.creator;
    creditUse(seat, source);
    const r = racers[seat];
    if (
      target.handle === r.body.handle ||
      target.handle === r.mode?.item.body.handle ||
      target.handle === r.standing?.body.handle
    )
      solve(seat, source);
  }
  function blow(source: Prop, seat?: number) {
    const { targets, dx, dy, reach } = traceWind(source, false, seat);
    for (const [target, distance] of targets) {
      if (!target.isDynamic()) continue;
      const player =
        target.handle === hero.handle || racers.some((r) => r.body.handle === target.handle);
      const density = player ? 1 : target.collider(0).density();
      const strength = (source.airflow * (1 - distance / reach)) / Math.sqrt(density);
      const v = target.linvel();
      // Walking sets horizontal velocity each tick. Add drift after steering.
      const drift = player ? 340 : 2900 * world.timestep;
      const x = dx * strength * drift;
      const y = dy * strength * 3100 * world.timestep;
      const limit = (v: number, delta: number) =>
        delta > 0 ? Math.min(delta, Math.max(0, 490 - v)) : Math.max(delta, Math.min(0, -490 - v));
      if (limit(v.x, x) || limit(v.y, y)) forceCredit(source, target);
      target.setLinvel({ x: v.x + limit(v.x, x), y: v.y + limit(v.y, y) }, true);
    }
  }
  // Use the same targets for the pull and its visible direction. Race grabs
  // resolve first, so a pickup shields cargo immediately and a drop releases it.
  function* magneticTargets(origin: Point, source?: Prop, personal?: readonly Prop[]) {
    for (const target of personal ?? props) {
      if (target === source || target.fixed || !target.metal || (personal && target.pickupOnly))
        continue;
      if (source && racers.length && objectLayer(target) !== objectLayer(source)) continue;
      if (racers.some((r) => r.cargo?.item === target)) continue;
      const point = target.body.translation();
      const dx = origin.x - point.x,
        dy = origin.y - point.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= 300 || distance < 1) continue;
      yield { target, point, dx, dy, distance };
    }
  }
  function attract(source: Prop, seat?: number) {
    const personal = seat === undefined ? undefined : crossings[seat];
    for (const { target, dx, dy, distance } of magneticTargets(
      source.body.translation(),
      source,
      personal,
    )) {
      forceCredit(source, target.body);
      const force = ((1 - distance / 300) * 3800 * world.timestep) / distance;
      const v = target.body.linvel();
      target.body.setLinvel({ x: v.x + dx * force, y: v.y + dy * force }, true);
    }
  }
  function convey(source: Prop, personal?: readonly Prop[]) {
    if (isEscalator(source)) return;
    const belt = source.body.collider(0);
    const angle = source.body.rotation();
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const speed = source.conveyor;
    const velocity = source.body.linvel();
    for (const cargo of personal ?? props) {
      if (
        cargo === source ||
        (personal && (cargo.pickupOnly || objectLayer(source) !== objectLayer(cargo))) ||
        cargo.fixed ||
        !cargo.friction ||
        racers.some((r) => r.cargo?.item === cargo)
      )
        continue;
      const contact = belt.contactCollider(cargo.body.collider(0), 0.6);
      if (!contact || contact.normal1.x * dy - contact.normal1.y * dx < 0.8) continue;
      const v = cargo.body.linvel();
      const relative = (v.x - velocity.x) * dx + (v.y - velocity.y) * dy;
      const change =
        (speed - relative) * Math.min(0.7, (0.45 * cargo.friction) / Math.sqrt(cargo.density));
      cargo.body.setLinvel({ x: v.x + dx * change, y: v.y + dy * change }, true);
    }
  }

  function traction(prop: Prop, seat?: number, coasting = false) {
    if (!prop.friction) return 0;
    // Use actual support contacts, including the lip where a bridge meets a bank.
    const chassis = prop.body.collider(0);
    let grip = 0;
    world.contactPairsWith(chassis, (road) => {
      const hit = chassis.contactCollider(road, 0.6);
      // Reapplying drive torque to a steep face turns contact into a climb.
      if (!hit || hit.normal1.y < walkable) return;
      // Racers have zero friction to slide along walls. Let a driver
      // roll off their heads when a wide car lands on the starting pack.
      if (road.friction() || (seat !== undefined && racers.some((r) => r.body === road.parent()))) {
        grip = Math.max(grip, Math.min(0.85, prop.friction * 0.55));
      } else if (prop.iceGrip) {
        // Blades grip uncoated ice. Only the rider's own builds and
        // the maker's shared surfaces can supply this contact.
        const body = road.parent();
        const surface =
          props.find((p) => p.body === body) ??
          (seat === undefined ? undefined : crossings[seat].find((p) => p.body === body));
        if (surface?.cold && !surface.coating)
          grip = Math.max(grip, coasting ? 0.012 : prop.iceGrip);
      }
    });
    return grip;
  }
  function jumpFromSupport(jumper: Prop, speed = jumper.jumpSpeed) {
    if (jumper.fixed || jumper.flying || jumper.body.linvel().y < -8) return;
    const sole = jumper.body.collider(0);
    const depth = jumper.body.translation().y + jumper.h / 2 - water;
    let grounded =
      jumper.waterRide && overWater(jumper.body.translation().x) && depth > 0 && depth < jumper.h;
    world.contactPairsWith(sole, (other) => {
      const hit = sole.contactCollider(other, 0.8);
      if (hit && hit.normal1.y >= walkable) grounded = true;
    });
    if (grounded) jumper.body.setLinvel({ x: jumper.body.linvel().x, y: -speed }, true);
    return grounded;
  }
  function launchCargo(pad: Prop, personal?: readonly Prop[]) {
    const angle = pad.body.rotation();
    const dx = Math.sin(angle),
      dy = -Math.cos(angle);
    const surface = pad.body.collider(0);
    for (const item of personal ?? props) {
      if (
        item === pad ||
        item.fixed ||
        item.flying ||
        (personal && (item.pickupOnly || objectLayer(pad) !== objectLayer(item))) ||
        racers.some((r) => r.cargo?.item === item)
      )
        continue;
      const hit = surface.contactCollider(item.body.collider(0), 0.8);
      if (!hit || hit.normal1.x * dx + hit.normal1.y * dy < 0.8) continue;
      const v = item.body.linvel();
      const target = pad.launchSpeed / Math.sqrt(Math.max(1, item.density));
      const change = target - (v.x * dx + v.y * dy);
      if (change > 0 && spendPart(pad, "launch")) {
        discharge(pad);
        item.body.setLinvel({ x: v.x + dx * change, y: v.y + dy * change }, true);
      }
    }
  }
  // Match Rapier's single-precision normals at the inclusive boundary.
  const walkable = Math.fround(Math.cos((42 * Math.PI) / 180));
  const innerRunner = new R.Capsule(10, 13);
  // The solver projects a runner's speed onto a contacted plane. Continually
  // restoring horizontal speed into a steep slope would feed that projection
  // every frame, even with the jump key released. Limit only inward steering.
  function blockWallDrive(body: R.RigidBody, mount?: Prop) {
    const v = body.linvel();
    if (!v.x) return;
    const shape = body.collider(0);
    const p = body.translation();
    const fall = Math.max(0, v.y + gravity * physicsStep);
    // Keep steering outside the solver's speculative contact band even
    // after a reversal. Otherwise each new impact can inject upward speed.
    const margin =
      world.integrationParameters.normalizedPredictionDistance * world.lengthUnit + 0.1;
    const reach = (Math.abs(v.x) + fall) * physicsStep + margin;
    let speed = Math.abs(v.x);
    const half = mount ? { x: mount.w / 2, y: mount.h / 2 } : { x: 14, y: 24 };
    world.collidersWithAabbIntersectingAabb(
      p,
      { x: half.x + reach, y: half.y + reach },
      (other) => {
        if (other.handle === shape.handle || other.isSensor() || !other.isEnabled()) return true;
        const groups = shape.collisionGroups(),
          theirs = other.collisionGroups();
        if (!((groups >>> 16) & theirs) || !((theirs >>> 16) & groups)) return true;
        // Query the real chassis. Only the runner capsule needs a one-pixel
        // inset to keep exact tangency from losing the contact normal.
        const contact = mount
          ? other.contactCollider(shape, reach)
          : other.contactShape(innerRunner, p, 0, reach + 1);
        if (!contact) return true;
        const { x, y } = contact.normal2;
        if (x * v.x <= 0 || y <= 0.00001) return true;
        // A rounded foot wrapping around a ledge can report a shallow
        // normal while still below the lip. Require a face under the foot.
        const edge = y >= walkable;
        if (edge) {
          if (mount) return true;
          if (p.y + 24 <= contact.point1.y + 0.1 || Math.abs(x) < 0.001) return true;
          const floor = other.castRayAndGetNormal(new R.Ray(p, { x: 0, y: 1 }), 40, true);
          if (floor && -floor.normal.y >= walkable) return true;
        }
        const allowed = Math.max(0, contact.distance - (mount ? 0 : 1) - margin) / physicsStep;
        // When sliding down, keep the downhill velocity the solver already
        // earned. Discarding it each tick would leave a runner hanging.
        const limit = (allowed - fall * y) / Math.abs(x);
        speed = Math.min(speed, edge ? Math.max(0, limit) : limit);
        return true;
      },
    );
    if (speed < Math.abs(v.x)) body.setLinvel({ x: Math.sign(v.x) * speed, y: v.y }, true);
  }
  function integrate(active: readonly R.RigidBody[]) {
    if (active.length) react(props, active);
    for (const body of active) blockWallDrive(body);
    for (const r of racers) {
      const item = r.mode?.item;
      if (item?.roadRide && !item.flying && r.mode?.kind !== "Climb" && !r.finished)
        blockWallDrive(item.body, item);
    }
    impact.step(world);
  }
  function advance() {
    for (const prop of props) if (prop.jumpSpeed) jumpFromSupport(prop);
    for (const prop of props) {
      if (prop.fishing && prop.lift && (!prop.needsPower || prop.energized)) {
        carry(prop);
        reel(prop);
      }
      if (prop.outputs.spin) {
        // Pinned arms push other bodies but keep their axle in place.
        if (prop.fixed) prop.body.setLinvel({ x: 0, y: 0 }, true);
        prop.body.setAngvel(prop.spin, true);
      }
      if (prop.launchSpeed) launchCargo(prop);
      if (prop.airflow) blow(prop);
      if (prop.conveyor && prop.friction) convey(prop);
    }
    platforms();
    integrate(hero.isFixed() ? [] : [hero]);
    return contacts();
  }
  const riverWater = new R.Cuboid(spanWidth / 2, land ? (riverbed - water) / 2 : 150);
  function wakeNearby(notices?: string[]) {
    // Newly awakened instruments start their own wave on the next step.
    if (!props.some((p) => p.sleeping)) return;
    const sources = props.filter((p) => p.noise > 0 || p.caffeinated);
    for (const sleeper of props) {
      if (!sleeper.sleeping) continue;
      const at = sleeper.body.translation();
      for (const source of sources) {
        const p = source.body.translation();
        const sip =
          source.caffeinated &&
          source.body.collider(0).contactCollider(sleeper.body.collider(0), 2);
        if (!sip && !audibleAt(source, p, at)) continue;
        // Reapply the race rules so a waking mount keeps its shared ride physics.
        const awake = racers.length
          ? coursePiece("awake", sleeper)
          : describeWord("awake", sleeper);
        if (awake && edit(sleeper, awake, undefined, undefined, "Wake")) {
          onWake?.(source, sleeper);
          notices?.push(source.word + " woke " + sleeper.word);
        }
        break;
      }
    }
  }
  type Motion = Pick<
    ReturnType<typeof runner>,
    "grace" | "launchCooldown" | "launchDrift" | "standing" | "dropping" | "facing" | "stride"
  >;
  function drive(
    hero: R.RigidBody,
    courier: R.Collider,
    playerGroups: number,
    { grace, launchCooldown, launchDrift, standing, dropping, facing, stride }: Motion,
    direction: number,
    jump: boolean,
    down: boolean,
    dropPressed: boolean,
    cargo = held(),
    sprint = false,
    cpuTyping = false,
    submerged = false,
  ): Motion & { grounded: boolean } {
    // Exit marks a support for pass-through before the next collision mask
    // update. A ray inside its body must not launch a departing climber.
    const queryGroups = racers.length ? playerGroups : undefined;
    const p = hero.translation(),
      v = hero.linvel();
    // A capsule has a 10 px half-segment and a 14 px lower cap.
    // A ray through its centre can hit a side or a buried obstacle too.
    // Test the normal and signed separation at the feet before collecting
    // any step, pad, coyote-time or jump credit from this collider.
    const floorHit = world.castRayAndGetNormal(
      new R.Ray(p, { x: 0, y: 1 }),
      30,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      playerGroups,
      undefined,
      hero,
      dropping === undefined ? undefined : (shape) => shape.parent()?.handle !== dropping,
    );
    const hit =
      floorHit &&
      !floorHit.collider.isSensor() &&
      -floorHit.normal.y >= walkable &&
      Math.abs((floorHit.timeOfImpact - 10) * -floorHit.normal.y - 14) <= 0.6
        ? floorHit
        : undefined;
    const underfoot = hit?.collider.parent()?.handle;
    const support =
      hit &&
      (props.find((o) => o.body.handle === underfoot) ??
        crossings[racers.findIndex((r) => r.body === hero)]?.find(
          (o) => o.body.handle === underfoot,
        ));
    // A bobbing hull may be rising faster than the foot contact tolerance.
    // Only count upward motion relative to it as a jump.
    // Solver impulses differ slightly across overlapping seats. Ignore
    // subpixel separation on a hull; a real jump clears it by several pixels.
    // While running uphill the capsule is rising relative to the world.
    // Test separation from the slope, and leave smooth grades to Rapier.
    const incline =
      land &&
      hit &&
      !support &&
      runs.find(
        (s) =>
          s.y !== s.endY &&
          p.x > s.x &&
          p.x < s.x + s.width &&
          Math.abs(p.y + hit.timeOfImpact - groundY(land, p.x)) < 1,
      );
    const grade = incline ? (incline.endY - incline.y) / incline.width : 0;
    const platform = support?.body.velocityAtPoint({ x: p.x, y: p.y + 24 });
    const landing = !!hit && v.y - (platform?.y ?? 0) - grade * v.x >= -10;
    standing = support && landing ? support : undefined;
    if (direction) facing = Math.sign(direction);
    const carryScale = cargo && pickupWeight(cargo) === "hard" ? hardCarrySpeed : 1;
    const pace = (support?.coating === "muddy" ? 100 : walkSpeed) * (sprint ? 1.5 : 1) * carryScale;
    // A step covers a short distance relative to the surface. Mud and
    // sprint change how long that takes, even halfway through a step.
    if (stride > 0) {
      direction ||= facing;
      stride = Math.max(0, stride - pace / walkSpeed);
    }
    const padAngle = support?.launchSpeed ? support.body.rotation() : 0;
    const pad =
      support &&
      (support.launchSpeed
        ? Math.cos(padAngle) > 0.45
        : (support.landform === "volcano" && support.burning) ||
          (support.bouncy && (!support.needsPower || support.energized)));
    grace = hit && landing ? 10 : Math.max(0, grace - 1);
    launchCooldown--;
    let vy = v.y;
    if (support && dropPressed && dropping !== support.body.handle && landing) {
      const at = support.body.translation();
      const tilt = support.body.rotation();
      const cos = Math.abs(Math.cos(tilt)),
        sin = Math.abs(Math.sin(tilt));
      const below = { x: p.x, y: at.y + (support.h * cos + support.w * sin) / 2 + 25 };
      const obstructed = world.intersectionWithShape(
        below,
        0,
        courier.shape,
        undefined,
        playerGroups,
        courier,
        support.body,
      );
      if (obstructed) {
        // Walk off a step resting on solid ground instead of embedding the player in it.
        const extent = (support.w * cos + support.h * sin) / 2;
        if (!direction) facing = Math.sign(p.x - at.x) || facing;
        const distance = extent + (at.x - p.x) * facing + 16;
        direction = facing;
        stride = Math.min(23, Math.ceil(distance / (walkSpeed * world.timestep)));
      } else {
        standing = undefined;
        dropping = support.body.handle;
        grace = stride = 0;
        vy = 160;
      }
    } else if (
      pad &&
      launchCooldown <= 0 &&
      landing &&
      spendPart(
        support,
        "launch",
        racers.find((r) => r.body === hero),
      )
    ) {
      vy = -(terrain.path ? 1100 : 785) * Math.cos(padAngle);
      launchDrift = 785 * Math.sin(padAngle);
      discharge(support);
      launchCooldown = 30;
      grace = 0;
    } else if (jump && landing && !stride) {
      // One absolute launch speed. Never stack a jump on the step solver.
      vy = submerged ? -recoverySpeed : -jumpSpeed;
      grace = 0;
    } else if (hit && down && landing && !stride) {
      // Descending a tread may move the feet down. Walking into a riser
      // never moves the capsule up, even if its top is close to our feet.
      const ahead = { x: p.x + facing * 26, y: p.y - 24 };
      const ledge = world.castRay(
        new R.Ray(ahead, { x: 0, y: 1 }),
        99,
        true,
        undefined,
        queryGroups,
        courier,
        undefined,
        (collider) => !hand || collider.parent()?.handle !== hand.handle,
      );
      const rise = ledge ? 48 - ledge.timeOfImpact : -100;
      if (rise < -1) {
        direction = facing;
        stride = 8;
        vy = Math.max(vy, 90);
      }
    } else if (down && !hit) vy = Math.max(vy, 300);
    const ride =
      support && landing && support.friction
        ? support.body.velocityAtPoint({ x: p.x, y: p.y + 24 }).x
        : 0;
    const surface =
      support?.conveyor &&
      !isEscalator(support) &&
      landing &&
      Math.cos(support.body.rotation()) > 0.8
        ? support.conveyor *
          Math.min(1, support.friction / 0.85) *
          Math.cos(support.body.rotation())
        : 0;
    const boost = (launchDrift * Math.max(0, launchCooldown)) / 30;
    const target = direction * pace + ride + surface + boost;
    // Preserve pendulum momentum when the stick returns to neutral.
    const link = cargo?.binding;
    const knot = link && anchorPosition(link.first);
    const swinging =
      !hit &&
      link &&
      knot &&
      link.first.body.isFixed() &&
      Math.hypot(p.x - knot.x, p.y - knot.y) >= link.length - 1;
    // A typing CPU stands still relative to its support, even on ice.
    const vx = cpuTyping
      ? ride + surface
      : swinging
        ? Math.max(-2 * pace, Math.min(2 * pace, v.x + direction * pace * 0.035))
        : support?.friction === 0
          ? v.x + (target - v.x) * 0.012
          : target;
    hero.setLinvel({ x: vx, y: vy }, true);
    // Drive both sides of the grip so inertia doesn't add a second speed penalty.
    if (cargo) cargo.body.setLinvel({ x: vx, y: vy }, true);
    // Snap down short stairs after the leading edge clears the previous tread.
    if (down && !hit && !cargo && v.y >= 0 && dropping === undefined) {
      const floor = world.castShape(
        p,
        0,
        { x: 0, y: 1 },
        courier.shape,
        0,
        42,
        true,
        undefined,
        playerGroups,
        courier,
      );
      if (floor && floor.time_of_impact > 0)
        hero.setTranslation({ x: p.x, y: p.y + floor.time_of_impact }, true);
    }
    return {
      grace,
      launchCooldown,
      launchDrift,
      standing,
      dropping,
      facing,
      stride,
      grounded: !!hit && landing,
    };
  }
  let staging = false;
  function stageRace() {
    staging = true;
    const direction = Math.sign(openingGoal().x - start.x) || 1;
    racers.forEach((r, i) => {
      r.facing = direction;
      // Show the grid during building. At the gun every seat shares the same origin.
      const inset = 20 + 26 * i;
      const x =
        start.x < midstream
          ? Math.max(bounds.left, Math.min(0, start.x - 135)) + inset
          : Math.min(bounds.right, Math.max(1000, start.x + 116)) - inset;
      r.body.setTranslation(
        land ? { x: start.x + (i - 2.5) * 52, y: start.y } : { x, y: bank - 26 },
        true,
      );
    });
    world.propagateModifiedBodyPositionsToColliders();
  }
  function lineUp() {
    if (racers.length) return;
    start = terrain.start;
    flag = terrain.flag;
    for (let i = 0; i < 6; i++) {
      const body =
        i === 0
          ? hero
          : world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true));
      if (i) world.createCollider(courierShape(), body);
      racers.push(runner(body, i));
    }
    stageRace();
  }
  function setSandboxSeat(index: number, active: boolean) {
    const racer = racers[index];
    if (!sandbox || !racer || racer.body.isEnabled() === active) return;
    const { body } = racer;
    if (!active) {
      leaveMode(racer);
      releaseCargo(racer);
      // Keep placed items and their wire IDs. A replacement player gets a
      // fresh inventory, movement state and build count in the same seat.
      for (const item of buildsBySeat[index]) item.creator = undefined;
      buildsBySeat[index].length = 0;
      body.setLinvel({ x: 0, y: 0 }, true);
      body.setEnabled(false);
      Object.assign(racer, runner(body, index), { finished: true });
      return;
    }
    // A build may have covered the original spawn since the room opened.
    // Find clear footing nearby. Players may share the same starting point.
    const shape = racer.shape.shape;
    let spawn = start;
    while (
      spawn.y > skyTop + 72 &&
      world.intersectionWithShape(spawn, 0, shape, undefined, terrainGroups, racer.shape)
    )
      spawn = { x: spawn.x, y: spawn.y - 48 };
    body.setEnabled(true);
    body.setTranslation(spawn, true);
    racer.spawn = { ...spawn };
    racer.finished = false;
    world.propagateModifiedBodyPositionsToColliders();
  }
  let requireSwitch = false;
  let snackGoal = 0;
  const isCollectible = (item: Prop) =>
    !sandbox &&
    item.creator === undefined &&
    item.fixed &&
    item.pickupOnly &&
    (item.edible || item.drinkable || !!item.lootContainer || !!item.lootKind);
  function snackCount(r?: Racer) {
    let count = 0;
    for (const item of props) if (isCollectible(item) && (!r || r.snacks.has(item))) count++;
    return count;
  }
  function nextCollectible(at: Point, r?: Racer) {
    if (!snackGoal || (r && snackCount(r) >= snackGoal)) return;
    const item = nearestItem(
      at,
      props.filter((item) => isCollectible(item) && !r?.snacks.has(item)),
    );
    return item && approach(at, item, r);
  }
  function hasKey(r: Racer, gate: Prop) {
    for (const item of r.usedPickups)
      if (keyFits(gate, item) || item.rewards?.some((key) => keyFits(gate, key))) return true;
    return false;
  }
  function nearestDevice(at: Point, r?: Racer) {
    const item = nearestItem(at, raceDevices(r ? racers.indexOf(r) : 0));
    return item && approach(at, item, r);
  }
  // Work backwards through locked containers, one lock at a time. Prefer
  // the fewest opens, then distance. A key locked inside its own safe
  // (including a cycle through other safes) is not an available pickup.
  function keySource(at: Point, item: Prop, r?: Racer) {
    const seen = new Set([item]);
    // During countdown a personal key can be waiting beside its owner.
    // Avoid suggesting another build before they collect it.
    const personal = r && crossings[racers.indexOf(r)].filter((p) => p.keyType);
    const sources = personal?.length ? [...props, ...personal] : props;
    let locks = [item];
    while (locks.length) {
      const pending: Prop[] = [];
      const ready: Prop[] = [];
      for (const source of sources) {
        if (seen.has(source) || r?.usedPickups.has(source)) continue;
        if (
          !locks.some(
            (lock) => keyFits(lock, source) || source.rewards?.some((key) => keyFits(lock, key)),
          )
        )
          continue;
        seen.add(source);
        if (source.locked && !(r && hasKey(r, source))) pending.push(source);
        else ready.push(source);
      }
      if (ready.length) return nearestItem(at, ready);
      locks = pending;
    }
  }
  function approach(at: Point, item: Prop, r?: Racer) {
    const needsKey = item.locked && (!r || !hasKey(r, item));
    const key = needsKey && keySource(at, item, r);
    return {
      ...(key || item).body.translation(),
      plate: item.courseControl === "plate",
      buildKey: needsKey && !key ? item : undefined,
    };
  }
  function nearestItem(at: Point, items: Prop[]) {
    let nearest: Prop | undefined;
    let best = Infinity;
    for (const device of items) {
      const pos = device.body.translation();
      const distance = Math.hypot(pos.x - at.x, pos.y - at.y);
      if (distance < best) {
        nearest = device;
        best = distance;
      }
    }
    return nearest;
  }
  function openingGoal() {
    return (
      (requireSwitch ? nearestDevice(start) : undefined) ??
      nextCollectible(start) ??
      pickup() ??
      finishPoint()
    );
  }
  // An explicit paint color selects a circuit. Unpainted controls share
  // the default circuit regardless of the artwork's built-in color.
  function controls(control: Idea, machine: Idea) {
    return (
      machine.linked &&
      !!control.courseControl &&
      matchingColor(machine, control, machine.doorway ? machine.lockTint : machine.motorTint)
    );
  }
  function remotelyControlled(machine: Prop) {
    return machine.linked && props.some((control) => controls(control, machine));
  }
  function poweredByControl(machine: Prop) {
    const active = props.some((control) => controls(control, machine) && !control.switchedOff);
    // Restore the default only when the last matching control is off.
    return machine.normallyOn || (machine.doorway && machine.normallyOpen) ? !active : active;
  }
  function syncMachines(sound = true) {
    for (const machine of props) {
      if (!remotelyControlled(machine)) continue;
      const shouldStop = !poweredByControl(machine);
      if (machine.switchedOff === shouldStop || !toggleDevice(machine, true)) continue;
      if (sound && machine.noise) onWhistle?.(machine);
    }
  }
  // After GO, resolve each maker-issued switch on the current seat's
  // layer. Personal builds never satisfy the maker's switch goal.
  function raceDevices(seat = 0) {
    if (sandbox) return [];
    const devices = sharedDevices().filter((item) => item.creator === undefined);
    for (const item of crossings[seat] ?? [])
      if (item.issuedFrom && item.trigger === "device") devices.push(item);
    return devices;
  }
  function sharedDevices() {
    return props.filter(
      (p) =>
        !!p.courseControl ||
        (p.trigger === "device" &&
          !remotelyControlled(p) &&
          (p.doorway ||
            p.art === "hearth" ||
            p.switchedOff ||
            // Keep the secondary switch available in both states, including
            // lights and heaters whose outputs vanish when switched off.
            p.climbPath ||
            p.noise ||
            p.bouncy ||
            p.launchSpeed ||
            p.conveyor ||
            p.airflow ||
            p.magnetic)),
    );
  }
  // Resolve a shared switch once from the inputs for this tick, before anyone moves.
  // Equal-distance targets use placement order. Other couriers never obstruct reach.
  function switchDevices(activated: readonly (Prop | undefined)[]) {
    const devices = sharedDevices();
    const requests = new Map<Prop, number[]>();
    activated.forEach((item, i) => {
      if (
        !item ||
        !devices.includes(item) ||
        !canPress(item, racers[i]) ||
        (item.locked && !hasKey(racers[i], item))
      )
        return;
      const users = requests.get(item) ?? [];
      users.push(i + 1);
      requests.set(item, users);
    });
    const events = [];
    for (const [device, users] of requests) {
      if (!toggleDevice(device, false, racers[users[0] - 1])) continue;
      if (device.usedParts?.includes("switch")) users.splice(1);
      if (device.creator === undefined) for (const seat of users) racers[seat - 1].switched = true;
      events.push({ device, users });
    }
    return events;
  }
  // Resolve actual top contacts after the physics step, including the
  // landing tick. A new arrival earns credit even on an occupied plate.
  function weighPlates() {
    let changed = false;
    for (const plate of props) {
      if (plate.courseControl !== "plate") continue;
      const surface = plate.body.collider(0);
      const layer = objectLayer(plate);
      let loads = 0;
      world.contactPairsWith(surface, (other) => {
        const hit = surface.contactCollider(other, 0.8);
        if (!hit || hit.normal1.y > -0.75) return;
        const body = other.parent();
        if (!body || body.isFixed() || body.linvel().y < -10) return;
        const racer = racers.find((r) =>
          r.mode ? r.mode.kind !== "Climb" && r.mode.item.body === body : r.body === body,
        );
        if (racer) {
          if (racer.finished || racer.layer !== layer) return;
          racer.switched = true;
        } else if (!props.some((item) => item.body === body && objectLayer(item) === layer)) {
          // Private cargo cannot hold a shared checkpoint on for rivals.
          return;
        }
        loads++;
      });
      if (plate.switchedOff !== !loads) changed = true;
      plate.readingCount = loads;
      plate.switchedOff = !loads;
      plate.powerSource = loads > 0;
    }
    if (changed) syncMachines();
  }
  type Racer = ReturnType<typeof runner>;
  // A free hull needs enough displacement for the whole group. A runner
  // picking it up should only have to lift the item's own mass.
  function supportPassengers(item: Prop) {
    if (!item.waterRide) return;
    const passengers = racers.reduce((sum, r) => sum + r.shape.mass(), 0);
    const hull = item.body.collider(0);
    const capacity = passengers * (item.heavy ? 4 : 1);
    if (hull.mass() < capacity) hull.setMass(capacity);
  }
  function prepareSharedItem(item: Prop) {
    supportPassengers(item);
    // Only the ground floor opens. Sandbox buildings need the same roof
    // collider as gates placed before the start of an ordinary race.
    if (item.gateHeight) {
      world.createCollider(
        R.ColliderDesc.cuboid(item.w / 2, (item.h - item.gateHeight) / 2)
          .setTranslation(0, -item.gateHeight / 2)
          .setFriction(item.friction)
          .setEnabled(item.passage),
        item.body,
      );
    }
  }
  // Shared items retain their numbers. Personal items follow in build order.
  function carryables(seat: number, shared = props) {
    return [...shared, ...crossings[seat]].filter((item) => pickupWeight(item) !== "impossible");
  }
  function releaseCargo(r: Racer) {
    if (!r.cargo) return;
    const { item, joint } = r.cargo;
    if (!item.binding?.first.body.isFixed()) untie(world, item);
    world.removeImpulseJoint(world.getImpulseJoint(joint), true);
    r.cargo = undefined;
    // Private loads never receive shared passenger ballast or affect rival contacts.
    if (crossings[racers.indexOf(r)].includes(item)) return;
    supportPassengers(item);
    // A runner overlapping a released piece passes through until clear.
    for (const other of racers) {
      if (!other.finished && other.shape.contactCollider(item.body.collider(0), 0))
        other.dropping = item.body.handle;
    }
  }
  function attachEnd(source: Prop, end: Parameters<typeof tie>[2], r: Racer) {
    const part = source.binding ? "second" : "first";
    if (
      !permitted(source, r) ||
      !available(source, part) ||
      !tie(world, source, end, () => releaseCargo(r))
    )
      return false;
    return spendPart(source, part, r);
  }
  function fastener(r: Racer) {
    const source = r.cargo?.item;
    return !r.mode && source && source.attachmentPoint !== "Held" ? source : undefined;
  }
  function tieDistance(r: Racer, source: Prop, target: Prop) {
    if (
      objectLayer(target) !== r.layer ||
      (wraps(source, target) &&
        (target.doorway ||
          target.trigger ||
          target.linked ||
          target === flagCarrier ||
          target === parcelCarrier ||
          target === requiredCargo))
    )
      return Infinity;
    if (
      !requiredEnds(source, target) ||
      !canOperate(target, r) ||
      racers.some((other) => other.cargo?.item === target || other.mode?.item === target)
    )
      return Infinity;
    return reachDistance(target, r.shape, r.body, source.body);
  }
  // Aim within one rope length on the facing cliff. The actual shot can
  // strike an intervening collider before reaching this point.
  function cliffAim(p: Point, facing: number) {
    if (!land) return;
    let nearest = 360,
      aim: Point | undefined;
    for (let i = 1; i < land.ground.length; i++) {
      const a = land.ground[i - 1],
        b = land.ground[i];
      const dx = (b.x - p.x) * facing;
      if (a.x !== b.x || dx <= 0 || dx >= nearest || Math.sign(a.y - b.y) !== facing) continue;
      const y = Math.max(Math.min(a.y, b.y) + 6, p.y - Math.sqrt(500 ** 2 - dx ** 2));
      if (y > p.y - 70 || y >= Math.max(a.y, b.y)) continue;
      aim = { x: b.x + facing, y };
      nearest = dx;
    }
    return aim;
  }
  function castCliff(r: Racer, from: Point, to: Point): Line["hit"] {
    const ray = new R.Ray(from, { x: to.x - from.x, y: to.y - from.y });
    const hit = world.castRay(
      ray,
      1,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      r.shape.collisionGroups(),
      r.shape,
      undefined,
      (c) => !canopies.includes(c),
    );
    if (!hit) return;
    const parent = hit.collider.parent();
    const item = parent
      ? [...props, ...crossings[racers.indexOf(r)]].find((o) => o.body.handle === parent.handle)
      : undefined;
    const point = ray.pointAt(hit.timeOfImpact);
    return { point, top: point, item, collider: hit.collider };
  }
  function groundContact(r: Racer, source: Prop) {
    if (source.attachmentPoint !== "Multiple") return;
    const p = r.body.translation();
    if (!planted(r, p)) return;
    // Put the knot exactly on the gradient under the capsule.
    const at = { x: p.x, y: land ? groundY(land, p.x) : Math.round(p.y + 24) };
    if (source.binding) {
      const start = anchorPosition(source.binding.first);
      const distance = Math.hypot(start.x - at.x, start.y - at.y);
      if (distance < 24 || distance > source.binding.length) return;
    }
    return at;
  }
  function resolveGrabs(
    inputs: readonly { take: boolean }[],
    activated: readonly (Prop | undefined)[],
  ) {
    const requests = new Map<Prop, { seat: number; distance: number }[]>();
    const notices: string[] = [];
    racers.forEach((r, i) => {
      if (!inputs[i].take || r.finished || r.mode) return;
      if (r.cargo) {
        notices.push("P" + (i + 1) + " dropped " + r.cargo.item.name);
        releaseCargo(r);
      } else if (r.nearby && permitted(r.nearby, r)) {
        const list = requests.get(r.nearby) ?? [];
        list.push({ seat: i, distance: reachDistance(r.nearby, r.shape, r.body) });
        requests.set(r.nearby, list);
      }
    });
    for (const [item, list] of requests) {
      // Shared climbing wins a simultaneous grab, regardless of seat order.
      if (activated.includes(item) && modeFor(item) === "Climb") {
        notices.push("Wait until everyone steps off " + item.name + " to grab it.");
        continue;
      }
      list.sort((a, b) => a.distance - b.distance);
      const { seat, distance } = list[0];
      if (!Number.isFinite(distance)) continue;
      if (list.length > 1 && list[1].distance - distance < 0.001) {
        notices.push("Tied reach for " + item.name + ". Move closer and grab again.");
        continue;
      }
      const r = racers[seat];
      const grip = attachToRunner(item, r.body, r.shape, r.facing);
      if (!grip) {
        notices.push("P" + (seat + 1) + " needs room to lift");
        continue;
      }
      if (item.waterRide) item.body.collider(0).setDensity(item.density);
      r.cargo = { item, joint: grip.joint, offset: grip.offset };
      notices.push("P" + (seat + 1) + " took " + item.name);
    }
    return notices;
  }
  function cycle(options: Prop[], current?: Prop, step = 1) {
    if (options.length < 2 || !current) return current;
    return options[(options.indexOf(current) + options.length + step) % options.length];
  }
  function cableProgress(item: Prop, x: number) {
    return Math.min(1, Math.max(0, 0.5 + (x - item.body.translation().x) / (item.w - 40)));
  }
  function cableClear(r: Racer, item: Prop, progress: number) {
    const offset = cablePoint(item, progress);
    const at = item.body.translation();
    return !world.intersectionWithShape(
      { x: at.x + offset.x, y: at.y + offset.y },
      0,
      r.shape.shape,
      undefined,
      r.groups,
      r.shape,
      item.body,
    );
  }
  // Manual choices stick to the object. Otherwise use nearest, breaking ties
  // by placement order, and keep that order for cycling while runners move.
  function findTargets(r: Racer, candidates: Prop[], options: Prop[], chosen?: Prop) {
    options.length = 0;
    let nearest: Prop | undefined;
    let distance = Infinity;
    for (const item of candidates) {
      if (!props.includes(item) && !crossings[racers.indexOf(r)].includes(item)) continue;
      // Filter the offered actions, preserving shared cargo numbers for every seat.
      if (!permitted(item, r)) continue;
      if (
        item.binding?.complete ||
        item.bound ||
        (!item.fixed &&
          options === r.cargoOptions &&
          racers.some((other) => other.cargo?.item.binding?.first.item === item)) ||
        objectLayer(item) !== r.layer
      )
        continue;
      // A climber overlaps the ladder. Keep every other obstacle in the ray.
      let d = reachDistance(item, r.shape, r.body, r.mode?.item.body);
      // A long vehicle can touch the gate before its driver is in arm's reach.
      if (!Number.isFinite(d) && item.doorway && r.mode && r.mode.kind !== "Climb") {
        const bumper = r.mode.item.body.collider(0);
        d = bumper.contactCollider(item.body.collider(0), 2)?.distance ?? Infinity;
      }
      if (!Number.isFinite(d)) continue;
      if (
        item.climbPath === "cable" &&
        !cableClear(r, item, cableProgress(item, r.body.translation().x))
      )
        continue;
      options.push(item);
      if (d < distance) {
        distance = d;
        nearest = item;
      }
    }
    return chosen && options.includes(chosen) ? chosen : nearest;
  }
  function* switchReturns(item: Prop) {
    const left = start.x < midstream;
    const floor = bank - item.h / 2 - 1;
    // Keep the usual landing spots for courses on the original banks.
    if (terrain.generation < 9 && start.x >= 0 && start.x <= 1000) {
      for (const inset of [235, 70, 155, 285]) yield { x: left ? inset : 1000 - inset, y: floor };
    }
    // A single plank can cover every spot. Search beside the actual spawn
    // on either bank, lifting above low obstacles so gravity can settle it.
    const min = (left ? bounds.left : terrain.far) + item.w / 2;
    const max = (left ? terrain.near : bounds.right) - item.w / 2;
    const towardWater = left ? 1 : -1;
    for (let distance = item.w / 2 + 18; distance <= max - min + item.w; distance += 24) {
      for (let y = floor; y >= item.h / 2; y -= 24) {
        for (const x of [start.x - towardWater * distance, start.x + towardWater * distance]) {
          if (x >= min && x <= max) yield { x, y };
        }
      }
    }
  }
  function sharedMotion(values: Point[]) {
    if (values.every((v) => v.x === values[0].x && v.y === values[0].y)) return;
    return {
      x: values.reduce((sum, v) => sum + v.x, 0) / values.length,
      y: values.reduce((sum, v) => sum + v.y, 0) / values.length,
    };
  }
  // The solver applies contacts sequentially. Overlapping runners pushing
  // the same loose object can otherwise finish several ticks apart by seat.
  function integrateRace(stopped: readonly Racer[]) {
    const active = racers.filter((r) => !r.finished);
    const groups: {
      crossing?: string;
      p: Point;
      v: Point;
      dropping?: number;
      bodies: R.RigidBody[];
    }[] = [];
    for (const r of active) {
      if (stopped.includes(r)) continue; // A locked runner cannot share a free runner's impulse.
      if (r.cargo || r.mode) continue; // A grip adds an independent joint.
      const p = r.body.translation(),
        v = r.body.linvel();
      const crossing = [
        r.layer,
        r.ascending,
        r.descending,
        r.dropShelf,
        ...crossings[racers.indexOf(r)].map((p) => p.body.handle),
      ].join("/");
      const same = groups.find(
        (g) =>
          g.crossing === crossing &&
          g.p.x === p.x &&
          g.p.y === p.y &&
          g.v.x === v.x &&
          g.v.y === v.y &&
          g.dropping === r.dropping,
      );
      if (same) same.bodies.push(r.body);
      else groups.push({ crossing, p, v, dropping: r.dropping, bodies: [r.body] });
    }
    // Keep contact impulses from sliding a typing CPU along a bank.
    for (const r of stopped) {
      r.body.setLinvel({ x: 0, y: r.body.linvel().y }, true);
      r.body.setEnabledTranslations(false, true, true);
    }
    integrate(active.map((r) => r.body));
    for (const r of stopped) r.body.setEnabledTranslations(true, true, true);
    let moved = false;
    for (const { bodies } of groups) {
      if (bodies.length < 2) continue;
      // Equal masses share the net impulse. Keep all six contacts on the
      // object and sample pickups and finishes separately after correction.
      const p = sharedMotion(bodies.map((b) => b.translation()));
      const v = sharedMotion(bodies.map((b) => b.linvel()));
      for (const body of bodies) {
        if (p) body.setTranslation(p, true);
        if (v) body.setLinvel(v, true);
      }
      if (p) moved = true;
    }
    if (moved) world.propagateModifiedBodyPositionsToColliders();
  }
  // Keep the same grip joint while cargo travels inside the chassis.
  // Its collider stays inactive until both driver and load can step out.
  function cargoBay(mode: Mode) {
    const center = mode.item.body.translation();
    return { x: center.x - mode.side * mode.item.w * 0.18, y: center.y };
  }
  function moveGrip(r: Racer, at: Point, load: Point) {
    const cargo = r.cargo!;
    const offset = { x: load.x - at.x, y: load.y - at.y };
    if (Math.abs(offset.x - cargo.offset.x) + Math.abs(offset.y - cargo.offset.y) > 0.001) {
      cargo.offset = offset;
      world.getImpulseJoint(cargo.joint).setAnchor1(offset);
    }
    cargo.item.body.setTranslation(load, true);
    cargo.item.body.setLinvel({ x: 0, y: 0 }, true);
    cargo.item.body.setAngvel(0, true);
  }
  function leaveMode(r: Racer, manual = false) {
    if (!r.mode) return;
    const { kind, item, side, progress } = r.mode;
    if (kind !== "Climb") {
      const center = item.body.translation();
      // Prefer dry land alongside a docked hull. Otherwise try the
      // trailing door, far door and roof, checking clearance at each.
      const exits = [-side, side, 0].map((exit) => ({
        x: center.x + exit * (item.w / 2 + 17),
        y: center.y + (exit ? item.h / 2 - 25 : -item.h / 2 - 25),
      }));
      // A long chassis can span the edge even after its wheels land.
      // Check the dry door and roof before stepping back into the river.
      if (item.waterRide && item.roadRide && center.y + item.h / 2 <= bank + 1) {
        const overWater = ({ x }: Point) => {
          const { left, right } = channel(x);
          return Number(x > left && x < right);
        };
        exits.sort((a, b) => overWater(a) - overWater(b));
      }
      const dock = dockedBank(item);
      if (dock !== undefined)
        exits.unshift({
          x: dock + (dock === terrain.far || dock === creek?.right ? 17 : -17),
          y: bank - 25,
        });
      let clear = false;
      for (const pos of exits) {
        if (sweep && r.rested - (pos.y + 24) > ascent) continue;
        if (pos.x < bounds.left + 14 || pos.x > bounds.right - 14 || pos.y < skyTop + 24) continue;
        if (
          !world.intersectionWithShape(
            pos,
            0,
            r.shape.shape,
            undefined,
            terrainGroups,
            r.shape,
            item.body,
          )
        ) {
          if (r.cargo) {
            const box = r.cargo.item;
            const outward = Math.sign(pos.x - center.x) || -side;
            const load = {
              x: pos.x + outward * (19 + box.w / 2),
              y: pos.y + Math.min(-4, 5 - box.h / 2),
            };
            if (!freightClear(r, r.mode, load)) continue;
            moveGrip(r, pos, load);
          }
          r.body.setTranslation(pos, true);
          clear = true;
          break;
        }
      }
      if (!clear && r.cargo) {
        if (manual) return false;
        releaseCargo(r);
      }
      if (item.flying) {
        // A translation lock prevents new acceleration but preserves
        // velocity. Stop the last steering input before resuming hover.
        item.body.setLinvel({ x: 0, y: 0 }, true);
        item.body.setEnabledTranslations(true, false, true);
        item.body.setGravityScale(1, true);
      }
    }
    r.mode = undefined;
    r.jumpBuffer = 0;
    r.shape.setCollisionGroups(r.groups);
    r.body.setLinvel({ x: 0, y: 0 }, true);
    // Mid-climb release lets gravity take over. The runner can step off
    // the top normally, or pass through the rungs until clear.
    if (kind !== "Climb" || progress < 1) r.dropping = item.body.handle;
    return true;
  }

  // The grip travels outside the rail. Check its whole path, including
  // the horizontal step onto the platform, before moving either body.
  function freightClear(r: Racer, mode: Mode, destination?: Point) {
    if (!r.cargo || !mode.loadSide) return true;
    const { item, offset } = r.cargo;
    const at = modePosition(mode),
      from = item.body.translation();
    const goal = destination ?? { x: at.x + offset.x, y: at.y + offset.y };
    const delta = { x: goal.x - from.x, y: goal.y - from.y };
    if (
      goal.y - item.h / 2 < skyTop ||
      goal.x - item.w / 2 < bounds.left ||
      goal.x + item.w / 2 > bounds.right
    )
      return false;
    if (Math.abs(delta.x) + Math.abs(delta.y) < 0.001) return true;
    const privateItems = crossings[racers.indexOf(r)];
    const personal = privateItems.includes(item);
    return !world.castShape(
      from,
      0,
      delta,
      geometry(item, 0.3),
      0,
      1,
      false,
      undefined,
      undefined,
      r.shape,
      item.body,
      (shape) => {
        const body = shape.parent();
        if (!body) return delta.y > 0 || !(shelves.includes(shape) || decks.includes(shape));
        if (body === mode.item.body) return false;
        const other =
          props.find((p) => p.body === body) ??
          (personal ? privateItems.find((p) => p.body === body) : undefined);
        if (!other || other.pickupOnly || other.passage || objectLayer(other) !== r.layer)
          return false;
        if (
          other.oneWay &&
          (delta.y <= 0 || from.y + item.h / 2 > body.translation().y - other.h / 2 + 1)
        )
          return false;
        return !racers.some((player) => player.cargo?.item === other);
      },
    );
  }
  // Assign an unowned course cycle only after tie and boarding checks succeed.
  const cycleOwners = new WeakMap<Prop, Racer>();
  function owns(item: Prop, racer: Racer) {
    const record = creations.get(item);
    return !!record && record.seat === item.creator && racers[record.seat] === racer;
  }

  function canOperate(item: Prop, racer: Racer) {
    if (!permitted(item, racer)) return false;
    if (
      modeFor(item) === "Climb" &&
      !item.liftRate &&
      item.climbPath !== "steps" &&
      item.climbPath !== "cable"
    )
      return false;
    if (
      land &&
      (item.fieldTool ||
        item.climbingChalk ||
        rigs.includes(item.name) ||
        modeFor(item) === "Climb")
    )
      return owns(item, racer);
    if (sandbox) return true;
    if (item.pickupOnly && (item.fieldTool || rigs.includes(item.name)))
      return item.creator === undefined || racers[item.creator] === racer;
    if (!cycleChassis(item, item.useKey)) return true;
    const owner = item.creator === undefined ? cycleOwners.get(item) : racers[item.creator];
    return !owner || owner === racer;
  }

  function activateModes(
    inputs: readonly { use: boolean; requestedDevice?: Prop }[],
    notices: string[],
    switches: readonly (Prop | undefined)[],
  ) {
    const requests = new Map<Prop, { r: Racer; distance: number }[]>();
    racers.forEach((r, i) => {
      if (!inputs[i].use || r.finished || r.tether) return;
      if (r.mode) {
        if (inputs[i].requestedDevice && inputs[i].requestedDevice !== r.mode.item) return;
        const name = r.mode.item.name;
        notices.push(
          "P" + (i + 1) + (leaveMode(r, true) ? " left " + name : " needs room to unload."),
        );
        return;
      }
      const item = r.target;
      // An Open press cannot also board the lift it just exposed.
      if (
        item &&
        !item.fixed &&
        racers.some((other) => other.cargo?.item.binding?.first.item === item)
      )
        return;
      if (
        !item ||
        !canOperate(item, r) ||
        item.stalled ||
        item === r.cargo?.item ||
        (item.doorway && switches[i] === item)
      )
        return;
      const kind = modeFor(item);
      if (!kind || !available(item, "board")) return;
      const distance = reachDistance(item, r.shape, r.body);
      if (!Number.isFinite(distance)) return;
      const list = requests.get(item) ?? [];
      list.push({ r, distance });
      requests.set(item, list);
    });
    for (const [item, list] of requests) {
      const kind = modeFor(item)!;
      if (kind !== "Climb") {
        if (racers.some((r) => r.mode?.item === item)) continue;
        list.sort((a, b) => a.distance - b.distance);
        if (list.length > 1 && list[1].distance - list[0].distance < 0.001) {
          notices.push(
            kind === "Ride"
              ? "Tied for the ride. Move closer and try again."
              : "Tied for the driver's seat. Move closer and try again.",
          );
          continue;
        }
        list.length = 1;
      }
      if (item.liftRate) {
        // One car per shaft. Empty calls run to completion too. If both
        // ends call an unused lift together, start at the lower landing.
        if (busy(item)) continue;
        const bottom = item.body.translation().y + item.h / 2;
        const lowest = Math.max(...list.map(({ r }) => r.body.translation().y + 24));
        const from = Math.max(0, Math.min(1, (bottom - lowest) / item.h));
        item.trip ??= { progress: from, direction: 0 };
      }
      for (const { r } of list) {
        if (
          item.trip &&
          Math.abs(
            modePosition({ item, kind, progress: item.trip.progress, side: 1 }).y -
              r.body.translation().y,
          ) > actionReach
        ) {
          if (!racers.some((other) => other.mode?.item === item)) {
            item.trip.direction = item.trip.progress >= 0.5 ? -1 : 1;
            notices.push("Lift called. Board when it arrives.");
          }
          continue;
        }
        if (!item.freight) releaseCargo(r);
        const pos = r.body.translation(),
          center = item.body.translation();
        const side =
          kind !== "Climb" ? Math.sign(item.speed) || r.facing : Math.sign(pos.x - center.x) || -1;
        // Board the cable directly overhead, including after a midair release.
        const along =
          item.climbPath === "cable"
            ? cableProgress(item, pos.x)
            : (center.y + item.h / 2 - pos.y - 24) / item.h;
        const progress = item.trip?.progress ?? Math.min(1, Math.max(0, along));
        const boarding: Mode = { item, kind, progress, side };
        if (r.cargo) {
          boarding.loadSide = Math.sign(r.cargo.offset.x);
          const load = r.cargo.item;
          if (kind !== "Climb" && (load.w > item.w * 0.64 || load.h > item.h)) {
            notices.push("P" + (racers.indexOf(r) + 1) + " needs a smaller load.");
            continue;
          }
          if (!freightClear(r, boarding, kind === "Climb" ? undefined : cargoBay(boarding))) {
            notices.push("P" + (racers.indexOf(r) + 1) + " needs room for cargo.");
            continue;
          }
        }
        if (!spendPart(item, "board", r)) continue;
        if (cycleChassis(item, item.useKey)) cycleOwners.set(item, r);
        if (land && kind === "Climb") boardedAt.set(boarding, progress);
        r.mode = boarding;
        if (item.trip) item.trip.direction = progress >= 0.5 ? -1 : 1;
        r.jumpBuffer = 0;
        r.standing = undefined;
        r.grace = r.stride = r.launchCooldown = r.liftTicks = 0;
        r.dropping = undefined;
        r.shape.setCollisionGroups(0);
        if (kind !== "Climb" && item.flying) {
          item.body.setEnabledTranslations(true, true, true);
          item.body.setGravityScale(0, true);
        }
        notices.push(
          "P" +
            (racers.indexOf(r) + 1) +
            (kind === "Drive"
              ? " driving "
              : kind === "Ride" || item.liftRate || item.climbPath === "cable"
                ? " riding "
                : " climbing ") +
            item.name,
        );
      }
    }
  }

  // Use the same wheel clearance as the contact mask above.
  function stepOntoRoad(mount: Prop, pieces: Prop[], shared = false) {
    const v = mount.body.linvel();
    // The low bridge entrance is for rolling wheels only. At the apex
    // vertical speed can be zero, so require a separate supporting face.
    if (!v.x || v.y < -8 || v.y > 10) return;
    const at = mount.body.translation();
    for (const road of pieces) {
      if (road.pickupOnly || road.passage || !road.fixed) continue;
      const layer = objectLayer(road);
      if ((shared && !sharedDeck(road, layer)) || layer !== objectLayer(mount)) continue;
      const p = road.body.translation();
      const rise = at.y + mount.h / 2 - roadHeight(road, p, mount);
      const distance = (p.x - at.x) * Math.sign(v.x) - (road.w + mount.w) / 2;
      if (
        rise > 0.8 &&
        rise <= wheelStep(road) &&
        distance >= -0.5 &&
        distance <= Math.abs(v.x) * physicsStep + 0.5
      ) {
        const chassis = mount.body.collider(0);
        let supported = false;
        world.contactPairsWith(chassis, (surface) => {
          if (surface.parent() === road.body || surface.isSensor()) return;
          const hit = chassis.contactCollider(surface, 0.6);
          if (hit && hit.normal1.y >= walkable) supported = true;
        });
        if (!supported) continue;
        mount.body.setTranslation({ x: at.x, y: at.y - rise - 0.5 }, true);
        break;
      }
    }
  }
  // Share the dry landing target between the rider hint and Exit.
  function dockedBank(item: Prop) {
    if (!item.waterRide) return;
    const { x, y } = item.body.translation();
    const { left, right } = channel(x);
    if (y < lip || x <= left || x >= right) return;
    if (Math.abs(x + item.w / 2 - right) <= 12) return right;
    if (Math.abs(x - item.w / 2 - left) <= 12) return left;
  }
  // Preserve the normal flight ceiling for small craft, but always let the
  // feet of a tall mount clear the highest deck before the pilot descends.
  const approachY = land ? land.top + 80 : terrain.ledges[terrain.ledges.length - 1].y - 12;
  function steer(item: Prop, horizontal: number, vertical: number, seat: number) {
    const v = item.body.linvel();
    const pace = Math.abs(item.driverSpeed ?? item.speed) * 1.6;
    // Keep ordinary mounts responsive, but respect a chosen pace on both
    // steering axes. The default speed floor would erase "slow" after boarding.
    const adjusted = item.speedAdjusted && pace > 0;
    const requested =
      adjusted || (item.round && item.roadRide && pace) ? pace : Math.max(230, pace);
    const speed = terrain.path && item.flying ? Math.min(walkSpeed, requested) : requested;
    const at = item.body.translation();
    const keel = at.y + item.h / 2;
    const { left, right } = channel(at.x);
    const wallGap = (horizontal > 0 ? right - at.x : at.x - left) - item.w / 2;
    const climbing = item.waterRide && item.roadRide && horizontal && wallGap >= -1 && wallGap <= 2;
    // Keep propulsion through the last few units above the lip until
    // the front wheels have touched down and traction takes over.
    const afloat =
      item.waterRide && overWater(at.x) && (keel > lip + 1 || (climbing && keel > lip - 8));
    const grip = item.roadRide && !afloat ? traction(item, seat, !horizontal) : 0.18;
    if (item.round && item.roadRide && grip) {
      const spin = item.body.angvel();
      item.body.setAngvel(spin + ((horizontal * speed) / (item.w / 2) - spin) * grip, true);
    }
    if (item.waterRide && keel > water) floatBody(item, at.y);
    let vy = item.body.linvel().y;
    const y = at.y;
    if (item.waterRide && item.diving && overWater(at.x) && keel > water) {
      // Neutral ballast holds the current depth. The surface and bed
      // limit travel, and solid obstacles still resolve against the hull.
      const bottom = riverbed - item.h / 2 - 1;
      const surface = Math.min(bottom, water - item.h * 0.15);
      const mode = racers[seat].mode!;
      mode.holdY = vertical ? undefined : (mode.holdY ?? y);
      const target = Math.max(surface, Math.min(bottom, mode.holdY ?? y + vertical * 7));
      vy = (target - y) * 14 - gravity * world.timestep;
    }
    // The quay is a vertical wall. Powered wheels can climb its face
    // while pushing into it. Keep the hull solid throughout the ascent.
    if (afloat && item.roadRide && (!item.diving || y <= water)) {
      const rise = keel - lip;
      // Clear the rounded collider corner before applying road friction.
      if (climbing && rise > -2) vy = -Math.min(225, 100 + rise * 12);
    }
    item.body.setLinvel(
      {
        x: v.x + (horizontal * speed - v.x) * grip,
        y: item.flying
          ? Math.max(
              (Math.min(skyTop + item.h / 2 + 34, approachY - item.h / 2) - y) * 8,
              Math.min(
                ((overWater(at.x) ? water : riverbed) - item.h / 2 - y) * 8,
                vertical * (adjusted ? speed : 210),
              ),
            )
          : vy,
      },
      true,
    );
  }
  function sprintForSnack(r: Racer, item: Idea) {
    // Opening a mixed lunch gives the longest boost, independent of word order.
    r.sprint = Math.max(r.sprint, Math.round((item.caffeinated ? 1.5 : 0.75) / world.timestep));
  }
  function improvesGlide(r: Racer, item: Idea) {
    return item.fallSpeed > 0 && (!r.glide || item.fallSpeed < r.glide.limit);
  }
  function equip(r: Racer, item: Idea, personal: boolean) {
    if (item.thrust) {
      r.fuel.push(item.thrust);
      // Spend the strongest boost first regardless of pickup order.
      r.fuel.sort((a, b) => a - b);
    } else if (item.balloonLift) {
      r.liftSpeed = Math.max(r.liftTicks ? r.liftSpeed : 0, item.balloonLift);
      if (terrain.path && personal) r.liftSpeed = item.balloonLift * 1.5;
      r.liftTicks = Math.round((terrain.path && personal ? 3.7 : 1.2) / world.timestep);
    }
    if (improvesGlide(r, item))
      r.glide = {
        word: item.word,
        limit: item.fallSpeed,
        airborne: r.glide?.airborne ?? false,
        open: false,
      };
  }
  // Credit a tool only on its first physical effect. A shared pickup is
  // useful to anyone but cannot supply another racer's construction credit.
  function applyTool(r: Racer, seat: number, role: Tool) {
    const item = r.tools.get(role);
    if (!item) return false;
    // Passive equipment is fitted once. Its continuous simulation is
    // independent of the number of directional samples or stops.
    if (!highTools.has(role) && !item.usedParts?.includes("wear") && !spendPart(item, "wear", r))
      return false;
    r.activeTool = role;
    creditUse(seat, item);
    return true;
  }

  function wear(r: Racer, item: Prop, role: Tool) {
    // A new tool replaces the old one in the same slot. Never silently
    // give credit for an effect that another velocity assignment overwrites.
    if (highTools.has(role)) {
      r.rig = undefined;
      r.tether = r.rising = undefined;
    }
    for (const held of r.tools.keys()) if (slot(held) === slot(role)) r.tools.delete(held);
    r.tools.set(role, item);
  }

  const suitStarts = new WeakMap<Prop, { tick: number; at: Point }>();
  function suitMotion(item: Prop, at: Point) {
    if (!suitStarts.has(item)) suitStarts.set(item, { tick: raceTick, at });
    const start = suitStarts.get(item)!;
    return {
      t: raceTick - start.tick,
      rise: Math.max(0, start.at.y - at.y),
      drift: Math.abs(start.at.x - at.x),
    };
  }
  function travel(r: Racer, seat: number, direction: number, grounded: boolean) {
    if (r.cargo || (!land && !terrain.path)) return;
    if (land) {
      const p = r.body.translation();
      for (const [role, gear] of r.tools) {
        if (highTools.has(role) || !r.solutions.has(gear.useKey)) continue;
        const stretch = land.challenges.find(
          (c) => c.kind === (slot(role) === "water" ? "lake" : "hill"),
        );
        if (stretch && p.x > stretch.right + 24) r.tools.delete(role);
      }
      grounded ||= Math.abs(p.y + 24 - groundY(land, p.x)) < 12;
    }
    const { x, y } = r.body.translation();
    let { x: vx, y: vy } = r.body.linvel();
    const use = (role: Tool) => applyTool(r, seat, role);
    const inChannel =
      (x > terrain.near && x < terrain.far) || (creek && x > creek.left && x < creek.right);
    // Stow buoyant gear at the downstream bank. Otherwise it suspends
    // racers above the riverbed where a normal push-off is impossible.
    const shore =
      creek && x > creek.left && x < creek.right
        ? direction > 0
          ? creek.right - x
          : x - creek.left
        : direction > 0
          ? terrain.far - x
          : x - terrain.near;
    const landing = shore < (land ? 48 : 70);
    if (direction && inChannel && y > lip - 32 && !landing) {
      const t = ++r.strokes;
      const kit = [...r.tools.keys()].find((role) => suits.get(role)?.kind === "lake");
      const suit = kit && suits.get(kit);
      if (kit && suit?.kind === "lake" && use(kit)) {
        const motion = suitMotion(r.tools.get(kit)!, { x, y });
        const [speed, trim] = suit.swim(motion.t, y - water, shore);
        vx = direction * speed;
        vy = Math.min(vy, (water + trim - y) * 6);
      } else if (use("surf")) {
        vy = Math.min(vy, (water - 34 - y) * 8);
        vx = direction * 356;
      } else if (use("ferry")) {
        vy = Math.min(vy, (water - 14 - y) * 6);
        vx = direction * 304;
      } else if (y > water - 24) {
        if (use("paddle")) vx = direction * (335 + 96 * Math.sin(t / 9));
        if (use("swim")) vx = direction * (358 + 30 * Math.cos(t / 4));
        if (use("float")) {
          vy = Math.min(vy, -188);
          vx += direction * 46;
        }
        if (use("waterjet")) {
          vx = direction * 554;
          if (++r.jetTicks >= 24) r.tools.delete("waterjet");
        }
        if (use("dive")) {
          vx = direction * 354;
          if (grounded && vy > -20) vy = -262;
        }
      }
    } else if (grounded && direction && !r.layer && !inChannel) {
      r.momentum = Math.min(120, r.momentum + 1);
      if (land)
        for (const [role, item] of r.tools) {
          const suit = suits.get(role);
          if (suit?.kind !== "hill" || !use(role)) continue;
          const grade = (groundY(land, x) - groundY(land, x + direction * 12)) / 12;
          vx +=
            direction * suit.run(suitMotion(item, { x, y }).t, Math.max(-1, Math.min(1, grade)));
        }
      if (use("roll")) vx += direction * r.momentum * 0.65;
      if (r.momentum % 30 < 12 && use("stride")) vx += direction * 108;
      if (use("race")) vx += direction * Math.min(67, r.momentum * 1.6);
      if (use("pedal")) vx += direction * (54 + 44 * Math.sin(r.momentum / 6));
      if (use("skate")) vx += direction * 65;
      if (land && use("brake")) vx *= 0.84;
      if (land && use("sail")) vx += direction * 65;
    } else if (!direction) r.momentum = 0;
    if (!grounded && vy > 30) {
      if (vy > 170 && use("brake")) {
        // Carry the arrested fall into a short run on landing.
        vy = 170;
        r.sprint = Math.max(r.sprint, Math.round(0.45 / world.timestep));
      }
      if (direction && use("sail")) vx += direction * 89;
      if (vy > 118 && use("glide")) vy = Math.min(vy, 118);
    }
    r.body.setLinvel({ x: vx, y: vy }, true);
  }

  // Flight is an explicit device control, never an effect of jumping or
  // touching a wall. Every pilot gets the same thrust over empty space.
  // The final available pilot can lose the only route before even
  // reaching the cliff. On burnout, unfold the kit's static safety net
  // once. Every offset platform needs a real landing and a new press.
  // It has no motor, no second use and no independent obstacle credit.
  function safetyNet(r: Racer, seat: number, tool: Prop) {
    if (!land || !match || r.safetyDecks.length || leavesRoute(seat)) return;
    const cliff = land.challenges.find((c) => c.kind === "cliff")!;
    const lip = land.ground.find(
      (v, i) =>
        i && v.x > cliff.left && v.x < cliff.right && land.ground[i - 1].x === v.x && v.y < cliff.y,
    );
    if (!lip) return;
    const rise = cliff.y - lip.y;
    const steps = Math.ceil(rise / 62);
    const panel = { ...coursePiece("fixed plank")!, w: 26, h: 8, name: tool.word + " safety net" };
    for (let i = 1; i < steps; i++) {
      const x = lip.x - (i % 2 ? 78 : 22);
      const y = cliff.y - (i * rise) / steps;
      r.safetyDecks.push({ x, y });
      addRaceItem(seat, panel, { x, y: y + panel.h / 2 }, false, undefined, tool);
    }
  }
  const flyingSince = new WeakMap<Prop, number>();
  function traverse(
    r: Racer,
    seat: number,
    m: { fly?: boolean; vertical?: number; jump: boolean; down: boolean },
    grounded: boolean,
  ) {
    if (!land) return;
    const at = r.body.translation(),
      v = r.body.linvel();
    r.swimming = at.x > near && at.x < far && at.y + 24 > water;
    const high = [...r.tools.keys()].find((t) => highTools.has(t));
    const worn = high && r.tools.get(high);
    const tool = worn && owns(worn, r) ? worn : undefined;
    // Only consecutive held samples belong to the original flight.
    // Landing, releasing Use or interrupting it ends the session.
    const operating = !!(tool && high && m.fly && !m.down && !m.jump && !r.mode && !r.swimming);
    if (
      tool &&
      high &&
      flyingSince.has(tool) &&
      (!operating || (grounded && v.y >= 0) || flyingSince.get(tool) !== raceTick - 1)
    ) {
      r.tools.delete(high);
      flyingSince.delete(tool);
      safetyNet(r, seat, tool);
    }
    if (r.swimming) {
      const bank = Math.min(at.x - near, far - at.x) < 65;
      v.y =
        (m.vertical ?? 0) < 0
          ? Math.min(bank ? -345 : -245, v.y)
          : m.down
            ? 265
            : Math.min(115, v.y);
      if (Math.abs(v.x) <= walkSpeed) v.x *= 0.68;
    } else if (tool && high && operating && r.tools.get(high) === tool) {
      if (flightTools.has(high)) {
        if (!flyingSince.has(tool) && !spendPart(tool, "propulsion", r)) return;
        flyingSince.set(tool, raceTick);
        const suit = suits.get(high);
        if (suit?.kind === "cliff") {
          const { t, rise, drift } = suitMotion(tool, at);
          v.y = -suit.fly(t, rise, drift);
        } else
          v.y =
            high === "lift"
              ? -356
              : high === "fan"
                ? -450
                : high === "flap"
                  ? -400 - 170 * Math.cos(raceTick / 5)
                  : high === "rotor"
                    ? -485
                    : high === "drone"
                      ? -405
                      : -800;
      } else if (grounded && (high === "spring" || high === "vault" || high === "bounce")) {
        if (!spendPart(tool, "propulsion", r)) return;
        v.y = high === "spring" ? -995 : high === "vault" ? -925 : -840;
      } else return;
      if (launches.get(r)?.item !== tool) launches.set(r, { item: tool, at });
      applyTool(r, seat, high);
      if (!flightTools.has(high)) r.tools.delete(high);
      r.grace = r.jumpBuffer = 0;
    }
    r.body.setLinvel(v, true);
  }

  // The submerged bed has a separate push-off to clear the water.
  // Proximity only changes input buffering. Drive still requires actual support.
  function atBank(r: Racer, at: Point) {
    if (land || r.mode || r.cargo || at.y <= bank) return false;
    return (
      Math.min(Math.abs(at.x - near), Math.abs(at.x - far)) < 130 ||
      (!!creek && Math.min(Math.abs(at.x - creek.left), Math.abs(at.x - creek.right)) < 130)
    );
  }

  function canRecover(r: Racer, at: Point) {
    return !!r.grace && atBank(r, at);
  }

  function launchReady(r: Racer, pos: Point) {
    return !!r.grace && planted(r, pos);
  }

  function commitAscent(r: Racer, p: Point, tool: FirstAscent["tool"], item: Prop) {
    if (
      !sandbox &&
      !r.firstAscent &&
      !r.layer &&
      r.rested === bank &&
      p.x >= terrain.mill &&
      p.y > bank - 140 &&
      p.y <= bank
    )
      r.firstAscent = { tick: raceTick, tool, item, supplied: !!r.chalk };
  }

  function finishShot(r: Racer, line: Line, result: "miss" | "closed") {
    const shot = r.firstAscent;
    if (shot?.tool !== "line" || shot.item !== line.tool || shot.end) return;
    shot.end = result;
    shot.stop = raceTick;
  }

  // The next deck supplies height only.
  // The body must still travel there and land on its one-way collider.
  function ascend(r: Racer, seat: number, direction: number, operate: boolean, down: boolean) {
    const p = r.body.translation();
    const carryingLine = r.cargo?.item.attachmentPoint === "Multiple";
    if (down || r.mode || (r.cargo && !carryingLine) || r.layer) {
      r.rising = undefined;
      return;
    }
    if (
      !r.rising &&
      operate &&
      !direction &&
      !r.tether &&
      terrain.path &&
      p.y + 24 > terrain.base + 5 &&
      launchReady(r, p)
    ) {
      const tool = [...r.tools.keys()].find(
        (k) => highTools.has(k) && k !== "step" && k !== "climb",
      );
      if (!tool) return;
      const item = r.tools.get(tool)!;
      const target = anchor(terrain, p, 0);
      if (target && Math.abs(target.x - p.x) < 32) {
        if (r.rested - target.y - 24 > ascent) return;
        const rise = p.y - target.y;
        const link = r.cargo?.item.binding;
        if (link?.first.body.isFixed()) {
          const knot = anchorPosition(link.first);
          if (Math.hypot(p.x - knot.x, target.y + 24 - knot.y) > link.length) return;
        }
        r.rising = { tool, item, tick: 0, rise, start: p.y, x: p.x, hook: target };
        commitAscent(r, p, tool, item);
        r.grace = r.jumpBuffer = r.liftTicks = 0;
        applyTool(r, seat, tool);
        r.tools.delete(tool);
      }
    }
    const motion = r.rising;
    if (!motion) return;
    const { tool, rise, start } = motion;
    const t = motion.tick++;
    const moved = start - p.y;
    let vy = riseVelocity(tool, rise, moved, t, r.body.linvel().y);
    if (moved >= rise + 3 || (t > 36 && vy > 0 && tool !== "flap") || t > 320) {
      r.rising = undefined;
      if (moved >= rise && !["bounce", "vault", "spring", "thrust"].includes(tool))
        vy = Math.max(vy, -125);
    }
    r.body.setLinvel({ x: direction * walkSpeed, y: vy }, true);
    if (carryingLine) r.cargo!.item.body.setLinvel(r.body.linvel(), true);
    return true;
  }
  function race(
    commands: readonly {
      fly?: boolean;
      cpuTyping?: boolean;
      direction: number;
      vertical?: number;
      jump: boolean;
      down: boolean;
      dropPressed: boolean;
      use: boolean;
      take: boolean;
      nextCargo: boolean;
      nextDevice: boolean;
      reverseDevice?: boolean;
      requestedDevice?: Prop;
      requestedItem?: Prop;
    }[],
  ) {
    // The simulation is also fed by replays and bots. A held command
    // cannot replenish a jump buffer on every tick, even on landing.
    const inputs = commands.map((command, i) => {
      const r = racers[i];
      const jump = command.jump && !r.jumpHeld;
      r.jumpHeld = command.jump;
      return jump === command.jump ? command : { ...command, jump };
    });
    // A deliberate cycle takes priority. Otherwise keep the displayed
    // target if still reachable, never substitute its nearest neighbour.
    const missed: string[] = [];
    racers.forEach((r, i) => {
      if (r.finished) return;
      const input = inputs[i];
      if (input.nextCargo && r.cargoOptions.length > 1)
        r.nearby = r.chosenCargo = cycle(r.cargoOptions, r.nearby);
      else if (!r.mode && input.take && !r.cargo && input.requestedItem) {
        r.nearby = r.cargoOptions.includes(input.requestedItem) ? input.requestedItem : undefined;
        if (!r.nearby) missed.push("P" + (i + 1) + " can no longer grab that item.");
      }
      // E always exits a mode. F uses the action shown beside Exit.
      const requested = r.mode ? input.requestedItem : input.requestedDevice;
      if (input.nextDevice && r.deviceOptions.length > 1)
        r.target = r.chosenDevice = cycle(r.deviceOptions, r.target, input.reverseDevice ? -1 : 1);
      else if ((r.mode ? input.take : input.use) && requested) {
        r.target = r.deviceOptions.includes(requested) ? requested : undefined;
        if (!r.target) missed.push("P" + (i + 1) + " moved out of range.");
      }
    });
    raceTick++;
    for (const item of [...props, ...crossings.flat()]) if (item.burstTicks) item.burstTicks--;
    // Retry a linked output only after its previous transition finishes.
    if (props.some((p) => p.linked)) syncMachines();
    // An attachment press consumes Activate even when the displayed target
    // goes away. Never substitute a device press or an unintended drop.
    const sources = racers.map(fastener);
    const deviceInputs = inputs.map((input, i) => (sources[i] ? { ...input, use: false } : input));
    // Snapshot before entry or exit changes the meaning of the two buttons.
    const activated = racers.map((r, i) =>
      !r.finished && (r.mode ? deviceInputs[i].take : deviceInputs[i].use) ? r.target : undefined,
    );
    // Boarding never toggles the shared effect. Only a separate switch
    // press earns credit, even when another racer boards on this tick.
    // Resolve aimed hoses before any switch moves. A direct press and a
    // spray at the same hearth share one change and credit both racers.
    const sprays = new Map<Prop, string[]>();
    const fired = new Set<Prop>();
    const switches = activated.map((item, i) => {
      if (item && manualSprayer(item)) {
        const course = crossings[i].includes(item) ? crossings[i] : props;
        const target = reachableFire(item, course);
        if (item.spent || (target?.art === "hearth" && busy(target)) || !available(item, "spray"))
          return undefined;
        if (!target && !sprayLandscape(item, course, true)) return undefined;
        item.spent = true;
        spendPart(item, "spray", racers[i]);
        fired.add(item);
        if (!target) return undefined;
        showSpray(item, target);
        if (target.art === "hearth") return target;
        const users = sprays.get(target) ?? [];
        users.push("P" + (i + 1));
        sprays.set(target, users);
        return undefined;
      }
      return item?.trigger === "device" && !racers[i].mode && modeFor(item) ? undefined : item;
    });
    const events = switchDevices(switches);
    // Combine simultaneous presses before applying forces to any player.
    if (events.length) syncMachines();
    const notices = resolveGrabs(
      deviceInputs.map((input, i) => {
        const r = racers[i];
        const pickup = input.use && !input.requestedDevice && !r.target && !!(r.nearby || r.cargo);
        return { take: input.take || pickup };
      }),
      activated,
    );
    switches.forEach((item, i) => {
      if (
        item?.trigger === "device" &&
        crossings[i].includes(item) &&
        toggleDevice(item, false, racers[i])
      ) {
        creditUse(i, item);
        notices.push("P" + (i + 1) + (item.switchedOff ? " stopped " : " started ") + item.word);
      }
    });
    function extinguish(target: Prop, users: string[]) {
      if (target.art === "hearth") toggleDevice(target);
      else {
        target.burning = false;
        target.heat = 0;
      }
      notices.push(users.join(" + ") + " put out the fire on " + target.word);
    }
    for (const [target, users] of sprays) extinguish(target, users);
    activateModes(deviceInputs, notices, switches);
    // Grabs and boarding have priority. Resolve contested wraps together,
    // allowing several independent lines to share a solid anchor.
    const ties = racers.map((r, i) => {
      const source = sources[i],
        target = r.target;
      if (!source || r.finished || !inputs[i].use || r.cargo?.item !== source) return undefined;
      if (!target && !inputs[i].requestedDevice && r.tieGround) {
        const at = groundContact(r, source);
        if (at && Math.hypot(at.x - r.tieGround.x, at.y - r.tieGround.y) <= actionReach) {
          terrainAnchor ??= world.createRigidBody(R.RigidBodyDesc.fixed());
          const body = terrainAnchor;
          const action = source.binding ? "tied the free end" : "tied one end";
          if (attachEnd(source, { body, local: at }, r))
            notices.push("P" + (i + 1) + " " + action + " here");
          return undefined;
        }
      }
      if (!target || !Number.isFinite(tieDistance(r, source, target))) {
        notices.push("P" + (i + 1) + " needs a nearby solid target");
        return undefined;
      }
      return { source, target, r, i, label: attachmentLabel(source, target) };
    });
    for (const request of ties) {
      if (!request) continue;
      const { source, target, r, i, label } = request;
      if (
        wraps(source, target) &&
        ties.some((other) => other !== request && other?.target === target)
      ) {
        notices.push("Contested wrap on " + target.word + ". Try again.");
        continue;
      }
      if (attachEnd(source, contactEnd(target, r.body.translation()), r))
        notices.push("P" + (i + 1) + " · " + label + " " + target.word);
      else notices.push("P" + (i + 1) + " needs a closer attachment");
    }
    // Advance once per physical lift, even if everyone exits mid-trip.
    for (const item of [...props, ...crossings.flat()]) {
      const lift = item.trip;
      if (!lift || !item.liftRate || (item.switchedOff && !item.doorway)) continue;
      const riders = racers.filter((r) => r.mode?.item === item);
      if (!lift.direction) {
        const commands = riders.map((r) => inputs[racers.indexOf(r)].vertical ?? 0);
        const up = commands.some((v) => v < 0) && lift.progress < 1;
        const down = commands.some((v) => v > 0) && lift.progress > 0;
        lift.direction = Number(up) - Number(down);
      }
      if (!lift.direction) continue;
      const progress = Math.max(
        0,
        Math.min(1, lift.progress + (lift.direction * item.liftRate * world.timestep) / item.h),
      );
      if (riders.some((r) => r.mode!.loadSide && !freightClear(r, { ...r.mode!, progress }))) {
        notices.push("Cargo blocked. Reverse or exit.");
        lift.direction = 0;
        continue;
      }
      for (const r of riders) {
        r.mode!.progress = progress;
        if (lift.direction > 0) {
          r.ascending = true;
          r.descending = false;
        }
      }
      lift.progress = progress;
      if (progress === 0 || progress === 1) lift.direction = 0;
    }
    notices.push(...missed);
    for (let i = ropes.length - 1; i >= 0; i--) if (!followAnchor(ropes[i])) ropes.splice(i, 1);
    // Publish lines after all six inputs so later seats cannot use a
    // same-tick shot that earlier seats could not see.
    const newLines: Line[] = [];
    wakeNearby(notices);
    racers.forEach((r, i) => {
      if (r.finished) return;
      const m = inputs[i];
      if (m.cpuTyping) {
        r.stride = 0;
        r.jumpBuffer = 0;
        r.launchDrift = 0;
      }
      if (r.impactTicks) r.impactTicks--;
      r.activeTool = r.rising?.tool;
      const at = r.body.translation();
      const operate = land ? m.use : m.fly && !m.jump;
      const rope = operate && !m.direction && !r.cargo && !r.tether ? ropeAt(at, r) : undefined;
      if (
        ascend(
          r,
          i,
          m.direction,
          !!operate && (at.y < bank - 140 || !rope),
          m.down || m.dropPressed,
        )
      )
        return;
      let waitForLanding = false;
      if (m.down || r.mode || r.cargo) {
        r.tether = undefined;
      }
      const pos = r.body.translation();
      if (
        (sky || land) &&
        !waitForLanding &&
        !r.tether &&
        !r.mode &&
        !r.cargo &&
        !r.layer &&
        !m.down &&
        !m.dropPressed &&
        operate &&
        r.grace &&
        (land || pos.y + 24 > terrain.base + 5)
      ) {
        const tool = r.rig;
        if (rope && !m.direction) {
          if (launchReady(r, pos) && spendPart(rope.tool, "line", r))
            r.tether = { ...rope, ticks: 0 };
          else waitForLanding = r.body.linvel().y > 0;
        } else if (land && tool && firesLine(tool.name) && !m.direction) {
          const aim = cliffAim(pos, r.facing) ?? { x: pos.x, y: pos.y - 500 };
          if (launchReady(r, pos) && spendPart(tool, "line", r)) {
            r.rig = undefined;
            r.tether = {
              attachmentPoint: "Multiple",
              rigidity: 3,
              origin: { ...pos },
              tool,
              head: pos,
              aim,
              ticks: 0,
            };
          }
        } else if (sky && tool && firesLine(tool.name) && (!m.direction || pos.y < bank - 140)) {
          const target = anchor(terrain, pos, m.direction) ?? {
            x: pos.x + m.direction * 300,
            y: r.rested - ascent - 24,
          };
          if (!launchReady(r, pos)) waitForLanding = r.body.linvel().y > 0;
          else if (target.y + 24 >= r.rested - ascent && spendPart(tool, "line", r)) {
            r.rig = undefined;
            r.tether = {
              attachmentPoint: "Multiple",
              rigidity: 3,
              origin: { ...pos },
              tool,
              head: pos,
              aim: { x: target.x, y: target.y + 24 },
              ticks: 0,
            };
          }
        }
        if (r.tether) {
          commitAscent(r, pos, "line", r.tether.tool);
          if (!sandbox) r.ridden.add(r.tether.tool);
          r.liftTicks = r.jumpBuffer = r.grace = 0;
          r.powered = false;
        }
      }
      if (r.tether && (sky || land)) {
        const line = r.tether;
        const kit = line.tool.name;
        if (!line.hit) {
          // A metal hook or spear can travel underwater. Other tools
          // cast from the surface when the racer is wading at the bank.
          const wet = /harpoon|spear|grappl|grapnel/.test(kit);
          if (!land && !wet && line.head.y >= water) line.head.y = water - 1;
          const dx = line.aim.x - line.head.x,
            dy = line.aim.y - line.head.y;
          const step = Math.min(1, (1250 * physicsStep) / Math.max(1, Math.hypot(dx, dy)));
          const end = { x: line.head.x + dx * step, y: line.head.y + dy * step };
          line.hit = sky
            ? sky.castLine(line.head, end, [...props, ...crossings[i]], wet, physicsStep)
            : castCliff(r, line.head, end);
          line.head = line.hit?.point ?? end;
          if (!line.hit) {
            if (step === 1) {
              finishShot(r, line, "miss");
              r.tether = undefined;
            }
            r.body.setLinvel({ x: 0, y: 0 }, true);
            return;
          }
          impact.mark(line.hit.point, "solid");
          const item = line.hit.item;
          if (item) {
            // A collision spends the shot. A loose or carried object cannot
            // hold a racer's weight or turn into a new overhead anchor.
            if (!item.body.isFixed() || !item.rigidity || item.attachmentPoint === "Multiple") {
              finishShot(r, line, "miss");
              r.tether = undefined;
              return;
            }
            const center = item.body.translation(),
              a = -item.body.rotation();
            const x = line.head.x - center.x,
              y = line.head.y - center.y;
            line.local = {
              x: x * Math.cos(a) - y * Math.sin(a),
              y: x * Math.sin(a) + y * Math.cos(a),
            };
          }
          if (!land || props.includes(line.tool)) newLines.push(line);
          if (!land) creditUse(i, line.tool);
        }
        const { item, top } = line.hit;
        if (!followAnchor(line)) {
          r.tether = undefined;
          return;
        }
        // Wait for actual upward travel before awarding a landscape use.
        // The caster stops a capsule radius short of a solid wall.
        if (land && line.origin.y - pos.y >= 12) creditUse(i, line.tool);
        const exiting = !land && !line.binding && !item && top.y === bank;
        const offset = land && !line.binding && !item ? Math.sign(top.x - line.origin.x) * 15 : 0;
        const dx = exiting ? 0 : (item ? line.head.x : top.x - offset) - pos.x;
        const dy = (item ? line.head.y + 25 : top.y - (exiting ? 30 : 24)) - pos.y;
        const d = Math.hypot(dx, dy);
        line.ticks++;
        if (
          d < 2 ||
          (item && d < 36) ||
          line.ticks > 4 / physicsStep ||
          pos.y + 24 < r.rested - ascent
        ) {
          finishShot(r, line, "closed");
          if (!land && d < 2 && !item && !exiting)
            r.body.setTranslation({ x: top.x, y: top.y - 24 }, true);
          r.tether = undefined;
          r.body.setLinvel({ x: 0, y: 0 }, true);
        } else {
          const speed = Math.min(climbSpeed(kit, line.ticks), d / world.timestep);
          r.body.setLinvel({ x: (speed * dx) / d, y: (speed * dy) / d - 6 }, true);
        }
        return;
      }
      if (m.dropPressed && !r.layer && r.grace) {
        const { x, y } = r.body.translation();
        r.dropShelf = terrain.shelves.findIndex(
          (p) => Math.abs(p.y - y - 24) < 2 && x >= p.x - 14 && x <= p.x + p.width + 14,
        );
        if (
          land &&
          ecology.nodes.some(
            (n) =>
              !n.ruined &&
              Math.abs(n.y - n.height - y - 24) < 3 &&
              Math.abs(n.x - x) <= n.width / 2 + 14,
          )
        ) {
          r.descending = true;
          r.grace = 0;
          r.body.setLinvel({ x: r.body.linvel().x, y: 160 }, true);
        }
        if (r.dropShelf >= 0) {
          r.grace = 0;
          r.body.setLinvel({ x: r.body.linvel().x, y: 160 }, true);
        }
      }
      if (m.dropPressed && r.layer && r.grace) {
        r.descending = true;
        r.ascending = false;
        r.grace = 0;
        r.body.setLinvel({ x: r.body.linvel().x, y: 160 }, true);
      }
      // Remember a press just before touchdown, including the first
      // physics frame. Consume it once, never auto-jump on a held stick.
      if (m.jump && (!r.mode || r.mode.item.riderJumpSpeed))
        // Narrow submerged treads can knock a capsule clear for 20+ ticks.
        r.jumpBuffer = Math.round((atBank(r, at) ? 0.3 : 0.1) / world.timestep);
      if (m.dropPressed) r.jumpBuffer = 0;
      if (r.mode) {
        const { kind, item } = r.mode;
        if (kind === "Climb" && item.climbPath === "cable" && item.cableRate) {
          // The trolley belongs to the rider. Braking or reversing on a
          // shared wire never moves anyone else's handle.
          const speed =
            m.down || (m.vertical ?? 0) > 0
              ? 0
              : m.direction < 0
                ? -item.cableRate * 0.65
                : item.cableRate * (1 + m.direction * 0.35);
          if (speed) r.facing = Math.sign(speed);
          const progress = Math.max(
            0,
            Math.min(1, r.mode.progress + (speed * world.timestep) / (item.w - 40)),
          );
          if (progress !== r.mode.progress && cableClear(r, item, progress))
            r.mode.progress = progress;
        } else if (kind === "Climb" && !item.liftRate) {
          const walk = item.climbPath === "steps" && item.w - 20 >= item.h ? m.direction : 0;
          let ascend = walk * 158 + stairLift(item);
          if (item.slideRate && item.climbPath === "steps") {
            // Each rider grips the rail going up. Release to accelerate
            // along the chute, or push downhill for a faster start.
            const slope = item.h / Math.hypot(item.w - 20, item.h);
            const pull = (gravity * slope) / (1 + item.friction);
            const speed =
              walk > 0 || !r.mode.progress
                ? 0
                : Math.min(
                    item.slideRate / (1 + item.friction * 0.4),
                    (r.mode.slideSpeed ?? 0) + pull * (1 - walk) * world.timestep,
                  );
            r.mode.slideSpeed = speed;
            ascend = walk > 0 ? walk * 158 : -speed * slope;
            if (speed) r.facing = -1;
          }
          if (ascend > 0) {
            r.ascending = true;
            r.descending = false;
          }
          const progress = Math.min(
            1,
            Math.max(0, r.mode.progress + (ascend * world.timestep) / item.h),
          );
          if (!r.mode.loadSide || freightClear(r, { ...r.mode, progress }))
            r.mode.progress = progress;
        }
        if (m.direction) r.facing = Math.sign(m.direction);
        if (kind !== "Climb" && m.direction) r.mode.side = r.facing;
        r.body.setLinvel({ x: 0, y: 0 }, true);
        return;
      }
      const { grounded, ...motion } = drive(
        r.body,
        r.shape,
        r.groups,
        r,
        m.direction,
        r.jumpBuffer > 0 && !waitForLanding,
        m.down,
        m.dropPressed,
        r.cargo?.item,
        r.sprint > 0,
        m.cpuTyping,
        atBank(r, at),
      );
      if (r.jumpBuffer && !waitForLanding && grounded) r.jumpBuffer = 0;
      else if (r.jumpBuffer) r.jumpBuffer--;
      if (r.body.linvel().y < -100) {
        r.ascending = true;
        r.descending = false;
      }
      // Neither a buffered jump nor a pad launch may discharge stored fuel.
      if (r.exhaust) r.exhaust--;
      if (
        m.fly &&
        !m.jump &&
        !r.jumpBuffer &&
        grounded &&
        motion.grace &&
        !r.stride &&
        !r.target &&
        r.fuel.length
      ) {
        motion.grace = 0;
        const thrust = r.fuel.pop()!;
        r.powered = true;
        const v = r.body.linvel();
        r.body.setLinvel({ x: v.x, y: Math.min(v.y, -Math.min(1200, 820 + thrust * 0.8)) }, true);
        r.exhaust = Math.round(0.2 / world.timestep);
      }
      Object.assign(r, motion);
      if (r.tools.size) travel(r, i, m.direction, grounded);
      if (land) traverse(r, i, m, grounded);
      if (r.liftTicks) {
        const v = r.body.linvel();
        const room = r.body.translation().y - skyTop - 42;
        if (m.down || room <= 0) r.liftTicks = 0;
        else {
          // Preserve stronger jumps and taper the balloon near the top of the shared view.
          const speed = Math.min(r.liftSpeed, room * 6);
          if (v.y > -speed) r.body.setLinvel({ x: v.x, y: -speed }, true);
          r.liftTicks--;
          r.powered = true;
        }
      }
      if (r.glide) {
        if (grounded && r.glide.airborne) r.glide = undefined;
        else {
          const v = r.body.linvel();
          if (!grounded) r.glide.airborne = true;
          r.glide.open = !grounded && !m.down && v.y >= 0;
          if (r.glide.open && v.y > r.glide.limit)
            r.body.setLinvel({ x: v.x, y: r.glide.limit }, true);
        }
      }
    });
    ropes.push(...newLines);
    updateDecks();
    platforms();
    // The swept load already has its path resolved. Do not let its grip
    // push other objects or depress a plate until the rider steps off.
    for (const r of racers)
      if (r.mode?.loadSide && r.cargo) r.cargo.item.body.collider(0).setCollisionGroups(0);
    function controlMount(mount: Prop, seat: number, course: Prop[]) {
      if (mount.respondsToFire && mount.spray) {
        const target = reachableFire(mount, course);
        if (target) {
          showSpray(mount, target);
          extinguish(target, ["P" + (seat + 1)]);
        } else sprayLandscape(mount, course, true);
      }
      const m = inputs[seat];
      steer(mount, m.direction, m.vertical ?? (m.down ? 1 : m.jump ? -1 : 0), seat);
      const rider = racers[seat];
      if (rider.jumpBuffer && mount.riderJumpSpeed) {
        if (jumpFromSupport(mount, mount.riderJumpSpeed)) rider.jumpBuffer = 0;
        else rider.jumpBuffer--;
      }
    }
    for (const [seat, pieces] of crossings.entries()) {
      for (const mount of pieces) {
        if (mount.stalled || mount.binding?.complete) continue;
        if (mount.bound) {
          if (!mount.fixed && (mount.waterRide || floatsFreely(mount)))
            floatBody(mount, mount.body.translation().y);
          continue;
        }
        if (mount.sprayTime) mount.sprayTime = Math.max(0, mount.sprayTime - world.timestep);
        if (mount.fixed || mount.pickupOnly || racers[seat].cargo?.item === mount) continue;
        if (racers[seat].mode?.item === mount) {
          controlMount(mount, seat, pieces);
          if ((!mount.waterRide || mount.roadRide) && !mount.flying) {
            stepOntoRoad(mount, pieces);
            if (mount.roadRide) stepOntoRoad(mount, props, true);
          }
          continue;
        }
        // Personal mounts wait for their driver. Loose builds act on their own.
        const autonomous = !transport(mount);
        if (autonomous && mount.jumpSpeed) jumpFromSupport(mount);
        if (mount.waterRide || floatsFreely(mount))
          moveInWater(mount, mount.waterRide && autonomous);
      }
      for (const source of pieces) {
        if (source.magnetic) attract(source, seat);
        if (source.airflow) blow(source, seat);
        if (source.launchSpeed) launchCargo(source, pieces);
        if (source.conveyor && source.friction) convey(source, pieces);
      }
    }
    for (const mount of props) {
      if (mount.stalled || mount.binding?.complete) continue;
      if (mount.bound && !mount.fixed) {
        if (mount.waterRide || floatsFreely(mount)) floatBody(mount, mount.body.translation().y);
        continue;
      }
      if (mount.sprayTime) mount.sprayTime = Math.max(0, mount.sprayTime - world.timestep);
      if (mount.fixed) continue;
      const driver = racers.findIndex((r) => r.mode?.item === mount && r.mode.kind !== "Climb");
      if (driver >= 0) {
        controlMount(mount, driver, props);
        if (mount.roadRide) stepOntoRoad(mount, props, true);
        continue;
      }
      if (mount.jumpSpeed && !racers.some((r) => r.cargo?.item === mount)) jumpFromSupport(mount);
      if (
        mount.roadRide &&
        (!mount.waterRide || mount.body.translation().y + mount.h / 2 <= bank + 1)
      ) {
        const grip = traction(mount);
        if (grip && mount.speed && !mount.sleeping) {
          turnAtEdge(mount);
          const v = mount.body.linvel();
          const speed = mount.speed * (mount.coating === "muddy" ? 0.35 : 1);
          mount.body.setLinvel({ x: v.x + (speed - v.x) * grip, y: v.y }, true);
        }
        continue;
      }
      if (floatsFreely(mount)) {
        const y = mount.body.translation().y;
        if (y + mount.h / 2 > water && !racers.some((r) => r.cargo?.item === mount))
          floatBody(mount, y);
        continue;
      }
      // Amphibious wildlife walks on land and paddles in water without
      // acquiring the boarding controls of a boat.
      if (
        mount.waterRide ||
        (mount.animal && mount.floating && mount.body.translation().y + mount.h / 2 > water)
      ) {
        moveInWater(mount, true);
        continue;
      }
      if (!mount.animal && !mount.flying) continue;
      if (mount.flying && (!mount.speed || mount.sleeping)) {
        mount.body.setLinvel({ x: 0, y: 0 }, true);
        continue;
      }
      if (!mount.speed || mount.sleeping) continue;
      if (mount.flying) turnAtEdge(mount);
      const v = mount.body.linvel();
      const speed = follow(mount) * (mount.coating === "muddy" ? 0.35 : 1);
      mount.body.setLinvel({ x: v.x + (speed - v.x) * 0.36, y: v.y }, true);
    }
    for (const source of props) {
      if (source.magnetic) attract(source);
      if (source.airflow) blow(source);
      if (source.launchSpeed) launchCargo(source);
      if (source.conveyor && source.friction) convey(source);
    }
    if (sweep) {
      // Air impacts are evaluated against the same pre-step world on
      // every peer. A private build never obstructs an opponent.
      function feedback(r: Racer, label: string) {
        r.impact = label;
        r.impactTicks = 144;
      }
      for (const [i, r] of racers.entries()) {
        if (r.finished || r.mode || r.tether) continue;
        const v = r.body.linvel(),
          pos = r.body.translation();
        const exhausted = r.rested - (pos.y + 24 + v.y * physicsStep) > ascent;
        const gliding = r.glide?.open;
        if (!exhausted && !r.powered && !gliding) continue;
        if (exhausted && v.y >= 0 && !r.powered && !gliding) continue;
        const normal = sweep(
          r.body,
          physicsStep,
          [...props, ...crossings[i]].filter(
            (p) => p !== r.cargo?.item && objectLayer(p) === r.layer,
          ),
        );
        if (exhausted || normal) {
          feedback(
            r,
            exhausted
              ? "Land on terrain to climb higher"
              : r.liftTicks
                ? "Balloon popped"
                : gliding
                  ? "Canopy folded"
                  : "Boost stopped",
          );
          r.powered = false;
          r.liftTicks = r.exhaust = 0;
          if (gliding) r.glide = undefined;
          r.body.setLinvel(
            {
              x: normal && Math.abs(normal.x) > 0.5 ? -v.x * 0.28 : v.x,
              y: normal && normal.y > 0.5 ? 0 : Math.max(30, v.y),
            },
            true,
          );
        }
      }
      // Buoyancy is a water response. Sweeping a falling hull against rear
      // arch supports arrests gravity even when the channel is clear.
      const flyers = [...props, ...crossings.flat()].filter(
        (p) => !p.fixed && !p.pickupOnly && (p.flying || p.outputs.thrust),
      );
      const impacts = flyers.map((p) => {
        if (p.blast) p.blast--;
        const i = racers.findIndex((r) => r.mode?.item === p);
        const pilot = racers[i];
        const owner = pilot ? i : crossings.findIndex((list) => list.includes(p));
        if (racers.some((r) => r.cargo?.item === p)) return undefined;
        const v = p.body.linvel(),
          pos = p.body.translation();
        const contacts = [...props, ...(crossings[owner] ?? [])].filter(
          (q) => q !== pilot?.cargo?.item && objectLayer(q) === objectLayer(p),
        );
        const limit = pilot && pilot.rested - (pos.y + p.h / 2 + v.y * physicsStep) > ascent;
        const n = sweep(p.body, physicsStep, contacts, p);
        return { p, pilot, pos, v, limit, n };
      });
      // Resolve only after both sides of a head-on collision have cast.
      for (const hit of impacts) {
        if (!hit) continue;
        const { p, pilot, pos, v, limit, n } = hit;
        if (p.stalled) {
          p.stalled--;
          if (n) {
            p.recoil = undefined;
            p.body.setLinvel({ x: 0, y: 0 }, true);
            p.body.setGravityScale(1, true);
          } else if (p.recoil && p.stalled) p.body.setLinvel(p.recoil, true);
          if (!p.stalled && p.flying) {
            p.body.setEnabledTranslations(true, false, true);
            p.body.setLinvel({ x: 0, y: 0 }, true);
          }
          continue;
        }
        if (!limit && !n) continue;
        if (!limit && n && n.y > 0.7 && v.y > 0 && v.y < 245 && pos.y + p.h / 2 < water - 2) {
          p.body.setTranslation({ x: pos.x, y: pos.y + v.y * n.time }, true);
          p.body.setLinvel({ x: v.x, y: 0 }, true);
          continue;
        }
        const burst = !!p.outputs.thrust || p.noun === "rocket" || p.word === "jet";
        const bounce =
          !limit &&
          !burst &&
          (p.bouncy || p.winged || p.animal || p.noun === "bird" || p.round || p.art === "airship");
        if (pilot) {
          feedback(
            pilot,
            limit
              ? "Lift spent · find a ledge"
              : burst
                ? "Engine blew"
                : bounce
                  ? "Bounced off"
                  : "Crash landing",
          );
          leaveMode(pilot);
        }
        if (burst) p.blast = 40;
        p.body.setEnabledTranslations(true, true, true);
        p.body.setGravityScale(bounce ? 0 : 1, true);
        p.stalled = bounce ? 22 : 144;
        p.recoil = undefined;
        if (bounce && n) {
          const dot = Math.max(55, v.x * n.x + v.y * n.y);
          p.recoil = { x: v.x - 1.65 * dot * n.x, y: v.y - 1.65 * dot * n.y };
        }
        p.body.setLinvel(p.recoil ?? { x: 0, y: 35 }, true);
      }
    }
    impact.bump(racers);
    thermalStep(props, objectLayer);
    for (const items of crossings) if (items.length) thermalStep(items, objectLayer);
    if (land) ecology.step([...props, ...crossings.flat()], objectLayer, creditUse);
    const stopped = racers.filter(
      (r, i) =>
        inputs[i].cpuTyping &&
        !r.finished &&
        !r.mode &&
        !r.standing?.conveyor &&
        (!r.standing || r.standing.body.isFixed()),
    );
    integrateRace(stopped);
    for (const item of [...props, ...crossings.flat()]) {
      if (item.fixed || item.pickupOnly || !item.body.isEnabled()) continue;
      const at = item.body.translation(),
        basin = channel(at.x);
      if (at.x > basin.left && at.x < basin.right)
        impact.waterEntry(item.body, at.y + item.h / 2, water);
    }
    weighPlates();
    let landedPilots = 0;
    for (const r of racers) if (recordLanding(r)) landedPilots |= r.bit;
    let attached = false;
    for (const r of racers) {
      if (!r.mode) continue;
      const at = modePosition(r.mode);
      // Giant climbs and chained mounts cannot evade the same landing
      // rule by detaching and immediately boarding again in midair.
      if (sweep && r.rested - (at.y + 24) > ascent && !r.mode.item.flying) {
        leaveMode(r);
        r.impact = "Rest on a ledge";
        r.impactTicks = 144;
        continue;
      }
      r.body.setTranslation(at, true);
      if (r.cargo && r.mode.loadSide) {
        const { offset } = r.cargo;
        moveGrip(
          r,
          at,
          r.mode.kind === "Climb" ? { x: at.x + offset.x, y: at.y + offset.y } : cargoBay(r.mode),
        );
      }
      attached = true;
    }
    if (attached) world.propagateModifiedBodyPositionsToColliders();
    // Sample once so a carrier dropping or finishing cannot change the goal mid-tick.
    const goal = pickup();
    const finish = finishPoint();
    // A consumable is one physical pickup even when sharing is
    // enabled. Owner contact wins, otherwise use the same closest/tie rule
    // as boarding a vehicle. Maker objectives still score independently.
    function touches(item: Prop, r: Racer) {
      return !!r.shape.contactCollider(item.body.collider(0), 1);
    }
    function wantsPickup(item: Prop, r: Racer, seat: number) {
      // Chalk needs real contact, even for its owner or a Use request.
      if (item.climbingChalk) return touches(item, r);
      if (activated[seat] === item) return true;
      if (item.creator === seat && reachDistance(item, r.shape, r.body) <= actionReach) return true;
      return (item.creator === undefined || item.creator === seat) && touches(item, r);
    }
    const winners = new Map<Prop, Racer>();
    for (const item of props) {
      const prize = item.lootContainer && item.rewards && !item.rewardsTaken;
      if (
        !prize &&
        (item.spent || !item.pickupOnly || activationKind(item) !== "once" || isCollectible(item))
      )
        continue;
      const candidates = racers.filter(
        (r, seat) =>
          !r.finished &&
          canOperate(item, r) &&
          r.layer === objectLayer(item) &&
          (!prize ||
            (!r.snacks.has(item) &&
              activated[seat] === item &&
              (!item.locked || hasKey(r, item)))) &&
          (!rigs.includes(item.name) || !r.rig) &&
          wantsPickup(item, r, seat),
      );
      if (item.creator !== undefined && candidates.includes(racers[item.creator])) {
        winners.set(item, racers[item.creator]);
        continue;
      }
      const distance = (r: Racer) => reachDistance(item, r.shape, r.body);
      candidates.sort((a, b) => distance(a) - distance(b));
      if (
        candidates.length &&
        (!candidates[1] || distance(candidates[1]) - distance(candidates[0]) > 0.001)
      )
        winners.set(item, candidates[0]);
    }
    for (const [seat, r] of racers.entries()) {
      if (r.finished) continue;
      const { x, y } = r.body.translation();
      const basin = channel(x);
      if (!r.mode) {
        const inChannel = x > basin.left && x < basin.right;
        impact.waterEntry(r.body, inChannel ? y + 24 : -Infinity, water);
        const floor = basin === creek ? creek!.floor : riverbed;
        const contact = inChannel && y + 24 >= floor - 1;
        if (contact && !r.onBed) impact.mark({ x, y: floor }, "solid");
        r.onBed = contact;
      }
      // A rider can be pulled under by a sinking mount even though free
      // couriers collide with the bed. Release in place, preserving progress.
      const hull = r.mode?.item;
      if (
        overWater(x) &&
        y > riverbed - 23 &&
        !(hull?.waterRide && hull.diving && hull.body.translation().y < riverbed)
      ) {
        leaveMode(r);
        r.body.setTranslation({ x, y: riverbed - 24 }, true);
        r.body.setLinvel({ x: 0, y: 0 }, true);
      }
      if (r.sprint) r.sprint--;
      // Only the maker's props count toward the shared snack objective.
      // Keep spent personal gear in its original build slot for replay.
      const own = crossings[seat];
      for (let i = 0; i < props.length + own.length; i++) {
        const personal = i >= props.length;
        const item = personal ? own[i - props.length] : props[i];
        if (item.spent && item.pickupOnly) continue;
        const single = item.pickupOnly && !isCollectible(item) && activationKind(item) === "once";
        if (single && !personal && winners.get(item) !== r) continue;
        if (personal && (!item.pickupOnly || r.usedPickups.has(item))) continue;
        if (objectLayer(item) !== r.layer) continue;
        // Only the contact winner (or private owner) can take this bag.
        // The prop stays in the ledger for attribution after consumption.
        if (item.climbingChalk) {
          if (canOperate(item, r) && !r.usedPickups.has(item) && touches(item, r)) {
            item.spent = true;
            r.usedPickups.add(item);
            r.chalk = { item, doses: 1 };
            impact.mark(item.body.translation(), "pickup");
          }
          continue;
        }
        if (item.pickupOnly && (item.lootContainer || item.lootKind)) {
          if (
            !personal &&
            !r.snacks.has(item) &&
            (!item.locked || hasKey(r, item)) &&
            (activated[seat] === item ||
              (item.lootKind && r.shape.contactCollider(item.body.collider(0), 1)))
          ) {
            r.snacks.add(item);
            if (item.rewards) {
              r.usedPickups.add(item);
              // Keys and checkpoint credit stay available to every seat.
              // The chest holds only one set of expendable equipment.
              if (winners.get(item) !== r) continue;
              item.rewardsTaken = true;
              for (const reward of item.rewards) {
                equip(r, reward, false);
                if (reward.edible || reward.drinkable) sprintForSnack(r, reward);
              }
            }
          }
          continue;
        }
        // Running past somebody else's gear must not silently equip it.
        // Consumables can be shared. A personal kit stays with its builder.
        if (!canOperate(item, r)) continue;
        if (
          item.pickupOnly &&
          !item.keyType &&
          item.creator !== undefined &&
          item.creator !== seat &&
          activated[seat] !== item
        )
          continue;
        const claimed =
          item.creator === seat &&
          item.pickupOnly &&
          !r.usedPickups.has(item) &&
          reachDistance(item, r.shape, r.body) <= actionReach;
        if (
          item.fieldTool &&
          !r.usedPickups.has(item) &&
          (claimed || activated[seat] === item || r.shape.contactCollider(item.body.collider(0), 1))
        ) {
          impact.mark(item.body.translation(), "pickup");
          wear(r, item, item.fieldTool);
          item.spent = true;
          r.usedPickups.add(item);
          continue;
        }
        const snack = (item.edible || item.drinkable) && !r.snacks.has(item);
        // Overlapping canopies choose the slowest descent.
        const canopy = item.pickupOnly && !r.usedPickups.has(item) && improvesGlide(r, item);
        if (
          item.pickupOnly &&
          rigs.includes(item.name) &&
          !r.usedPickups.has(item) &&
          (claimed || activated[seat] === item || r.shape.contactCollider(item.body.collider(0), 1))
        ) {
          if (r.rig) continue;
          for (const tool of highTools) r.tools.delete(tool);
          r.rig = item;
          item.spent = true;
          r.usedPickups.add(item);
          continue;
        }
        const fuel =
          item.pickupOnly && (item.thrust || item.balloonLift) && !r.usedPickups.has(item);
        const key = item.pickupOnly && item.keyType && !r.usedPickups.has(item);
        const activate = activated[seat] === item && item.pickupOnly;
        if (
          (!snack && !canopy && !fuel && !key) ||
          (!activate && !claimed && !r.shape.contactCollider(item.body.collider(0), 1))
        )
          continue;
        const built = item.creator !== undefined;
        if (single) item.spent = true;
        if (personal || built || fuel || key) r.usedPickups.add(item);
        if (fuel || canopy) equip(r, item, personal || built);
        if (snack) {
          r.snacks.add(item);
          sprintForSnack(r, item);
        }
      }
      if (sandbox) continue;
      // Only a used personal object counts, once. Shared props and
      // another player's creations never satisfy this requirement.
      for (const item of buildsBySeat[seat]) {
        if (item.fieldTool || item.climbingChalk) continue;
        if (
          item === r.standing ||
          item === r.mode?.item ||
          item === r.cargo?.item ||
          (r.usedPickups.has(item) && !rigs.includes(item.name)) ||
          (activated[seat] === item &&
            !item.stalled &&
            (events.some((e) => e.device === item) || fired.has(item)))
        )
          creditUse(seat, item);
      }
      if (land) {
        if (r.standing?.landingKit) {
          solve(seat, r.standing.landingKit);
          const position = r.standing.body.translation();
          r.safetyStage =
            r.safetyDecks.findIndex((q) => Math.abs(q.y - (position.y - r.standing!.h / 2)) < 1) +
            1;
        } else if (r.safetyDecks.length && r.grace && y + 24 > r.safetyDecks[0].y + 10)
          r.safetyStage = 0;
        const launch = launches.get(r);
        if (launch) {
          if (launch.at.y - y >= 12) {
            solve(seat, launch.item);
            // Allow a launch off the bank to cross the challenge boundary.
            if (r.solutions.has(launch.item.useKey)) launches.delete(r);
          }
          if (r.body.linvel().y >= 0 || r.mode) launches.delete(r);
        }
        const limit = land.challenges.find((c) => !r.solved.has(c.kind));
        // The on-screen current returns a racer to the exposed side.
        // A shared mount stays available to the other five racers.
        if (limit && x > limit.right - 18) {
          if (r.mode) leaveMode(r);
          r.body.setTranslation({ x: limit.right - 18, y }, true);
          r.body.setLinvel({ x: Math.min(0, r.body.linvel().x), y: r.body.linvel().y }, true);
          continue;
        }
      }
      if (goal && !r.collected) {
        if (
          r.layer !==
          (parcelCarrier
            ? objectLayer(parcelCarrier)
            : (parcel?.layer ?? terrain.layerBelow(goal.x, goal.y)))
        )
          continue;
        if (!touchesParcel({ x, y }, goal)) continue;
        r.collected = true;
      }
      if (land && (x < land.finish.x || Math.abs(y + 24 - land.finish.y) > 6) && !r.mode) continue;
      if (r.layer !== terrain.ledges.length || (terrain.path && r.rested - terrain.base > ascent))
        continue;
      if (requireSwitch && !r.switched) continue;
      if (snackGoal && snackCount(r) < snackGoal) continue;
      const tagged =
        flagCarrier &&
        !flagCarrier.fixed &&
        r.shape.contactCollider(flagCarrier.body.collider(0), 1);
      // A tall animal's saddle can sit above the flag. Only count a pilot
      // on the actual summit this tick, never on a later flyover of it.
      const flying = r.mode?.item.flying;
      if (flying && !(landedPilots & r.bit)) continue;
      const atHeight = Math.abs(y - finish.y) < 54 || (flying && finish === terrain.flag);
      if (
        tagged ||
        (land ? x >= land.finish.x && atHeight : Math.abs(x - finish.x) < 30 && atHeight)
      ) {
        if (!usedOwnCreations(seat)) continue;
        leaveMode(r);
        releaseCargo(r);
        r.finished = true;
        r.body.setEnabled(false);
      }
    }
    const devices = sharedDevices();
    const free = props.filter(
      (p) => pickupWeight(p) !== "impossible" && !racers.some((r) => r.cargo?.item === p),
    );
    for (const item of [...props]) {
      // Once a chassis sinks, its last road velocity must not drag the
      // parcel and finish along underwater. Retire it after all six contacts.
      const sinks =
        item.animal ||
        (item.roadRide && !item.waterRide) ||
        (item.handling === "push" &&
          !item.waterRide &&
          !floatsFreely(item) &&
          (item.courseSurface || item.courseCargo || item.noun === "boat")) ||
        (!item.floating && free.includes(item));
      if (
        item.fixed ||
        !sinks ||
        !overWater(item.body.translation().x) ||
        item.body.translation().y <= water + 40
      )
        continue;
      if (requireSwitch && devices.includes(item) && item.handling === "carry") {
        // Losing a portable switch must not lock out unfinished runners.
        // Keep the device letter and each player's credit. As with other
        // sunken cargo, leave the race markers behind.
        detachMarkers(item);
        for (const at of switchReturns(item)) {
          if (!fits(item, at, item, 0)) continue;
          item.body.setTranslation(at, true);
          item.body.setRotation(0, true);
          item.body.setLinvel({ x: 0, y: 0 }, true);
          item.body.setAngvel(0, true);
          world.propagateModifiedBodyPositionsToColliders();
          notices.push(
            "Switch " +
              String.fromCharCode(65 + devices.indexOf(item)) +
              " returned to the starting bank.",
          );
          break;
        }
      } else {
        for (const r of racers) if (r.mode?.item === item) leaveMode(r);
        remove(item);
      }
    }
    // Occupied supports can still sink. Exclude them only from grab targets,
    // preserving cargo numbers and keeping portable switches usable in hand.
    const availableCargo = free.filter((p) => !racers.some((r) => r.mode?.item === p));
    const actions = props.filter(
      (item) =>
        !item.bound &&
        !item.binding &&
        !item.spent &&
        ((manualSprayer(item) &&
          !racers.some((r) => r.cargo?.item === item) &&
          (reachableFire(item, props) || sprayLandscape(item, props))) ||
          (devices.includes(item) && item.courseControl !== "plate") ||
          item.pickupOnly ||
          (modeFor(item) &&
            !racers.some(
              (r) => r.cargo?.item === item || (r.mode?.item === item && r.mode.kind !== "Climb"),
            ))),
    );
    for (const [seat, r] of racers.entries()) {
      r.nearby = findTargets(
        r,
        r.finished || r.cargo || r.mode ? [] : carryables(seat, availableCargo),
        r.cargoOptions,
        r.chosenCargo,
      );
      const source = fastener(r);
      r.tieGround = undefined;
      if (source && !r.finished) {
        const pool = props.includes(source) ? props : crossings[seat];
        const options = r.deviceOptions;
        options.length = 0;
        r.target = undefined;
        let nearest = Infinity;
        for (const item of pool) {
          const distance = tieDistance(r, source, item);
          if (!Number.isFinite(distance)) continue;
          options.push(item);
          if (distance < nearest) {
            nearest = distance;
            r.target = item;
          }
        }
        if (r.chosenDevice && options.includes(r.chosenDevice)) r.target = r.chosenDevice;
        else r.chosenDevice = undefined;
        if (!r.target) r.tieGround = groundContact(r, source);
        continue;
      }
      const available = actions.filter(
        (p) =>
          canOperate(p, r) &&
          (!devices.includes(p) || canPress(p, r)) &&
          !(p.usedParts?.includes("switch") && devices.includes(p) && !modeFor(p)) &&
          !(p.usedParts?.includes("board") && !devices.includes(p)) &&
          // Everyone can use an open route. The lock still needs a key.
          (!p.locked || (!r.mode && p.doorway && p.passage && p.climbPath) || hasKey(r, p)) &&
          (!r.mode || p.pickupOnly || devices.includes(p)) &&
          (!p.pickupOnly ||
            (!r.snacks.has(p) && !r.usedPickups.has(p) && (!p.fallSpeed || improvesGlide(r, p)))),
      );
      const held = r.cargo?.item;
      if (
        !r.mode &&
        held &&
        props.includes(held) &&
        !held.spent &&
        manualSprayer(held) &&
        (reachableFire(held, props) || sprayLandscape(held, props))
      )
        available.push(held);
      for (const support of crossings[seat]) {
        if (support.spent || support.binding || support.bound) continue;
        if (support.pickupOnly) {
          if (!r.usedPickups.has(support) && (!support.fallSpeed || improvesGlide(r, support)))
            available.push(support);
        } else if (
          support.trigger === "device" ||
          (!r.mode &&
            ((support !== held && modeFor(support)) ||
              (manualSprayer(support) &&
                (reachableFire(support, crossings[seat]) ||
                  sprayLandscape(support, crossings[seat])))))
        )
          available.push(support);
      }
      r.target = findTargets(r, r.finished ? [] : available, r.deviceOptions, r.chosenDevice);
      if (r.nearby !== r.chosenCargo) r.chosenCargo = undefined;
      if (r.target !== r.chosenDevice) r.chosenDevice = undefined;
    }
    return { events, notices };
  }
  function step(direction: number, jump: boolean, down = false, dropPressed = false) {
    if (won || lostObject) return;
    refreshCircuits(!hero.isFixed());
    wakeNearby();
    for (const prop of [...props]) {
      const body = prop.body,
        { y } = body.translation();
      if (y > 650) {
        remove(prop);
        continue;
      }
      if (prop.magnetic) attract(prop);
      if (prop.fixed || hand?.handle === body.handle) continue;
      const inWater = y + prop.h / 2 > water;
      if (prop.swimming && inWater && !prop.mood && !prop.interest) {
        turnAtBank(prop);
      }
      if (prop.lift || prop.returns || prop.winged) {
        turnAtEdge(prop);
        if (prop.lift) carry(prop);
      }
      if (prop.thrust) {
        // Steer toward the aimed velocity. Leave room for impacts and wind to push back.
        const heading = body.rotation() + outlet(prop).angle;
        const v = body.linvel();
        const vx = Math.cos(heading) * prop.thrust;
        const vy = Math.max((skyTop + prop.h / 2 + 4 - y) * 8, Math.sin(heading) * prop.thrust);
        body.setLinvel(
          { x: v.x + (vx - v.x) * 0.08, y: v.y + (vy - v.y) * 0.08 - 1300 * world.timestep },
          true,
        );
      } else if (
        (!prop.needsPower || prop.energized) &&
        !prop.broken &&
        !prop.locked &&
        !prop.sleeping &&
        (!prop.swimming || inWater || prop.flying) &&
        (prop.flying || prop.speed)
      ) {
        const v = body.linvel();
        const pursues =
          prop.interest ||
          prop.role ||
          prop.kitchen === "chef" ||
          prop.animal ||
          prop.mood ||
          prop.respondsToFire;
        const steer =
          (!prop.propelled || prop.mood) &&
          canTurn(prop) &&
          (!prop.canopy || prop.mood || prop.respondsToFire);
        const speed = (steer ? follow(prop) : prop.speed) * (prop.coating === "muddy" ? 0.35 : 1);
        const drive =
          prop.wheels && !prop.flying ? traction(prop) : prop.propelled || pursues ? 0.36 : 0.08;
        body.setLinvel({ x: v.x + (speed - v.x) * drive, y: v.y }, true);
      }
      if (prop.fallSpeed) {
        // Quadratic air drag opposes descent. A suspended load adds weight through the rope.
        const v = body.linvel();
        if (v.y > 0) {
          const drag = 1300 * (v.y / prop.fallSpeed) ** 2;
          body.setLinvel({ x: v.x, y: Math.max(0, v.y - drag * world.timestep) }, true);
        }
      }
      if (inWater) floatBody(prop, y);
    }
    const pressed = jump && !jumpHeld;
    jumpHeld = jump;
    if (hero.isFixed()) return advance();
    ({ grace, launchCooldown, launchDrift, standing, dropping, facing, stride } = drive(
      hero,
      courier,
      playerGroups,
      { grace, launchCooldown, launchDrift, standing, dropping, facing, stride },
      direction,
      pressed,
      down,
      dropPressed,
    ));
    const heatEvent = advance();
    if (heatEvent === "burned") return heatEvent;
    const { x, y } = hero.translation();
    if (y > water + 5) {
      home();
      return "splash";
    }
    if (lostObject) return;
    const goal = pickup();
    if (goal && !collected) {
      if (touchesParcel({ x, y }, goal)) {
        collected = true;
        return "collected";
      }
      return heatEvent;
    }
    if (requiredCargo && held() !== requiredCargo) return heatEvent;
    if (taskFinish) {
      if (!unlock) return heatEvent;
      won = true;
      return "won";
    }
    const finish = finishPoint();
    const tagged =
      flagCarrier && !flagCarrier.fixed && courier.contactCollider(flagCarrier.body.collider(0), 1);
    if (!flagSwitch && (tagged || (Math.abs(x - finish.x) < 30 && Math.abs(y - finish.y) < 54))) {
      won = true;
      return "won";
    }
    return heatEvent;
  }
  // Direct collider queries also see the maker's paused placements before a physics step.
  function traceBeam(source: Idea, from: Point, angle: number, ignore?: Prop) {
    const heading = outlet(source).angle + angle;
    const eye = source.optic === "eye" ? source.h * 0.24 : 0;
    const origin = { x: from.x + Math.sin(angle) * eye, y: from.y - Math.cos(angle) * eye };
    const points: Point[] = [];
    const revealed = new Set<Prop>();
    const hidden: Prop[] = [];
    const receivers: Prop[] = [];
    const illuminated = new Set<Prop>();
    const blockers: R.Collider[] = [];
    const smoke: { at: Point; shape: R.Ball }[] = [];
    for (const p of props) {
      if (p === source || p === ignore || p.passage) continue;
      if (p.smoky) {
        const at = plume(p, p.body.translation(), p.body.rotation());
        smoke.push({ at, shape: new R.Ball(at.radius) });
      }
      if (p.sensor === "sundial") receivers.push(p);
      if (p.opacity < 1) hidden.push(p);
      else if (p.material !== "glass") blockers.push(p.body.collider(0));
    }
    world.forEachCollider((c) => {
      if (!c.parent()) blockers.push(c);
    });
    for (let i = -9; i <= 9; i++) {
      const a = heading + i * 0.017;
      const dir = { x: Math.cos(a), y: Math.sin(a) };
      const ray = new R.Ray(origin, dir);
      let reach = source.beam;
      for (const blocker of blockers) {
        const t = blocker.castRay(ray, reach, true);
        if (t >= 0) reach = t;
      }
      for (const { at, shape } of smoke) {
        const t = shape.castRay(ray, at, 0, reach, true);
        if (t >= 0) reach = t;
      }
      for (const p of receivers) {
        if (!illuminated.has(p) && p.body.collider(0).castRay(ray, reach + 0.01, true) >= 0)
          illuminated.add(p);
      }
      for (const p of hidden) {
        if (!revealed.has(p) && p.body.collider(0).castRay(ray, reach, true) >= 0) revealed.add(p);
      }
      points.push({ x: origin.x + dir.x * reach, y: origin.y + dir.y * reach });
    }
    return { origin, points, revealed, illuminated };
  }
  function refreshCircuits(running = false, restored = false) {
    const turbines = props.filter((p) => p.sensing && p.windPowered);
    const dials = props.filter((p) => p.sensing && p.sensor === "sundial");
    for (const receiver of [...turbines, ...dials]) receiver.powerSource = false;
    function emit(source: Prop, activate: (receiver: Prop) => void) {
      if (turbines.length && source.airflow) {
        const { targets } = traceWind(source, restored);
        for (const turbine of turbines) {
          if (turbine.powerSource || !targets.has(turbine.body)) continue;
          activate(turbine);
          if (running && pending(turbine)) openFlag(turbine, "blown", [source.name]);
        }
      }
      if (!dials.length || (!source.beam && !source.glow)) return;
      const at = source.body.translation();
      const beam =
        source.beam && source.opacity ? traceBeam(source, at, source.body.rotation()) : undefined;
      for (const dial of dials) {
        if (
          dial === source ||
          dial.powerSource ||
          (!beam?.illuminated.has(dial) && !glowReaches(source, dial))
        )
          continue;
        const p = dial.body.translation();
        dial.lightAngle = Math.atan2(p.y - at.y, p.x - at.x) - dial.body.rotation();
        activate(dial);
        if (running && pending(dial)) openFlag(dial, "lit", [source.name]);
      }
    }
    for (const pad of props) {
      if (!pad.sensing || pad.sensor === "sundial" || pad.windPowered) continue;
      const angle = pad.body.rotation();
      const top = (other: R.Collider) => {
        const hit = pad.body.collider(0).contactCollider(other, 1);
        return hit && hit.normal1.x * Math.sin(angle) - hit.normal1.y * Math.cos(angle) > 0.75;
      };
      let count = !hero.isFixed() && top(courier) ? 1 : 0;
      const loads = running && pending(pad) ? (count ? ["courier"] : []) : undefined;
      for (const item of props) {
        if (item.fixed || !top(item.body.collider(0))) continue;
        count++;
        loads?.push(item.name);
      }
      pad.readingCount = count;
      pad.powerSource = count >= (pad.sensor === "abacus" ? 2 : 1);
      if (pad.powerSource && loads) openFlag(pad, "loaded", loads);
    }
    distributePower(props, turbines.length || dials.length ? emit : undefined);
  }
  function freeze() {
    const state = {
      hand,
      facing,
      stride,
      dropping,
      grace,
      launchCooldown,
      launchDrift,
      won,
      start,
      flag,
      parcel,
      collected,
      singleCreation,
      zoneLeft,
      taskFinish,
      firstDone,
      unlock,
    };
    const cargoIndex = requiredCargo ? props.indexOf(requiredCargo) : -1;
    const protectedIndex = protectedObject ? props.indexOf(protectedObject) : -1;
    const finishIndex = flagCarrier ? props.indexOf(flagCarrier) : -1;
    const secondIndex = secondTask ? props.indexOf(secondTask) : -1;
    const switchIndex = flagSwitch ? props.indexOf(flagSwitch) : -1;
    const carrierIndex = parcelCarrier ? props.indexOf(parcelCarrier) : -1;
    const bytes = world.takeSnapshot();
    // Undo restores bodies but must retain the original component ledger.
    for (const p of props) p.usedParts ??= [];
    const layout = props.map(({ body, ...idea }) => ({
      handle: body.handle,
      idea: { ...idea, streams: undefined },
    }));
    const handle = hero.handle;
    return () => {
      const restored = R.World.restoreSnapshot(bytes);
      world.free();
      world = restored;
      ecology.reset();
      terrainAnchor = undefined;
      hero = world.getRigidBody(handle);
      standing = undefined;
      courier = hero.collider(0);
      props.length = 0;
      for (const { handle, idea } of layout)
        props.push({ ...idea, body: world.getRigidBody(handle) });
      ({
        hand,
        facing,
        stride,
        dropping,
        grace,
        launchCooldown,
        launchDrift,
        won,
        start,
        flag,
        parcel,
        collected,
        singleCreation,
        zoneLeft,
        taskFinish,
        firstDone,
        unlock,
      } = state);
      lostObject = undefined;
      requiredCargo = props[cargoIndex];
      protectedObject = props[protectedIndex];
      flagCarrier = props[finishIndex];
      flagSwitch = props[switchIndex];
      secondTask = props[secondIndex];
      parcelCarrier = props[carrierIndex];
    };
  }
  return {
    held,
    letGo,
    pickUp,
    activate,
    reachable,
    get standing() {
      return standing;
    },
    get facing() {
      return facing;
    },
    get stepping() {
      return stride > 0;
    },
    bounds,
    ropes,
    cablePosts,
    busy,
    ropeAt,

    racers,
    lineUp,
    sandbox,
    setSandboxSeat,
    raceDevices,
    remotelyControlled,
    poweredByControl,
    controls,
    dockedBank,
    carryables,
    fastener,
    nearestDevice,
    hasKey,
    keySource,
    nextCollectible,
    isCollectible,
    snackCount,
    get snackGoal() {
      return snackGoal;
    },
    set snackGoal(n: number) {
      snackGoal = Math.min(n, snackCount());
    },
    openingGoal,
    get requireSwitch() {
      return requireSwitch;
    },
    set requireSwitch(value: boolean) {
      requireSwitch = value && raceDevices().length > 0;
    },
    magneticTargets,
    refreshRaceWind() {
      for (const source of props) {
        if (!source.airflow) continue;
        source.streams = undefined;
        traceWind(source);
      }
    },
    get staging() {
      return staging;
    },
    terrain,
    ecology,
    launchReady,
    canRecover,
    objectLayer,
    crossings,
    buildsBySeat,
    sharedBuilds,
    buildCrossing,
    classTaken,
    words,
    series: !!match,
    blocksLastRoute,
    startRace() {
      // Legacy “each” phrases keep their wire slot and one shared body.
      for (const source of props)
        if (source.perRacer) Object.assign(source, source.perRacer, { perRacer: undefined });
      if (!land)
        world.createCollider(
          R.ColliderDesc.cuboid(spanWidth / 2, 24).setTranslation(midstream, riverbed + 24),
        );
      for (const p of terrain.ledges)
        decks.push(
          world.createCollider(
            R.ColliderDesc.cuboid(p.width / 2, 5)
              .setTranslation(p.x + p.width / 2, p.y + 5)
              .setSolverGroups((layerBit(p.layer) << 16) | layerBit(p.layer))
              .setCollisionGroups(0),
          ),
        );
      for (const item of props) prepareSharedItem(item);
      staging = false;
      syncMachines(false);
      if (flagCarrier) flag = flagSpot(flagCarrier);
      for (const r of racers) {
        r.firstAscent = undefined;
        r.facing = Math.sign(openingGoal().x - start.x) || 1;
        r.spawn = { ...start };
        r.body.setTranslation(start, true);
      }
      if (sandbox) for (let i = 1; i < racers.length; i++) setSandboxSeat(i, false);
      world.propagateModifiedBodyPositionsToColliders();
    },
    race,
    impacts: impact.marks,
    dispose() {
      impact.dispose();
      world.free();
    },
    get hero() {
      return hero;
    },
    freeze,
    traceBeam,
    canRestore(idea: Idea, at: Point, angle: number) {
      world.propagateModifiedBodyPositionsToColliders();
      const shape = geometry(idea);
      let clear = true;
      world.forEachCollider((collider) => {
        if (!collider.isEnabled()) return;
        // Resting contacts can overlap slightly after a solver step.
        const contact = collider.contactShape(shape, at, angle, 0);
        if (contact && contact.distance < -2) clear = false;
      });
      return clear;
    },
    syncPositions() {
      world.propagateModifiedBodyPositionsToColliders();
      refreshCircuits(false, true);
    },
    restoreGrip(carrier: Prop, cargo: Prop, length: number) {
      const a = carrier.body.translation(),
        b = cargo.body.translation();
      if (
        !carrier.lift ||
        !canLift(carrier, cargo) ||
        props.some((p) => p.grip?.cargo === cargo.body.handle) ||
        Math.hypot(a.x - b.x, a.y + ropeOffset(carrier) - b.y) > length + 5
      )
        return false;
      attach(carrier, cargo, length);
      return true;
    },
    canDrink,
    canFeed,
    pursuit,
    routeError,
    pending,
    get secondTask() {
      return secondTask;
    },
    set secondTask(prop: Prop | undefined) {
      secondTask =
        taskFinish && flagSwitch && prop && prop !== flagSwitch && flagTask(prop)
          ? prop
          : undefined;
    },
    get firstDone() {
      return firstDone;
    },
    get unlock() {
      return unlock;
    },
    get flagSwitch() {
      return flagSwitch;
    },
    set flagSwitch(prop: Prop | undefined) {
      firstDone = undefined;
      secondTask = undefined;
      unlock = undefined;
      flagSwitch = prop && flagTask(prop) ? prop : undefined;
      taskFinish = false;
    },
    get taskFinish() {
      return taskFinish;
    },
    set taskFinish(value: boolean) {
      taskFinish = value && !!flagSwitch;
    },
    zoneWidth,
    get zoneLeft() {
      return zoneLeft;
    },
    set zoneLeft(value: number | undefined) {
      zoneLeft = value;
    },
    zoneStart(x: number) {
      return Math.round(Math.max(0, Math.min(1000 - zoneWidth, x - zoneWidth / 2)));
    },
    // Restrict player actions only. Physics and transformations can cross the strip.
    blocked(idea: Idea, at: Point, angle: number) {
      if (zoneLeft === undefined || hero.isFixed()) return false;
      const radius = idea.round
        ? idea.w / 2
        : (Math.abs(Math.cos(angle)) * idea.w + Math.abs(Math.sin(angle)) * idea.h) / 2;
      return at.x + radius > zoneLeft && at.x - radius < zoneLeft + zoneWidth;
    },
    get singleCreation() {
      return singleCreation;
    },
    set singleCreation(value: boolean) {
      singleCreation = value;
    },
    get parcel() {
      return pickup();
    },
    get parcelCarrier() {
      return parcelCarrier;
    },
    parcelSpot,
    carrierAt(at: Point) {
      return props.findLast((p) => p.body.collider(0).containsPoint(at));
    },
    get collected() {
      return racers.length ? racers.every((r) => r.collected) : collected;
    },
    setParcel(at?: Point, carrier?: Prop) {
      parcelCarrier = carrier;
      parcel = carrier ? undefined : at;
      collected = false;
    },
    castLength(rod: Prop) {
      const hit = cargoBelow(rod);
      return hit ? Math.max(0, hit.timeOfImpact - ropeOffset(rod)) : 260;
    },
    rainDistance(source: Prop, x: number) {
      const limit =
        (x > channel(x).left && x < channel(x).right ? water : 480) - source.body.translation().y;
      return Math.min(limit, rainHit(source, x)?.timeOfImpact ?? limit);
    },
    flagSpot,
    get flag() {
      return finishPoint();
    },
    get startPoint() {
      return start;
    },
    get flagAnchor() {
      return flag;
    },
    get requiredCargo() {
      return requiredCargo;
    },
    set requiredCargo(prop: Prop | undefined) {
      requiredCargo = prop?.handling === "carry" && prop !== flagCarrier ? prop : undefined;
    },
    get protectedObject() {
      return protectedObject;
    },
    set protectedObject(prop: Prop | undefined) {
      protectedObject = prop;
    },
    get lostObject() {
      return lostObject;
    },
    get flagCarrier() {
      return flagCarrier;
    },
    setRoute(from: Point, to: Point, carrier?: Prop) {
      if (racers.length) return;
      taskFinish = false;
      secondTask = undefined;
      flagCarrier = carrier;
      start = from;
      flag = { ...to, attachmentPoint: "Single", rigidity: terrain.flag.rigidity };
      if (racers.length) stageRace();
      else home();
    },
    hold(active: boolean) {
      hero.setBodyType(active ? R.RigidBodyType.Fixed : R.RigidBodyType.Dynamic, true);
    },
    props,
    fits,
    edit,
    drop,
    step,
    remove,
    removeRacePiece,
    dt: world.timestep,
    reset() {
      activatedClasses.clear();
      for (const prop of [...props]) remove(prop);
      firstDone = undefined;
      secondTask = undefined;
      unlock = undefined;
      lostObject = undefined;
      taskFinish = false;
      singleCreation = false;
      zoneLeft = undefined;
      start = initialStart;
      parcel = undefined;
      parcelCarrier = undefined;
      collected = false;
      flag = initialFlag;
      home();
    },
  };
}
