import { isCourseProfile } from "../terrain.ts";

// One pair per admitted guest connection. The host constructs its own
// binding, verifies the current wire and retires the receiver on disconnect.
// Never take a seat, generation, clock or world bounds from a guest.
export type EventBinding = Readonly<{
  game: string;
  mode: "Race" | "Sandbox" | "quick";
  shareItems: boolean;
  epoch: number;
  membership: number;
  seat: number;
}>;

export type EventFrame = {
  round: number; // turn() includes all previous rematches
  phase: "build" | "ready" | "race" | "result";
  tick: number;
  seed: number;
  bounds: { left: number; right: number; ceiling: number; riverbed: number };
};

type Refusal = (reason: "invalid" | "stale" | "gap", round: number) => void;
type Action =
  | ["keys", number, number, number, number, number]
  | ["buildCrossing", number, string, [number, number]?]
  | ["claim", number, string];
const protocol = 1;
const maxSequence = 0xffff_ffff;
const windowSize = 64;
export const staleTicks = 60;
const uint = (value: unknown, max = maxSequence): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max;

// Same reserved bits as the shared step decoder in party.ts.
export const validMask = (value: unknown): value is number =>
  uint(value, 0x3fffffff) && (value & 0xffe00) === 0;

function valid(binding: EventBinding, frame: EventFrame) {
  return (
    typeof binding.game === "string" &&
    binding.game.trim().length > 0 &&
    binding.game.length <= 128 &&
    ["Race", "Sandbox", "quick"].includes(binding.mode) &&
    typeof binding.shareItems === "boolean" &&
    uint(binding.epoch) &&
    binding.epoch > 0 &&
    uint(binding.membership) &&
    binding.membership > 0 &&
    uint(binding.seat, 5) &&
    binding.seat > 0 &&
    uint(frame.round) &&
    isCourseProfile(frame.seed) &&
    (frame.phase === "ready" || frame.phase === "race") &&
    uint(frame.tick, binding.mode === "quick" ? 2399 : Number.MAX_SAFE_INTEGER) &&
    (frame.phase !== "ready" || frame.tick === 0)
  );
}

function payload(
  mode: EventBinding["mode"],
  frame: EventFrame,
  tick: number,
  packet: unknown,
): Action | undefined {
  if (!Array.isArray(packet) || packet.length > 6 || packet[1] !== frame.round) return;
  const [kind, round, value, sample, viewed, stamp] = packet;
  // Bind the key sample to the sending simulation tick. The displayed
  // frame may trail that sample. A browser's performance.now() can be zero
  // or fractional, and is only an offset hint to the host scheduler.
  if (
    kind === "keys" &&
    packet.length === 6 &&
    validMask(value) &&
    sample === tick &&
    uint(viewed, tick) &&
    Number.isFinite(stamp) &&
    stamp >= 0
  )
    return [kind, round, value, sample, viewed, stamp];
  // startSandbox adopts the full Studio editor limit for multi-item lists.
  const limit = mode === "Sandbox" ? 128 : 64;
  if (typeof value !== "string" || value.length > limit || !value.trim()) return;
  if (mode === "quick")
    return kind === "claim" && packet.length === 3 && frame.phase === "race"
      ? [kind, round, value]
      : undefined;
  if (kind !== "buildCrossing") return;
  if (packet.length === 3) return [kind, round, value];
  if (mode !== "Sandbox" || packet.length !== 4 || !Array.isArray(sample) || sample.length !== 2)
    return;
  const [x, y] = sample;
  const { left, right, ceiling, riverbed } = frame.bounds;
  if (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= left &&
    x <= right &&
    y >= ceiling &&
    y <= riverbed
  )
    return [kind, round, value, [x, y]];
}

function refuse(packet: unknown, reason: Parameters<Refusal>[0], notify?: Refusal) {
  if (Array.isArray(packet) && packet[0] === "buildCrossing" && uint(packet[1]))
    notify?.(reason, packet[1]);
  return undefined;
}

// Each Ready and Race has its own ordered stream. A final Ready input in
// flight when P1 starts must never leave a gap in the new race stream.
function stream(binding: EventBinding, last: number) {
  const { game, mode, shareItems, epoch, membership, seat } = binding;
  const prefix = ["event", protocol, game, mode, shareItems, epoch, membership, seat];
  let previous: Pick<EventFrame, "round" | "phase" | "seed"> | undefined;
  return {
    prefix,
    next(frame: EventFrame) {
      if (!valid(binding, frame) || !uint(last)) return;
      if (!previous) return last + 1;
      if (previous.round > frame.round) return;
      if (previous.round < frame.round) return 1;
      if (previous.seed !== frame.seed) return;
      if (previous.phase === frame.phase) return last + 1;
      if (previous.phase === "ready") return 1;
    },
    record({ round, phase, seed }: EventFrame, seq: number) {
      previous = { round, phase, seed };
      last = seq;
    },
  };
}

export function eventSender(connection: EventBinding, last = 0) {
  const binding = { ...connection };
  const order = stream(binding, last);
  return (frame: EventFrame, packet: unknown[], notify?: Refusal): unknown[] | undefined => {
    const seq = order.next(frame);
    if (!seq || seq > maxSequence) return refuse(packet, "stale", notify);
    const data = payload(binding.mode, frame, frame.tick, packet);
    if (!data) return refuse(packet, "invalid", notify);
    order.record(frame, seq);
    return [...order.prefix, frame.round, frame.phase, frame.seed, frame.tick, seq, data];
  };
}

export function eventReceiver<T = void>(connection: EventBinding, last = 0) {
  const binding = { ...connection };
  const order = stream(binding, last);
  const saved = new Map<number, { content: string; decision: T }>();
  let lastTick = 0;
  return (
    frame: EventFrame,
    raw: unknown,
    apply: (seat: number, packet: unknown[]) => T,
    notify?: Refusal,
  ) => {
    if (!Array.isArray(raw) || raw.length !== 14 || !order.prefix.every((v, i) => raw[i] === v))
      return;
    const [round, phase, seed, tick, seq, packet] = raw.slice(8);
    const next = order.next(frame);
    if (!next || round !== frame.round || phase !== frame.phase || seed !== frame.seed)
      return refuse(packet, "stale", notify);
    if (!uint(seq) || !seq || !uint(tick, frame.tick)) return refuse(packet, "invalid", notify);
    const data = payload(binding.mode, frame, tick, packet);
    if (!data) return refuse(packet, "invalid", seq < next ? undefined : notify);
    const content = JSON.stringify([tick, data]);
    if (seq < next) {
      const prior = saved.get(seq);
      if (prior?.content === content) return { seq, duplicate: true, decision: prior.decision };
      return;
    }
    if (seq > next) return refuse(packet, "gap", notify);
    if (next === 1) {
      saved.clear();
      lastTick = 0;
    }
    // An expired genuine sample still occupied an ordered channel slot.
    // Consume that slot without applying it so fresh controls can follow.
    // A neutral release is safe even after a browser suspension.
    order.record(frame, seq);
    saved.delete(seq - windowSize);
    const viewed = data[0] === "keys" ? data[4] : tick;
    if (tick < lastTick || (data[2] !== 0 && frame.tick - viewed >= staleTicks))
      return refuse(packet, "stale", notify);
    lastTick = tick;
    const decision = apply(binding.seat, data);
    saved.set(seq, { content, decision });
    return { seq, duplicate: false, decision };
  };
}
