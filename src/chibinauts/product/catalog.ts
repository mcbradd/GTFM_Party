import { cpuCourse } from "../../games/edition/cpuCourses";
import { courseHash, type RaceLayout } from "../../games/edition/raceLink";
import { bank } from "../../games/edition/river";
import { preservesCourse, validCourse } from "../../games/edition/savedCourse";
import { coursePiece } from "../../games/edition/words";

export const settlements = [
  "Millwater",
  "Updraft Orchard",
  "Bell Cavern",
  "Brine Market",
  "Cinder Works",
  "Lantern Fen",
  "Lodestone Yard",
  "Snowglass Pass",
];

const challenges = [
  "Flag run",
  "Quay parcel",
  "Bell signal",
  "Dragon crossing",
  "High parcel",
  "Far-bank parcel",
];

export function challenge(station: number, variant: number) {
  if (!settlements[station] || !challenges[variant]) return;
  const seed = (station * 19 + 1) * 6 + variant;
  const { hash, briefing } = variant
    ? cpuCourse(variant, 0, seed)
    : {
        hash: courseHash([seed, null, []]),
        briefing: "Cross the river, climb the mill and reach the flag.",
      };
  return { id: `${station}.${variant}`, hash, briefing, title: challenges[variant] };
}

export const commissions = (station: number) =>
  challenges.map((_, variant) => challenge(station, variant)!);

export function verifiesCommission(actual: string, station: number, variant: number) {
  const task = challenge(station, variant);
  return !!task && preservesCourse(actual, task.hash);
}

export function importedCourse(value: unknown) {
  if (
    !value ||
    typeof value !== "object" ||
    !("seed" in value) ||
    !Number.isSafeInteger(value.seed) ||
    !("variant" in value) ||
    typeof value.variant !== "number" ||
    !Number.isInteger(value.variant) ||
    value.variant < 0 ||
    value.variant > 5 ||
    !("pieces" in value) ||
    !Array.isArray(value.pieces) ||
    value.pieces.length > 6
  )
    return;
  const originalSeed = Number(value.seed);
  const profile = (((originalSeed % 65536) + 65536) % 65536) * 6 + value.variant;
  const pieces: RaceLayout[2] = [];
  for (const [index, piece] of value.pieces.entries()) {
    if (typeof piece?.phrase !== "string" || piece.phrase.length > 128) continue;
    const idea = coursePiece(piece.phrase);
    if (!idea) continue;
    const x = 185 + 100 * (index % 2);
    const y = bank - idea.h / 2 - 8 - 104 * Math.floor(index / 2);
    const candidate = [...pieces, [idea.name, x, y]] as RaceLayout[2];
    if (validCourse(courseHash([profile, null, candidate])))
      pieces.push(candidate[candidate.length - 1]);
  }
  return {
    hash: courseHash([profile, null, pieces]),
    migrated: pieces.length,
    original: value.pieces.length,
  };
}

export function trialPhrase(phrase: string) {
  const hash = challenge(0, 0)!.hash;
  const idea = coursePiece(phrase);
  if (!idea) return hash;
  const trial = courseHash([6, null, [[idea.name, 220, bank - idea.h / 2 - 6]]]);
  return validCourse(trial) ? trial : hash;
}
