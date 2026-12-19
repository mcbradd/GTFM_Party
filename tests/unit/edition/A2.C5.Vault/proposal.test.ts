import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Checkpoint = "orders-start" | "reveal" | "journey-settled";
type PageWrite = {
  pagesWritten: number;
  lastPageTag: string | null;
  expectedLastPageTag: string;
};

type Proposal = {
  packet: "C5.v1";
  owner: "Vault";
  input: {
    epoch: number;
    lock: { seat: number; requestId: string; route: string[]; fare: number };
    draft: { seat: number; route: string[] };
    rejoin: { seat: number; priorBinding: number; nextBinding: number; tick: number };
    journey: {
      startBalance: number;
      destination: string;
      opening: string;
      settlementId: string;
      travel: { role: "scout"; roadSteps: number[]; addedSteps: number; expressTolls: number };
      depotIncome: number;
    };
    replay: {
      originalSeats: number[];
      confirmedSeats: number[];
      controlsAccepted: boolean;
      newEpoch: number;
      commonCheckpoints: Checkpoint[];
    };
    recap: {
      completedPointer: string;
      updatePointer: string;
      requiredPages: number;
      writes: Record<"interrupted" | "corrupt-last-page" | "complete", PageWrite>;
    };
  };
  expected: {
    rejoin: {
      seat: number;
      binding: number;
      epoch: number;
      tick: number;
      lock: Proposal["input"]["lock"];
      reservedFare: number;
      privateDraft: null;
    };
    publicBeforeReveal: { lockedSeats: number[] };
    replay: {
      originalSeats: number[];
      controlsAccepted: boolean;
      epoch: number;
      orders: { tick: number; balance: number; reservedFare: number; locks: unknown[] };
      reveal: {
        settlementId: string;
        route: string[];
        debit: number;
        balance: number;
        duplicateDebit: number;
      };
      settled: {
        settlementId: string;
        phase: string;
        location: string;
        opening: string;
        balance: number;
        debit: number;
        depotIncome: number;
        duplicateDepotIncome: number;
      };
    };
    recap: Record<"interrupted" | "corrupt-last-page" | "complete", string>;
  };
  refusals: { case: string; reason: string }[];
};

const path = process.env.VAULT_C5_VECTOR ?? new URL("proposal.json", import.meta.url);
const { packet, owner, input, expected, refusals } = JSON.parse(
  readFileSync(path, "utf8"),
) as Proposal;

test("C5 preserves a partial Lock only in the authorized rejoin projection", () => {
  assert.equal(packet, "C5.v1");
  assert.equal(owner, "Vault");
  const { epoch, lock, draft, rejoin } = input;
  assert.equal(rejoin.seat, lock.seat);
  assert.notEqual(draft.seat, lock.seat);
  assert.notDeepEqual(draft.route, lock.route);
  assert.equal(rejoin.nextBinding, rejoin.priorBinding + 1);
  assert.deepEqual(expected.rejoin, {
    seat: lock.seat,
    binding: rejoin.nextBinding,
    epoch,
    tick: 824,
    lock,
    reservedFare: lock.fare,
    privateDraft: null,
  });
  assert.equal(rejoin.tick, expected.rejoin.tick);
  assert.equal(lock.fare, expected.rejoin.reservedFare);
  assert.deepEqual(
    expected.publicBeforeReveal,
    { lockedSeats: [lock.seat] },
    "before reveal, only the sealed status may be public",
  );
});

test("C5 Journey uses the paid Estuary Depot route within the four-Fare cap", () => {
  const { lock, journey } = input;
  const { startBalance, destination, travel } = journey;
  assert.ok(
    Number.isInteger(startBalance) && startBalance >= 0 && startBalance <= 4,
    "C5 starting Fares must be an integer in the inclusive 0–4 range",
  );
  assert.equal(startBalance, 4);
  assert.deepEqual(lock.route, ["M.a", "M.s", "M.d"]);
  assert.equal(destination, lock.route.at(-1));
  assert.deepEqual(travel, { role: "scout", roadSteps: [1, 1], addedSteps: 1, expressTolls: 0 });
  assert.equal(
    lock.fare,
    travel.addedSteps + travel.expressTolls,
    "quote must charge for one added step",
  );
  assert.ok(lock.fare <= startBalance);
  assert.equal(journey.depotIncome, 1);
});

test("C5 replay resumes the common checkpoint without a second Journey debit", () => {
  const { epoch, lock, journey, replay } = input;
  const fareAfterDebit = journey.startBalance - lock.fare;
  const fareAfterArrival = Math.min(4, fareAfterDebit + journey.depotIncome);
  assert.equal(
    expected.replay.reveal.balance,
    3,
    "Journey must debit the paid step before granting Depot income",
  );
  assert.equal(
    expected.replay.settled.balance,
    4,
    "settled recovery must preserve the balance including the single Depot income",
  );
  assert.deepEqual(replay.commonCheckpoints, ["orders-start", "reveal", "journey-settled"]);
  assert.deepEqual(replay.originalSeats, [2, 5]);
  assert.deepEqual(replay.confirmedSeats, replay.originalSeats);
  assert.equal(replay.controlsAccepted, true);
  assert.equal(replay.newEpoch, epoch + 1);
  assert.deepEqual(expected.replay, {
    originalSeats: replay.originalSeats,
    controlsAccepted: true,
    epoch: replay.newEpoch,
    orders: { tick: 0, balance: journey.startBalance, reservedFare: 0, locks: [] },
    reveal: {
      settlementId: journey.settlementId,
      route: lock.route,
      debit: lock.fare,
      balance: fareAfterDebit,
      duplicateDebit: 0,
    },
    settled: {
      settlementId: journey.settlementId,
      phase: "make",
      location: journey.destination,
      opening: journey.opening,
      balance: fareAfterArrival,
      debit: 0,
      depotIncome: journey.depotIncome,
      duplicateDepotIncome: 0,
    },
  });
});

test("C5 recap publication waits for the last page and its verified contents", () => {
  const { completedPointer, updatePointer, requiredPages, writes } = input.recap;
  assert.equal(requiredPages, 24);
  assert.notEqual(completedPointer, updatePointer);
  assert.equal(writes.interrupted.pagesWritten, 23);
  assert.equal(writes.interrupted.lastPageTag, null);
  assert.equal(writes["corrupt-last-page"].pagesWritten, 24);
  assert.notEqual(
    writes["corrupt-last-page"].lastPageTag,
    writes["corrupt-last-page"].expectedLastPageTag,
  );
  assert.equal(writes.complete.pagesWritten, 24);
  assert.ok(writes.complete.lastPageTag);
  assert.equal(writes.complete.lastPageTag, writes.complete.expectedLastPageTag);
  assert.equal(
    expected.recap["corrupt-last-page"],
    completedPointer,
    "a corrupt last page must keep the previous completed recap pointer",
  );
  assert.deepEqual(expected.recap, {
    interrupted: completedPointer,
    "corrupt-last-page": completedPointer,
    complete: updatePointer,
  });
});

test("C5 distinguishes the restoration and save refusals", () => {
  assert.deepEqual(refusals, [
    { case: "stale-epoch", reason: "authority-epoch-changed" },
    { case: "stale-binding", reason: "seat-binding-changed" },
    { case: "missing-original-seat-confirmation", reason: "replay-agreement-incomplete" },
    { case: "unaccepted-controls", reason: "replay-agreement-incomplete" },
    { case: "divergent-record", reason: "common-record-unverified" },
    { case: "different-journey-for-same-id", reason: "conflicting-disposition" },
    { case: "interrupted-recap", reason: "page-set-incomplete" },
    { case: "corrupt-last-page", reason: "page-verification-failed" },
    { case: "denied-save", reason: "storage-unavailable" },
    { case: "incompatible-save", reason: "unsupported-save-schema" },
  ]);
});
