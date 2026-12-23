import { rangeFor } from "./random";
import type { generateTerrain } from "./terrain";

// Preserve module initialization order.

import { bank } from "./river";
import { coursePiece } from "./words";

// Preserve module initialization order.

import { courseHash, type RaceLayout } from "./raceLink";

function onBank(name: string, x: number, y = bank): RaceLayout[2][number] {
  const piece = coursePiece(name);
  if (!piece) throw Error("Unknown bank prop " + name);
  return [name, x, y - piece.h / 2];
}

// The same seed must admit the same layout on any maker turn. Keep the
// device and cargo clear of the spawn and the parcel before the first
// obstacle. The maker uses the ordinary placement and switch rules.
export function cpuCourse(terrain: ReturnType<typeof generateTerrain>) {
  const { seed, near, far, start } = terrain;
  const draw = rangeFor(seed, 10);
  const land = terrain.landscape;
  if (land) {
    // A level approach in front of the grid, and another just before the
    // flag. No required item can lose its support when a building burns.
    const task = draw(0, 3);
    const bell = task === 0 || task === 1;
    const { x, width, y } = land.start;
    const beforeDrop = draw(start.x + 115, x + width - 40);
    // Keep half a unit clear of the convex hull at replay precision.
    const pieces: RaceLayout[2] = bell
      ? [onBank("fixed tiny triggered bell", beforeDrop, y - 0.5)]
      : [];
    const parcel: RaceLayout[1] =
      task === 0
        ? null
        : task === 2
          ? [beforeDrop, y - draw(28, 52)]
          : [land.finish.x + draw(80, 150), land.finish.y - (task === 3 ? 86 : 34)];
    const briefing = [
      "Ring the bell before leaving the starting platform.",
      "Ring the bell, then collect the parcel on the final platform.",
      "Grab the parcel before leaving the starting platform.",
      "Jump for the parcel on the final platform.",
    ][task];
    return course(briefing, parcel, pieces, bell);
  }
  const task = draw(0, 4);
  const quay = draw(start.x + 82, near - 64);
  const landing = Math.min(...terrain.path!.solids.map((p) => p.x), terrain.path!.creek.left);
  const parcelX = draw(far + 64, Math.min(far + 154, landing - 38));
  function course(
    briefing: string,
    parcel: RaceLayout[1],
    pieces: RaceLayout[2],
    switches = false,
  ) {
    return { hash: courseHash([seed, parcel, pieces], switches, 0, terrain.generation), briefing };
  }
  switch (task) {
    case 0:
      return course(
        "Cross the river and collect the parcel on the quay.",
        [parcelX, bank - draw(27, 40)],
        [],
      );
    case 1:
      return course(
        "Ring the bell with E, Enter or gamepad X before the flag.",
        null,
        [onBank("fixed tiny triggered bell", quay)],
        true,
      );
    case 2:
      return course("Dodge the dragon over the river.", null, [
        ["left dragon", draw(near + 80, far - 35), bank - draw(49, 74)],
      ]);
    case 3:
      return course("Jump for the parcel above the crate, then reach the flag.", 0, [
        onBank("fixed tiny crate", quay),
      ]);
    default:
      return course(
        "Collect the parcel on the far bank before the flag.",
        [parcelX, bank - draw(42, 55)],
        [onBank("fixed tiny crate", quay)],
      );
  }
}
