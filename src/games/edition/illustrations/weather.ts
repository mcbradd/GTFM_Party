import type { Motif } from "./motifs";
export const weather: Record<string, [Motif, Motif]> = {
  snow: ["snow", "cloud"],
  rain: ["cloud", "drop"],
  tsunami: ["wave", "alert"],
  hailstorm: ["cloud", "ice"],
  snowstorm: ["cloud", "snow"],
  weather: ["sun", "cloud"],
  climate: ["globe", "sun"],
};
