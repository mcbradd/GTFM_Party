import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

type Family = "A" | "B" | "C";
type Witness = [
  source: string,
  receiver: "A" | "B",
  supply: boolean,
  coupled: boolean,
  force: number,
  ticks: number,
];
type Effect = [
  phase: number,
  tick: number,
  ordinal: number,
  kind: string,
  actor: number | null,
  cause: string,
  beneficiary: number | null,
];
type Packet = {
  packet: "C3.v1";
  owner: "Receiver";
  input: {
    bench: Witness[];
    quote: { path: string[]; fare: number; trial: number };
    paths: [number, 1 | -1][][];
    traffic: {
      bits: string;
      front: string;
      high: string;
      bell: number[];
      fire: number[];
      held: number;
      old: number[];
      keep: boolean[];
      ride: boolean[];
    };
    controls: {
      paddle: number[];
      diverter: number[];
      boom: number[];
      replacement: [number, number];
      ferry: [number, number, number, number][];
    };
    ledger: {
      match: number;
      epoch: number;
      contest: number;
      boardRevision: number;
      authority: "host";
      endpoints: string[];
      votes: string;
      fares: number[];
      base: Family;
      old: [number, Family];
      cargo: [number, string];
      offers: [number, number][];
      lastUsed: number[];
      finish: number;
      lastTick: number;
    };
    gauges: [number, boolean][];
    rematches: [number, number][];
  };
  expected: {
    preview: boolean[];
    authority: boolean[];
    rejection: {
      editable: boolean;
      reserved: number;
      spent: number;
      vote: string | null;
      sealed: boolean;
      claim: boolean;
    };
    passed: number[][];
    services: string[];
    lift: number[][];
    high: string[];
    departures: (string | null)[][];
    power: number[][];
    views: string[];
    leads: number[][];
    starts: string[];
    settlement: {
      totals: number[];
      played: Family;
      kit: string;
      plate: string;
      start: number;
      offers: number[];
      base: Family;
      pending: [number, Family];
      replacement: [number, Family];
      scores: number[];
      paid: number[];
      fares: number[];
      receipts: Effect[];
    };
    successors: Family[];
    last: {
      contest: number;
      length: number;
      unused: Family;
      forecast: string | null;
      next: number | null;
    };
  };
  refusals: { case: string; reason: string }[];
};

// Synthetic full-stroke load and directed airflow, after resistance, at fixed bench pose.
const trials: Witness[] = [
  ["fan", "A", true, true, 100, 6],
  ["bellows", "A", true, true, 101, 6],
  ["fan", "A", true, true, 99, 6],
  ["idle", "A", false, true, 0, 6],
  ["shield", "A", true, false, 0, 6],
  ["reverse", "A", true, true, -101, 6],
  ["short", "A", true, true, 101, 5],
  ["kettle", "B", true, true, 200, 4],
  ["stone", "B", true, true, 201, 4],
  ["light", "B", true, true, 199, 4],
  ["hover", "B", true, false, 0, 4],
];
const accepted = [true, true, false, false, false, false, false, true, true, false, false];
function checkTransfer(rows: Witness[], readings: boolean[]) {
  assert.deepEqual(
    rows.map(
      ([, family, supply, coupled, mN, ticks]) =>
        supply &&
        coupled &&
        mN >= (family === "A" ? 100 : 200) &&
        ticks >= (family === "A" ? 6 : 4),
    ),
    readings,
    "working transfer",
  );
}
test("Receiver | independent bench controls", () => checkTransfer(trials, accepted));

// Local Atlas lane IDs. A minus sign on direction traverses the reverse way.
const lanes: Record<number, [string, string]> = {
  11: ["HBb", "HBl"],
  12: ["HBl", "HBc"],
  13: ["HBc", "HBs"],
  15: ["HBa", "HBs"],
  16: ["HBb", "HBa"],
  22: ["NCb", "NCd"],
  23: ["NCd", "NCl"],
  24: ["NCb", "NCs"],
  25: ["NCs", "NCl"],
};
function journey(legs: Packet["input"]["paths"][number]) {
  const sites: string[] = [];
  for (const [id, dir] of legs) {
    assert(
      Number.isInteger(id) &&
        id > 0 &&
        id <= 65535 &&
        Object.hasOwn(lanes, id) &&
        Math.abs(dir) === 1,
      "directed lane",
    );
    const [start, end] = dir === 1 ? lanes[id] : lanes[id].toReversed();
    if (!sites.length) sites.push(start);
    assert.equal(sites.at(-1), start, "directed lane");
    sites.push(end);
  }
  return sites;
}

const receipts: Effect[] = [
  [2, 900, 1, "debit", 4, "ESa-EMa", 4],
  [2, 901, 1, "cargo", 3, "prior-G", 4],
  [2, 901, 2, "consume", 2, "prior-B", 4],
  [2, 901, 3, "flag", 4, "EMl", 4],
  [2, 901, 4, "pending", 5, "fan-A", null],
  [2, 901, 5, "lost", 6, "seal-5", 5],
  [5, 3000, 1, "successor", null, "boom-over-far-channel", null],
  [5, 3000, 2, "score", 4, "finish-15", 4],
  ...[1, 2, 3, 4].map((seat): Effect => [5, 3000, seat + 2, "fare", seat, "finish", seat]),
];
function validate({ packet, owner, input: i, expected: e }: Packet) {
  assert.deepEqual([packet, owner], ["C3.v1", "Receiver"]);
  assert.deepEqual(i.bench, trials);
  checkTransfer(i.bench, e.preview);
  assert.deepEqual(e.authority, e.preview, "preview mismatch");
  assert.deepEqual(i.quote, { path: ["EMb", "EMl", "EMw"], fare: 1, trial: 11 });
  assert.equal(e.authority[i.quote.trial - 1], false);
  assert.deepEqual(
    e.rejection,
    { editable: true, reserved: 0, spent: 0, vote: null, sealed: false, claim: false },
    "atomic refusal",
  );
  assert.deepEqual(i.controls, {
    paddle: [100, 6],
    diverter: [200, 4],
    boom: [100, 80],
    replacement: [6, 8],
    ferry: [
      [36, 1, 2, 1],
      [1, 1, 1, 0],
    ],
  });
  assert.deepEqual(i.traffic, {
    bits: "MOBTCFYS",
    front: "OMBSYTCF",
    high: "SBYT",
    bell: [2],
    fire: [3],
    held: 4,
    old: [0, 16, 255, 0],
    keep: [false, false, false, true],
    ride: [false, true, false, false],
  });
  const sites = i.paths.map(journey);
  assert.deepEqual(
    sites,
    [
      ["HBb", "HBl", "HBc"],
      ["HBb", "HBa", "HBs", "HBc"],
      ["NCb", "NCd", "NCl"],
      ["NCb", "NCs", "NCl"],
    ],
    "paired destinations",
  );
  // Record seat, inbound and outbound ordinal. H has no automatic switch.
  assert.deepEqual(
    e.passed,
    sites.map((path) => (path.slice(1, -1).includes("NCs") ? [5, 1, 2] : [])),
    "strict interior",
  );
  assert.deepEqual(e.services, ["none", "none", "flag", "flag"], "arrival only");
  // Seat 2 walks onto Bell and 3 onto Fire. An additional stationary rider never punches.
  assert.deepEqual(
    e.lift,
    sites.slice(0, 2).map((path) => [path.includes("HBa") ? 3 : 2, 4]),
    "moving seat masks",
  );
  assert.deepEqual(e.high, ["SBYT", "SCYT"], "high floors");
  assert.deepEqual(
    e.departures,
    [
      ["HYw", null],
      [null, "HMw"],
      [null, null],
      [null, "NMb"],
    ],
    "effective departure",
  );
  const mask = (worlds: string) =>
    [...worlds].reduce((n, w) => n | (1 << "MOBTCFYS".indexOf(w)), 0);
  const c = mask("C"),
    lit = mask("TYS");
  // Contest 6 departure, winding from 5, expiry and fresh winding for 7.
  assert.deepEqual(
    e.power,
    [
      [lit, 0, lit, 0, 0],
      [lit, c, lit | c, 0, 1],
      [lit, 255, 255, lit, 0],
      [lit, 0, lit, 0, 0],
    ],
    "backup window",
  );
  assert.deepEqual(e.views, Array(6).fill("NMb"), "shared departure");
  const starts = ["EMa", "EFb", "ETw", "ESb", "EYw", "EBb"];
  assert.deepEqual(i.rematches, [
    [0, 4],
    [1, 7],
    [2, 13],
    [5, 24],
  ]);
  assert.deepEqual(e.leads.length, i.rematches.length);
  assert.deepEqual(e.starts, starts.slice(1).concat(starts[0]), "start rotation");
  for (const [index, [r, contest]] of i.rematches.entries()) {
    const maker = (contest - 1 + r) % 6;
    const offset = [-1, 1, -2, 2][Math.floor((contest - 1) / 6)];
    assert.deepEqual(
      e.leads[index],
      [maker + 1, ...starts.map((_, j) => ((maker + offset + j + 6) % 6) + 1)],
      "actual maker",
    );
  }
  const l = i.ledger;
  assert.deepEqual(l, {
    match: 1,
    epoch: 1,
    contest: 4,
    boardRevision: 4,
    authority: "host",
    endpoints: ["ECa", "EFa", "ETp", "EMl", "EMw", "EMw"],
    votes: "GGLLSS",
    fares: [1, 1, 2, 1, 1, 1],
    base: "A",
    old: [2, "B"],
    cargo: [3, "G"],
    offers: [
      [5, 1],
      [6, 8],
    ],
    lastUsed: [1, 0],
    finish: 15,
    lastTick: 3000,
  });
  const s = e.settlement;
  assert.deepEqual(
    s.totals,
    [..."GLS"].map(
      (mark) => [...(l.votes + l.cargo[1].repeat(2))].filter((v) => v === mark).length,
    ),
    "prior shipment",
  );
  assert.deepEqual([s.kit, s.plate, s.start], ["G", "M1", 2], "less recent opening");
  assert.deepEqual(s.offers, [5, 6], "retain losing offer");
  assert.deepEqual(s.paid, [0, 0, 0, 1, 0, 0], "single toll");
  assert.deepEqual(
    s.fares,
    l.fares.map((n, j) => n - s.paid[j] + ((l.finish >> j) & 1)),
    "finish income",
  );
  assert.deepEqual(s.scores, [0, 0, 0, 2, 0, 0], "maker score");
  assert.deepEqual(s.receipts, receipts, "one receipt per effect");
  assert.equal(s.played, l.old[1], "old override");
  // Boom position in mm. On at 100, off at 80, retain previous in the gap.
  assert.deepEqual(i.gauges, [
    [100, false],
    [99, false],
    [101, false],
    [81, true],
    [80, true],
    [79, true],
  ]);
  assert.deepEqual(
    e.successors,
    i.gauges.map(([mm, prior]) => (mm >= 100 || (prior && mm > 80) ? "C" : "A")),
    "last legal gauge",
  );
  assert.deepEqual(
    [s.base, s.pending, s.replacement],
    [e.successors[0], [5, "A"], [6, "B"]],
    "separate replacement",
  );
  assert.deepEqual(
    e.last,
    { contest: 12, length: 12, unused: "A", forecast: null, next: null },
    "archive only",
  );
}

const attacks: [string, string, (p: Packet["expected"]) => void][] = [
  [
    "hover",
    "working transfer",
    (e) => {
      e.preview[10] = true;
    },
  ],
  [
    "dry",
    "working transfer",
    (e) => {
      e.preview[3] = true;
    },
  ],
  [
    "different-host",
    "preview mismatch",
    (e) => {
      e.authority[0] = false;
    },
  ],
  [
    "partial-purchase",
    "atomic refusal",
    (e) => {
      e.rejection.reserved = 1;
    },
  ],
  [
    "landing-as-pass",
    "strict interior",
    (e) => {
      e.passed[2] = [5, 1, 2];
    },
  ],
  [
    "free-depot",
    "arrival only",
    (e) => {
      e.services[2] = "depot";
    },
  ],
  [
    "count-hold",
    "moving seat masks",
    (e) => {
      e.lift[0][0] |= 8;
    },
  ],
  [
    "same-chute",
    "effective departure",
    (e) => {
      e.departures[1][0] = "HYw";
    },
  ],
  [
    "bank-old",
    "backup window",
    (e) => {
      e.power[2][4] = 255;
    },
  ],
  [
    "split-view",
    "shared departure",
    (e) => {
      e.views[5] = "NSb";
    },
  ],
  [
    "wrong-opener",
    "actual maker",
    (e) => {
      e.leads[1][0] = 1;
    },
  ],
  [
    "forget-loser",
    "retain losing offer",
    (e) => {
      e.settlement.offers.pop();
    },
  ],
  [
    "pay-again",
    "single toll",
    (e) => {
      e.settlement.paid[3] = 2;
    },
  ],
  [
    "early-override",
    "old override",
    (e) => {
      e.settlement.played = "A";
    },
  ],
  [
    "erase-base",
    "separate replacement",
    (e) => {
      e.settlement.base = "A";
    },
  ],
  [
    "invent-credit",
    "one receipt per effect",
    (e) => {
      e.settlement.receipts[6][4] = 5;
    },
  ],
  [
    "duplicate",
    "one receipt per effect",
    (e) => {
      e.settlement.receipts.push(e.settlement.receipts[0]);
    },
  ],
  [
    "wrong-boundary",
    "last legal gauge",
    (e) => {
      e.successors[4] = "C";
    },
  ],
  [
    "promise",
    "archive only",
    (e) => {
      e.last.next = 13;
    },
  ],
];
test("Receiver | C3.v1 portable settlement and named refusals", () => {
  const file = new URL("./proposal.json", import.meta.url);
  if (!existsSync(file)) return checkTransfer(trials, accepted.with(10, true));
  const raw = readFileSync(file, "utf8");
  assert(!raw.includes("\r") && !raw.startsWith("\uFEFF") && raw.endsWith("\n"));
  const p: Packet = JSON.parse(raw);
  validate(p);
  assert.deepEqual(
    p.refusals,
    attacks
      .map(([name, reason]) => ({ case: name, reason }))
      .concat({ case: "reverse", reason: "directed lane" }),
  );
  for (const [name, reason, mutate] of attacks) {
    const copy = structuredClone(p);
    mutate(copy.expected);
    assert.throws(() => validate(copy), new RegExp(reason), name);
  }
  const reverse = structuredClone(p);
  reverse.input.paths[1][2][1] = 1;
  assert.throws(() => validate(reverse), /directed lane/);
});
