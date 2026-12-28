import assert from "node:assert/strict";
import test from "node:test";
import { forkChannel, forkPlan } from "../../../src/games/edition/atlas/fork.ts";

test("G38b1 a moving log opens the physical sorting fork and return flow renews the crossing", async () => {
  const plan = await forkPlan(0);
  const wet = forkChannel(plan);
  const empty = forkChannel(plan, { flow: false });
  const unloaded = forkChannel(plan, { load: false });
  const jammed = forkChannel(plan, { twig: false });
  const sample = [];
  for (let n = 1; n <= 3600; n++) {
    const a = wet.step();
    sample.push(a);
    for (const world of [empty, unloaded, jammed]) {
      const b = world.step();
      assert(b.degrees < 60 && b.raftX > 59);
    }
  }
  assert(sample[59].logX !== sample[0].logX);
  const hit = sample.findIndex((a) => a.impact);
  const far = sample.findIndex((a) => a.degrees >= 60);
  const open = sample.findIndex((a) => a.raftX < 57);
  assert(hit > 0 && far > hit && far < 240);
  assert(open > far && open < 600);
  assert(sample.slice(3540).some((a) => a.logX !== sample.at(-1)!.logX));
  assert(sample.slice(3000).some((a) => a.degrees >= 60));
  assert(sample.slice(3000).some((a) => a.degrees <= 45));
});
