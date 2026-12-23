import { phaseTicks, quickWindow } from "../online/admission.ts";

// Coordinates in 1/1024 m, rotation in 1/65536 turns. The authority
// derives all dimensions, materials and effects from its own catalogue.
export type Stamp = { phrase: string; x: number; y: number; turn: number };
export type Print<T> = { stamp: Stamp; body: T };
type Inspect<T> = (stamp: Stamp, accepted: readonly Print<T>[]) => T | string;
const coordinate = (n: number) => Number.isInteger(n) && n >= -(2 ** 31) && n < 2 ** 31;
function valid(s: Stamp) {
  return (
    !!s &&
    typeof s === "object" &&
    Object.getPrototypeOf(s) === Object.prototype &&
    Object.keys(s).length === 4 &&
    typeof s.phrase === "string" &&
    s.phrase.trim().length > 0 &&
    s.phrase.length <= 128 &&
    coordinate(s.x) &&
    coordinate(s.y) &&
    Number.isInteger(s.turn) &&
    s.turn >= 0 &&
    s.turn < 65536
  );
}

// One authenticated stream, after G02 sequence and duplicate handling.
// Edits are accepted only behind an ordered close marker, including Go.
// The five spectators of Make continue moving their own private cursors.
export function makeTurn<T extends object>(maker: number, startMs: number, inspect: Inspect<T>) {
  const clock = quickWindow("make", startMs);
  if (!clock || !Number.isInteger(maker) || maker < 0 || maker >= 6)
    throw Error("Invalid maker turn");
  const last = phaseTicks.make - 1;
  const end = clock.cutoff(last);
  if (end === undefined) throw Error("Invalid Make cutoff");
  const edits: Print<T>[] = [];
  let closed = false;
  let pending: { tick: number; action: Stamp | "go" } | undefined;
  let revision = 0;

  return {
    read: () => ({
      maker,
      closed,
      revision,
      pending: !!pending,
      edits: structuredClone(edits),
      remaining: 6 - edits.length,
    }),
    request(seat: number, tick: number, receivedMs: number, action: Stamp | "go") {
      if (seat !== maker) return "maker";
      if (closed) return "closed";
      const decision = clock.admit(seat, tick, receivedMs);
      if (decision !== "admit") return decision;
      if (pending) return "busy";
      if (action !== "go") {
        if (!valid(action)) return "invalid";
        if (edits.length >= 6) return "exhausted";
      }
      pending = { tick, action: structuredClone(action) };
      return "pending";
    },
    advance(nowMs: number) {
      if (closed || !Number.isFinite(nowMs) || nowMs > Number.MAX_SAFE_INTEGER) return;
      if (!pending) {
        if (nowMs < end) return;
        closed = true;
        return "expired";
      }
      if (!clock.seal(pending.tick, nowMs)) return;
      const { action } = pending;
      pending = undefined;
      closed = nowMs >= end || action === "go";
      if (action === "go") return "go";
      const body = inspect({ ...action }, structuredClone(edits));
      if (typeof body === "string") return body;
      edits.push({ stamp: action, body: structuredClone(body) });
      revision++;
      return "accepted";
    },
  };
}
