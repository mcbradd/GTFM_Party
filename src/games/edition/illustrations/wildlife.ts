import type { Idea } from "../river";
import { cutout } from "./cutout";

const ears = {
  round: "pM15 7a4 4 0 1 1-.1 0M25 6a4 4 0 1 1-.1 0",
  point: "oM14 14l1-11 6 6 6-5v10Z",
  long: "cM16 13Q4-4 14 2l6 9q-2-14 4-9l-1 12Z",
  mane: "wM10 18l4-13 7-4 5 6-4 6-3-4-4 10Z",
  fold: "wM13 10Q9 23 18 20l2-12Z",
  antler: "wM18 12L9 8l-2-6 5 4 2-5 1 6 5 2 5-7 1 6-4 5Z",
  horn: "cM17 13Q9 12 12 3l6 6 7 1 4-6q4 10-5 10Z",
  tiny: "wM16 10l1-5 4 5M23 9l4-4v6",
};
const tails = {
  curl: "wM10 21Q-4 9 6 4q6 1 0 5l6 7Z",
  plume: "kM10 21Q-4 20 2 3q10 0 8 13Z|CM7 18Q2 13 4 5Z",
  puff: "cM6 14a4 5 0 1 1-.1 0",
  whip: "pM11 22Q-3 26 3 9l2 8 7 2Z",
  tuft: "wM11 13Q0 8 2 27l5-5 4 1Z",
  wag: "oM11 21Q2 20 2 9l10 7Z",
};
const mammals: Record<string, [keyof typeof ears, keyof typeof tails, string, string]> = {
  dog: ["fold", "wag", "o", "rM15 13h4v11h-4Z|YM15 21h4v4h-4Z"],
  puppy: ["fold", "curl", "c", "WM8 14h7v8H8Z|RM14 20h6v3h-6Z"],
  wolf: ["point", "tuft", "s", "KM7 15l9-2-2 7-2-4-2 3Z|CM22 15l5 4-5 4Z"],
  cat: ["point", "curl", "o", "WM8 13h2v6H8ZM12 13h2v4h-2Z|kM24 19l6-2M24 20l6 2"],
  kitten: ["point", "wag", "c", "OM7 15l8-2-4 8Z|pM13 19l4 2-4 2ZM21 19l-4 2 4 2Z"],
  bear: ["round", "puff", "w", "CM9 17q4 8 9 0v7H9Z"],
  rabbit: ["long", "puff", "c", "PM15 8l3 4h-2Z|kM24 20h6"],
  mouse: ["round", "whip", "s", "PM22 19h6v3h-6Z"],
  rat: ["tiny", "whip", "w", "SM7 20l10 2-5 3Z|kM23 20l7-2M23 21l6 2"],
  hamster: ["round", "puff", "o", "CM9 15q4-6 6 0v10H9ZM21 17h6v5h-6Z"],
  horse: ["mane", "tuft", "w", "cM7 12h10v6H7Z|rM8 12h8v4H8Z|CM24 10h2v9h-2Z"],
  buck: ["antler", "puff", "o", "CM7 15h2v3H7ZM11 17h2v3h-2ZM14 14h2v2h-2Z"],
  cow: ["horn", "whip", "c", "KM7 16q4-6 7 0t-7 5ZM18 9h4v5h-4Z|pM22 18h8v5h-8Z"],
  pig: ["tiny", "curl", "p", "pM22 16h8v7h-8Z|KM24 18h2v3h-2ZM27 18h2v3h-2Z"],
  animal: ["point", "tuft", "y", "KM7 14l2 6 2-6 2 4 2-5Z"],
  pet: ["fold", "puff", "c", "pM9 17q1-5 4-1 4-4 4 1l-4 5Z"],
  civet: ["tiny", "plume", "s", "KM7 14h7v2H7ZM8 18h6v2H8ZM17 13l10-2v5H17Z"],
  predator: ["point", "plume", "o", "KM7 14l2 8 2-9 3 7 1-7Z|cM25 21l2 5 2-5Z"],
  guinea: ["round", "tuft", "c", "WM8 13h7v11H8ZM17 10h6v12h-6Z"],
  skunk: ["tiny", "plume", "k", "CM6 15Q13 8 23 10L7 19Z"],
  "snow leopard cub": ["round", "curl", "c", "KM8 15h3v3H8ZM13 18h3v3h-3ZM18 11h3v3h-3Z"],
  "puma cub": ["round", "wag", "o", "CM8 20h9v4H8ZM22 17h6v4h-6Z"],
  "black bear cub": ["round", "puff", "k", "WM19 18h9v5h-9Z|CM10 16l3 4 3-4-3 8Z"],
  "badger cub": ["tiny", "tuft", "s", "CM17 10l9 11h-5l-6-9Z|KM16 14l5 7h-5Z"],
  "skunk kit": ["round", "plume", "k", "CM8 15h9v3H8ZM20 9h4v10h-4Z"],
  "dachshund puppy": ["fold", "whip", "w", "KM6 14h10v5H6Z|RM15 11h2v14h-2Z"],
};
const swimmers: Record<string, [string, string]> = {
  fish: ["o", "YM10 12l4 8 2-9 3 9 2-10Z"],
  walleye: ["g", "KM10 12h2v6h-2ZM15 10h2v6h-2ZM20 10h2v6h-2Z"],
  "arctic char": ["s", "OM8 17h17l-4 6h-9Z|CM11 13h3v2h-3ZM19 12h3v2h-3Z"],
  pollock: ["s", "KM8 16l13-3-9 5Z|CM13 19h11v2H13Z"],
  "neon tetra": ["b", "TM6 12h20v4H6Z|RM6 16h14v5H6Z"],
  "golden shiner": ["y", "OM8 12h17v4H8Z|CM13 17h9v2h-9Z"],
  molly: ["k", "YM9 15h3v4H9ZM16 10h3v4h-3ZM19 17h3v3h-3Z"],
  goby: ["w", "CM7 12l4 7 4-9 3 9 4-10v12H10Z"],
  "leafy sea dragon": ["g", "gM10 13L5 3l8 4 1-6 5 7 7-4-3 9M12 21l1 9 4-6 5 5-1-8"],
  "great white": ["s", "sM13 10l3-9 7 10Z|CM10 18h19l-12 5Z|kM23 17l3 3 3-3"],
  mako: ["b", "bM11 11l2-9 8 8Z|CM9 16l20 2-14 5Z"],
  megalodon: ["k", "kM12 11l1-10 9 11Z|CM15 17h15l-3 5-2-4-2 5-2-5-3 5Z"],
  beluga: ["c", "cM17 10Q27-2 29 14|tM10 18l7 8 3-5Z"],
  "humpback whale calf": ["b", "CM11 18l16 2-9 4Z|tM18 17l-7 13 11-9Z"],
  "water spirit": ["t", "bM14 12l1-11 8 11Z|CM7 16q10 7 18 2l-8 5Z"],
  ray: ["s", "sM10 11L21 1l4 13-3 17-12-9Z|CM14 12h3v4h-3ZM19 20h3v4h-3Z"],
};
export function wildlife(c: CanvasRenderingContext2D, o: Idea, time: number, facing?: number) {
  const word = o.word;
  const mammal = Object.hasOwn(mammals, word),
    fish = Object.hasOwn(swimmers, word);
  if (
    o.sampleColor ||
    (mammal && o.flying) ||
    (!mammal && !fish && !Object.hasOwn(crawlers, word) && !Object.hasOwn(flyers, word))
  )
    return false;
  c.save();
  c.scale((((facing ?? o.speed) < 0 ? -1 : 1) * o.w) / 32, o.h / 32);
  c.translate(-16, -16);
  const sway = Math.sin(time / 175);
  let eyeX = 23,
    eyeY = 14;
  if (!mammal && !fish) {
    other(c, o, time);
    c.restore();
    return true;
  }
  if (mammal) {
    const [ear, tail, fur, detail] = mammals[word];
    cutout(c, tails[tail], 16, 16, 31, o.sleeping ? 0 : 0.11 * sway);
    for (const [i, x] of [7, 11, 17, 21].entries()) {
      const dy = o.sleeping ? 0 : Math.max(0, (i % 2 ? 1 : -1) * sway * 2);
      c.fillStyle = "#162d3a";
      c.fillRect(x, 21 - dy, 3.5, 9);
    }
    cutout(c, fur + "M6 20Q5 10 17 13L21 17v7Q5 29 6 20Z", 16, 16, 32);
    if (ear !== "fold") cutout(c, ears[ear], 16, 16, 32);
    cutout(c, fur + "M15 15Q15 6 23 9q6 1 5 8l3 1-1 5H18Z|KM28 17h3v3h-3Z", 16, 16, 32);
    if (ear === "fold") cutout(c, ears.fold, 16, 16, 32);
    cutout(c, detail, 16, 16, 32);
  } else {
    const [color, fin] = swimmers[word];
    cutout(c, color + "M10 16L2 6v20Z", 16, 16, 30, 0.17 * sway);
    cutout(c, color + "M6 16Q17 1 31 16 18 32 6 16Z", 16, 16, 32);
    cutout(c, fin, 16, 16, 32);
    eyeX = 25;
  }
  c.fillStyle = "#162d3a";
  if (o.sleeping || time % 2200 > 2060) c.fillRect(eyeX - 2, eyeY, 5, 1.6);
  else {
    c.fillStyle = "#fff5d4";
    c.beginPath();
    c.arc(eyeX, eyeY, 3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#162d3a";
    c.beginPath();
    c.arc(eyeX + 0.6, eyeY, 1.9, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  return true;
}
const flyers: Record<string, [string, string, string]> = {
  bird: ["b", "tM5 13l15 4-4 7Z", "oM26 12l5 3-5 3Z"],
  chicken: ["c", "wM3 9l16 7-7 6Z", "rM16 8l1-6 5 3 4-4 1 8ZM24 16l2 7 3-7"],
  hen: ["w", "oM6 15q9 14 14 2Z", "rM18 9q3-12 9 0ZM23 16l6 1-3 5Z"],
  chick: ["y", "oM9 16q6 7 9 0Z", "yM19 8L14 2l10 4Z"],
  parakeet: ["g", "yM3 24l17-6-7-4Z", "yM17 13Q15 1 26 7l2 9Z|BM20 15h4v3h-4Z"],
  silkie: ["c", "cM4 17q-4-9 6-6 6-8 8 4l-4 6Z", "cM15 7q-3-6 3-4 6-5 7 0 7 0 2 7Z"],
  silky: ["s", "cM3 12l6 9 8-1 3-6Z", "cM13 10Q12 1 25 3l3 6Z"],
  sussex: ["c", "kM4 10l16 8-6 4Z", "rM17 8l3-6 5 5Z|KM18 9l3 10-4-3-2 4-2-7Z"],
  owl: [
    "w",
    "oM9 12l3 14 6-6Z",
    "wM12 2l8 4 9-4-2 12-12 4Z|cM17 8a4 4 0 1 1-.1 0M24 8a4 4 0 1 1-.1 0|KM16 10h3v4h-3Z",
  ],
  roc: ["w", "oM2 1l18 12-4 6-9-2 3-3-6-2 3-3Z", "cM17 6l9-2 2 10-9 4-5-4Z"],
  "flying fox": ["w", "kM2 2L20 12l-5 10-4-6-3 2-2-7-4 1Z", "oM17 10l-2-8 7 4 6-3v11Z"],
};
const crawlers: Record<string, string> = {
  worm: "pM1 22Q5-3 15 11q9 16 9-4 8-4 7 8Q27 34 13 19q-5-8-5 5Z|kM10 10v8M17 15l-2 7",
  snake:
    "gM1 22Q4 2 11 14Q14 24 20 9q11-6 11 9l-8 1Q17 30 9 20Q6 14 1 22Z|yM12 16l4 1-1 6Z|rM27 19l4 5",
  reptile: "gM1 8l20 5 6-8 4 12-10 3-12-1Z|kM11 16l-3 10h4M20 18l-3 8h4|YM10 12l4-6 3 7Z",
  raptor: "oM1 14l17-1 3-9h10v11h-6l-4 6 4 8h-8l1-9h-4l-4 8H5l6-11Z|kM21 16l7 6M25 11h6",
  bug: "rM3 18a11 11 0 1 1 22 0 11 11 0 1 1-22 0Z|kM5 17h17M10 11v2M15 21v2M23 8l5-6M24 18l7 5M25 9a5 5 0 1 1-.1 0",
  crab: "rM6 13h20v12H6ZM1 4l4 5 4-5v8l-4 5-4-5ZM23 4l4 5 4-5v8l-4 5-4-5Z|kM6 21l-4 6M11 25l-2 5M21 25l2 5M26 21l4 6|CM9 15h5v5H9Z",
  shrimp: "pM27 18Q2 5 9 23l8-3-2 9Q-7 29 4 9q14-14 27 5Z|rM7 7l5 6M14 5l3 7M4 17h5",
  "praying mantis":
    "gM2 25l1-7 16-4 3-10 9 3-4 8-5-3-3 7Z|kM10 19l-4-9-4 7M17 17l3 10M23 14l6 7-5 7",
  "stick insect": "wM1 18L28 9l3 3L3 22Z|kM9 19L4 4M11 18l-1 11M18 14l-2-11M21 14l4 15M26 10l5-7",
};
function other(c: CanvasRenderingContext2D, o: Idea, time: number) {
  const wing = Object.hasOwn(flyers, o.word);
  if (!wing && !Object.hasOwn(crawlers, o.word)) return false;
  const pulse = o.sleeping ? 0 : Math.sin(time / 144);
  let x = 25,
    y = 11;
  if (wing) {
    const [color, feathers, head] = flyers[o.word];
    cutout(
      c,
      color + "M2 9l7 5 9-5q2-6 8-2l2 10-7 7H8Z|oM26 12l5 3-5 2Z|kM12 24v4h3M18 24v4h3",
      16,
      16,
      32,
    );
    cutout(c, head, 16, 16, 32);
    cutout(c, feathers, 16, 16 + 2 * pulse, 31, 0.2 * pulse);
    x = 23;
  } else {
    cutout(c, crawlers[o.word], 16, 16, 31, 0.07 * pulse);
    if (o.word === "crab") {
      x = 20;
      y = 17;
    }
    if (o.word === "raptor") y = 8;
  }
  c.fillStyle = "#162d3a";
  if (o.sleeping || time % 2500 > 2300) c.fillRect(x - 2, y, 4, 1);
  else {
    c.fillStyle = "#fff5d4";
    c.beginPath();
    c.arc(x, y, 3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#162d3a";
    c.beginPath();
    c.arc(x + 0.5, y, 1.8, 0, Math.PI * 2);
    c.fill();
  }
  return true;
}
export const wildlifeNames = new Set(
  [mammals, swimmers, crawlers, flyers].flatMap((list) => Object.keys(list)),
);
