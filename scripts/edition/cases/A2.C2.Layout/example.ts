// Contact IDs survive grouping. These are simulation ticks at 60 Hz.
const contacts = [
  { id: 41, emitter: 12, receiver: 22, pitch: "low", operator: 4, owner: 3, causes: [7, 8] },
  { id: 42, emitter: 13, receiver: 23, pitch: "middle", operator: 3, owner: 4, causes: [9] },
  { id: 43, emitter: 14, receiver: 24, pitch: "high", operator: null, owner: 5, causes: [] },
  { id: 44, emitter: 15, receiver: 22, pitch: "low", operator: 2, owner: 2, causes: [10] },
  { id: 45, emitter: 16, receiver: 23, pitch: "middle", operator: 5, owner: 6, causes: [11] },
  { id: 46, emitter: 17, receiver: 24, pitch: "high", operator: 1, owner: 1, causes: [12] },
].map((c) => ({
  ...c,
  incident: 5,
  signal: "goal",
  contributors: [c.id, ...c.causes],
  onset: 120,
  end: 121,
}));
const runs = [
  { ticks: [120, 121, 122], contacts: [41, 42, 43], steps: 3, mastery: true },
  { ticks: [120, 120, 122], contacts: [41, 42, 43], steps: 0, mastery: false },
  { ticks: [120, 120, 122], contacts: [42, 41, 43], steps: 0, mastery: false },
  { ticks: [120, 120], contacts: [41, 44], steps: 1, mastery: false },
  { ticks: [120, 121, 122], contacts: [41, 43, 41], steps: 1, mastery: false },
  { ticks: [120, 121, 122], contacts: [41, 42, 43], wake: 122, steps: 3, mastery: false },
  ...[14, 15, 16].flatMap((gap) =>
    [0, gap].map((offset) => ({
      ticks: [120, 150 + offset, 180 + gap],
      contacts: [41, 42, 43],
      steps: 3,
      mastery: gap !== 16,
    })),
  ),
];
const bell = {
  proof: {
    displayThirdMs: [0, 0, 100],
    onsetThirdMs: [150, 30, 250],
    activeVsGross: { pauseMs: 1000, activeMs: 300, grossMs: 1300, suspended: "keep facts only" },
    uncertaintyMs: [1, 2, 1],
    driftMs: 1,
    gapComparisonsMs: [
      { authority: 200, heard: 300, result: "reject" },
      { authority: 300, heard: 200, result: "reject" },
      { authority: 250, heard: 252, result: "remeasure" },
    ],
    overload: [7, 9].map((required) => ({
      required,
      phase: 1,
      risk: 1,
      slots: 8,
      verdict: "reject masking",
    })),
  },
  plate: "B5",
  contacts,
  runs,
  simultaneous: {
    delivery: [46, 43, 41, 44, 45, 42, 41],
    visible: [41, 42, 43, 44, 45, 46],
    attacks: 6,
    bracket: ["low", "middle", "high"],
    steps: 0,
    need: "low",
    creditFor43: null,
  },
  muted: { attacks: 0, visible: [41, 42, 43, 44, 45, 46], bracket: true },
  bounce: [5, 6, 7].map((gap) => ({
    gap,
    pair: [12, 22],
    scores: [120, 120 + gap],
    material: gap < 6 ? [120] : [120, 120 + gap],
  })),
  missedBounce: { contactTicks: [120], expectedScores: [120], predictedTick: 125 },
  timing: {
    ticks: [120, 121, 122],
    delaysMs: [50, 10, 50],
    verdict: "reject reversed attack order",
    changedScore: false,
  },
};
// Synthetic namespace, no assignment to the shared catalogue.
const effects = [
  {
    operation: 1,
    value: 1,
    part: 101,
    socket: 21,
    rig: "neck",
    visible: "Eyes closed",
    effect: "sleep until sound",
    cue: 11,
    action: "Wake",
  },
  {
    operation: 2,
    value: 1,
    part: 102,
    socket: 22,
    rig: "bill",
    visible: "Pin pulls toward bill",
    effect: "attract iron",
    cue: 12,
    action: "Pull",
  },
  {
    operation: 3,
    value: 1,
    part: 103,
    socket: 23,
    rig: "float",
    visible: "Collar at waterline",
    effect: "float",
    cue: 13,
    action: "Ride",
  },
  {
    operation: 4,
    value: 1,
    part: 104,
    socket: 24,
    rig: "lamp",
    visible: "Lit crest",
    effect: "light",
    cue: 14,
    action: "Illuminate",
  },
];
const recipe = {
  version: 1,
  sense: 31,
  form: 57,
  dimensionsMm: [400, 700],
  hullMm: [
    [0, 0],
    [400, 0],
    [400, 700],
    [0, 700],
  ],
  massGrams: 800,
  material: "wood",
  mask: 15,
  needs: ["water", "iron pin", "sound"],
  actuators: ["field", "lamp"],
  exclusions: ["open flame"],
  cost: { stamps: 1 },
  effects,
};
const consumers = ["rules", "Workshop", "Index", "presentation"];
const plates = [0, 1, 2, 3, 4].map((removed) => {
  const present = effects.filter((e) => e.operation !== removed);
  return {
    removed,
    key: present.map((e) => [e.operation, e.value]),
    consumers: consumers.map((surface) => ({
      surface,
      parts: present.map((e) => e.part),
      cues: present.map((e) => e.cue),
      verbs: present.map((e) => e.action),
      facts: present.map((e) => e.visible),
      effects: present.map((e) => e.effect),
    })),
  };
});
export const example = {
  packet: "C2.v1",
  owner: "Layout",
  input: { recipe, consumers, bell },
  expected: {
    plates,
    hiddenProse: {
      widthCss: 504,
      heightCss: 304,
      fieldCss: 148,
      quoteCss: 56,
      railsCss: [44, 56],
      retain: ["price", "role", "deadline", "contact", "repair"],
    },
    publicCredit: { printed: 3, amended: 6, woke: 4, movedPin: "bill" },
    blocked: "No iron pull without the magnet. Restore the magnetic bill.",
  },
  refusals: [
    { case: "Index advertises Pull after removal 2", reason: "preview-only capability" },
    { case: "five operations", reason: "recipe capacity exceeded" },
    { case: "drop score at tick 125", reason: "only material chatter can debounce" },
    { case: "sixth source masked", reason: "required attack and contact lost" },
    { case: "infer seat 5 from owner of 43", reason: "unknown operator" },
    { case: "sort simultaneous pitches into steps", reason: "bracket required" },
  ],
};
