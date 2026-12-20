// Authored for GTFM_Party. Each silhouette uses a 100 × 64 design box.
// Keys are noun senses. Aliases deliberately share their defining features.
const designs = {
  mamba: "black mamba",
  pickle: "dill pickle|pickle",
  spill: "oil trap",
  garlic: "clove of garlic|garlic clove",
  pretzel: "pretzel",
  freight: "freight train",
  capsule: "space capsule",
  rex: "t.rex|t rex|tyrannosaurus rex|t. rex dinosaur|t.rex dinosaur|t rex dinosaur",
  ambulance: "air ambulance|medical helicopter",
  lunar: "lunar module|lunar lander",
  puma: "puma cub|cougar cub",
  rickshaw: "rickshaw|ricksha",
  virus: "virus",
  mister: "garden sprayer|mister",
  golf: "practice golf ball|golf ball",
  estate: "estate car|station wagon",
  pellets: "rabbit pellets",
  bear: "grizzly cub|bear cub",
  ring: "rubber ring|swim ring|swimming ring",
  catamaran: "catamaran",
  foil: "hydrofoil|hydroplane",
  outrigger: "outrigger",
  scooter: "personal watercraft|water scooter",
  trawler: "trawler|fishing trawler",
  cheese: "cottage cheese",
  candy: "peppermint candy",
  pad: "lily pad|lilypad|water lily pad",
  croc: "crocodile|alligator|crocodile hatchling|alligator hatchling",
  duck: "duck boat",
  tanker: "tanker truck|fuel tanker",
  chair: "wheelchair|wheel chair|power chair",
  icecart: "ice cream cart",
  crawler: "crawler",
  starter: "sourdough starter",
  dough: "gingerbread dough",
  chocolate: "chocolate|chocolate bar",
  springs: "spring shoes|spring shoe",
  kayak: "tandem kayak",
  coracle: "coracle",
  sampan: "sampan",
  life: "life ring|lifering|lifebuoy",
  gummy: "gummy bear|gummi bear",
  apple: "candy apple",
  seedmix: "wild bird seed|mixed seeds|parrot food",
  school: "madrasa",
  bulk: "bulk",
  blend: "blend",
  sauce: "condiment",
  platter: "delicacy",
  dip: "dip",
  panda: "panda cub|panda",
  moth: "moth",
  monarch: "monarch butterfly|monarch|checkerspot|checkerspot butterfly",
  luna: "luna moth",
  bat: "flying fox|fruit bat",
  snapper: "snapper|red snapper|arctic char|smoked trout",
  shark: "great white|great white shark|mako|mako shark",
  whale: "beluga|beluga whale",
  ray: "skate|stingray",
  buck: "buck|stag",
  tree: "giant sequoia tree|giant sequoia|sequoia",
  bean: "broad bean|fava bean",
  bar: "breakfast bar",
  stand: "night stand|nightstand|bedside table",
  pew: "pew|church pew",
  wardrobe: "armoire|wardrobe",
  sideboard: "credenza|sideboard",
  dresser: "tallboy|chiffonier",
  canopy: "canopy bed|four poster bed",
  cot: "cot",
  chaise: "chaise longue|chaise lounge|chaise",
  sofa: "davenport",
  sedan: "saloon|sedan",
  compact: "compact|compact car",
  coupe: "coupe",
  cabrio: "convertible|cabriolet",
  suv: "crossover|crossover suv|sport utility vehicle|suv",
  steam: "steam engine|steam locomotive",
  rail: "maglev|maglev train",
  pram: "stroller|pram|baby carriage",
  bike: "ten speed|ten speed bike",
  crane: "sky crane|skycrane",
  drone: "quadcopter|quad copter",
  cart: "push car",
  drums: "electronic drum kit|electronic drums",
  cracker: "cracker",
  dragon: "dragon boat",
  launch: "motor launch",
  rescue: "rescue launch",
  paddle: "paddle steamer|steamship|steam ship|paddleboat",
  board: "sup|stand up paddleboard",
  nymph: "naiad|selkie|water spirit",
  pollock: "pollock",
  dorado: "dorado|mahi mahi",
  mullet: "mullet",
  spoon: "paddlefish",
  saw: "sawfish",
  gold: "arowana",
  tang: "blue tang|tang|neon tetra",
  platy: "platy|molly",
  horsefish: "seahorse|sea horse",
  whiting: "whiting",
  pepper: "jalapeño|jalapeno",
  peas: "snow pea|sugar snap pea|snap pea",
  ginger: "ginger root",
  truffle: "chocolate truffle",
  floss: "cotton candy stick|cotton candy|candy floss",
  hen: "pullet|sussex",
  turkey: "wild turkey|turkey",
  turtle: "turtle hatchling|leatherback|baby sea turtle|sea turtle",
  otter: "otter cub|otter",
  poodle: "cocker|poodle puppy|poodle",
  cat: "maine coon kitten|maine coon",
  pony: "appy|appaloosa",
  tag: "buy",
  powder: "additive",
  wrap: "chimichanga",
  herb: "garnish",
  bread: "laffa",
  seeds: "sesame|sesame seeds",
  spice: "flavour|flavor",
};
const kinds = new Map<string, string>();
for (const [kind, words] of Object.entries(designs))
  for (const word of words.split("|")) kinds.set(word, kind);
const fins = new Map(
  Object.entries({
    snapper: "#eb6c58",
    pollock: "#8b9173",
    dorado: "#33b782",
    mullet: "#9eb8c6",
    spoon: "#6093a0",
    saw: "#739481",
    gold: "#e2ad42",
    tang: "#2771de",
    platy: "#f57a23",
    whiting: "#b6cacc",
  }),
);

export function recognitionArt(
  c: CanvasRenderingContext2D,
  word: string,
  w: number,
  h: number,
  _time: number,
  tint?: string,
): boolean {
  const name = word.replaceAll("-", " ");
  const k = name === "strawberry shake" || name === "lemon lime soda" ? "drink" : kinds.get(name);
  if (!k) return false;
  const ink = "#162d3a",
    cream = "#fff5d4",
    red = "#e54539",
    gold = "#ffc843",
    blue = "#3eabd6",
    green = "#6db649",
    brown = "#a56234",
    pink = "#ff99aa";
  const color = (fallback: string) => tint ?? fallback;
  c.save();
  c.scale(w / 100, h / 64);
  c.translate(-50, -32);
  c.lineJoin = "round";
  c.lineCap = "round";
  function fill(f: string, line = 3) {
    c.fillStyle = f;
    c.fill();
    if (line) {
      c.strokeStyle = ink;
      c.lineWidth = line;
      c.stroke();
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, f: string, line = 3) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    fill(f, line);
  }
  function box(x: number, y: number, a: number, b: number, f: string, line = 3) {
    c.beginPath();
    c.roundRect(x, y, a, b, 3);
    fill(f, line);
  }
  function path(f: string, ...pts: number[]) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    fill(f);
  }
  function stroke(f: string, d: number, ...pts: number[]) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = f;
    c.lineWidth = d;
    c.stroke();
  }
  function eye(x: number, y: number) {
    oval(x, y, 4, 5, ink, 0);
    oval(x + 1, y - 2, 1.5, 1.5, cream, 0);
  }
  function wheel(x: number, y: number, r: number) {
    oval(x, y, r, r, ink);
    oval(x, y, r * 0.62, r * 0.62, cream, 0);
    oval(x, y, r * 0.22, r * 0.22, ink, 0);
  }
  const fin = fins.get(k);
  if (fin) {
    const long = k === "saw" || k === "spoon",
      end = long ? 66 : 98;
    path(k === "tang" ? gold : color(fin), 2, 10, 30, 31, 2, 56, 8, 32);
    path(color(fin), 33, 17, 52, 3, 61, 19);
    oval(
      (end + 21) / 2,
      33,
      (end - 21) / 2,
      k === "tang" ? 27 : k === "whiting" ? 13 : 20,
      color(fin),
    );
    if (long) {
      if (k === "saw") for (let i = 69; i < 98; i += 7) stroke(ink, 3, i, 25, i, 41);
      stroke(ink, 8, 63, 33, 96, 33);
      stroke(color(fin), 4, 63, 33, 96, 33);
      if (k === "spoon") oval(90, 33, 9, 8, color(fin));
    }
    if (k === "tang") stroke(ink, 9, 24, 34, 46, 18, 68, 24, 48, 40, 36, 36);
    if (k === "dorado" || k === "pollock")
      for (let i = 34; i < 75; i += 12) oval(i, 24, 3, 3, k === "dorado" ? gold : ink, 0);
    if (k === "mullet" || k === "whiting") stroke(cream, 4, 28, 33, 70, 33);
    if (k === "gold") for (let i = 35; i < 76; i += 12) stroke(brown, 3, i, 22, i + 5, 30, i, 38);
    if (k === "platy") oval(32, 31, 7, 12, ink, 0);
    eye(end - 13, 29);
  } else
    switch (k) {
      case "mamba":
        stroke(ink, 14, 8, 27, 19, 48, 39, 52, 55, 28, 72, 26);
        stroke(color("#667159"), 8, 8, 27, 19, 48, 39, 52, 55, 28, 72, 26);
        oval(76, 26, 17, 15, color("#667159"));
        eye(81, 22);
        stroke(red, 3, 91, 31, 99, 37);
        break;
      case "pickle":
        oval(50, 32, 45, 25, color("#89ab36"));
        for (const x of [22, 42, 62, 78]) oval(x, 20 + (x % 17), 4, 5, "#466729", 0);
        stroke(cream, 3, 32, 16, 56, 14);
        break;
      case "spill":
        box(2, 24, 96, 37, "#625270");
        oval(50, 23, 38, 19, ink);
        oval(35, 17, 13, 6, blue, 0);
        break;
      case "garlic":
        path(color(cream), 7, 38, 34, 23, 78, 2, 68, 20, 95, 42, 84, 56, 39, 62, 15, 55);
        stroke(brown, 3, 28, 50, 39, 33, 67, 17);
        break;
      case "pretzel":
        for (const [f, d] of [
          [ink, 15],
          [color(brown), 9],
        ] as const)
          stroke(
            f,
            d,
            20,
            41,
            56,
            18,
            72,
            9,
            88,
            16,
            92,
            32,
            77,
            51,
            50,
            56,
            23,
            51,
            8,
            32,
            12,
            16,
            28,
            9,
            44,
            18,
            80,
            41,
          );
        for (const x of [29, 50, 71]) oval(x, 52, 2, 2, cream, 0);
        break;
      case "freight":
        box(2, 12, 44, 32, color(red));
        box(52, 6, 46, 38, gold);
        for (const x of [11, 22, 33, 62, 73, 84]) stroke(ink, 3, x, 17, x, 36);
        stroke(ink, 5, 4, 46, 96, 46);
        for (const x of [12, 36, 64, 88]) wheel(x, 54, 8);
        break;
      case "capsule":
        path(color(cream), 6, 51, 33, 6, 67, 6, 94, 51);
        box(7, 49, 86, 10, red);
        oval(50, 28, 13, 13, blue);
        break;
      case "ambulance":
        stroke(ink, 5, 25, 6, 91, 6, 57, 6, 57, 23);
        stroke(ink, 6, 7, 15, 13, 34, 45, 34);
        box(32, 17, 64, 34, color(cream));
        box(68, 20, 24, 21, blue);
        stroke(blue, 7, 40, 34, 60, 34);
        stroke(blue, 7, 50, 24, 50, 44);
        stroke(ink, 4, 36, 58, 90, 58);
        break;
      case "lunar":
        for (const x of [16, 84]) {
          stroke(ink, 5, x, 56, 50, 21);
          box(x - 12, 55, 24, 7, gold);
        }
        path(color(cream), 23, 23, 35, 4, 63, 4, 77, 23, 70, 37, 30, 37);
        box(37, 12, 26, 13, blue);
        box(24, 33, 52, 12, gold);
        break;
      case "puma":
        stroke(ink, 6, 28, 35, 6, 26, 6, 9);
        for (const x of [28, 58]) box(x, 38, 10, 23, brown);
        oval(44, 36, 32, 15, color("#dc9858"));
        for (const x of [59, 83]) oval(x, 13, 7, 8, brown);
        oval(72, 28, 22, 17, color("#dc9858"));
        eye(81, 23);
        oval(87, 34, 10, 6, cream);
        break;
      case "rickshaw":
        stroke(ink, 5, 13, 42, 20, 10, 62, 10, 67, 42, 96, 32);
        path(color(gold), 6, 18, 21, 4, 61, 4, 74, 18);
        box(9, 32, 58, 15, color(red));
        wheel(35, 47, 15);
        break;
      case "virus":
        for (let i = 0; i < 8; i++) {
          const x = 50 + 39 * Math.cos((i * Math.PI) / 4),
            y = 32 + 25 * Math.sin((i * Math.PI) / 4);
          stroke(ink, 5, 50, 32, x, y);
          oval(x, y, 7, 5, green);
        }
        oval(50, 32, 27, 16, color("#8d64a7"));
        oval(42, 28, 6, 4, cream, 0);
        oval(58, 37, 5, 4, cream, 0);
        break;
      case "mister":
        box(12, 21, 53, 40, color(green));
        box(22, 4, 50, 16, ink);
        stroke(ink, 6, 58, 17, 70, 30);
        for (const y of [5, 13, 22]) stroke(blue, 4, 80, 12, 96, y);
        oval(39, 41, 11, 9, blue);
        break;
      case "golf":
        oval(50, 32, 46, 30, color(cream));
        for (const x of [26, 50, 74]) for (const y of [22, 41]) oval(x, y, 6, 5, "#647481", 0);
        break;
      case "estate":
        box(4, 7, 68, 34, color("#539684"));
        for (const x of [10, 30, 50]) box(x, 11, 16, 18, blue);
        box(3, 31, 94, 20, color("#539684"));
        for (const x of [22, 77]) wheel(x, 51, 10);
        break;
      case "pellets":
        for (const x of [7, 39, 71]) for (const y of [6, 36]) box(x, y, 22, 21, color(brown));
        break;
      case "duck":
        box(20, 5, 52, 30, color(gold));
        for (const x of [24, 48]) box(x, 10, 19, 17, blue);
        path(color(gold), 2, 30, 98, 24, 82, 53, 15, 53);
        for (const x of [25, 72]) wheel(x, 51, 10);
        break;
      case "tanker":
        box(3, 9, 64, 34, color("#b7cbd1"));
        stroke(red, 7, 6, 24, 63, 24);
        box(69, 13, 28, 37, red);
        box(76, 18, 20, 13, blue);
        stroke(ink, 6, 6, 48, 95, 48);
        for (const x of [15, 39, 83]) wheel(x, 52, 10);
        break;
      case "chair":
        stroke(ink, 6, 7, 5, 22, 5, 28, 37, 71, 37, 83, 54, 96, 54);
        box(22, 6, 10, 26, color(blue));
        box(27, 29, 45, 9, color(blue));
        if (name === "power chair") box(43, 38, 23, 14, green);
        wheel(30, 41, 20);
        wheel(75, 55, 7);
        break;
      case "icecart":
        stroke(ink, 5, 27, 35, 27, 13, 82, 13, 82, 35);
        path(color(pink), 12, 22, 27, 3, 82, 3, 96, 22);
        for (const x of [36, 54, 72]) stroke(cream, 6, x, 6, x, 19);
        box(17, 31, 76, 20, cream);
        stroke(ink, 4, 3, 29, 17, 38);
        wheel(32, 52, 10);
        wheel(78, 52, 10);
        break;
      case "crawler":
        box(8, 21, 75, 23, color(gold));
        box(35, 4, 40, 24, blue);
        box(3, 38, 94, 23, ink);
        for (const x of [17, 39, 61, 83]) wheel(x, 49, 11);
        break;
      case "starter":
        box(20, 10, 60, 50, cream);
        box(15, 3, 70, 13, color(red));
        for (const x of [32, 52, 69]) oval(x, 33 + (x % 10), 6, 8, "#e1b06b");
        break;
      case "dough":
        oval(51, 39, 45, 21, color(brown));
        stroke(ink, 10, 4, 24, 92, 9);
        path(gold, 18, 11, 74, 2, 78, 18, 23, 28);
        break;
      case "chocolate":
        box(3, 4, 94, 56, ink);
        for (const x of [7, 37, 67])
          for (const y of [8, 34]) box(x, y, 26, 22, color("#82492b"), 0);
        break;
      case "springs":
        for (const x of [4, 53]) {
          stroke(ink, 6, x + 4, 32, x + 37, 39, x + 5, 48, x + 37, 56, x + 4, 60);
          path(color(green), x, 4, x + 19, 4, x + 21, 17, x + 41, 22, x + 41, 31, x, 31);
        }
        break;
      case "kayak":
        path(color(gold), 1, 32, 21, 7, 78, 7, 99, 32, 78, 57, 21, 57);
        for (const x of [31, 68]) oval(x, 32, 12, 17, ink);
        break;
      case "coracle":
        oval(50, 32, 48, 29, color(brown));
        oval(50, 26, 40, 19, "#e2bf74");
        stroke(ink, 6, 22, 9, 83, 49);
        break;
      case "sampan":
        path(color(brown), 2, 6, 25, 32, 75, 32, 98, 6, 85, 59, 14, 59);
        box(34, 4, 33, 31, cream);
        break;
      case "life":
        oval(50, 32, 48, 29, color(red));
        stroke(cream, 12, 6, 32, 94, 32);
        stroke(cream, 10, 50, 5, 50, 59);
        oval(50, 32, 30, 14, blue);
        break;
      case "gummy":
        for (const x of [32, 68]) for (const y of [13, 51]) oval(x, y, 14, 11, color(green));
        oval(50, 33, 25, 22, color(green));
        eye(41, 27);
        eye(59, 27);
        break;
      case "apple":
        stroke(ink, 8, 50, 36, 50, 61);
        oval(50, 25, 33, 23, color(red));
        oval(35, 17, 6, 7, cream, 0);
        break;
      case "seedmix":
        for (const y of [14, 45])
          for (const x of [15, 38, 61, 84]) oval(x, y, 10, 12, (x + y) % 2 ? color(gold) : brown);
        break;
      case "school":
        oval(50, 25, 24, 23, color("#229c91"));
        box(4, 23, 92, 38, cream);
        for (const x of [18, 78]) box(x, 32, 8, 14, blue);
        oval(50, 46, 11, 14, ink);
        break;
      case "bulk":
        for (const [x, y] of [
          [4, 34],
          [52, 34],
          [28, 5],
        ]) {
          box(x, y, 43, 27, color(brown));
          stroke(cream, 5, x + 20, y + 3, x + 20, y + 23);
        }
        break;
      case "blend":
      case "dip":
        if (k === "blend") stroke(ink, 6, 51, 30, 77, 3);
        oval(50, 25, 45, 13, color(k === "dip" ? green : gold));
        path(cream, 4, 25, 96, 25, 74, 59, 26, 59);
        break;
      case "sauce":
        box(39, 3, 22, 22, gold);
        box(21, 16, 58, 45, color(red));
        box(30, 27, 40, 18, cream);
        break;
      case "platter":
        oval(50, 36, 38, 22, color(gold));
        box(43, 4, 14, 10, ink);
        box(3, 48, 94, 12, cream);
        break;
      case "panda":
        oval(34, 40, 30, 19, color(cream));
        for (const x of [48, 85]) oval(x, 12, 10, 10, ink);
        oval(66, 32, 29, 23, color(cream));
        for (const x of [55, 78]) {
          oval(x, 28, 7, 9, ink);
          oval(x, 27, 3, 3, cream, 0);
        }
        oval(67, 39, 5, 3, ink);
        break;
      case "pad":
        oval(50, 35, 48, 26, color(green));
        path(ink, 50, 32, 96, 40, 81, 53);
        for (let i = 0; i < 5; i++) oval(28 + i * 7, 20 - Math.sin(i * 0.8) * 8, 7, 10, pink, 1);
        oval(42, 21, 10, 6, gold);
        break;
      case "croc":
        path(
          color("#519441"),
          2,
          46,
          22,
          27,
          26,
          16,
          33,
          25,
          42,
          13,
          48,
          23,
          62,
          13,
          70,
          29,
          98,
          32,
          94,
          51,
          64,
          53,
          26,
          50,
        );
        eye(62, 23);
        stroke(ink, 4, 66, 40, 95, 40);
        for (let i = 70; i < 93; i += 8) path(cream, i, 39, i + 6, 39, i + 3, 47);
        break;
      case "monarch":
      case "luna":
      case "moth":
      case "bat": {
        const wing = color(
          k === "luna"
            ? "#96e595"
            : k === "bat"
              ? "#644072"
              : k === "monarch"
                ? "#f17a27"
                : "#c3a182",
        );
        for (const side of [-1, 1]) {
          c.save();
          c.translate(50, 32);
          c.scale(side, 1);
          if (k === "bat") path(wing, 0, 6, 28, -23, 49, -18, 42, 6, 30, 2, 26, 15, 15, 11, 10, 20);
          else {
            path(wing, 1, -5, 32, -29, 47, -24, 37, 0, 20, 4, 36, 11, 30, 24, 16, 22, 4, 6);
            stroke(ink, 3, 5, 0, 33, -17);
            oval(27, -8, 6, 5, cream);
            if (k === "luna") stroke(wing, 6, 18, 17, 8, 29);
          }
          stroke(ink, 3, 0, -5, 9, -23);
          c.restore();
        }
        oval(50, 34, k === "bat" ? 12 : 6, 18, k === "bat" ? brown : ink);
        if (k === "bat") {
          eye(44, 28);
          eye(56, 28);
          oval(50, 38, 6, 4, cream, 0);
        }
        break;
      }
      case "shark":
      case "whale":
        path(color("#687f98"), 3, 8, 26, 30, 4, 58, 10, 32);
        if (k === "shark") path(color("#687f98"), 36, 23, 51, 2, 59, 25);
        oval(59, 34, 39, 21, color(k === "shark" ? "#718da4" : "#edf3fb"));
        oval(64, 44, 30, 9, cream, 0);
        if (k === "whale") oval(81, 22, 14, 13, color("#edf3fb"), 0);
        else stroke(ink, 4, 68, 39, 73, 47, 79, 39, 84, 46, 90, 39);
        eye(80, 29);
        break;
      case "ray":
        stroke(ink, 4, 49, 32, 16, 42, 2, 37);
        path(color("#6891aa"), 22, 32, 50, 2, 97, 32, 50, 62);
        eye(69, 27);
        eye(69, 39);
        break;
      case "horsefish":
        stroke(ink, 16, 56, 17, 38, 33, 62, 45, 50, 55, 33, 53);
        stroke(color(gold), 10, 56, 17, 38, 33, 62, 45, 50, 55, 33, 53);
        path(color(gold), 31, 5, 49, 10, 62, 5, 72, 17, 91, 19, 90, 27, 45, 25);
        eye(59, 16);
        break;
      case "tree":
        box(36, 6, 28, 56, brown);
        for (let i = 0; i < 3; i++)
          path(
            color("#255d46"),
            50,
            2 + i * 10,
            78 + i * 10,
            23 + i * 10,
            22 - i * 10,
            23 + i * 10,
          );
        break;
      case "buck":
      case "pony":
      case "cat":
      case "poodle":
      case "otter": {
        const fur = color(k === "poodle" ? cream : k === "cat" ? "#9c8071" : brown);
        stroke(ink, 9, 24, 40, 9, 33, 6, k === "otter" ? 49 : 14);
        for (const x of [24, 57]) box(x, 42, 10, 20, fur);
        oval(42, 37, 31, 16, fur);
        if (k === "buck")
          for (const x of [66, 83]) stroke(ink, 4, x, 22, x - 6, 9, x - 4, 2, x - 6, 9, x - 14, 4);
        if (k === "cat") path(fur, 53, 29, 53, 5, 73, 19, 91, 5, 92, 31);
        if (k === "pony") {
          for (const x of [22, 34, 45]) oval(x, 32, 4, 4, cream, 0);
          stroke(ink, 7, 51, 27, 63, 12);
        }
        oval(73, 30, 20, 15, fur);
        if (k === "poodle") for (const x of [55, 67, 79]) oval(x, 15, 10, 9, cream, 2);
        eye(79, 26);
        oval(86, 36, 10, 6, cream);
        oval(93, 33, 4, 3, ink, 0);
        if (k === "cat") stroke(ink, 2, 82, 32, 64, 30, 82, 34, 63, 38);
        break;
      }
      case "hen":
      case "turkey":
        if (k === "turkey") for (let i = 0; i < 5; i++) oval(14 + i * 6, 29 - i * 4, 10, 13, brown);
        stroke(ink, 5, 46, 44, 46, 60, 58, 60);
        oval(50, 38, 28, 17, color(k === "hen" ? cream : brown));
        oval(72, 14, 12, 10, red);
        oval(72, 26, 14, 14, color(cream));
        path(gold, 85, 22, 98, 27, 84, 30);
        eye(76, 24);
        break;
      case "turtle":
        for (const x of [24, 59]) for (const y of [13, 51]) oval(x, y, 10, 10, green);
        oval(82, 31, 15, 12, green);
        eye(87, 28);
        oval(42, 32, 32, 22, color("#337452"));
        path(green, 28, 26, 42, 16, 57, 26, 53, 43, 32, 43);
        break;
      case "nymph":
        path(color(green), 46, 36, 14, 31, 4, 19, 8, 45, 40, 56, 71, 39);
        oval(64, 22, 23, 19, "#367b72");
        oval(72, 26, 16, 14, "#f2c28c");
        eye(79, 23);
        break;
      case "bar":
      case "stand":
      case "pew":
        for (const x of [9, 81]) box(x, 20, 10, 42, brown);
        if (k === "stand") {
          box(12, 22, 76, 24, color(brown));
          oval(50, 34, 6, 4, gold);
        }
        if (k === "pew") {
          box(4, 2, 92, 23, color("#9a5836"));
          box(2, 30, 96, 14, color(brown));
        } else {
          box(2, 6, 96, 16, color("#d08d4d"));
          if (k === "bar") box(30, 24, 40, 31, brown);
        }
        break;
      case "dresser":
      case "wardrobe":
      case "sideboard":
        box(4, 2, 92, 60, color(brown));
        if (k === "dresser")
          for (let i = 0; i < 4; i++) {
            box(9, 6 + i * 14, 82, 11, color("#d59a56"), 2);
            stroke(ink, 3, 43, 11 + i * 14, 57, 11 + i * 14);
          }
        else {
          stroke(ink, 4, 50, 4, 50, 60);
          for (const x of [42, 58]) oval(x, 34, 4, 4, gold);
          if (k === "sideboard") box(9, 7, 82, 14, "#da945a");
        }
        break;
      case "canopy":
      case "cot":
        for (const x of [4, 90]) box(x, 4, 6, 57, brown);
        box(4, k === "cot" ? 16 : 34, 92, 15, color(blue));
        box(10, k === "cot" ? 7 : 25, 23, 12, cream);
        if (k === "canopy") box(2, 2, 96, 10, color(blue));
        else stroke(ink, 5, 12, 60, 82, 33, 12, 33, 82, 60);
        break;
      case "chaise":
      case "sofa":
        box(6, 34, 90, 22, color("#c45445"));
        box(3, 7, k === "sofa" ? 94 : 30, 33, color("#d97567"));
        for (const x of [11, 82]) box(x, 52, 7, 10, brown);
        break;
      case "sedan":
      case "compact":
      case "coupe":
      case "suv":
      case "cabrio": {
        const roof = k === "suv" ? 4 : k === "coupe" ? 19 : 10;
        if (k !== "cabrio") path(blue, 12, 35, k === "suv" ? 14 : 30, roof, 60, roof, 81, 35);
        else stroke(blue, 6, 54, 12, 70, 33);
        stroke(ink, 4, 46, k === "cabrio" ? 25 : roof, 46, 34);
        const a = k === "compact" ? 11 : 2;
        box(
          a,
          31,
          100 - a * 2,
          22,
          color(k === "coupe" ? red : k === "suv" ? green : k === "compact" ? blue : gold),
        );
        box(87 - a, 34, 10, 8, cream, 1);
        for (const x of [25, 75]) wheel(x, 51, 10);
        break;
      }
      case "steam":
        box(6, 4, 37, 43, color(red));
        box(11, 10, 23, 16, cream);
        box(39, 22, 54, 26, color("#426982"));
        box(68, 6, 14, 15, ink);
        box(63, 3, 24, 8, ink);
        for (const x of [22, 46, 70]) wheel(x, 51, 10);
        break;
      case "rail":
        path(color(cream), 3, 4, 71, 4, 97, 38, 95, 52, 3, 52);
        stroke(blue, 10, 7, 23, 80, 23);
        stroke(ink, 4, 4, 60, 96, 60);
        break;
      case "pram":
      case "cart":
      case "bike":
        for (const x of [19, 81]) wheel(x, 48, 14);
        stroke(ink, 5, 11, 5, 22, 6, 38, 47, 77, 47);
        if (k === "bike") {
          stroke(color(red), 5, 19, 48, 36, 16, 66, 16, 42, 47, 19, 48);
          stroke(ink, 5, 81, 48, 65, 6, 80, 6);
        } else {
          if (k === "pram") oval(47, 22, 22, 19, color(pink));
          path(color(k === "pram" ? pink : green), 18, 20, 94, 20, 80, 40, 34, 40);
        }
        break;
      case "crane":
        stroke(ink, 4, 7, 6, 88, 6, 56, 6, 56, 22);
        stroke(ink, 7, 11, 15, 13, 31, 55, 31);
        box(49, 16, 46, 23, color(gold));
        box(73, 20, 17, 14, blue);
        stroke(ink, 4, 53, 38, 53, 58, 63, 58, 63, 52);
        break;
      case "drone":
        for (const x of [19, 81])
          for (const y of [12, 52]) {
            stroke(ink, 5, x, y, 50, 32);
            oval(x, y, 17, 9, color("#8dacc2"));
            oval(x, y, 5, 4, ink, 0);
          }
        box(34, 22, 32, 21, color(gold));
        eye(55, 32);
        break;
      case "drums":
        stroke(ink, 5, 8, 59, 20, 18, 81, 18, 93, 59);
        for (const x of [19, 50, 81]) oval(x, 14, 15, 9, color("#567795"));
        oval(50, 42, 22, 20, ink);
        oval(50, 42, 14, 13, cream);
        break;
      case "dragon":
      case "launch":
      case "rescue":
      case "paddle":
      case "catamaran":
      case "foil":
      case "scooter":
      case "trawler":
      case "outrigger":
        path(
          color(k === "dragon" ? red : k === "rescue" ? gold : blue),
          3,
          28,
          98,
          28,
          81,
          58,
          16,
          58,
        );
        if (k === "dragon") {
          path(green, 76, 32, 72, 4, 96, 14, 95, 23, 86, 22, 87, 30);
          eye(82, 14);
        } else if (k === "scooter") {
          stroke(ink, 8, 26, 22, 57, 22, 67, 8);
        } else {
          box(28, 6, 43, 22, cream);
          box(50, 9, 17, 15, blue, 1);
        }
        if (k === "paddle") {
          oval(45, 38, 16, 17, red);
          stroke(cream, 4, 45, 24, 45, 52);
          stroke(cream, 4, 32, 38, 58, 38);
        }
        if (k === "rescue") oval(43, 42, 11, 10, red);
        if (k === "foil") stroke(ink, 6, 29, 46, 29, 61, 76, 61, 76, 46);
        if (k === "trawler") stroke(ink, 4, 13, 32, 30, 4, 6, 7, 6, 24);
        if (k === "catamaran" || k === "outrigger") box(5, 47, 73, 14, gold);
        break;
      case "board":
        oval(50, 36, 48, 23, color(blue));
        stroke(gold, 12, 8, 31, 90, 31);
        break;
      case "ring":
        oval(50, 32, 48, 29, color(red));
        oval(50, 32, 30, 15, cream);
        break;
      case "pepper":
      case "peas":
        path(color(green), 4, 55, 22, 39, 48, 11, 77, 13, 82, 33, 64, 52, 34, 58);
        if (k === "peas") for (const x of [29, 48, 67]) oval(x, 57 - x * 0.4, 9, 11, "#bbdf58");
        stroke(ink, 6, 74, 18, 85, 6, 96, 6);
        break;
      case "ginger":
        for (const [x, y] of [
          [22, 35],
          [42, 20],
          [56, 44],
          [79, 23],
        ])
          oval(x, y, 17, 16, color("#d99642"));
        break;
      case "seeds":
      case "cheese":
        for (const y of [19, 43])
          for (const x of [19, 48, 77]) oval(x, y, 12, k === "seeds" ? 7 : 12, color(cream));
        break;
      case "floss":
        stroke(ink, 6, 48, 35, 48, 61);
        for (const x of [27, 50, 73]) oval(x, 21, 20, 18, color(pink), 2);
        break;
      case "candy":
        path(red, 5, 5, 95, 56, 95, 5, 5, 56);
        oval(50, 32, 24, 29, color(cream));
        stroke(red, 10, 40, 15, 61, 48);
        break;
      case "cracker":
      case "bread":
      case "wrap":
      case "truffle":
      case "bean":
        if (k === "wrap") {
          box(6, 8, 88, 48, color("#d08833"));
          stroke(cream, 5, 22, 12, 46, 50, 66, 12);
        } else if (k === "cracker") box(9, 6, 82, 52, color(gold));
        else
          oval(
            50,
            32,
            k === "truffle" ? 29 : 46,
            27,
            color(k === "truffle" ? "#633222" : k === "bean" ? green : "#e5b769"),
          );
        if (k === "bean") stroke(cream, 7, 23, 30, 34, 42, 53, 41);
        else if (k !== "wrap")
          for (const x of [33, 50, 67])
            for (const y of [23, 42]) oval(x, y, 4, 4, k === "truffle" ? pink : brown, 0);
        break;
      case "herb":
        for (const x of [17, 50, 83]) {
          stroke(ink, 5, 50, 60, x, 16);
          oval(x, 19, 14, 16, color(green));
        }
        break;
      case "spice":
      case "powder":
        box(18, 15, 64, 45, color(k === "spice" ? red : cream));
        box(23, 4, 54, 14, ink);
        for (const x of [35, 50, 65]) oval(x, 11, 4, 4, cream, 0);
        break;
      case "tag":
        path(color(gold), 5, 29, 30, 4, 95, 4, 95, 60, 30, 60);
        oval(24, 31, 6, 6, cream);
        oval(62, 32, 19, 21, gold);
        stroke(ink, 6, 62, 21, 62, 43);
        break;
      case "drink":
        path(color(name === "strawberry shake" ? pink : green), 18, 16, 82, 16, 70, 61, 30, 61);
        stroke(ink, 6, 51, 32, 62, 5, 79, 5);
        oval(27, 16, 12, 10, name === "strawberry shake" ? red : gold);
        break;
      case "rex":
        path(
          color(green),
          2,
          38,
          36,
          29,
          53,
          4,
          95,
          4,
          96,
          23,
          65,
          23,
          56,
          49,
          66,
          59,
          41,
          59,
          39,
          48,
        );
        eye(69, 13);
        break;
      case "bear":
        for (const x of [55, 84]) oval(x, 13, 11, 10, brown);
        oval(36, 40, 32, 20, color(brown));
        oval(69, 31, 26, 22, color(brown));
        eye(78, 25);
        oval(84, 38, 13, 8, cream);
        break;
    }
  c.restore();
  return true;
}
