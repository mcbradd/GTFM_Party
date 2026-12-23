// #3. Compare horizontal controls only AFTER the first committed ascent.
// Separate diagnostic. No discovery clock, release panel or production edits.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { gunzipSync, gzipSync } from "node:zlib";
import { startBrowser } from "./level-study/instrument.mjs";

// Initialize the study host before the observation hooks.

import { observeFlight } from "./level-study/flight.mjs";

// Load the contact check after the flight observer.

import { verifyContact } from "./level-study/contact-metrics.mjs";

const [dir, out, port = "4573"] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sha = (b) => createHash("sha256").update(b).digest("hex");
const lines = (b) => b.toString().trim().split("\n").map(JSON.parse);
const fingerprint = (rows) =>
  sha(JSON.stringify(rows, (k, v) => (k === "intervals" || k === "startedMs" ? undefined : v)));
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
const protocol = git("rev-parse", "HEAD:docs/level-design/loop-03/rising-protocol.md");
assert.equal(protocol, "84fa0fbf131341c434b169cda1f6d835cd79a4cb");
assert.equal(git("rev-parse", "HEAD:src"), manifest.sourceTree);
assert.equal(manifest.revision, git("rev-parse", "b700085"));
git("diff", "--exit-code", manifest.revision, "--", "src", "scripts/level-study");
const sites = ["base", "prior", "stock"],
  policies = ["stock", "straight", "track", "cue", "late"];
const event = (type, obj) =>
  appendFileSync(
    join(out, "events.jsonl"),
    JSON.stringify({ type, at: new Date().toISOString(), ...obj }) + "\n",
    { flush: true },
  );
const predictions = {
  stock: "Replay unmodified approach and ascent exactly on each course.",
  diagnostic:
    "Track adds both contacts and finishes over straight. Cue retains at least half of both positive gains over stock. Late cue loses finishes against cue.",
  preservation:
    "Cue keeps overall finishes, maker finishes and contacts at least level on ordinary and challenge fields separately.",
};

function observer(source, id) {
  source = observeFlight(source, id);
  if (!id.endsWith("/edition/party.ts")) return source;
  const patch = (key, value) => {
    const parts = source.split(key);
    assert.equal(parts.length, 2, key);
    source = parts[0] + value + parts[1];
  };
  // The host runs with mixed=false for every arm. Never suppress the ground approach.
  patch("if(phase && r.trace?.launch", 'if(globalThis.study.probe!=="stock" && r.trace?.launch');
  patch(
    'r.rising.tool!=="climb"',
    '["flap","lift","vault","fan","spring","bounce","thrust","step"].includes(r.rising.tool)',
  );
  patch(
    "let steer=phase===1||Math.abs(dx)<=3?0:Math.sign(dx);",
    `
        const policy=globalThis.study.probe;
        const lag=policy==="late"?12:0;
        let steer=0;
        if(policy==="track")steer=Math.abs(dx)<=3?0:Math.sign(dx);
        if(policy==="cue"||policy==="late"){
          if(ticks-r.trace.launch[0]<lag)steer=direction;
          else {
            const sample=r.trace.cue??={t:-12,n:0};
            if(ticks-sample.t>=12){
              sample.t=ticks;
              sample.n++;
              sample.axis=Math.abs(dx)<=12?0:Math.sign(dx);
            }
            steer=sample.axis;
          }
        }
 `,
  );
  return source;
}

const total = (a, fn) => a.reduce((n, x) => n + Number(fn(x)), 0);
const count = (a, fn) => a.filter(fn).length;
function compare(control, changed, probe, profile) {
  const entries = changed.flatMap((row, i) => {
    const before = control[i];
    for (const k of [
      "profile",
      "room",
      "hash",
      "maker",
      "policies",
      "assigned",
      "wpm",
      "left",
      "right",
      "approach",
    ])
      assert.deepEqual(row[k], before[k]);
    return row.racers.map((p, j) => {
      const q = before.racers[j],
        tool = q.route[0]?.[5] ?? "none";
      if (p.air) {
        assert(p.air.first > p.launch[0] && p.air.tool === p.route[0][5] && !p.launch[3]);
        assert(!p.touch || p.air.last <= p.touch[0]);
        if (probe === "straight") assert.equal(p.air.neutral, p.air.active);
        if (p.cue) assert(p.cue.t - p.launch[0] >= (probe === "late" ? 12 : 0));
      }
      assert(!p.launchPlan);
      const same =
        q.launch &&
        p.launch &&
        q.launch.slice(0, 3).every((x, k) => x === p.launch[k]) &&
        tool === p.route[0][5] &&
        q.route[0][4] === p.route[0][4];
      return {
        ref: [profile, i, j],
        tool,
        maker: j === row.maker,
        changed: p.air?.changed > 0,
        active: !!p.air,
        finish: p.finish,
        before: q.finish,
        receipt: p.touch?.[0],
        previous: q.touch?.[0],
        loss: !!q.finish && !p.finish,
        gained: !!p.finish && !q.finish,
        same: !!same,
        firstChanged: tool !== (p.route[0]?.[5] ?? "none"),
        line: tool === "line",
        reason: p.missed,
        credits: p.assists,
        l0: q.launch?.slice(0, 3),
        l1: p.launch?.slice(0, 3),
      };
    });
  });
  const stats = (a) => ({
    starts: a.length,
    finishes: count(a, (p) => p.finish),
    contacts: count(a, (p) => p.receipt),
    makerFinishes: count(a, (p) => p.finish && p.maker),
    active: count(a, (p) => p.active),
    steered: count(a, (p) => p.changed),
    contactGain: count(a, (p) => p.receipt && !p.previous),
    contactLoss: count(a, (p) => p.previous && !p.receipt),
    gained: count(a, (p) => p.gained),
    lost: count(a, (p) => p.loss),
    sameLaunch: count(a, (p) => p.same),
    sameGains: count(a, (p) => p.same && p.gained),
    differentTool: count(a, (p) => p.firstChanged),
    cappedSaved: total(a, (p) => (p.before ?? 5400) - (p.finish ?? 5400)),
  });
  return {
    ...stats(entries),
    changedDrafts: count(changed, (r, i) => fingerprint(r.draws) !== fingerprint(control[i].draws)),
    rejected: total(changed, (r) => count(r.draws, (d) => d.accepted === false)),
    pending: total(changed, (r) => count(r.draws, (d) => d.submitted === undefined)),
    byLaunch: Object.fromEntries(
      Object.entries(Object.groupBy(entries, (p) => p.tool)).map(([k, a]) => [k, stats(a)]),
    ),
    losses: entries.filter((p) => p.loss || (p.previous && !p.receipt)),
    digest: fingerprint(changed),
  };
}

function available() {
  const raw = readFileSync(join(dir, "events.jsonl"));
  const all = lines(raw.subarray(0, raw.lastIndexOf(10) + 1));
  const counts = Array(8).fill(0);
  const queue = all.filter(
    (e) => e.type === "level-complete" && e.count > 48 && counts[e.priorRecipe]++ < 3,
  );
  if (all.at(-1).type === "complete") assert.equal(queue.length, 24);
  return queue;
}

function conclude(results) {
  const metrics = [
    "starts",
    "contacts",
    "finishes",
    "makerFinishes",
    "gained",
    "lost",
    "contactGain",
    "contactLoss",
    "sameGains",
    "differentTool",
    "changedDrafts",
    "rejected",
    "pending",
    "cappedSaved",
  ];
  const arms = Object.fromEntries(
    sites.map((site) => [
      site,
      Object.fromEntries(
        policies.map((probe) => {
          const rows = results.filter((e) => e.site === site && e.probe === probe);
          assert.equal(rows.length, 24);
          return [probe, Object.fromEntries(metrics.map((k) => [k, total(rows, (r) => r[k])]))];
        }),
      ),
    ]),
  );
  const diag = arms.stock;
  const preserves = (site) =>
    ["contacts", "finishes", "makerFinishes"].every(
      (k) => arms[site].cue[k] >= arms[site].stock[k],
    );
  return {
    arms,
    holds: {
      track: ["contacts", "finishes"].every((k) => diag.track[k] > diag.straight[k]),
      cue: ["contacts", "finishes"].every(
        (k) =>
          diag.track[k] > diag.stock[k] &&
          2 * (diag.cue[k] - diag.stock[k]) >= diag.track[k] - diag.stock[k],
      ),
      delay: diag.late.finishes < diag.cue.finishes,
      ordinary: preserves("base"),
      challenge: preserves("prior"),
    },
  };
}

mkdirSync(out);
event("start", {
  sourceTree: manifest.sourceTree,
  revision: manifest.revision,
  protocol,
  runner: sha(readFileSync(new URL(import.meta.url))),
  predictions,
});
const browser = await startBrowser(Number(port), observer);
const results = [];
try {
  const workers = await Promise.all([browser.worker(45), browser.worker(45)]);
  for (let j = 0; j < 24; j++) {
    let level = available()[j];
    while (!level) {
      await sleep(5000);
      level = available()[j];
    }
    const { profile, recipe, priorRecipe } = level;
    const raw = readFileSync(join(dir, "levels", profile + ".jsonl.gz"));
    assert.equal(sha(raw), level.sha256);
    const records = lines(gunzipSync(raw));
    const first = records.find((t) => t.arm === "base").rows[0];
    event("room", {
      profile,
      recipe,
      priorRecipe,
      ordinal: level.count,
      source: level.sha256,
      sites,
      policies,
    });
    for (const site of sites) {
      const tasks = [0, 1].map((b) => records.find((t) => t.arm === site && t.block === b));
      const control = tasks.flatMap((t) => t.rows);
      for (const probe of policies) {
        const arms = await Promise.all(
          tasks.map(async ({ rows, ...task }, b) => {
            assert(!task.mixed && !task.kits);
            const current = await workers[b].match({ ...task, probe });
            verifyContact(current, task, first, 5400);
            if (probe === "stock")
              assert.equal(fingerprint(rows), fingerprint(current), profile + " control mismatch");
            return current;
          }),
        );
        const observed = arms.flat(),
          bytes = gzipSync(JSON.stringify(observed));
        writeFileSync(join(out, [profile, site, probe].join("-") + ".json.gz"), bytes, {
          flag: "wx",
        });
        const report = {
          profile,
          recipe,
          priorRecipe,
          site,
          probe,
          sha256: sha(bytes),
          ...compare(control, observed, probe, profile),
        };
        results.push(report);
        event("result", report);
      }
    }
    console.log(j + 1, profile, recipe, priorRecipe);
  }
  event("complete", { races: results.length * 12, ...conclude(results) });
} finally {
  await browser.close();
}
