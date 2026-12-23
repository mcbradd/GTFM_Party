// Discovery diagnostic only. Movement uses existing game inputs and shared physical state.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { startBrowser } from "./level-study/instrument.mjs";

// Initialize the study host before the observation hooks.

import { observeApproach } from "./level-study/approach.mjs";
import { verifyContact } from "./level-study/contact-metrics.mjs";

const [dir, out, port = "4566"] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sha = (b) => createHash("sha256").update(b).digest("hex");
const lines = (b) =>
  b
    .toString()
    .trim()
    .split("\n")
    .map((t) => JSON.parse(t));
const clean = (rows) =>
  JSON.parse(
    JSON.stringify(rows, (k, v) =>
      ["intervals", "startedMs", "probe"].includes(k) ? undefined : v,
    ),
  );
const hash = (x) => sha(JSON.stringify(clean(x)));
const cases = [280874, 29441, 156582, 23002, 173020];
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
assert.equal(git("rev-parse", "HEAD:src"), manifest.sourceTree);
assert.equal(git("status", "--porcelain", "--", "src"), "");
assert.equal(manifest.revision, git("rev-parse", "8cb3f26"));
const ledger = readFileSync(join(dir, "events.jsonl"));
const log = lines(ledger.subarray(0, ledger.lastIndexOf(10) + 1));
const conditions = {
  control: "Match original mixed races, including every draft and launch.",
  A: "Save at least 720 direct ticks and suppress at least one lateral request. Preserve all receipts and finishes.",
  B: "Save at least 720 direct ticks and gain strict beats. Preserve all receipts and finishes.",
};
mkdirSync(out);
const event = (type, data) =>
  appendFileSync(
    join(out, "events.jsonl"),
    JSON.stringify({ at: new Date().toISOString(), type, ...data }) + "\n",
    { flush: true },
  );
event("start", {
  manifest: manifest.revision,
  source: manifest.sourceTree,
  protocol: git("rev-parse", "HEAD:docs/level-design/loop-02/launch-protocol.md"),
  runner: sha(readFileSync(new URL(import.meta.url))),
  cases,
  conditions,
});

function observer(source, id) {
  source = observeApproach(source, id) ?? source;
  if (!id.endsWith("/edition/party.ts")) return source;
  const patch = (key, value) => {
    const pair = source.split(key);
    assert.equal(pair.length, 2, key);
    source = pair[0] + value + pair[1];
  };
  const after = (k, v) => patch(k, k + "\n" + v);
  patch(
    "function seeking(i,p){",
    `
    // Evaluate the release corridor at the ordinary approach, never at a forced coordinate.
    function projection(r,item){
      const log = scene.terrain.path.solids.find(p => p.kind === "log");
      const center=Math.max(scene.terrain.mill+320,log?log.x+log.width+22:-Infinity);
      const at=dy=>[center-10,center+10].every(x=>
        item.body.collider(0).contactShape(r.shape.shape,{x,y:bank-24-dy},0,1));
      return at(0)?1:at(32)?2:0;
    }
    function seeking(i,p){`,
  );
  after(
    "if(!item||r.usedPickups.has(item)||scene.objectLayer(item)!==r.layer)return;",
    `
    if(approach(i)===1&&globalThis.study.probe==="B"&&projection(r,item))return;`,
  );
  // Repeat the projection at actual action selection to record opportunities once.
  after(
    "const bag=goal===scene.flag&&started&&seeking(s.i,p);",
    `
    let projected=0;
    if(goal===scene.flag&&started&&approach(s.i)===1&&!r.chalk&&!r.rising&&!r.tether&&
        !r.mode&&!r.cargo&&!r.layer&&r.rested===bank&&p.x>=scene.terrain.mill&&p.y<=bank){
      const item=chalkBag();
      if(item&&!r.usedPickups.has(item)&&scene.objectLayer(item)===r.layer){
        projected=projection(r,item);
        if(projected)(r.trace.probe??={}).projected??=[ticks+1,projected,p.x,p.y];
      }
    }
  `,
  );
  after(
    "scene.terrain.jumpAhead(p.x,p.y+24,direction));",
    `
      if(projected&&direction&&up&&Math.abs(dx)<35&&bag.y<p.y-26&&
        !(Math.abs(dx)>12&&Math.abs(r.body.linvel().x)<10)&&
        !scene.terrain.jumpAhead(p.x,p.y+24,direction)){
        const note=(r.trace.probe??={});
        if(globalThis.study.probe==="A"){
          up=false;
          (note.suppressed??=[]).push([ticks+1,p.x,p.y,bag.x,bag.y,direction]);
        }else (note.lateral??=[]).push([ticks+1,p.x,p.y,bag.x,bag.y,direction]);
      }`,
  );
  after(
    "s.nextCargo = nextCargo;",
    `
    if(racer.trace&&racer.rested===bank&&racer.body.translation().x>=scene.terrain.mill&&
       move.jump&&!racer.rising&&!racer.tether){
      const v=racer.body.translation(),b=chalkBag()?.body.translation();
      ((racer.trace.probe??={}).presses??=[]).push([ticks+1,v.x,v.y,move.direction,b?.x,b?.y,!!racer.chalk,racer.layer]);
    }`,
  );
  return source;
}

const sum = (list, f) => list.reduce((n, x) => n + Number(f(x)), 0);
function compare(base, next, probe, profile) {
  const pairs = next.flatMap((row, j) => {
    const old = base[j];
    for (const field of [
      "profile",
      "room",
      "maker",
      "hash",
      "wpm",
      "approach",
      "policies",
      "left",
      "right",
    ])
      assert.deepEqual(row[field], old[field]);
    const beats = (r, i) =>
      r.racers.filter((p) => (p.finish ?? Infinity) > (r.racers[i].finish ?? Infinity)).length;
    return row.racers.map((p, i) => {
      const q = old.racers[i],
        t = q.finish ?? 5400,
        u = p.finish ?? 5400;
      return {
        id: [j, i],
        role: row.approach[i],
        maker: i === row.maker,
        before: q.finish,
        after: p.finish,
        saved: t - u,
        launchSaved: (q.launch?.[0] ?? 5400) - (p.launch?.[0] ?? 5400),
        beats: beats(row, i) - beats(old, i),
        newContact: !q.touch && !!p.touch,
        lostContact: !!q.touch && !p.touch,
        firstLine: p.route[0]?.[5] === "line",
        changed: p.route[0]?.[5] !== q.route[0]?.[5],
        earlier: p.touch && p.launch && p.touch[0] < p.launch[0],
        same: p.touch && p.launch && p.touch[0] === p.launch[0],
        later: p.touch && p.launch && p.touch[0] > p.launch[0],
        projection: p.probe?.projected?.[1],
        stopped: p.probe?.suppressed?.length ?? 0,
        lateral: p.probe?.lateral?.length ?? 0,
      };
    });
  });
  const direct = pairs.filter((p) => p.role === 1);
  const losses = pairs.filter((p) => p.before !== null && p.after === null);
  const contacts = pairs.filter((p) => p.lostContact);
  const saved = sum(direct, (p) => p.saved),
    beats = sum(direct, (p) => p.beats),
    suppressed = sum(direct, (p) => p.stopped);
  const projected = direct.filter((p) => p.projection).length;
  const unchanged = hash(base) === hash(next);
  if (!projected && profile !== 280874) assert(unchanged);
  const passed =
    profile !== 280874 || probe === "control"
      ? null
      : saved >= 720 &&
        losses.length === 0 &&
        contacts.length === 0 &&
        (probe === "A" ? suppressed > 0 : beats > 0);
  return {
    profile,
    probe,
    passed,
    unchanged,
    starts: pairs.length,
    direct: direct.length,
    saved,
    beats,
    projected,
    suppressed,
    lateral: sum(direct, (p) => p.lateral),
    launchSaved: sum(direct, (p) => p.launchSaved),
    gained: pairs.filter((p) => p.before === null && p.after !== null).length,
    losses,
    contacts,
    makerFinishes: pairs.filter((p) => p.maker && p.after !== null).length,
    sooner: direct.filter((p) => p.saved > 0).length,
    slower: direct.filter((p) => p.saved < 0).length,
    otherSlower: pairs.filter((p) => p.role !== 1 && p.saved < 0).length,
    changes: direct.filter((p) => p.changed).length,
    lines: direct.filter((p) => p.firstLine).length,
    order: ["earlier", "same", "later"].map((k) => direct.filter((p) => p[k]).length),
    draftsChanged: next.filter((r, i) => hash(r.draws) !== hash(base[i].draws)).length,
    refused: sum(next, (r) => r.draws.filter((d) => d.accepted === false).length),
    pending: sum(next, (r) => r.draws.filter((d) => d.submitted === undefined).length),
    digest: hash(next),
  };
}

const browser = await startBrowser(Number(port), observer);
const results = [];
try {
  const worker = await browser.worker(45);
  for (const profile of cases) {
    const raw = readFileSync(join(dir, "levels", profile + ".jsonl.gz"));
    const final = log.find((e) => e.profile === profile && e.type === "level-complete");
    assert.equal(sha(raw), final.sha256);
    const records = lines(gunzipSync(raw));
    const first = records.find((r) => r.arm === "base").rows[0];
    const tasks = (profile === 280874 ? ["trial", "rotate1", "rotate2"] : ["trial"]).flatMap(
      (arm) => [0, 1].map((block) => records.find((r) => r.arm === arm && r.block === block)),
    );
    const base = tasks.flatMap((t) => t.rows);
    for (const [probe, hypothesis] of Object.entries(conditions)) {
      event("prediction", {
        profile,
        probe,
        hypothesis:
          profile === 280874 || probe === "control"
            ? hypothesis
            : profile === 29441
              ? "Inspect direction of timing effect"
              : "Expect identical outcomes outside the projected corridor.",
      });
      const all = [];
      for (const { rows, ...task } of tasks) {
        const observed = await worker.match({ ...task, probe });
        verifyContact(observed, task, first, 5400);
        if (probe === "control")
          assert.equal(hash(observed), hash(rows), profile + " control mismatch");
        all.push(...observed);
      }
      const bytes = gzipSync(JSON.stringify(all));
      writeFileSync(join(out, profile + "-" + probe + ".json.gz"), bytes, { flag: "wx" });
      const report = { ...compare(base, all, probe, profile), sha256: sha(bytes) };
      event("result", report);
      results.push(report);
      console.log(
        profile,
        probe,
        report.saved,
        report.beats,
        report.losses.length,
        report.contacts.length,
        report.passed,
      );
    }
  }
  await worker.close();
  writeFileSync(join(out, "summary.json"), JSON.stringify(results, null, 2) + "\n", { flag: "wx" });
  event("complete", { races: sum(results, (r) => r.starts / 6) });
} finally {
  await browser.close();
}
