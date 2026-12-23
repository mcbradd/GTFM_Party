import { phaseTicks } from "../online/admission.ts";
import type { Stamp } from "./edit.ts";
import type { FerryPrint } from "./opening.ts";

type Frame = { ticks: readonly (number | null)[]; edits: readonly FerryPrint[] };
type Idea = Readonly<{
  id: number;
  phase: "make" | "run";
  owner: number;
  phrase: string;
  stamp: Readonly<Stamp>;
  cause: string;
}>;

// Only read the accepted layout from ferryRun. Pin Ferry reserves IDs 10–15
// for Make, then three per runner, including spent slots after Lift.
function ideaFor(maker: number, { body: { id }, stamp: { phrase, x, y, turn } }: FerryPrint): Idea {
  return Object.freeze({
    id,
    phase: id < 16 ? "make" : "run",
    owner: id < 16 ? maker : Math.floor((id - 16) / 3),
    phrase,
    stamp: Object.freeze({ phrase, x, y, turn }),
    cause: "Land on top to launch upward.",
  });
}

export function quickObserver(viewer: number | null, maker: number) {
  const seat = (n: number) => Number.isInteger(n) && n >= 0 && n < 6;
  if (!seat(maker) || (viewer !== null && !seat(viewer)))
    throw new RangeError("Invalid observer seat");
  let active = false;
  let follow: number | null = null;
  let targets: number[] = [];
  let ideas: Idea[] = [];
  let inspected: Idea | null = null;
  let pinned: Idea | null = null;
  return {
    update({ ticks, edits }: Frame) {
      active =
        ticks.length === 6 &&
        Array.from(ticks).every(
          (t) => t === null || (Number.isInteger(t) && t >= 0 && t < phaseTicks.run),
        ) &&
        (viewer === null || ticks[viewer] !== null);
      targets = active ? ticks.flatMap((tick, seat) => (tick === null ? [seat] : [])) : [];
      if (follow === null || !targets.includes(follow)) follow = targets[0] ?? null;
      ideas = active ? edits.map((edit) => ideaFor(maker, edit)) : [];
      inspected = ideas.find((i) => i.id === inspected?.id) ?? null;
    },
    read: () => ({ active, follow, targets: [...targets], ideas: [...ideas], inspected, pinned }),
    follow(seat: number) {
      if (!targets.includes(seat)) return false;
      follow = seat;
      return true;
    },
    inspect(id: number) {
      inspected = ideas.find((i) => i.id === id) ?? null;
      return !!inspected;
    },
    pin() {
      if (!inspected || inspected.owner === viewer) return false;
      pinned = inspected;
      return true;
    },
    recap: () => pinned,
  };
}
