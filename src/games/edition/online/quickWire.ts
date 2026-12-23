import type { MakeAction } from "../maker/edit.ts";
import type { RunAction } from "../maker/stampBank.ts";
import { countTicks } from "../maker/start.ts";
import type { TravelInput } from "../matter/travel.ts";
import { isCourseProfile } from "../terrain.ts";
import { phaseTicks, quickWindow } from "./admission.ts";

// The room supplies the live transport's binding, including seat zero for
// the host. Retire the pair on disconnect. Never derive a grant from a packet.
export type QuickBinding = Readonly<{
  game: string;
  build: string;
  epoch: number;
  membership: number;
  seat: number | null;
}>;
type Context = { match: number; contest: number; phase: "make" | "count" | "run"; seed: number };
export type QuickFrame = Readonly<
  Context & {
    startMs: number;
    through?: number; // last sealed tick of THIS phase, or -1
  }
>;
export type QuickCommand = {
  seat: number;
  seq: number;
  tick: number;
  input: TravelInput;
  action?: MakeAction | RunAction;
};
export type QuickPacket = QuickBinding &
  Context &
  QuickCommand & {
    kind: "event";
    protocol: 1;
    mode: "quick";
  };
type Receipt<T> = {
  seq: number;
  status: "admit" | "early" | "late" | "closed";
  duplicate: boolean;
  decision?: T;
};

const limit = 0xffff_ffff;
const windowSize = 64;
const phases = { make: 0, count: 1, run: 2 };
const uint = (n: unknown, max = limit): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max;
const positive = (n: unknown): n is number => uint(n) && n > 0;
const word = (s: unknown): s is string => typeof s === "string" && s.length <= 128 && !!s.trim();
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;
const fields = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const coordinate = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= -(2 ** 31) && n < 2 ** 31;
function validGrant(g: QuickBinding) {
  return (
    word(g.game) && word(g.build) && positive(g.epoch) && positive(g.membership) && uint(g.seat, 5)
  );
}
function binding({ game, build, epoch, membership, seat }: QuickBinding): QuickBinding {
  return { game, build, epoch, membership, seat };
}
function validContext(v: Record<string, unknown>): v is Record<string, unknown> & Context {
  return (
    positive(v.match) &&
    uint(v.contest, 5) &&
    isCourseProfile(v.seed) &&
    (v.phase === "make" || v.phase === "count" || v.phase === "run")
  );
}
function duration(phase: Context["phase"]) {
  return phase === "count" ? countTicks : phaseTicks[phase];
}
function compare(a: Context, b: Context) {
  return a.match - b.match || a.contest - b.contest || phases[a.phase] - phases[b.phase];
}
function compatible(a: Context, b: Context) {
  return a.match !== b.match || a.contest !== b.contest || a.seed === b.seed;
}

function clock(frame: QuickFrame) {
  if (!validContext(frame)) return;
  if (
    frame.through !== undefined &&
    frame.through !== -1 &&
    !uint(frame.through, duration(frame.phase) - 1)
  )
    return;
  // Count has the same 60 Hz sample and 12-tick transit as Run, but only
  // 90 valid slots. Keep G08's exact comparisons at fractional boundaries.
  return quickWindow(frame.phase === "count" ? "run" : frame.phase, frame.startMs);
}
export function quickSample(frame: QuickFrame, authorityMs: number) {
  const tick = clock(frame)?.sample(authorityMs);
  if (tick !== undefined && tick < duration(frame.phase)) return tick;
}

function intent(phase: Context["phase"], raw: unknown): MakeAction | RunAction | undefined {
  if (phase === "count") return;
  if (phase === "make" && (raw === "go" || raw === "proof" || raw === "undo" || raw === "aim"))
    return raw;
  if (!record(raw)) return;
  if (
    phase === "run" &&
    fields(raw, ["lift", "generation"]) &&
    positive(raw.lift) &&
    positive(raw.generation)
  ) {
    return { lift: raw.lift, generation: raw.generation };
  }
  if (
    fields(raw, ["phrase", "x", "y", "turn"]) &&
    word(raw.phrase) &&
    coordinate(raw.x) &&
    coordinate(raw.y) &&
    uint(raw.turn, 65535)
  ) {
    return { phrase: raw.phrase, x: raw.x, y: raw.y, turn: raw.turn };
  }
}

const header = [
  "kind",
  "protocol",
  "mode",
  "game",
  "build",
  "epoch",
  "membership",
  "seat",
  "match",
  "contest",
  "phase",
  "seed",
  "tick",
  "seq",
  "input",
];
function decode(grant: QuickBinding, raw: unknown): QuickPacket | undefined {
  if (!validGrant(grant) || !record(raw) || !validContext(raw)) return;
  const extra = Object.hasOwn(raw, "action");
  if (
    !fields(raw, extra ? [...header, "action"] : header) ||
    raw.kind !== "event" ||
    raw.protocol !== 1 ||
    raw.mode !== "quick" ||
    raw.game !== grant.game ||
    raw.build !== grant.build ||
    raw.membership !== grant.membership ||
    raw.epoch !== grant.epoch ||
    raw.seat !== grant.seat ||
    !uint(raw.seat, 5) ||
    !positive(raw.seq) ||
    !uint(raw.tick, duration(raw.phase) - 1)
  )
    return;
  const controls = raw.input;
  if (!record(controls)) return;
  const grip = Object.hasOwn(controls, "grip");
  if (
    !fields(controls, grip ? ["axis", "jump", "grip"] : ["axis", "jump"]) ||
    typeof controls.axis !== "number" ||
    !Number.isFinite(controls.axis) ||
    Math.abs(controls.axis) > 1 ||
    typeof controls.jump !== "boolean" ||
    (grip && typeof controls.grip !== "boolean")
  )
    return;
  const input: TravelInput = { axis: controls.axis, jump: controls.jump };
  if (typeof controls.grip === "boolean") input.grip = controls.grip;
  if (
    raw.phase === "make" &&
    (input.axis !== 0 || input.jump || input.grip || (extra && raw.seat !== raw.contest))
  )
    return;
  const { match, contest, seed, phase, seat, tick, seq } = raw;
  const packet: QuickPacket = {
    kind: "event",
    protocol: 1,
    mode: "quick",
    ...grant,
    seat,
    match,
    contest,
    seed,
    phase,
    tick,
    seq,
    input,
  };
  if (extra) {
    const action = intent(phase, raw.action);
    if (action === undefined) return;
    packet.action = action;
  }
  return packet;
}

export function quickSender(connection: QuickBinding, last = 0) {
  const grant = binding(connection);
  let previous: QuickPacket | undefined;
  return (frame: QuickFrame, tick: number, input: TravelInput, action?: MakeAction | RunAction) => {
    if (!uint(last) || !clock(frame) || tick <= (frame.through ?? -1)) return;
    if (
      previous &&
      (!compatible(frame, previous) ||
        compare(frame, previous) < 0 ||
        (compare(frame, previous) === 0 && tick < previous.tick))
    )
      return;
    const { match, contest, phase, seed } = frame;
    const packet = decode(grant, {
      kind: "event",
      protocol: 1,
      mode: "quick",
      ...grant,
      match,
      contest,
      phase,
      seed,
      seq: last + 1,
      tick,
      input,
      ...(action === undefined ? {} : { action }),
    });
    if (!packet) return;
    previous = { ...packet };
    last = packet.seq;
    return packet;
  };
}

// Reliable, ordered, one stream across phase transitions. A stale but valid
// packet occupies its original sequence, never a replacement gameplay tick.
// Return a gap to the adapter for resync. Only the authenticated connection
// may read its last 64 receipts, including timing refusals.
export function quickReceiver<T = void>(connection: QuickBinding, last = 0) {
  const grant = binding(connection);
  const history = new Map<number, { content: string; receipt: Receipt<T> }>();
  let previous: QuickFrame | undefined;
  let admitted = -1;
  return (
    frame: QuickFrame,
    raw: unknown,
    receivedMs: number,
    apply: (command: QuickCommand) => T,
    onGap?: (expected: number) => void,
  ): Receipt<T> | undefined => {
    const time = clock(frame);
    if (
      !time ||
      !uint(last) ||
      !Number.isFinite(receivedMs) ||
      receivedMs < 0 ||
      receivedMs > Number.MAX_SAFE_INTEGER
    )
      return;
    const packet = decode(grant, raw);
    if (!packet || !compatible(packet, frame) || compare(packet, frame) > 0) return;
    if (
      previous &&
      (!compatible(frame, previous) ||
        compare(frame, previous) < 0 ||
        (compare(frame, previous) === 0 && frame.startMs !== previous.startMs))
    )
      return;
    // Preserve the latest trusted marker even when the command turns out
    // to be a replay or is awaiting resync. A delayed callback may have
    // captured an older clock snapshot before the authority closed it.
    const nextPhase = !previous || compare(frame, previous) > 0;
    if (nextPhase) admitted = -1;
    const through = Math.max(frame.through ?? -1, nextPhase ? -1 : (previous?.through ?? -1));
    previous = { ...frame, through };
    const { seat, seq, tick, input, action } = packet;
    const content = JSON.stringify(packet);
    if (seq <= last) {
      const saved = history.get(seq);
      if (saved?.content === content) return { ...structuredClone(saved.receipt), duplicate: true };
      return;
    }
    if (seq !== last + 1) {
      onGap?.(last + 1);
      return;
    }
    const status =
      compare(packet, frame) < 0 || tick < admitted || tick <= through
        ? "closed"
        : time.admit(seat, tick, receivedMs);
    if (status === "invalid") return;
    last = seq;
    const receipt: Receipt<T> = { seq, duplicate: false, status };
    if (status === "admit") {
      admitted = tick;
      receipt.decision = apply({
        seat,
        seq,
        tick,
        input,
        ...(action === undefined ? {} : { action }),
      });
    }
    history.set(seq, { content, receipt: structuredClone(receipt) });
    history.delete(seq - windowSize);
    return receipt;
  };
}
