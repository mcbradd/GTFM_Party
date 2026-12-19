import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import axes from "../../../../docs/production2/lock/axes.json" with { type: "json" };
import valid from "./observations.json" with { type: "json" };

const revision = "synthetic-r1";
type Inspect = (value: unknown, expectedRevision: string) => string[];

async function check(value: unknown, expected: string[] = []) {
  const { inspectQ03Observation }: { inspectQ03Observation: Inspect } = await import(
    "../../../../scripts/edition/cases/Q03.red/oracle.ts"
  );
  assert.deepEqual(inspectQ03Observation(value, revision), expected);
}

// A controlled, deliberately deficient witness. No filesystem fallback or missing module is a red.
async function causalControl(withoutSource: number, expected: string[]) {
  const activity = { ...valid.activity, withoutSource };
  if (process.env.Q03_MUTANT === "presentation-only") {
    const result = activity.aperture > 0 && activity.motionTick <= 60 ? [] : ["inactive"];
    assert.deepEqual(result, expected);
  } else {
    await check({ ...valid, activity }, expected);
  }
}
test("Q03 causal control accepts an actual transfer", () => causalControl(0, []));
test("Q03 causal control refuses a moving gate unchanged by upstream removal", () =>
  causalControl(valid.activity.aperture, ["causal-ablation"]));

function product(...axes: (string | number)[][]) {
  return axes.reduce<string[]>(
    (keys, axis) =>
      keys.flatMap((key) => axis.map((value) => (key ? `${key}/${value}` : String(value)))),
    [""],
  );
}

function inventory() {
  const sites = readFileSync(
    new URL("../../../../docs/production2/lock/sites.ndjson", import.meta.url),
    "utf8",
  )
    .trim()
    .split("\n")
    .map((row) => {
      const [id, , plate] = JSON.parse(row);
      return `${id}/${plate}`;
    });
  const cells = product(axes.plateId, axes.encounter, axes.supply);
  return {
    cells: cells.map((id) => ({ id, screened: 19 })),
    starts: product(cells, axes.variant),
    destinations: product(sites, axes.encounter, axes.supply, axes.variant),
    encounters: product(axes.plateId, axes.encounter),
    pairs: product(axes.plateId, ["12", "13", "21", "23", "31", "32"]),
    pins: product(
      axes.world,
      axes.variant,
      ["actual", "counter"],
      [
        "pin1",
        "pin2",
        "pin3",
        "pin4",
        "pin5",
        "pin6",
        "suggestion1",
        "suggestion2",
        "suggestion3",
        "other",
      ],
    ),
  };
}

test("Q03 planned fixture expansion counts each locked position independently of order", async () => {
  const plan = inventory();
  assert.deepEqual(
    Object.values(plan).map((items) => items.length),
    [432, 864, 3456, 144, 288, 320],
  );
  plan.starts.reverse();
  await check({ ...valid, plan });
  plan.cells[0].screened++;
  plan.cells[1].screened--;
  await check({ ...valid, plan }, ["screening"]);
});

for (const field of ["starts", "destinations", "encounters", "pairs", "pins"] as const) {
  test(`Q03 catches duplicate credit at constant length in ${field}`, async () => {
    const plan = inventory();
    plan[field][0] = plan[field][1];
    await check({ ...valid, plan }, [`plan-${field}`]);
  });
}

test("Q03 true destination with a different plate fails even if the kit matches", async () => {
  const plan = inventory();
  const index = plan.destinations.indexOf("EMl/M1/A/Gear/1");
  assert.ok(index >= 0);
  plan.destinations[index] = "EMl/M2/A/Gear/1";
  await check({ ...valid, plan }, ["plan-destinations"]);
});

test("Q03 accepts boundaries, a tie draw, optional copying and independent mastery", async () => {
  await check({
    ...valid,
    route: { ...valid.route, ticks: 1800 },
    opening: { ...valid.opening, history: [5, 5], draws: [2] },
    studio: { ...valid.studio, optedIn: true, copied: ["base", "print", "drum"] },
    job: { ...valid.job, masteryCondition: true, mastery: true },
  });
  for (const decisive of ["lift", null]) {
    await check({ ...valid, job: { ...valid.job, decisive, alternate: false, picture: "lift" } });
  }
});

test("Q03 refuses a malformed or mixed observation", async () => {
  for (const value of [
    null,
    {},
    { ...valid, job: null },
    { ...valid, plan: {} },
    { ...valid, route: { ...valid.route, ticks: "1320" } },
  ]) {
    await check(value, ["invalid-observation"]);
  }
  await check({ ...valid, revision: "synthetic-r2" }, ["revision"]);
});

type Section = Exclude<keyof typeof valid, "revision">;
const attacks: [Section, Record<string, unknown>, string][] = [
  ["custody", { finder: "SYNTHETIC-A" }, "alias"],
  ["custody", { fresh: false }, "exposed"],
  ["custody", { signed: false }, "unsigned"],
  ["custody", { deposits: 2 }, "deposit"],
  ["custody", { inspectedAt: 3 }, "early-review"],
  ...["test-path", "image-title", "comparison", "hint", "save", "source"].map(
    (leak): [Section, Record<string, unknown>, string] => [
      "custody",
      { access: [...valid.custody.access, leak] },
      "projection",
    ],
  ),
  ["opening", { selected: 1 }, "selection"],
  ["opening", { draws: [2] }, "selection"],
  ["opening", { history: [5, 5] }, "selection"],
  ["opening", { retry: "M1/A/Leaf/1" }, "sibling"],
  ["opening", { restored: "M1/A/Gear/2" }, "restore"],
  ["opening", { plans: ["current", "current"] }, "variant"],
  ["opening", { fallbacks: 11 }, "fallback"],
  ["opening", { broken: 1 }, "broken-start"],
  ["activity", { motionTick: 61 }, "motion"],
  [
    "activity",
    {
      changes: [
        [120, "current", "wheel"],
        [241, "wheel", "gate"],
      ],
    },
    "linked-change",
  ],
  [
    "activity",
    {
      changes: [
        [120, "current", "wheel"],
        [240, "wind", "gate"],
      ],
    },
    "linked-change",
  ],
  ["activity", { usefulTick: 601 }, "opportunity"],
  ["activity", { renewedTick: 3599 }, "renewal"],
  ["activity", { changedLoad: 18 }, "intervention"],
  ["activity", { paintedDirection: -1 }, "mirrored-intake"],
  ["activity", { feed: 9 }, "wrong-patch"],
  ["route", { fixedBeforeMake: ["entrance"] }, "gates"],
  ["route", { ticks: 1319 }, "road-time"],
  ["route", { ticks: 1801 }, "road-time"],
  ["route", { stamps: 1 }, "assistance"],
  ["route", { clearanceMm: [100, 99, 109, 105] }, "sweep"],
  ["route", { paths: ["road", "lift", "lift"] }, "routes"],
  ["challenge", { substitutes: 9 }, "challenge-count"],
  ["challenge", { nearMisses: 9 }, "challenge-count"],
  ["challenge", { matchedMissTransfer: 1 }, "substitution"],
  ["challenge", { unrelatedTransfer: 0 }, "substitution"],
  ...Object.keys(valid.challenge.winsByWorldMask).map(
    (strategy): [Section, Record<string, unknown>, string] => [
      "challenge",
      { winsByWorldMask: { ...valid.challenge.winsByWorldMask, [strategy]: 255 } },
      "universal",
    ],
  ),
  ["job", { methods: ["lift", "tow", "tow"] }, "methods"],
  ["job", { wrongTakes: [false, true, false] }, "misses"],
  ["job", { substitution: "lift" }, "fresh-method"],
  ["job", { contact: 8 }, "original"],
  ["job", { holdTicks: 119 }, "hold"],
  ["job", { orderedTicks: [120, 120, 122] }, "event-order"],
  ["job", { orderedTicks: [121, 120, 122] }, "event-order"],
  ["job", { retryCounters: [1, 0] }, "retry"],
  ["job", { retried: "setup-b" }, "retry"],
  ["job", { decisive: "lift", picture: "lift" }, "alternate"],
  ["job", { decisive: null, picture: "lift" }, "alternate"],
  [
    "job",
    { decisive: null, alternate: false, firstCredit: false, picture: "lift" },
    "first-credit",
  ],
  ["job", { picture: "release" }, "picture"],
  ["job", { mastery: true }, "mastery"],
  ["studio", { pins: 5 }, "studio-budget"],
  ["studio", { slots: 11 }, "studio-budget"],
  ["studio", { edits: 25 }, "studio-budget"],
  ["studio", { freshStamps: 2 }, "studio-budget"],
  ["studio", { step: [20, 22] }, "step"],
  ["studio", { reset: ["base"] }, "composition"],
  ["studio", { refusedSave: ["base", "drum"] }, "composition"],
  ["studio", { copied: ["base", "print", "drum"] }, "optional-pin"],
];
for (const [section, patch, reason] of attacks) {
  test(`Q03 ${section} rejects ${JSON.stringify(patch)} for ${reason}`, () =>
    check({ ...valid, [section]: { ...valid[section], ...patch } }, [reason]));
}
