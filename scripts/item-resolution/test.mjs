import assert from "node:assert/strict";
import test from "node:test";
import { loop } from "./loop.mjs";
import { reviewer } from "./review.mjs";
import { reconcile, tickets, validate } from "./tasks.mjs";

function data() {
  const r = {
    id: 0,
    word: "xyz",
    noun: "xyz",
    kind: "noun",
    input: "xyz",
    useKey: "xyz",
    views: {
      idle: { area: 14, key: "icon" },
      identity: { key: "caption", font: 14, ink: 30, labels: ["xyz", "Pickup"], role: "Pickup" },
    },
    simulation: { tick: 12, failures: [] },
    logic: { checks: [], attributes: {} },
    recognition: { idle: { rank: 3 } },
  };
  const issue = { id: 0, type: "failure", detail: "wrong effect" };
  return {
    meta: { revision: "test" },
    totals: { items: 1, issues: { failure: 1 } },
    rows: [r],
    issues: [issue],
  };
}
test("idempotent, reopens a regression, refuses phantom fixes", () => {
  const d = data();
  const a = reconcile(d),
    id = tickets(d)[0].id;
  assert.equal(a[id].kind, "bug");
  assert.deepEqual(a, reconcile(d, a));
  d.issues = [];
  assert.throws(() => validate(d));
  d.totals.issues.failure = 0;
  d.rows[0].word = "removed";
  assert.equal(reconcile(d, a)[id].status, "open");
  d.rows[0].word = "xyz";
  const fixed = reconcile(d, a);
  assert.equal(fixed[id].status, "verified");
  assert.equal(reconcile(data(), fixed)[id].status, "open");
});
test("new image, missing cue or a failed observation invalidates a review", () => {
  const d = data();
  d.issues[0].type = "recognition";
  d.totals.issues = { recognition: 1 };
  const checked = new Map([["xyz", { image: "icon", cue: "reviewed silhouette" }]]);
  const run = () => Object.values(reconcile(d, {}, reviewer(d, checked)))[0].status;
  assert.equal(run(), "verified");
  d.rows[0].views.idle.key = "new";
  assert.equal(run(), "open");
  d.rows[0].views.idle.key = "icon";
  d.rows[0].views.identity.ink = 0;
  assert.equal(run(), "open");
});
test("unrelated peer differences and identical captions remain open", () => {
  const d = data(),
    r = d.rows[0];
  d.rows.push({ ...r, id: 1, useKey: "abc" });
  const judge = reviewer(d, new Map());
  assert.equal(
    judge({ issue: { type: "candidate", detail: "Missing climb compared with 6 peers" } }, r),
    null,
  );
  assert.equal(judge({ issue: { type: "lookalike" } }, r), null);
});
test("two rounds of fixes and two matching retests required", () => {
  let repairs = 0,
    scans = 0;
  const open = tickets(data());
  const run = () =>
    loop({
      load: () => ({
        complete: repairs === 2,
        summary: { open: repairs === 2 ? 0 : 1, digest: String(repairs) },
        open: repairs === 2 ? [] : open,
        findings: "stable",
      }),
      repair: () => {
        repairs++;
      },
      record: () => {},
      scan: () => {
        scans++;
      },
    });
  assert.equal(run().open, 0);
  assert.equal(repairs, 2);
  assert.equal(scans, 4);
});
test("fixed point with an unresolved defect never becomes clean", () => {
  assert.throws(
    () =>
      loop({
        load: () => ({
          summary: { open: 1, digest: "same" },
          open: tickets(data()),
          complete: false,
        }),
        repair: () => {},
        record: () => {},
        scan: () => {},
      }),
    /No progress/,
  );
});

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("CLI hands a reproducible bug to a worker and confirms with two fresh scans", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "item-resolution-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const path of ["scripts/item-qa", "scripts/item-resolution", "report/item-qa"])
    mkdirSync(join(cwd, path), { recursive: true });
  const put = (path, text) => writeFileSync(join(cwd, path), text);
  const d = data();
  Object.assign(d.totals, {
    unresolved: 0,
    aliasDifferences: 0,
    scoreCases: 1,
    combinations: 1,
    checks: 1,
    spellings: 1,
    scored: 1,
    simulated: 1,
  });
  d.totals.issues.gap = 0;
  d.meta.digest = "fixture";
  d.meta.controls = { blank: true };
  d.rows[0].simulation.final = Array(6).fill(0);
  d.rows[0].views.shown = d.rows[0].views.idle;
  d.combinations = [{ ok: true }];
  put("report/item-qa/report.json", JSON.stringify(d));
  put("scripts/item-resolution/reviewed-art.json", "{}");
  put(
    "scripts/item-qa/run.mjs",
    `
 import fs from 'node:fs'
 if(!process.argv.includes('--fresh'))throw Error('cached scan')
 const file='report/item-qa/report.json',d=JSON.parse(fs.readFileSync(file))
 if(fs.existsSync('fixed')){
 d.issues=[];d.totals.issues.failure=0;d.meta.digest='fixed'
 }
 fs.writeFileSync(file,JSON.stringify(d))
 `,
  );
  put(
    "worker.mjs",
    `
 import fs from 'node:fs'
 const {open}=JSON.parse(fs.readFileSync(process.argv[2]))
 if(open.length!==1||open[0].subject!=='xyz'||open[0].kind!=='bug')throw Error('routing')
 fs.writeFileSync('fixed','yes')
 `,
  );
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./run.mjs", import.meta.url)), "--worker", "worker.mjs"],
    { cwd },
  );
  const result = JSON.parse(readFileSync(join(cwd, "report/resolution/result.json")));
  assert.equal(result.pass, 4);
  assert.equal(result.confirmed, true);
  assert.equal(result.summary.verified, 1);
});
