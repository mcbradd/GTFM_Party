import assert from "node:assert/strict";
import { chairs, openingBoard } from "../../src/games/edition/atlas/estuary.ts";
import { openOrders } from "../../src/games/edition/atlas/orders.ts";
import { decode, prepareRide } from "../../src/games/edition/atlas/ride.ts";
import { fingerprint } from "../../src/games/edition/contracts/bytes.ts";

// Consume the broadcasts as a late observer. The original peers sent batched
// rows. This replay uses individual ticks and the opposite order of seats.
export async function replayDistrict(tape, journey) {
  let index = 0,
    steps = 0;
  const read = (kind) => {
    const msg = tape[index++];
    assert.equal(msg?.[0], kind);
    return msg;
  };
  const [, epoch, seed] = read("origin");
  const [, initial, , pace] = read("open");
  let start = initial,
    board = openingBoard(18, 0, seed);
  assert.equal(journey.length, 6);
  for (let turn = 1; turn <= 7; turn++) {
    const [, revealed, closed, contest] = read("reveal");
    assert.equal(contest, turn);
    const scope = { room: epoch, epoch, start, pace, revision: turn, online: true };
    const choices = await openOrders(board, scope);
    assert.equal(choices.desk.maker, (turn - 1) % 6);
    for (const i of [...chairs].reverse()) {
      const [path, offer] = revealed[i];
      const plan = choices.prepare(i, path, offer);
      assert(plan);
      assert.equal(choices.lock(i, { id: 1, tick: 0, plan }, start).reason, "sealed");
    }
    const arrival = choices.reveal(closed);
    assert(arrival?.orders.every((x) => x.source === "lock"));
    if (turn === 7) break;
    const ride = await prepareRide(choices, board, arrival);
    if (turn === 1) {
      const alternate = await openOrders(board, scope);
      for (const i of chairs) {
        const [path, offer] = revealed[i];
        const plan = alternate.prepare(i, i === 5 ? [board.positions[i]] : path, offer);
        assert.equal(alternate.lock(i, { id: 1, tick: 0, plan }, start).reason, "sealed");
      }
      const hold = alternate.reveal(closed);
      assert.deepEqual(hold.landing, arrival.landing);
      assert.equal(hold.supply.winner, "S");
      assert.equal(ride.kit, "L");
    }
    const cross = (key) => {
      const [, revision, event, ...data] = read("cross");
      assert.equal(revision, turn);
      assert.equal(event, key);
      return data;
    };
    for (let i = 0; i < 6; i++) {
      const [seat, receipt] = cross("voted");
      assert(ride.confirm(seat, receipt));
    }
    const [makeAt] = cross("make");
    assert(makeAt >= choices.publicState().readyAt);
    await ride.open();
    const rowsPlayed = [],
      changes = [];
    let n = 0;
    while (tape[index]?.[2] === "moved") {
      const [serial, x] = cross("moved");
      assert.equal(serial, n++);
      assert(ride.edit(arrival.maker, x));
      changes.push(x);
    }
    assert.equal(cross("go")[0], n);
    const [count] = cross("count");
    assert(count >= makeAt + 1500);
    const run = await ride.launch();
    try {
      let f = run.read();
      assert.equal(f.tick, 0);
      assert(f.ticks.every((t) => t === null));
      while (!f.closed) {
        const [tick, rows] = cross("rows");
        assert.equal(tick, f.tick);
        for (const row of rows) {
          rowsPlayed.push(Number.parseInt(row.map((k) => k.toString(16)).join(""), 16));
          if (turn === 1 && f.tick < 30) {
            assert(!decode(row[1]).jump, "countdown Jump leaked into Run");
            assert(!decode(row[3]).pull, "countdown Pull leaked into Run");
          }
          f = run.step(row.map(decode));
          steps++;
        }
      }
      const verdict = run.result();
      const [digest, next] = cross("result");
      assert.equal(
        await fingerprint({
          receipt: ride.receipt,
          makeAt,
          runAt: count,
          rowsPlayed,
          changes,
          socket: Math.round(ride.socket * 4),
          verdict,
        }),
        digest,
      );
      const ledger = journey[turn - 1].result.split("\n");
      assert.equal(ledger.length, 6);
      for (const i of chairs) {
        const t = verdict.ticks[i];
        assert(Number.isInteger(t) && t >= 0 && t < 2400);
        const points = Number(arrival.maker === i) + verdict.ticks.filter((s) => s > t).length;
        const total = board.scores[i] + points;
        assert.equal(verdict.points[i], points);
        assert.equal(verdict.scores[i], total);
        const [player, when, delta, score] = ledger[i].split("\t");
        assert.equal(player, `P${i + 1}${i === arrival.maker ? " ★" : ""}`);
        assert.equal(when, (t / 60).toFixed(2) + "s");
        assert.equal(Number(delta), points);
        assert.equal(Number(score), total);
      }
      for (const k of Object.keys(board))
        if (k.endsWith("Owner") && board[k] !== null) assert.equal(verdict.next[k], board[k]);
      board = verdict.next;
      if (turn >= 2) assert.equal(board.nectarOwner, 1);
      start = next + 1200;
      console.log("Verified", ride.key, verdict.ticks, verdict.scores);
    } finally {
      run.dispose();
    }
  }
  assert.equal(index, tape.length);
  console.log("Replayed", steps, "steps, 36 results, guest vote and seventh orders");
}
