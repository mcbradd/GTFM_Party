import assert from "node:assert/strict";

// Independent measurements from the local camera. The required physics
// gate also checks every authority tick between the displayed frames.
export function wallSample(
  action: "walk" | "hold" | "repeat",
  samples: { x: number; y: number; t: number }[],
) {
  assert(samples.length >= 40 && samples[samples.length - 1].t - samples[0].t > 2000);
  let flights = 0;
  let peak = 0;
  let high = 0;
  let falling = false;
  let previous = 0;
  for (const [i, { x, y, t }] of samples.entries()) {
    const rise = y - 16.615;
    assert(i === 0 || (t > samples[i - 1].t && t - samples[i - 1].t < 200), "frame gap");
    assert(Math.abs(x - 55.665) < 0.01, "left the post");
    assert(rise > -0.01 && rise < 1.8, "outside the normal jump envelope");
    peak = Math.max(peak, rise);
    if (rise < 0.01) {
      falling = false;
      high = 0;
    } else {
      assert(i > 0 && action !== "walk");
      if (!high) flights++;
      if (rise < previous - 0.001) falling = true;
      assert(!falling || rise <= previous + 0.001, "rose again before landing");
      high = Math.max(high, rise);
    }
    previous = rise;
  }
  assert(!high, "no final landing");
  if (action === "hold") assert(flights === 1 && peak > 1.6);
  if (action === "repeat") assert(flights >= 2);
  return { action, flights, peak, frames: samples.length };
}
