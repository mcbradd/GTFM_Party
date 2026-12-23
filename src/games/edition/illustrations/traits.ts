import type { Idea } from "../river";
import { cutout } from "./cutout";
import { art, type Motif } from "./motifs";

// Preserve module initialization order.

import { modifiers } from "./modifiers";
import { vignette } from "./vignette";

export function traitArt(c: CanvasRenderingContext2D, o: Idea, time: number) {
  if (o.passage) {
    if (o.modifiers.includes("open"))
      cutout(c, art.forward, 0, -o.h * 0.44, 22 + 2 * Math.sin(time / 240));
    return;
  }
  if (o.sampleColor && o.word !== "block" && o.modifiers.includes(o.sampleColor)) return;
  const traits = o.modifiers.filter(hasIllustratedTrait);
  if (!traits.length) {
    const mark = changedHost(o);
    if (mark)
      cutout(
        c,
        art[mark],
        -o.w * 0.16,
        0,
        Math.min(22, o.h * 0.56, o.w * 0.55),
        Math.sin(time / 400) * 0.09,
      );
    return;
  }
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
function changedHost(o: Idea): Motif | undefined {
  const words = o.modifiers.join(" ");
  switch (o.word) {
    case "door":
      return /controlled/.test(words) ? "signal" : words === "closed" ? "lock" : undefined;
    case "car":
      return /fire|extinguish/.test(words)
        ? "flame"
        : /east|right/.test(words)
          ? "point"
          : /autonomous|driving|propelled|moving|powered/.test(words)
            ? "gear"
            : undefined;
    case "ball":
      return /stuck|fixed|rigid|frozen|unyielding/.test(words)
        ? "anchor"
        : /non-?bouncy/.test(words)
          ? "down"
          : undefined;
    case "boat":
      return words.includes("self-driving") ? "gear" : undefined;
    case "fish":
      return o.flying ? "wing" : undefined;
    case "bird":
      return /wingless|flightless/.test(words) ? "foot" : undefined;
    case "cat":
      return words === "wild" ? "paw" : undefined;
    case "fan":
      return words.includes("normally-on") ? "plug" : undefined;
    case "dog":
      if (/aggressive|hostile|vicious|fierce|enraged|attacking|furious|mean|grumpy/.test(words))
        return "fist";
      if (/faithful|loyal|affectionate|devoted|attached|comforting|reassuring/.test(words))
        return "heart";
      if (
        /terrified|frightened|panicked|anxious|fearful|timid|shy|wary|coward|skittish/.test(words)
      )
        return "tear";
      if (/express|rapid|running|supersonic|swift|speedy|racing/.test(words)) return "forward";
      if (/rideable|ridable|mountable/.test(words))
        return words.startsWith("un") ? "stop" : "chair";
      if (/protective|fearless|brave|bold|heroic|courage|daring|unafraid/.test(words))
        return "shield";
      if (/anchored|immovable|static|rooted|stationary|grounded/.test(words)) return "anchor";
      if (/halted|stopped|parked|motionless|idle|braked/.test(words)) return "pause";
      if (/attentive|alert|awake|curious|inquisitive|nosy|fascinated/.test(words)) return "eye";
      if (/fun|playful|frisky|sporty|mischievous/.test(words)) return "ball";
      if (/living|energetic|dynamic|powered|automated/.test(words)) return "bolt";
      if (/slowed|sluggish/.test(words)) return "snail";
      if (/omnivor|unfussy/.test(words)) return "fork";
      if (/adult|mature|grown|full-sized/.test(words)) return "up";
      if (/moving|walking|chasing|following/.test(words)) return "paw";
      if (/steel|wood|rubber/.test(words))
        return words === "steel" ? "magnet" : words === "wood" ? "planks" : "wheel";

      if (
        /tame|obedient|trusty|harmless|neutral|passive|indifferent|uninterested|evasive|nonjumping|cautious/.test(
          words,
        )
      )
        return "dog";
  }
  return undefined;
}
