import { canonical, fingerprint, snapshot } from "../contracts/bytes.ts";
import { drawWord } from "../contracts/c1.ts";
import { type Opening, readOpening } from "../contracts/c3.ts";
import { hash, u32 } from "../contracts/validation.ts";
import { phaseTicks } from "../online/admission.ts";
import type { Board, Family } from "./estuary.ts";
import type { settle } from "./settle.ts";

type Pair = 1 | 2;
type Journey = ReturnType<typeof settle>;
// Only the installed, screened pack supplies these digests. They are never
// accepted from an order or substituted from a replay packet.
export type Catalogue = readonly { seed: number; digest: string }[];
export type Build = (pair: Pair) => Promise<unknown>;
export type Receipt = {
  revision: string;
  key: string;
  chosen: Pair;
  digest: string;
  preferred: Pair;
  fallback: "construction" | "mismatch" | null;
  draw: { index: number; word: number } | null;
};
export type Field = { receipt: Receipt; scene: Opening; templateDigest?: string };
export type GaugeSample = {
  revision: string;
  step: number;
  digest: string;
  target: string;
  value: number | null;
};
const other = (n: Pair): Pair => (n === 1 ? 2 : 1);

export async function stage(
  board: Board,
  trip: Journey,
  revision: string,
  catalogue: Catalogue,
  build: Build,
  expected?: Receipt,
  withoutStock?: (opening: Opening) => Opening,
): Promise<Field> {
  const exact = expected === undefined ? undefined : (snapshot(expected) as Receipt);
  const pair = snapshot(catalogue) as Catalogue;
  if (
    !Array.isArray(pair) ||
    pair.length !== 2 ||
    pair[0].seed === pair[1].seed ||
    pair[0].digest === pair[1].digest
  )
    throw Error("Two distinct starts required");
  for (const candidate of pair) {
    u32(candidate.seed, "opening seed");
    hash(candidate.digest, "opening digest");
  }
  const { landing, played, supply, orders, maker } = trip;
  const site = orders[maker].quote.endpoint;
  const key = landing.plate + played + supply.winner;
  const last = board.recent[key];
  const index = board.atlasDraws;
  const draw = last ? null : { index, word: await drawWord(board.seed, "atlas", index) };
  const preferred = last ? other(last) : draw && draw.word & 1 ? 2 : 1;
  async function attempt(
    chosen: Pair,
    fallback: Receipt["fallback"],
  ): Promise<Field | "construction" | "mismatch"> {
    const { seed, digest } = pair[chosen - 1];
    const receipt: Receipt = { key, revision, preferred, chosen, digest, draw, fallback };
    if (exact && !withoutStock && canonical(exact) !== canonical(receipt))
      throw Error("Different opening receipt");
    let scene: Opening;
    try {
      scene = readOpening(snapshot(await build(chosen)));
    } catch {
      return "construction";
    }
    if (
      scene.board !== 1 ||
      scene.world !== landing.district ||
      scene.site !== site ||
      scene.plate !== landing.plate ||
      scene.encounter !== played ||
      scene.kit !== supply.winner ||
      scene.pair !== chosen ||
      scene.seed !== seed ||
      scene.edits.length !== 0 ||
      !scene.gates.every((g) => g[3]) ||
      (scene.gates[0][1] === scene.gates[1][1] && scene.gates[0][2] === scene.gates[1][2]) ||
      scene.road.ticks < 22 * 60 ||
      scene.road.ticks > 30 * 60 ||
      (await fingerprint(scene)) !== digest
    )
      return "mismatch";
    if (!withoutStock) return { receipt, scene };
    // Validate the complete installed template first. The actual opening
    // committed by the six peers must contain only the remaining stock.
    const live = readOpening(withoutStock(scene));
    receipt.digest = await fingerprint(live);
    if (exact && canonical(exact) !== canonical(receipt)) throw Error("Different opening receipt");
    return { receipt, scene: live, templateDigest: digest };
  }
  // An exact join always reconstructs ONE scene. Only an uncommitted
  // authority may try the sibling, without a second Atlas draw.
  if (exact !== undefined) {
    if (!exact || ![null, "construction", "mismatch"].includes(exact.fallback))
      throw Error("Opening receipt");
    const replay = await attempt(
      exact.fallback === null ? preferred : other(preferred),
      exact.fallback,
    );
    if (typeof replay === "string") throw Error("Committed opening unavailable");
    return replay;
  }
  let result = await attempt(preferred, null);
  if (typeof result === "string") result = await attempt(other(preferred), result);
  if (typeof result === "string") throw Error("No usable qualified start");
  return result;
}

const activeNext: Record<Family, Family> = { A: "B", B: "C", C: "A" };
const idleNext: Record<Family, Family> = { A: "C", B: "A", C: "B" };

// The Run owner supplies exactly one reading per committed step. The
// middle band retains the *previous step*, not the opening value.
export type Reading = { sample: GaugeSample; active: boolean; prior: boolean; base: Family };
export function advanceGauge(
  field: Field,
  previous: Reading | undefined,
  sample: GaugeSample,
): Reading {
  const step = previous ? previous.sample.step + 1 : 0;
  const { scene, receipt } = field;
  const gauge = scene.gauge;
  if (
    !sample ||
    Object.keys(sample).length !== 5 ||
    step >= phaseTicks.run ||
    sample.revision !== receipt.revision ||
    sample.step !== step ||
    sample.digest !== receipt.digest ||
    sample.target !== gauge.target ||
    (sample.value !== null &&
      (!Number.isInteger(sample.value) || sample.value < -2147483648 || sample.value > 2147483647))
  )
    throw Error("Invalid final field observation");
  const { value } = sample;
  const prior = previous?.active ?? gauge.initial >= gauge.on;
  const active =
    value === null ? gauge.missing === "active" : value >= gauge.on || (value > gauge.off && prior);
  const base = active ? activeNext[scene.encounter] : idleNext[scene.encounter];
  return { sample, active, prior, base };
}

export function observe(
  field: Field,
  trip: Journey,
  ticks: readonly (number | null)[],
  reading: Reading,
  sample: GaugeSample,
  final: boolean,
) {
  const step = ticks.includes(null) ? phaseTicks.run - 1 : Math.max(...(ticks as number[]));
  if (sample.step !== step || canonical(sample) !== canonical(reading.sample))
    throw Error("Uncommitted gauge");
  const {
    scene: { gauge },
    receipt,
  } = field;
  const { base } = reading;
  const pending = trip.workshops[trip.landing.district];
  const next = final ? null : pending ? (["A", "B", "C"] as const)[pending.receiver - 1] : base;
  return { ...reading, gauge, played: trip.played, next, receipt };
}
