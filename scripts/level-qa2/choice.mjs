import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { reader } from "../level-qa/read.mjs";
import { issue, setup, shots, source } from "./control-host.mjs";
import { summary, validate } from "./observe.mjs";
import opening from "./player-openings.json" with { type: "json" };

// Until the first ascent use the maker's two deliberate options. Decisions
// rely on rendered goals, own key history and the disclosed input delay.
function choose({ mode, seat = 0, at }) {
  const q = seat ? qa.guest : qa,
    climb = q.reader;
  let leaving = false,
    pressed = -100;
  q.reader = {
    at,
    decide(goal, t) {
      if (leaving || goal.includes("Climbing")) {
        leaving = true;
        return climb.decide(goal, t);
      }
      const m = goal.match(/Chalk ([←→]) (\d+)/);
      const n = goal.match(/Mill ([←→]) (\d+)/) || goal.match(/([←→]) (\d+) · Mill/);
      const ready = goal.includes("↑ Launch") || goal.includes("↑ Rope") || goal.includes("↑ Fire");
      const step = (mask) => ({ mask });
      if (mode !== "seek") {
        const edge = /stone/.test(goal) ? 225 : 35;
        if (pressed < 0 && m && +m[2] <= edge) {
          pressed = t;
          return step(4);
        }
        if (pressed > 0) return step(0);
        return step(2);
      }
      if (goal.includes("Chalk ×")) {
        if (n && goal.includes("stone")) {
          if (t - pressed > 22 && goal.includes("Jump ←")) {
            pressed = t;
            return step(5);
          }
          return step(1);
        }
        if (ready && t - pressed > 14) {
          pressed = t;
          return step(4);
        }
        if (n) {
          const side = n[1] === "←" ? 1 : 2;
          if (+n[2] > 26) return step(side);
        }
        return step(0);
      }
      if (
        m &&
        (goal.includes("Jump →") || (!goal.includes("stone") && +m[2] <= 35)) &&
        t - pressed > 38
      ) {
        pressed = t;
        return step(6);
      }
      return step(2);
    },
  };
}
const [dir = "test-results/p2/frozen", mode] = process.argv.slice(2);
const out = resolve(dir);
const links = JSON.parse(fs.readFileSync(resolve(out, "wide.json")));
const b = await setup(4552);
assert.equal(links.source, source);
async function play(place, mode) {
  const stem = `${place}-${mode}`;
  const profile = 113150;
  const task = {
    profile,
    block: 1,
    link: links[place] ?? issue({ profile, stone: 3170, bag: [3270, 237] }),
    portrait: place === "raised",
    reference: [{ 0: opening[profile][0] }],
  };
  const p = await b.open(task);
  try {
    await p.evaluate(() => qa.start());
    await p.evaluate(reader, { at: 2870 });
    await p.evaluate(choose, { at: 2870, mode });
    if (place === "raised") {
      await shots(p, out, "cropped", [2856, 2898]);
      await p.locator("#crossing input").fill("equip ski");
      await shots(p, out, "draft", [2914]);
      await p.locator("#crossing input").blur();
      const resumed = await shots(p, out, "resume", [2947, 2960]);
      console.log(
        "portrait",
        resumed.map(({ goal }) => goal),
      );
      return;
    }
    await shots(
      p,
      out,
      stem,
      {
        "launch-launch": [2856, 2956, 2958, 2962],
        "launch-seek": [2958, 2963],
        "detour-seek": [2856, 2957, 2967, 3030, 3063, 3088, 3212],
        "detour-launch": [2958, 3100],
      }[stem],
    );
    await p.evaluate(() => qa.run());
    const result = await p.evaluate(summary, 0);
    validate(result);
    fs.writeFileSync(resolve(out, `${stem}.json`), JSON.stringify({ source, stem, ...result }));
    console.log(
      stem,
      result.finish,
      result.contact?.[0],
      result.launches[0],
      result.final.slice(3, 6),
      result.goals.at(-1),
    );
    return result;
  } finally {
    await p.close();
  }
}
try {
  for (const place of ["launch", "detour", "raised"]) {
    if (mode && mode !== place) continue;
    if (place === "raised") await play(place, "seek");
    else {
      const [a, b] = await Promise.all(["launch", "seek"].map((m) => play(place, m)));
      assert.equal(a.hash, b.hash);
      assert.equal(a.hash, links[place]);
      assert.deepEqual(
        a.physical.filter(([t]) => t < 2948),
        b.physical.filter(([t]) => t < 2948),
      );
      if (place === "launch")
        assert(a.first < a.contact[0] && a.finish[0] < b.finish[0] && a.totals[0] > b.totals[0]);
      else assert(a.contact === null && a.finish[0] === null && b.finish[0] && a.totals[0] === -5);
      assert(b.contact[0] < b.first && b.used.length >= 3);
    }
  }
} finally {
  await b.close();
}
