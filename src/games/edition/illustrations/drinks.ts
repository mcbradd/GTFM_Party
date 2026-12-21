import type { Idea } from "../river";
import { cutout } from "./cutout";
import { art, type Motif } from "./motifs";
export const recipes: Record<string, [string, Motif, Motif?]> = {
  coffee: ["#804330", "bean"],
  tea: ["#cf7940", "leaf"],
  "hibiscus tea": ["#d63763", "hibiscus"],
  "lemon ginger tea": ["#ffbe2e", "ginger", "lemon"],
  "fruit tea": ["#ff794c", "leaf", "berry"],
  "coconut water": ["#bceee7", "coconut"],
  "coconut milk": ["#fff3d9", "coconut"],
  "almond milk": ["#ecd09a", "nut"],
  "english breakfast tea": ["#a95c35", "leaf", "sun"],
  "masala chai": ["#cb7830", "ginger", "star"],
  "thai tea": ["#f58731", "leaf", "milk"],
  "boba milk tea": ["#c18864", "boba"],
  "fruit smoothie": ["#cb6698", "mango", "berry"],
  "banana smoothie": ["#fdd969", "banana"],
  "mango smoothie": ["#ff9020", "mango"],
  "strawberry smoothie": ["#ff96a7", "berry"],
  "slushy drink": ["#4de5ff", "snow"],
  "watermelon juice": ["#f25d67", "melon"],
  "strawberry lemonade": ["#ff847d", "lemon", "berry"],
  "sparkling lemonade": ["#fdda47", "lemon", "starry"],
  "lemon lime soda": ["#a5d34b", "lime", "lemon"],
  "lemon lime drink": ["#e4f581", "lemon", "lime"],
  "chocolate shake": ["#a66143", "choc"],
  "malt shake": ["#f0b570", "bread"],
  milk: ["#fff9e8", "milk"],
  water: ["#51c5ff", "drop"],
  pop: ["#fc5441", "cola"],
  drink: ["#31d6c8", "lime"],
  wine: ["#a72c65", "leaf"],
  beer: ["#ffac31", "star"],
  alcohol: ["#8acdda", "bottle"],
};
const cups = {
  cup: "cM17 11h10q9 8-7 12l-2-3q11-2 8-6h-7Z|cM2 10h22q-1 16-10 16H10Q3 26 2 10Z|sM1 27h25l-3 3H4Z",
  mug: "cM18 8h10q7 12-6 16l-3-4q10-1 7-8h-8Z|bM2 5h21v22l-3 3H5l-3-3Z|cM2 5h21v5H2Z",
  bottle: "tM11 4h10v5l5 6v15H6V15l5-6Z|rM10 1h12v5H10Z",
  glass: "tM3 6h26l-4 24H7Z|cM3 6h26v4H3Z",
  tall: "tM6 3h20l-1 27H7Z|cM6 3h20v5H6Z",
  pot: "oM18 10Q35 5 29 21H18Z|cM1 8h23l-1 18-3 3H5l-4-3Z|yM1 8h23v4H1Z",
};
export function drinkArt(c: CanvasRenderingContext2D, o: Idea, time: number) {
  const word = o.word;
  const match = /^(cup|mug|bottle|glass) of (.+)$/.exec(word);
  const name = match?.[2] ?? word;
  if (!Object.hasOwn(recipes, name)) return false;
  const [base, main, extra] = recipes[name];
  const size = Math.min(o.w, o.h * 1.15);
  c.save();
  c.scale(size / 32, o.h / 32);
  const pulse = Math.sin(time / 300);
  const color = o.sampleColor && o.color ? o.color : base;
  if (name === "water") {
    cutout(c, art.drop, 0, 0, 33);
    cutout(c, art.starry, 6, 2 + pulse, 11 + 2 * pulse);
  } else if (word === "wine") {
    cutout(c, "cM6 2h20q4 16-10 18Q2 18 6 2ZM16 20v9M9 29h14|vM7 9h18q-1 9-9 9T7 9Z", 0, 0, 32);
    cutout(c, art.leaf, 9, -10, 12, pulse * 0.2);
  } else if (word === "beer") {
    cutout(
      c,
      "cM19 9h10v15H19Z|yM3 5h20v24H3Z|cM3 10Q0 1 9 4q4-6 8 0 9-4 6 7l-5-1v7h-4v-7Z|oM8 15v10M18 20v5",
      0,
      0,
      32,
    );
    cutout(c, art.starry, -5, pulse * 3, 8);
  } else {
    const shape =
      match?.[1] ??
      (name === "milk" || name === "coconut milk" || name === "alcohol"
        ? "bottle"
        : o.vessel === "mug"
          ? "pot"
          : "tall");
    const handled = ["mug", "pot", "cup"].includes(shape);
    const small = shape === "cup";
    const bottle = shape === "bottle";
    const x = handled ? -4 : 0,
      y = bottle ? 6 : 2;
    cutout(c, cups[shape as keyof typeof cups], 0, 0, 32);
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(
      x - 8,
      bottle ? 0 : -5,
      16,
      small ? 12 : bottle ? 12 : 17,
      small ? [0, 0, 6, 6] : 2,
    );
    c.fill();
    c.fillStyle = "#fff5d4";
    c.fillRect(x - 7, bottle ? 1 : -4, 2, 5);
    if (!handled && !bottle) cutout(c, "rM16 21L21 3h9v3h-6l-5 15Z", 1, -4, 24);
    cutout(c, art[main], x, y, small ? 15 : 18, pulse * 0.13);
    if (extra) cutout(c, art[extra], x + 9, -6 + pulse, 14, 0.25);
    if (o.servingTemperature === "cold") cutout(c, art.snow, x - 9, -7, 10, pulse * 0.4);
    if (/sparkling|soda|pop|beer/.test(name)) {
      c.fillStyle = "#fff";
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(x - 6 + i * 5, 8 - ((time / 65 + i * 5) % 15), 1 + i * 0.17, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  if (name === "water" && o.modifiers.some((x) => /potable|undrinkable/.test(x)))
    cutout(c, art.alert, 5, 3, 15);
  if (name === "coffee" && !o.caffeinated) cutout(c, art.moon, 7, -6, 15);
  c.restore();
  return true;
}
