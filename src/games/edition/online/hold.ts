import { onlineTransitTicks, phaseTicks, quickWindow } from "./admission.ts";
import type { readyThrough } from "./safety.ts";

type Hold = Omit<Extract<ReturnType<typeof readyThrough>, { kind: "hold" }>, "seats"> & {
  seats: readonly number[];
};
export type Intent = Readonly<{
  seat: number;
  controller: number;
  epoch: number;
  tick: number;
  seq: number;
  kind: "move" | "neutral" | "release" | "stamp";
  digest: string;
}>;
// Private adapter reconciliation includes refusals, loss and high-water.
// Entries name only accepted requests still waiting for their actual tick.
export type Prefix = {
  seat: number;
  controller: number;
  visibleMs: number;
  leaseMs: number;
  through: number;
  complete: boolean;
  salted: string;
  entries: readonly Intent[];
};
type Ack = { seat: number; seal: string; receivedMs: number; installedMs: number };
const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;
const time = (n: number) => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER;
const player = (n: number) => valid(n) && n < 6;
const same = (a: Intent, b: Intent) =>
  a.seat === b.seat &&
  a.seq === b.seq &&
  a.tick === b.tick &&
  a.epoch === b.epoch &&
  a.controller === b.controller &&
  a.kind === b.kind &&
  a.digest === b.digest;
const last = phaseTicks.run - 1;

// Per Run. G02 authenticates the controller generation and binds each digest
// to its immutable payload. Never send another seat's private record.
export function runHold(startMs: number, controller: (seat: number) => number) {
  let offset = startMs;
  let clock = quickWindow("run", offset);
  if (!clock) throw new RangeError("Invalid Run start");
  let next = 0,
    epoch = 1,
    closed = -1;
  const starts = (tick: number) => offset + (tick * 1000) / 60;
  const spent = new Set<number>(),
    incidents = new Set<number>();
  let failed = false,
    wakeDelay = 0;
  const stamps = new Set<number>();
  const seen = new Set<string>();
  const waiting = new Map<number, Intent[]>();
  const order = (a: Intent, b: Intent) => a.tick - b.tick || a.seat - b.seat || a.seq - b.seq;
  type Stop = Readonly<{
    tick: number;
    through: number;
    epoch: number;
    incident: number;
    seats: readonly number[];
    cursor: string;
    start: number;
    release: number;
  }>;
  let stop: Stop | undefined;
  let seal: string | undefined,
    sealedAt = 0;
  return {
    get stop() {
      return stop;
    },
    get epoch() {
      return epoch;
    },
    interrupted(now: number) {
      if (stop && now >= stop.release) failed = true;
      return failed;
    },
    sample(now: number) {
      const t = clock?.sample(now);
      return t === undefined || t <= closed || (stop && t > stop.through) ? undefined : t;
    },
    capture(command: Intent, receivedMs: number) {
      const { tick, seat, seq, kind, digest } = command;
      if (
        !player(seat) ||
        !valid(seq) ||
        !seq ||
        !valid(command.controller) ||
        command.controller !== controller(seat) ||
        !["move", "neutral", "release", "stamp"].includes(kind) ||
        !digest
      )
        return "invalid";
      if (
        command.epoch !== epoch ||
        tick <= closed ||
        tick < next ||
        (stop && (tick > stop.through || receivedMs < stop.start || tick === stop.tick))
      )
        return "closed";
      const admission = clock?.admit(seat, tick, receivedMs);
      if (admission !== "admit") return admission;
      const key = `${seat}/${command.controller}/${seq}`;
      if (seen.has(key)) return "duplicate";
      if (kind === "stamp") {
        if (stamps.has(seat)) return "pending";
        stamps.add(seat);
      }
      seen.add(key);
      const entries = waiting.get(tick) ?? [];
      entries.push(Object.freeze({ ...command }));
      waiting.set(tick, entries);
      return "custody";
    },
    begin(gate: Hold, incident: number, cursor: string, h: number) {
      const { tick, seats } = gate;
      if (
        stop ||
        gate.kind !== "hold" ||
        tick !== next ||
        tick > last ||
        !cursor ||
        !valid(incident) ||
        incidents.has(incident) ||
        !seats.length ||
        new Set(seats).size !== seats.length ||
        seats.some((s) => !player(s) || spent.has(s) || !controller(s)) ||
        !time(h) ||
        h < starts(tick + 1 + onlineTransitTicks) + wakeDelay ||
        !time(h + 2000)
      )
        return;
      incidents.add(incident);
      for (const s of seats) spent.add(s);
      // First old tick ending >= H+250 ms. Compare H to the end shifted
      // back exactly 15 ticks, avoiding rounding up twice at equality.
      let through = Math.max(tick, closed);
      while (through < last && starts(through + 1 - 15) < h) through++;
      stop = Object.freeze({
        epoch,
        incident,
        tick,
        seats: Object.freeze(seats.toSorted((a, b) => a - b)),
        through,
        cursor,
        start: h,
        release: h + 2000,
      });
      return stop;
    },
    seal(records: readonly Prefix[], now: number) {
      if (
        !stop ||
        seal ||
        records.length !== 6 ||
        !time(now) ||
        now < stop.start ||
        now < starts(stop.through + 1 + onlineTransitTicks) ||
        now >= stop.start + 1750
      )
        return;
      const commands = Array.from(waiting.values()).flat().sort(order);
      const roster = [];
      for (const record of records.toSorted((a, b) => a.seat - b.seat)) {
        const { seat, visibleMs, leaseMs, entries } = record;
        const expected = commands.filter((c) => c.seat === seat);
        if (
          seat !== roster.length ||
          record.controller !== controller(seat) ||
          !record.complete ||
          record.through !== stop.through ||
          !record.salted ||
          !time(visibleMs) ||
          !time(leaseMs) ||
          visibleMs >= leaseMs ||
          visibleMs >= starts(stop.through) ||
          (visibleMs < stop.start && stop.through !== last) ||
          entries.length !== expected.length ||
          !expected.every((c, i) => same(c, entries[i]))
        )
          return;
        roster.push([seat, record.controller, record.salted]);
      }
      closed = stop.through;
      seal = JSON.stringify(["run", stop, roster]);
      sealedAt = now;
      return seal;
    },
    // Require six verified seals and installation of the same schedule.
    // A CPU supplies the local confirmations. No reply changes a prior result.
    release(acks: readonly Ack[]) {
      if (failed || !stop || !seal || acks.length !== 6) return false;
      const fence = stop.start + 1750,
        restart = stop.release;
      if (
        !acks
          .toSorted((a, b) => a.seat - b.seat)
          .every(
            (a, i) =>
              a.seat === i &&
              a.seal === seal &&
              time(a.receivedMs) &&
              a.receivedMs >= sealedAt &&
              a.receivedMs < fence &&
              time(a.installedMs) &&
              a.installedMs >= a.receivedMs &&
              a.installedMs <= restart,
          )
      )
        return false;
      // A delayed authority wake cannot backdate execution or move an old cutoff.
      wakeDelay = stop.start - starts(stop.tick + 1 + onlineTransitTicks);
      offset += restart - stop.start;
      clock = quickWindow("run", offset);
      epoch++;
      seal = undefined;
      stop = undefined;
      return true;
    },
    // The ordinary 60 Hz consumer alone advances the cursor. Resolve each
    // returned batch once via G09/G10 against that tick's new world.
    take(now: number) {
      const due = clock?.cutoff(next);
      if (stop || due === undefined || !time(now) || now < due + wakeDelay) return;
      const tick = next++;
      const commands = (waiting.get(tick) ?? []).sort(order);
      waiting.delete(tick);
      for (const c of commands) if (c.kind === "stamp") stamps.delete(c.seat);
      return { tick, commands };
    },
  };
}
