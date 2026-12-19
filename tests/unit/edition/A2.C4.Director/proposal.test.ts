import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const packet = new URL("proposal.json", import.meta.url);
type Transfer = { id: number; tick: number; kind: string; parents: number[] };
const history: Transfer[] = [
  { id: 1, tick: 30, kind: "print", parents: [] },
  { id: 2, tick: 40, kind: "amend", parents: [1] },
  { id: 3, tick: 48, kind: "wake", parents: [1] },
  { id: 4, tick: 60, kind: "pull", parents: [2, 3] },
  { id: 5, tick: 61, kind: "release", parents: [4] },
];

function checkCredit(events: Transfer[], claim: number[]) {
  for (const [i, event] of events.entries()) {
    for (const id of event.parents) {
      assert.ok(
        events.slice(0, i).some((p) => p.id === id && p.tick <= event.tick),
        "future or missing cause",
      );
    }
  }
  const pull = events.find((e) => e.kind === "pull");
  const release = events.find((e) => e.kind === "release");
  const supported =
    pull && release?.parents.includes(pull.id) && [2, 3].every((id) => pull.parents.includes(id));
  assert.deepEqual(claim, supported ? [2, 3, 4, 5] : [], "unsupported transfer");
}

function missing() {
  const events = structuredClone(history);
  events[4].parents = [];
  return events;
}

test("C4 director | retain only witnessed transfers and chronology", () => {
  checkCredit(history, [2, 3, 4, 5]);
  checkCredit(missing(), []);
  assert.throws(() => checkCredit(missing(), [2, 3, 4, 5]), /unsupported transfer/);
  const late = structuredClone(history);
  late[2].tick = 62;
  assert.throws(() => checkCredit(late, [2, 3, 4, 5]), /future or missing cause/);
});

function effects() {
  const source = new URL("../../../../docs/production2/direction.md", import.meta.url);
  const lines = readFileSync(source, "utf8").split(/\r?\n/).slice(339, 379);
  return lines.map((line, i) => {
    const [, label, moving, still, route] = line.split("|").map((s) => s.trim());
    const [id, trigger] = label.split(" · ");
    const [author, consumer] = route.split(" → ");
    assert.equal(id, (i < 32 ? "F" : "B") + String((i % 32) + 1).padStart(2, "0"));
    return { id, trigger, moving, still, author, consumer };
  });
}

type Strike = {
  id: number;
  emitter: number;
  receiver: number;
  signal: number;
  incident: number;
  pitch: string;
  contributors: number[];
  onset: number;
  end: number;
};

function checkStrikes(groups: Strike[][]) {
  const offsets = [[0, 5], [0, 6], [0, 7], [0, 0, 0, 0, 0, 0], [0]];
  assert.equal(groups.length, offsets.length);
  for (const [i, group] of groups.entries()) {
    const ticks = offsets[i];
    assert.deepEqual(
      group,
      ticks.map((dt, j) => ({
        id: j + 1,
        emitter: ticks.length === 6 ? j + 1 : 1,
        receiver: 7,
        signal: j + 1,
        incident: i + 1,
        pitch: ["low", "middle", "high"][j % 3],
        contributors: [j + 1],
        onset: 120 + dt,
        end: 124 + dt,
      })),
    );
  }
}

type Frame = { deck: number; boot: number; grip: number; tool: number; load: number; at90: string };
function requireFrame(frame: Frame, sample: number, release: number) {
  for (const channel of ["deck", "boot", "grip", "tool", "load"] as const) {
    assert.equal(frame[channel], sample, "split support clock");
  }
  if (sample >= release) assert.equal(frame.at90, "detached", "stale acquisition");
}
test("C4 director | one sampled support despite missed frames", () => {
  const frame = { deck: 90, boot: 90, grip: 90, tool: 90, load: 90, at90: "detached" };
  requireFrame(frame, 90, 89);
  assert.throws(() => requireFrame({ ...frame, grip: 84 }, 90, 89), /split support clock/);
  assert.throws(() => requireFrame({ ...frame, at90: "held" }, 90, 89), /stale acquisition/);
});
test("C4 director | portable effect ledger, contact evidence and corrections", () => {
  if (!existsSync(packet)) return checkCredit(missing(), [2, 3, 4, 5]);
  const raw = readFileSync(packet, "utf8");
  assert.ok(raw.endsWith("\n") && !raw.includes("\r"));
  const { packet: version, owner, input, expected, refusals } = JSON.parse(raw);
  assert.equal(version, "C4.v1");
  assert.equal(owner, "Director");
  assert.equal(input.effects.length, 40);
  for (const [i, row] of effects().entries()) assert.deepEqual(input.effects[i], row, row.id);

  assert.deepEqual(input.run, {
    match: 1,
    epoch: 1,
    contest: 1,
    phase: "Run",
    phaseRevision: 2,
    composition: 3,
    tickHz: 60,
  });
  assert.deepEqual(input.events, history);
  assert.deepEqual(input.roles, {
    owner: 3,
    magnetTool: 6,
    wakeActor: 4,
    emitter: "heron pole",
    target: "ferry pin",
  });
  assert.deepEqual(input.contact, {
    event: 4,
    part: 2,
    pointMm: [200, 120],
    normal: [1, 0],
    before: "seated",
    after: "moving",
  });
  checkCredit(input.events, expected.releaseChain);
  checkCredit(missing(), expected.withoutPullEdge.chain);
  assert.deepEqual(expected.withoutPullEdge, {
    chain: [],
    observed: [1, 2, 3, 4, 5],
    credit: null,
  });
  assert.deepEqual(expected.marks, {
    seal: 3,
    tool: 6,
    wake: 4,
    pull: "F15",
    lift: 3,
    prioritySeal: false,
  });

  assert.deepEqual(input.otherRoles, [
    { owner: 4, operator: 3, transfers: [2, 3] },
    { owner: 3, operator: null, transfers: [] },
  ]);
  assert.deepEqual(expected.otherMarks, [
    { seal: 4, actor: 3, links: [2, 3] },
    { seal: 3, actor: null, links: [] },
  ]);
  assert.deepEqual(input.aim, {
    slot: 8,
    generation: 2,
    currentGeneration: 3,
    request: 11,
    deliveries: [11, 11],
  });
  assert.deepEqual(expected.dispositions, [
    {
      request: 11,
      state: "refused",
      reason: "target changed",
      cost: 0,
      cues: [],
      scoreDelta: 0,
      recovery: "Aim again",
    },
  ]);

  checkStrikes(input.strikes);
  assert.deepEqual(input.pulse, {
    profile: 1,
    effect: "F17",
    part: 1,
    energy: 10,
    damping: 2,
    received: 8,
    threshold: 7,
    accepted: true,
  });
  const signals = [[1, 2], [1, 2], [1, 2], [1, 2, 3, 4, 5, 6], [1]];
  assert.deepEqual(expected.attacks, signals);
  assert.deepEqual(expected.mutedMarks, signals);
  assert.deepEqual(expected.incidentalDrops, ["same pair rattle"]);
  assert.deepEqual(input.bellTicks, [
    [120, 120, 122],
    [120, 121, 122],
    [120, 126, 133],
  ]);
  assert.deepEqual(expected.bell, [
    { bracket: [1, 2], steps: 0 },
    { bracket: [], steps: 3 },
    { bracket: [], steps: 3 },
  ]);

  assert.deepEqual(input.support, {
    slot: 3,
    generation: 6,
    sample: 90,
    speedMmPerSecond: 2000,
    reach: 81,
    acquire: 84,
    release: 89,
    paint: [82, 90],
  });
  assert.deepEqual(expected.poses, {
    deck: 90,
    boot: 90,
    grip: 90,
    tool: 90,
    load: 90,
    at82: "pending",
    at90: "detached",
    strip: [84, 89],
  });

  requireFrame(expected.poses, input.support.sample, input.support.release);
  assert.deepEqual(input.warning, {
    incident: 8,
    seat: 2,
    controller: "guest",
    supportGeneration: 6,
    inputRevision: 3,
    coverage: 2,
    from: "right",
    response: "Jump left",
    clearFrom: 100,
    close: 160,
    force: 172,
  });
  assert.equal(input.warning.close - input.warning.clearFrom, 60);
  assert.deepEqual(input.stop, { D: 160, K: 187, Hms: 0, Rms: 2000, firstFrozen: 160 });
  assert.deepEqual(expected.restart, { atR: 160, next: 161, ordinaryOpen: 188, openAfterRms: 250 });

  assert.deepEqual(input.closures, [
    { tick: 160, choice: "jump", carry: false, unavailable: false, proved: true },
    { tick: 161, choice: null, carry: false, unavailable: false, proved: false },
    { tick: 160, choice: null, carry: false, unavailable: true, proved: true },
    { tick: 160, choice: null, carry: true, unavailable: true, proved: true },
  ]);
  assert.deepEqual(expected.canOffer, [false, false, true, false]);
  assert.deepEqual(expected.safety, {
    blocked: "refuse purchase",
    overlap: "suppress later unsafe pulse",
    interruptedHold: "cancel meter",
    handback: "retire CPU prompt",
    occupiedD: "keep sampled jump",
    missingNext: "require separate proof at 161",
    early: "release and press on Now",
    vacant: "one fresh movement if no choice or carry and proved unavailable",
    unsealed: "interrupt without spend",
  });
  assert.deepEqual(refusals, [
    { case: "reused slot", reason: "target changed" },
    { case: "missing pull edge", reason: "unproved credit" },
    { case: "duplicate receipt", reason: "no second effect" },
    { case: "owner shown as operator", reason: "wrong actor" },
    { case: "merged required pulses", reason: "lost strike" },
    { case: "missed bounce scored", reason: "no contact" },
    { case: "100 ms stale grip", reason: "200 mm support drift" },
    { case: "held after tick 89", reason: "missed release" },
    { case: "occupied D replayed", reason: "choice already sealed" },
    { case: "D certifies D+1", reason: "missing prefix" },
    { case: "early tap queued", reason: "no fresh edge" },
    { case: "unsealed K resumed", reason: "unknown commitment" },
    { case: "restart at 161", reason: "skipped frozen step" },
  ]);
});
