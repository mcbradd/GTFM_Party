import type { Idea } from "../river";
import { modifiers } from "./modifiers";
import { vignette } from "./vignette";

export function traitArt(c: CanvasRenderingContext2D, o: Idea, time: number) {
  const traits = o.modifiers.filter(hasIllustratedTrait);
  if (!traits.length) return;
  if (o.word === "apple" && traits[0] === "sweet") return;
  const block = o.word === "block";
  const pet = o.word === "dog" || o.word === "zebra";
  const slot = Math.min(50, o.w / traits.length);
  const scale = Math.min(slot / 54, o.h / 46, block ? 1 : 0.6);
  for (const [index, word] of traits.entries()) {
    c.save();
    const offset = (index - (traits.length - 1) / 2) * slot;
    c.translate(offset + (pet ? -o.w * 0.13 : 0), block || pet ? 0 : o.h * 0.5 - scale * 20);
    c.rotate(0.045 * Math.sin(time / 300));
    c.scale(scale, scale);
    vignette(c, modifiers[word], time);
    c.restore();
  }
}
export function hasIllustratedTrait(word: string) {
  return Object.hasOwn(modifiers, word);
}
