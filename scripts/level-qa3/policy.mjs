import { reader } from "../level-qa/read.mjs";

// Load the opening tape after the shared reader.

import { readFileSync } from "node:fs";

const opening = JSON.parse(readFileSync(new URL("openings.json", import.meta.url)));

export function layout(options = {}) {
  const { profile = 240279, x = 3116, y = profile === 240279 ? 78 : 52 } = options;
  return {
    profile,
    humans: [0, 1],
    reference: [structuredClone(opening[profile])],
    stone: 3170,
    bag: [x, y],
  };
}

export async function start(page, options = {}) {
  const ride = options.profile === 91918;
  for (const seat of [0, 1]) {
    const at = seat ? (ride ? 2094 : 1728) : ride ? 3744 : 2178;
    await page.evaluate(reader, { seat, at });
    await page.evaluate(firstRise, {
      seat,
      at,
      mode: seat ? (options.mode ?? "guided") : "guided",
    });
  }
  await page.evaluate(() => qa.start());
}

// Only text currently shown and this player's own controls and time are inputs.
function firstRise({ seat, at, mode }) {
  const q = seat ? qa.guest : qa;
  q.decisions = [];
  const pier = q.reader;
  let air, steer, release, side, upper;
  q.reader = {
    at,
    decide(goal, t) {
      const send = (mask = 0) => ({ mask });
      if (upper) return pier.decide(goal, t);
      const stance = mode === "adjust" ? 12 : 0;
      if (t < at + stance) return send(2);
      if (t < at + stance + 3) return send(4);
      if (!air && /Climbing|steer (left|right)|keep straight|release sides/i.test(goal)) {
        air = t;
        q.decisions.push(["active", t, goal]);
      }
      if (!air) return send();
      if (/Landing|pier|Need climbing gear|Try equip|Hold ↑ Chalk/.test(goal)) {
        upper = true;
        return pier.decide(goal, t);
      }
      if (mode === "straight" || mode === "adjust") return send();
      if (mode === "right") return send(t >= air + 6 && t < air + 30 ? 2 : 0);
      if (mode === "break") return send(t >= air + 6 && t < air + 54 ? 2 : 0);
      const cue = goal.match(/steer (right|left)/i);
      if (!steer && cue) {
        steer = t + 6 + (mode === "late" ? 12 : 0);
        side = /right/i.test(cue[1]) ? 2 : 1;
        q.decisions.push(["steer", t, goal, steer]);
      }
      if (steer && !release && /release sides|Chalk ×/i.test(goal)) {
        release = t + 6 + (mode === "slow-release" ? 12 : 0);
        q.decisions.push(["release", t, goal, release]);
      }
      return send(steer && t >= steer && (!release || t < release) ? side : 0);
    },
  };
}
