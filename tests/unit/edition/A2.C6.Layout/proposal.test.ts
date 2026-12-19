import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { example } from "../../../../scripts/edition/cases/A2.C6.Layout/example.ts";

type Proposal = typeof example;
function verify(p: Proposal) {
  const { input: i, expected: e } = p;
  assert.equal(
    i.layout.heightCss - i.layout.topCss - i.layout.bottomCss - i.layout.quoteCss,
    e.layout.routeCss,
  );
  assert.equal(9 * i.layout.minTargetCss + 8 * i.layout.gapCss, e.layout.nineTargetsCss);
  assert.equal(e.transitions.length, 16);
  for (const t of e.transitions) {
    const same = t.from === t.to || [t.from, t.to].every((x) => ["keys", "mouse"].includes(x));
    assert.equal(t.direct, same ? "send once" : "Confirm again");
    assert.equal(t.navigateThenFresh, "send once");
    assert.equal(t.pendingId, i.custody.request);
  }
  for (const s of i.switchTrace) {
    assert.deepEqual(s.terms.route, i.quote.route);
    assert.equal(s.terms.priceFare, 1);
    assert.equal(s.terms.deadline, 899);
  }
  assert.equal(i.switchTrace.filter((s) => s.event === "send 31").length, 1);
  assert.deepEqual(
    e.settlements.map((s) => s.spent),
    [0, 0, 1, 1],
    "debit once at reveal",
  );
  assert.deepEqual(
    e.settlements.map((s) => s.reserved),
    [0, 1, 0, 0],
  );
  assert(e.invalidOffers.every((s) => s.editable && !s.spent && !s.reserved && !s.claim));
  assert(!e.travelOnly.locked && e.travelOnly.offer === null);
  assert.equal(e.exit.movementOnExit + e.exit.submitted, 0);
  const { O, U, S, R } = i.alarm;
  assert(O - U >= 30 && S - O >= 30);
  assert.deepEqual(
    e.stop.pressTicks.map((t) => t >= O && t <= S),
    e.stop.admitted,
  );
  assert.equal(e.stop.execute, R);
  assert.equal(e.interruption.orderFinal.id, i.custody.request);
  assert.equal(e.interruption.lockClockDeduction, 0);
  assert.equal(e.interruption.runStamp.replayedDebits, 0);
  assert.deepEqual(
    e.invalidates.map((v) => v.change),
    ["price", "target", "binding"],
  );
  assert.deepEqual(
    i.switchTrace.slice(3, 8).map((v) => v.event),
    ["ready neutral", "navigate to Lock", "paint quote 7", "fresh South armed", "send 31"],
  );
  assert.deepEqual(
    i.switchTrace.slice(-3).map((v) => v.device),
    ["none", "touch", "touch"],
  );
  assert.equal(e.replayLobby.draft, false);
  assert.equal(e.layout.proseRequired, false);

  assert.deepEqual(p, example);
}

function corrupt(p: Proposal) {
  p.expected.settlements[3].spent = 2;
}

test("A2.C6.Layout clean control", () => verify(structuredClone(example)));
test("A2.C6.Layout hostile control", () => {
  const broken = structuredClone(example);
  corrupt(broken);
  assert.throws(() => verify(broken), /debit once at reveal/);
});
test("A2.C6.Layout portable handoff", () => {
  const proposal = JSON.parse(readFileSync(new URL("./proposal.json", import.meta.url), "utf8"));
  verify(proposal);
});
