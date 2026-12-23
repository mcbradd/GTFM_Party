import { isCourseProfile } from "../terrain.ts";
import { type Cursor, cursorMatches, type RaceOrigin } from "./checkpoint.ts";
import type { EventBinding } from "./events.ts";

// This is the last agreed human roster, never a list of currently open links.
// The expired authority still counts towards the majority. A zero in members
// means an original CPU seat. Temporary cover changes controller only.
export type ElectionRecord = Readonly<
  Pick<RaceOrigin, "game" | "epoch" | "shareItems" | "members"> & {
    authority: number;
    checkpoint: Cursor;
  }
>;
export type ElectionVoter = EventBinding & { readonly controller: number };
export type ElectionStatus =
  | Readonly<{ kind: "pending" | "stopped"; checkpoint: Cursor }>
  | Readonly<{
      kind: "quorum" | "installed";
      checkpoint: Cursor;
      authority: number;
      epoch: number;
    }>;

export const recoveryMs = 13_000;
const uint = (n: unknown, max = 0xffff_ffff): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= max;

function confirmedCursor(raw: Cursor) {
  if (
    raw?.version !== 1 ||
    !uint(raw.round) ||
    !isCourseProfile(raw.seed) ||
    !uint(raw.tick) ||
    !uint(raw.sequence) ||
    !uint(raw.digest)
  )
    return;
  const { version, round, seed, tick, sequence, digest } = raw;
  const cursor = Object.freeze({ version, round, seed, tick, sequence, digest });
  if (cursorMatches(cursor, raw)) return cursor;
}

// One attempt per bound survivor, retained through peer reconnects. Start
// only after fencing the old authority. All timestamps use the same local
// monotonic clock, starting at the last trusted host contact, before detection.
// Like Raft §5.2, safety relies on each participant voting once per term.
// There is no retry or smaller electorate after a split.
export function raceElection(record: ElectionRecord, local: ElectionVoter, lostAt: number) {
  const { game, epoch, authority, shareItems } = record;
  const confirmed = confirmedCursor(record.checkpoint);
  if (
    !confirmed ||
    typeof game !== "string" ||
    !/^[A-Z]{6}$/.test(game) ||
    !uint(epoch, 0xffff_fffe) ||
    !epoch ||
    typeof shareItems !== "boolean" ||
    !uint(authority, 5) ||
    !Array.isArray(record.members) ||
    record.members.length !== 6 ||
    !record.members[authority] ||
    !Array.from(record.members).every((m) => uint(m)) ||
    !Number.isFinite(lostAt) ||
    lostAt < 0 ||
    lostAt > Number.MAX_SAFE_INTEGER - recoveryMs
  )
    return;
  const checkpoint = confirmed;
  const members: readonly number[] = Object.freeze([...record.members]);
  const majority = Math.floor(members.filter(Boolean).length / 2) + 1;
  const eligible = (seat: unknown): seat is number =>
    uint(seat, 5) && seat !== authority && members[seat] !== 0;
  // Only the transport supplies this binding. A token, packet or forwarded
  // tally cannot stand in for a vote observed directly on the bound wire.
  const bound = (peer: ElectionVoter) =>
    peer?.game === game &&
    peer.mode === "Race" &&
    peer.shareItems === shareItems &&
    peer.epoch === epoch &&
    eligible(peer.seat) &&
    peer.membership === members[peer.seat] &&
    peer.controller === peer.membership;
  if (!bound(local)) return;
  const self = local.seat;
  const next = epoch + 1;
  const votes = new Map<number, number>();
  let status: ElectionStatus = Object.freeze({ kind: "pending", checkpoint });
  let clock = lostAt;

  function stop(): ElectionStatus {
    if (status.kind !== "installed") status = Object.freeze({ kind: "stopped", checkpoint });
    return status;
  }

  function advance(now: number) {
    if (
      status.kind === "installed" ||
      status.kind === "stopped" ||
      !Number.isFinite(now) ||
      now < clock
    )
      return false;
    clock = now;
    if (now - lostAt >= recoveryMs) {
      stop();
      return false;
    }
    return true;
  }

  function count(voter: number, candidate: unknown) {
    if (!eligible(candidate) || votes.has(voter)) return false;
    votes.set(voter, candidate);
    if (
      votes.get(candidate) === candidate &&
      [...votes.values()].filter((seat) => seat === candidate).length >= majority
    ) {
      status = Object.freeze({ kind: "quorum", checkpoint, authority: candidate, epoch: next });
    }
    return true;
  }

  return {
    cast(candidate: number, now: number) {
      if (!advance(now) || !count(self, candidate)) return;
      return Object.freeze([
        "elect",
        1,
        game,
        next,
        authority,
        shareItems,
        members,
        checkpoint,
        self,
        candidate,
      ] as const);
    },
    receive(peer: ElectionVoter, raw: unknown, now: number) {
      if (
        !advance(now) ||
        !bound(peer) ||
        peer.seat === self ||
        !Array.isArray(raw) ||
        raw.length !== 10
      )
        return false;
      const [kind, version, match, term, previous, sharing, roster, cursor, voter, candidate] = raw;
      return (
        kind === "elect" &&
        version === 1 &&
        match === game &&
        term === next &&
        previous === authority &&
        sharing === shareItems &&
        voter === peer.seat &&
        Array.isArray(roster) &&
        roster.length === members.length &&
        members.every((member, i) => roster[i] === member) &&
        cursorMatches(checkpoint, cursor) &&
        count(voter, candidate)
      );
    },
    status(now: number): ElectionStatus {
      advance(now);
      return status;
    },
    // Only after locally replaying the confirmed record. A quorum by itself
    // never settles a finish or grants a second chance at restoration.
    install(successor: ElectionVoter, restored: unknown, now: number) {
      if (
        !advance(now) ||
        status.kind !== "quorum" ||
        !bound(successor) ||
        successor.seat !== status.authority
      )
        return false;
      if (!cursorMatches(checkpoint, restored)) {
        stop();
        return false;
      }
      status = Object.freeze({ ...status, kind: "installed" });
      return true;
    },
    stop,
  };
}
