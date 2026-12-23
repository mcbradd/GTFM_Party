import { courseHash, type RaceLayout } from "../../games/edition/raceLink";
import { preservesCourse } from "../../games/edition/savedCourse";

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
