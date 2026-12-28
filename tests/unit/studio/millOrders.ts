import assert from "node:assert/strict";
import { chairs, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";

export const scope = {
  pace: "Express",
  room: 3,
  epoch: 1,
  revision: 1,
  start: 500,
  online: true,
} as const;
type Supply = "G" | "L" | "S";
export const owner = { G: "hammerOwner", L: "willowOwner", S: "puntOwner" } as const;
export async function millOrders(
  family: "A" | "B" | "C",
  site: string,
  kit: Supply,
  recent: 1 | 2,
  prior: number | null,
  previous?: { pegOwner: number | null; pinOwner: number | null; rackOwner: number | null },
) {
  const ends = [
    ["EMa", "EMl"],
    ["EMl", "EMw"],
    ["ETw", "ETd", "ETp"],
    ["ESb", "ESa"],
    ["EYw"],
    ["EBb", "EBa"],
  ];
  if (site === "EMw") [ends[0], ends[1]] = [ends[1], ends[0]];
  const b = openingBoard(12, 0, 980);
  if (family !== "A") b.sources.M = family;
  b.recent[`M1${family}${kit}`] = recent;
  if (family === "B" && kit !== "G") b.hammerOwner = 5;
  b[owner[kit]] = prior;
  if (previous) {
    b.pegOwner = previous.pegOwner;
    b.pinOwner = previous.pinOwner;
    b.rackOwner = previous.rackOwner;
  }
  b.cargo.M = { seat: 0, mark: kit };
  b.positions = ends.map((p) => p[0]);
  const orders = await openOrders(b, scope);
  for (const i of [...chairs].reverse()) {
    const plan = orders.prepare(i, ends[i]);
    assert(plan, ends[i].join("-"));
    assert.equal(orders.lock(i, { id: 1, tick: 0, plan }, 500).reason, "sealed");
  }
  const arrival = orders.reveal(500);
  assert.equal(arrival?.played, family);
  assert.equal(arrival?.supply.winner, kit);
  return orders;
}
