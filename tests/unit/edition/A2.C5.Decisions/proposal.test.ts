import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const route = ["S.b", "S.l", "S.w"];
const untouched = { balance: 1, reserved: 0, debit: 0, vote: null, claim: null, seal: false };
function checkRefusal(row: { debit: number; editable: boolean }) {
  assert.equal(row.debit, 0, "A stale offer cannot buy even the valid legs");
  assert.equal(row.editable, true, "Orders still open for repair");
}

test("C5 control · atomic refusal", () => {
  const refused = { debit: 0, editable: true };
  checkRefusal(refused);
  assert.throws(() => checkRefusal({ ...refused, debit: 1 }), /stale offer/);
  assert.throws(() => checkRefusal({ ...refused, editable: false }), /repair/);
});

test("C5 · one private proposal through interruption, reveal and replay", () => {
  const bytes = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert(!bytes.includes("\r") && bytes.endsWith("\n"));
  const { packet, owner, input, expected: out, refusals } = JSON.parse(bytes);
  assert.deepEqual([packet, owner], ["C5.v1", "Decisions"]);
  assert.deepEqual(input.order, {
    seat: 4,
    binding: 7,
    epoch: 2,
    phase: "Orders",
    closeExclusive: 900,
    quote: 18,
    route,
    fare: 1,
    buyStep: 1,
    toll: 0,
    waiver: 0,
    mark: "Sail",
    offer: { receiver: "S.w", quotedRevision: 8, actualRevision: 9 },
    privateDraft: "hovering load",
  });
  assert.deepEqual(input.actions, [
    [780, "Lock", 18, 41],
    [800, "Travel only", 19, null],
    [820, "Lock", 19, 42],
    [821, "disconnect", 19, 42],
    [850, "rejoin", 19, 42],
  ]);
  checkRefusal(out.refused);
  assert.deepEqual(out.refused, {
    ...untouched,
    request: 41,
    reason: "receiver changed",
    editable: true,
    route,
    draft: input.order.privateDraft,
    next: ["Edit", "Travel only"],
  });
  assert.deepEqual(out.requoted, {
    ...untouched,
    quote: 19,
    route,
    draft: input.order.privateDraft,
    offer: null,
    price: 1,
    mark: "Sail",
    flag: false,
    next: "Lock",
  });
  assert.deepEqual(out.pending, { ...untouched, request: 42, next: "Check status" });
  assert.deepEqual(out.locked, {
    ...untouched,
    request: 42,
    quote: 19,
    reserved: 1,
    seal: true,
    editable: false,
    public: { seat: 4, sealed: true },
    rejoinTick: 850,
    remaining: 50,
    resend: false,
  });
  const paid = { route, balance: 0, reserved: 0, debit: 1, vote: "Sail", flag: false, claim: null };
  assert.deepEqual(out.paid, { ...paid, request: 42, reason: "Travel only" });
  assert.deepEqual(input.otherVisit, {
    offerValid: true,
    priority: [3, 4, 5, 6, 1, 2],
    bids: [4, 3],
  });
  assert.deepEqual(out.lost, { ...paid, winner: 3, reason: "higher priority", refund: 0 });
  assert.deepEqual(input.recovery, {
    host: 4,
    provenSeats: [4, 3],
    confirmed: [3, 4],
    chains: [
      [10, 11, 12],
      [10, 11],
    ],
    partial: 10,
    reveal: 11,
    settled: 12,
  });
  assert.deepEqual(out.replayed, {
    epoch: 3,
    hostSeat: 4,
    human: [3, 4],
    cpu: [1, 2, 5, 6],
    agreed: [3, 4],
    common: 11,
    excluded: [12],
    accepted: [[4, 820, "Lock", 19, 42]],
    settlement: paid,
    newLock: false,
  });
  assert.deepEqual(out.otherCommonMilestones, [
    { common: 10, phase: "Orders", tick: 0, ...untouched },
    { common: 12, phase: "Make", balance: 0, newDebits: 0, newVotes: 0 },
  ]);
  assert.deepEqual(input.timingMs, {
    lock: { sample: 100, displayed: 600 },
    stamp: {
      request: 71,
      sample: 1000,
      custody: 1100,
      stop: 1200,
      resume: 2200,
      interrupt: 1300,
      displayed: 2400,
      repeatedCustody: 2450,
    },
  });
  const { lock, stamp } = input.timingMs;
  const elapsed = stamp.displayed - stamp.sample;
  assert.deepEqual(out.timingMs, {
    lockGross: lock.displayed - lock.sample,
    lockDeduction: 0,
    stampGross: elapsed,
    stampAdjusted: elapsed - (stamp.resume - stamp.stop),
    custodyDebit: 0,
    dispositions: [{ request: 71, state: "applied", stampDelta: -1 }],
  });
  assert.deepEqual(refusals, [
    { case: "stale receiver", reason: "reject whole order" },
    { case: "epoch 2 after replay", reason: "old authority" },
    { case: "corrupt last page", reason: "preserve archive and decline unverified state" },
    { case: "seat 3 silent", reason: "missing agreement" },
    { case: "second disposition", reason: "return recorded result" },
  ]);
});
