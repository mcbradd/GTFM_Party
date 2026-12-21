import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { maps } from "../../src/games/gtfm_party/maps.ts";
import type { State } from "../../src/games/gtfm_party/types.ts";
import { adjectives, nouns } from "../../src/games/gtfm_party/words.ts";

Object.defineProperty(globalThis, "Path2D", {
  value: class {
    constructor(publicData: string) {
      Object.assign(this, { publicData });
    }
  },
});
// Load the same vocabulary modules and bundled data as the browser.
const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const { paintBoard } = await server.ssrLoadModule("/src/games/gtfm_party/art.ts");
test.after(() => server.close());

function gradient() {
  return { addColorStop() {} };
}
// Record the offscreen artwork too, so identical noun images fail the distinctness check.
Object.defineProperty(globalThis, "document", {
  value: {
    createElement() {
      const commands: unknown[] = [];
      const canvas = { commands, getContext: () => ctx };
      const ctx: unknown = new Proxy(
        {},
        {
          get: (_, key) =>
            key === "canvas"
              ? canvas
              : key === "createLinearGradient" || key === "createRadialGradient"
                ? gradient
                : (...args: unknown[]) => commands.push([key, ...args]),
          set: (_, key, value) => {
            commands.push([key, value]);
            return true;
          },
        },
      );
      return canvas;
    },
  },
});
function trace(overrides: Partial<State> = {}) {
  const state: State = {
    phase: "race",
    turn: 0,
    start: 0,
    end: 90,
    stamps: [],
    left: 200,
    humans: [],
    scores: [],
    runners: [],
    delta: 0,
    ...overrides,
  };
  const cells: string[][] = Array.from({ length: 91 }, () => []);
  let current = 0;
  let depth = 0;
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get:
      (_, key) =>
      (...args: unknown[]) => {
        if (key === "createLinearGradient") return gradient();
        if (key === "save") depth++;
        if (key === "restore") depth--;
        if (key === "translate" && depth === 2)
          current = Math.floor(Number(args[0]) / 80) + 13 * Math.floor(Number(args[1]) / 80);
        cells[current].push(JSON.stringify([key, ...args]));
      },
    set: (_, key, value) => {
      cells[current].push(JSON.stringify([key, value]));
      return true;
    },
  });
  paintBoard(ctx, state);
  return cells.map((cell) => cell.join(""));
}

test("themed walls, both gates and distant targets appear at their cells", () => {
  for (const [turn, map] of maps.entries()) {
    const plain = trace({ turn, start: -1, end: -1 });
    const gates = trace({ turn });
    assert.notEqual(gates[0], plain[0]);
    assert.notEqual(gates[90], plain[90]);
    for (const wall of map.walls) assert.ok(gates[wall].includes(map.color));
    const targets = trace({ phase: "build", turn, end: -1 });
    assert.equal(targets[1], plain[1]);
    assert.notEqual(targets[90], plain[90]);
  }
});
test("each object and modifier is distinct, and adjacent water replaces fire with steam", () => {
  const symbols = new Set<string>();
  for (const noun of nouns)
    for (const adj of ["", ...adjectives]) {
      const word = `${adj} ${noun}`.trim();
      symbols.add(trace({ stamps: [{ word, cell: 1 }] })[1]);
    }
  assert.equal(symbols.size, nouns.length * (adjectives.length + 1));
  const fire = { word: "fire", cell: 1 };
  assert.notEqual(
    trace({ stamps: [fire] })[1],
    trace({ stamps: [fire, { word: "water", cell: 2 }] })[1],
  );
});
