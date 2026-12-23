import { phaseTicks } from "../online/admission.ts";
import type { Stamp } from "./edit.ts";

export type RunAction = Stamp | { lift: number; generation: number };
export type StampRequest = {
  seat: number;
  seq: number;
  tick: number;
  action: RunAction;
  slot: number;
};
export type StampRefusal = {
  seat: number;
  seq: number;
  reason: string;
  winner?: { seat: number; seq: number };
};
export type StampSeat = { spent: number; remaining: number; pending: boolean; ready: number };
type Decision<T> = { accepted: T[]; refused: StampRefusal[] };
const validTick = (n: number) => Number.isInteger(n) && n >= 0 && n < phaseTicks.run;
const positive = (n: number) => Number.isInteger(n) && n > 0 && n <= 0xffff_ffff;
const coordinate = (n: number) => Number.isInteger(n) && n >= -(2 ** 31) && n < 2 ** 31;

function valid(action: RunAction) {
  if (!action || typeof action !== "object" || Object.getPrototypeOf(action) !== Object.prototype)
    return false;
  const keys = Object.keys(action).length;
  if ("lift" in action) return keys === 2 && positive(action.lift) && positive(action.generation);
  return (
    keys === 4 &&
    typeof action.phrase === "string" &&
    action.phrase.length <= 128 &&
    action.phrase.trim().length > 0 &&
    coordinate(action.x) &&
    coordinate(action.y) &&
    Number.isInteger(action.turn) &&
    action.turn >= 0 &&
    action.turn < 65536
  );
}

// One Run, after G02 authenticates each command and G08 admits its tick.
// No mutation to paid slots until the complete sealed batch has a decision.
export function stampBank() {
  let through = -1;
  const seats = Array.from({ length: 6 }, () => ({
    spent: 0,
    ready: 0,
    seen: 0,
    pending: undefined as StampRequest | undefined,
  }));
  return {
    read: (): StampSeat[] =>
      seats.map(({ spent, ready, pending }) => ({
        spent,
        remaining: 3 - spent,
        ready,
        pending: !!pending,
      })),
    request(seat: number, seq: number, tick: number, action: RunAction) {
      if (
        !Number.isInteger(seat) ||
        seat < 0 ||
        seat >= 6 ||
        !positive(seq) ||
        !validTick(tick) ||
        !valid(action)
      )
        return "invalid";
      const row = seats[seat];
      if (seq <= row.seen) return "duplicate";
      row.seen = seq;
      if (tick <= through) return "closed";
      if (row.pending) return "busy";
      if (row.spent >= 3) return "exhausted";
      if (tick < row.ready) return "cooldown";
      row.pending = { seat, seq, tick, action: structuredClone(action), slot: row.spent };
      return "pending";
    },
    advance<T extends StampRequest>(
      tick: number,
      finished: readonly boolean[],
      resolve: (requests: StampRequest[]) => Decision<T>,
    ): Decision<T> {
      if (
        !validTick(tick) ||
        tick <= through ||
        finished.length !== 6 ||
        Array.from(finished).some((v) => typeof v !== "boolean")
      )
        throw new RangeError("Invalid stamp boundary");
      const eligible: StampRequest[] = [];
      const prior: StampRefusal[] = [];
      for (const { pending } of seats) {
        if (!pending || pending.tick > tick) continue;
        const { seat, seq } = pending;
        if (pending.tick !== tick || finished[seat])
          prior.push({ seat, seq, reason: finished[seat] ? "finished" : "closed" });
        else eligible.push(pending);
      }
      const result = eligible.length
        ? resolve(structuredClone(eligible))
        : { accepted: [], refused: [] };
      const decisions = [...result.accepted, ...result.refused];
      if (
        decisions.length !== eligible.length ||
        eligible.some((r) => !decisions.some((d) => d.seat === r.seat && d.seq === r.seq))
      )
        throw new Error("Incomplete stamp batch");
      for (const { seat } of result.accepted) {
        seats[seat].spent++;
        seats[seat].ready = tick + 45;
      }
      for (const { seat } of [...decisions, ...prior]) seats[seat].pending = undefined;
      through = tick;
      return { accepted: result.accepted, refused: [...prior, ...result.refused] };
    },
  };
}
