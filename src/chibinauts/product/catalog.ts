import { courseHash, type RaceLayout } from "../../games/edition/raceLink";
import { bank } from "../../games/edition/river";
import { preservesCourse, validCourse } from "../../games/edition/savedCourse";
import { coursePiece, creationWords, levelWords } from "../../games/edition/words";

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

// These six authored layouts are the generation 7 Chibinauts assignments from
// 0dc15b99 (catalog.ts and cpuCourses.ts). Their bank heights and objectives
// must not follow changes to generated Race or to today's item dimensions.
type Template = {
  title: string;
  briefing: string;
  parcel: RaceLayout[1];
  pieces: RaceLayout[2];
  bell?: boolean;
};
const templates: Template[] = [
  {
    title: "Flag run",
    briefing: "Cross the river, climb the mill and reach the flag.",
    parcel: null,
    pieces: [],
  },
  {
    title: "Quay parcel",
    briefing: "Cross the river and collect the parcel on the quay.",
    parcel: [805, 290],
    pieces: [],
  },
  {
    title: "Bell signal",
    briefing: "Ring the bell with E, Enter or gamepad X before the flag.",
    parcel: null,
    pieces: [["fixed tiny triggered bell", 228, 306.8]],
    bell: true,
  },
  {
    title: "Dragon crossing",
    briefing: "Dodge the dragon over the river.",
    parcel: null,
    pieces: [["left dragon", 620, 269]],
  },
  {
    title: "High parcel",
    briefing: "Jump for the parcel above the crate, then reach the flag.",
    parcel: 0,
    pieces: [["fixed tiny crate", 250, 300.75]],
  },
  {
    title: "Far-bank parcel",
    briefing: "Collect the parcel on the far bank before the flag.",
    parcel: [728, 268],
    pieces: [["fixed tiny crate", 242, 300.75]],
  },
];

export function challenge(station: number, variant: number) {
  if (!Number.isInteger(station) || !settlements[station] || !Number.isInteger(variant)) return;
  const task = templates[variant];
  if (!task) return;
  const seed = (station * 19 + 1) * 6 + variant;
  const hash = courseHash([seed, task.parcel, task.pieces], task.bell, 0, 7);
  return { id: `${station}.${variant}`, hash, briefing: task.briefing, title: task.title };
}

export function commissions(station: number) {
  return templates.flatMap((_, variant) => challenge(station, variant) ?? []);
}

// This only validates the opening. The Studio finish callback owns delivery.
export function verifiesCommission(actual: string, station: number, variant: number) {
  const task = challenge(station, variant);
  return (
    !!task &&
    typeof actual === "string" &&
    actual.startsWith("#race=7.") &&
    preservesCourse(actual, task.hash)
  );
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
  const claims = levelWords();
  for (const [index, piece] of value.pieces.entries()) {
    if (typeof piece?.phrase !== "string" || piece.phrase.length > 128) continue;
    const idea = coursePiece(piece.phrase);
    if (!idea || idea.placementGroup) continue;
    const x = 185 + 100 * (index % 2);
    const y = bank - idea.h / 2 - 8 - 104 * Math.floor(index / 2);
    const row: RaceLayout[2][number] = [idea.name, x, y];
    // Studio reclaims all opening words for seat zero after validating geometry.
    if (
      validCourse(courseHash([profile, null, [...pieces, row]], false, 0, 7)) &&
      claims.claim(0, creationWords(idea))
    )
      pieces.push(row);
  }
  if (value.pieces.length && !pieces.length) return;
  return {
    hash: courseHash([profile, null, pieces], false, 0, 7),
    migrated: pieces.length,
    original: value.pieces.length,
  };
}

export function trialPhrase(phrase: string) {
  const idea = coursePiece(phrase);
  if (!idea || idea.placementGroup || !levelWords().claim(0, creationWords(idea))) return "";
  // Preserve the original trial spot when it fits. A broad piece such as
  // the log needs more space to clear the shared spawn on the same bank.
  for (const x of [220, 265]) {
    const trial = courseHash([6, null, [[idea.name, x, bank - idea.h / 2 - 6]]], false, 0, 7);
    if (validCourse(trial)) return trial;
  }
  return "";
}
