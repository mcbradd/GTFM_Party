import assert from "node:assert/strict";
import test from "node:test";
import {
  type Intent,
  type Renewal,
  type Response,
  runHold,
} from "../../../src/games/edition/online/hold.ts";

const H = 250,
  K = 29,
  J = 2,
  R = 2250;
const seats = [0, 1, 2, 3, 4, 5];
const controller = (s: number) => 1 + s;
function session(commands: Intent[] = [], generation = controller) {
  const run = runHold(0, generation);
  assert(run.take(220));
  assert(run.take(240));
  for (const c of commands) assert.equal(run.capture(c, H - 1), "custody");
  assert(run.begin({ kind: "hold", tick: J, seats: [0, 5] }, 9, "cursor", H));
  const seal = run.seal(
    seats.map((seat) => ({
      seat,
      controller: controller(seat),
      visibleMs: H + 50,
      leaseMs: H + 200,
      through: K,
      complete: true,
      salted: String(seat),
      entries: commands.filter((c) => c.seat === seat),
    })),
    H + 450,
  );
  assert(seal);
  const release = () =>
    run.release(seats.map((seat) => ({ seat, seal, receivedMs: H + 1720, installedMs: R })));
  return { run, release };
}
const offer: Renewal = {
  seat: 5,
  controller: 6,
  incident: 9,
  tick: J,
  warningRevision: 4,
  inputRevision: 1,
  coverage: "deck",
  id: "jump5",
  local: "vacant",
  authority: "vacant",
  unavailable: true,
  visibleMs: H + 250,
  opensMs: H + 750,
  expiresMs: H + 1500,
  uncertaintyMs: 15,
};
const answer = (token: string, ms: number): Response => ({
  token,
  seat: 5,
  action: "jump",
  fresh: true,
  sampledMs: H + ms,
  receivedMs: H + ms + 100,
  clearThroughMs: H + ms,
});

test("G11 first fresh press only, at O, S or either Q05 clean take. Preserve later release", () => {
  for (const sample of [750, 900, 1350, 1500]) {
    const releaseEdge: Intent = {
      seat: 5,
      controller: 6,
      epoch: 1,
      tick: J + 1,
      seq: 4,
      kind: "release",
      digest: "release",
    };
    const { run, release } = session([releaseEdge]);
    const invitation = run.offer(offer);
    assert(invitation?.kind === "open");
    const press = answer(invitation.token, sample);
    assert(!run.answer(answer(invitation.token, 749.99)));
    assert(!run.answer({ ...press, fresh: false }));
    assert(!run.answer({ ...press, token: "stale" }));
    assert(!run.answer({ ...press, seat: 0 }));
    assert(!run.answer({ ...press, action: "stamp" as "jump" }));
    assert(run.answer(press));
    assert(!run.answer({ ...press, action: "right" }));
    assert(release());
    assert(!run.take(R - 0.01));
    const batch = run.take(R);
    assert.deepEqual(batch?.emergency, [{ seat: 5, actor: "human", action: "jump" }]);
    assert.deepEqual(batch?.suppress, [0]);
    assert.deepEqual(run.take(R + 17)?.commands, [releaseEdge]);
  }
});
test("G11 neither a lost packet nor an occupied decision allows a second chance", () => {
  for (const patch of [
    { seat: 4 },
    { controller: 2 },
    { incident: 8 },
    { tick: J + 1 },
    { unavailable: false },
    { local: "missing" as const },
    { authority: "missing" as const },
    { local: "choice" as const },
    { authority: "choice" as const },
  ]) {
    assert(!session().run.offer({ ...offer, ...patch }));
  }
  for (const kind of ["move", "release", "neutral"] as const) {
    const edge = { kind, seat: 5, epoch: 1, seq: 1, tick: J, controller: 6, digest: "original" };
    const { run, release } = session([edge]);
    assert(!run.offer(offer));
    assert(release());
    const batch = run.take(R);
    assert.deepEqual(batch?.commands, [edge]);
    assert.deepEqual(batch?.suppress, [0, 5]);
  }
});
test("G11 29 ticks never earns an invitation, only a certified public substitute can fill that vacancy", () => {
  const { run, release } = session();
  const slot = run.offer({ ...offer, opensMs: H + 1017 });
  assert(slot?.kind === "cpu");
  assert(!run.offer(offer));
  assert(!run.answer(answer(slot.token, 1200)));
  assert(!run.substitute(5, slot.token, "jump", false));
  assert(run.substitute(5, slot.token, "left", true));
  assert(release());
  assert.deepEqual(run.take(R)?.emergency, [{ seat: 5, actor: "cpu", action: "left" }]);
});

test("G11 strict proof deadline, explicit miss, coincident loss and contradictory evidence", () => {
  for (const choice of ["expired", "late", "miss", "loss", "after", "conflict"]) {
    const { run, release } = session();
    const invitation = run.offer(offer);
    assert(invitation?.kind === "open");
    const press = answer(invitation.token, 1500);
    if (choice === "expired") assert(!run.answer(answer(invitation.token, 1500.001)));
    if (choice === "late") assert(!run.answer({ ...press, receivedMs: H + 1750 }));
    if (choice === "miss") {
      assert(!run.answer({ ...answer(invitation.token, 1200), action: "miss" }));
      assert(run.answer({ ...press, action: "miss", fresh: false, receivedMs: H + 1749.99 }));
    }
    if (choice === "loss" || choice === "after")
      assert(run.answer({ ...press, lostAtMs: press.sampledMs + Number(choice === "after") }));
    if (choice === "conflict") {
      assert(!run.answer({ ...press, contradiction: true }));
      assert(!release());
      continue;
    }
    assert(release());
    const batch = run.take(R);
    assert.deepEqual(batch?.suppress, ["miss", "after"].includes(choice) ? [0] : [0, 5]);
    if (choice === "loss") assert.equal(batch?.emergency[0].action, "jump");
    if (choice === "miss") assert.equal(batch?.emergency[0].action, "miss");
  }
});

test("G11 control change expires an offer, rebind after sealing cannot borrow the original roster", () => {
  let changed = false;
  const { run, release } = session([], (seat) => controller(seat) + Number(changed && seat === 5));
  const slot = run.offer(offer);
  assert(slot?.kind === "open");
  run.revoke(5);
  assert(!run.answer(answer(slot.token, 1200)));
  assert(!run.offer({ ...offer, id: "different" }));
  changed = true;
  assert(!release());
  assert(run.interrupted(R));
});
test("G11 installation must follow every acknowledgement and emergency reply, never overwrite a scheduled choice", () => {
  const first = session();
  const slot = first.run.offer(offer);
  assert(slot);
  assert(first.run.answer({ ...answer(slot.token, 900), receivedMs: H + 1700 }));
  assert(first.release());
  assert(!first.run.begin({ kind: "hold", tick: J, seats: [3] }, 12, "same-J", R));
  assert.equal(first.run.take(R)?.emergency[0].action, "jump");
});
