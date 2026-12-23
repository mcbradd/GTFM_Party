import R from "@dimforge/rapier2d-deterministic-compat";

export type Point = { x: number; y: number };
export type Pose = Point & { angle: number; vx: number; vy: number; spin: number };
export type Box = Point & {
  id: number;
  width: number;
  height: number;
  angle?: number;
  vx?: number;
  vy?: number;
  spin?: number;
  dynamic?: boolean;
  mass?: number;
  sensor?: boolean;
};
export type Surface = {
  id: number;
  width: number;
  height: number;
  sensor: boolean;
  before: Pose;
  after: Pose;
};
export type Motion = {
  seat: number;
  dx: number;
  dy: number;
  pushes?: readonly (Point & { id: number })[];
};
export type Hit = { id: number; time: number; nx: number; ny: number; sensor: boolean };
export type SweepResult = Point & { hits: Hit[] };
export type Frame = {
  tick: number;
  surfaces: Surface[];
  seats: (SweepResult & { seat: number })[];
};
export type Field = { boxes: readonly Box[]; starts: readonly Point[]; gravity?: number };
export type Move = (request: Motion, start: Point, surfaces: readonly Surface[]) => SweepResult;
export const skin = 0.015;
export const dt = 1 / 60;
let initialized: Promise<void> | undefined;
export function initMatter() {
  initialized ??= R.init();
  return initialized;
}
