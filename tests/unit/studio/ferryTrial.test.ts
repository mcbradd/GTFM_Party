import assert from "node:assert/strict";
import test from "node:test";
import { type Arm, ferryTrial, verifyTrial } from "../../../scripts/studio/ferryTrial.ts";

const arms: Arm[] = ["go", "wait", "stock", "follow", "deny", "recover"];
test("G28c Undo keeps the class free until a landing, then a second launch is refused", async () => {
  const orders: Arm[] = ["remove", "block", "stock", "follow", "copy", "without"];
  const trial = await ferryTrial(orders);
  const [removed, block, ...later] = trial.rounds;
  assert.equal(removed.opening.length, 0);
  assert.equal(removed.user, undefined);
  assert.deepEqual(
    removed.controls[0].find((m) => m.jump),
    block.controls[1].find((m) => m.jump),
  );
  assert.equal(block.user, 1);
  assert.equal(block.points[1], 6);
  assert.equal(block.spent[2], 0);
  assert(later.every((r) => r.spentBefore === 1 && r.middle.every(Boolean)));
  verifyTrial(orders, trial, await ferryTrial(orders, true));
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
  for (const row of [follow, deny, recover]) {
    assert.deepEqual(row.ticks, Array(6).fill(1685));
    assert(row.events.some((e) => e.reason === "Spring already used this match"));
    assert.deepEqual(row.spent, Array(6).fill(0));
  }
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

test("G28e the post stops Right and the lip jump, and contested prints pay for one use", async () => {
  const orders: Arm[] = ["direct", "deny", "recover", "copy", "retreat", "without"];
  const trial = await ferryTrial(orders);
  const [direct, deny, recover, ...later] = trial.rounds;
  assert.deepEqual(direct.ticks.slice(4), [1532, 1532]);
  for (const row of [deny, recover]) {
    assert.equal(row.events.filter((e) => e.reason === "claimed").length, 5);
    assert.equal(
      row.spent.reduce((n, m) => n + m),
      1,
    );
  }
  assert.equal(deny.user, undefined);
  assert.equal(recover.user, 2);
  assert.equal(recover.boosts.flat().length, 1);
  assert(later.every((r) => r.middle.every(Boolean) && r.spent.every((n) => !n)));
  verifyTrial(orders, trial, await ferryTrial(orders, true));
  for (const corrupt of [
    (rows: typeof trial.rounds) => {
      rows[0].post[2] = null;
    },
    (rows: typeof trial.rounds) => {
      rows[1].spent.fill(0);
    },
    (rows: typeof trial.rounds) => {
      rows[2].boosts[2].pop();
    },
    (rows: typeof trial.rounds) => {
      rows[3].controls[0][0].axis = 0;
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
