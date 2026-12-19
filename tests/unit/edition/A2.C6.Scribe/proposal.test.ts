import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type Draft = {
  committed: string;
  replacement: [number, number];
  preedit: string;
};

type Offer = { price: number; target: string; binding: string };
type Receipt = { id: string; state: string; delta: number };

type InstrumentInput = {
  exit: string;
  held: string;
  late: string;
  fresh: string;
  freshAt: number;
  heldFrom: number;
  heldReleaseAt: number;
  heldAtCutoff: boolean;
  heldAtOpening: boolean;
};

type InstrumentOutcome = {
  focusAfterExit: string;
  exitEffects: string[];
  lateEditorEffects: string[];
  heldEffects: string[];
  releaseEffects: string[];
  movement: { edge: string; at: number; count: number };
};

type Proposal = {
  packet: string;
  owner: string;
  input: {
    draft: Draft;
    editorRevision: number;
    instruments: Record<"keyboard" | "gamepad" | "touch", InstrumentInput>;
    ordinary: { lastTick: number; endAt: number; focusLossAt: number; closure: string };
    emergency: {
      vacancy: string;
      presentedAt: number;
      opensAt: number;
      lastSampleAt: number;
      authorityBefore: number;
      requiredReleaseBefore: number;
      requiredReleaseAt: number;
    };
    pending: { id: string; intendedTick: number; quantity: number };
    switch: {
      initialOffer: Offer;
      order: string[];
      changedOffers: Record<keyof Offer, Offer>;
    };
  };
  expected: {
    draft: Draft;
    draftPreview: string;
    autoApply: boolean;
    autoFocusEditor: boolean;
    transmittedDraft: boolean;
    fencedRevision: number;
    instruments: Record<"keyboard" | "gamepad" | "touch", InstrumentOutcome>;
    warning: string;
    ordinaryAt: Record<string, string>;
    lifecycle: { stage: string; at: number }[];
    afterLateRequiredRelease: { occupied: boolean; proof: string; replacementAllowed: boolean };
    switch: { steps: string[]; changedOffers: Record<keyof Offer, string> };
    receipts: Receipt[];
    resolvedAtTick: number;
    spendCount: number;
  };
  refusals: { case: string; reason: string }[];
};

function readProposal(): Proposal {
  const file = process.env.SCRIBE_VECTOR ?? new URL("./proposal.json", import.meta.url);
  const bytes = readFileSync(file, "utf8");
  assert.ok(bytes.endsWith("\n") && !bytes.includes("\r") && !bytes.startsWith("\ufeff"));
  return JSON.parse(bytes);
}

function assertDraftPreserved(before: Draft, after: Draft) {
  assert.equal(after.committed, before.committed, "late native input changed committed text");
  assert.deepEqual(after.replacement, before.replacement);
  assert.equal(after.preedit, before.preedit);
}

test("controlled Scribe composition fence preserves the committed string", () => {
  const before: Draft = { committed: "青い凧", replacement: [2, 3], preedit: "鳥" };
  const after: Draft = { committed: "青い凧", replacement: [2, 3], preedit: "鳥" };
  if (process.env.SCRIBE_FENCE_MUTANT === "1") {
    after.committed = "青い鳥";
  }
  assertDraftPreserved(before, after);
});

test("Scribe exits while composing, fences late callbacks and offers private replacement review", () => {
  const { packet, owner, input, expected } = readProposal();
  assert.equal(packet, "C6.v1");
  assert.equal(owner, "Scribe");
  assert.equal(input.draft.committed, "青い凧");
  assertDraftPreserved(input.draft, expected.draft);
  assert.equal(expected.draftPreview, "青い鳥");
  assert.equal(expected.fencedRevision, input.editorRevision);
  assert.equal(expected.autoApply, false);
  assert.equal(expected.autoFocusEditor, false);
  assert.equal(expected.transmittedDraft, false);
  const exits = {
    keyboard: ["Tab then Space on Back to play", "compositionend and final input"],
    gamepad: ["fresh East: Back to play", "late compositionend and East release"],
    touch: ["pointer 2: Back to play", "pointer 1: displaced letter release and click"],
  } as const;
  for (const instrument of ["keyboard", "gamepad", "touch"] as const) {
    const edge = input.instruments[instrument];
    const result = expected.instruments[instrument];
    assert.deepEqual([edge.exit, edge.late], [...exits[instrument]]);
    assert.equal(result.focusAfterExit, "live-field");
    assert.deepEqual(result.exitEffects, []);
    assert.deepEqual(result.lateEditorEffects, []);
  }
});

test("Scribe denies the cutoff tie and accepts only a fresh edge on each instrument", () => {
  const { input, expected } = readProposal();
  assert.equal(input.ordinary.focusLossAt, input.ordinary.endAt);
  assert.equal(input.ordinary.closure, "missing");
  assert.equal(expected.warning, "revoked");
  assert.deepEqual(expected.ordinaryAt, {
    "K-before-end": "ordinary-permitted-if-usable",
    "K-end": "closed-before-new-input",
    "K+1-old-epoch": "refused",
  });
  assert.equal(input.emergency.vacancy, "positively-proved-empty");
  assert.equal(input.emergency.opensAt - input.emergency.presentedAt, 500);
  assert.equal(input.emergency.lastSampleAt, 1500);
  assert.equal(input.emergency.authorityBefore, 1750);
  const controls = {
    keyboard: ["Space", "Space after release"],
    gamepad: ["South", "South from neutral"],
    touch: ["pointer 1", "new pointer 3 on Jump"],
  } as const;
  for (const instrument of ["keyboard", "gamepad", "touch"] as const) {
    const edge = input.instruments[instrument];
    const result = expected.instruments[instrument];
    assert.deepEqual([edge.held, edge.fresh], [...controls[instrument]]);
    assert.equal(edge.heldAtCutoff, true);
    assert.equal(edge.heldAtOpening, true);
    assert.ok(edge.heldFrom < input.ordinary.endAt);
    assert.ok(edge.heldReleaseAt > input.emergency.opensAt);
    if (instrument === "touch") {
      assert.ok(
        edge.freshAt < edge.heldReleaseAt,
        "free touch must work while the displaced contact remains held",
      );
    } else {
      assert.ok(
        edge.freshAt > edge.heldReleaseAt,
        "same binding must be released before a fresh edge",
      );
    }
    assert.deepEqual(result.heldEffects, []);
    assert.deepEqual(result.releaseEffects, []);
    assert.ok(edge.freshAt >= input.emergency.opensAt);
    assert.ok(edge.freshAt <= input.emergency.lastSampleAt);
    assert.deepEqual(result.movement, { edge: edge.fresh, at: edge.freshAt, count: 1 });
  }
  assert.ok(input.emergency.requiredReleaseAt > input.emergency.requiredReleaseBefore);
  assert.deepEqual(expected.afterLateRequiredRelease, {
    occupied: true,
    proof: "revoked",
    replacementAllowed: false,
  });
});

test("Scribe distinguishes the presented control, fresh arm, acknowledgment and actual execution", () => {
  const { input, expected } = readProposal();
  assert.deepEqual(expected.lifecycle, [
    { stage: "ready", at: 240 },
    { stage: "painted-forecast", at: 250 },
    { stage: "painted-opening", at: 750 },
    { stage: "armed-edge", at: 900 },
    { stage: "acknowledged", at: 1000 },
    { stage: "executed", at: 2000 },
  ]);
  const [ready, forecast, opening, arm, ack, execution] = expected.lifecycle;
  assert.ok(ready.at < forecast.at);
  assert.equal(forecast.at, input.emergency.presentedAt);
  assert.equal(opening.at, input.emergency.opensAt);
  assert.equal(arm.at, input.instruments.keyboard.freshAt);
  assert.ok(ack.at > arm.at && ack.at < input.emergency.authorityBefore);
  assert.ok(execution.at >= forecast.at + 1000);
});

test("Scribe guards switched commitments and preserves one pending disposition", () => {
  const { input, expected } = readProposal();
  assert.equal(input.switch.order.join(" / "), "keyboard / gamepad / touch / keyboard");
  assert.deepEqual(expected.switch.steps, [
    "direct-switch-guarded",
    "navigated",
    "unchanged-quote-presented",
    "fresh-confirmation-allowed",
  ]);
  for (const field of ["price", "target", "binding"] as const) {
    const changed = input.switch.changedOffers[field];
    const original = input.switch.initialOffer;
    assert.notEqual(changed[field], original[field]);
    assert.deepEqual({ ...changed, [field]: original[field] }, original);
    assert.equal(expected.switch.changedOffers[field], "fresh-review-required");
  }
  assert.deepEqual(expected.receipts, [
    { id: input.pending.id, state: "custody", delta: 0 },
    { id: input.pending.id, state: "custody", delta: 0 },
    { id: input.pending.id, state: "applied", delta: -1 },
    { id: input.pending.id, state: "applied", delta: -1 },
  ]);
  assert.equal(input.pending.quantity, 1);
  assert.equal(expected.resolvedAtTick, input.pending.intendedTick);
  assert.equal(expected.spendCount, 1);
});

test("Scribe refuses unsafe input and stale commitments with distinct reasons", () => {
  const { refusals } = readProposal();
  assert.deepEqual(refusals, [
    { case: "os-consumed-exit", reason: "usable-focus-unproved" },
    { case: "late-editor-event", reason: "editor-revision-fenced" },
    { case: "unproved-vacancy", reason: "missing-closure-does-not-prove-empty" },
    { case: "occupied-choice", reason: "accepted-choice-cannot-be-replaced" },
    { case: "focus-loss-at-closure", reason: "obstruction-wins-tie" },
    { case: "ordinary-edge-at-cutoff", reason: "end-of-K-is-exclusive" },
    { case: "held-key-repeat-at-open", reason: "release-then-fresh-press" },
    { case: "held-pad-at-open", reason: "return-to-neutral-then-press" },
    { case: "early-touch-release-at-open", reason: "contact-began-before-open" },
    { case: "proof-at-authority-bound", reason: "authority-deadline-is-strict" },
    { case: "direct-switch-commit", reason: "fresh-navigation-required" },
    { case: "stale-price", reason: "review-current-price" },
    { case: "stale-target", reason: "review-current-target" },
    { case: "stale-binding", reason: "review-current-binding" },
    { case: "duplicate-pending-request", reason: "return-existing-disposition" },
  ]);
});
