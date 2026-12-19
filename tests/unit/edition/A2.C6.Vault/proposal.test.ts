import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Custody = {
  requestId: string;
  intendedTick: number;
  deadlineTick: number;
  payloadDigest: string;
  ingressTick: number;
};

type Proposal = {
  packet: "C6.v1";
  owner: "Vault";
  input: {
    lock: {
      seat: number;
      quote: { revision: number; fare: number; route: string[]; offer: string };
      rejectedQuoteRevision: number;
      travelOnlyQuote: { revision: number; fare: number; route: string[]; offer: null };
      receipt: Custody;
      switch: { from: string; to: string; tick: number; directCommitment: boolean };
    };
    stamp: {
      receipt: Custody;
      originalSampleMs: number;
      serviceWatchdogMs: number;
      creditedShiftMs: number;
    };
  };
  expected: {
    pendingLock: {
      receipt: Custody;
      viewerSeat: number;
      route: string[];
      fare: number;
      publicOrders: unknown[];
      reservedFare: number;
      debit: number;
      submissions: number;
      remainingTicks: number;
    };
    staleOffer: { status: string; route: string[]; debit: number; lock: null; recovery: string };
    travelOnly: {
      quoteRevision: number;
      route: string[];
      fare: number;
      offer: null;
      locked: boolean;
    };
    locked: { requestId: string; reservedFare: number; debit: number };
    paid: { requestId: string; debit: number; contestedEffect: string; dispositionCount: number };
    interruptedStamp: {
      status: string;
      requestId: string;
      visibleByMs: number;
      finalReceipt: null;
    };
    settledStamp: {
      requestId: string;
      status: string;
      resourceDelta: number;
      authorityTick: number;
    };
    recoveredStamp: {
      receipt: Proposal["expected"]["settledStamp"];
      additionalDelta: number;
      additionalSignals: number;
      dispositionCount: number;
      publicCustody: null;
    };
  };
  refusals: { case: string; reason: string }[];
};

const path = process.env.VAULT_C6_VECTOR ?? new URL("proposal.json", import.meta.url);
const { packet, owner, input, expected, refusals } = JSON.parse(
  readFileSync(path, "utf8"),
) as Proposal;

test("C6 a direct controller switch keeps pending custody private and submits once", () => {
  assert.equal(packet, "C6.v1");
  assert.equal(owner, "Vault");
  const { seat, quote, receipt, switch: handoff } = input.lock;
  assert.notEqual(handoff.from, handoff.to);
  assert.equal(handoff.directCommitment, true);
  assert.equal(receipt.deadlineTick, 899);
  assert.match(receipt.payloadDigest, /^[0-9a-f]{64}$/);
  assert.ok(receipt.intendedTick <= receipt.ingressTick);
  assert.ok(receipt.ingressTick < handoff.tick);
  assert.deepEqual(
    expected.pendingLock,
    {
      receipt,
      viewerSeat: seat,
      route: quote.route,
      fare: 3,
      publicOrders: [],
      reservedFare: 0,
      debit: 0,
      submissions: 1,
      remainingTicks: receipt.deadlineTick - handoff.tick,
    },
    "a controller switch must keep the original custody and private pending purchase",
  );
  assert.equal(expected.pendingLock.fare, quote.fare);
  assert.ok(expected.pendingLock.remainingTicks > 0);
});

test("C6 stale offers leave a route editable and Travel only still needs Lock", () => {
  const { quote, rejectedQuoteRevision, travelOnlyQuote } = input.lock;
  assert.ok(rejectedQuoteRevision < quote.revision);
  assert.ok(travelOnlyQuote.revision > quote.revision);
  assert.deepEqual(travelOnlyQuote.route, quote.route);
  assert.equal(travelOnlyQuote.offer, null);
  assert.deepEqual(expected.staleOffer, {
    status: "refused",
    route: quote.route,
    debit: 0,
    lock: null,
    recovery: "review-current-quote",
  });
  assert.deepEqual(expected.travelOnly, {
    quoteRevision: travelOnlyQuote.revision,
    route: quote.route,
    fare: travelOnlyQuote.fare,
    offer: null,
    locked: false,
  });
});

test("C6 private Lock reserves once and Journey keeps the debit after a paid loss", () => {
  const { quote, receipt } = input.lock;
  assert.deepEqual(expected.locked, {
    requestId: receipt.requestId,
    reservedFare: quote.fare,
    debit: 0,
  });
  assert.deepEqual(expected.paid, {
    requestId: receipt.requestId,
    debit: 3,
    contestedEffect: "lost",
    dispositionCount: 1,
  });
});

test("C6 interrupted stamp service reconciles the original settled receipt once", () => {
  const { receipt, originalSampleMs, serviceWatchdogMs, creditedShiftMs } = input.stamp;
  assert.notEqual(receipt.requestId, input.lock.receipt.requestId);
  assert.match(receipt.payloadDigest, /^[0-9a-f]{64}$/);
  assert.ok(receipt.ingressTick <= receipt.deadlineTick);
  assert.equal(serviceWatchdogMs, originalSampleMs + 13_000);
  assert.ok(creditedShiftMs > 0 && creditedShiftMs <= 12_000);
  assert.deepEqual(expected.interruptedStamp, {
    status: "service-interrupted",
    requestId: receipt.requestId,
    visibleByMs: serviceWatchdogMs,
    finalReceipt: null,
  });
  assert.deepEqual(expected.settledStamp, {
    requestId: receipt.requestId,
    status: "applied",
    resourceDelta: -1,
    authorityTick: receipt.intendedTick,
  });
  assert.deepEqual(
    expected.recoveredStamp,
    {
      receipt: expected.settledStamp,
      additionalDelta: 0,
      additionalSignals: 0,
      dispositionCount: 1,
      publicCustody: null,
    },
    "recovering a settled stamp must keep the debit and signal count unchanged",
  );
});

test("C6 distinguishes refused offer, invalid confirmation and interrupted custody", () => {
  assert.deepEqual(refusals, [
    { case: "stale-offer", reason: "offer-quote-changed" },
    { case: "invalid-offer", reason: "offer-invalid" },
    { case: "switch-onto-lock", reason: "fresh-confirmation-required" },
    { case: "late-lock", reason: "lock-deadline-closed" },
    { case: "competing-pending-lock", reason: "request-already-pending" },
    { case: "stamp-ruling-unavailable", reason: "service-interrupted" },
    { case: "different-stamp-for-same-id", reason: "custody-payload-changed" },
    { case: "replaced-pending-id", reason: "original-request-required" },
    { case: "stale-epoch", reason: "authority-epoch-changed" },
  ]);
});
