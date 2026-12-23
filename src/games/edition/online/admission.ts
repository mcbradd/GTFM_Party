// All times are on the monotonic authority clock in milliseconds. A room
// publishes the origin before the phase starts. Transit never extends input.
export const phaseTicks = Object.freeze({ orders: 900, make: 2160, run: 2400 });
export type QuickPhase = keyof typeof phaseTicks;
export type TimingDecision = "invalid" | "early" | "closed" | "admit" | "late";
export const onlineTransitTicks = 12;
const validTime = (ms: number) => Number.isFinite(ms) && ms >= 0 && ms <= Number.MAX_SAFE_INTEGER;

export function quickWindow(phase: QuickPhase, startMs: number) {
  if (!Object.hasOwn(phaseTicks, phase) || !validTime(startMs)) return;
  const count: number = phaseTicks[phase];
  const at = (tick: number) => startMs + (tick * 1000) / 60;
  if (!validTime(at(count + onlineTransitTicks))) return;
  const validTick = (tick: number) => Number.isInteger(tick) && tick >= 0 && tick < count;
  const cutoff = (tick: number) =>
    validTick(tick) ? at(tick + 1 + onlineTransitTicks) : undefined;
  let through = -1;
  let marker = -1;

  return {
    cutoff,
    // Compare against the same boundaries as admission. Multiplying a
    // fractional elapsed time back to ticks can round down at equality.
    sample(authorityMs: number) {
      if (!validTime(authorityMs) || authorityMs < startMs || authorityMs >= at(count)) return;
      let lo = 0,
        hi = count;
      while (hi - lo > 1) {
        const mid = Math.floor((hi + lo) / 2);
        if (authorityMs < at(mid)) hi = mid;
        else lo = mid;
      }
      return lo;
    },
    // Run after G02 authenticates the binding, phase and sequence. Arrival
    // comes from the adapter before batching, never from the command body.
    admit(seat: number, tick: number, receivedMs: number): TimingDecision {
      const end = cutoff(tick);
      if (
        !Number.isInteger(seat) ||
        seat < 0 ||
        seat >= 6 ||
        end === undefined ||
        !validTime(receivedMs)
      )
        return "invalid";
      if (tick <= through || receivedMs < marker) return "closed";
      if (receivedMs < at(tick)) return "early";
      return receivedMs < end ? "admit" : "late";
    },
    // The same ordered queue delivers this close-through marker. A delayed
    // callback may finalize a prefix but cannot move any original cutoff.
    seal(tick: number, nowMs: number) {
      const end = cutoff(tick);
      if (
        end === undefined ||
        tick <= through ||
        !validTime(nowMs) ||
        nowMs < end ||
        nowMs < marker
      )
        return false;
      through = tick;
      marker = nowMs;
      return true;
    },
  };
}
