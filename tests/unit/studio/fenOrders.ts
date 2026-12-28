import assert from "node:assert/strict";
import { chairs, type FenUses, openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { scope } from "./millOrders.ts";

type Kit = "G" | "L" | "S";
export async function fen(
  kit: Kit,
  recent: 1 | 2,
  prior: Partial<FenUses> = {},
  family: "A" | "B" | "C" = "A",
) {
  const b = Object.assign(openingBoard(), prior);
  if (family !== "A") b.sources.F = family;
  b.recent[`F5${family}${kit}`] = recent;
  const o = await openOrders(b, scope);
  const ends = {
    G: ["ETd", "ESa", "EYd", "EBa"],
    L: ["ETl", "ESl", "EYl", "EBl"],
    S: b.positions.slice(2),
  };
  const targets = ["EFc", "EFb", ...ends[kit]];
  for (const i of chairs) {
    const q = o.desk.choices(i).find((c) => c.endpoint === targets[i]);
    assert(q);
    const plan = o.prepare(i, q.path);
    assert(plan);
    assert.equal(o.lock(i, { id: 1, tick: 0, plan }, 500).reason, "sealed");
  }
  assert.equal(o.reveal(500)?.supply.winner, kit);
  return o;
}
