import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const route = ["S.b", "S.l", "S.w"];
function checkGuard(row: { sends: number; debit: number; prompt: string }) {
  assert.equal(row.sends, 0, "Direct switch consumes the entire first gesture");
  assert.equal(row.debit, 0, "No charge for a guarded press");
  assert.equal(row.prompt, "Confirm again", "Explain recovery");
}

test("C6 control · direct switch on last tick", () => {
  const guarded = { sends: 0, debit: 0, prompt: "Confirm again" };
  checkGuard(guarded);
  assert.throws(() => checkGuard({ ...guarded, sends: 1 }), /Direct switch/);
  assert.throws(() => checkGuard({ ...guarded, debit: 1 }), /No charge/);
});

test("C6 · the same purchase under a direct switch, navigation and pending handoff", () => {
  const bytes = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert(!bytes.includes("\r") && bytes.endsWith("\n"));
  const { packet, owner, input, expected: out, refusals } = JSON.parse(bytes);
  assert.deepEqual([packet, owner], ["C6.v1", "Decisions"]);
  assert.deepEqual(input.view, {
    seat: 4,
    binding: 7,
    epoch: 2,
    role: "scout",
    phase: "Orders",
    closeExclusive: 900,
    scheme: "touch",
    optionalProse: false,
    privateDraft: "hovering load",
    route,
    offer: "Workshop",
    target: "S.w",
    balance: 1,
    price: 1,
    mark: "Sail",
  });
  assert.deepEqual(input.repair, [
    [780, "Lock", 18, "stale receiver"],
    [800, "Travel only", 19, null],
  ]);
  assert.deepEqual(out.refused, {
    quote: 18,
    editable: true,
    route,
    draft: input.view.privateDraft,
    reason: "receiver changed",
    next: ["Edit", "Travel only"],
    debit: 0,
    reserved: 0,
    vote: null,
  });
  const preview = {
    quote: 19,
    route,
    flag: false,
    offer: null,
    price: 1,
    mark: "Sail",
    next: "Lock",
    name: "Lock Runner Shed · 1 Fare · Sail · no Workshop change",
  };
  assert.deepEqual(out.preview, { ...preview, draft: input.view.privateDraft, debit: 0, sends: 0 });
  assert.deepEqual(input.direct, [[899, "pad South", "Lock"]]);
  checkGuard(out.direct);
  assert.deepEqual(out.direct, {
    sends: 0,
    debit: 0,
    prompt: "Confirm again",
    consumeRelease: true,
    timeout: "free default",
    draft: input.view.privateDraft,
    closeExclusive: 900,
  });
  assert.deepEqual(input.navigated, [
    [894, "pad neutral"],
    [895, "move to Lock"],
    [896, "release"],
    [897, "paint"],
    [899, "fresh South"],
    [899, "switch to keyboard while pending"],
  ]);
  assert.deepEqual(out.navigated, {
    ready: 894,
    focus: "Lock",
    painted: 897,
    visible: preview,
    accessible: preview.name,
    armed: 899,
    execution: [899, 42, 19],
    sends: 1,
    closeExclusive: 900,
    pending: {
      scheme: "keyboard",
      request: 42,
      next: "Check status",
      debit: 0,
      draft: input.view.privateDraft,
      public: { seat: 4, sealed: false },
    },
    acknowledged: { request: 42, reserved: 1, public: { seat: 4, sealed: true } },
    reveal: { request: 42, debit: 1, vote: "Sail", effect: null, reason: "Travel only" },
  });
  assert.deepEqual(out.earlyGuard, [
    ["direct South", 0],
    ["release", 0],
    ["paint quote 19", 0],
    ["fresh South", 1],
  ]);
  assert.deepEqual(
    out.changed,
    ["price", "target", "binding"].map((field) => ({
      field,
      staleSends: 0,
      next: ["release", "review revised quote", "fresh Lock"],
      newSends: 1,
    })),
  );
  assert.deepEqual(out.otherVisit, {
    valid: true,
    debit: 1,
    vote: "Sail",
    effect: null,
    winner: 3,
    why: "Seat 3 leads priority",
    next: "Inspect winning offer",
  });
  assert.deepEqual(out.replay, {
    originalSeat: 4,
    common: "six-lock reveal",
    accepted: [899, 42, 19],
    next: "Confirm replay",
    why: "Keep the accepted trip without a second Lock",
  });
  assert.deepEqual(out.stamp, {
    request: 71,
    states: ["private custody", "interrupted", "applied"],
    stampDelta: [0, 0, -1],
    repeatedReceiptDelta: 0,
    lockClockCredit: 0,
  });
  assert.deepEqual(refusals, [
    { case: "release on displaced focus", reason: "control changed" },
    { case: "held after rebind", reason: "wait for neutral" },
    { case: "press before paint", reason: "review required" },
    { case: "repeat pending Lock", reason: "check request 42" },
    { case: "tick 900", reason: "Orders closed" },
    { case: "draft in public seal", reason: "private work" },
  ]);
});
