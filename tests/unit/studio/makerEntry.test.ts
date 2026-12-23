import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import {
  type QuickReceipt,
  type QuickSession,
  quickBriefing,
  quickCode,
} from "../../../src/ui/makerEntry.ts";

const cases = JSON.parse(
  readFileSync(new URL("../../../docs/studio/fixtures/v1.json", import.meta.url), "utf8"),
).cases;
const sample = (id: string) => cases.find((row: { id: string }) => row.id === id).example;
const first: QuickSession = sample("six-seats");
const tie: QuickReceipt = sample("quick-tie");
const seats = [0, 1, 2, 3, 4, 5];

test("H10P first maker, host, guests and Watch see the same Quick rules and tie credit", () => {
  for (const viewer of [...seats, null]) {
    const start = quickBriefing({ session: first, receipts: [] }, viewer);
    assert(start);
    assert.equal(start.viewer, viewer);
    assert.equal(start.nextMaker, 0);
    assert.deepEqual(start.totals, [0, 0, 0, 0, 0, 0]);
    assert.equal(start.canReady, viewer !== null);
    const second = quickBriefing({ session: { ...first, round: 2 }, receipts: [tie] }, viewer);
    assert(second);
    assert.equal(second.nextMaker, 1);
    assert.deepEqual(second.totals, [5, 4, 3, 2, 0, 0]);
    assert.deepEqual(second.ranks, [1, 2, 3, 4, 5, 5]);
  }
});

test("H10N code alone grants no mode or seat, including Sandbox and ordinary Race invitations", () => {
  assert.equal(quickCode("  abcdef "), "ABCDEF");
  for (const input of ["0012", "ABCDEFG", "ABCDß", " A B C D E F ", "", "AABBCC?"])
    assert.equal(quickCode(input), undefined);
  for (const session of [
    { ...first, mode: "race" },
    { ...first, mode: "Race" },
    sample("missing-member"),
    sample("stale-protocol"),
    { ...first, seats: [5, 4, 3, 2, 1, 0] },
    { ...first, epoch: -1 },
    { ...first, seed: 393216 },
    { ...first, round: 0 },
    { ...first, round: 2 },
    { ...first, seat: 1 },
    { ...first, style: "invalid" },
  ])
    assert.equal(quickBriefing({ session, receipts: [] }, 1), undefined);
  for (const viewer of [-1, 6, 0.2, "0", undefined])
    assert.equal(quickBriefing({ session: first, receipts: [] }, viewer), undefined);
});

test("H10N no forged credit, missed deadline, skipped maker or duplicate turn", () => {
  const session = { ...first, round: 2 };
  for (const row of [
    sample("miscredit"),
    sample("race-tie"),
    { ...tie, deadline: 2399 },
    { ...tie, ticks: [10, 10, 20, 2400, null, null] },
    { ...tie, ticks: [10, 10, 20, -1, null, null] },
    { ...tie, points: [5, 4, 3, 2, 0] },
    { ...tie, maker: 1 },
    { ...tie, ticks: Array(6) },
    null,
  ])
    assert.equal(quickBriefing({ session, receipts: [row] }, 0), undefined);
  assert.equal(
    quickBriefing({ session: { ...first, round: 3 }, receipts: [tie, tie] }, 0),
    undefined,
  );
});

test("H10I each maker risks five, all six turns accumulate exactly once, tied first survives replay", () => {
  const receipts: QuickReceipt[] = [];
  for (const maker of seats) {
    const ticks = [null, null, null, null, null, null];
    receipts.push({
      kind: "receipt",
      mode: "quick",
      maker,
      ticks,
      points: raceScores(maker, ticks),
    });
    if (maker === 4) assert.deepEqual(receipts[maker], sample("quick-wipeout"));
    const snapshot = { session: { ...first, round: Math.min(6, maker + 2) }, receipts };
    const brief = quickBriefing(snapshot, 5);
    assert(brief);
    assert.deepEqual(
      brief.totals,
      seats.map((i) => (i <= maker ? -5 : 0)),
    );
    assert.equal(brief.nextMaker, maker === 5 ? null : maker + 1);
    assert.equal(brief.canReady, maker !== 5);
    if (maker === 5) assert.deepEqual(brief.ranks, [1, 1, 1, 1, 1, 1]);
    assert.deepEqual(quickBriefing(snapshot, 5), brief);
  }
  assert.equal(
    quickBriefing({ session: { ...first, round: 6 }, receipts: [...receipts, tie] }, 1),
    undefined,
  );
});
