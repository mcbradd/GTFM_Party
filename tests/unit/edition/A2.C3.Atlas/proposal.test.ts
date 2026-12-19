import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

type Lane = [id: number, first: string, second: string, steps: 1 | 2, toll: 0 | 1, oneWay: 0 | 1];
type Leg = [id: number, direction: 1 | -1];
type Pass = [site: string, inbound: number, outbound: number];
type Route = { origin: string; legs: Leg[] };
type Reading = { endpoint: string; steps: number; tolls: number; through: Pass[] };
type Event = {
  tick: number;
  ordinal: number;
  effect: string;
  actor: number | null;
  cause: string;
  beneficiary: number | null;
};
type Offer = [seat: number, family: "A" | "B", result: "won" | "lost"];
type Packet = {
  packet: "C3.v1";
  owner: "Atlas";
  input: {
    lanes: Lane[];
    routes: Record<string, Route>;
    bitOrder: string;
    frontOrder: string;
    starts: Record<string, string[]>;
    ledger: {
      orders: string[];
      fares: number[];
      scores: number[];
      votes: string[];
      cargo: { seat: number; mark: string };
      base: string;
      previous: { seat: number; family: string };
      offers: [number, string][];
      boomOverFarChannel: boolean;
      finishMask: number;
    };
    last: { contest: number; length: number; sender: number; cargo: string; votes: string[] };
  };
  expected: {
    routes: Record<string, Reading>;
    services: Record<
      string,
      [mark: string, plate: string, arrival: string, extra: number, toll: number]
    >;
    dry: { mask: number; selected: string[]; open: (string | null)[] };
    estuary: {
      pip: string;
      tack: string;
      pearl: string;
      mask: number;
      winner: number | null;
      old: string;
      next: string;
      views: string[];
    }[];
    line: {
      pip: string;
      tack: string;
      punches: number[];
      occupants: number[];
      high: string;
      next: string;
      result: string;
    }[];
    night: {
      snip: string;
      bid: string;
      selected: string;
      winding: number;
      reserve: number;
      old: string | null;
      next: string | null;
    }[];
    power: {
      contest: number;
      front: number;
      reserve: number;
      enabled: number;
      redundant: number;
      rides: string[];
      fresh: number;
    }[];
    seals: {
      rematch: number;
      contest: number;
      board: "E" | "H" | "N";
      starts: string[];
      maker: number;
      ring: number[];
    }[];
    ledger: {
      reserved: number[];
      debits: number[];
      paid: number[];
      totals: number[];
      winner: string;
      plate: string;
      played: string;
      result: string;
      offers: Offer[];
      pending: { seat: number; family: string };
      delta: number;
      scores: number[];
      fares: number[];
      effects: Event[];
    };
    last: {
      tally: number[];
      decidedBy: number;
      winner: string;
      nextContest: number | null;
      forecast: string | null;
    };
  };
  refusals: { case: string; reason: string }[];
};

// A passage requires two consecutive legs. A Line scale is a separate observation.
function passes(sites: string[]): Pass[] {
  const through: Pass[] = [];
  for (let i = 1; i < sites.length - 1; i++) {
    if (sites[i][0] !== "H" && sites[i].endsWith("s")) through.push([sites[i], i, i + 1]);
  }
  return through;
}

const wheel = ["EMa", "EMl", "EMd"];
const lever = ["EMa", "EMs", "EMd"];
function checkPair(a: Pass[], b: Pass[]) {
  assert.deepEqual(a, [], "landmark passage");
  assert.deepEqual(b, [["EMs", 1, 2]], "lost interior Switch");
}

test("C3 Atlas | matched paths preserve only strict interior Switches", () => {
  checkPair(passes(wheel), passes(lever));
  assert.throws(() => checkPair([], []), /lost interior Switch/);
  assert.deepEqual(passes(["ETs", "EMs"]), []);
  assert.deepEqual(passes(["EMs"]), []);
  assert.deepEqual(passes(["ESa", "ESs", "ECs", "ECa", "EMa"]), [
    ["ESs", 1, 2],
    ["ECs", 2, 3],
  ]);
});

// Independently read the directed fixture paths against the survey slices.
// Each row pins the actual visits, allowing either direction on ordinary roads.
const walks: Record<string, string[]> = {
  wheel,
  lever,
  arrival: ["ETs", "EMs"],
  second: ["EMa", "EMs", "EMc"],
  double: ["ESa", "ESs", "ECs", "ECa", "EMa"],
  set: ["EMa", "EMs"],
  hold: ["EMa"],
  stairs: ["HBb", "HBl", "HBc", "HBs"],
  scale: ["HBb", "HBl", "HBa", "HBs"],
  short: ["HBb", "HBl", "HBc"],
  long: ["HBb", "HBa", "HBs", "HBc"],
  direct: ["HBp", "HBa"],
  paid: ["HBp", "HBs", "HBc"],
  fire: ["HCb", "HCa"],
  leaving: ["HBa", "HYw"],
  holding: ["HBa"],
  descent: ["HCa", "HMw"],
  depot: ["NCb", "NCd", "NCl"],
  relay: ["NCb", "NCs", "NCl"],
  stop: ["NCl", "NCs"],
  tram: ["NCa", "NMb", "NMs", "NMl"],
  tube: ["NCa", "NCl", "NMc", "NMs", "NMl"],
  fallback: ["NCa", "NCl", "NYs", "NYl"],
  rival: ["NOl", "NCs"],
  ride: ["NOa", "NTb"],
  wait: ["NOa"],
  pip: ["ECa"],
  tack: ["EFa"],
  pearl: ["ETp"],
  quill: ["ESa", "EMa", "EMl"],
  snip: ["EMd", "EMw"],
  mallow: ["EMl", "EMw"],
};
const priced: Record<string, number> = { tram: 1, tube: 1, ride: 1, quill: 1 };

function routes({ input, expected }: Packet) {
  assert.deepEqual(Object.keys(input.routes).sort(), Object.keys(walks).sort(), "route inventory");
  assert.deepEqual(Object.keys(expected.routes).sort(), Object.keys(walks).sort(), "route results");
  const ids = new Set<number>();
  const physical = new Set<string>();
  for (const [id, a, b, steps, toll, oneWay] of input.lanes) {
    const key = [a, b].sort().join("-");
    assert(Number.isInteger(id) && id > 0 && id <= 65535 && !ids.has(id), "lane identity");
    assert(!physical.has(key), "split reversible lane");
    ids.add(id);
    physical.add(key);
    assert.equal(steps, key === "EMa-ESa" ? 2 : 1, "lane cost");
    assert.equal(
      toll,
      Number(["EMa-ESa", "NCa-NMb", "NCl-NMc", "NOa-NTb"].includes(key)),
      "express toll",
    );
    assert.equal(
      oneWay,
      Number(toll === 1 || ["HBa-HYw", "HCa-HMw"].includes(key)),
      "lane direction",
    );
  }
  const used = new Set<number>();
  for (const [name, sites] of Object.entries(walks)) {
    const { origin, legs } = input.routes[name];
    const visited = [origin];
    let steps = 0,
      tolls = 0;
    for (const [lane, dir] of legs) {
      const row = input.lanes.find(([id]) => id === lane);
      assert(row, "unknown lane");
      used.add(lane);
      const [, a, b, cost, toll, oneWay] = row;
      assert(dir === 1 || (dir === -1 && !oneWay), "invalid direction");
      assert.equal(visited.at(-1), dir === 1 ? a : b, "disconnected route");
      visited.push(dir === 1 ? b : a);
      steps += cost;
      tolls += toll;
    }
    assert.deepEqual(visited, sites, "changed path");
    assert.equal(tolls, priced[name] ?? 0, "toll count");
    assert.deepEqual(
      expected.routes[name],
      { endpoint: sites.at(-1), steps, tolls, through: passes(visited) },
      "path evidence",
    );
  }
  assert.deepEqual(used, ids, "unused lane");
  checkPair(expected.routes.wheel.through, expected.routes.lever.through);
  assert.deepEqual(
    expected.services,
    {
      wheel: ["G", "M6", "depot", 0, 0],
      lever: ["G", "M6", "depot", 0, 0],
      second: ["L", "M5", "none", 1, 0],
      arrival: ["S", "M4", "switch", 0, 0],
      stairs: ["S", "B3", "switch", 0, 0],
      scale: ["S", "B3", "switch", 0, 0],
      paid: ["L", "B6", "none", 1, 0],
      holding: ["L", "B5", "none", 0, 0],
      depot: ["L", "C3", "flag", 0, 0],
      relay: ["L", "C3", "flag", 0, 0],
      tram: ["L", "M1", "flag", 0, 1],
      ride: ["L", "T1", "none", 0, 1],
      wait: ["S", "O3", "none", 0, 0],
      pearl: ["L", "T1", "none", 0, 0],
      quill: ["L", "M1", "flag", 0, 1],
      snip: ["S", "M1", "workshop", 0, 0],
      mallow: ["S", "M1", "workshop", 0, 0],
    },
    "endpoint service only",
  );
  // Trip four at high water. A pass still turns the closed Cinder sandbar.
  assert.deepEqual(
    expected.dry,
    { mask: 144, selected: ["EMa", "ETb"], open: ["EMa", null] },
    "closed departure",
  );
}

function estuary({ expected }: Packet) {
  // Pip and Tack use bits 0 and 1. Pearl only arrives and can pin an exit.
  const cases = [
    ["wheel", "hold", "none", 0, null, "EFc"],
    ["lever", "hold", "none", 1, null, "ESp"],
    ["lever", "hold", "keep", 1, 3, "EFc"],
    ["wheel", "hold", "set", 0, 3, "ESp"],
    ["lever", "second", "none", 3, null, "ESp"],
    ["lever", "set", "keep", 1, 2, "ESp"],
  ];
  assert.equal(expected.estuary.length, cases.length, "Estuary branches");
  for (const [i, row] of expected.estuary.entries()) {
    const { pip, tack, pearl, mask, winner, old, next, views } = row;
    assert.deepEqual([pip, tack, pearl, mask, winner, next], cases[i], "ratchet or winning pin");
    assert.equal(old, "EFc", "old departure");
    assert.deepEqual(views, Array(6).fill(next), "seat disagreement");
  }
}

function line({ expected }: Packet) {
  // Six-bit punches and endpoint occupants describe Bell and Fire separately.
  const cases = [
    ["stairs", "direct", [2, 4], [2, 4], "B", "HYw", "tie"],
    ["scale", "direct", [3, 4], [2, 4], "C", "HMw", "reversal"],
    ["stairs", "paid", [0, 4], [0, 4], "B", "HYw", "strain"],
    ["scale", "paid", [1, 4], [0, 4], "B", "HYw", "tie"],
    ["short", "direct", [2, 4], [2, 4], "B", "HYw", "tie"],
    ["long", "direct", [3, 4], [2, 4], "C", "HMw", "reversal"],
    ["leaving", "holding", [1, 0], [2, 0], "C", "HMw", "reversal"],
  ];
  assert.deepEqual(
    expected.line.map(({ pip, tack, punches, occupants, high, next, result }) => [
      pip,
      tack,
      punches,
      occupants,
      high,
      next,
      result,
    ]),
    cases,
    "punches and actual chute",
  );
}

function night({ input, expected }: Packet) {
  assert.equal(input.bitOrder, "MOBTCFYS", "bit order");
  assert.equal(input.frontOrder, "OMBSYTCF", "front order");
  assert.deepEqual(
    expected.night.map(({ snip, bid, winding, reserve, old, next, selected }) => [
      snip,
      bid,
      winding,
      reserve,
      old,
      next,
      selected,
    ]),
    [
      ["depot", "none", 0, 0, null, null, "NMb"],
      ["relay", "none", 16, 16, null, "NMb", "NMb"],
      ["relay", "keep", 16, 0, null, null, "NMb"],
      ["relay", "set-over-keep", 16, 0, null, null, "NSb"],
    ],
    "charge precedence",
  );
  // Front masks at trips 5..7, plus a separate all-bits predicate probe.
  const cases = [
    [5, 196, 0, [], 16],
    [6, 200, 16, ["tram"], 1],
    [7, 122, 1, [], 0],
    [6, 200, 255, [], 0],
  ];
  assert.equal(expected.power.length, cases.length, "power inventory");
  for (const [i, row] of expected.power.entries()) {
    const { contest, front, reserve, enabled, redundant, rides, fresh } = row;
    assert.deepEqual([contest, front, reserve, rides, fresh], cases[i], "old power expires");
    assert.equal(enabled, front | reserve, "effective departure");
    assert.equal(redundant, front & reserve, "lit reserve");
  }
}
function seals({ input, expected }: Packet) {
  assert.deepEqual(
    input.starts,
    {
      E: ["EMa", "EFb", "ETw", "ESb", "EYw", "EBb"],
      H: ["HBb", "HBp", "HCb", "HSc", "HYw", "HFd"],
      N: ["NOa", "NOl", "NMb", "NFd", "NFa", "NMa"],
    },
    "posted starts",
  );
  const rows = expected.seals;
  assert.deepEqual(
    rows.map((r) => [r.board, r.contest, r.rematch]),
    [
      ["E", 4, 0],
      ["H", 1, 0],
      ["N", 5, 0],
      ["E", 7, 0],
      ["N", 12, 0],
      ["E", 1, 1],
      ["H", 13, 2],
      ["N", 19, 5],
    ],
    "seal coverage",
  );
  for (const { board, contest, rematch, starts, maker, ring } of rows) {
    const original: string[] = input.starts[board];
    assert.deepEqual(
      starts,
      original.map((_, i) => original[(i + rematch) % 6]),
      "reverse starts",
    );
    assert.equal(maker, 1 + ((rematch + contest - 1) % 6), "actual maker");
    const offset = [-1, 1, -2, 2][Math.floor((contest - 1) / 6)];
    assert.deepEqual(
      ring,
      original.map((_, i) => 1 + ((maker - 1 + offset + i + 6) % 6)),
      "maker-relative seal",
    );
  }
}

function settlement({ input, expected }: Packet) {
  const start = input.ledger;
  const end = expected.ledger;
  assert.deepEqual(
    start,
    {
      orders: ["pip", "tack", "pearl", "quill", "snip", "mallow"],
      fares: [1, 1, 2, 1, 1, 1],
      scores: [0, 0, 0, 0, 0, 0],
      votes: ["G", "G", "L", "L", "S", "S"],
      cargo: { seat: 3, mark: "G" },
      base: "A",
      previous: { seat: 2, family: "B" },
      offers: [
        [5, "A"],
        [6, "B"],
      ],
      boomOverFarChannel: true,
      finishMask: 15,
    },
    "frozen fourth trip",
  );
  assert.deepEqual(end.reserved, [0, 0, 0, 1, 0, 0], "exact reservation");
  assert.deepEqual(end.debits, end.reserved, "pay once");
  assert.deepEqual(
    end.paid,
    start.fares.map((fare, i) => fare - end.debits[i]),
    "before income",
  );
  assert.deepEqual([end.totals, end.winner, end.plate], [[4, 2, 2], "G", "M1"], "old cargo");
  assert.deepEqual(
    end.offers,
    [
      [5, "A", "won"],
      [6, "B", "lost"],
    ],
    "losing offer retained",
  );
  assert.deepEqual(
    [end.played, end.result, end.pending],
    ["B", "C", { seat: 5, family: "A" }],
    "family precedence",
  );
  assert.equal(end.delta, 2, "signed maker score");
  assert.deepEqual(end.scores, [0, 0, 0, 2, 0, 0], "maker only");
  assert.deepEqual(end.fares, [2, 2, 3, 1, 1, 1], "finish income");
  // One ordered receipt per listed effect, including simultaneous events.
  assert.deepEqual(
    end.effects.map((e) => [e.tick, e.ordinal, e.effect, e.actor, e.cause, e.beneficiary]),
    [
      [900, 1, "debit", 4, "ESa-EMa", 4],
      [901, 1, "cargo", 3, "prior-G", 4],
      [901, 2, "consume", 2, "prior-B", 4],
      [901, 3, "flag", 4, "EMl", 4],
      [901, 4, "pending", 5, "fan-A", null],
      [901, 5, "lost", 6, "seal-5", 5],
      [3000, 1, "successor", null, "boom-over-far-channel", null],
      [3000, 2, "score", 4, "finish-15", 4],
      ...[1, 2, 3, 4].map((seat) => [3000, seat + 2, "fare", seat, "finish", seat]),
    ],
    "effect receipts",
  );
  assert.deepEqual(
    input.last,
    { contest: 12, length: 12, sender: 4, cargo: "S", votes: ["L", "L", "L", "S", "S", "L"] },
    "last ticket",
  );
  assert.deepEqual(
    expected.last,
    { tally: [0, 4, 4], decidedBy: 1, winner: "L", nextContest: null, forecast: null },
    "no later visit",
  );
}

function validate(packet: Packet) {
  assert.equal(packet.packet, "C3.v1");
  assert.equal(packet.owner, "Atlas");
  routes(packet);
  estuary(packet);
  line(packet);
  night(packet);
  seals(packet);
  settlement(packet);
}

const attacks: [string, string, (packet: Packet) => void][] = [
  [
    "reverse-tram",
    "invalid direction",
    (p) => {
      p.input.routes.tram.legs[0][1] = -1;
    },
  ],
  [
    "lane-overflow",
    "lane identity",
    (p) => {
      p.input.lanes[0][0] = 65536;
    },
  ],
  [
    "omit-pass",
    "path evidence",
    (p) => {
      p.expected.routes.lever.through = [];
    },
  ],
  [
    "end-as-pass",
    "path evidence",
    (p) => {
      p.expected.routes.arrival.through = [["EMs", 1, 2]];
    },
  ],
  [
    "pass-collects",
    "endpoint service only",
    (p) => {
      p.expected.services.depot[2] = "depot";
    },
  ],
  [
    "dry-crossing",
    "closed departure",
    (p) => {
      p.expected.dry.open[1] = "ETb";
    },
  ],
  [
    "two-turns",
    "ratchet or winning pin",
    (p) => {
      p.expected.estuary[4].next = "EFc";
    },
  ],
  [
    "split-view",
    "seat disagreement",
    (p) => {
      p.expected.estuary[1].views[5] = "EFc";
    },
  ],
  [
    "lose-punch",
    "punches and actual chute",
    (p) => {
      p.expected.line[1].punches = [2, 4];
    },
  ],
  [
    "weigh-holder",
    "punches and actual chute",
    (p) => {
      p.expected.line[6].punches = [3, 0];
    },
  ],
  [
    "ignore-keep",
    "charge precedence",
    (p) => {
      p.expected.night[2].reserve = 16;
    },
  ],
  [
    "bank-reserve",
    "old power expires",
    (p) => {
      p.expected.power[1].fresh = 17;
    },
  ],
  [
    "lose-high-bit",
    "effective departure",
    (p) => {
      p.expected.power[3].enabled = 127;
    },
  ],
  [
    "seat-one-seal",
    "maker-relative seal",
    (p) => {
      p.expected.seals[5].ring = [6, 1, 2, 3, 4, 5];
    },
  ],
  [
    "rotate-starts-forward",
    "reverse starts",
    (p) => {
      p.expected.seals[5].starts.unshift(p.expected.seals[5].starts.pop() as string);
    },
  ],
  [
    "double-toll",
    "pay once",
    (p) => {
      p.expected.ledger.debits[3] = 2;
    },
  ],
  [
    "erase-loser",
    "losing offer retained",
    (p) => {
      p.expected.ledger.offers.pop();
    },
  ],
  [
    "premature-override",
    "family precedence",
    (p) => {
      p.expected.ledger.played = "A";
    },
  ],
  [
    "double-receipt",
    "effect receipts",
    (p) => {
      p.expected.ledger.effects.push(p.expected.ledger.effects[0]);
    },
  ],
  [
    "transfer-credit",
    "effect receipts",
    (p) => {
      p.expected.ledger.effects[1].actor = 4;
    },
  ],
  [
    "promise-trip-13",
    "no later visit",
    (p) => {
      p.expected.last.nextContest = 13;
    },
  ],
];

test("C3 Atlas | independent paths, travel ledger, rematch and all refusals", () => {
  const url = new URL("./proposal.json", import.meta.url);
  if (!existsSync(url)) return checkPair(passes(wheel), []);
  const bytes = readFileSync(url, "utf8");
  assert(!bytes.includes("\r") && !bytes.startsWith("\uFEFF") && bytes.endsWith("\n"));
  const packet: Packet = JSON.parse(bytes);
  validate(packet);
  assert.deepEqual(
    packet.refusals,
    attacks.map(([name, reason]) => ({ case: name, reason })),
  );
  for (const [name, reason, mutate] of attacks) {
    const copy = structuredClone(packet);
    mutate(copy);
    assert.throws(() => validate(copy), new RegExp(reason), name);
  }
});
