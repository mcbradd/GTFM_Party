import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { resolve } from "node:path";
import { server } from "./host.mjs";

// Load the browser driver after its host.

import { prepare } from "./drive.mjs";
import { reader } from "./read.mjs";

// Frozen input tape.

import inputs from "./inputs.json" with { type: "json" };

const out = resolve(process.argv[2] || "test-results/mill-controls/frames");
fs.mkdirSync(out, { recursive: true });
const b = await server(4554);
const rows = [];
const tree = execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim();
async function take(id, portrait, dual = false, empty = false) {
  const task = structuredClone(inputs[id]);
  task.portrait = portrait;
  if (dual) {
    task.humans = [0, 1];
    // Keep the peer neutral during its own typing pauses. Submit using the
    // editor form without taking keyboard focus from the adjacent browser.
    const guest = task.reference[0][1];
    for (const t of Object.keys(guest.moves)) if (guest.moves[t] === 256) guest.moves[t] = 0;
  }
  const viewport = portrait ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const page = await b.open(task, prepare, {
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: portrait ? "reduce" : "no-preference",
    hasTouch: portrait,
  });
  try {
    for (let i = 0; i <= task.maker; i++) {
      await page.evaluate(() => qa.start());
      if (i < task.maker) await page.evaluate(() => qa.run());
    }
    await page.evaluate(reader, {
      at: task.at,
      cross: id === 187409,
      top: id === 11551 ? 3980 : false,
    });
    if (dual) await page.evaluate(reader, { at: 2460, seat: 1 });
    const shots =
      id === 187409
        ? [2056, 2057, 2325, 2350, 2355, 2410, 2598, 2662, 2729, 2880, 2962]
        : [
            2231, 2264, 2270, 2281, 2514, 2524, 2550, 3400, 4031, 4100, 4188, 4198, 4218, 4228,
            4246, 4256, 4276, 4286, 4500,
          ];
    if (dual) {
      shots.length = 0;
      shots.push(2524, 2780, 3800, 4040, 4198, 4276, 4286);
    }
    if (empty) {
      // Let go during the sixth climb. P1 loses the dose and falls back
      // beside P2. Continue with the same inputs in both physics worlds.
      await page.evaluate(() => {
        qa.run(3555);
        qa.reader = undefined;
        qa.press(window, 0);
      });
      shots.length = 0;
      shots.push(3600, 3800, 3815);
    }
    for (const tick of shots) {
      const item = await page.evaluate((tick) => {
        qa.run(tick);
        qa.paintOnce();
        qa.guest?.paintOnce();
        const { ticks, goal, maker, hash, info } = qa.state();
        const state = qa.trace.at(-1);
        return {
          ticks,
          maker,
          hash,
          goal,
          info,
          guestInfo: qa.guest?.state().info,
          controls: qa.keys,
          guest: qa.guest?.state().goal,
          guestKeys: qa.guest?.keys,
          actors: state.map((s) => [s[3], s[4], s[10], s[5], s[7], s[8], s[13]]),
        };
      }, tick);
      for (const message of [item.info, item.guestInfo])
        assert(!/created ·|Jump to pole vault|Jump to step up the ladder/.test(message), message);
      if (empty && tick === 3800) {
        const [a, b] = item.actors;
        assert.equal(a[3], 0);
        assert.equal(b[3], 1);
        assert(Math.hypot(a[0] - b[0], a[1] - b[1]) < 30);
        assert(item.goal.includes("Need climbing gear") && !item.goal.includes("Hold ↑"));
        assert(item.guest.includes("Hold ↑ Chalk ×1"));
      }
      if (empty && tick === 3815) assert.equal(item.actors[1][2], "climbing chalk");
      const stem =
        id +
        "-" +
        (empty ? "empty" : dual ? "paired" : portrait ? "portrait" : "wide") +
        "-" +
        tick;
      if (!dual) await page.screenshot({ path: resolve(out, stem + ".png") });
      if (dual) {
        await page.locator("#peer").screenshot({ path: resolve(out, stem + "-P2.png") });
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({ path: resolve(out, stem + "-P1.png") });
      }
      rows.push({ tree, stem, id, viewport, portrait, ...item });
      console.log(stem, item.goal, item.guest ?? "");
    }
    if (empty) {
      const r = await page.evaluate(() => {
        // An already claimed noun must still show the real conflict after
        // successful-but-stale build hints have been cleared.
        const count = qa.trace.at(-1)[0][16].length;
        qa.build(window, "equip stairs");
        qa.run(3830);
        const rejection = qa.state().info;
        const after = qa.trace.at(-1)[0][16].length;
        qa.run();
        return {
          count,
          after,
          rejection,
          totals: qa.state().totals,
          finish: qa.beforeResult,
          guest: qa.guest.beforeAssignment,
          compared: qa.guest.checked,
          spent: qa.trace.filter(
            (row, t) =>
              row[0][10] === "climbing chalk" && qa.trace[t - 1][0][10] !== "climbing chalk",
          ).length,
        };
      });
      assert.match(r.rejection, /already|once/i);
      assert.equal(r.count, r.after);
      const expected = r.finish.map((t, i) =>
        t === null ? (i === 0 ? -5 : 0) : r.finish.filter((u) => u === null || u > t).length,
      );
      assert.deepEqual(r.totals, expected);
      assert.equal(r.spent, 6);
      assert.deepEqual(r.finish, r.guest);
      assert.equal(r.finish[0], null);
      assert(r.finish[1]);
      fs.writeFileSync(resolve(out, "depletion.json"), JSON.stringify({ tree, ...r }, null, 2));
    }
  } finally {
    await page.close();
  }
}
try {
  if (process.argv[3] === "empty") await take(11551, false, true, true);
  else
    await Promise.all([
      take(187409, true),
      take(187409, false),
      take(11551, true),
      take(11551, false),
      take(11551, false, true),
      take(11551, false, true, true),
    ]);
} finally {
  fs.writeFileSync(
    resolve(out, process.argv[3] === "empty" ? "empty.json" : "frames.json"),
    JSON.stringify(rows, null, 2),
  );
  await b.close();
}
