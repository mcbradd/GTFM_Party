import { catalog } from "./catalog";
import { cutout } from "./cutout";
import { art, type Motif } from "./motifs";
export function illustration(family: string | undefined, word: string) {
  const group = family && Object.hasOwn(catalog, family) && catalog[family];
  return group && Object.hasOwn(group, word) ? group[word] : undefined;
}
// Keep the larger silhouette stationary. The smaller detail pops on a beat.
export function vignette(c: CanvasRenderingContext2D, pair: [Motif, Motif], time: number) {
  const pulse = Math.sin(time / 230);
  cutout(c, art[pair[0]], -6, 0, 38, -0.09);
  cutout(c, art[pair[1]], 11, 5 - pulse * 2, 26 + 2 * pulse, 0.08 * pulse);
}
