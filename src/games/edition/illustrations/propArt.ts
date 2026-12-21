import type { Idea } from "../river";
import { cutout } from "./cutout";
import { art } from "./motifs";
import { props } from "./props";

export function propArt(c: CanvasRenderingContext2D, o: Idea, time: number) {
  if (!Object.hasOwn(props, o.word) || o.sampleColor || (o.lootContainer && o.open)) return false;
  const [subject, detail] = props[o.word];
  const t = o.switchedOff ? 0 : time;
  const beat = Math.sin(t / (o.noise ? 82 : 234));
  const wide = o.w / o.h > 1.65;
  const tall = o.h / o.w > 1.4;
  const spinning = subject === "fan" || subject === "ring";
  const music = o.instrument || o.noise;
  c.save();
  c.scale(o.w / 40, o.h / 36);
  c.save();
  if (wide) c.scale(1.1, 0.93);
  if (tall) c.scale(0.95, 1.07);
  cutout(c, art[subject], wide ? -3 : -2, 0, 32, spinning ? t / 360 : music ? beat * 0.085 : 0);
  c.restore();
  c.translate(tall ? 5 : 10, (tall ? 8 : 4) + beat * (music ? 4 : 1.4));
  c.scale(wide ? 0.8 : 1, tall ? 0.76 : 1);
  cutout(c, art[detail], 0, 0, 18 + beat * 1.6, beat * 0.105);
  c.restore();
  return true;
}
