import type { Feature } from "./landform";
import type { Point } from "./river";
import type { Coating } from "./surfaces";

// The seed is immutable. Only the round's copy owns reaction clocks, in physics ticks.
export type EcologyNode = Feature & {
  ruined: boolean;
  burn: number;
  blast: number;
  wet: number;
  frost: number;
  lit: number;
  shake: number;
  bloom: number;
  wind: number;
  coating?: Coating;
  spray: number;
  sprayedFrom?: Point;
};
