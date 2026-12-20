import { pitch, type Shelf, type Bearing } from "./collapse";

// Recessed structural plane. Only the brighter caps project into the
// runners' plane. Cache in world pixels so scrolling never changes a joint.
const art = new WeakMap<Shelf, HTMLCanvasElement>();
export function foundation(c: CanvasRenderingContext2D, p: Shelf) {
  const floor = Math.max(...p.bearings.map((b) => b.floor));
  const { a, e, f } = c.getTransform();
  if (
    (p.x + p.width) * a + e < 0 ||
    p.x * a + e > c.canvas.width ||
    floor * a + f < 0 ||
    p.y * a + f > c.canvas.height
  )
    return;
  let sprite = art.get(p);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = Math.ceil(p.width / 3);
    sprite.height = Math.ceil((floor - p.y) / 3);
    const pen = sprite.getContext("2d");
    if (!pen) throw Error("Missing foundation canvas");
    for (const base of p.bearings) paint(pen, p, base);
    art.set(p, sprite);
  }
  c.drawImage(sprite, p.x, p.y, p.width, sprite.height * 3);
}
function paint(c: CanvasRenderingContext2D, p: Shelf, base: Bearing) {
  const scale = c.canvas.width / p.width;
  const cx = Math.round((base.x - p.x) * scale);
  const h = Math.ceil((base.floor - p.y) / 3);
  let seed = base.x * 73 + p.y;
  function pick(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const dark = "#283c53",
    shade = "#354f67",
    stone = "#516881",
    light = "#748998",
    sun = "#acaba0";
  const coal = "#34354d",
    oak = "#75494a",
    wood = "#985f4d",
    honey = "#d89859";
  const rect = (x: number, y: number, w: number, d: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(cx + x, y, w, d);
  };
  function beam(x: number, y: number, u: number, v: number, w: number, a: string, b: string) {
    for (let j = 0; j <= v - y; j++) {
      const at = x + Math.round(((u - x) * j) / (v - y));
      rect(at, y + j, w, 1, a);
      rect(at, y + j, 1, 1, b);
    }
  }
  function ivy(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      rect(x, y + i, 1, 1, "#234951");
      if (i % 3 === 0) {
        const d = pick(2) ? -2 : 0;
        rect(x + d, y + i, 3, 2, "#34665c");
        rect(x + d, y + i, 2, 1, i < n / 2 ? "#92ae61" : "#56865e");
      }
    }
  }
  function sill(x: number, y: number, w: number) {
    rect(x, y, w, 5, dark);
    rect(x + 1, y, w - 2, 3, stone);
    rect(x + 1, y, w - 3, 1, light);
    rect(x + 1, y, Math.floor(w / 4), 1, sun);
  }
  function pier(x: number, y: number, w: number, end: number) {
    rect(x, y, w, end - y, dark);
    for (let j = y; j < end; j += 5) {
      rect(x + 1, j, w - 4, 4, shade);
      rect(x + 1, j, pick(3) + 2, 4, stone);
      rect(x + 1, j, 1, 4, light);
      rect(x + 4 + pick(w - 6), j, 1, 4, dark);
      if (j % 3 === 0) rect(x + 2, j, 4, 1, light);
    }
    sill(x - 2, end - 6, w + 4);
    rect(x - 3, end - 2, w + 6, 2, dark);
  }
  function arch(r: number, top: number, foot: number) {
    const inner = r - 9;
    for (const x of [-r, r - 9]) {
      pier(x, top + inner, 9, foot);
      sill(x - 2, top + inner - 3, 13);
    }
    for (let x = -r; x < r; x++) {
      const u = Math.abs(x + 0.5);
      const drop = Math.round(inner - Math.sqrt(Math.max(0, inner * inner - u * u)));
      const y = top + drop;
      rect(x, 0, 1, y, dark);
      rect(x, top - 8, 1, drop + 5, shade);
      rect(x, y - 9, 1, 6, stone);
      rect(x, y - 9, 1, 1, light);
      if (x % 5 === 0) rect(x, y - 9, 1, 6, shade);
    }
    rect(-3, top - 10, 6, 10, dark);
    rect(-2, top - 10, 4, 9, sun);
    rect(-1, top - 9, 3, 7, light);
  }
  if (p.kind === "pine" || p.kind === "left") {
    // A framed bent carries each end. The splayed shoes sit inside the
    // deck beneath, including when it is narrower than the one above.
    const end = h - 8;
    const tiers = Math.max(1, Math.round((end - 20) / 28));
    for (let i = 0; i < tiers; i++) {
      const a = 18 + Math.round(((end - 18) * i) / tiers),
        b = 18 + Math.round(((end - 18) * (i + 1)) / tiers);
      beam(-14, a, 11, b, 4, coal, oak);
      beam(11, a, -14, b, 4, oak, wood);
      rect(-16, a, 32, 4, coal);
      rect(-16, a, 32, 1, wood);
      rect(-1, Math.floor((a + b) / 2), 3, 3, coal);
      rect(-1, Math.floor((a + b) / 2), 1, 1, honey);
    }
    for (const side of [-1, 1]) {
      const x = side * 14 - 3;
      beam(side * (p.kind === "left" ? 48 : 33) - 3, 6, x, 32, 6, coal, wood);
      beam(side * (p.kind === "left" ? 48 : 33) - 1, 6, x + 2, 32, 2, oak, oak);
      rect(x, 6, 6, end, coal);
      rect(x + 1, 6, 4, end, oak);
      rect(x + 1, 6, 1, end, wood);
      for (let i = 18; i < end - 4; i += 28) {
        rect(x - 1, i, 8, 4, coal);
        rect(x, i + 1, 6, 1, honey);
        rect(x + 2, i + 2, 3, 1, wood);
      }
      if (base.foot === "pine" || base.foot === "left") {
        rect(x - 2, end - 2, 10, 10, coal);
        rect(x - 1, end - 2, 7, 7, oak);
        for (const at of [end - 1, end + 3]) rect(x - 2, at, 10, 1, honey);
      } else pier(x - 2, end - 3, 10, h);
    }
    rect(-35, 7, 70, 7, coal);
    rect(-35, 8, 70, 3, oak);
    rect(-34, 8, 67, 1, wood);
    if (p.kind === "pine") for (let i = 0; i < 5; i++) ivy(pick(60) - 30, 11, 5 + pick(14));
  } else if (p.kind === "stones") {
    pier(-7, 6, 14, h);
    sill(-12, 8, 24);
    sill(-10, 13, 20);
  } else if (p.kind === "arch" || p.kind === "mill" || p.kind === "viaduct") {
    const r = p.width < 180 ? 19 : p.kind === "arch" ? 36 : 49;
    arch(r, p.width < 180 ? 21 : 32, h);
    if (r > 40) {
      for (const side of [-1, 1]) {
        const x = side * (r - 5);
        pier(x - 7, 14, 14, h);
        for (let j = 33; j < h - 19; j += 32) {
          sill(x - 9, j, 18);
          rect(x - 3, j + 9, 6, 13, dark);
          rect(x - 2, j + 7, 4, 2, dark);
          rect(x - 1, j + 10, 2, 9, "#bb795c");
          rect(x - 1, j + 10, 2, 5, "#ffcf79");
          rect(x - 2, j + 14, 4, 1, dark);
        }
      }
      // A clock bay interrupts the repeating aqueduct. The arch frame
      // and spandrels carry its dial, with the masonry still open below.
      if (p.kind === "viaduct" && Math.round(-p.y / pitch) === 3) {
        rect(-42, 12, 84, 62, shade);
        for (const side of [-1, 1]) {
          beam(side * 39, 18, side * 18, 54, 4, stone, light);
          beam(side * 18, 54, side * 39, 78, 4, stone, light);
        }
        sill(-53, 69, 106);
        for (let y = -25; y <= 25; y++)
          for (let x = -25; x <= 25; x++) {
            const d = x * x + y * y;
            if (d > 625) continue;
            rect(
              x,
              y + 44,
              1,
              1,
              d > 555 ? dark : d > 470 ? honey : d > 385 ? coal : d > 300 ? "#e7ac67" : "#ffe3a0",
            );
          }
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * i) / 6;
          rect(Math.round(17 * Math.sin(a)) - 1, 43 + Math.round(17 * Math.cos(a)), 2, 3, oak);
        }
        beam(8, 31, -1, 44, 3, coal, coal);
        beam(-10, 38, -1, 44, 3, coal, coal);
        rect(-2, 42, 5, 5, oak);
        rect(-1, 43, 3, 3, honey);
      }
      if (p.kind === "mill" || (p.kind === "viaduct" && base.foot === "bank")) {
        for (const side of [-1, 1]) {
          const x = 44 * side;
          rect(x - 10, 26, 20, 3, coal);
          rect(x - 9, 26, 18, 1, honey);
          for (let dx = -7; dx <= 7; dx++) {
            const length = 43 - Math.abs(dx);
            rect(
              x + dx,
              29,
              1,
              length,
              Math.abs(dx) === 6 ? honey : dx < 0 ? "#bb5147" : "#933f44",
            );
            rect(x + dx, 29 + length - 4, 1, 2, honey);
            if (Math.abs(dx) < 6) rect(x + dx, 44 + Math.abs(dx), 1, 3, "#ffdc87");
          }
        }
      }
      if (p.kind === "mill") {
        for (const side of [-1, 1]) {
          beam(side * 80 - 4, 12, side * 44 - 4, 43, 9, shade, light);
        }
        sill(-82, 14, 164);
        sill(-76, 19, 152);
      }
    }
    for (let i = 0; i < 7; i++) ivy(pick(r * 2) - r, 14, pick(14) + 4);
  } else {
    // Stepped strata, fractured edges and a splayed toe. Hold a solid
    // central core even where the outside face has weathered away.
    const r = Math.min(Math.floor(cx) - 5, 30 + pick(6));
    let edge = 0;
    for (let y = 6; y < h; y++) {
      if (y % 5 === 0) edge = pick(4);
      const w = r + edge - Math.min(9, Math.floor(y / 5), Math.floor((h - y) / 6));
      rect(-w, y, 2 * w, 1, dark);
      const bend = Math.round(3 * Math.sin(y * 0.09));
      rect(-w + 2, y, w + 10 + bend, 1, shade);
      rect(-w + 2, y, 6 + edge, 1, stone);
      rect(-w + 2, y, 2, 1, light);
      if (y % 19 < 14) rect(-w + 14, y, 2 + edge, 1, stone);
      if (y % 23 === 0) rect(-w, y, w + pick(12), 1, dark);
      if (y % 7 === 0) rect(-w + pick(w), y, pick(6) + 2, 1, stone);
    }
    for (let i = 0; i < 10; i++) ivy(pick(64) - 32, 14, 5 + pick(24));
  }
  if (p.kind === "crag" && base.foot !== "bed") {
    // Small facets of fallen rock tie the cliff toe into the turf.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = side * (23 + pick(9)) - 3;
        const y = h - 4 - pick(6);
        rect(x, y + 2, 8, h - y - 2, shade);
        rect(x + 1, y, 6, 3, stone);
        rect(x + 1, y, 4, 1, light);
        rect(x, h - 2, 8, 2, "#31565a");
      }
    }
  } else if (base.foot === "bed" && p.kind !== "stones") {
    // Broaden the toe below the waterline.
    const radius = Math.floor(base.half / 3) - 1;
    rect(-radius, h - 6, radius * 2, 6, shade);
    sill(1 - radius, h - 6, 2 * radius - 2);
  }
}
