import { drawWord } from "../contracts/c1.ts";
import { dt } from "../matter/solver.ts";

// The upper feeder and spill return form a closed 11 by 2 m loop.
// The boom's 1.5 m sector gear moves a rack along the log's travel.
// All positions are in metres, angles in radians until the gauge.
const left = 44,
  right = 55,
  top = 34,
  bottom = 32;
const span = right - left;
const circuit = 2 * (span + top - bottom);
const contact = 50 - left;
const radius = 1.5;
const rad = Math.PI / 180;
const end = 74 * rad;
const stop = 32 * rad;
const mass = 14;
const inertia = 12;

export async function forkPlan(seed: number) {
  const [slope, split, current] = await Promise.all(
    (["terrain", "relationships", "behavior"] as const).map((stream) => drawWord(seed, stream, 0)),
  );
  const wheelFirst = (split & 1) === 0;
  return Object.freeze({
    seed,
    wheelFirst,
    speed: (wheelFirst ? 3.96 : 2.54) + (current % 121) / 1000,
    start: (slope % 65) / 100,
    mooring: 56.1 + (slope % 8) / 20,
    hammerX: (wheelFirst ? 13 : 42) + (split % 8) / 4,
  });
}
export type ForkPlan = Awaited<ReturnType<typeof forkPlan>>;
export type Isolation = { flow?: false; load?: false; twig?: false };
function position(distance: number) {
  if (distance <= span) return { logX: left + distance, logY: bottom };
  if (distance <= span + 2) return { logX: right, logY: bottom + distance - span };
  if (distance <= 2 * span + 2) return { logX: right - (distance - span - 2), logY: top };
  return { logX: left, logY: top - (distance - 2 * span - 2) };
}

export function forkChannel(plan: ForkPlan, isolation: Isolation = {}) {
  const speed = isolation.flow === false ? 0 : plan.speed;
  const loaded = isolation.load !== false;
  const twig = isolation.twig !== false;
  let distance = plan.start,
    wheel = 0,
    soaked = 0,
    beaver = 0;
  let angle = 0,
    spin = 0,
    pushing = false,
    passed = false;
  let raftX = 61,
    far = false,
    pried = false;
  function read(impact = false) {
    return {
      ...position(distance),
      loaded,
      wheel,
      soaked,
      beaver,
      pried,
      impact,
      degrees: Math.round(angle / rad),
      raftX,
      far,
    };
  }
  return {
    read,
    step(pull = false) {
      // Flow turns the wheel. Its discharge soaks the twig. The beaver
      // has to reach and collect it before the rack can pass the stop.
      wheel = (wheel + (speed * dt) / 2) % (2 * Math.PI);
      if (twig) soaked = Math.min(1, soaked + (speed * dt) / (plan.wheelFirst ? 3 : 2));
      if (soaked === 1) beaver = Math.min(1, beaver + dt * 1.2);
      pried ||= pull;
      const free = pried || beaver === 1;
      let impact = false;
      if (loaded) {
        // Swept approach. An inelastic hit shares the log's momentum with
        // the pivot. A jam cannot tunnel the log through to the next lap.
        const next = distance + speed * dt;
        if (!passed && !pushing && next >= contact + radius * angle) {
          spin = (inertia * spin + mass * speed * radius) / (inertia + mass * radius * radius);
          pushing = true;
          impact = true;
        }
        if (!pushing) distance = next;
        if (distance >= circuit) {
          distance -= circuit;
          passed = false;
        }
      }
      if (pushing) {
        const drag = mass * 3 * (speed - radius * spin);
        spin += (dt * drag * radius) / (inertia + mass * radius * radius);
      } else if (!pried || !far) spin -= dt * 0.29;
      // Pulling the pawl also leaves the return ratchet engaged after
      // the first productive stroke. Pulling alone never drives a stroke.
      const limit = free ? end : stop;
      angle = Math.max(0, Math.min(limit, angle + spin * dt));
      if (angle === limit || angle === 0) spin = 0;
      if (pushing) {
        distance = contact + radius * angle;
        if (angle === end) {
          pushing = false;
          passed = true;
        }
      }
      const degrees = Math.round(angle / rad);
      far = degrees >= 60 || (far && degrees > 45);
      const target = far ? plan.mooring : 61;
      const travel = speed * dt;
      raftX += Math.max(-travel, Math.min(travel, target - raftX));
      return read(impact);
    },
  };
}
export type ForkState = ReturnType<ReturnType<typeof forkChannel>["read"]>;
