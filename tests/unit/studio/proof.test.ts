import assert from "node:assert/strict";
import test from "node:test";
import { makeTurn, type Stamp } from "../../../src/games/edition/maker/edit.ts";
import { ferryExit, ferryPrint, pinFerry } from "../../../src/games/edition/maker/opening.ts";
import { ferryProof } from "../../../src/games/edition/maker/proof.ts";

const spring = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
const at = (tick: number) => (tick * 1000) / 60;
function material(stamp: Stamp) {
  if (stamp.phrase === "missing") return "Try spring";
  return { name: stamp.phrase, link: { target: 8 }, traits: ["sticky"] };
}

test("G19 accepted edits auto-play, aiming rewinds, Undo restores exact links, traits and stamps", () => {
  for (let maker = 0; maker < 6; maker++) {
    const turn = makeTurn(maker, 0, material, { proof: true });
    const other = (maker + 1) % 6;
    for (const command of ["proof", "aim", "undo", "go"] as const)
      assert.equal(turn.request(other, 0, 0, command), "maker");
    assert.equal(turn.request(maker, 0, 0, "undo"), "empty");
    assert.equal(turn.request(maker, 0, 0, spring), "pending");
    assert.equal(turn.request(maker, 1, at(1), "go"), "busy");
    assert.equal(turn.advance(at(13)), "accepted");
    const first = turn.read();
    assert(first.proof && !first.pending);
    assert.equal(turn.request(maker, 15, at(15), spring), "aim");
    assert.equal(turn.request(maker, 15, at(15), "aim"), "pending");
    assert.equal(turn.advance(at(28)), "aim");
    assert(!turn.read().proof);
    assert.equal(turn.request(maker, 30, at(30), { ...spring, phrase: "missing" }), "pending");
    assert.equal(turn.advance(at(43)), "Try spring");
    assert.deepEqual(turn.read().edits, first.edits);
    assert.equal(turn.request(maker, 45, at(45), { ...spring, phrase: "barrel" }), "pending");
    assert.equal(turn.advance(at(58)), "accepted");
    const copy = turn.read();
    copy.edits[0].body.link.target = -1;
    copy.edits[0].body.traits.pop();
    assert.equal(turn.request(maker, 60, at(60), "undo"), "pending");
    assert.equal(turn.advance(at(73)), "undone");
    assert.deepEqual(turn.read(), { ...first, proof: false, revision: 3 });
    assert.equal(turn.request(maker, 75, at(75), "undo"), "pending");
    assert.equal(turn.advance(at(88)), "undone");
    assert.deepEqual(turn.read().edits, []);
    assert.equal(turn.read().remaining, 6);
    assert.equal(turn.read().revision, 4);
    assert.equal(turn.request(maker, 90, at(90), "proof"), "pending");
    assert.equal(turn.advance(at(103)), "proof");
    assert(turn.read().proof);
  }
});

test("G19 Go, last print or expiry keeps the accepted list and no proof progress", () => {
  for (const action of ["go", "expire", "last"]) {
    const turn = makeTurn(2, 0, material, { proof: true });
    const tick = action === "last" ? 2159 : 0;
    assert.equal(turn.request(2, tick, at(tick), spring), "pending");
    assert.equal(turn.advance(at(tick + 13)), "accepted");
    if (action === "go") {
      assert.equal(turn.request(2, 15, at(15), "go"), "pending");
      assert.equal(turn.advance(at(28)), "go");
    } else if (action === "expire") assert.equal(turn.advance(at(2172)), "expired");
    const final = turn.read();
    assert(final.closed && !final.pending && !final.proof);
    assert.deepEqual(final.edits, [{ stamp: spring, body: material(spring) }]);
    assert.equal(turn.request(2, 2159, at(2171), "undo"), "closed");
    assert.equal(turn.advance(at(2300)), undefined);
  }
});

test("G19 public ferry proof can cross with the spring but cannot alter the opening or score", async () => {
  const stage = await pinFerry();
  const turn = makeTurn(5, 0, ferryPrint(stage), { proof: true });
  assert.equal(turn.request(5, 0, 0, spring), "pending");
  assert.equal(turn.advance(at(13)), "accepted");
  const sheet = turn.read();
  const proof = await ferryProof(sheet);
  const opening = proof.read();
  try {
    assert.equal(opening.tick, 0);
    assert.equal(opening.riders.length, 6);
    let current = opening;
    for (let i = 0; i < 2400 && !ferryExit(current.riders[5]); i++) current = proof.step();
    assert(ferryExit(current.riders[5]));
    assert(current.riders.slice(0, 5).every((r) => !ferryExit(r)));
    assert(!("score" in current) && !("finishes" in current));
    assert.deepEqual(turn.read(), sheet);
    const replay = await ferryProof(sheet);
    try {
      assert.deepEqual(replay.read(), opening);
      const next = replay.step({ axis: 0, jump: false });
      assert.equal(next.riders[5].x, opening.riders[5].x);
      assert(next.riders[0].x > opening.riders[0].x);
    } finally {
      replay.dispose();
    }
  } finally {
    proof.dispose();
  }
  assert.throws(() => proof.step());
});

test("G30 Proof follows the placed fan, consumes it on contact and keeps the opening intact", async () => {
  const stage = await pinFerry();
  const stamp = { ...spring, phrase: "fan", x: 46 * 1024 };
  const body = ferryPrint(stage)(stamp, []);
  if (typeof body === "string") assert.fail(body);
  const sheet = { maker: 3, revision: 1, edits: [{ stamp, body }] };
  const original = structuredClone(sheet);
  const proof = await ferryProof(sheet);
  try {
    assert(!proof.read().consumed);
    let gusts = 0;
    for (let tick = 0; tick < 740; tick++) {
      const frame = proof.step();
      if (frame.riders[3].vx === 20) gusts++;
      assert.equal(frame.consumed, gusts > 0);
    }
    assert.equal(gusts, 1);
    // Too far back to clear the post. The preview must show the detour.
    const rider = proof.read().riders[3];
    assert(rider.x < 43 && rider.vx < 0 && rider.support?.id === 2);
    assert.deepEqual(sheet, original);
  } finally {
    proof.dispose();
  }
});
