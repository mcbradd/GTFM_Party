export type Dir = -13 | 1 | 13 | -1;
export type Phase = "board" | "build" | "ready" | "race" | "score" | "final";
export type Stamp = { cell: number; word: string };
export type Runner = { cell: number; done: boolean; finishTick?: number; wait: number };
export type State = {
  turn: number;
  phase: Phase;
  left: number;
  humans: boolean[];
  scores: number[];
  start: number;
  end: number;
  stamps: Stamp[];
  usedClasses?: Effect[];
  runners: Runner[];
  delta: number;
};
export type Action =
  | { kind: "place"; cell: number; word: string }
  | { kind: "undo" | "go" }
  | { kind: "move"; dir: Dir };
export type Effect = "solid" | "reset" | "slow" | "slide" | "jump" | "clear";
