import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

// Steward's public allocation only. IDs identify empty positions, never private cases.
// Q16 and Content order at 8cb84630:docs/production2/{verification,content}.md.
const lands = ["M", "O", "B", "T", "C", "F", "Y", "S"] as const;
const inputs = ["pad", "touch", "keyboard-mouse", "keyboard"] as const;
const roles = ["Make", "Run"] as const;
const quotas = {
  ordinary: [4, 3, 3, 3, 3, 3, 3, 3],
  unusual: [1, 2, 2, 2, 2, 2, 2, 2],
  compound: [3, 2, 3, 2, 2, 3, 2, 3],
  stacked: [3, 2, 3, 2, 2, 3, 2, 3],
  improbable: [2, 3, 2, 3, 3, 2, 3, 2],
};
const strata = Object.keys(quotas) as (keyof typeof quotas)[];
const controls = ["invalid", "private", "unsupported", "conflicting"] as const;

function group(cell: number) {
  return { input: inputs[Math.floor(cell / 2)], role: roles[cell % 2] };
}

type Assignment =
  | { kind: "intention"; stratum: keyof typeof quotas }
  | { kind: "control"; stratum: (typeof controls)[number] };

function position(index: number, world: number, cell: number, rotation: number) {
  return {
    id: createHash("sha256").update(`K56a/v1/${index}`).digest("hex").slice(0, 24),
    land: lands[world],
    ...group(cell),
    seat: rotation % 6,
    // Three neutral bands. Shift each cycle so a seat sees all three.
    complexity: (rotation + Math.floor(rotation / 6) + world) % 3,
    // 6 plates × 3 encounters × 3 supplies × 2 starts. Step coprime to 108.
    // K56 still has to bind actual certified opening hashes and the rubric.
    opening: (29 * index) % 108,
  };
}

export type IntentSlot = ReturnType<typeof position> & Assignment;

export function allocateIntentGrid() {
  const grid: IntentSlot[] = [];
  for (let world = 0; world < lands.length; world++) {
    for (let cell = 0; cell < 8; cell++) {
      // Advance the lookup one instrument per land, swap roles in the second half.
      const column = ((cell + 2 * world) % 8) ^ (world >= 4 ? 1 : 0);
      for (const stratum of strata) {
        for (let i = 0; i < quotas[stratum][column]; i++) {
          grid.push({
            ...position(grid.length, world, cell, grid.length + world + cell),
            kind: "intention",
            stratum,
          });
        }
      }
    }
  }
  // One control per distinct land/group pair until all four lots of 15 are filled.
  for (let n = 0; n < 60; n++) {
    const world = n % 8;
    const cell = (world + Math.floor(n / 8)) % 8;
    grid.push({
      ...position(grid.length, world, cell, n + Math.floor(n / 6)),
      kind: "control",
      stratum: controls[Math.floor(n / 15)],
    });
  }
  return grid;
}

export function verifyIntentGrid(grid: unknown) {
  // Compare the entire ordered JSON allocation, including IDs. Never echo a leaked value.
  const expected = allocateIntentGrid();
  if (!isDeepStrictEqual(grid, expected)) throw new Error("Invalid K56a allocation");
  const intentions = expected.filter((slot) => slot.kind === "intention").length;
  return { intentions, controls: expected.length - intentions, attempts: 0, sealed: false };
}

// K56a allocation diagnostic only. Flags carry no claims about elicitation,
// negative-control behavior, timing validity, or any other Q16 qualification.
export function auditTimelyCoverage(flags: unknown) {
  const slots = allocateIntentGrid().filter((row) => row.kind === "intention");
  const invalid = new Error("Invalid timing flags");
  if (!Array.isArray(flags) || flags.length !== slots.length) throw invalid;
  const measured = new Map<string, boolean>();
  for (const flag of flags) {
    if (
      typeof flag?.timely !== "boolean" ||
      typeof flag.id !== "string" ||
      !isDeepStrictEqual(flag, { id: flag.id, timely: flag.timely })
    )
      throw invalid;
    measured.set(flag.id, flag.timely);
  }
  if (slots.some((slot) => !measured.has(slot.id))) throw invalid;
  const groups = Array.from({ length: 8 }, (_, cell) => {
    const { input, role } = group(cell);
    const rows = slots.filter((slot) => slot.input === input && slot.role === role);
    const cells = strata.map((stratum) => {
      const assigned = rows.filter((row) => row.stratum === stratum);
      return {
        input,
        role,
        stratum,
        total: assigned.length,
        timely: assigned.filter((row) => measured.get(row.id)).length,
      };
    });
    return { input, role, cells, timely: cells.reduce((sum, cell) => sum + cell.timely, 0) };
  });
  const cells = groups.flatMap((group) => group.cells);
  const needsDisposition = cells.filter((cell) => cell.timely === 0);
  const belowFloor = groups.filter((group) => group.timely < 70);
  const timely = groups.reduce((sum, group) => sum + group.timely, 0);
  return {
    timely,
    cells,
    needsDisposition,
    belowFloor,
    blocked: timely < 560 || belowFloor.length > 0 || needsDisposition.length > 0,
  };
}
