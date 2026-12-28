import assert from "node:assert/strict";
import type { Keyboard } from "playwright";
import { suits } from "../../src/games/edition/raceSuits.ts";

export const flightKits = ["helicopter", "drone", "jetpack", "fan", "wing", "balloon"];

// Each client reads its own HUD. A held Use powers flight, while ringing
// the bell requires an actual press after releasing any powered gear.
export function raceDrive(
  keys: Pick<Keyboard, "up" | "down" | "press">,
  kit: string,
  needsBell = false,
) {
  assert(flightKits.includes(kit) || suits.get(kit)?.kind === "cliff", kit);
  let flew = false;
  const held = new Set<string>();
  async function hold(...wanted: string[]) {
    for (const key of held)
      if (!wanted.includes(key)) {
        await keys.up(key);
        held.delete(key);
      }
    for (const key of wanted)
      if (key && !held.has(key)) {
        await keys.down(key);
        held.add(key);
      }
  }
  return {
    get flew() {
      return flew;
    },
    release: () => hold(),
    async steer(goal: string) {
      assert.doesNotMatch(goal, /↑ (?:Climb|Grip|Fly)|Hold ↑ to climb/i);
      const fly = goal.match(/[←→] \+ (?:E|Use) Fly with (\w+)/i);
      if (fly) assert.equal(fly[1].toLowerCase(), kit, goal);
      const bell = goal.includes("Use a switch");
      const ring = bell && goal.includes("Activate");
      // A solid bell can still block us after another racer activates it.
      const clearBell = needsBell && !bell;
      needsBell = bell;
      const side = ring ? "" : goal.includes("←") ? "a" : "d";
      const up = clearBell || /↑ (Swim|Jump|Push)/.test(goal);
      const power = !!fly && !ring && !clearBell;
      await hold(side, power ? "e" : up ? "w" : "");
      if (power) flew = true;
      if (ring && !goal.includes("Wait")) await keys.press("e", { delay: 95 });
    },
  };
}

// Results show milliseconds, but Race admits arrivals through exactly 2T at 120 Hz.
export function withinWindow(first: number, arrival: number) {
  return (
    Number.isFinite(first) &&
    first > 0 &&
    arrival >= first &&
    Math.round(arrival * 120) <= 2 * Math.round(first * 120)
  );
}
