import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import manifest from "../../../../scripts/edition/cases/A2/manifest.json" with { type: "json" };

// Shared test fixtures for the seven enumerated Audit orders only. No player data or ballots.
type Case = readonly [lines: string, key: string, actor: string, expected: string, planted: string];
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const a2 = "c06839a62facc1a1d70051dd65337678e99915da9ee4c339679aaa723557aebd";
const text = (name: string) =>
  readFileSync(`docs/production2/${name}`, "utf8").replaceAll("\r\n", "\n");

function fixture(order: string, source: string, cases: readonly Case[]) {
  const [file, range] = source.split(":");
  const [first, last] = range.split("-").map(Number);
  const lines = text(file).split("\n");
  const common = text("production.md").split("\n").slice(35, 78);
  const receipts = cases.map(([span, key, actor, expected, planted]) => ({
    span,
    key,
    actor,
    expected,
    planted,
    observed: expected,
    denied: planted,
    restored: expected,
  }));
  const record = {
    scope: "synthetic-coverage-v1",
    order,
    source,
    requirements: digest([common, lines.slice(first - 1, last)]),
    author: "/root/auditor",
    manifest: structuredClone(manifest),
    manifestDigest: a2,
    receipts,
  };
  // A simulated assignment and review binding, never an actual Cross signature.
  return {
    record,
    review: {
      expectedReviewer: "/root/cross",
      kind: "synthetic",
      original: true,
      fresh: true,
      digest: digest(record),
    },
  };
}

type Sample = ReturnType<typeof fixture>;
type Examine = (candidate: unknown) => "accept" | "refuse";

export function coverage(url: string, order: string, source: string, cases: readonly Case[]) {
  const make = () => fixture(order, source, cases);
  const [file, range] = source.split(":");
  const [first, last] = range.split("-").map(Number);
  const plan = make().record;
  function verifyContrast(sample: Sample) {
    assert.equal(sample.record.order, order);
    assert.equal(sample.record.receipts.length, cases.length);
    cases.forEach(([span, key, actor, expected, planted], i) => {
      const row = sample.record.receipts[i];
      assert.deepEqual([row.span, row.key, row.actor], [span, key, actor]);
      assert.equal(row.observed, expected, key);
      assert.equal(row.denied, planted, key);
      assert.equal(row.restored, expected, key);
    });
  }
  test(`Audit control ${order} - signed scope and positive observations`, () => {
    const lock = text("lock/orders.ndjson")
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s))
      .find((x) => x[0] === order);
    const index = JSON.parse(text("lock/index.json"));
    const [ref, protocol] = lock[6];
    assert.equal(index.source[ref.split(":")[0]], file);
    assert.equal(ref.split(":")[1], range);
    assert.equal(protocol, "p0:36-78");
    assert.equal(lock[2], "Auditor");
    assert.deepEqual(lock[3], ["A2"]);
    assert.deepEqual(lock[4], ["Cross"]);
    assert.deepEqual(lock[5], [`~${order}`]);
    assert.equal(digest(manifest), a2);
    assert.equal(manifest.revision, 4);
    assert.equal(
      manifest.packets.reduce((n, p) => n + p.members.length, 0),
      47,
    );
    assert.ok(cases.length > 0);
    assert.equal(new Set(cases.map((x) => x[1])).size, cases.length);
    for (const [span, key, actor, expected, planted] of cases) {
      const bounds = span.split("-").map(Number);
      assert.ok(
        bounds.every((n) => n >= first && n <= last),
        span,
      );
      assert.ok(key && actor && expected && planted && expected !== planted);
    }
    verifyContrast(make());
  });
  test(`Audit control ${order} - paired disproofs and restoration`, () => {
    for (const [i, [, key]] of cases.entries()) {
      const bad = make();
      const row = bad.record.receipts[i];
      row.observed = row.planted;
      assert.throws(() => verifyContrast(bad), { name: "AssertionError" }, key);
      row.observed = row.expected;
      verifyContrast(bad);
    }
  });
  test(`Audit control ${order} - omission, obscured actor, corrupt manifest and alias`, () => {
    const control = (s: Sample) => {
      verifyContrast(s);
      assert.equal(digest(s.record.manifest), a2);
      assert.equal(s.review.expectedReviewer, "/root/cross");
      assert.notEqual(s.record.author, s.review.expectedReviewer);
    };
    const changes: Array<(s: Sample) => void> = [
      (s) => {
        s.record.receipts.pop();
      },
      (s) => {
        s.record.receipts[1] = s.record.receipts[0];
      },
      (s) => {
        s.record.receipts[0].actor = "";
      },
      (s) => {
        s.record.manifest.packets.pop();
      },
      (s) => {
        s.review.expectedReviewer = s.record.author;
      },
    ];
    for (const change of changes) {
      const sample = make();
      change(sample);
      sample.review.digest = digest(sample.record);
      assert.throws(() => control(sample), { name: "AssertionError" });
    }
    control(make());
  });
  // Calibration: explicitly claim the first false observation, even with a renewed review digest.
  test(`Audit witness ${order} - ${cases[0][1]}`, () => {
    const sample = make();
    if (process.env.AUDIT_DISPROVE === "1") {
      const row = sample.record.receipts[0];
      row.observed = row.planted;
      sample.review.digest = digest(sample.record);
    }
    verifyContrast(sample);
  });

  // Only the control/witness tests run at .1. A normal run always requires the .2 implementation.
  const oracle = async (): Promise<Examine> =>
    (await import(new URL("./oracle.ts", url).href)).examine;
  test(`${order} accepts complete evidence and joins by key, not arrival order`, async () => {
    const examine = await oracle();
    const sample = make();
    const copy = structuredClone(sample);
    assert.equal(examine(sample), "accept");
    assert.deepEqual(sample, copy);
    sample.record.receipts.reverse();
    sample.review.digest = digest(sample.record);
    assert.equal(examine(sample), "accept");
    sample.review.digest = copy.review.digest;
    assert.equal(examine(sample), "refuse", "stale review after reorder");
  });
  test(`${order} denies missing, duplicate, obscured, transplanted or falsely positive receipts`, async () => {
    const examine = await oracle();
    const s = make();
    const refuse = (reason: string) => {
      s.review.digest = digest(s.record);
      assert.equal(examine(s), "refuse", reason);
    };
    for (const [i, prior] of plan.receipts.entries()) {
      const rows = s.record.receipts;
      rows.splice(i, 1);
      refuse(`missing ${prior.key}`);
      rows.splice(i, 0, { ...rows[0] });
      refuse(`duplicate ${prior.key}`);
      for (const patch of [
        { actor: "unknown" },
        { span: "0" },
        { observed: prior.planted },
        { denied: "" },
        { restored: prior.planted },
        { key: order },
        { actor: plan.author },
        { planted: prior.expected, denied: prior.expected },
        { expected: prior.planted, observed: prior.planted, restored: prior.planted },
      ]) {
        rows[i] = { ...prior, ...patch };
        refuse(prior.key);
      }
      rows[i] = { ...prior };
    }
    s.review.digest = digest(s.record);
    assert.equal(examine(s), "accept");
  });
  test(`${order} rejects self-review, manifest drift, changed scope and hidden material`, async () => {
    const examine = await oracle();
    const mutations: Array<(s: Sample) => void> = [
      (s) => {
        s.review.expectedReviewer = s.record.author;
      },
      (s) => {
        s.review.expectedReviewer = "";
      },
      (s) => {
        s.review.fresh = false;
      },
      (s) => {
        s.review.original = false;
      },
      (s) => {
        s.review.kind = "approved";
      },
      (s) => {
        s.record.author = "/root/cross";
      },
      (s) => {
        s.record.order = "Q.ready";
      },
      (s) => {
        s.record.scope = "live";
      },
      (s) => {
        s.record.source = "";
      },
      (s) => {
        s.record.requirements = "0".repeat(64);
      },
      (s) => {
        s.record.manifest.revision--;
      },
      (s) => {
        s.record.manifest.packets[0].members.pop();
        s.record.manifestDigest = digest(s.record.manifest);
      },
      (s) => {
        s.record.manifestDigest = "1".repeat(64);
      },
      (s) => {
        Object.assign(s.record.receipts[0], { sealed: "synthetic sentinel" });
      },
      (s) => {
        Object.assign(s.review, { privateAnswer: "synthetic sentinel" });
      },
      (s) => {
        Object.assign(s, { verdict: "qualified" });
      },
    ];
    for (const change of mutations) {
      const sample = make();
      change(sample);
      sample.review.digest = digest(sample.record);
      assert.equal(examine(sample), "refuse", change.toString());
    }
    for (const invalid of [null, [], false, {}, plan, { record: plan, review: null }])
      assert.equal(examine(invalid), "refuse");
    assert.equal(examine(make()), "accept");
  });
}
