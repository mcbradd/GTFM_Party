// Equal pitch on both axes. Only local socket rules and corner clearances
// constrain the field. There is no path search or sequence of objectives.
export const pitch = 375;
const size = 8;
export const rise = pitch * (size - 1);
export const ceiling = -rise - 80;
export const builds = 7; // 8 shared + 7 personal IDs fit the four-bit action fields.
export const required = 3;
const tiles = ["air", "crag", "pine", "stones", "arch", "left", "right"] as const;
type Tile = (typeof tiles)[number];
export type Shelf = { x: number; y: number; width: number; kind: Tile | "mill" };
function fits(a: Tile, b: Tile, vertical: boolean) {
  if (a === "air" && b === "air") return true;
  if (vertical) return a === "arch" ? b === "air" : a !== b;
  if (a === "left" || b === "right") return a === "left" && b === "right";
  return a !== b;
}

// Simple tiled Wave Function Collapse with uniform weights. Propagate
// constraints to a fixed point, retrying alternatives on contradiction.
function collapse(seed: number) {
  let state = Math.imul(seed + 19, 2654435761) >>> 0;
  function pick(n: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((n * state) / 4294967296);
  }
  // Reserve footprints, never connections. A two-by-two open patch
  // gives a winged mount room to turn. The long deck and its clear
  // headroom are independent of both the water and the summit.
  const airX = 2 + pick(4),
    airY = 2 + pick(2);
  const roadX = pick(4),
    roadY = 5;
  const domains = Array.from({ length: size * size }, (_, i) => {
    const x = i % size,
      y = Math.floor(i / size);
    if (y === 0 || i === size * size - 1) return [] as Tile[];
    if (x >= airX && x < airX + 2 && y >= airY && y < airY + 2) return ["air"] as Tile[];
    if (y === roadY && x === roadX) return ["left"] as Tile[];
    if (y === roadY && x === roadX + 1) return ["right"] as Tile[];
    if (y === 3 && x === 0) return ["air"] as Tile[];
    if (y === 2 && x === 0) return ["arch"] as Tile[];
    if (y === 1 && x === 2) return ["pine"] as Tile[];
    return tiles.filter(
      (t) =>
        !(
          (x === 0 && t === "right") ||
          ((x === size - 1 || i === size * size - 2) && t === "left") ||
          (y === size - 1 && t === "arch") ||
          (t === "air" && (x + y + seed) % 2 === 0 && !(y === 3 && x === 0)) ||
          (y === 1 && x < 2 && t !== "air" && t !== "stones")
        ),
    );
  });
  function solve(cells: Tile[][]): Tile[][] | undefined {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = size; i < cells.length - 1; i++) {
        for (const delta of [1, size]) {
          const j = i + delta;
          if (j >= cells.length - 1 || (delta === 1 && j % size === 0)) continue;
          const a = cells[i],
            b = cells[j];
          const left = a.filter((t) => b.some((u) => fits(t, u, delta === size)));
          const right = b.filter((u) => left.some((t) => fits(t, u, delta === size)));
          if (!left.length || !right.length) return;
          if (left.length < a.length || right.length < b.length) {
            changed = true;
            cells[i] = left;
            cells[j] = right;
          }
        }
      }
    }
    const open = cells.map((_, i) => i).filter((i) => cells[i].length > 1);
    if (!open.length) return cells;
    const entropy = Math.min(...open.map((i) => cells[i].length));
    const ties = open.filter((i) => cells[i].length === entropy);
    const i = ties[pick(ties.length)];
    const choices = cells[i].slice();
    while (choices.length) {
      const branch = cells.slice();
      branch[i] = choices.splice(pick(choices.length), 1);
      const result = solve(branch);
      if (result) return result;
    }
  }
  const solved = solve(domains);
  if (!solved) throw Error("Incompatible Millwater tiles");
  return solved;
}
export function field(seed: number, bank: number, mill: number) {
  const shelves: Shelf[] = [];
  for (const [i, domain] of collapse(seed).entries()) {
    const kind = domain[0];
    if (!kind || kind === "air" || kind === "right") continue;
    const x = (i % size) * pitch + pitch / 2;
    const y = bank - Math.floor(i / size) * pitch;
    function add(dx: number, dy: number, width: number) {
      shelves.push({ kind, x: x + dx - width / 2, y: y + dy, width });
    }
    switch (kind) {
      case "pine":
        add(0, -54, 210);
        break;
      case "stones":
        add(-90, 32, 100);
        add(86, -30, 94);
        break;
      case "left":
        add(pitch / 2, 0, 710);
        break;
      case "arch":
        add(0, 32, 284);
        add(0, -112, 130);
        break;
      case "crag":
        add(0, 54, 258);
        break;
    }
  }
  shelves.push({ kind: "mill", x: mill - 62, y: bank - rise, width: 560 });
  return shelves;
}
