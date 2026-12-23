import { isDeepStrictEqual } from "node:util";
import { phaseTicks } from "../../src/games/edition/online/admission.ts";

// G28a fixes the requested comparisons only. Plate codes refer to content.md,
// not to available geometry. G29 still has to demonstrate distinct obstacle
// orders, legal responses and the actual shared state from fresh replays.
export type StrategySample = "G3" | "Q07" | "Quick-pilot" | "Quick-full";
const wagers = [
  ["M1-A", "wheel-beam"],
  ["F5-A", "second-lamp"],
  ["O1-A", "forager-lure"],
  ["B1-A", "dampen-drip"],
  ["T1-A", "dilute-brine"],
  ["C1-A", "divert-cup"],
  ["Y1-A", "insulating-screen"],
  ["S1-A", "cushion-impact"],
] as const;

const seats = [0, 1, 2, 3, 4, 5];
const supplies = ["Gear", "Leaf", "Sail"];
const samples = ["G3", "Q07", "Quick-pilot", "Quick-full"];
const historicalArms = [
  ["go", "road"],
  ["edit", "road"],
  ["edit", "adaptive"],
  ["go", "adaptive"],
  ["remove-edit", "adaptive"],
  ["wait", "adaptive"],
] as const;
const quickArms = ["go", "wait", "stock", "terrain", "remove-stock", "remove-terrain"].flatMap(
  (make) => ["direct", "adaptive", "favorite"].map((run) => [make, run] as const),
);

function* starts(sample: StrategySample, quick: boolean) {
  const limit = sample === "G3" || sample === "Quick-pilot" ? 2 : wagers.length;
  // Independent draw slots for the fresh repeat, even on the two pilot lands.
  let seed = (samples.indexOf(sample) + 1) * 1000;
  for (const [plate, wager] of wagers.slice(0, limit)) {
    const land = plate[0];
    for (const index of seats) {
      // Quick requests the six separate A plates, never six reskins of M1.
      const opening = quick ? `${land}${index + 1}-A` : plate;
      yield {
        land,
        opening,
        seed: seed++,
        supply: quick ? null : supplies[Math.floor(index / 2)],
        variant: quick ? null : index % 2,
        intervention: quick ? `terrain/${opening}` : wager,
      };
    }
  }
}

function* assignments(quick: boolean) {
  // Authority still makes in seat order 0..5. Rotate actors through those
  // seats. Only the focal maker changes strategy within a paired rotation.
  for (const offset of quick ? seats : [0]) {
    for (const maker of quick ? seats : [5]) {
      const rivals = ["responsive", "deny", "recover", "direct", "adaptive"].map((policy, i) => ({
        // Move the responsive policy through all five rival seats as well.
        seat: (maker + 1 + ((i + offset) % 5)) % 6,
        policy,
        alternatives: ["deny", "recover", "road"],
      }));
      yield {
        offset,
        maker,
        rivals,
        makerOrder: quick ? [...seats] : [5],
        actorsBySeat: seats.map((seat) => (seat + offset) % 6),
      };
    }
  }
}

function* experiments(sample: StrategySample) {
  if (!samples.includes(sample)) throw Error("Unknown strategy sample");
  const quick = sample === "Quick-pilot" || sample === "Quick-full";
  const arms = quick ? quickArms : historicalArms;
  for (const start of starts(sample, quick)) {
    for (const stagedMargin of [1, -1]) {
      for (const assignment of assignments(quick)) {
        const state = {
          ...start,
          ...assignment,
          // Final maker window for G3/Q07, opening totals for Quick.
          // Staged data cannot establish a reachable winner.
          stagedMargin,
          stagedPoints: seats.map((seat) => {
            if (seat === assignment.maker) return 2 + stagedMargin;
            return seat === assignment.rivals[0].seat ? 2 : 0;
          }),
          resources: { makeEdits: 6, runPrintsPerSeat: 3, lastRunTick: phaseTicks.run - 1 },
          stock: quick ? "spring" : null,
          favorite: quick ? "spring" : null,
        };
        const setup = [
          sample,
          start.opening,
          start.supply ?? "quick",
          start.variant ?? 0,
          stagedMargin,
          assignment.offset,
          assignment.maker,
        ].join("/");
        for (const rival of ["restore", "first-ride"]) {
          const pair = `${setup}/${rival}`;
          for (const [make, run] of arms) {
            const remove = make.startsWith("remove-") ? make.slice(7) : null;
            // Wait resets every observer. Deletion keeps the edited Proof
            // history, so it can never be counted as an unedited wait.
            const history = make === "go" ? "none" : make === "wait" ? "clean" : "edited";
            yield {
              id: `${pair}/${make}/${run}`,
              setup,
              pair,
              state,
              rival,
              make,
              run,
              remove,
              history,
              preparationTicks: make === "go" ? 0 : phaseTicks.make,
            };
          }
        }
      }
    }
  }
}

export function strategyPlan(sample: StrategySample) {
  return [...experiments(sample)];
}

export type StrategyCase = ReturnType<typeof strategyPlan>[number];

// As with C01's unit inventory, an imported plan cannot choose its own
// denominator. Accept reordered rows but check every field against a fresh draw.
export function verifyStrategyPlan(sample: StrategySample, rows: readonly StrategyCase[]) {
  const pending = new Map<string, StrategyCase>();
  for (const row of rows) {
    if (pending.has(row.id)) throw Error(`Duplicate experiment ${row.id}`);
    pending.set(row.id, row);
  }
  const byLand: Record<string, Record<string, number>> = {};
  let policies = 0,
    removals = 0,
    waits = 0;
  for (const expected of experiments(sample)) {
    const row = pending.get(expected.id);
    if (!row) throw Error(`Missing experiment ${expected.id}`);
    if (!isDeepStrictEqual(row, expected)) throw Error(`Changed experiment ${expected.id}`);
    pending.delete(row.id);
    byLand[row.state.land] ??= {};
    const counts = byLand[row.state.land];
    const arm = `${row.make}/${row.run}`;
    counts[arm] = (counts[arm] ?? 0) + 1;
    if (row.remove) removals++;
    else if (row.make === "wait") waits++;
    else policies++;
  }
  if (pending.size) throw Error(`Unexpected experiment ${pending.keys().next().value}`);
  const unit = sample === "G3" || sample === "Q07" ? "window" : "rotation";
  return { sample, unit, policies, removals, waits, byLand, played: 0 };
}
