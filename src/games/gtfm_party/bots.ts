import { defaults, maps } from "./maps.ts";
import { path, step } from "./physics.ts";
import type { Action, Dir, State } from "./types.ts";
import { classes } from "./words.ts";

const width = 13;
const entrances = [0, 12, 78, 90, 6, 84];
const courses = [
  ["rock", "mud", "spring"],
  ["fire", "tree", "ice", "spring"],
  ["frozen rock", "crate", "spike", "star", "sticky tree"],
  ["water", "fiery crate", "ice"],
  ["spike", "bouncy tree", "mud", "frozen crate"],
  ["ice", "fire", "water", "tree", "spring"],
];
export function useStrategy(turn: 0 | 1, words: string[]) {
  courses[turn] = words;
}
const directions: Dir[] = [-13, 1, 13, -1];
const cadences = [2, 3, 4, 5, 6, 7];

function distance(from: number, to: number): number {
  return (
    Math.abs((from % width) - (to % width)) +
    Math.abs(Math.floor(from / width) - Math.floor(to / width))
  );
}

export function buildBot(s: State): Action | null {
  if (s.phase !== "build" || s.left <= 0) return null;
  if (s.start < 0) {
    return { kind: "place", cell: entrances[s.turn], word: "" };
  }
  if (s.end < 0) {
    return { kind: "place", cell: defaults(s.turn, s.start), word: "" };
  }

  const word = courses[s.turn].find(
    (w) =>
      !classes(w).some(
        (k) => s.usedClasses?.includes(k) || s.stamps.some((t) => classes(t.word).includes(k)),
      ),
  );
  const direct = path(s, s.start);
  if (!word || !direct) return { kind: "go" };
  const route = [s.start];
  for (const dir of direct) route.push(route[route.length - 1] + dir);

  const occupied = new Set([
    ...maps[s.turn].walls,
    ...s.stamps.map(({ cell }) => cell),
    s.start,
    s.end,
  ]);
  let bestCell = -1;
  let bestScore = -Infinity;
  for (let cell = 0; cell < width * 7; cell++) {
    if (occupied.has(cell)) continue;
    const gates = Math.min(distance(s.start, cell), distance(s.end, cell));
    const proximity = Math.min(...route.map((tile) => distance(tile, cell)));
    const spacing = Math.min(4, ...s.stamps.map((stamp) => distance(stamp.cell, cell)));
    const trial = { ...s, stamps: [...s.stamps, { cell, word }] };
    const safe = path(trial, s.start);
    if (!safe) continue;
    // Prefer a detour through ordinary floor, with stamps spread along the approach.
    const score = 4 * safe.length - 6 * proximity + spacing + Math.min(3, gates);
    if (score > bestScore) {
      bestScore = score;
      bestCell = cell;
    }
  }
  return bestCell < 0 ? { kind: "go" } : { kind: "place", cell: bestCell, word };
}

export function pilot(s: State, seat: number): Dir | null {
  const runner = s.runners[seat];
  // Rotate every pace through every seat. The maker always gets the same middle pace.
  const profile = (seat - s.turn + 8) % 6;
  const cadence = cadences[profile];
  if (
    s.phase !== "race" ||
    s.left <= 0 ||
    !runner ||
    runner.done ||
    runner.wait > 0 ||
    (s.left + s.turn + profile) % cadence !== 0
  ) {
    return null;
  }

  const direct = path(s, runner.cell);
  let choice = direct?.[0] ?? null;
  let cost = direct ? direct.length * cadence : Infinity;
  const explore = (Math.floor(s.left / cadence) + profile) % 7 === 0;
  for (const dir of directions) {
    if (dir === direct?.[0]) continue;
    const next = step(s, runner.cell, dir);
    if (next.done) return dir;
    if (next.cell === runner.cell || next.cell === s.start) continue;
    const tail = path(s, next.cell);
    if (!tail) continue;

    if (profile >= 3 && direct) {
      // Cautious runners favor floor routes and occasionally take a side turn.
      if (explore && direct.length > 3 && next.wait === 2 && tail.length <= direct.length + 1) {
        return dir;
      }
      continue;
    }

    const ticksToMove = Math.ceil(next.wait / cadence) * cadence;
    const estimate = ticksToMove + tail.length * cadence;
    if (estimate < cost) {
      cost = estimate;
      choice = dir;
    }
  }
  return choice;
}
