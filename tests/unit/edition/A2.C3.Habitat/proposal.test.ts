import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

type Gate = [role: "entrance" | "exit", x: number, y: number, fixed: boolean, exclusion: number[]];
type Mark = "G" | "L" | "S";
type Leg = [lane: number, direction: 1 | -1];
type Travel = {
  sites: string[];
  legs: Leg[];
  pass: [string, number, number][];
  service: string;
  plate: string;
  mark: Mark;
  old: string | null;
  views: (string | null)[];
};
type Level = {
  key: [world: string, plate: string, family: string, kit: Mark, member: number];
  seed: number;
  streams: Record<string, number>;
  terrain: number[][];
  volumes: Record<string, number[]>;
  gates: Gate[];
  road: { trace: string; ticks: number; margin: number; envelope: number[] };
  bodies: [id: string, x: number, y: number, state: string][];
  dependencies: [source: string, target: string, effect: string][];
  gauge: {
    target: string;
    unit: string;
    initial: number;
    off: number;
    on: number;
    missing: string;
  };
  revision: number;
  edits: number[];
};
type Receipt = [
  tick: number,
  ordinal: number,
  effect: string,
  actor: number | null,
  cause: string,
  beneficiary: number | null,
];
type Packet = {
  packet: "C3.v1";
  owner: "Habitat";
  input: {
    lanes: [number, string, string][];
    weights: [string, string];
    high: string;
    bits: string;
    front: string;
    starts: string[];
    trip: {
      contest: number;
      positions: string[];
      fares: number[];
      legs: Leg[][];
      marks: Mark[];
      cargo: [number, Mark];
      base: string;
      prior: [number, string];
      offers: [number, string][];
      finishMask: number;
      boom: number;
    };
    level: Level;
  };
  expected: {
    paths: Travel[];
    punches: number[][];
    occupants: number[][];
    charge: [
      front: number,
      old: number,
      redundant: number,
      available: number,
      newlyCharged: number,
    ][];
    seals: [rematch: number, contest: number, maker: number, ring: number[], starts: string[]][];
    arrival: {
      landing: string;
      votes: number[];
      played: string;
      consumed: string[];
      pending: [number, string];
      paid: number[];
      receipts: Receipt[];
    };
    selection: [
      lastSeen: number[],
      atlasBefore: number,
      atlasAfter: number,
      draw: number | null,
      member: number,
    ][];
    retry: [stage: string, fault: string, action: string, member: number | null][];
    opening: {
      digest: string;
      entry: string[];
      returnTo: string[];
      probes: [tick: number, cause: string, result: string][];
      withoutFlow: string[];
    };
    verdict: {
      active: boolean;
      successor: string;
      next: string;
      scores: number[];
      fares: number[];
    };
    last: {
      contest: number;
      marks: Mark[];
      sender: number;
      shipment: Mark;
      votes: number[];
      decider: number;
      kit: string;
      next: number | null;
    };
  };
  refusals: { case: string; reason: string }[];
};
const doors: Gate[] = [
  ["entrance", 0, 0, true, [-2000, 0, 2000, 3000]],
  ["exit", 120000, 0, true, [118000, 0, 122000, 3000]],
];
function checkDoors(actual: Gate[]) {
  assert.deepEqual(actual, doors, "both fixed gates and exclusions");
}
test("C3 Habitat | entrance alone cannot certify a landing", () => {
  checkDoors(structuredClone(doors));
  assert.throws(() => checkDoors(doors.slice(0, 1)), /both fixed gates/);
});

// The first thirteen links below are ordinary reversible lanes in the Atlas proposal.
function routeChecks({ input: i, expected: e }: Packet) {
  assert.deepEqual(
    i.lanes,
    [
      [1, "EMa", "EMl"],
      [2, "EMl", "EMd"],
      [3, "EMa", "EMs"],
      [4, "EMs", "EMd"],
      [11, "HBb", "HBl"],
      [12, "HBl", "HBc"],
      [13, "HBc", "HBs"],
      [14, "HBl", "HBa"],
      [15, "HBa", "HBs"],
      [22, "NCb", "NCd"],
      [23, "NCd", "NCl"],
      [24, "NCb", "NCs"],
      [25, "NCs", "NCl"],
      [36, "ESa", "EMa"],
      [37, "EMd", "EMw"],
      [38, "EMl", "EMw"],
    ],
    "stable lane IDs",
  );
  const pairs = [
    ["EMa", "EMd", "M6", "G", "depot", "EFc", "ESp"],
    ["HBb", "HBs", "B3", "S", "switch", "HYw", "HMw"],
    ["NCb", "NCl", "C3", "L", "flag", null, "NMb"],
  ];
  assert.deepEqual(
    e.paths.map((p) => p.legs.map(([id]) => id)),
    [
      [1, 2],
      [3, 4],
      [11, 12, 13],
      [11, 14, 15],
      [22, 23],
      [24, 25],
    ],
    "paired routes",
  );
  for (const [k, path] of e.paths.entries()) {
    const [from, to, plate, mark, service, old, changed] = pairs[Math.floor(k / 2)];
    const sites = [from];
    for (const [id, dir] of path.legs) {
      const lane = i.lanes.find(([n]) => n === id);
      assert(lane && dir === 1 && lane[1] === sites.at(-1), "directed lane");
      sites.push(lane[2]);
    }
    assert.deepEqual(path.sites, sites, "route visits");
    assert.deepEqual(
      [sites.at(-1), path.plate, path.mark, path.service],
      [to, plate, mark, service],
      "endpoint only",
    );
    assert.deepEqual(
      path.pass,
      k === 1 ? [["EMs", 1, 2]] : k === 5 ? [["NCs", 1, 2]] : [],
      "strict interior",
    );
    assert.equal(path.old, old, "original departure");
    assert.deepEqual(path.views, Array(6).fill(k % 2 ? changed : old), "next departure for six");
  }
  assert.deepEqual(
    [i.high, i.weights, e.punches, e.occupants],
    [
      "SBYT",
      ["HBa", "HCa"],
      [
        [2, 4],
        [3, 4],
      ],
      [
        [2, 4],
        [2, 4],
      ],
    ],
    "punches versus riders",
  );
  assert.deepEqual([i.bits, i.front], ["MOBTCFYS", "OMBSYTCF"], "independent orders");
  assert.deepEqual(
    e.charge.map(([front, old, , , fresh]) => [front, old, fresh]),
    [
      [196, 0, 16],
      [200, 16, 1],
      [122, 1, 0],
      [200, 255, 0],
    ],
    "reserve lifetime",
  );
  for (const [front, old, redundant, available] of e.charge) {
    assert.deepEqual([redundant, available], [front & old, front | old], "eight backup bits");
  }
  assert.deepEqual(i.starts, ["EMa", "EFb", "ETw", "ESb", "EYw", "EBb"]);
  assert.deepEqual(
    e.seals.map(([r, c]) => [r, c]),
    [
      [0, 4],
      [1, 1],
      [1, 7],
      [1, 13],
      [1, 19],
    ],
  );
  for (const [r, c, maker, ring, starts] of e.seals) {
    assert.equal(maker, 1 + ((c - 1 + r) % 6));
    const offset = [-1, 1, -2, 2][Math.floor((c - 1) / 6)];
    assert.deepEqual(
      ring,
      i.starts.map((_, j) => 1 + ((maker - 1 + offset + j + 6) % 6)),
      "maker seal",
    );
    assert.deepEqual(starts, i.starts.slice(r).concat(i.starts.slice(0, r)), "rematch starts");
  }
}

function ledger({ input: { trip: t, level }, expected: e }: Packet) {
  const a = e.arrival;
  assert.deepEqual(
    t,
    {
      contest: 4,
      positions: ["ECa", "EFa", "ETp", "ESa", "EMd", "EMl"],
      fares: [1, 1, 2, 1, 1, 1],
      legs: [
        [],
        [],
        [],
        [
          [36, 1],
          [1, 1],
        ],
        [[37, 1]],
        [[38, 1]],
      ],
      marks: ["G", "G", "L", "L", "S", "S"],
      cargo: [3, "G"],
      base: "A",
      prior: [2, "B"],
      offers: [
        [5, "A"],
        [6, "B"],
      ],
      finishMask: 15,
      boom: 65,
    },
    "frozen checkpoint",
  );
  assert.deepEqual(a.paid, [1, 1, 2, 0, 1, 1], "one express debit");
  assert.deepEqual(
    [a.landing, a.votes, a.played, a.consumed, a.pending],
    ["EMl", [4, 2, 2], "B", ["G", "B"], [5, "A"]],
    "prior before pending",
  );
  assert.deepEqual(
    a.receipts,
    [
      [900, 1, "toll", 4, "ESa-EMa", 4],
      [901, 1, "cargo", 3, "prior-G", 4],
      [901, 2, "consume", 2, "prior-B", 4],
      [901, 3, "flag", 4, "EMl", 4],
      [901, 4, "pending", 5, "fan-A", null],
      [901, 5, "lost", 6, "seal-5", 5],
      [3000, 1, "successor", null, "boom-over-far-channel", null],
      [3000, 2, "score", 4, "finish-15", 4],
      ...[1, 2, 3, 4].map((seat) => [3000, seat + 2, "fare", seat, "finish", seat]),
    ],
    "one receipt per effect",
  );
  assert.deepEqual(level.key, ["M", "M1", a.played, "G", 2], "landing and family");
  assert.deepEqual(
    e.verdict,
    {
      active: t.boom >= level.gauge.on,
      successor: "C",
      next: a.pending[1],
      scores: [0, 0, 0, 2, 0, 0],
      fares: a.paid.map((n, k) => n + ((t.finishMask >> k) & 1)),
    },
    "last legal gauge",
  );
  assert.deepEqual(
    e.last,
    {
      contest: 12,
      marks: ["L", "L", "L", "S", "S", "L"],
      sender: 4,
      shipment: "S",
      votes: [0, 4, 4],
      decider: 1,
      kit: "live willow",
      next: null,
    },
    "no later visit",
  );
}

function habitat({ input: { level: l }, expected: { opening: o, selection, retry } }: Packet) {
  checkDoors(l.gates);
  assert.deepEqual(
    [l.seed, l.streams, l.revision, l.edits],
    [
      4294967295,
      { atlas: 42, terrain: 15, relationships: 81, behavior: 32, bots: 11, decoration: 7 },
      1,
      [],
    ],
    "replay state",
  );
  assert.deepEqual(
    selection,
    [
      [[0, 0], 41, 42, 2, 2],
      [[3, 1], 42, 42, null, 2],
      [[0, 3], 42, 42, null, 1],
    ],
    "single draw on tie",
  );
  assert.deepEqual(
    retry,
    [
      ["before", "construction", "sibling", 1],
      ["sibling", "construction", "stop", null],
      ["sealed", "digest", "recover-exact", 2],
      ["recall", "construction", "report", 2],
      ["arrival", "version", "reload", 2],
    ],
    "bounded recovery",
  );
  assert.deepEqual(
    [l.terrain, l.volumes, l.road],
    [
      [
        [-2000, 0],
        [122000, 0],
      ],
      { flume: [30000, -5000, 90000, -1000], spill: [50000, -8000, 60000, -5000] },
      {
        trace: "M1-B-G-2/shoulder",
        ticks: 1500,
        margin: 100,
        envelope: [-435, -115, 120435, 1315],
      },
    ],
    "protected shoulder",
  );
  assert.deepEqual(
    l.bodies,
    [
      ["wheel", 35000, -3000, "feeding-spill"],
      ["log", 40000, -2000, "floating"],
      ["fork", 50000, -2200, "near"],
      ["raft", 60000, -2000, "moored"],
      ["beaver", 55000, -5500, "seeks-twig-or-shelter"],
      ["twig", 53000, -5800, "dry"],
      ["claw-hammer", 64000, -1600, "downstream"],
      ["stop", 53000, -2500, "engaged"],
    ],
    "initial placements",
  );
  assert.deepEqual(
    l.dependencies,
    [
      ["flume", "log", "drift"],
      ["log", "fork", "strike"],
      ["fork", "raft", "divert"],
      ["wheel", "spill", "feed"],
      ["spill", "twig", "soak"],
      ["twig", "beaver", "collect"],
      ["beaver", "stop", "dislodge"],
      ["claw-hammer", "stop", "pull"],
      ["stop", "fork", "release"],
    ],
    "causal links",
  );
  assert.deepEqual(
    l.gauge,
    { target: "fork", unit: "degrees", initial: 0, off: 45, on: 60, missing: "inactive" },
    "boom gauge",
  );
  assert.deepEqual(
    o.probes,
    [
      [60, "flume", "log moves"],
      [120, "log", "fork turns"],
      [230, "fork", "raft diverts"],
      [540, "raft", "boarding available"],
      [3600, "spill", "twig soaks again"],
    ],
    "causal evidence",
  );
  assert.deepEqual(o.withoutFlow, ["log still", "fork near", "raft moored"], "ablation");
  assert.deepEqual(o.entry, Array(6).fill("entrance"), "shared start");
  assert.deepEqual(o.returnTo, ["ECa", "EFa", "ETp", "EMl", "EMw", "EMw"], "individual return");
  assert.equal(
    o.digest,
    createHash("sha256").update(JSON.stringify(l)).digest("hex"),
    "construction digest",
  );
}
function check(p: Packet) {
  assert.deepEqual([p.packet, p.owner], ["C3.v1", "Habitat"]);
  routeChecks(p);
  ledger(p);
  habitat(p);
}

const attacks: [string, string, (p: Packet) => void][] = [
  ["missing-exit", "both fixed gates", (p) => p.input.level.gates.pop()],
  [
    "movable-start",
    "both fixed gates",
    (p) => {
      p.input.level.gates[0][3] = false;
    },
  ],
  [
    "short-clearance",
    "protected shoulder",
    (p) => {
      p.input.level.road.margin = 99;
    },
  ],
  [
    "orphan",
    "causal links",
    (p) => {
      p.input.level.dependencies[1][0] = "absent";
    },
  ],
  ["empty-gear", "initial placements", (p) => p.input.level.bodies.splice(6, 1)],
  [
    "unaffected",
    "ablation",
    (p) => {
      p.expected.opening.withoutFlow[2] = "raft diverts";
    },
  ],
  [
    "reroll",
    "single draw on tie",
    (p) => {
      p.expected.selection[1][2]++;
    },
  ],
  [
    "late-replace",
    "bounded recovery",
    (p) => {
      p.expected.retry[2][3] = 1;
    },
  ],
  [
    "wrong-digest",
    "construction digest",
    (p) => {
      p.expected.opening.digest = "0".repeat(64);
    },
  ],
  [
    "head-start",
    "shared start",
    (p) => {
      p.expected.opening.entry[3] = "exit";
    },
  ],
  ["warp", "individual return", (p) => p.expected.opening.returnTo.fill("EMl")],
  [
    "reversed",
    "directed lane",
    (p) => {
      p.expected.paths[0].legs[0][1] = -1;
    },
  ],
  ["endpoint-pass", "strict interior", (p) => p.expected.paths[2].pass.push(["HBs", 3, 4])],
  [
    "split",
    "next departure for six",
    (p) => {
      p.expected.paths[1].views[4] = "EFc";
    },
  ],
  [
    "pass-service",
    "endpoint only",
    (p) => {
      p.expected.paths[4].service = "depot";
    },
  ],
  [
    "count-riders",
    "punches versus riders",
    (p) => {
      p.expected.punches = p.expected.occupants;
    },
  ],
  [
    "seven-bits",
    "eight backup bits",
    (p) => {
      p.expected.charge[3][3] = 127;
    },
  ],
  [
    "fixed-opener",
    "maker seal",
    (p) => {
      p.expected.seals[1][3][0] = 6;
    },
  ],
  [
    "repeat-toll",
    "one express debit",
    (p) => {
      p.expected.arrival.paid[3]--;
    },
  ],
  ["lost-offer", "one receipt per effect", (p) => p.expected.arrival.receipts.splice(5, 1)],
  [
    "fan-now",
    "prior before pending",
    (p) => {
      p.expected.arrival.played = "A";
    },
  ],
  [
    "wrong-successor",
    "last legal gauge",
    (p) => {
      p.expected.verdict.successor = "A";
    },
  ],
  [
    "trip-thirteen",
    "no later visit",
    (p) => {
      p.expected.last.next = 13;
    },
  ],
];
test("C3 Habitat | travel, reconstruction, return and refusals", () => {
  const url = new URL("./proposal.json", import.meta.url);
  if (!existsSync(url)) return checkDoors(doors.slice(0, 1));
  const bytes = readFileSync(url, "utf8");
  assert(!bytes.includes("\r") && bytes.endsWith("\n"));
  const packet: Packet = JSON.parse(bytes);
  check(packet);
  assert.deepEqual(
    packet.refusals,
    attacks.map(([name, reason]) => ({ case: name, reason })),
  );
  for (const [name, reason, mutate] of attacks) {
    const copy = structuredClone(packet);
    mutate(copy);
    assert.throws(() => check(copy), new RegExp(reason), name);
  }
});
