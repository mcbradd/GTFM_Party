import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const target = { contest: 1, slot: 8, generation: 3 };
const command = {
  match: 17,
  epoch: 2,
  contest: 1,
  phase: "Run",
  phaseRevision: 7,
  intendedTick: 134,
  bindingGeneration: 6,
  timingEpoch: 4,
  inputRevision: 11,
  sequence: 8,
  intent: {
    kind: "stamp",
    action: "amend",
    target,
    socket: 2,
    expectedRevision: 5,
    operation: 3,
    value: 1,
    request: 44,
  },
};
const context = { match: 17, epoch: 2, contest: 1, phaseRevision: 7, compositionRevision: 6 };
const event = {
  id: { ...context, tick: 140, ordinal: 3 },
  kind: "strike",
  subject: target,
  emitter: { entity: target, socket: 2 },
  receiver: { contest: 1, slot: 9, generation: 1 },
  owner: 3,
  actor: 4,
  operatorAction: 77,
  reason: "ring",
  before: 0,
  after: 1,
  parents: [
    { transfer: 81, kind: "amend", actor: 6 },
    { transfer: 82, kind: "wake", actor: 4 },
  ],
  contact: { pointMm: [800, 500], normal: [0, 1] },
};
const input = {
  command,
  seatFromBinding: 6,
  stock: 3,
  event,
  requiredParents: [81, 82],
  signals: [0, 5, 11, 18].map((offset, i) => ({
    id: i + 1,
    emitter: event.emitter,
    receiver: event.receiver,
    signal: "score",
    channel: "bell",
    pitch: "low",
    incident: 9,
    contributors: [81, 82],
    onset: 140 + offset,
    end: 142 + offset,
  })),
  deck: {
    ref: { contest: 1, slot: 1, generation: 2 },
    sampleTick: 120,
    presentationRevision: 3,
    attached: ["rider", "held tool", "grip", "load"],
    staleOffsetMs: 100,
    releaseTick: 121,
    predictedAt: 115,
    acquiredAt: 116,
    missedFrame: 121,
  },
  warning: {
    incident: 9,
    pulses: [132, 133],
    coverage: 2,
    revision: 3,
    seat: 4,
    controllerGeneration: 8,
    support: 1,
    controls: ["Jump", "left"],
    warningAt: 60,
    clearTicks: [75, 120],
    displayReceipt: { seat: 4, revision: 3, confirmed: true },
    lossTiedWithClosure: true,
    D: 120,
    F: 132,
    sampled: "Jump",
    closedThrough: 17,
    gapAt: 121,
  },
  frame: {
    tick: 119,
    phase: "Run",
    deadline: 2399,
    acknowledgedInput: 17,
    binding: 8,
    poseMm: [800, 500],
    support: 1,
    actions: ["Jump", "left"],
    conditions: ["gripping"],
    budget: 3,
    finishMask: 0,
    score: [0, 0, 0, 0, 0, 0],
  },
};
function receipt(generation: number, sealed: boolean) {
  const same = generation === command.intent.target.generation;
  if (!sealed) return { request: 44, state: "interrupted", delta: 0 };
  return {
    request: 44,
    tick: 134,
    state: same ? "applied" : "refused",
    reason: same ? "accepted" : "target changed",
    reservation: 0,
    delta: same ? -1 : 0,
    affected: same ? [{ ref: target, revision: 6 }] : [],
  };
}
function proof(transfers: number[], hit: boolean) {
  if (!hit) return { actor: null, sound: null, score: null };
  const complete = input.requiredParents.every((id) => transfers.includes(id));
  return {
    actor: complete ? event.actor : null,
    sound: "ring",
    score: complete ? event.after : null,
  };
}
const expected = {
  final: receipt(3, true),
  retry: receipt(3, true),
  reused: receipt(4, true),
  unsealed: receipt(3, false),
  confirmed: proof([81, 82], true),
  missing: proof([82], true),
  miss: proof([81, 82], false),
  audible: [1, 2, 3, 4],
  visible: [1, 2, 3, 4],
  deck: {
    allSampleAt: 120,
    predictedOwnership: false,
    acquired: true,
    detachAt: 121,
    recoverAt: 122,
    heldAfterRecovery: false,
  },
  stop: {
    occupied: 120,
    retain: "Jump",
    unprovedGap: 121,
    force: "suppress",
    replacement: null,
    provedVacancy: { step: 121, earlyTap: "discard", fresh: "left", actor: "human" },
    unavailable: { step: 121, actor: "CPU", returnAfter: 133, require: ["sync", "Resume"] },
  },
};
const refusals = [
  { case: "recycled slot", reason: "target changed" },
  { case: "two charges on retry", reason: "already applied" },
  { case: "credit without transfer 81", reason: "incomplete ancestry" },
  { case: "pose six ticks behind", reason: "deck sample mismatch" },
  { case: "reopen occupied D", reason: "choice preserved" },
  { case: "replace unexplained D+1 gap", reason: "no proved vacancy" },
  { case: "accept tap before opening", reason: "fresh edge required" },
  { case: "debit with unsealed K", reason: "interrupted" },
];
test("C4 control preserves identity across slot reuse and receipt replay", () => {
  assert.equal(expected.reused.delta, 0);
  assert.equal(expected.reused.reason, "target changed");
  assert.deepEqual(expected.reused.affected, []);
  assert.equal(expected.unsealed.delta, 0);
  assert.deepEqual(expected.retry, expected.final);
  const ledger = new Map([expected.final, expected.retry].map((r) => [r.request, r.delta]));
  assert.equal(input.stock + [...ledger.values()].reduce((a, b) => a + b, 0), 2);
});
test("C4 control separates observed onset from proved actor and score", () => {
  assert.deepEqual(expected.confirmed, { actor: 4, sound: "ring", score: 1 });
  assert.deepEqual(expected.missing, { actor: null, sound: "ring", score: null });
  assert.deepEqual(expected.miss, { actor: null, sound: null, score: null });
  assert.deepEqual(proof([81], true), expected.missing);
  const ids = input.signals.map((s) => s.id);
  assert.deepEqual(expected.audible, ids);
  assert.deepEqual(expected.visible, ids);
  assert.deepEqual(
    input.signals.map((s) => s.onset),
    [140, 145, 151, 158],
  );
});
test("C4 control retains D, isolates D+1 and detaches on the effective tick", () => {
  assert.equal(expected.deck.allSampleAt, input.deck.sampleTick);
  assert.equal(expected.deck.detachAt, input.deck.releaseTick);
  assert.equal(expected.stop.retain, input.warning.sampled);
  assert.equal(expected.stop.replacement, null);
  assert.equal(expected.stop.provedVacancy.step, input.warning.D + 1);
  assert.equal(expected.stop.force, "suppress");
  assert.equal(expected.stop.provedVacancy.earlyTap, "discard");
  assert.equal(expected.stop.unavailable.returnAfter, Math.max(...input.warning.pulses));
});

test("C4 Session portable example matches every case and refusal", () => {
  const data = readFileSync(new URL("proposal.json", import.meta.url), "utf8");
  assert(!data.includes("\r") && data.endsWith("\n"));
  assert.deepEqual(JSON.parse(data), {
    packet: "C4.v1",
    owner: "Session",
    input,
    expected,
    refusals,
  });
});
