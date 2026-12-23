import { phaseTicks } from "./admission.ts";

// Authority data, never supplied by the attacker. Renew warning on any
// increased exposure. Include causal children and the last sustained tick.
export type Pulse = Readonly<{
  ordinal: number;
  warning: number;
  force: number;
  through: number;
  exposed: readonly Readonly<{ seat: number; lead: number }>[];
}>;

const controls = ["neutral", "left", "right", "jump", "release", "dismount", "exit"] as const;
export type Step = Readonly<{
  tick: number;
  move: (typeof controls)[number];
  // A jump or release may be combined with ordinary steering.
  steer?: -1 | 0 | 1;
  clearance: number;
  exclusive?: string;
  required?: boolean;
}>;
type Path = readonly Step[];
type Response = { seat: number; steps: Path };
export type Gate = { seat: number; tick: number; warning: number };

// Probe the live controller at the last viable initiation, from current
// footing and through landing. Only supply legal ordinary inputs, including
// editing exit, with minimum swept clearance from the entire moving field.
// Mark required held/neutral samples and each tick occupying an exclusive
// landing, grip or moving load. No rival help, future purchases or stale poses.
export type Sweep = (
  seat: number,
  pulses: readonly Pulse[],
  from: number,
  through: number,
) => readonly Path[] | undefined;

const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;
const tick = (n: number) => natural(n) && n < phaseTicks.run;

function validate(p: Pulse) {
  if (
    !natural(p.ordinal) ||
    !tick(p.warning) ||
    !tick(p.force) ||
    !tick(p.through) ||
    p.through < p.force ||
    !p.exposed.length ||
    p.exposed.length > 6
  )
    return "invalid pulse";
  const seen = new Set<number>();
  for (const { seat, lead } of p.exposed) {
    if (!natural(seat) || seat >= 6 || seen.has(seat) || !natural(lead)) return "invalid exposure";
    if (p.force - lead < p.warning + 60) return "short warning";
    seen.add(seat);
  }
}

function continuous(path: Path, from: number, through: number) {
  if (path.length < through - from + 1 || path.length > phaseTicks.run - from) return false;
  for (let i = 0; i < path.length; i++) {
    const step = path[i];
    if (
      !step ||
      step.tick !== from + i ||
      !controls.includes(step.move) ||
      (step.steer !== undefined && ![-1, 0, 1].includes(step.steer)) ||
      !Number.isFinite(step.clearance) ||
      step.clearance < 0 ||
      (step.exclusive !== undefined && (typeof step.exclusive !== "string" || !step.exclusive))
    )
      return false;
  }
  return true;
}

function conflict(path: Path, other: Path) {
  const start = Math.max(path[0].tick, other[0].tick);
  const end = Math.min(path[path.length - 1].tick, other[other.length - 1].tick);
  for (let t = start; t <= end; t++) {
    const grip = path[t - path[0].tick].exclusive;
    if (grip && grip === other[t - other[0].tick].exclusive) return true;
  }
  return false;
}

function certify(active: readonly Pulse[], sweep: Sweep) {
  const runners: {
    seat: number;
    hazards: { start: number; warning: number; through: number }[];
    choices: Path[];
  }[] = [];
  for (let seat = 0; seat < 6; seat++) {
    const hazards = active.flatMap((p) => {
      const exposure = p.exposed.find((e) => e.seat === seat);
      return exposure
        ? [{ start: p.force - exposure.lead, through: p.through, warning: p.warning }]
        : [];
    });
    if (!hazards.length) continue;
    const from = Math.min(...hazards.map((h) => h.start));
    const end = Math.max(...hazards.map((h) => h.through));
    const paths = sweep(seat, active, from, end);
    if (!paths || paths.length > 32) return "probe budget";
    const choices = paths.filter((p) => continuous(p, from, end));
    if (!choices.length) return `no escape for P${seat + 1}`;
    runners.push({ seat, hazards, choices });
  }

  // Bound search rather than automatically rejecting the last seat when a
  // first choice conflicts. Only exclusive reservations block another route.
  const responses: Response[] = [];
  let budget = 1024;
  function select(index: number): boolean {
    if (index === runners.length) return true;
    const { seat, choices } = runners[index];
    for (const steps of choices) {
      if (--budget < 0) return false;
      if (responses.some((r) => conflict(steps, r.steps))) continue;
      responses.push({ seat, steps });
      if (select(index + 1)) return true;
      responses.pop();
    }
    return false;
  }
  if (!select(0)) return budget < 0 ? "probe budget" : "incompatible landings";
  const gates: Gate[] = [];
  for (const [i, { seat, steps }] of responses.entries()) {
    const { hazards } = runners[i];
    for (const step of steps) {
      if (
        step.move === "neutral" &&
        !step.steer &&
        !step.required &&
        !hazards.some((h) => h.start === step.tick)
      )
        continue;
      const warning = Math.max(
        ...hazards.filter((h) => h.start <= step.tick).map((h) => h.warning),
      );
      gates.push({ seat, tick: step.tick, warning });
    }
  }
  gates.sort((a, b) => a.tick - b.tick || a.seat - b.seat);
  return { responses, gates };
}

const order = (a: Pulse, b: Pulse) => a.warning - b.warning || a.ordinal - b.ordinal;

// Use as a G09 recheck. The caller owns spend and independent harmless
// effects. Suppression cancels only a settled pulse, never its purchase.
// Re-run on changed support, new danger and before force.
export function planEscape(pending: readonly Pulse[], proposed: readonly Pulse[], sweep: Sweep) {
  const active: Pulse[] = [];
  const suppressed: { ordinal: number; reason: string }[] = [];
  const seen = new Set<number>();
  let plan: { responses: Response[]; gates: Gate[] } = { responses: [], gates: [] };
  function reason(p: Pulse) {
    if (seen.has(p.ordinal)) return "duplicate pulse";
    seen.add(p.ordinal);
    return validate(p);
  }
  for (const p of pending.toSorted(order)) {
    const next = reason(p) ?? certify([...active, p], sweep);
    if (typeof next === "string") suppressed.push({ ordinal: p.ordinal, reason: next });
    else {
      active.push(p);
      plan = next;
    }
  }
  let refusal: string | undefined;
  if (proposed.length) {
    const joint = [...active, ...proposed].sort(order);
    for (const p of proposed.toSorted(order)) {
      refusal = reason(p);
      if (refusal) break;
    }
    const next = refusal ?? certify(joint, sweep);
    if (typeof next === "string") refusal = next;
    else return { active: joint, suppressed, refusal, ...next };
  }
  return { active, suppressed, refusal, ...plan };
}

type Binding = {
  incident: number;
  coverage: string;
  controller: number;
  inputRevision: number;
  warningRevision: number;
};

export type Proof = {
  expected: Binding;
  cutoffMs: number;
  receipt?: Binding & {
    seat: number;
    tick: number;
    // Latest credible display in Run ticks, plus transit, sampling and skew.
    display: number;
    allowance: number;
    // Independent lower bounds after clock uncertainty, measured from display.
    sampleMs: number;
    forceMs: number;
    impactMs: number;
    // The ordered ingress supplies the contiguous high-water and the time
    // the entire prefix, closing sample and display receipt were available.
    closedThrough: number;
    highWater: number;
    receivedThrough: number;
    receivedMs: number;
    lostAt?: number;
    contradiction?: boolean;
  };
};

function decision(g: Gate, { expected: b, receipt: r, cutoffMs }: Proof) {
  if (
    !r ||
    r.seat !== g.seat ||
    r.tick !== g.tick ||
    !b.coverage ||
    r.coverage !== b.coverage ||
    !natural(b.incident) ||
    r.incident !== b.incident ||
    !natural(b.controller) ||
    r.controller !== b.controller ||
    !natural(b.inputRevision) ||
    r.inputRevision !== b.inputRevision ||
    !natural(b.warningRevision) ||
    r.warningRevision !== b.warningRevision
  )
    return "hold";
  if (r.contradiction) return "halt";
  if (
    !Number.isFinite(r.display) ||
    r.display < g.warning ||
    !Number.isFinite(r.allowance) ||
    r.allowance < 0 ||
    r.display + 30 + r.allowance > g.tick ||
    ![r.sampleMs, r.forceMs, r.impactMs].every((ms) => Number.isFinite(ms) && ms >= 500) ||
    r.closedThrough !== g.tick ||
    !natural(r.highWater) ||
    !natural(r.receivedThrough) ||
    r.receivedThrough < r.highWater ||
    !Number.isFinite(cutoffMs) ||
    !Number.isFinite(r.receivedMs) ||
    r.receivedMs < 0 ||
    r.receivedMs >= cutoffMs ||
    (r.lostAt !== undefined && (!Number.isFinite(r.lostAt) || r.lostAt <= g.tick))
  )
    return "hold";
  return "ready";
}

// Call at the original cutoff, before committing this sample. Positive
// closure includes voluntary silence. G11 handles the shared stop at J,
// without reopening that cutoff or issuing a fresh hold per seat.
export function readyThrough(
  plan: { gates: readonly Gate[] },
  through: number,
  read: (gate: Gate) => Proof | "cpu",
) {
  if (!tick(through)) return { kind: "halt" } as const;
  let first: number | undefined;
  const seats: number[] = [];
  for (const gate of plan.gates) {
    if (gate.tick > through || (first !== undefined && gate.tick > first)) break;
    const proof = read(gate);
    if (proof === "cpu") continue;
    const result = decision(gate, proof);
    if (result === "halt") return { kind: "halt" } as const;
    if (result === "hold") {
      first = gate.tick;
      seats.push(gate.seat);
    }
  }
  return first === undefined
    ? ({ kind: "ready" } as const)
    : ({ kind: "hold", tick: first, seats } as const);
}
