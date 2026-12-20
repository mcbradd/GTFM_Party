import { bank } from "./river";
import { coursePiece } from "./words";
import { courseHash, type RaceLayout } from "./raceLink";

function onBank(name: string, x: number): RaceLayout[2][number] {
  const piece = coursePiece(name);
  if (!piece) throw Error("Unknown bank prop " + name);
  return [name, x, bank - piece.h / 2];
}

// Use the same public phrases, placement limits and objectives as a human maker.
// A numeric marker points to a piece in placement order.
const courses: { briefing: string; layout: [RaceLayout[1], RaceLayout[2]]; switches?: boolean }[] =
  [
    {
      briefing: "Grab pizza on the far bank for a sprint.",
      layout: [null, [onBank("pizza", 725)]],
    },
    {
      briefing: "Ring the bell with E, Enter or gamepad X before the flag.",
      switches: true,
      layout: [null, [onBank("fixed tiny triggered bell", 228)]],
    },
    {
      briefing: "Dodge the dragon over the river.",
      layout: [null, [["left dragon", 620, 269]]],
    },
    {
      briefing: "Jump for the parcel above the crate, then reach the flag.",
      layout: [0, [onBank("fixed tiny crate", 250)]],
    },
    {
      briefing: "Collect the parcel on the far bank before the flag.",
      layout: [[728, 268], [onBank("fixed tiny crate", 242)]],
    },
  ];

export function cpuCourse(maker: number, rematches: number, seed = maker) {
  const course = courses[(maker - 1 + rematches + courses.length) % courses.length];
  return {
    hash: courseHash([seed, ...course.layout], course.switches),
    briefing: course.briefing,
  };
}
