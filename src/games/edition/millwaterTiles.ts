import { palette, tile } from "./pixelArt";
let cache: ReturnType<typeof makeTiles> | undefined;
export function millwaterTiles() {
  cache ??= makeTiles();
  return cache;
}

// Delay canvas allocation until the first frame. Course checks also import
// the renderer in Node, where there is no document.
function makeTiles() {
  const turf = tile([
    "LLLllllLLlllllll",
    "llGGGlllGGGlllGG",
    "GGglGGGGlGggGGGG",
    "gggGGgggGGg#ggGg",
    "Xgg#gXXggg#ss#gX",
    "S#gX#SS#g#XssS#S",
    "SS#SSSSX#XXSSSSS",
    "XXSSSSXXX#XXXXXX",
  ]);
  const stone = tile([
    "#ssssssssss#ssss",
    "smssSssSSssXsmss",
    "sssssssSsssXssss",
    "SSsssssSsSSXSSSS",
    "XXXXXXXXXXX#XXXX",
    "sssss#ssssssssss",
    "sSSssXsmssssssss",
    "SSSSSXSSsssssSSS",
    "XXXXX#XXXXXXXXXX",
  ]);
  const root = tile([
    "GGGg....ggGgg...",
    ".gggg...gGGg....",
    "..gg....ggg.....",
    "..gGg....g......",
    "..gg.....gg.....",
    "...g............",
  ]);
  const corner = tile([
    "llllllLL",
    "GGGGlllG",
    "gGGGGGgg",
    "ggggggGg",
    "XsSS#gGg",
    "ssSSX#g#",
    "SSSSXXg#",
    "XXXXX#g#",
    "sssmSXg#",
    "sssSSX##",
    "SSSSXX.#",
    "XXXXXX.#",
  ]);

  // A masonry bay with an open arch. The moving water is a separate tile
  // behind the grate, so neighboring bays can run at different phases.
  const arch = tile([
    "LLLLLLLLLLLLLLLLLLLLLLLL",
    "MMMMMMMMMMM#MMMMMMMMMMMM",
    "mmmmmmmmmmm#mmmmmmmmmmmm",
    "###SSSSSSSSSSSSSSSSSS###",
    "mmmXssssXMMMMMMXssssXmmm",
    "ssmXssMMmXMMMMXmmMssXmss",
    "SSSXsMMmmXmmmmXmmmMsXSSS",
    "###XmmmmmXmmmmXmmmmmm###",
    "mmsXmmsXX#ssss#XXsmmXmmm",
    "ssmXXsX##########XsXXmss",
    "SSXmXX##........##XXmXSS",
    "##XmmX#..........#XmmX##",
    "mmXms#............#smXmm",
    "ssXms#............#smXss",
    "SSXss#............#ssXSS",
    "##XXXX............XXXX##",
    "mmmsX#............#Xsmmm",
    "sssSX#............#XSsss",
    "SSSSX#............#XSSSS",
    "####X#............#X####",
    "ssmsX#............#Xsmss",
    "SSssX#............#XssSS",
    "XXXXXX............XXXXXX",
    "######............######",
  ]);
  const foam = tile([
    "...fLLff..fLLff.",
    ".ffLLLLLffLLLLLf",
    "LLLffLLLLLLffLLL",
    "fffAAffffffAAfff",
    "AAaaaaAAaaAAAAaA",
  ]);
  const post = tile([
    "########",
    "#yWWwwb#",
    "#yWwwwb#",
    "#WWbWwb#",
    "#yWbWwb#",
    "#WWwwwb#",
    "#yWwwbb#",
    "########",
  ]);
  const boards = tile([
    "LLLLLLLYLLLLLLLL",
    "yyyyyyybyyyyyyyy",
    "WWWWWWwbWWWWWwWW",
    "wWwwwwwbwwWWwwww",
    "bbbbbbbbbbbbbbbb",
    "##wWWw####wWWw##",
    "..bwwb....bwwb..",
    "...bb.....bbbb..",
  ]);
  const lash = tile([
    "LLLLLL",
    "YyYyYy",
    "yWyWyW",
    "WyWyWy",
    "yWyWyW",
    "WWbWWb",
    "bbbbbb",
    "XwWWbX",
    "XwWwbX",
    ".XwwX.",
  ]);
  const brace = tile([
    "bb.........bWWb.",
    "bWb.......bWWb..",
    ".bWb.....bWWb...",
    "..bWb...bWWb....",
    "...bWb.bWWb.....",
    "....bWbWWb......",
    ".....bWWb.......",
    "......bb........",
  ]);
  const pier = tile([
    "..XSSX..",
    "..XmsX..",
    "..XssX..",
    "..XssX..",
    ".XXssXX.",
    ".XmmmmX.",
    ".XXXXXX.",
    "..XssX..",
    "..XssX..",
    "..XssX..",
    ".XXssXX.",
    ".XmmmmX.",
    ".XXXXXX.",
    "..XssX..",
    "..XssX..",
    "..XssX..",
  ]);
  const trough = tile([
    "ffffffffffffffff",
    "AAffAAAAAAfAAAAA",
    "aaaaaaaaaaaaaaaa",
    "YYYYYYYYYYYYYYYY",
    "OOOOOOOOOOOOOOOO",
    "RRRRRRRRRRRRRRRR",
    "RrrrrrrrrrrrrrrR",
    "rrrrrrrrrrrrrrrr",
    "################",
  ]);
  const collar = tile([
    "ffLLff",
    "AAAAAA",
    "YYYYYY",
    "OORRRO",
    "Rr##rR",
    "R#YY#R",
    "R#OO#R",
    "Rr##rR",
    "rRRRRr",
    ".rrrr.",
    "..##..",
  ]);
  const spout = tile([
    "ffffffffff",
    "AAffAAAAAA",
    "aAAaaYYYYY",
    "aaadYOOOOO",
    "aadYORRRRR",
    "adYORrrrrr",
    "adOrrr####",
    "adRrr#....",
    "adRr#.....",
    "adrr#.....",
    "ad##......",
  ]);

  type Pen = CanvasRenderingContext2D;
  type Ledge = { x: number; y: number; width: number };
  function row(
    c: Pen,
    stamp: HTMLCanvasElement,
    x: number,
    y: number,
    width: number,
    size = 32,
    height = 2 * stamp.height,
  ) {
    const count = Math.max(1, Math.round(width / size));
    const { a, e } = c.getTransform();
    const first = Math.max(0, Math.floor(((-e / a - x) * count) / width));
    const limit = Math.min(count, Math.ceil((((c.canvas.width - e) / a - x) * count) / width));
    for (let i = first; i < limit; i++) {
      const start = Math.round((width * i) / count);
      const end = Math.round((width * (i + 1)) / count);
      c.drawImage(stamp, x + start, y, end - start, height);
    }
  }

  function quay(c: Pen, x: number, y: number, w: number, bottom: number, near: boolean) {
    c.fillStyle = palette.X;
    c.fillRect(x, y, w, bottom - y);
    for (let i = 0; i < 8; i++) row(c, stone, x, y + 12 + i * 18, w, 38);
    row(c, turf, x, y, w);
    for (let i = 20; i < w - 32; i += 96) c.drawImage(root, x + i, y + 7, 32, 18);
    c.save();
    c.translate(near ? x + w : x, y);
    if (!near) c.scale(-1, 1);
    c.drawImage(corner, -16, 0, 16, 24);
    c.restore();
  }

  function waterfall(c: Pen, x: number, y: number, w: number, h: number, frame: number) {
    c.fillStyle = palette.d;
    c.fillRect(x, y, w, h);
    for (let i = 0; i < 5; i++) {
      const left = x + Math.round((w * i) / 5);
      const width = Math.ceil(w / 5);
      c.fillStyle = i % 2 ? palette.a : palette.A;
      c.fillRect(left, y, width, h);
      c.fillStyle = i % 2 ? palette.A : palette.f;
      c.fillRect(left, y + ((frame * 3 + i * 11) % (h - 8)), width, 8);
    }
    c.drawImage(foam, x - 3, y + h - 9, w + 6, 10);
  }

  function sluice(c: Pen, { x, y, width }: Ledge, bank: number, frame: number) {
    const count = Math.round(width / 56);
    const height = bank - y;
    const { a, e } = c.getTransform();
    const first = Math.max(0, Math.floor(((-e / a - x) * count) / width));
    const limit = Math.min(count, Math.ceil((((c.canvas.width - e) / a - x) * count) / width));
    for (let i = first; i < limit; i++) {
      const start = x + Math.round((i * width) / count);
      const w = x + Math.round(((i + 1) * width) / count) - start;
      c.fillStyle = palette.X;
      c.fillRect(start, y, w, height);
      waterfall(c, start + Math.floor(w / 4), y + 23, Math.ceil(w / 2), height - 23, frame + i);
      c.drawImage(arch, start, y, w, height);
    }
  }

  // The recessed piers follow the scenery, while caps and treads stay
  // exactly on the landing coordinates used by the simulation.
  function supports(c: Pen, { x, y, width }: Ledge, floor: Ledge, drift: number) {
    const inset = Math.min(32, width / 5);
    const shift = Math.max(-inset + 9, Math.min(inset - 9, drift));
    for (const center of [x + inset, x + width - inset]) {
      const x0 = Math.max(x, floor.x),
        x1 = Math.min(x + width, floor.x + floor.width);
      const at = Math.max(x0, Math.min(x1 - 18, Math.round(center + shift) - 9));
      c.drawImage(pier, at, y + 5, 18, floor.y - y - 5);
    }
  }

  function wheelDeck(c: Pen, { x, y, width }: Ledge, axle: number, t: number) {
    c.save();
    c.translate(axle, y + 5);
    c.rotate((-Math.floor(t / 70) * Math.PI) / 96);
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      c.drawImage(post, -5, 4, 10, 38);
      c.drawImage(post, -14, 34, 28, 10);
      c.fillStyle = palette.W;
      c.fillRect(-13, 43, 26, 5);
    }
    c.restore();
    row(c, brace, x, y + 9, width, 44, 19);
    row(c, boards, x, y, width);
    for (const end of [x, x + width - 12]) c.drawImage(lash, end, y, 12, 20);
    c.fillStyle = palette.X;
    c.fillRect(axle - 8, y, 16, 16);
    c.fillStyle = palette.y;
    c.fillRect(axle - 5, y + 3, 10, 10);
    c.fillStyle = palette.b;
    c.fillRect(axle - 2, y + 6, 4, 4);
  }

  function flume(c: Pen, { x, y, width }: Ledge, deckY: number, frame: number) {
    waterfall(c, x, y + 6, 16, deckY - y - 6, frame);
    row(c, trough, x + 12, y, width - 12);
    c.drawImage(spout, x, y, 20, 22);
    const joints = Math.round(width / 46);
    for (let i = 1; i <= joints; i++) {
      const at = x + Math.round(((width - 12) * i) / joints);
      c.drawImage(collar, at, y, 12, 22);
      c.fillStyle = palette.L;
      c.fillRect(at - 8 - (frame % 12) * 2, y, 6, 2);
    }
  }

  const bark = tile([
    "################",
    "yyyyWWWWyyyWWWWW",
    "WWWWwwWWWWWWwwWW",
    "wwwbwwwwwwwwwwww",
    "wwwwWWWWwwwbbbww",
    "WWwwwbbwwWWwwwww",
    "wwbbbwwwwwWWWWww",
    "wwwwwwwwwwwwwwwb",
    "bbbwwwbbbbbbwwwb",
    "wwwwwwwwwwwwwwww",
    "bbbbbbbbbbbbbbbb",
    "################",
  ]);
  const rings = tile([
    "...######...",
    "..#wyyyyw#..",
    ".#yYYyyyYy#.",
    "#wyYwwwwYyw#",
    "#yywyyYywyw#",
    "#Yywywwywyy#",
    "#Yywywyywyy#",
    "#yywyyywwyw#",
    "#wyywwwyyyw#",
    ".#wyyyyyyw#.",
    "..#wwwwww#..",
    "...######...",
  ]);
  const crag = tile([
    "################",
    "llGGGlllllGGGGGl",
    "GGggGgGGGggggGgG",
    "ggmgggMMgggmgXgg",
    "msmmMMMMMmmsXSSs",
    "ssmmmmmmmmmsXSSS",
    "sSSssmmsssXSSSSs",
    "sSSSSSSSXXssmmms",
    "XXXXXXSSXssmmsss",
    "mmsSSXXXXSSsssmm",
    "ssSXXmmmssSSSSss",
    "sSSXsssssssSXXSS",
    "SSXXSSSSSXXXXXXX",
    "XXXXXXXXXXXXXXXX",
  ]);
  const shoal = tile([
    ".##############.",
    "#LLMMMMMLLLMMMM#",
    "#MmmmMMmmmmmmss#",
    "#msSSssssssssSX#",
    "#sSXXXSSSSSSXXS#",
    "#SaAffffAAaaaXS#",
    "#aaAAAaaaadSSXX#",
    "#dddaaaaddddddd#",
    "#ddSSSSddddSSSd#",
    "#SSssSSSSSSSSXX#",
    "################",
  ]);
  function obstacle(c: Pen, block: Ledge & { bottom: number; kind: string }) {
    const { x, y, width, bottom, kind } = block;
    const h = bottom - y;
    if (kind === "log") {
      row(c, bark, x, y, width, 60, h);
      c.drawImage(rings, x, y, h, h);
    } else if (kind === "rock") {
      row(c, crag, x, y, width, 66, h);
      for (let i = 10; i < width - 32; i += 103) c.drawImage(root, x + i, y + 8, 32, 20);
    } else c.drawImage(shoal, x, y, width, h);
  }
  function road(c: Pen, x: number, y: number, width: number) {
    row(c, brace, x, y + 10, width, 50, 20);
    row(c, boards, x, y, width);
    for (let i = 20; i < width - 20; i += 48) {
      c.fillStyle = palette.Y;
      c.fillRect(x + i, y + 4, 20, 3);
    }
  }
  // A stepped, copper-roofed pump station sits on the mill plinth.
  // Its riser meets the inlet at the far end of the flume.
  function pumpHouse(c: Pen, channel: Ledge, base: number) {
    const x = channel.x + channel.width - 84;
    const y = channel.y - 54;
    if (
      y * c.getTransform().a + c.getTransform().f > c.canvas.height ||
      base * c.getTransform().a + c.getTransform().f < 0
    )
      return;
    const block = (dx: number, dy: number, w: number, h: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x + dx, y + dy, w, h);
    };
    block(0, 15, 102, base - y - 15, "#27364b");
    for (let i = 20; i < base - y - 9; i += 10) {
      for (let j = 0; j < 4; j++) {
        const start = 4 + j * 24;
        block(start, i, 22, 8, (i + j) % 3 === 0 ? "#6d5362" : "#594761");
        block(start, i, 20, 2, "#85646a");
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = 12 + 28 * i;
      block(a, 25, 20, 22, "#303248");
      block(a + 3, 21, 14, 26, "#303248");
      block(a + 4, 26, 12, 16, "#ed9561");
      block(a + 4, 26, 12, 7, "#ffe699");
      block(a + 9, 24, 3, 20, "#653c47");
      block(a + 2, 32, 16, 3, "#653c47");
      block(a - 2, 44, 24, 4, "#ac7960");
    }
    for (let i = 0; i < 8; i++) {
      block(42 - i * 7, i * 4 - 12, 18 + 14 * i, 5, "#173949");
      block(44 - i * 7, i * 4 - 12, 14 + 14 * i, 3, i % 2 ? "#346472" : "#467578");
      block(44 - i * 7, i * 4 - 12, 7, 3, "#7cb79f");
    }
    block(-10, 20, 122, 6, "#253346");
    block(-10, 20, 122, 2, "#d19a69");
    block(84, 54, 14, base - y - 54, "#322b42");
    block(86, 56, 9, base - y - 56, "#a3563e");
    block(87, 56, 3, base - y - 56, "#f4af62");
    for (let i = 54; i <= base - y - 9; i += 30) {
      block(81, i, 20, 8, "#392f45");
      block(82, i + 1, 18, 3, "#db9153");
    }
  }
  return { pumpHouse, road, obstacle, quay, sluice, wheelDeck, flume, supports };
}
