import { courseHash, type RaceLayout } from "./raceLink";

// Use the same public phrases, placement limits and objectives as a human maker.
// A numeric marker points to a piece in placement order.
const courses: { briefing: string; layout: RaceLayout; switches?: boolean }[] = [
  {
    briefing: "Run left. Jump over the mud and grab the pizza for a sprint.",
    layout: [
      [884, 294],
      [135, 266],
      null,
      [
        ["muddy racetrack", 500, 311],
        ["pizza", 555, 193],
      ],
    ],
  },
  {
    briefing: "Start or stop the belt with E, Enter or gamepad X before the flag.",
    switches: true,
    layout: [[135, 294], [884, 266], null, [["triggered conveying fixed plank", 500, 312]]],
  },
  {
    briefing: "Chase the flag on the dragon. Everyone can tag it.",
    layout: [
      [135, 294],
      1,
      null,
      [
        ["boardwalk", 500, 311],
        ["left dragon", 620, 269],
      ],
    ],
  },
  {
    briefing: "Jump for the parcel above the crate, then reach the flag.",
    layout: [
      [135, 294],
      [884, 266],
      1,
      [
        ["fixed plank", 500, 312],
        ["fixed tiny crate", 505, 279],
      ],
    ],
  },
  {
    briefing: "Pass the flag, collect the parcel on the far bank, then race back left.",
    layout: [[135, 294], [425, 266], [835, 286], [["boardwalk", 500, 311]]],
  },
];

export function cpuCourse(maker: number, rematches: number) {
  const course = courses[(maker - 1 + rematches + courses.length) % courses.length];
  return { hash: courseHash(course.layout, course.switches), briefing: course.briefing };
}
