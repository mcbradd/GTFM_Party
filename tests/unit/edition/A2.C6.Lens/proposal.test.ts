import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Point = [number, number];
type Frame = {
  focus: string;
  generation: number;
  origin: Point;
  height: number;
  marks: Point[];
  hit: Point;
  occluded: boolean;
};

const anchors: Point[] = [
  [10, 130],
  [60, 152],
  [100, 158],
  [230, 172],
  [410, 208],
];
const clean: Frame = {
  focus: "field",
  generation: 7,
  origin: [4, 8],
  height: 204,
  marks: [
    [10, 122],
    [60, 144],
    [100, 150],
    [230, 164],
    [410, 200],
  ],
  hit: [410, 200],
  occluded: false,
};

function inspect(frame: Frame, sample: number) {
  assert.equal(frame.focus, sample === 2 ? "field" : "Back to play", "focus displaced");
  assert.equal(frame.generation, 7, "deck replaced");
  assert.equal(frame.occluded, false, "landing covered");
  assert.equal(frame.marks.length, anchors.length);
  for (const [i, [x, y]] of frame.marks.entries()) {
    assert(x >= 0 && x < 504 && y >= 0 && y < frame.height, "clipped landmark");
    const [worldX, worldY] = anchors[i];
    assert.deepEqual(
      [x + frame.origin[0], y + frame.origin[1]],
      [worldX + sample * 2, worldY],
      "wrong contact",
    );
  }
  assert.deepEqual(frame.hit, frame.marks.at(-1), "hit misses landing");
}

const hostile: [string, Partial<Frame>, string][] = [
  ["reflow to paid action", { focus: "Lock" }, "focus displaced"],
  ["reuse support slot", { generation: 8 }, "deck replaced"],
  ["keyboard over landing", { occluded: true }, "landing covered"],
  ["shrink before shift", { origin: [4, 0], marks: anchors }, "clipped landmark"],
  ["stale camera", { origin: [2, 8] }, "wrong contact"],
  ["old touch region", { hit: [410, 208] }, "hit misses landing"],
];

test("Lens clean field and displaced targets", () => {
  inspect(clean, 2);
  for (const [, patch, reason] of hostile) {
    assert.throws(() => inspect({ ...clean, ...patch }, 2), new RegExp(reason));
  }
});

function readProposal() {
  const raw = readFileSync(new URL("./proposal.json", import.meta.url), "utf8");
  assert(!raw.includes("\r") && raw.endsWith("\n"));
  const proposal = JSON.parse(raw);
  assert.deepEqual(Object.keys(proposal).sort(), [
    "expected",
    "input",
    "owner",
    "packet",
    "refusals",
  ]);
  assert.equal(proposal.packet, "C6.v1");
  assert.equal(proposal.owner, "Lens");
  assert.deepEqual(Object.keys(proposal.input).sort(), ["alarm", "orders", "view"]);
  assert.deepEqual(Object.keys(proposal.expected.changed).sort(), ["binding", "price", "target"]);
  return proposal;
}

test("Lens portable frame keeps the same foothold visible and usable", () => {
  const { input, expected, refusals } = readProposal();
  assert.deepEqual(input.view, {
    safe: [504, 304],
    detail: [152, 92],
    support: 7,
    dx: 2,
    landmarks: ["sole", "socket", "grip", "route", "landing"],
    world: anchors,
  });
  const frames: Frame[] = expected.frames;
  assert.deepEqual(
    frames.map((f) => [f.height, ...f.origin]),
    [
      [212, 0, 0],
      [212, 2, 8],
      [204, 4, 8],
    ],
  );
  for (const frame of frames)
    assert.deepEqual(Object.keys(frame).sort(), Object.keys(clean).sort());
  frames.forEach(inspect);
  assert.deepEqual(frames[2], clean);
  for (const [, patch, reason] of hostile) {
    assert.throws(() => inspect({ ...frames[2], ...patch }, 2), new RegExp(reason));
  }
  assert.deepEqual(refusals, [
    ...hostile.map(([name, , reason]) => ({ case: name, reason })),
    { case: "switch press sends Lock", reason: "Confirm again" },
    { case: "changed price, target or binding", reason: "Review new quote" },
    { case: "pending retry", reason: "Waiting for host" },
    { case: "ordinary timeout holds", reason: "Take published free journey" },
    { case: "default before pending receipt", reason: "Wait for host decision" },
    { case: "missing closure", reason: "Unproven slot" },
    { case: "hold across Now", reason: "Release, then Jump" },
  ]);
});

const freeJourney = "Windbreak → Cracked Summit · Leaf · automatic flag bid · free";
const hold = "Hold at Windbreak · Sail · free";

function checkDefault(display: string, deadline: string) {
  assert.equal(display, freeJourney, "ordinary scout default must move");
  assert.equal(deadline, display, "timeout must take the published journey");
}

test("Lens free scout control rejects unsolicited Hold in either position", () => {
  checkDefault(freeJourney, freeJourney);
  assert.throws(() => checkDefault(hold, hold), /ordinary scout default must move/);
  assert.throws(() => checkDefault(freeJourney, hold), /timeout must take the published journey/);
});

test("Lens ordinary timeout moves to the published landmark after resolving custody", () => {
  const { expected } = readProposal();
  checkDefault(expected.review.fallback, expected.direct.at(-1)[1]);
  assert.deepEqual(Object.keys(expected).sort(), [
    "changed",
    "desktop",
    "direct",
    "exit",
    "expiry",
    "frames",
    "navigate",
    "pending",
    "proof",
    "refused",
    "renewal",
    "repair",
    "review",
    "selection",
  ]);
  const landing = {
    route: ["Windbreak", "Cracked Summit"],
    steps: 1,
    mark: "Leaf",
    passage: [],
    automatic: ["Cracked Summit flag bid"],
    optional: [],
    privateOfferSubmitted: false,
    spend: 0,
    faresLeft: 1,
    wordSubmitted: false,
    unfinishedWord: "retained privately",
  };
  const stationary = {
    route: ["Windbreak"],
    steps: 0,
    mark: "Sail",
    automatic: [],
    spend: 0,
  };
  assert.deepEqual(expected.expiry, {
    visible: [
      [0, "Orders open", freeJourney],
      [1, "first touch 8", freeJourney],
      [898, "paid proposal in focus", freeJourney],
    ],
    noRequest: {
      reason: "Time ran out before confirmation",
      journey: landing,
    },
    pendingAccepted: [
      ["deadline", 31, "wait"],
      ["accepted", 31, "retain Lock"],
      ["reveal", 31, "Runner Shed · Sail · 1 Fare · no flag bid"],
    ],
    pendingRefused: [
      ["deadline", 31, "wait"],
      ["refused", 31, "no Lock"],
      ["timeout", 31, landing],
    ],
    voluntaryHold: { actions: ["Hold here", "Lock", "accepted"], journey: stationary },
    recoveryHold: {
      reason: "Exceptional recovery requires staying",
      published: hold,
      journey: stationary,
    },
  });
});

test("Lens distinguishes deliberate navigation from switching onto Lock", () => {
  const { input, expected } = readProposal();
  assert.deepEqual(input.orders, {
    role: "Quill scout",
    route: ["Windbreak", "Cracked Summit", "Runner Shed"],
    fare: 1,
    step: 1,
    mark: "Sail",
    through: 899,
    optionalProse: false,
    touch: [
      [8, "down", 60, 90],
      [8, "up", 60, 90],
      [8, "compatibility click"],
    ],
    lock: [420, 248, 44, 44],
  });
  assert.deepEqual(expected.selection, {
    scheme: "touch",
    selections: 1,
    sends: 0,
    focus: "Buy 1 step",
  });
  assert.deepEqual(expected.review, {
    focus: "Lock",
    name: "Lock · Runner Shed · Sail · 1 Fare",
    remaining: 0,
    through: 899,
    fallback: freeJourney,
  });
  // [event in order, presentation or disposition, cumulative dispatch count]
  assert.deepEqual(expected.navigate, [
    ["896 pad neutral", "ready", 0],
    ["897 pad next", "focus Lock", 0],
    ["898 pad paint", "review visible", 0],
    ["899 South down", "armed and sent", 1],
  ]);
  assert.deepEqual(expected.direct, [
    ["898 touch focus Lock", "review visible", 0],
    ["899 South down", "Confirm again", 0],
    ["899 South up", "consumed", 0],
    ["900 deadline", freeJourney, 0],
  ]);
  assert.deepEqual(expected.repair, [
    ["pad to touch down 9 at 440,270", "Confirm again", 0],
    ["up 9 and compatibility click", "consumed", 0],
    ["touch paint", "review visible", 0],
    ["touch down 10 at 440,270", "armed", 0],
    ["touch up 10 at 440,270", "sent", 1],
    ["compatibility click 10", "consumed", 1],
  ]);
  for (const change of ["price", "target", "binding"]) {
    assert.deepEqual(expected.changed[change], [
      "disarm",
      "Review new quote",
      "release",
      "paint",
      "fresh Lock",
    ]);
  }
  assert.deepEqual(expected.desktop, ["Tab to Lock", "paint", "mouse click", "sent once"]);
  assert.deepEqual(expected.refused, [
    "Not locked · Fare kept",
    "edit route",
    "Travel only",
    "new quote",
    "fresh Lock",
  ]);
  assert.deepEqual(expected.pending, [
    ["custody", 31, "Waiting for host", 0, 0],
    ["switch to keys and press Enter", 31, "Waiting for host", 0, 0],
    ["accepted", 31, "Locked", 1, 0],
    ["late custody", 31, "Locked", 1, 0],
    ["reveal", 31, "Paid", 0, 1],
    ["replayed receipt", 31, "Paid", 0, 1],
  ]);
});

test("Lens emergency permission survives neither obstruction nor an old contact", () => {
  const { input, expected } = readProposal();
  assert.deepEqual(input.alarm, {
    seat: 3,
    owner: "guest",
    composing: true,
    oldFinger: 1,
    held: "Space",
    hz: 60,
    wallOrigin: "H",
    K: 15,
  });
  assert.deepEqual(expected.exit, [
    "touch 2 Back to play",
    "fence editor",
    "retain private span",
    "focus field",
    "finger 1 up inert",
    "late composition inert",
    "touch 3 moves",
  ]);
  assert.deepEqual(expected.proof, [
    "acknowledged",
    "focus lost",
    "revoke",
    "block force",
    "missing closure cannot invite",
  ]);
  // Separate renewal with a proven empty slot. Wall offsets are not simulation ticks.
  assert.deepEqual(expected.renewal, [
    [15, "K closed", "Space held, no new edge"],
    [15, "paint forecast", "empty slot proved"],
    [42, "touch 4 down Jump", "Too early"],
    [45, "paint Jump now", "Release, then Jump"],
    [46, "touch 4 up", "no edge"],
    [47, "Space up", "ready"],
    [54, "Space down", "Jump sent"],
    [56, "authority acknowledges", "one occupied slot"],
    [57, "Space up", "no retraction"],
    [120, "common restart", "execute once"],
  ]);
});
