import { maps } from "./maps.ts";
import type { Dir, Runner, State } from "./types.ts";
import { effect } from "./words.ts";

const WIDTH = 13;
const SIZE = WIDTH * 7;
const MAX_ROUTE = 50;
const DIRECTIONS: readonly Dir[] = [-13, 1, 13, -1];

function onBoard(cell: number): boolean {
  return Number.isInteger(cell) && cell >= 0 && cell < SIZE;
}

function neighbor(cell: number, dir: Dir): number {
  if (dir === -1 && cell % WIDTH === 0) return -1;
  if (dir === 1 && cell % WIDTH === WIDTH - 1) return -1;
  const next = cell + dir;
  return onBoard(next) ? next : -1;
}

export function step(s: State, cell: number, dir: Dir, consume?: (word: string) => void): Runner {
  const runner: Runner = { cell, done: cell === s.end && onBoard(cell), wait: 0 };
  const map = maps[s.turn];
  if (!map || !onBoard(cell) || runner.done) return runner;

  let jumping = false;
  for (let traveled = 0; traveled < SIZE; traveled++) {
    const next = neighbor(runner.cell, dir);
    if (next === -1 || map.walls.includes(next)) break;
    const tile = effect(s.stamps, next);
    if (tile === "solid") break;

    runner.cell = next;
    runner.wait = tile === "slow" ? 6 : 2;
    if (next === s.end) {
      runner.done = true;
      break;
    }
    if (
      consume &&
      (tile === "reset" || (tile === "slide" && !jumping) || (tile === "jump" && traveled === 0))
    ) {
      const stamp = s.stamps.find((t) => t.cell === next);
      if (stamp) consume(stamp.word);
    }
    if (tile === "reset") {
      runner.cell = s.start;
      break;
    }
    if (traveled === 0 && tile === "jump") jumping = true;
    if (jumping && traveled < 2) continue;
    if (jumping || tile !== "slide") break;
  }
  // Only a landing actually applies the slowdown.
  if (consume && runner.wait === 6) {
    const landing = s.stamps.find((t) => t.cell === runner.cell);
    if (landing) consume(landing.word);
  }
  return runner;
}

export function path(s: State, cell: number): Dir[] | null {
  const map = maps[s.turn];
  if (!map || !onBoard(cell) || !onBoard(s.end) || map.walls.includes(cell)) return null;

  const walls = new Set(map.walls);
  const queue = [{ cell, distance: 0 }];
  const parents = new Map<number, { cell: number; dir: Dir } | null>([[cell, null]]);
  for (const current of queue) {
    if (current.cell === s.end) {
      const route: Dir[] = [];
      let previous = parents.get(current.cell);
      while (previous) {
        route.push(previous.dir);
        previous = parents.get(previous.cell);
      }
      return route.reverse();
    }
    if (current.distance === MAX_ROUTE) continue;
    for (const dir of DIRECTIONS) {
      const next = neighbor(current.cell, dir);
      if (
        next === -1 ||
        parents.has(next) ||
        walls.has(next) ||
        effect(s.stamps, next) !== "clear"
      ) {
        continue;
      }
      parents.set(next, { cell: current.cell, dir });
      queue.push({ cell: next, distance: current.distance + 1 });
    }
  }
  return null;
}
