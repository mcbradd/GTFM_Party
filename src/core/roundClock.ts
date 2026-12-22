// All seats consume the same ordered physics ticks. Only the first valid
// arrival fixes the deadline. A tie or later arrival never extends it.
export function roundClock() {
  let deadline = Infinity;
  let arrivals = 0;
  return {
    finish(tick: number) {
      // The race calls this exactly once per seat after validation.
      if (++arrivals === 1) deadline = tick * 2;
      if (arrivals === 6) deadline = tick;
    },
    remaining(tick: number) {
      return Math.max(0, deadline - tick);
    },
    label(tick: number, dt: number) {
      return deadline === Infinity
        ? "↑ " + Math.floor(tick * dt) + "s"
        : "↓ " + Math.ceil(this.remaining(tick) * dt) + "s";
    },
  };
}
