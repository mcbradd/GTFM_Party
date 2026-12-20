import { courseHash, type RaceLayout } from "./raceLink";

// Use the same public phrases, placement limits and objectives as a human maker.
// A numeric marker points to a piece in placement order.
const courses: { briefing: string; layout: [RaceLayout[1], RaceLayout[2]]; switches?: boolean }[] =
  [
    {
      briefing: "Jump for pizza over the river for a sprint.",
      layout: [null, [["pizza", 555, 193]]],
    },
    {
      briefing: "Ring the bell with E, Enter or gamepad X before the flag.",
      switches: true,
      layout: [null, [["fixed tiny triggered bell", 191, 246]]],
    },
    {
      briefing: "Dodge the dragon over the river.",
      layout: [null, [["left dragon", 620, 269]]],
    },
    {
      briefing: "Jump for the parcel above the crate, then reach the flag.",
      layout: [0, [["fixed tiny crate", 505, 279]]],
    },
    {
      briefing: "Collect the parcel on the far bank before the flag.",
      layout: [[728, 268], [["fixed tiny crate", 500, 279]]],
    },
  ];

export function cpuCourse(maker: number, rematches: number, seed = maker) {
  const course = courses[(maker - 1 + rematches + courses.length) % courses.length];
  return {
    hash: courseHash([seed, ...course.layout], course.switches),
    briefing: course.briefing,
  };
}
