import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Board = "E" | "H" | "N";
type Lane = [id: number, from: string, to: string];
type Path = { sites: string[]; legs: [number, 1 | -1][] };
type Pair = {
  board: Board;
  contest: number;
  maker: number;
  paths: Path[];
  otherMoves: [number, string, string][];
};
type Result = {
  site: string;
  plate: string;
  service: string;
  selection: string | null;
  mark: string;
  steps: number;
  fares: number;
  passages: string[];
  before: string;
  after: string;
  departures: [string, string];
  views: string[];
  beneficiary: number;
  load: number[];
  reserve: number;
};
type Receipt = {
  id: string;
  tick: number;
  actor: number;
  cause: string;
  beneficiary: number;
  effect: string;
};
type Proposal = {
  packet: "C3.v1";
  owner: "Survey";
  input: {
    origin: { board: Board; district: string; site: string; plate: string };
    lanes: Lane[];
    pairs: Pair[];
    bits: string;
    front: string;
    high: string;
    starts: Record<Board, string[]>;
    ledger: {
      contest: number;
      maker: number;
      base: string;
      old: string;
      offers: [number, string][];
      moves: string[][];
      purses: number[];
      finishes: number[];
      delivery: string[];
    };
  };
  expected: {
    branches: Result[][];
    charge: number[];
    expiry: { old: number; trips: string[]; renewed: number };
    lit: string[];
    rematch: Record<Board, string[]>;
    opener: number;
    seal: number[];
    counter: { claim: string; actor: number; exits: string[]; reserve: number };
    ledger: {
      seal: number[];
      receipts: Receipt[];
      purses: number[];
      delta: number;
      played: string;
      nextBase: string;
      pending: string;
      last: { archive: string; next: null };
    };
  };
  refusals: { case: string; reason: string }[];
};

function passages(sites: string[]) {
  return sites.slice(1, -1).filter((site) => site.endsWith("s"));
}

test("strict interior passage excludes both Switch endpoints", () => {
  // T.s to M.s is an ordinary boundary. Extending to M.d changes the evidence.
  const delivered = process.env.SURVEY_ENDPOINT_FAULT === "1" ? ["EMs"] : [];
  assert.deepEqual(delivered, passages(["ETs", "EMs"]), "arrival cannot wind or turn a Switch");
  assert.deepEqual(passages(["ETs", "EMs", "EMd"]), ["EMs"]);
  assert.deepEqual(passages(["ETd", "ETs", "EMs", "EMd"]), ["ETs", "EMs"]);
});

const roads = [
  "EMl EMa",
  "EMd EMl",
  "EMa EMs",
  "EMs EMd",
  "HBl HBb",
  "HBl HBc",
  "HBc HBs",
  "HBl HBa",
  "HBa HBs",
  "NCd NCb",
  "NCl NCd",
  "NCb NCs",
  "NCs NCl",
];

function checkPath({ sites, legs }: Path, lanes: Lane[]) {
  assert.equal(legs.length, sites.length - 1, "leg count");
  assert.equal(new Set(sites).size, sites.length, "repeated site");
  for (const [i, [id, dir]] of legs.entries()) {
    assert(Number.isInteger(id) && id > 0 && id <= 65535, "lane bound");
    assert(dir === 1 || dir === -1, "direction bound");
    const lane = lanes.find((row) => row[0] === id);
    assert(lane, "unknown lane");
    const [, a, b] = lane;
    assert.deepEqual(sites.slice(i, i + 2), dir === 1 ? [a, b] : [b, a], "wrong traversal");
  }
}

function check(p: Proposal) {
  const { input, expected } = p;
  assert.equal(p.packet, "C3.v1");
  assert.equal(p.owner, "Survey");
  assert.deepEqual(input.origin, { board: "E", district: "EM", site: "EMa", plate: "M2" });
  assert.deepEqual(
    input.lanes,
    roads.map((r, i) => [i + 1, ...r.split(" ")]),
  );
  assert.deepEqual(
    input.pairs.map(({ board, contest, maker, otherMoves }) => [board, contest, maker, otherMoves]),
    [
      ["E", 7, 1, [[3, "ETs", "EMs"]]],
      [
        "H",
        1,
        1,
        [
          [2, "HBp", "HBa"],
          [3, "HCb", "HCa"],
        ],
      ],
      [
        "N",
        5,
        5,
        [
          [1, "NCl", "NCs"],
          [6, "NCd", "NCl"],
          [6, "NCl", "NCa"],
        ],
      ],
    ],
  );
  const traces = [
    ["EMa EMl EMd", "EMa EMs EMd"],
    ["HBb HBl HBc HBs", "HBb HBl HBa HBs"],
    ["NCb NCd NCl", "NCb NCs NCl"],
  ];
  const landings = [
    ["EMd", "M6", "Depot", null, "Gear"],
    ["HBs", "B3", "Switch", "No claim", "Sail"],
    ["NCl", "C3", "Landmark", "Claim", "Leaf"],
  ];
  assert.deepEqual(
    expected.branches.map((rows) => rows.length),
    [2, 2, 2],
  );
  for (const [i, pair] of input.pairs.entries()) {
    assert.deepEqual(
      pair.paths.map((path) => path.sites.join(" ")),
      traces[i],
    );
    for (const [j, path] of pair.paths.entries()) {
      checkPath(path, input.lanes);
      const r = expected.branches[i][j];
      assert.deepEqual(
        [r.site, r.plate, r.service, r.selection, r.mark],
        landings[i],
        "endpoint service",
      );
      assert.equal(r.steps, path.legs.length);
      assert.equal(r.fares, 0);
      assert.deepEqual(r.passages, passages(path.sites), "strict interior");
      assert.deepEqual(
        r.load,
        i === 1 ? [1 + Number(path.sites.includes("HBa")), 1] : [],
        "lift load",
      );
      assert.equal(r.reserve, i === 2 && j === 1 ? 16 : 0, "next charge");
      const origin = ["EMa", "HBa", "NCa"][i];
      assert.deepEqual(r.departures, [origin, i === 1 && j === 1 ? "HCa" : origin]);
      assert.deepEqual(r.views, Array(6).fill(r.after), "shared junction");
      assert.equal(r.before, ["EFc", "HYw", "closed"][i]);
      assert.equal(r.after, j ? ["ESp", "HMw", "NMb"][i] : r.before, "effective departure");
      assert.equal(
        r.beneficiary,
        [
          [2, 2],
          [2, 3],
          [0, 6],
        ][i][j],
      );
    }
  }
  assert.deepEqual(
    expected.expiry,
    { old: 16, trips: ["NCa-NMb", "NCa-NMb"], renewed: 0 },
    "shared window",
  );
  assert.equal(input.high, "SBYT");
  assert.equal(input.bits, "MOBTCFYS");
  assert.equal(input.front, "OMBSYTCF");
  assert.deepEqual(
    expected.charge,
    Array.from(input.bits, (_, i) => 1 << i),
    "bit order",
  );
  assert.deepEqual(expected.lit, ["Y S B", "T Y S", "Y T C F O"], "front at 5, 6, 7");
  assert.deepEqual(
    expected.counter,
    { claim: "Keep", actor: 1, exits: Array(6).fill("closed"), reserve: 0 },
    "drain",
  );
  assert.deepEqual(input.starts, {
    E: ["EMa", "EFb", "ETw", "ESb", "EYw", "EBb"],
    H: ["HBb", "HBp", "HCb", "HSc", "HYw", "HFd"],
    N: ["NOa", "NOl", "NMb", "NFd", "NFa", "NMa"],
  });
  for (const board of ["E", "H", "N"] as const) {
    const starts = input.starts[board];
    assert.deepEqual(expected.rematch[board], [...starts.slice(1), starts[0]], "rematch rotation");
  }
  assert.equal(expected.opener, 2);
  assert.deepEqual(expected.seal, [1, 2, 3, 4, 5, 6], "rematch priority");
  checkLedger(p);
}

function checkLedger({ input, expected }: Proposal) {
  const l = input.ledger;
  const out = expected.ledger;
  assert.deepEqual(l, {
    contest: 7,
    maker: 1,
    base: "A",
    old: "B",
    offers: [
      [3, "C"],
      [2, "A"],
    ],
    moves: [
      ["EMa", "EMs", "EMd"],
      ["EMl", "EMw"],
      ["EMd", "EMw"],
      ["EFl", "EMl"],
      ["EYw"],
      ["EBb"],
    ],
    purses: [1, 1, 1, 1, 1, 1],
    finishes: [1, 0, 1, 0, 0, 0],
    delivery: ["reveal", "settle", "reveal", "settle"],
  });
  assert.deepEqual(out.seal, [2, 3, 4, 5, 6, 1], "maker offset");
  assert.deepEqual([out.played, out.nextBase, out.pending], ["B", "C", "A"], "override precedence");
  assert.deepEqual(
    out.receipts.map((r) => [r.id, r.tick, r.actor, r.cause, r.beneficiary, r.effect]),
    [
      ["toll", 1, 4, "EFl-EMl", 4, "-1 Fare"],
      ["old", 2, 1, "EMd", 1, "consume B"],
      ["depot", 2, 1, "EMd", 1, "+1 Fare"],
      ["offer", 2, 2, "EMw", 2, "queue A"],
      ["lost", 2, 3, "priority", 2, "reject C"],
      ["flag", 2, 4, "EMl", 4, "claim"],
      ["turn", 2, 1, "EMs", 2, "ESp"],
      ["base", 3, 1, "B true", 1, "C"],
      ["income1", 3, 1, "finish", 1, "+1 Fare"],
      ["income3", 3, 3, "finish", 3, "+1 Fare"],
      ["score", 3, 1, "one rival through", 1, "+4"],
    ],
    "single receipts",
  );
  assert.deepEqual(
    out.purses,
    l.purses.map((n, i) => n + l.finishes[i] + Number(i === 0) - Number(i === 3)),
    "purses",
  );
  assert.equal(out.delta, 5 - l.finishes.slice(1).reduce((a, b) => a + b, 0));
  assert.deepEqual(out.last, { archive: "A", next: null }, "finale");
}

const faults: [string, string, (p: Proposal) => void][] = [
  [
    "seat drift",
    "shared junction",
    (p) => {
      p.expected.branches[0][1].views[5] = "EFc";
    },
  ],
  [
    "rollover",
    "shared window",
    (p) => {
      p.expected.expiry.renewed = 16;
    },
  ],
  [
    "negative lane",
    "lane bound",
    (p) => {
      p.input.pairs[0].paths[0].legs[0][0] = -1;
    },
  ],
  [
    "overflow",
    "lane bound",
    (p) => {
      p.input.pairs[0].paths[0].legs[0][0] = 65536;
    },
  ],
  [
    "reverse",
    "wrong traversal",
    (p) => {
      p.input.pairs[0].paths[0].legs[0][1] = 1;
    },
  ],
  [
    "endpoint",
    "strict interior",
    (p) => {
      p.expected.branches[1][0].passages.push("HBs");
    },
  ],
  [
    "service",
    "endpoint service",
    (p) => {
      p.expected.branches[1][0].service = "No claim";
    },
  ],
  [
    "occupants",
    "lift load",
    (p) => {
      p.expected.branches[1][1].load = [1, 1];
    },
  ],
  [
    "front as mask",
    "bit order",
    (p) => {
      p.expected.charge[4] = 64;
    },
  ],
  [
    "stale power",
    "next charge",
    (p) => {
      p.expected.branches[2][0].reserve = 16;
    },
  ],
  [
    "counter ignored",
    "drain",
    (p) => {
      p.expected.counter.exits[5] = "NMb";
    },
  ],
  [
    "fixed opener",
    "rematch priority",
    (p) => {
      p.expected.seal = [6, 1, 2, 3, 4, 5];
    },
  ],
  [
    "duplicate toll",
    "single receipts",
    (p) => {
      p.expected.ledger.receipts.push(p.expected.ledger.receipts[0]);
    },
  ],
  [
    "early use",
    "override precedence",
    (p) => {
      p.expected.ledger.played = "A";
    },
  ],
  [
    "future promise",
    "finale",
    (p) => {
      Object.assign(p.expected.ledger.last, { next: 13 });
    },
  ],
];

test("Survey packet preserves all three route pairs and refuses corrupt projections", () => {
  const raw = readFileSync(new URL("./proposal.json", import.meta.url), "utf8");
  assert(raw.endsWith("\n") && !raw.includes("\r"));
  const proposal: Proposal = JSON.parse(raw);
  check(proposal);
  assert.deepEqual(
    proposal.refusals,
    faults.map(([name, reason]) => ({ case: name, reason })),
  );
  for (const [name, reason, mutate] of faults) {
    const bad = structuredClone(proposal);
    mutate(bad);
    assert.throws(() => check(bad), new RegExp(reason), name);
  }
  check(proposal);
});
