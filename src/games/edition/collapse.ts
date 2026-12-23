import { rangeFor } from "./random.ts";

// Equal pitch on both axes. Only local socket rules and corner clearances
// constrain the field. There is no path search or sequence of objectives.
export const pitch = 375;
const size = 8;
export const rise = pitch * (size - 1);
export const ceiling = -rise - 80;

export const required = 3;
const tiles = ["air", "crag", "pine", "stones", "arch", "left", "right"] as const;
type Tile = (typeof tiles)[number];
type Surface = Exclude<Tile, "air" | "right"> | "mill" | "viaduct" | "balcony";
// Clearance from the centre of each structural joint, including its shoes.
const bearingHalf: Record<Surface, number> = {
  mill: 180,
  viaduct: 180,
  balcony: 12,
  stones: 33,
  pine: 70,
  left: 70,
  arch: 117,
  crag: 117,
};
export type Bearing = { x: number; half: number; floor: number; foot: Surface | "bank" | "bed" };
export type Shelf = {
  attachmentPoint: "Single";
  rigidity: 8 | 10;
  x: number;
  y: number;
  width: number;
  kind: Surface;
  bearings: Bearing[];
};
function fits(a: Tile, b: Tile, vertical: boolean) {
  if (a === "air" && b === "air") return true;
  // a is below b. Only a full point of contact can carry the next storey.
  // Heavy rock cannot bear on timber. Split pinnacles and arches terminate a stack.
  if (vertical) {
    if (b === "air") return true;
    if (a === "air" || a === "arch" || a === "stones") return false;
    if (b === "crag" || b === "arch" || b === "stones") return a === "crag";
    return a !== b || a === "pine";
  }
  if (a === "left" || b === "right") return a === "left" && b === "right";
  return a === "crag" || a === "pine" || a !== b;
}

type District = { tiers: number; mill: number; quay: number };

// Reserve a whole open column at the first channel. The adjacent shore
// can be a low arch, an isolated outcrop or a load-bearing road approach.
// Leave room for the mill landing even when the mill moves inland.
function districts(seed: number, layout: District): Tile[][] {
  const draw = rangeFor(seed, 12);
  const open = draw(1, 2);
  const shore = 3 - open;
  const road = draw(open + 1, 4);
  const roadY = draw(3, 6);
  const arch = road !== shore && draw(0, 1) ? shore : 0;
  const height = Array.from({ length: size }, () => draw(1, 6));
  height[open] = 0;
  height[0] = draw(1, 4);
  height[arch] = draw(2, 4);
  height[road] = height[road + 1] = roadY;
  // Reserve the flight valley above two adjacent low or absent stacks.
  height[6] = layout.mill < 2810 ? 0 : draw(0, 2);
  if (road < 4) height[5] = draw(0, 2);
  else if (open === 1) height[2] = Math.min(height[2], 3);
  else height[3] = draw(0, 3);
  height[7] = layout.tiers - 1;
  return height.flatMap((_, y) =>
    height.map((top, x): Tile[] => {
      if (!y || (x === 7 && y === 7)) return [];
      if (y > top) return ["air"];
      if (x === 7) return ["crag"];
      if (x === arch) return [y === top ? "arch" : "crag"];
      if (!x && y === 1) return ["crag"];
      if (y === roadY && x === road) return ["left"];
      if (y === roadY && x === road + 1) return ["right"];
      return tiles.filter(
        (t) => t !== "air" && !(x === 0 && t === "right") && !(x >= 6 && t === "left"),
      );
    }),
  );
}

// Simple tiled Wave Function Collapse with uniform weights. Propagate
// constraints to a fixed point, retrying alternatives on contradiction.
function collapse(seed: number, layout?: District) {
  let state = Math.imul(seed + 19, 2654435761) >>> 0;
  function pick(n: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((n * state) / 4294967296);
  }
  // Reserve footprints, never connections. A two-by-two open patch
  // gives a winged mount room to turn. The long deck and its clear
  // headroom are independent of both the water and the summit.
  const airX = 3 + pick(3);
  const roadX = 1 + pick(airX - 2);
  const roadY = 4 + pick(3);
  // A valley stays open all the way to the sky. Vary the skyline on
  // either side, keeping full masonry beneath the mill and both road ends.
  const heights = Array.from({ length: size }, () => 3 + pick(5));
  heights[0] = 2;
  heights[airX] = 1 + pick(2);
  heights[airX + 1] = 1 + pick(2);
  heights[roadX] = heights[roadX + 1] = roadY;
  heights[7] = 6;
  const domains = layout
    ? districts(seed, layout)
    : Array.from({ length: size * size }, (_, i) => {
        const x = i % size,
          y = Math.floor(i / size);
        if (y === 0 || i === size * size - 1) return [] as Tile[];
        if (y > heights[x]) return ["air"] as Tile[];
        // Open trestles preserve sightlines through the starting channel.
        // Rocky banks anchor both shores before timber can grow above them.
        if (x === 1 && y === 1) return ["pine"] as Tile[];
        if ((x === 2 || x === 6) && y <= Math.min(2, heights[x])) return ["crag"] as Tile[];
        if (x === 7) return ["crag"] as Tile[];
        if (y === roadY && x === roadX) return ["left"] as Tile[];
        if (y === roadY && x === roadX + 1) return ["right"] as Tile[];
        if (y === 2 && x === 0) return ["arch"] as Tile[];
        return tiles.filter(
          (t) => t !== "air" && !(x === 0 && t === "right") && !(x >= 6 && t === "left"),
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
export function field(
  seed: number,
  bank: number,
  mill: number,
  bed: (x: number, half: number) => number,
  tower: { upperOffset: number; landingWidth: number; procedural: boolean; layout?: District },
) {
  const shelves: Shelf[] = [];
  const below: Shelf[] = [];
  const draw = rangeFor(seed, 7);
  const bedrock = rangeFor(seed, 8);
  // Slide whole columns, keeping the paired road and each load path aligned.
  const shifts = Array.from({ length: size }, (_, i) =>
    tower.procedural && i > 0 && i < 7 ? bedrock(-16, 16) : 0,
  );

  // Each column carries a load through a spine shared by every socket.
  // A double-width deck needs independent left and right abutments.
  const roof = (tower.layout?.tiers ?? size - 1) * size + size - 1;
  for (const [i, domain] of collapse(seed, tower.layout).entries()) {
    const kind =
      i === roof ? "mill" : i % size === size - 1 && domain[0] === "crag" ? "viaduct" : domain[0];
    if (!kind || kind === "air" || kind === "right") continue;
    const col = i % size;
    const first = i < size * 2;
    const x =
      col === 7
        ? mill + 218 + (first ? 0 : tower.upperOffset)
        : col === 0 && tower.layout
          ? tower.layout.quay
          : Math.round((col + 0.5) * pitch) + shifts[col];
    const jitter = ((Math.imul(seed + 37 * i, 0x45d9f3b) >>> 16) % 97) - 48;
    const level = Math.floor(i / size);
    const offset = col !== 7 ? jitter : tower.procedural && kind !== "mill" ? draw(-10, 10) : 0;
    const y = bank - level * pitch + offset;
    const halfWidth = bearingHalf[kind];
    function support(column: number, at: number): Bearing {
      const p = below[column];
      const half = p?.kind === "arch" ? 72 : halfWidth;
      if (!p) {
        if (i >= size * 2) throw Error("Missing foundation");
        const floor = bed(at, half);
        return { x: at, half, floor, foot: floor === bank ? "bank" : "bed" };
      }
      if (at - half < p.x || at + half > p.x + p.width) throw Error("Insufficient bearing");
      return { x: at, half, floor: p.y, foot: p.kind };
    }
    function add(
      surface: Surface,
      center: number,
      top: number,
      width: number,
      bearings: Bearing[],
    ) {
      const p: Shelf = {
        attachmentPoint: "Single",
        rigidity: surface === "pine" ? 8 : 10,
        kind: surface,
        x: center - width / 2,
        y: top,
        width,
        bearings,
      };
      shelves.push(p);
      below[col] = p;
      return p;
    }
    const base = support(col, x);
    switch (kind) {
      case "mill":
        add(kind, x, y, tower.procedural ? draw(264, 290) * 2 : 560, [base]);
        break;
      case "left": {
        const other = x + 374 + shifts[col + 1] - shifts[col];
        below[col + 1] = add(kind, (x + other) / 2, y, 710, [base, support(col + 1, other)]);
        break;
      }
      case "arch":
        add(kind, x, y + 32, 284, [base]);
        add(kind, x, y - 112, 144, [support(col, x)]);
        break;
      case "pine":
        add(kind, x, y - 54, 236, [base]);
        break;
      case "stones": {
        const other = support(col, x + 78);
        add(kind, x - 78, y + 32, 100, [support(col, x - 78)]);
        add(kind, x + 78, y - 30, 94, [other]);
        break;
      }
      case "viaduct":
        add(
          kind,
          x,
          y + 54,
          first ? tower.landingWidth : tower.procedural ? draw(182, 196) * 2 : 368,
          [base],
        );
        break;
      case "crag":
        add(kind, x, y + 54, 280 + (jitter % 22) * 2, [base]);
        break;
    }
  }
  return shelves;
}

// The entrance still needs a creation. Above it the arch piers carry
// alternating short stone corbels and wider timber work platforms. Both
// sides meet the main deck. No path or player assignment is stored.
export function galleries(shelves: Shelf[], seed: number, procedural = false) {
  const draw = rangeFor(seed, 9);
  const platforms: Shelf[] = [];
  for (const cap of shelves) {
    if (cap.kind !== "viaduct" && cap.kind !== "mill") continue;
    const b = cap.bearings[0];
    if (b.foot !== "viaduct") continue;
    const height = b.floor - cap.y;
    const variant = Math.imul(seed + b.floor, 0x45d9f3b) >>> 0;
    for (const side of [-1, 1]) {
      const short = side === (variant & 256 ? 1 : -1);
      const count = Math.ceil(height / 75) + (short ? 0 : 1);
      for (let step = 1; step < count; step++) {
        const pier = b.x + side * 120;
        const width = procedural ? (short ? draw(40, 45) : draw(65, 72)) * 2 : short ? 80 : 138;
        const offset = (short ? 42 : 20) + ((variant >>> (step * 3)) % 6);
        const x = pier + (step % 2 ? offset : -offset) * side - width / 2;
        const y = b.floor - Math.round((step * height) / count);
        const joint = Math.max(x + 10, Math.min(x + width - 10, pier));
        platforms.push({
          kind: "balcony",
          x,
          y,
          width,
          attachmentPoint: "Single",
          rigidity: short ? 10 : 8,
          bearings: [{ x: joint, floor: y + 20, half: 10, foot: "viaduct" }],
        });
      }
    }
  }
  shelves.push(...platforms);
}
