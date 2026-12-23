import type { Cursor } from "./checkpoint.ts";

// From the last successful challenge's send time. Leave the G06b guest's
// five-second silence window and both polling intervals inside 13 seconds.
export const leaseMs = 6500;
const freshMs = 2000;
const positive = (v: unknown, max = 0xffff_ffff): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v > 0 && v <= max;

export function presenceReply(raw: unknown, epoch: number, member: number, previous: number) {
  if (
    Array.isArray(raw) &&
    raw.length === 3 &&
    raw[0] === "presence" &&
    raw[1] === epoch &&
    positive(epoch) &&
    positive(member) &&
    positive(raw[2], Number.MAX_SAFE_INTEGER) &&
    raw[2] > previous
  )
    return ["present", epoch, raw[2], member] as const;
}

// A response proves only that this host is still in touch with one bound
// human. It never constitutes a finish acknowledgement or an election vote.
// The local authority contributes one seat. Every challenge is independent.
export function authorityLease(
  epoch: number,
  agreed: readonly number[],
  start: number,
  authority = 0,
  controllers: readonly number[] = agreed,
) {
  if (
    !positive(epoch) ||
    !Array.isArray(agreed) ||
    agreed.length !== 6 ||
    !agreed[0] ||
    !Array.from(agreed).every((m) => m === 0 || positive(m)) ||
    (authority !== 0 && !positive(authority, 5)) ||
    !Array.isArray(controllers) ||
    controllers.length !== 6 ||
    !controllers[authority] ||
    (authority !== 0 && controllers[0] !== 0) ||
    !Array.from(controllers).every((m, i) => m === 0 || m === agreed[i]) ||
    !Number.isFinite(start) ||
    start < 0
  )
    return;
  // The old host and covered humans still count in the denominator.
  const active = [...controllers];
  const latest = [...agreed];
  const majority = Math.floor(agreed.filter(Boolean).length / 2) + 1;
  const pending = new Map<number, { issued: number; seats: Set<number>; seal?: Cursor }>();
  let clock = start;
  let confirmed = start;
  let expired = false;
  let serial = 0;

  function live(now: number) {
    if (expired || !Number.isFinite(now) || now < clock) return false;
    clock = now;
    if (majority > 1 && now - confirmed >= leaseMs) {
      expired = true;
      pending.clear();
    }
    return !expired;
  }
  return {
    majority,
    live,
    get lastQuorum() {
      return confirmed;
    },
    retire(seat: number, member: number) {
      if (expired || seat === authority || !positive(seat, 5) || !member || active[seat] !== member)
        return false;
      active[seat] = 0;
      pending.clear();
      return true;
    },
    // Only the host invokes this after validating both the private reservation
    // and the applied catch-up cursor. Bind no earlier challenge to a new wire.
    review(seat: number, member: number) {
      if (
        expired ||
        seat === authority ||
        !positive(seat, 5) ||
        !latest[seat] ||
        active[seat] ||
        !positive(member) ||
        member <= latest[seat]
      )
        return false;
      active[seat] = member;
      latest[seat] = member;
      pending.clear();
      return true;
    },
    pulse(now: number, seal?: Cursor) {
      if (!live(now) || serial === Number.MAX_SAFE_INTEGER) return;
      // Overlap rounds for slow links. Only challenges issued after all
      // finish acknowledgements can carry the corresponding local cursor.
      for (const [id, round] of pending) if (now - round.issued >= freshMs) pending.delete(id);
      if (pending.size >= 16) pending.delete(serial - 15);
      serial++;
      pending.set(serial, { issued: now, seats: new Set([authority]), seal });
      return ["presence", epoch, serial];
    },
    confirm(seat: number, member: number, raw: unknown, now: number) {
      if (
        !live(now) ||
        seat === authority ||
        !positive(seat, 5) ||
        !member ||
        active[seat] !== member ||
        !Array.isArray(raw) ||
        raw.length !== 4 ||
        raw[0] !== "present" ||
        raw[1] !== epoch ||
        raw[3] !== member
      )
        return;
      const round = pending.get(raw[2]);
      if (!round || now - round.issued >= freshMs || round.seats.has(seat)) return;
      round.seats.add(seat);
      if (round.seats.size < majority) return;
      confirmed = round.issued;
      for (const id of pending.keys()) if (id <= raw[2]) pending.delete(id);
      return round.seal;
    },
  };
}
