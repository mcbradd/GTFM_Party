import { currentCourseGeneration, isCourseProfile, roomSeedCount } from "../terrain.ts";
import { validMask } from "./events.ts";

// From the admitted Race beginning, never from a recovery request. The six
// initial membership generations are in seat order. Zero means a CPU.
// Transport tokens, drafts and unaccepted inputs are not replay data.
export type RaceOrigin = {
  game: string;
  epoch: number;
  build: string;
  shareItems: boolean;
  policy: "Draw" | "Locked" | "Next" | "Replay";
  roomSeed: number;
  seed: number;
  members: readonly number[];
};

export type Cursor = Readonly<{
  version: 1;
  round: number;
  seed: number;
  tick: number;
  sequence: number;
  digest: number;
}>;
type Transfer = Readonly<{ authority: number; epoch: number; seats: readonly number[] }>;
type Diff = ["diff", Cursor, unknown[]];
type Phase = "build" | "ready" | "race" | "provisional" | "settled";
const uint = (n: unknown, max = 0xffff_ffff): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= max;

// Same corruption check as courseInspector. Authority always comes from the
// bound host wire, never from matching checksums alone.
export function checksum(previous: number, text: string) {
  for (let i = 0; i < text.length; i++)
    previous = Math.imul(previous ^ text.charCodeAt(i), 0x01000193);
  return previous >>> 0;
}

export function cursorMatches(cursor: Cursor, raw: unknown) {
  return (
    !!raw &&
    typeof raw === "object" &&
    Object.getPrototypeOf(raw) === Object.prototype &&
    Object.keys(raw).length === 6 &&
    Object.entries(cursor).every(
      ([key, value]) => Object.hasOwn(raw, key) && Reflect.get(raw, key) === value,
    )
  );
}

// Preserve the former room limits, counting the actual UTF-8 wire bytes.
// Never offer a prefix as a complete recovery. A long untimed live race can
// still finish and settle even after it no longer fits in memory.
function retention() {
  const history: Diff[] = [];
  const encoder = new TextEncoder();
  const size = (entry: Diff) => encoder.encode(JSON.stringify(entry)).byteLength;
  let bytes = 0;
  let full = false;

  return {
    record(cursor: Cursor, packet: unknown[]) {
      if (full) return;
      const prior = history.at(-1);
      if (
        prior &&
        prior[2][0] === "step" &&
        packet[0] === "step" &&
        Number(prior[2][2]) + Number(packet[2]) <= 16 &&
        JSON.stringify(prior[2].slice(3)) === JSON.stringify(packet.slice(3))
      ) {
        history.pop();
        bytes -= size(prior);
        packet = packet.with(2, Number(prior[2][2]) + Number(packet[2]));
      }
      const entry: Diff = ["diff", cursor, packet];
      bytes += size(entry);
      if (history.length < 16000 && bytes <= 6 * 1024 * 1024) history.push(entry);
      else {
        full = true;
        history.length = 0;
      }
    },
    get available() {
      return !full;
    },
    read: () => (full ? undefined : structuredClone(history)),
  };
}

function transition(
  phase: Phase,
  cursor: Cursor,
  packet: unknown[],
  locked: boolean,
): Phase | undefined {
  const [kind, round, value, seat] = packet;
  if (round !== cursor.round) return;
  switch (kind) {
    case "start":
      // party additionally regenerates the exact layout before accepting it.
      if (
        phase === "build" &&
        packet.length === 3 &&
        typeof value === "string" &&
        value.length <= 8192 &&
        value.startsWith(`#race=${currentCourseGeneration}.%5B${cursor.seed}%2C`)
      )
        return "ready";
      break;
    case "controller":
      if (phase !== "build" && packet.length === 4 && uint(value, 5) && value > 0 && uint(seat))
        return phase;
      break;
    case "buildCrossing":
      if (
        (phase === "ready" || phase === "race") &&
        packet.length === 4 &&
        uint(seat, 5) &&
        typeof value === "string" &&
        value.length <= 64 &&
        value.trim()
      )
        return phase;
      break;
    case "go":
      if (phase === "ready" && packet.length === 2) return "race";
      break;
    case "step":
      if (
        phase === "race" &&
        packet.length === 9 &&
        uint(value, 16) &&
        value > 0 &&
        Array.from(packet.slice(3)).every(
          (mask) =>
            Array.isArray(mask) &&
            mask.length === 3 &&
            validMask(mask[0]) &&
            uint(mask[1]) &&
            uint(mask[2]),
        )
      )
        return "race";
      break;
    case "finish":
      if (
        phase === "race" &&
        cursor.tick > 0 &&
        packet.length === 3 &&
        Array.isArray(value) &&
        value.length === 6 &&
        Array.from(value).every((t) => t === null || (uint(t, cursor.tick) && t > 0))
      )
        return "provisional";
      break;
    case "settled":
      if (phase === "provisional" && packet.length === 2) return "settled";
      break;
    case "next":
      if (
        phase === "settled" &&
        packet.length === 3 &&
        isCourseProfile(value) &&
        (!locked || cursor.seed === value)
      )
        return "build";
  }
}

export function raceCheckpoint(origin: RaceOrigin) {
  const { game, epoch, build, shareItems, policy, seed, roomSeed, members } = origin;
  if (
    typeof game !== "string" ||
    !/^[A-Z]{6}$/.test(game) ||
    typeof build !== "string" ||
    !build ||
    build.length > 128 ||
    !uint(epoch) ||
    !epoch ||
    typeof shareItems !== "boolean" ||
    !["Draw", "Locked", "Replay", "Next"].includes(policy) ||
    !isCourseProfile(seed) ||
    !uint(roomSeed, roomSeedCount - 1) ||
    !Array.isArray(members) ||
    members.length !== 6 ||
    !members[0] ||
    !Array.from(members).every((m) => uint(m))
  )
    return;

  const header = [1, "Race", game, epoch, build, shareItems, policy, seed, roomSeed, members];
  const active = [...members];
  const latest = [...members];
  const votes = new Set<number>();
  let retained: ReturnType<typeof retention> | undefined = retention();
  let authority = 0;
  let term = epoch;
  let cursor: Cursor = Object.freeze({
    version: 1,
    round: 0,
    seed,
    tick: 0,
    sequence: 0,
    digest: checksum(0x811c9dc5, JSON.stringify(header)),
  });
  let phase: Phase = "build";
  let stalled = false;

  function commit(
    raw: unknown,
    incoming?: { cursor: unknown; apply: (packet: unknown[]) => boolean },
  ): Diff | undefined {
    if (stalled || !Array.isArray(raw) || raw.length > 9) return;
    const next = transition(phase, cursor, raw, policy === "Locked");
    if (!next) return;
    const changed = raw[0] === "controller";
    if (changed) {
      const [, , id, member] = raw;
      if (id === authority || !latest[id] || (active[id] ? member !== 0 : member <= latest[id]))
        return;
    }
    const packet: unknown[] = raw.map((v) => (Array.isArray(v) ? Object.freeze([...v]) : v));
    Object.freeze(packet);
    const step = packet[0] === "step";
    const count = step ? Number(packet[2]) : 1;
    // Count and hash each physical step exactly once. This makes replay
    // independent of render frames and of adjacent equal-input compression.
    const content = JSON.stringify(step ? packet.with(2, 1) : packet);
    let digest = cursor.digest;
    for (let i = 0; i < count; i++) digest = checksum(digest, content);
    const after: Cursor = Object.freeze({
      version: 1,
      round: cursor.round + Number(next === "build"),
      seed: next === "build" ? Number(packet[2]) : cursor.seed,
      tick: next === "build" ? 0 : cursor.tick + (step ? count : 0),
      sequence: cursor.sequence + count,
      digest,
    });
    if (!uint(after.sequence)) return;
    if (incoming && (!cursorMatches(after, incoming.cursor) || incoming.apply(packet) !== true))
      return;
    retained?.record(after, packet);
    if (changed) {
      const [, , id, member] = raw;
      active[id] = member;
      if (member) latest[id] = member;
    }
    // A new provisional cursor requires fresh votes from its remaining humans.
    if (changed || next !== phase) votes.clear();
    phase = next;
    cursor = after;
    return ["diff", cursor, packet];
  }

  return {
    get members() {
      return Object.freeze([...latest]);
    },
    get controllers() {
      return Object.freeze([...active]);
    },
    get epoch() {
      return term;
    },
    // Called locally with directBallot.install's result, never with a wire
    // packet. The ballot authenticates votes. Recheck the local checkpoint
    // and electorate here before changing any part of the running session.
    transfer(decision: Transfer, restored: unknown) {
      if (stalled || authority !== 0 || !decision || !cursorMatches(cursor, restored)) return false;
      const { authority: successor, epoch: next, seats } = decision;
      if (
        !uint(next) ||
        next !== term + 1 ||
        !uint(cursor.sequence + 1) ||
        !Array.isArray(seats) ||
        seats.length > 5 ||
        seats.length * 2 <= latest.filter(Boolean).length ||
        !seats.includes(successor)
      )
        return false;
      // The ballot returns the sorted, unique set of participating humans.
      // A covered seat counts toward quorum but cannot vote or take command.
      let previous = 0;
      for (const id of seats) {
        if (!uint(id, 5) || id <= previous || !active[id]) return false;
        previous = id;
      }
      authority = successor;
      term = next;
      for (let id = 0; id < active.length; id++) if (!seats.includes(id)) active[id] = 0;
      votes.clear();
      // Bind subsequent commands and finish receipts to this exact cohort.
      // The old replay header cannot reproduce a locally installed election.
      retained = undefined;
      cursor = Object.freeze({
        ...cursor,
        sequence: cursor.sequence + 1,
        digest: checksum(cursor.digest, JSON.stringify(["transfer", term, authority, seats])),
      });
      return true;
    },
    get cursor() {
      return cursor;
    },
    get settled() {
      return phase === "settled";
    },
    get provisional() {
      return phase === "provisional";
    },
    get available() {
      return !!retained?.available && !stalled;
    },
    matches: (raw: unknown) => !stalled && cursorMatches(cursor, raw),
    replay: () => (stalled ? undefined : retained?.read()),
    append(packet: unknown[]) {
      if (packet[0] !== "settled") return commit(packet);
    },
    // Only the host wire supplies diffs. Confirm simulation acceptance
    // before advancing. Never skip over a broken or missing command.
    apply(raw: unknown, apply: (packet: unknown[]) => boolean) {
      if (
        Array.isArray(raw) &&
        raw.length === 3 &&
        raw[0] === "diff" &&
        commit(raw[2], { cursor: raw[1], apply })
      )
        return true;
      stalled = true;
      return false;
    },
    // Only after the reservation and replacement wire have been verified.
    rebind(seat: number, membership: number) {
      if (
        !uint(seat, 5) ||
        seat === authority ||
        !active[seat] ||
        !uint(membership) ||
        membership <= active[seat]
      )
        return false;
      votes.delete(seat);
      latest[seat] = active[seat] = membership;
      return true;
    },
    acknowledge(seat: number, membership: number, applied: unknown) {
      if (
        stalled ||
        phase !== "provisional" ||
        !uint(seat, 5) ||
        !active[seat] ||
        active[seat] !== membership ||
        !cursorMatches(cursor, applied)
      )
        return;
      votes.add(seat);
      if (active.every((member, i) => !member || votes.has(i)))
        return commit(["settled", cursor.round]);
    },
  };
}
