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
