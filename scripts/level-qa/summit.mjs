// Known regression 344513. At a summit short of personal credit, act on the
// maker's actual HUD with key events and a word submission while five CPUs race.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { resolve } from "node:path";
import { server } from "./host.mjs";

// Load the browser driver after its host.

import { prepare } from "./drive.mjs";
import inputs from "./inputs.json" with { type: "json" };

const out = resolve(process.argv[2] ?? "test-results/mill-controls/summit");
fs.mkdirSync(out, { recursive: true });
const tree = execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim();
const task = inputs[344513];
const b = await server(4555);
try {
  const page = await b.open(task, prepare);
  await page.evaluate((at) => {
    qa.start();
    let phrase,
      start,
      jumped = false;
    qa.reader = {
      at,
      decide(goal, t) {
        if (!phrase) {
          phrase = goal.match(/For jumps · Try (equip [^·]+)/)?.[1].trim();
          if (!phrase) return { mask: 0 };
          start = t;
        }
        // Spend the same interval as the CPU sample typing. Wait for the
        // equipment to be usable before pressing Jump, then release.
        if (t < start + 432) return { mask: 256 };
        if (t === start + 432) return { mask: 0, word: phrase };
        if (!jumped && goal.includes("Jump with " + phrase.slice(6))) {
          jumped = true;
          return { mask: 4 };
        }
        return { mask: 0 };
      },
    };
  }, task.at);
  const frames = [];
  for (const tick of [3900, 4140, 4345, 4370]) {
    const item = await page.evaluate((t) => {
      qa.run(t);
      qa.paintOnce();
      const { ticks, goal, info, hidden } = qa.state();
      return { ticks, goal, info, hidden };
    }, tick);
    frames.push(item);
    await page.screenshot({ path: resolve(out, "344513-" + tick + ".png") });
  }
  const data = await page.evaluate((at) => {
    qa.run();
    const { finish, totals, history, hash } = qa.result();
    const trace = qa.trace.map((r) => r[0]);
    const goals = history[0].goals.filter(([t]) => t >= at - 4);
    const controls = history[0].inputs.filter(([t]) => t >= at);
    const credit = trace.findIndex((s, t) => t >= at && s[7].length === 3);
    const jump = trace.findIndex((s, t) => t >= at && s[13] & 4);
    const accepted = trace.findIndex((s, t) => t >= at && s[16].includes("equip anchor"));
    return {
      hash,
      goals,
      controls,
      accepted,
      jump,
      credit,
      finish,
      totals,
      layer: trace[at][2],
      before: trace[at][7],
      after: trace[credit]?.[7],
      active: trace[credit]?.[19],
      air: trace[credit]?.[4] + 24 < trace[credit]?.[9] - 2,
      wrongMove: trace.slice(at, credit).some((s) => s[2] !== 3 || s[13] & 11),
    };
  }, task.at);
  const receipt = { tree, profile: task.profile, maker: task.maker, frames, ...data };
  fs.writeFileSync(resolve(out, "summit.json"), JSON.stringify(receipt, null, 2));
  console.log(JSON.stringify(receipt));
  assert.equal(data.layer, 3);
  assert.equal(data.before.length, 2);
  assert.match(frames[0].goal, /2\/3 · For jumps · Try equip anchor/);
  assert.match(frames[1].goal, /Finish typing/);
  assert(!frames.some((f) => f.hidden));
  assert(data.goals.some(([t, s]) => t <= data.jump && s.includes("Jump with anchor")));
  assert.deepEqual(
    data.controls.filter((r) => typeof r[1] === "string").map((r) => r[1]),
    ["equip anchor"],
  );
  assert(data.accepted >= task.at + 432 && data.accepted < data.jump && data.jump < data.credit);
  assert(!data.wrongMove && data.air);
  assert.deepEqual(data.after, [...data.before, "anchor"]);
  assert.equal(data.active, "brake");
  assert(data.finish.every((t) => t > 0 && t <= 5400) && data.finish[0] >= data.credit);
  const points = data.finish.map(
    (t, i) => data.finish.filter((r) => r > t).length + (i === task.maker ? 1 : 0),
  );
  assert.deepEqual(data.totals, points);
} finally {
  await b.close();
}
