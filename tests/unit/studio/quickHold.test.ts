import assert from "node:assert/strict";
import test from "node:test";
import { resolveClaims } from "../../../src/games/edition/online/claims.ts";
import { type Intent, type Prefix, runHold } from "../../../src/games/edition/online/hold.ts";

const seats = [0, 1, 2, 3, 4, 5];
const generation = (seat: number) => seat + 1;
const run = () => runHold(0, generation);
const at = (tick: number) => (tick * 1000) / 60;
const J = 2,
  H = at(J + 13),
  K = J + 27,
  R = H + 2000;
const gate = { kind: "hold", tick: J, seats: [2, 5] } as const;
function stamp(seat: number, tick = J + 14): Intent {
  return {
    seat,
    controller: generation(seat),
    epoch: 1,
    tick,
    seq: 1,
    kind: "stamp",
    digest: `private-${seat}`,
  };
}
function stop() {
  const state = run();
  for (let t = 0; t < J; t++) assert.equal(state.take(at(t + 13))?.tick, t);
  const notice = state.begin(gate, 1, "frame-2", H);
  assert(notice);
  return state;
}
function prefix(commands: Intent[] = []): Prefix[] {
  return seats.map((seat) => ({
    seat,
    controller: generation(seat),
    visibleMs: H + 75,
    leaseMs: H + 180,
    through: K,
    complete: true,
    salted: `sealed-${seat}`,
    entries: commands.filter((c) => c.seat === seat),
  }));
}
function release(seal: string) {
  return seats.map((seat) => ({ seat, seal, receivedMs: H + 1749, installedMs: R }));
}
test("G11 freeze before J, keep each ingress deadline, replay once against moving targets", () => {
  const state = stop();
  assert.equal(state.stop?.through, K);
  assert.equal(state.sample(H + 25), J + 14);
  assert.equal(state.sample(at(K + 1) - 0.001), K);
  assert.equal(state.sample(at(K + 1)), undefined);
  const requests = [stamp(0), stamp(4), { ...stamp(2, J + 15), kind: "release" as const }];
  const saved = structuredClone(requests);
  assert.equal(state.capture(requests[0], H + 25), "custody");
  assert.equal(state.capture(requests[1], H + 100), "custody");
  assert.equal(state.capture(requests[2], H + 120), "custody");
  assert.equal(state.capture(requests[0], H + 120), "duplicate");
  assert.equal(state.capture(stamp(3), at(J + 27)), "late");
  assert.equal(state.capture(stamp(3, K + 1), at(K + 1)), "closed");
  Object.assign(requests[0], { digest: "changed" });
  assert.equal(state.take(H + 300), undefined);
  assert.equal(state.seal(prefix(saved), H + 449), undefined);
  const seal = state.seal(prefix(saved), H + 450);
  assert(seal);
  assert(!seal.includes("private-"));
  assert.equal(state.take(H + 1900), undefined);
  assert(state.release(release(seal)));
  assert.equal(state.take(R - 0.001), undefined);
  assert.equal(state.sample(R + 249), undefined);
  assert.equal(state.sample(R + 250), K + 1);
  assert.equal(state.capture(stamp(2, K + 1), R + 250), "closed");
  assert.equal(state.capture({ ...stamp(2, K + 1), epoch: 2, seq: 2 }, R + 250), "custody");
  for (let tick = J; tick <= K + 1; tick++) {
    const time = at(tick + 13) + 2000;
    assert.equal(state.take(time - 0.001), undefined);
    const batch = state.take(time);
    assert(batch);
    assert.equal(batch.tick, tick);
    assert.equal(state.take(time), undefined);
    if (tick === J + 14) {
      assert.deepEqual(batch.commands, saved.slice(0, 2));
      const claims = batch.commands.map((c) => ({ ...c, reach: 1, resources: ["rail"] }));
      const adjudicated = resolveClaims(0, tick, claims, (c) =>
        c.seat === 4 ? "target moved" : undefined,
      );
      assert.deepEqual(adjudicated?.refused, [{ seat: 4, seq: 1, reason: "target moved" }]);
      assert.equal(adjudicated?.accepted.length, 1);
    } else if (tick === J + 15) assert.deepEqual(batch.commands, saved.slice(2));
    else if (tick === K + 1) assert.equal(batch.commands.length, 1);
    else assert.deepEqual(batch.commands, []);
  }
});

test("G11 no leak, lost purchase, lease hole, disputed release or new deadline", () => {
  for (const patch of [
    { complete: false },
    { controller: 9 },
    { through: K - 1 },
    { visibleMs: H + 180 },
    { visibleMs: at(K), leaseMs: H + 260 },
    { salted: "" },
    { entries: [] },
  ]) {
    const state = stop();
    const command = stamp(0);
    assert.equal(state.capture(command, H + 25), "custody");
    const records = prefix([command]);
    Object.assign(records[0], patch);
    assert.equal(state.seal(records, H + 460), undefined);
    assert.equal(state.take(R), undefined);
    assert(state.interrupted(R));
  }
  for (const patch of [
    { seat: 1 },
    { seal: "other" },
    { receivedMs: H + 1750 },
    { installedMs: R + 1 },
    { receivedMs: H + 455, installedMs: H + 456 },
    { receivedMs: H + 449 },
  ]) {
    const state = stop();
    const seal = state.seal(prefix(), H + 450);
    assert(seal);
    const acks = release(seal);
    Object.assign(acks[0], patch);
    assert(!state.release(acks));
    assert(state.interrupted(R));
    assert.equal(state.take(R + 1), undefined);
  }
});

test("G11 distinct holds during playback never reopen sealed commands or reset a seat's allowance", () => {
  const state = stop();
  assert(!state.begin(gate, 2, "frame-2", H + 1));
  const seal = state.seal(prefix(), H + 450);
  assert(seal && state.release(release(seal)));
  assert.equal(state.take(R)?.tick, J);
  const later = { kind: "hold", tick: J + 1, seats: [0] } as const;
  const wake = at(J + 14) + 2000;
  assert(!state.begin({ ...later, seats: [5] }, 2, "f", wake));
  assert(!state.begin(later, 1, "f", wake));
  assert.equal(state.begin(later, 2, "f", wake)?.through, K + 1);
  assert.equal(state.capture({ ...stamp(1, K), epoch: 2 }, wake + 4), "closed");
  assert.equal(state.sample(R + 250), K + 1);
  assert.equal(state.sample(R + 267), undefined);
});

test("G11 phase cap keeps the final tick closed and requires its original visible grant", () => {
  const state = run();
  for (let t = 0; t < 2399; t++) assert(state.take(at(t + 13)));
  const h = at(2412);
  const notice = state.begin({ ...gate, tick: 2399 }, 3, "last", h);
  assert.equal(notice?.through, 2399);
  assert.equal(state.sample(h), undefined);
  const records = prefix().map((r) => ({
    ...r,
    through: 2399,
    visibleMs: at(2398),
    leaseMs: at(2400),
  }));
  const seal = state.seal(records, h);
  assert(seal);
  assert(
    state.release(release(seal).map((a) => ({ ...a, receivedMs: h + 100, installedMs: h + 2000 }))),
  );
  assert.equal(state.take(h + 2000)?.tick, 2399);
  assert.equal(state.take(h + 2017), undefined);
});

test("G11 delayed stop cannot restart before the actual two seconds, repeated charge or restore a disputed seat", () => {
  const state = run();
  for (let t = 0; t < J; t++) state.take(at(t + 13));
  const late = H + 1;
  assert.equal(state.begin(gate, 1, "late", late)?.through, K + 1);
  const first = stamp(0);
  assert.equal(state.capture(first, late + 20), "custody");
  assert.equal(state.capture({ ...first, seq: 2 }, late + 21), "pending");
  const seal = state.seal(
    prefix([first]).map((r) => ({ ...r, through: K + 1 })),
    late + 480,
  );
  assert(seal);
  assert(state.release(release(seal)));
  assert(!state.take(R));
  assert.equal(state.take(late + 2000)?.tick, J);

  const failed = stop();
  const agreed = failed.seal(prefix(), H + 450);
  assert(agreed);
  assert(failed.interrupted(R));
  assert(!failed.release(release(agreed)));
});
test("G11 six consecutive incidents consume exactly twelve seconds, never an extra tick", () => {
  const state = run();
  for (const j of seats) {
    const h = 2000 * j + at(j + 13),
      k = j + 27;
    const notice = state.begin({ kind: "hold", seats: [j], tick: j }, j, "f", h);
    assert.equal(notice?.through, k);
    const seal = state.seal(
      prefix().map((record) => ({ ...record, leaseMs: h + 200, visibleMs: h + 110, through: k })),
      h + 475,
    );
    assert(seal);
    assert(
      state.release(
        release(seal).map((ack) => ({ ...ack, receivedMs: h + 1500, installedMs: h + 2000 })),
      ),
    );
    assert.equal(state.take(h + 2000)?.tick, j);
  }
  assert(!state.begin({ kind: "hold", seats: [0], tick: 6 }, 7, "f", 13000));
});
