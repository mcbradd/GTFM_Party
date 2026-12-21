import type { Idea } from "../river";
import { cutout } from "./cutout";
import { art } from "./motifs";
import { pantry } from "./pantry";
export function foodArt(c: CanvasRenderingContext2D, o: Idea, time: number) {
  if (o.word === "apple" && o.modifiers.includes("sweet")) {
    cutout(c, art.apple, 0, 0, o.w);
    cutout(c, art.candy, 8, -6, 16, Math.sin(time / 210) * 0.25);
    return true;
  }
  if (!Object.hasOwn(pantry, o.word)) return false;
  const [base, garnish] = pantry[o.word];
  const pulse = Math.sin(time / 280);
  c.save();
  c.scale(o.w / 48, o.h / 30);
  const plated = garnish === "plate" || garnish === "bowl";
  const overlay = plated || garnish === "grill" || garnish === "drip" || garnish === "steam";
  const wide =
    overlay ||
    [
      "sausage",
      "sub",
      "burger",
      "bacon",
      "steak",
      "salmon",
      "jar",
      "cutlet",
      "fish",
      "bun",
    ].includes(base);
  c.save();
  c.translate(overlay ? 0 : -6, plated ? -3 : 0);
  c.scale(wide ? 1.38 : 1.08, 1);
  cutout(c, art[base], 0, 0, plated ? 26 : 30, 0, o.sampleColor ? o.color : undefined);
  c.restore();
  if (plated) {
    c.scale(1.5, 1);
    cutout(c, art[garnish], 0, 0, 30);
  } else if (overlay) {
    const rising = garnish === "steam";
    c.globalAlpha *= rising ? 0.7 + 0.22 * pulse : 1;
    cutout(c, art[garnish], 0, rising ? -4 - 2 * pulse : 0, 22);
  } else cutout(c, art[garnish], 12, 3 + pulse * 1.3, 20, pulse * 0.08);
  if (plated || garnish === "grill" || garnish === "drip") {
    cutout(c, art.starry, 14, -8, 8 + pulse * 2);
  }
  c.restore();
  return true;
}
