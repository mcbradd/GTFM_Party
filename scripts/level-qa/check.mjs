// Focused demonstrations for #3. Run from a clean checkout of the candidate.
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";

// Host process and compression.

import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";

// Fingerprint the control recordings.

import { createHash } from "node:crypto";
import { server } from "./host.mjs";

// Load the browser driver after its host.

import { prepare } from "./drive.mjs";
import { reader } from "./read.mjs";

// Frozen input tape.

import inputs from "./inputs.json" with { type: "json" };

const out = resolve(process.argv[2] ?? "test-results/mill-controls");
fs.mkdirSync(out, { recursive: true });
const tree = execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim();
const b = await server(4557);
const save = (file, s) => {
  const bytes = gzipSync(s);
  fs.writeFileSync(resolve(out, file + ".gz"), bytes);
  return createHash("sha256").update(s).digest("hex");
};
const score = (ticks, maker) => {
  const beats = ticks.map((t) =>
    t === null ? 0 : ticks.filter((other) => other === null || other > t).length,
  );
  const adjustment = ticks[maker] === null ? -5 : 1;
  return { beats, adjustment, points: beats.map((x, i) => x + (i === maker ? adjustment : 0)) };
};
// Reproduce the two missed finishes whose remaining viable action is
// an ordinary jump with newly equipped gear after the ground claims.
async function checkJump(profile, maker, focus, word, expected) {
  const p = await b.open({ profile, maker, focus, humans: [], block: 0, seconds: 45 }, prepare);
  try {
    const rounds = await p.evaluate(
      ({ maker, focus }) => {
        const rows = [];
        for (let i = 0; i <= maker; i++) {
          qa.start();
          qa.run();
          const { finish, totals, draws, replies, hash } = qa.result();
          const data = { finish, totals, hash };
          if (i === maker) {
            const trace = qa.trace.map((seats) => seats[focus]);
            const roof = trace.findIndex((s) => s[9] === -2305);
            const credit = trace.findIndex((s, t) => t > roof && s[7].length === 3);
            Object.assign(data, {
              roof,
              credit,
              hint: qa.summit,
              priorUses: trace[roof][7],
              finalUses: trace[credit][7],
              active: trace[credit][19],
              floor: trace[credit][9],
              height: trace[credit][4],
              fromLayer: trace[credit][2],
              jump: trace.findIndex(
                (s, t) =>
                  t > roof && t > qa.replies.filter((d) => d[2] === focus).at(-1)[1] && s[13] & 4,
              ),
              draft: draws.filter((r) => r[2] === focus && r[1] >= roof),
              reply: replies.filter((r) => r[2] === focus && r[1] > roof),
              wrongMove: trace.slice(roof, credit).some((s) => s[1] === "walk" || s[1] === "drop"),
            });
          }
          rows.push(data);
        }
        return rows;
      },
      { maker, focus },
    );
    const row = rounds.at(-1);
    let totals = Array(6).fill(0);
    for (const [i, r] of rounds.entries()) {
      const { points } = score(r.finish, i);
      totals = totals.map((x, k) => x + points[k]);
      assert.deepEqual(totals, r.totals);
    }
    assert.equal(row.finish[focus], expected);
    assert.equal(row.draft.length, 1);
    assert.deepEqual(row.draft[0].slice(3), ["equip " + word, row.draft[0][4], 2, null]);
    assert.equal(row.reply.length, 1);
    assert.deepEqual(row.reply[0].slice(3), ["equip " + word, 2, 3]);
    assert.deepEqual(row.hint[0], [row.roof, "For jumps · Try equip " + word]);
    const ready = row.reply[0][1] + 1;
    if (profile === 344513)
      assert.deepEqual(row.hint.slice(-3), [
        [row.draft[0][1], "For jumps · Try equip anchor"],
        [ready, "Jump with anchor"],
        [ready + 1, null],
      ]);
    else assert.deepEqual(row.hint.at(-1), [ready, null]);
    assert(
      row.hint.every(
        ([, s]) =>
          !s || ["For jumps · Try equip " + word, "Landing", "Jump with " + word].includes(s),
      ),
    );
    assert.equal(row.fromLayer, profile === 344513 ? 3 : 2);
    assert(row.jump > row.reply[0][1] && row.jump < row.credit);
    assert.equal(row.priorUses.length, 2);
    assert.deepEqual(row.finalUses, [...row.priorUses, word]);
    assert(row.credit > row.reply[0][1] && row.credit <= expected);
    assert(row.height + 24 < row.floor - 2);
    assert.equal(row.active, "brake");
    assert(!row.wrongMove);
    const host = save(profile + ".host", await p.evaluate(() => JSON.stringify(qa.trace)));
    console.log(profile, "jump using", word, row.finish);
    return { profile, maker, focus, host, rounds };
  } finally {
    await p.close();
  }
}
async function check(id, mode) {
  const task = structuredClone(inputs[id]),
    mixed = id === 80849;
  const name = id + "-" + mode;
  if (mixed) {
    task.seconds = 60;
    const a = task.reference[3][0],
      g = task.reference[3][1];
    // Delay the host's sprint to the exit for a contested build. Both
    // appointments are fixed before starting the match, independent of drafts.
    for (const [t, m] of Object.entries(a.moves).reverse())
      if (t > 3501) {
        a.moves[+t + 940] = m;
        delete a.moves[t];
      }
    a.moves[4210] = 256;
    a.moves[4380] = 0;
    a.words[4380] = "equip skis";
    g.words[621] = g.words[762];
    delete g.words[762];
    task.kits = {
      3: [null, null, "equip broom", "equip windmill", "equip trampoline", "equip balloon"],
    };
  }
  const p = await b.open(task, prepare);
  try {
    let totals = Array(6).fill(0),
      checked = 0;
    const prior = [];
    for (let maker = 0; maker <= task.maker; maker++) {
      await p.evaluate(() => qa.start());
      if (maker === task.maker && !mixed)
        await p.evaluate(reader, {
          at: task.at,
          other: mode === "right",
          cross: mode === "cross",
          top: mode === "top" ? 3980 : false,
        });
      const geometry = await p.evaluate(
        (at) => {
          qa.run(at);
          return qa.geometry();
        },
        id === 11551 ? 2260 : id === 187409 ? 2330 : id === 41795 ? 2510 : 2250,
      );
      const row = await p.evaluate(() => {
        qa.run();
        return qa.result();
      });
      const scoring = score(row.finish, maker);
      totals = totals.map((x, i) => x + scoring.points[i]);
      assert.deepEqual(totals, row.totals);
      if (mixed) {
        assert.deepEqual(row.preOverride, row.finish);
        assert.equal(row.compared, row.ticks + 1);
        checked += row.compared;
      }
      if (maker < task.maker) {
        prior.push(row.finish);
        continue;
      }
      const raw = await p.evaluate(() => JSON.stringify(qa.trace));
      const trace = JSON.parse(raw);
      const hashes = {
        host: save(name + ".host", raw),
        actions: save(name + ".actions", JSON.stringify(row)),
      };
      const who = mixed ? 4 : 0,
        all = trace.map((r) => r[who]);
      const launches = all.flatMap((s, i) =>
        s[10] && s[10] !== all[i - 1]?.[10] ? [[i, s[10], s[21], s[11], s[5], s[12]]] : [],
      );
      const landings = [];
      for (const [i, tool, , x, dose, hook] of launches) {
        if (tool !== "climbing chalk") continue;
        assert.equal(dose, all[i - 1][5] - 1);
        assert.equal(all[i][13], 4);
        assert(!(all[i - 1][13] & 4));
        const landing = all.findIndex((s, k) => k > i && s[9] === hook + 24 && s[15]);
        assert(landing > i && landing < i + 340);
        assert(Math.min(Math.abs(x - 2846), Math.abs(x - 3110)) <= 14);
        landings.push(landing);
      }
      const roof = all.findIndex((s) => s[9] === -2305);
      const walk = all.findIndex((s, t) => t >= roof && s[7].length >= 3);
      assert(roof > 0 && walk > roof && all[roof][7].length === 2 && all[walk][2] === 0);
      const drop = all.flatMap((s, t) => (s[13] & 8 && !(all[t - 1]?.[13] & 8) ? [t] : []));
      assert(row.finish[who] && row.finish.every(Boolean));
      const result = {
        name,
        hash: row.hash,
        maker,
        seat: who,
        prior,
        finish: row.finish,
        ...scoring,
        totals,
        launches,
        landings,
        roof,
        credits: all[roof][7],
        drop,
        walk,
        credited: all[walk][7],
        hashes,
      };
      if (mixed) {
        hashes.guest = save(
          name + ".guest",
          await p.evaluate(() => JSON.stringify(qa.guest.trace)),
        );
        assert.equal(hashes.host, hashes.guest);
        const response = row.replies.filter((r) => r[2] === who && r[1] > roof);
        assert.deepEqual(
          response.map((r) => r.slice(3)),
          [
            ["equip sail", 2, 3],
            ["equip skis", 3, 3],
            ["equip bicycle", 3, 4],
          ],
        );
        assert.deepEqual(
          drop.map((t) => all[t][2]),
          [3, 2, 1],
        );
        for (const t of drop) {
          assert.equal(all[t][1], "drop");
          assert.equal(all[t + 1][1], "release");
          assert(!(all[t + 1][13] & 8));
        }
        const contested = row.history[0].inputs.find(([t, w]) => t === 4380 && w === "equip skis");
        assert(contested && trace[4381][0][16].includes("equip skis"));
        assert.equal(all[4380][13], 256);
        assert.deepEqual(all[response[1][1]][7], all[response[1][1] + 1][7]);
        const attempts = row.draws.filter((r) => r[2] === who && r[6]);
        assert.deepEqual(
          attempts.map((d) => [d[3], d[6]]),
          [
            ["equip skis", true],
            ["equip bicycle", true],
          ],
        );
        assert(attempts[0][1] < 4380 && attempts[0][4] > 4380);
        const checkedLocally = await p.evaluate(() => [
          qa.summitChecks()[4],
          qa.guest.summitChecks()[4],
        ]);
        assert.deepEqual(checkedLocally, [true, false]);
        const reset = await p.evaluate(() => {
          qa.start();
          qa.run(90);
          return [
            qa.trace.length,
            JSON.stringify(qa.trace) === JSON.stringify(qa.guest.trace),
            qa.trace[0].every(
              (s) =>
                !s[0] &&
                !s[1] &&
                !s[2] &&
                !s[5] &&
                !s[6].length &&
                !s[7].length &&
                s[8] === null &&
                !s[16].length &&
                !s[22] &&
                s[23] === -1 &&
                !s[24] &&
                !s[25] &&
                !s[26].length,
            ),
            ![...qa.summitChecks(), ...qa.guest.summitChecks()].some(Boolean),
          ];
        });
        assert.deepEqual(reset, [91, true, true, true]);
        Object.assign(result, {
          checked,
          checkedLocally,
          reset,
          response,
          contested,
          draws: row.draws.filter((r) => r[2] === who && r[1] > roof),
          movement: all.flatMap((s, t) =>
            t > roof && s[1] !== all[t - 1][1] ? [[t, s[1], s[2]]] : [],
          ),
        });
      } else {
        assert(row.finish[0] <= 5400);
        const cues = row.history[0].goals.filter(([t]) => t >= task.at);
        const first = cues.find(([, s]) => s.includes("Both piers"));
        assert(first && first[0] < launches.find((x) => x[1] === "climbing chalk")[0]);
        const stops = cues.filter(([, s]) => s.includes("Both piers · Stop ·"));
        assert(stops.length && cues.some(([, s]) => s.includes("Release ↑")));
        for (const [t, s] of cues) {
          if (s.includes("You finished")) continue;
          assert(
            s.includes("P1 ·") &&
              s.includes("Reach the red flag") &&
              s.includes(all[t][7].length + "/3"),
            s,
          );
          if (/Climbing ·|Hold ↑ Chalk|Release ↑|Both piers · Stop ·/.test(s))
            assert(!/[←→]/.test(s), s);
          if (s.includes("Hold ↑ Chalk"))
            assert(s.includes("×" + all[t][5]) && all[t][15] && !all[t][13], s);
          if (s.includes("Finish typing")) assert(!/Hold ↑|Tap ↓|Walk with/.test(s), s);
        }
        const side = launches
          .filter((x) => x[1] === "climbing chalk")
          .map((x) => (x[3] < 2978 ? "L" : "R"))
          .join("");
        if (id !== 11551) {
          assert.deepEqual(
            launches.slice(0, 2).map((a) => a.slice(1, 3)),
            [
              ["grappling gun", 3],
              ["equip pole", 0],
            ],
          );
          assert.equal(launches[0][4], 6);
          assert.equal(side, mode === "cross" ? "LRRRR" : mode === "right" ? "RRRRR" : "LLLLL");
        } else if (mode === "top") {
          assert.equal(drop.length, 3);
          assert.deepEqual(
            drop.map((t) => all[t][2]),
            [3, 2, 1],
          );
          for (const phrase of ["Tap ↓", "Release ↓"])
            assert.equal(cues.filter(([, s]) => s.includes(phrase)).length, 3);
        }
        assert.deepEqual(geometry.grips, { left: 2846, right: 3110 });
        if (id === 11551) assert.deepEqual(geometry.bank, { right: 3110 });
        assert.deepEqual(
          geometry.mid.map((x) => x[2]),
          ["left", "left", "left", "right"],
        );
        assert.equal(geometry.mid[0][1], undefined);
        const overlap = trace.map(([a, ...rivals]) =>
          rivals
            .map((b) =>
              a[10] === "climbing chalk" && b[10] === "climbing chalk" && Math.abs(a[4] - b[4]) < 30
                ? Math.abs(a[3] - b[3]) < 15
                  ? "stack"
                  : "split"
                : null,
            )
            .find(Boolean),
        );
        if (mode === "cross") assert(overlap.includes("stack") && overlap.includes("split"));
        Object.assign(result, {
          first,
          side,
          grips: geometry,
          stack: overlap.indexOf("stack"),
          split: overlap.indexOf("split"),
          recovery: cues.filter(([, s]) => /Try equip|Tap ↓|Release ↓|Walk with/.test(s)),
        });
      }
      fs.writeFileSync(resolve(out, name + ".json"), JSON.stringify(result));
      return result;
    }
  } finally {
    await p.close();
  }
}
try {
  const panel = [
    [11551, "near"],
    [11551, "top"],
    [187409, "near"],
    [187409, "cross"],
    [41795, "near"],
    [41795, "right"],
    [80849, "mixed"],
  ];
  const races = [];
  for (let i = 0; i < panel.length; i += 3) {
    const results = await Promise.allSettled(
      panel.slice(i, i + 3).map(([id, mode]) => check(id, mode)),
    );
    for (const r of results)
      if (r.status === "rejected") console.error(r.reason);
      else {
        races.push(r.value);
        console.log(r.value.name, r.value.finish);
      }
  }
  assert.equal(races.length, panel.length);
  const jumps = [];
  for (const cfg of [
    [344513, 0, 0, "anchor", 4392],
    [351671, 1, 4, "brake", 4682],
  ])
    jumps.push(await checkJump(...cfg));
  fs.writeFileSync(resolve(out, "checks.json"), JSON.stringify({ tree, races, jumps }, null, 2));
} finally {
  await b.close();
}
