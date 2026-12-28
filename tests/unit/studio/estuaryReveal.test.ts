import assert from "node:assert/strict";
import test from "node:test";
import { openingBoard } from "../../../src/games/edition/atlas/estuary.ts";
import { openOrders } from "../../../src/games/edition/atlas/orders.ts";
import { orderWitness } from "../../../src/games/edition/atlas/witness.ts";

async function open() {
  const desk = await openOrders(openingBoard(), {
    room: 1,
    epoch: 2,
    revision: 1,
    start: 500,
    online: true,
  });
  const plan = desk.prepare(3, ["ESb", "ESl", "ESw"]);
  assert(plan);
  const request = { id: 1, tick: 0, plan };
  const witness = orderWitness();
  const rows = [null, null, null, [plan.quote.path, null], null, null];
  return { desk, request, witness, rows };
}

test("H30 P4 cannot be shown a different reserved Fare or lose a rival seal", async () => {
  const { desk, request, witness, rows } = await open();
  const bad = { reason: "sealed", id: 1, reserved: 0 };
  assert.throws(() => witness.receipt(request, bad));
  assert.throws(() => witness.receipt(request, { ...bad, reserved: 1, reason: "late" }));
  witness.receipt(request, { ...bad, reserved: 1 });
  witness.record(1);
  witness.record(9);
  for (const dropped of [8, 1, 0, 65, 2.5]) assert.throws(() => witness.record(dropped));
  assert.throws(() => witness.replay(desk, 3, 500, rows, 15700));
});
test("H30 a free default needs an elapsed authority window and the exact visible seals", async () => {
  const { desk, request, witness, rows } = await open();
  witness.receipt(request, { reason: "sealed", id: 1, reserved: 1 });
  witness.record(8);
  for (const time of [1001, 15699, undefined, NaN])
    assert.throws(() => witness.replay(desk, 3, 500, rows, time));
  const result = witness.replay(desk, 3, 500, rows, 15700);
  assert.equal(result.orders[3].debit, 1);
  assert.equal(result.orders[0].source, "default");
});
test("H30 identical cost cannot substitute a different paid stop or forge a seat", async () => {
  for (const kind of ["other", "forged", "lost"]) {
    const { desk, request, witness, rows } = await open();
    if (kind !== "forged") witness.receipt(request, { reason: "sealed", id: 1, reserved: 1 });
    if (kind === "other") rows[3] = [["ESb", "ESa", "ESs"], null];
    if (kind === "lost") rows[3] = null;
    witness.record(kind === "lost" ? 0 : 8);
    assert.throws(() => witness.replay(desk, 3, 500, rows, 15700));
  }
});
