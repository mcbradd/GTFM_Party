import assert from "node:assert/strict";
import test from "node:test";
import { type Arm, ferryTrial, verifyTrial } from "../../../scripts/studio/ferryTrial.ts";

const arms: Arm[] = ["go", "wait", "stock", "follow", "deny", "recover"];
test("G28c Undo preserves the jump attempt, and a lower ceiling changes the winner", async () => {
  const orders: Arm[] = ["stock", "remove", "block", "stock", "remove", "block"];
  const trial = await ferryTrial(orders);
  for (const offset of [0, 3]) {
    const [stock, remove, block] = trial.rounds.slice(offset);
    const press = (r: typeof stock) => r.controls[r.maker].find((m) => m.jump);
    assert(press(stock));
    assert.deepEqual(press(remove), press(stock));
    assert.deepEqual(press(block), press(stock));
    assert.deepEqual(remove.opening, []);
    assert.equal(remove.boosted[remove.maker], false);
    assert.equal(remove.middle[remove.maker], true);
    assert.equal(stock.middle[stock.maker], false);
    assert.equal(stock.boosted[stock.maker], true);
    assert.equal(block.boosted[block.maker], false);
    assert.deepEqual(block.points, [1, 1, 1, 1, 1, 1]);
    assert.equal(block.spent[(block.maker + 1) % 6], 1);
  }
});
test("G28b Pin Ferry real starts and response, independent clock, denial and replay", async () => {
  const trial = await ferryTrial(arms);
  const { rounds } = trial;
  assert.equal(rounds.length, 6);
  const [go, wait, stock, follow, deny, recover] = rounds;
  assert.deepEqual(go.ticks, Array(6).fill(1685));
  assert.deepEqual(go.ticks, wait.ticks);
  assert.equal(go.makeTicks, 1);
  assert.equal(wait.makeTicks, stock.makeTicks);
  assert.equal(stock.makeTicks, follow.makeTicks);
  assert.equal(stock.ticks[2], 1027);
  assert.equal(stock.points[2], 6);
  assert.deepEqual(follow.ticks, Array(6).fill(1027));
  assert.equal(follow.points[3], 1);
  assert.equal(
    deny.spent.reduce((a, b) => a + b),
    1,
  );
  assert(deny.events.some((e) => e.reason === "claimed"));
  assert(deny.ticks.every((t) => t === 1685));
  assert.deepEqual(recover.ticks, Array(6).fill(1027));
  assert(recover.events.some((e) => e.reason === "claimed"));
  assert.equal(
    recover.spent.reduce((a, b) => a + b),
    1,
  );
  assert.deepEqual(trial.qualification, { starts: 1, qualified: false });
  const repeat = await ferryTrial(arms, true);
  verifyTrial(arms, trial, repeat);
  const bad = structuredClone(trial);
  bad.rounds[2].points[2] = 1;
  assert.throws(() => verifyTrial(arms, trial, bad));
  assert.throws(() => verifyTrial(arms, bad, bad));
  assert.throws(() => verifyTrial(arms, trial, { ...repeat, draw: "other" }));
  assert.throws(() =>
    verifyTrial(arms, trial, { ...repeat, qualification: { starts: 6, qualified: true } }),
  );
  assert.throws(() => verifyTrial([...arms].reverse(), trial, trial));
  await assert.rejects(ferryTrial(arms.slice(1)));
});

test("G28e the post stops Right and the lip jump, and every seat can copy a two-spring retreat", async () => {
  const orders: Arm[] = ["direct", "stock", "block", "retreat", "copy", "without"];
  const trial = await ferryTrial(orders);
  const [direct, stock, block, retreat, copy, without] = trial.rounds;
  assert.deepEqual(direct.middle, Array(6).fill(true));
  assert.deepEqual(direct.ticks.slice(4), [1532, 1532]);
  for (const seat of [0, 1, 2, 3]) {
    const wall = direct.post[seat];
    assert(wall !== null);
    const controls = direct.controls[seat];
    assert.equal(controls[0].axis, 1);
    const turn = controls.find((c) => c.axis === -1);
    assert(turn && turn.tick > wall);
    assert.equal(controls.find((c) => c.jump)?.tick, seat < 2 ? undefined : 538);
  }

  for (const row of [stock, block, retreat, copy, without]) {
    assert.deepEqual(row.opening, stock.opening);
    assert.equal(row.makeTicks, stock.makeTicks);
  }
  assert.equal(stock.points[stock.maker], 6);
  assert.equal(block.points[block.maker], 1);
  assert.equal(retreat.points[retreat.maker], 6);
  assert.equal(retreat.middle[retreat.maker], false);
  assert.equal(without.middle[without.maker], true);
  assert.equal(without.boosted[without.maker], false);
  const slow = without.ticks[without.maker],
    fast = retreat.ticks[retreat.maker];
  assert(slow !== null && fast !== null && slow > fast);
  const approach = (row: typeof retreat) => row.controls[row.maker].filter((c) => c.tick <= 612);
  assert.deepEqual(approach(without), approach(retreat));
  // Crossing the takeoff longitude on the bottom road cannot trigger another Jump.
  assert.deepEqual(
    without.controls[without.maker].filter((c) => c.jump),
    retreat.controls[retreat.maker].filter((c) => c.jump),
  );
  assert.equal(approach(retreat).find((c) => c.jump)?.tick, 583);
  for (const row of [retreat, copy, without]) {
    const rival = (row.maker + 1) % 6;
    const accepted = row.events.filter((e) => e.phase === "run" && e.reason === "accepted");
    const payments = [[rival, 485]];
    if (row !== without) payments.push([row.maker, 563]);
    assert.deepEqual(
      accepted.map((e) => [e.seat, e.tick]),
      payments,
    );
    assert.deepEqual(
      row.spent,
      row.spent.map((_, i) => Number(payments.some(([seat]) => i === seat))),
    );
  }
  for (const [seat, moves] of copy.controls.entries()) {
    assert.deepEqual(moves, copy.controls[copy.maker]);
    assert.equal(copy.ticks[seat], 1184);
    assert.equal(copy.points[seat], Number(seat === copy.maker));
    assert.equal(copy.middle[seat], false);
    assert.deepEqual(copy.boosts[seat], [
      { tick: 612, id: 16 + 3 * copy.maker },
      { tick: 678, id: 16 + 3 * ((copy.maker + 1) % 6) },
    ]);
  }
  verifyTrial(orders, trial, await ferryTrial(orders, true));
  // Corrupt both copies. A matching replay alone cannot establish a legal route.
  for (const corrupt of [
    (rows: typeof trial.rounds) => {
      rows[0].post[2] = null;
    },
    (rows: typeof trial.rounds) => {
      rows[3].spent[3] = 0;
    },
    (rows: typeof trial.rounds) => {
      rows[4].boosts[1].pop();
    },
    (rows: typeof trial.rounds) => {
      rows[4].controls[0][0].axis = 0;
    },
    (rows: typeof trial.rounds) => {
      rows[5].middle[5] = false;
    },
  ]) {
    const bad = structuredClone(trial);
    corrupt(bad.rounds);
    assert.throws(() => verifyTrial(orders, bad, bad));
  }
});
