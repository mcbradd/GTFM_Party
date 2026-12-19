import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type Leg = [id: number, direction: 1 | -1];
type Lane = [id: number, from: string, to: string, toll: 0 | 1, reversible: boolean];
type Branch = {
  passes: [string, number][];
  next: (string | null)[];
};
type Pair = {
  contest: number;
  maker: number;
  from: string;
  walks: [Leg[], Leg[]];
};
type Projection = {
  landing: [string, string, "G" | "L" | "S", string];
  steps: number;
  fares: number;
  old: (string | null)[];
  branches: [Branch, Branch];
};

const lanes: Lane[] = [
  [1, "EMl", "EMa", 0, true],
  [2, "EMd", "EMl", 0, true],
  [3, "EMa", "EMs", 0, true],
  [4, "EMs", "EMd", 0, true],
  [5, "HBl", "HBb", 0, true],
  [6, "HBl", "HBc", 0, true],
  [7, "HBc", "HBs", 0, true],
  [8, "HBl", "HBa", 0, true],
  [9, "HBa", "HBs", 0, true],
  [10, "NCd", "NCb", 0, true],
  [11, "NCl", "NCd", 0, true],
  [12, "NCb", "NCs", 0, true],
  [13, "NCl", "NCs", 0, true],
  [14, "ESa", "ESs", 0, true],
  [15, "ESs", "ECs", 0, true],
  [16, "ECa", "ECs", 0, true],
  [17, "ECa", "EMa", 0, true],
  [18, "NCa", "NMb", 1, false],
  [19, "NMb", "NMs", 0, true],
  [20, "NMl", "NMs", 0, true],
  [21, "EMl", "EFl", 1, true],
  [22, "EMw", "EMl", 0, true],
  [23, "EMs", "ETs", 0, true],
  [24, "NOa", "NTb", 1, false],
];

function trace(from: string, legs: Leg[]) {
  const sites = [from];
  let fares = 0;
  for (const [id, direction] of legs) {
    const lane = lanes.find((row) => row[0] === id);
    assert(lane && id > 0 && id <= 65535, "unknown lane");
    assert(direction === 1 || (direction === -1 && lane[4]), "wrong direction");
    const [, , to, toll] = lane;
    assert.equal(sites.at(-1), direction === 1 ? lane[1] : to, "disconnected route");
    sites.push(direction === 1 ? to : lane[1]);
    fares += toll;
  }
  assert.equal(new Set(sites).size, sites.length, "repeated site");
  const passes = sites
    .slice(1, -1)
    .flatMap((site, i) => (site.endsWith("s") ? [[site.slice(0, 2), i + 1]] : []));
  return { sites, passes, fares };
}

const pairs: Pair[] = [
  {
    contest: 7,
    maker: 1,
    from: "EMa",
    walks: [
      [
        [1, -1],
        [2, -1],
      ],
      [
        [3, 1],
        [4, 1],
      ],
    ],
  },
  {
    contest: 1,
    maker: 1,
    from: "HBb",
    walks: [
      [
        [5, -1],
        [6, 1],
        [7, 1],
      ],
      [
        [5, -1],
        [8, 1],
        [9, 1],
      ],
    ],
  },
  {
    contest: 5,
    maker: 5,
    from: "NCb",
    walks: [
      [
        [10, -1],
        [11, -1],
      ],
      [
        [12, 1],
        [13, -1],
      ],
    ],
  },
];
const survey: Projection[] = [
  {
    landing: ["EMd", "M6", "G", "depot"],
    steps: 2,
    fares: 0,
    old: ["EFc"],
    branches: [
      { passes: [], next: ["EFc"] },
      { passes: [["EM", 1]], next: ["ESp"] },
    ],
  },
  {
    landing: ["HBs", "B3", "S", "no-claim"],
    steps: 3,
    fares: 0,
    old: ["HYw", null],
    branches: [
      { passes: [], next: ["HYw", null] },
      { passes: [], next: [null, "HMw"] },
    ],
  },
  {
    landing: ["NCl", "C3", "L", "flag"],
    steps: 2,
    fares: 0,
    old: [null],
    branches: [
      { passes: [], next: [null] },
      { passes: [["NC", 1]], next: ["NMb"] },
    ],
  },
];
function compare(routes: Pair[], results: Projection[]) {
  assert.deepEqual(routes, pairs, "survey walks");
  const sites = readFileSync("docs/production2/lock/sites.ndjson", "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  for (const [i, route] of routes.entries()) {
    const result = results[i];
    const [site, plate] = result.landing;
    assert.equal(sites.find((row) => row[0] === site)?.[2], plate, "landing plate");
    for (const [j, legs] of route.walks.entries()) {
      const walk = trace(route.from, legs);
      assert.equal(walk.sites.at(-1), site);
      assert.equal(walk.fares, result.fares);
      assert.equal(legs.length, result.steps);
      assert.deepEqual(result.branches[j].passes, walk.passes, "strict interior");
    }
    assert.notDeepEqual(result.branches[0].next, result.branches[1].next, "collapsed departure");
  }
  assert.deepEqual(results, survey, "wrong service or target");
}

const context = {
  departures: [["EMa"], ["HBa", "HCa"], ["NCa"]],
  floors: [[], [], [2], [3], [], [], [], []],
  floorOrder: ["HS", "HO", "HB", "HC", "HM", "HY", "HF", "HT"],
  high: "SBYT",
  frontOrder: "OMBSYTCF",
  masks: "MOBTCFYS",
  exchange: {
    head: "Y",
    width: 3,
    direction: 1,
    charge: 0,
    claim: "none",
    rider: 6,
    tram: [
      [18, 1],
      [19, 1],
      [20, -1],
    ],
  },
  estuary: {
    contest: 7,
    walks: [pairs[0].walks[1], [[22, -1]], [[23, -1]], [[22, -1]], [[21, -1]], []],
    origins: ["EMa", "EMl", "ETs", "EMl", "EFl", "EBb"],
    purses: [1, 1, 1, 1, 1, 1],
    flagEF: null,
    claim: "none",
    base: "A",
    prior: [6, 5, "C"],
    offers: [
      [4, "A", "fan"],
      [2, "B", "grounded kettle"],
    ],
    gauge: true,
  },
  fourStep: [
    [14, 1],
    [15, 1],
    [16, -1],
    [17, 1],
  ],
  final: { contest: 12, length: 12, head: "F", direction: -1, width: 5, ride: [[24, 1]], purse: 1 },
};
const ledger = {
  receipts: [
    [1, 0, 1],
    [2, 0, 0],
    [3, 0, 0],
    [4, 0, 0],
    [5, -1, 0],
    [6, 0, 0],
  ],
  seal: [2, 3, 4, 5, 6, 1],
  marks: "GSSSLS",
  afterReveal: [1, 1, 1, 1, 0, 1],
  afterDepot: [2, 1, 1, 1, 0, 1],
  events: [
    [900, 1, 5, "steamer toll", 5],
    [1200, 1, null, "consume C", 1],
    [1200, 2, 1, "depot", 1],
    [1200, 3, 1, "EM ratchet", null],
    [1200, 4, 5, "EM flag", 5],
    [1200, 5, 2, "pending B", null],
    [1200, 6, 4, "lost to 2", null],
  ],
  played: "C",
  nextBase: "A",
  pending: [2, 7, "B"],
  seatTargets: Array(6).fill("ESp"),
};
const line = [
  { loads: [0, 0, 1, 1, 0, 0, 0, 0], high: "SBYT" },
  { loads: [0, 0, 2, 1, 0, 0, 0, 0], high: "SCYT" },
];
const power = {
  front: [196, 200, 122],
  chargeAfterFive: [0, 16],
  keepAfterPass: 0,
  six: {
    spent: 1,
    expired: 16,
    pass: [["NM", 2]],
    landing: ["NMl", "M1", "L", "flag"],
    charge: 1,
    headNext: "Y",
    directionNext: -1,
  },
};
const failures = [
  ["merge paths", "collapsed departure"],
  ["count endpoint", "strict interior"],
  ["reverse tram", "wrong direction"],
  ["lose first switch", "missing consecutive pass"],
  ["ignore load", "lift punches"],
  ["keep old reserve", "charge window"],
  ["duplicate toll", "ledger precedence"],
  ["new offer played", "ledger precedence"],
  ["forecast past end", "terminal service"],
  ["ignore rematch", "wrong seal"],
  ["hide changed exit", "ledger precedence"],
] as const;

type Proposal = {
  packet: "C3.v1";
  owner: "Cartographer";
  input: typeof context & { lanes: Lane[]; pairs: Pair[] };
  expected: {
    pairs: Projection[];
    line: typeof line;
    power: typeof power;
    ledger: typeof ledger;
    fourStep: (string | number)[][];
    final: { spent: number; mark: string; next: null };
    rematch: { r: number; opener: number; chairs: number[]; leads: number[] }[];
  };
  refusals: { case: string; reason: string }[];
};
function check(p: Proposal) {
  assert.equal(p.packet, "C3.v1");
  assert.equal(p.owner, "Cartographer");
  const { lanes: roads, pairs: routes, ...rest } = p.input;
  const e = p.expected;
  assert.deepEqual(roads, lanes);
  compare(routes, e.pairs);
  assert.deepEqual(
    e.fourStep,
    trace("ESa", p.input.fourStep as Leg[]).passes,
    "missing consecutive pass",
  );
  assert.deepEqual(e.line, line, "lift punches");
  const tram = trace("NCa", p.input.exchange.tram as Leg[]);
  assert.deepEqual(tram.passes, e.power.six.pass, "tram passage");
  assert.equal(tram.fares, e.power.six.spent);
  const { estuary } = p.input;
  for (const [i, legs] of estuary.walks.entries()) {
    const walk = trace(estuary.origins[i], legs as Leg[]);
    assert.equal(estuary.purses[i] - walk.fares, e.ledger.afterReveal[i], "ledger precedence");
  }
  assert.deepEqual(e.power, power, "charge window");
  assert.deepEqual(e.ledger, ledger, "ledger precedence");
  assert.deepEqual(e.final, { spent: 1, mark: "L", next: null }, "terminal service");
  assert.deepEqual(rest, context);
  assert.deepEqual(Object.keys(e).sort(), [
    "final",
    "fourStep",
    "ledger",
    "line",
    "pairs",
    "power",
    "rematch",
  ]);
  assert.deepEqual(Object.keys(p).sort(), ["expected", "input", "owner", "packet", "refusals"]);
  const six = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(
    e.rematch,
    six.map((opener) => {
      const r = opener - 1;
      const chairs = six.map((i) => 1 + ((i - 1 + r) % 6));
      const leads = [-1, 1, -2, 2].flatMap((offset) =>
        chairs.map((maker) => 1 + ((maker - 1 + offset + 6) % 6)),
      );
      return { r, opener, chairs, leads };
    }),
    "wrong seal",
  );
  assert.deepEqual(
    p.refusals,
    failures.map(([name, reason]) => ({ case: name, reason })),
  );
}
function read(): Proposal {
  return JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
}

test("C3 Cartographer | survey control keeps three route pairs", () => {
  compare(pairs, survey);
  assert.deepEqual(trace("ESs", []).passes, []);
  assert.deepEqual(trace("ESs", [[15, 1]]).passes, []);
  assert.deepEqual(trace("ESa", context.fourStep as Leg[]).passes, [
    ["ES", 1],
    ["EC", 2],
  ]);
});

test("C3 Cartographer | a quiet walk cannot stand in for a ratchet", () => {
  const sample = structuredClone(survey);
  sample[0].branches[1].next = sample[0].branches[0].next;
  assert.throws(() => compare(pairs, sample), /collapsed departure/);
});

test("C3 Cartographer | standalone map projection and refusals", () => {
  const p = read();
  check(p);
  const mutations: ((p: Proposal) => void)[] = [
    (p) => {
      p.expected.pairs[0].branches[1].next = ["EFc"];
    },
    (p) => p.expected.pairs[1].branches[1].passes.push(["HB", 3]),
    (p) => {
      p.input.exchange.tram[0][1] = -1;
    },
    (p) => p.expected.fourStep.shift(),
    (p) => {
      p.expected.line[1].loads[2] = 1;
    },
    (p) => {
      p.expected.power.six.charge = 17;
    },
    (p) => p.expected.ledger.events.unshift(p.expected.ledger.events[0]),
    (p) => {
      p.expected.ledger.played = "B";
    },
    (p) => Object.assign(p.expected.final, { next: "NSb" }),
    (p) => {
      p.expected.rematch[1].leads[0] = 6;
    },
    (p) => {
      p.expected.ledger.seatTargets[3] = "EFc";
    },
  ];
  assert.equal(mutations.length, failures.length);
  for (const [i, mutate] of mutations.entries()) {
    const copy = structuredClone(p);
    mutate(copy);
    assert.throws(() => check(copy), new RegExp(failures[i][1]), failures[i][0]);
  }
});
