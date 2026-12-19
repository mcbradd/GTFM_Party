import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  type Accepted,
  contentKeys,
  digest,
  type Input,
  type Mutation,
  manifestBytes,
  observe,
  replace,
  traceSeed,
  versionKeys,
} from "./probe.ts";

type Proposal = {
  packet: "C1.v1";
  owner: "Librarian";
  input: Input;
  expected: Accepted;
  refusals: Mutation[];
};

function control(): Input {
  const slug = "miniature";
  const path = "samples/miniature.txt";
  const credit = {
    path,
    author: "Synthetic author",
    source: "fixture",
    terms: "fixture permission",
  };
  const content = Object.fromEntries(
    contentKeys.map((key) => [key, key + "\n"]),
  ) as Input["candidate"]["content"];
  content.fileManifest = manifestBytes(digest(content.presentation), credit);
  const release = {
    git: "1".repeat(40),
    buildTime: "2026-12-19T00:00:00.000Z",
    versions: Object.fromEntries(
      versionKeys.map((key) => [key, key + "-v1"]),
    ) as Input["trustedRelease"]["versions"],
    hashes: Object.fromEntries(
      contentKeys.map((key) => [key, digest(content[key])]),
    ) as Input["trustedRelease"]["hashes"],
  };
  const reservation = {
    grant: "grant-a",
    comparisonHash: digest("old page"),
    receipt: "old-proof",
  };
  const rows = [{ id: 1, key: "spoon", state: "active" as const }];
  return {
    trustedRelease: release,
    candidate: {
      release: structuredClone(release),
      content,
      comparison: { slug, path, revision: release.git, pageHash: release.hashes.presentation },
      credit: [credit],
      reservation: { ...reservation },
      proof: { revision: release.git, pageHash: release.hashes.presentation, receipt: "new-proof" },
    },
    prior: { slug, reservation },
    registry: { prior: rows, source: rows, canonical: rows, used: [1] },
    seed: { value: 41, trace: traceSeed(41) },
  };
}

const corruptPage = {
  case: "corrupt-page",
  reason: "content-digest",
  path: ["candidate", "content", "presentation"],
  value: "changed page\n",
};

test("C1 clean miniature accepts a replaced comparison and keeps the existing reservation", () => {
  const input = control();
  assert.notEqual(input.candidate.comparison.pageHash, input.prior.reservation.comparisonHash);
  const observed =
    process.env.C1_LIBRARIAN_CONTROL === "corrupt-page"
      ? observe(replace(input, corruptPage))
      : observe(input);
  assert.deepEqual(observed, {
    comparisonHash: input.candidate.release.hashes.presentation,
    reservation: input.prior.reservation,
    senseIds: [1],
  });
});

test("C1 miniature independently refuses the corrupted comparison page", () => {
  assert.equal(observe(replace(control(), corruptPage)), "content-digest");
});

test("C1 portable proposal accepts an updated comparison and refuses each planted case", () => {
  const url = new URL(
    "../../../../scripts/edition/cases/A2.C1.Librarian/proposal.json",
    import.meta.url,
  );
  const bytes = readFileSync(url, "utf8");
  assert(!bytes.startsWith("\uFEFF") && !bytes.includes("\r") && bytes.endsWith("\n"));
  const { input, expected, refusals, packet, owner } = JSON.parse(bytes) as Proposal;
  assert.equal(packet, "C1.v1");
  assert.equal(owner, "Librarian");

  assert.notEqual(input.candidate.comparison.pageHash, input.prior.reservation.comparisonHash);
  assert.equal(input.candidate.comparison.slug, input.prior.slug);
  assert.notDeepEqual(input.registry.source, input.registry.canonical, "source order must vary");
  assert.deepEqual(input.seed.trace.encounterWithExtraLayoutDraw, input.seed.trace.encounter);
  assert.notEqual(input.seed.trace.layout[0], input.seed.trace.encounter[0]);
  assert.deepEqual(observe(input), expected);
  assert.deepEqual(expected.reservation, input.prior.reservation);
  const expectedRefusals = [
    ...versionKeys.map((key) => ["drift-" + key, "release-version"]),
    ["short-revision", "release-identity"],
    ["reorder-canonical", "canonical-order"],
    ["reassign-id", "immutable-sense-id"],
    ["reuse-tombstone", "immutable-sense-id"],
    ["overflow-sense", "invalid-sense-id"],
    ["use-tombstone", "inactive-sense"],
    ["corrupt-page", "content-digest"],
    ["omit-credit", "missing-credit"],
    ["change-credit", "credit-mismatch"],
    ["leak-stream-state", "seed-stream"],
    ["change-slug", "sample-mismatch"],
    ["stale-sample", "sample-mismatch"],
    ["rewrite-reservation", "reservation-changed"],
    ["reuse-proof", "fresh-proof"],
  ];
  assert.deepEqual(
    refusals.map((row) => [row.case, row.reason]),
    expectedRefusals,
  );
  for (const refusal of refusals) {
    assert.equal(observe(replace(input, refusal)), refusal.reason, refusal.case);
  }
});
