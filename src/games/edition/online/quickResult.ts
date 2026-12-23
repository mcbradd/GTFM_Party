import { raceScores } from "../../../core/raceScores.ts";
import type { QuickReceipt } from "../maker/finish.ts";
import { phaseTicks } from "./admission.ts";
import { authorityLease, leaseMs } from "./lease.ts";
import type { QuickBinding } from "./quickWire.ts";

type Room = QuickBinding & {
  host: boolean;
  started: boolean;
  connected: boolean;
  review: boolean;
  seed: number;
  members: readonly number[];
  controllers: readonly number[];
};
const positive = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 0xffff_ffff;
const seats = [0, 1, 2, 3, 4, 5];
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;
const vector = (v: unknown): v is unknown[] =>
  Array.isArray(v) && v.length === 6 && seats.every((i) => Object.hasOwn(v, i));

function copy(raw: unknown, maker: number): QuickReceipt | undefined {
  if (
    !record(raw) ||
    Object.keys(raw).length !== 5 ||
    raw.kind !== "receipt" ||
    raw.mode !== "quick" ||
    raw.maker !== maker ||
    !vector(raw.ticks) ||
    !vector(raw.points)
  )
    return;
  const ticks = raw.ticks;
  if (
    !ticks.every(
      (v): v is number | null =>
        v === null ||
        (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < phaseTicks.run),
    )
  )
    return;
  const points = raceScores(maker, ticks);
  if (!raw.points.every((v, i) => v === points[i])) return;
  return Object.freeze({
    kind: "receipt",
    mode: "quick",
    maker,
    ticks: Object.freeze([...ticks]),
    points: Object.freeze(points),
  });
}
function same(a: QuickReceipt, b: QuickReceipt) {
  return a.maker === b.maker && a.ticks.every((t, i) => t === b.ticks[i]);
}

// One room, host fixed at P1. All current human controllers confirm the
// independently replayed result, then a NEW challenge needs a majority of
// the original humans. Only a settled prefix may enter a recovery recap.
export function quickResult(view: Room, start: number, match = 1) {
  const { host, game, build, epoch, seat, membership, seed } = view;
  const members = [...view.members];
  const active = [...members];
  const initial = authorityLease(epoch, members, start);
  if (
    !initial ||
    !positive(match) ||
    members[0] !== 1 ||
    !positive(membership) ||
    host !== (seat === 0) ||
    (seat !== null && (!seats.includes(seat) || !members[seat])) ||
    new Set(members.filter(Boolean)).size !== members.filter(Boolean).length
  )
    throw RangeError("Invalid Quick electorate");
  const lease = initial;
  const { majority } = lease;
  let live = true,
    clock = start,
    heard = start,
    serial = 0,
    confirmed = 0,
    after = 0;
  const local: QuickReceipt[] = [];
  let remote: QuickReceipt[] = [];
  let final = 0;
  let deadline = Infinity;
  const rounds = new Map<number, { sent: number; votes: Set<number> }>();
  function stop() {
    live = false;
    rounds.clear();
    return false;
  }
  function valid(now: number): boolean {
    if (!live || !Number.isFinite(now) || now < clock) return stop();
    clock = now;
    if ((host ? !lease.live(now) : now - heard >= 5000) || now >= deadline) return stop();
    return true;
  }
  function tick(room: Room, now: number) {
    const next = room.controllers;
    if (
      !valid(now) ||
      !room.started ||
      !room.connected ||
      room.game !== game ||
      room.build !== build ||
      room.epoch !== epoch ||
      room.seed !== seed ||
      room.host !== host ||
      room.seat !== seat ||
      room.membership !== membership ||
      room.members.length !== 6 ||
      !members.every((m, i) => m === room.members[i]) ||
      next.length !== 6 ||
      next[0] !== members[0] ||
      new Set(next.filter(Boolean)).size !== next.filter(Boolean).length ||
      next.filter(Boolean).length < majority ||
      (seat !== null && (room.review ? host || next[seat] !== 0 : next[seat] !== membership))
    )
      return stop();
    for (const i of seats) {
      const m = next[i];
      if (active[i] === m) continue;
      if (active[i] && !lease.retire(i, active[i])) return stop();
      if (m !== 0 && (m <= Math.max(...members) || !lease.review(i, m))) return stop();
      active[i] = m;
      rounds.clear();
      after = 0;
    }
    return true;
  }
  tick(view, start);
  function commit() {
    deadline = Infinity;
    confirmed++;
    after = 0;
    rounds.clear();
  }
  function align() {
    if (local.some((r, i) => remote[i] && !same(r, remote[i]))) return stop();
    confirmed = Math.min(local.length, final);
    return true;
  }
  function envelope() {
    return { kind: "quickResult", protocol: 1, game, build, epoch, seed, match, serial };
  }
  function pulse(now: number) {
    if (!host || !valid(now)) return;
    const probe = lease.pulse(now);
    if (!probe) return;
    serial = Number(probe[2]);
    for (const [id, r] of rounds) if (now - r.sent >= 2000 || serial - id >= 16) rounds.delete(id);
    rounds.set(serial, { sent: now, votes: new Set([0]) });
    return { ...envelope(), confirmed, receipts: local.slice() };
  }
  function receive(from: number | null, raw: unknown, now: number) {
    if (
      !valid(now) ||
      !record(raw) ||
      raw.kind !== "quickResult" ||
      raw.protocol !== 1 ||
      raw.game !== game ||
      raw.build !== build ||
      raw.seed !== seed ||
      raw.epoch !== epoch ||
      raw.match !== match ||
      !positive(raw.serial)
    )
      return;
    const id = raw.serial;
    if (host) {
      if (
        !from ||
        !seats.includes(from) ||
        raw.seat !== from ||
        !active[from] ||
        raw.membership !== active[from] ||
        Object.keys(raw).length !== 11
      )
        return;
      const round = rounds.get(id);
      if (!round || now - round.sent >= 2000 || round.votes.has(from)) return;
      const pending = local[confirmed];
      if (pending) {
        const ack = copy(raw.receipt, confirmed);
        if (!ack || !same(ack, pending)) return;
      } else if (raw.receipt !== null) return;
      round.votes.add(from);
      lease.confirm(from, active[from], ["present", epoch, id, active[from]], now);
      if (!pending) return;
      if (after && id > after && round.votes.size >= majority) commit();
      else if (!after && active.every((m, i) => !m || round.votes.has(i))) after = serial;
      return;
    }
    if (
      from !== 0 ||
      id <= serial ||
      Object.keys(raw).length !== 10 ||
      !Array.isArray(raw.receipts) ||
      raw.receipts.length > 6 ||
      raw.receipts.length < remote.length ||
      typeof raw.confirmed !== "number" ||
      !Number.isInteger(raw.confirmed) ||
      raw.confirmed < final ||
      raw.receipts.length < raw.confirmed ||
      raw.receipts.length > raw.confirmed + 1
    )
      return;
    const rows: QuickReceipt[] = [];
    for (const item of raw.receipts) {
      const row = copy(item, rows.length);
      if (!row) return;
      if (remote[row.maker] && !same(remote[row.maker], row)) {
        stop();
        return;
      }
      rows.push(row);
    }
    remote = rows;
    final = raw.confirmed;
    serial = id;
    heard = now;
    if (!align() || seat === null || active[seat] !== membership) return;
    return {
      ...envelope(),
      seat,
      membership,
      receipt: remote[final] ? (local[final] ?? null) : null,
    };
  }
  return {
    tick,
    pulse,
    receive,
    stop,
    offer(current: number, receipt: QuickReceipt, now: number) {
      if (
        !valid(now) ||
        current !== match ||
        local.length >= 6 ||
        (host && local.length > confirmed)
      )
        return false;
      const row = copy(receipt, local.length);
      if (!row) return false;
      local.push(row);
      if (!host) return align();
      rounds.clear();
      deadline = now + leaseMs;
      if (majority === 1) commit();
      return true;
    },
    rematch(next: number, now: number) {
      if (!valid(now) || confirmed !== 6 || !positive(next) || next !== match + 1) return false;
      match = next;
      rounds.clear();
      local.length = remote.length = 0;
      final = confirmed = 0;
      return true;
    },
    settled: (current: number, contest: number) =>
      current === match && seats.includes(contest) && contest < confirmed,
    read: () => ({
      live,
      stopped: !live,
      majority,
      pending: local[confirmed] ?? null,
      recap: Object.freeze({ match, receipts: Object.freeze(local.slice(0, confirmed)) }),
    }),
  };
}
