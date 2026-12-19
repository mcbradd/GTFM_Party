import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const approved = "M1|17|bait|hand|depart";
const replacement = "M1|17|bait|lever|depart";
const historical = "1376f9a98683a03a14f967d3a27bf343bb690149482944b7ab34ee7007825123";
const versions = {
  app: "0.1.2",
  protocol: "edition.1",
  engine: "0.21.0",
  survey: "1",
  data: "1",
  source: "1",
  publicCatalog: "1",
  rights: "1",
  build: "fb25733c0af185d50f72a9a5cd113a18520fb4e2",
  builtAt: "2026-12-19T09:00:00Z",
  receipt: "1",
};
const reservation = {
  story: "press-m01",
  grant: 10001,
  confirmation: 10002,
  owner: 44,
  request: 9999,
  terms: "agree-v1",
  starts: "2026-12-19T10:00:00Z",
  expires: "2026-12-19T14:00:00Z",
  sample: historical,
};

type Input = {
  versions: typeof versions;
  reservation: typeof reservation;
  sources: { sense: number; page: string; credit: string; retired: boolean }[];
  slug: string;
  kind: string;
  url: string;
  baseline: string;
  sample: string;
  removal: string;
  replacement: string;
  evidence: string;
  seed: number;
  streams: Record<string, number>;
};

function proof(sample: string, evidence: string) {
  return hash("sha256", sample) === evidence ? null : "fresh-proof-required";
}

function refusal(input: Input) {
  const [magnet, bait] = input.sources;
  if (bait.retired) return "retired-sense";
  if (magnet.sense !== 1 || bait.sense !== 2) return "source-order";
  if (input.sources.some((row) => !row.credit)) return "missing-credit";
  if (hash("sha256", bait.page) !== hash("sha256", "bait")) return "page-mismatch";
  for (const key of Object.keys(versions) as (keyof typeof versions)[]) {
    if (input.versions[key] !== versions[key]) return "release-mismatch";
  }
  if (input.streams.behavior !== 2076816478) return "stream-drift";
  if (input.slug !== reservation.story || input.kind !== "swap") return "wrong-entry";
  if (input.reservation.grant !== reservation.grant) return "wrong-grant";
  return proof(input.sample, input.evidence);
}

const controls: Record<string, [string, (row: Input) => void]> = {
  tombstone: ["retired-sense", (row) => Object.assign(row.sources[1], { retired: true })],
  reorder: ["source-order", (row) => row.sources.reverse()],
  corrupt: ["page-mismatch", (row) => Object.assign(row.sources[1], { page: "bite" })],
  omit: ["missing-credit", (row) => Object.assign(row.sources[1], { credit: "" })],
  reroll: ["stream-drift", (row) => row.streams.behavior++],
  classic: ["wrong-entry", (row) => Object.assign(row, { kind: "board" })],
  reacquire: ["wrong-grant", (row) => row.reservation.grant++],
  replace: ["fresh-proof-required", (row) => Object.assign(row, { sample: replacement })],
};

const control = process.env.PRESS_CONTROL;
if (control === "clean" || control === "stale") {
  test("the verified proof must match the advertised comparison", () => {
    const sample = control === "clean" ? approved : replacement;
    assert.equal(proof(sample, historical), null, "refuse stale proof at press-m01");
  });
} else {
  const raw = readFileSync(new URL("./proposal.json", import.meta.url), "utf8");
  const { packet, owner, input, expected, refusals } = JSON.parse(raw);
  const row: Input = input;

  test("a verified Swap retains its identity through a preview", () => {
    assert.equal(packet, "C1.v1");
    assert.equal(owner, "PressEditor");
    assert.deepEqual(row.versions, versions);
    assert.deepEqual(row.reservation, reservation);
    assert.equal(row.url, "/GTFM_Party/?press=press-m01");
    assert.equal(row.baseline, "M1|17|magnet|pin|depart");
    assert.equal(row.sample, approved);
    assert.equal(row.removal, "M1|17|empty|none|stall");
    assert.equal(row.evidence, historical);
    assert.deepEqual(row.sources, [
      { sense: 1, page: "magnet", credit: "Studio", retired: false },
      { sense: 2, page: "bait", credit: "Studio", retired: false },
    ]);
    assert.equal(row.seed, 17);
    const names = ["atlas", "terrain", "relationships", "behavior", "bots", "decoration"];
    assert.deepEqual(Object.keys(row.streams).sort(), names.sort());
    for (const domain of names) {
      const draw = (n: number) =>
        hash("sha256", `${row.seed}/${domain}/${n}`, "buffer").readUInt32BE();
      assert.equal(row.streams[domain], draw(0));
      assert.equal(expected.preview[domain], draw(domain === "decoration" ? 1 : 0));
    }
    assert.equal(refusal(row), null);
    assert.equal(expected.eligible, true);
  });

  test("the same link and outcome do not transfer proof or rewrite the grant", () => {
    assert.equal(row.replacement, replacement);
    const changed = { ...row, sample: replacement };
    assert.equal(refusal(changed), "fresh-proof-required");
    assert.deepEqual(expected.changed, {
      eligible: false,
      reason: "fresh-proof-required",
      retain: reservation,
      historicalProof: historical,
      availableUntil: reservation.expires,
    });
    const evidence = hash("sha256", replacement);
    assert.deepEqual(expected.rechecked, { eligible: true, evidence });
    assert.equal(refusal({ ...changed, evidence }), null);
  });

  test("each release binding and each hostile sample fails independently", () => {
    for (const key of Object.keys(versions) as (keyof typeof versions)[]) {
      const changed = structuredClone(row);
      changed.versions[key] += "-different";
      assert.equal(refusal(changed), "release-mismatch", key);
    }
    const cases = [{ case: "each-version", reason: "release-mismatch" }];
    for (const [name, [reason, alter]] of Object.entries(controls)) {
      const changed = structuredClone(row);
      alter(changed);
      assert.equal(refusal(changed), reason, name);
      cases.push({ case: name, reason });
    }
    assert.deepEqual(refusals, cases);
  });
}
