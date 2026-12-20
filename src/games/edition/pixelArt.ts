// Millwater's original pixel tiles. A dot is transparent. The artwork snaps
// to texels, but the first and last pixels of a run follow the physical span.
export const palette: Record<string, string> = {
  "#": "#152937",
  X: "#21394b",
  S: "#344c62",
  s: "#4b6674",
  m: "#758995",
  M: "#acbcb7",
  L: "#fff3ce",
  g: "#336349",
  G: "#74aa48",
  l: "#d8eb74",
  b: "#4c3034",
  w: "#884632",
  W: "#c3743d",
  y: "#f5ba60",
  r: "#783636",
  R: "#c15b39",
  O: "#ff9150",
  Y: "#ffdf91",
  d: "#194565",
  a: "#206e93",
  A: "#32aec5",
  f: "#8de4df",
};

export function tile(rows: string[], colors = palette) {
  const sprite = document.createElement("canvas");
  sprite.width = Math.max(...rows.map((row) => row.length));
  sprite.height = rows.length;
  const pen = sprite.getContext("2d")!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ".") continue;
      pen.fillStyle = colors[row[x]];
      pen.fillRect(x, y, 1, 1);
    }
  });
  return sprite;
}

// The word painter composes hundreds of shapes, patterns and effects.
// Sample in the object's own coordinate frame so scrolling cannot change
// its texels. Keep one viewport-sized scratch surface per painter, including
// off-body effects such as beams and rain. Labels stay on the main canvas.
export function pixelLayer() {
  let buffer: CanvasRenderingContext2D | undefined;
  return (
    target: CanvasRenderingContext2D,
    at: { x: number; y: number },
    paint: (pen: CanvasRenderingContext2D) => void,
  ) => {
    const { a, e, f } = target.getTransform();
    const { width, height } = target.canvas;
    const unit = Math.max(2, Math.max(width, height) / (a * 1024));
    const w = Math.ceil(width / (a * unit)) + 2,
      h = Math.ceil(height / (a * unit)) + 2;
    const x = at.x + unit * Math.floor((-e / a - at.x) / unit);
    const y = at.y + unit * Math.floor((-f / a - at.y) / unit);
    const pen = (buffer ??= document.createElement("canvas").getContext("2d")!);
    if (pen.canvas.width !== w) pen.canvas.width = w;
    if (pen.canvas.height !== h) pen.canvas.height = h;
    pen.clearRect(0, 0, w, h);
    pen.save();
    pen.setTransform(1 / unit, 0, 0, 1 / unit, -x / unit, -y / unit);
    pen.imageSmoothingEnabled = false;
    paint(pen);
    pen.restore();
    target.save();
    target.imageSmoothingEnabled = false;
    target.drawImage(pen.canvas, x, y, w * unit, h * unit);
    target.restore();
  };
}

export function objectiveTiles() {
  const parcel = tile([
    ".....##...##.....",
    "....#YY#.#YY#....",
    "....#YO###OY#....",
    ".....##RRR##.....",
    ".###############.",
    ".#LYYYYRRRYYYYy#.",
    ".#yyyyyRORyyyyW#.",
    ".###############.",
    "..#YYYyRORyyyy#..",
    "..#YyyyRORyyyW#..",
    "..#yyyyRORyWWW#..",
    "..#WWWWRRRWWWW#..",
    "..#############..",
  ]);
  const lock = tile([
    "....######....",
    "...#LYYYyy#...",
    "..#LY####yy#..",
    "..#Yy#..#Ww#..",
    "..#Yy#..#Ww#..",
    ".############.",
    "#LLYYYYYYYYyy#",
    "#Yyyyy##yyyyW#",
    "#Yyyy####yyyW#",
    "#yyyyy##yyyWW#",
    "#WWWWWWWWWWWW#",
    ".############.",
  ]);
  const flag = tile(
    [
      "#############..........",
      "#OOOOOOOOORRR###.......",
      "#OoooooooorrRRRR###....",
      "#OooooLoooorrrRRRRR###.",
      "#OoooLLLoooooorrrRRRRR#",
      "#OooLLLLLooooooorrr###.",
      "#OoooLLLooooooor###....",
      "#OooooLooooor###.......",
      "#Oooooooor###..........",
      "#Ooooor###.............",
      "#Orr###................",
      "####...................",
    ],
    { ...palette, o: "#ff4937" },
  );
  return { parcel, lock, flag };
}
