import { buildBot, pilot } from "./bots.ts";
import { defaults, maps } from "./maps.ts";
import { path, step } from "./physics.ts";
import type { Action, State } from "./types.ts";
import { parse } from "./words.ts";

export function create(humans: boolean[]): State {
  return {
    turn: 0,
    phase: "board",
    left: 30,
    humans: Array.from({ length: 6 }, (_, i) => humans[i] === true),
    scores: Array(6).fill(0),
    start: -1,
    end: -1,
    stamps: [],
    runners: [],
    delta: 0,
  };
}

function ready(s: State) {
  if (s.start < 0) s.start = 0;
  if (s.end < 0) s.end = defaults(s.turn, s.start);
  s.runners = s.humans.map(() => ({ cell: s.start, done: false, wait: 0 }));
  s.phase = "ready";
  s.left = 20;
}

function place(s: State, cell: number, word: string) {
  if (
    !Number.isInteger(cell) ||
    cell < 0 ||
    cell >= 91 ||
    maps[s.turn].walls.includes(cell) ||
    s.start === cell ||
    s.end === cell ||
    s.stamps.some((t) => t.cell === cell)
  )
    return "Pick empty floor";
  if (s.end < 0) {
    if (word !== "") return "Place both gates first";
    if (s.start < 0) {
      s.start = cell;
      return "";
    }
    const distance =
      Math.abs((cell % 13) - (s.start % 13)) +
      Math.abs(Math.floor(cell / 13) - Math.floor(s.start / 13));
    if (distance < 6) return "Place the exit at least six steps away";
    s.end = cell;
  } else {
    if (s.stamps.length >= 8) return "Eight stamps used. Undo one first";
    if (typeof word !== "string" || !parse(word)) return "Pick from our word list";
    s.stamps.push({ cell, word });
  }
  const route = path(s, s.start);
  if (!route || route.length > 50) {
    if (word === "") s.end = -1;
    else s.stamps.pop();
    return "Connect the gates with at most 50 steps of ordinary floor";
  }
  return "";
}

export function act(s: State, seat: number, a: Action): string {
  if (!Number.isInteger(seat) || seat < 0 || seat >= 6 || s.left <= 0) return "Input closed";
  if (s.phase === "race" && a.kind === "move") {
    const r = s.runners[seat];
    if (r.done || r.wait > 0 || ![-13, 1, 13, -1].includes(a.dir)) return "Cannot move now";
    s.runners[seat] = step(s, r.cell, a.dir);
    return "";
  }
  if (s.phase !== "build" || seat !== s.turn) return "Wait for your build";
  switch (a.kind) {
    case "place":
      return place(s, a.cell, a.word);
    case "undo":
      if (s.stamps.length) s.stamps.pop();
      else if (s.end >= 0) s.end = -1;
      else if (s.start >= 0) s.start = -1;
      else return "Nothing to undo";
      return "";
    case "go":
      if (s.end < 0) return "Place both gates first";
      ready(s);
      return "";
    default:
      return "Choose a build action";
  }
}

export function advance(s: State): void {
  switch (s.phase) {
    case "board":
      if (--s.left === 0) {
        s.phase = "build";
        s.left = s.humans[s.turn] ? 350 : 60;
      }
      break;
    case "build":
      if (!s.humans[s.turn]) {
        s.left = Math.min(s.left, 60);
        if (s.left % 6 === 1) {
          const action = buildBot(s);
          if (action) act(s, s.turn, action);
          if (s.phase !== "build") return;
        }
      }
      if (--s.left === 0) ready(s);
      break;
    case "ready":
      if (--s.left === 0) {
        s.phase = "race";
        s.left = 200;
      }
      break;
    case "race": {
      for (const r of s.runners) if (r.wait > 0) r.wait--;
      s.runners.forEach((r, i) => {
        if (!s.humans[i] && !r.done && !r.wait) {
          const dir = pilot(s, i);
          if (dir !== null) act(s, i, { kind: "move", dir });
        }
      });
      if (--s.left > 0 && s.runners.some((r) => !r.done)) return;
      const arrivals = s.runners.filter((r) => r.done).length;
      s.delta = s.runners[s.turn].done ? 6 - arrivals : 0 - arrivals;
      s.scores[s.turn] += s.delta;
      s.phase = "score";
      s.left = 40;
      break;
    }
    case "score":
      if (--s.left === 0) {
        if (s.turn === 5) s.phase = "final";
        else Object.assign(s, create(s.humans), { turn: s.turn + 1, scores: s.scores });
      }
      break;
    case "final":
      break;
  }
}
