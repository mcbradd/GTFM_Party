import assert from "node:assert/strict";
import test from "node:test";
import { raceDrive } from "../../../scripts/studio/raceDrive.ts";

function pilot(kit: string) {
  const events: string[] = [];
  const keys = {
    async down(key: string) {
      events.push(`down ${key}`);
    },
    async up(key: string) {
      events.push(`up ${key}`);
    },
    async press(key: string, options?: { delay?: number }) {
      events.push(`press ${key} ${options?.delay}`);
    },
  };
  return { events, drive: raceDrive(keys, kit) };
}

test("J04 all six racers hold Use on their own powered kit, without jumping or repeating presses", async () => {
  const pilots = ["helicopter", "drone", "jetpack", "fan", "wing", "balloon"].map((word) => ({
    ...pilot(word),
    word,
  }));
  for (const { drive, word } of pilots) {
    assert(!drive.flew);
    await drive.steer("P1 · Next lake · → + ↑ Swim · ↓ Dive");
    await drive.steer(`Next cliff · → + E Fly with ${word}`);
    await drive.steer(`Next cliff · → + E Fly with ${word}`);
    assert(drive.flew);
  }
  for (const { events, drive } of pilots) {
    assert.deepEqual(events, ["down d", "down w", "up w", "down e"]);
    await drive.release();
    assert.deepEqual(events.slice(4).sort(), ["up d", "up e"]);
  }
});

test("J04 release flight before the contested bell and jump once when personal credit arrives", async () => {
  const { events, drive } = pilot("drone");
  await drive.steer("Use a switch · ← + E Fly with drone");
  await drive.steer("Use a switch · Activate Bell · Wait");
  await drive.steer("Use a switch · Activate Bell");
  await drive.steer("Reach the red flag · → 12");
  await drive.steer("Reach the red flag · → 8");
  await drive.release();
  assert.deepEqual(events.slice(0, 2), ["down a", "down e"]);
  assert.deepEqual(events.slice(2, 4).sort(), ["up a", "up e"]);
  assert.deepEqual(events.slice(4), ["press e 95", "down d", "down w", "up w", "up d"]);
});
test("J04 disallow stale climbing, jump-powered flight or another player's equipment", async () => {
  for (const label of [
    "↑ Fly with wing",
    "↑ Climb with gloves",
    "↑ Grip",
    "→ + E Fly with gloves",
    "→ + E Fly with drone",
  ]) {
    const { events, drive } = pilot("wing");
    await assert.rejects(drive.steer(label));
    assert(!drive.flew);
    assert.deepEqual(events, []);
  }
  const { events, drive } = pilot("fan");
  await drive.steer("→ + ↑ Jump over bell");
  await drive.steer("→ + ↑ Push");
  await drive.steer("Next cliff · → Approach cliff · fan");
  assert.deepEqual(events, ["down d", "down w", "up w"]);
  assert(!drive.flew);
});

test("J04 the touch-capable host sees the Use label and holds its keyboard equivalent", async () => {
  const { events, drive } = pilot("helicopter");
  await drive.steer("P1 · Made 3 · Used 1/3 · Next cliff · → + Use Fly with helicopter");
  assert(drive.flew);
  assert.deepEqual(events, ["down d", "down e"]);
  await drive.release();
});

test("J04 a cliff beside the starting bell never suppresses the jump after credit", async () => {
  const { events, drive } = pilot("drone");
  await drive.steer("Use a switch · Activate bell");
  const cliff = "Touch the parcel · → + E Fly with drone";
  await drive.steer(cliff);
  assert.deepEqual(events, ["press e 95", "down d", "down w"]);
  assert(!drive.flew);
  await drive.steer(cliff);
  assert.deepEqual(events.slice(3), ["up w", "down e"]);
});

import { flightInput } from "../../../src/games/edition/raceTools.ts";

test("A 95 ms bell press cannot spend the only flight after the bell rings", () => {
  for (let seat = 0; seat < 6; seat++) {
    const prior = { use: false, fly: false };
    const step = (use: boolean, free = true) => {
      prior.fly = flightInput(use, prior, free);
      prior.use = use;
      return prior.fly;
    };
    assert.equal(step(true, false), false);
    for (let i = 0; i < 12 + seat; i++) assert.equal(step(true), false);
    assert.equal(step(false), false);
    for (let i = 0; i < 120; i++) assert.equal(step(true), true);
  }
});
