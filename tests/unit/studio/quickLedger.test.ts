import assert from "node:assert/strict";
import test from "node:test";
import { raceScores } from "../../../src/core/raceScores.ts";
import { quickFinish } from "../../../src/games/edition/maker/finish.ts";
import { quickLedger, resultTicks } from "../../../src/games/edition/maker/ledger.ts";
import { quickBriefing } from "../../../src/ui/makerEntry.ts";

const seats = [0, 1, 2, 3, 4, 5];

// An independent match card for the 15 unordered pairs. A tied pair pays
// neither person. The maker outcome is applied once outside those pairs.
function tally(maker: number, ticks: readonly (number | null)[]) {
  const points = seats.map(() => 0);
  for (const a of seats) {
    for (let b = a + 1; b < seats.length; b++) {
      const left = ticks[a];
      const right = ticks[b];
      if (left === right) continue;
      if (right === null || (left !== null && left < right)) points[a]++;
      else points[b]++;
    }
  }
  points[maker] += ticks[maker] === null ? -5 : 1;
  return points;
}

test("G23 each maker pays for a miss or earns one extra point, including six last-tick ties", () => {
  for (const maker of seats) {
    for (let mask = 0; mask < 64; mask++) {
      for (const times of [
        [0, 0, 1, 2398, 2399, 2399],
        [2399, 2399, 2399, 2399, 2399, 2399],
        [2399, 12, 18, 0, 3, 4],
      ]) {
        const ticks = Object.freeze(seats.map((s) => (mask & (1 << s) ? times[s] : null)));
        assert.deepEqual(
          raceScores(maker, ticks),
          tally(maker, ticks),
          JSON.stringify({ maker, ticks }),
        );
      }
    }
  }
});

function finish(maker: number, ticks: (number | null)[]) {
  const state = quickFinish(maker);
  for (let tick = 0; tick < 2400; tick++) {
    const receipt = state.capture(
      tick,
      ticks.map((t) => t === tick),
    );
    if (receipt) return receipt;
  }
  assert.fail("unsettled Quick run");
}
function closeResult(ledger: ReturnType<typeof quickLedger>) {
  assert.equal(resultTicks, 300);
  assert.equal(ledger.read().remaining, 300);
  for (let i = 0; i < resultTicks - 1; i++) assert(ledger.step());
  assert.equal(ledger.read().remaining, 1);
  assert(!ledger.rematch());
  assert(ledger.step());
  assert.equal(ledger.read().remaining, 0);
  assert(!ledger.step());
}

test("G24 six G22 receipts pay once, show signed arithmetic and preserve the recap for all six", () => {
  const ledger = quickLedger();
  const start = ledger.read();
  assert.equal(start.match, 1);
  assert(!ledger.step());
  let totals = seats.map(() => 0);
  for (const maker of seats) {
    const receipt = finish(maker, [10, 10, 20, 2399, null, null]);
    assert.equal(ledger.read().nextMaker, maker);
    assert(ledger.settle(start.match, receipt));
    const row = ledger.read();
    assert.equal(row.nextMaker, maker === 5 ? null : maker + 1);
    assert.equal(row.receipts.length, maker + 1);
    assert.deepEqual(row.receipts[maker], receipt);
    const points = tally(maker, receipt.ticks);
    assert.deepEqual(
      row.rows[maker],
      seats.map((i) => ({
        before: totals[i],
        beat: [4, 4, 3, 2, 0, 0][i],
        makerDelta: i === maker ? (i >= 4 ? -5 : 1) : 0,
        points: points[i],
        after: totals[i] + points[i],
      })),
    );
    totals = totals.map((n, i) => n + points[i]);
    assert.deepEqual(row.totals, totals);
    assert(!ledger.settle(start.match, receipt));
    if (maker < 5)
      assert(
        !ledger.settle(
          start.match,
          finish(
            maker + 1,
            seats.map(() => 0),
          ),
        ),
      );
    assert.deepEqual(ledger.read(), row);
    closeResult(ledger);
    assert.deepEqual(ledger.read().rows, row.rows);
    for (const viewer of seats) {
      const session = {
        kind: "session",
        protocol: 1,
        mode: "quick",
        round: Math.min(6, maker + 2),
        epoch: 2,
        seats,
        seed: 36,
        style: "GTFM_Party",
      };
      const briefing = quickBriefing({ session, receipts: row.receipts }, viewer);
      assert(briefing);
      assert.deepEqual(briefing.totals, totals);
      assert.deepEqual(briefing.ranks, row.ranks);
      assert.equal(briefing.nextMaker, row.nextMaker);
    }
  }
  assert.deepEqual(ledger.read().totals, [25, 25, 19, 13, -5, -5]);
  assert.deepEqual(ledger.read().ranks, [1, 1, 3, 4, 5, 5]);
  assert.deepEqual(ledger.read().winners, [0, 1]);
  assert.deepEqual(start.receipts, []);
});

test("G24 six final-tick ties and six wipeouts share first, rematch fences stale verdicts", () => {
  const ledger = quickLedger();
  const first = ledger.read();
  for (const tick of [2399, null]) {
    const { match } = ledger.read();
    for (const maker of seats) {
      const receipt = finish(
        maker,
        seats.map(() => tick),
      );
      assert(ledger.settle(match, receipt));
      closeResult(ledger);
      assert(!ledger.settle(match, receipt));
      if (maker !== 5) assert(!ledger.rematch());
    }
    const recap = ledger.read();
    assert.deepEqual(recap.winners, seats);
    assert.deepEqual(
      recap.totals,
      seats.map(() => (tick === null ? -5 : 1)),
    );
    assert.deepEqual(
      recap.ranks,
      seats.map(() => 1),
    );
    assert(ledger.rematch());
    assert(!ledger.settle(match, recap.receipts[0]));
    assert.deepEqual(ledger.read(), { ...first, match: match + 1 });
    assert.equal(recap.receipts.length, 6);
  }
});

test("G24 invalid or mutable remote receipts cannot change confirmed arithmetic", () => {
  const ledger = quickLedger();
  const original = ledger.read();
  const base = finish(0, [10, 10, 20, 2399, null, null]);
  const malformed: unknown[] = [
    null,
    {},
    { ...base, mode: "race" },
    { ...base, kind: "event" },
    { ...base, deadline: 100 },
    { ...base, maker: 1 },
    { ...base, points: [6, 4, 3, 2, 0, 0] },
    { ...base, points: Array(6) },
    { ...base, ticks: Array(6) },
    { ...base, ticks: Object.setPrototypeOf(Array(6), [...base.ticks]) },
    { ...base, points: Object.setPrototypeOf(Array(6), [...base.points]) },
    { ...base, ticks: base.ticks.slice(1) },
    { ...base, points: base.points.slice(1) },
    ...[-1, 0.5, 2400, Infinity, NaN, "10", undefined].map((t) => ({
      ...base,
      ticks: [t, ...base.ticks.slice(1)],
    })),
  ];
  for (const input of malformed) assert(!ledger.settle(original.match, input));
  assert.deepEqual(ledger.read(), original);
  const supplied = { ...base, ticks: [...base.ticks], points: [...base.points] };
  assert(ledger.settle(original.match, supplied));
  supplied.ticks[0] = 77;
  supplied.points[0] = -50;
  const snapshot = ledger.read();
  assert.deepEqual(snapshot.receipts, [base]);
  assert.deepEqual(snapshot.totals, base.points);
  for (const target of [
    snapshot.totals,
    snapshot.receipts,
    snapshot.receipts[0].ticks,
    snapshot.rows[0][0],
  ])
    assert(Object.isFrozen(target));
});
