import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type AuthorityClock = {
  originAuthorityTick: number;
  phaseTickBase: number;
  ticksPerSecond: number;
  subticksPerTick: number;
  roomTransitTicks: number;
  epoch: number;
};

type Custody = {
  requestId: string;
  intendedTick: number;
  originalCutoffTick: number;
  originalCutoffAuthoritySubtick: number;
  authorityIngressSubtick: number;
  bindingGeneration: number;
  epoch: number;
  payloadDigest: string;
};

type Request = {
  bindingGeneration: number;
  window: {
    phase: "orders" | "run";
    startAuthorityTick: number;
    phaseCloseTickExclusive: number;
  };
  sample: { localSubtick: number; authorityOffsetSubticks: number };
  receipt: Custody;
  fenceProbeIngressSubticks: number[];
};

type Admission = {
  status: "admitted" | "late";
  appliedPhaseTick: number | null;
};

type Proposal = {
  packet: "C6.v1";
  owner: "Vault";
  input: {
    clock: AuthorityClock;
    lock: Request & {
      seat: number;
      travel: { role: "scout"; roadSteps: number[]; addedSteps: number; expressTolls: number };
      quote: { revision: number; fare: number; route: string[]; offer: string };
      rejectedQuoteRevision: number;
      travelOnlyQuote: { revision: number; fare: number; route: string[]; offer: null };
      switch: { from: string; to: string; tick: number; directCommitment: boolean };
    };
    stamp: Request & {
      originalSampleMs: number;
      serviceWatchdogMs: number;
      creditedShiftMs: number;
    };
  };
  expected: {
    admissionFences: { lock: Admission[]; stamp: Admission[] };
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
      originalCutoffAuthoritySubtick: number;
      finalReceipt: null;
    };
    settledStamp: {
      requestId: string;
      status: string;
      resourceDelta: number;
      appliedPhaseTick: number;
      authorityRulingTick: number;
      epoch: number;
    };
    recoveredStamp: {
      custody: Custody;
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

function checkRoomAdmission(
  clock: AuthorityClock,
  request: Request,
  intendedTick: number,
  expectedCutoff: number,
  observations: Admission[],
) {
  const { receipt, window, sample } = request;
  const cutoff = (window.startAuthorityTick + expectedCutoff) * clock.subticksPerTick;
  const tickStart = (window.startAuthorityTick + intendedTick) * clock.subticksPerTick;
  const originalSample = sample.localSubtick + sample.authorityOffsetSubticks;
  assert.equal(receipt.intendedTick, intendedTick);
  assert.equal(expectedCutoff, intendedTick + 1 + clock.roomTransitTicks);
  assert.equal(
    receipt.originalCutoffTick,
    expectedCutoff,
    "custody must retain the original room cutoff",
  );
  assert.equal(receipt.originalCutoffAuthoritySubtick, cutoff);
  assert.equal(receipt.bindingGeneration, request.bindingGeneration);
  assert.equal(receipt.epoch, clock.epoch);
  assert.match(receipt.payloadDigest, /^[0-9a-f]{64}$/);
  assert.ok(intendedTick >= 0 && intendedTick < window.phaseCloseTickExclusive);
  assert.ok(originalSample >= tickStart && originalSample < tickStart + clock.subticksPerTick);
  assert.ok(
    originalSample < receipt.authorityIngressSubtick,
    "authority ingress must follow the original sample",
  );
  assert.ok(receipt.authorityIngressSubtick < cutoff, "ingress at the cutoff is late");
  assert.deepEqual(request.fenceProbeIngressSubticks, [cutoff - 1, cutoff, cutoff + 1]);
  assert.deepEqual(
    observations,
    [
      { status: "admitted", appliedPhaseTick: intendedTick },
      { status: "late", appliedPhaseTick: null },
      { status: "late", appliedPhaseTick: null },
    ],
    "late commitments must never shift to an open tick",
  );
}

test("C6 Travel only removes the optional offer while preserving the legal trip price", () => {
  const { quote, rejectedQuoteRevision, travelOnlyQuote, travel } = input.lock;
  assert.equal(
    travelOnlyQuote.fare,
    quote.fare,
    "withdrawing an offer cannot reprice an unchanged trip",
  );
  assert.ok(rejectedQuoteRevision < quote.revision);
  assert.ok(travelOnlyQuote.revision > quote.revision);
  assert.deepEqual(quote.route, ["S.b", "S.l", "S.w"]);
  assert.deepEqual(travelOnlyQuote.route, quote.route);
  assert.deepEqual(travel, { role: "scout", roadSteps: [1, 1], addedSteps: 1, expressTolls: 0 });
  assert.equal(quote.fare, travel.addedSteps + travel.expressTolls);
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
    fare: quote.fare,
    offer: null,
    locked: false,
  });
});

test("C6 room commitments use the original exclusive cutoff on one authority clock", () => {
  const { clock, lock, stamp } = input;
  assert.deepEqual(
    clock,
    {
      originAuthorityTick: 0,
      phaseTickBase: 0,
      ticksPerSecond: 60,
      subticksPerTick: 1_000,
      roomTransitTicks: 12,
      epoch: 4,
    },
    "Lock and Run stamp must use a shared zero-based authority clock",
  );
  assert.deepEqual(lock.window, {
    phase: "orders",
    startAuthorityTick: 0,
    phaseCloseTickExclusive: 900,
  });
  assert.deepEqual(stamp.window, {
    phase: "run",
    startAuthorityTick: 4_200,
    phaseCloseTickExclusive: 2_400,
  });
  checkRoomAdmission(clock, lock, 881, 894, expected.admissionFences.lock);
  checkRoomAdmission(clock, stamp, 1045, 1058, expected.admissionFences.stamp);
});

test("C6 a direct controller switch keeps pending custody private and submits once", () => {
  assert.equal(packet, "C6.v1");
  assert.equal(owner, "Vault");
  const { seat, quote, receipt, window, switch: handoff } = input.lock;
  assert.notEqual(handoff.from, handoff.to);
  assert.equal(handoff.directCommitment, true);
  assert.ok(window, "Orders must expose its original phase deadline");
  const handoffAuthoritySubtick =
    (window.startAuthorityTick + handoff.tick) * input.clock.subticksPerTick;
  assert.ok(receipt.authorityIngressSubtick < handoffAuthoritySubtick);
  assert.deepEqual(
    expected.pendingLock,
    {
      receipt,
      viewerSeat: seat,
      route: quote.route,
      fare: quote.fare,
      publicOrders: [],
      reservedFare: 0,
      debit: 0,
      submissions: 1,
      remainingTicks: window.phaseCloseTickExclusive - handoff.tick,
    },
    "a controller switch must keep the original custody, deadline and private pending purchase",
  );
  assert.ok(expected.pendingLock.remainingTicks > 0);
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
    debit: quote.fare,
    contestedEffect: "lost",
    dispositionCount: 1,
  });
});

test("C6 interrupted stamp service reconciles the original settled receipt once", () => {
  const { clock, stamp } = input;
  const { receipt, sample, originalSampleMs, serviceWatchdogMs, creditedShiftMs } = stamp;
  assert.notEqual(receipt.requestId, input.lock.receipt.requestId);
  assert.ok(sample && clock, "Run stamp needs its original sample on the authority clock");
  const subticksPerSecond = clock.ticksPerSecond * clock.subticksPerTick;
  assert.equal(
    originalSampleMs,
    ((sample.localSubtick + sample.authorityOffsetSubticks) * 1000) / subticksPerSecond,
  );
  assert.equal(serviceWatchdogMs, originalSampleMs + 13_000);
  assert.ok(creditedShiftMs > 0 && creditedShiftMs <= 12_000);
  const rulingTick =
    receipt.originalCutoffAuthoritySubtick / clock.subticksPerTick +
    (creditedShiftMs * clock.ticksPerSecond) / 1000;
  assert.deepEqual(expected.interruptedStamp, {
    status: "service-interrupted",
    requestId: receipt.requestId,
    visibleByMs: serviceWatchdogMs,
    originalCutoffAuthoritySubtick: receipt.originalCutoffAuthoritySubtick,
    finalReceipt: null,
  });
  assert.deepEqual(expected.settledStamp, {
    requestId: receipt.requestId,
    status: "applied",
    resourceDelta: -1,
    appliedPhaseTick: receipt.intendedTick,
    authorityRulingTick: rulingTick,
    epoch: receipt.epoch,
  });
  assert.deepEqual(
    expected.recoveredStamp,
    {
      custody: receipt,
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
