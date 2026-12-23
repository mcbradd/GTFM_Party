import assert from "node:assert/strict";
import test from "node:test";
import {
  acceptsNext,
  authorizeNext,
  type Invitation,
} from "../../../src/games/edition/admission.ts";
import { planNextMap } from "../../../src/games/edition/mapSeed.ts";

const locked: Invitation = {
  build: "abc",
  mode: "Race",
  watching: false,
  seats: 6,
  shareItems: false,
  seed: 0,
  policy: "Locked",
};

test("H18 a network lock keeps seed zero even when the host's next draft changes", () => {
  const next = planNextMap({ locked: true, seed: 0 });
  assert.equal(next.preview(), 0);
  assert.equal(next.take(), 0);
  assert(acceptsNext(locked, 0, 0, 0));
  assert(!acceptsNext(locked, 0, 1, 0));
  assert(!acceptsNext({ ...locked, seed: null }, 13, 0, 0));
  assert(acceptsNext({ ...locked, seed: null }, 13, 13, 0));
});
test("H18 an unlocked invitation admits only valid next maps from the current host and turn", () => {
  const draw = { ...locked, seed: null, policy: "Draw" as const };
  for (const invalid of [393216, -1, 0.5, NaN, {}, null, "0"])
    assert(!acceptsNext(draw, 13, invalid, 0));
  assert(acceptsNext(draw, 13, 0, 0));
  assert(acceptsNext(draw, 13, 393215, 0));
  assert(!acceptsNext(draw, 13, 0, 1));
  const next = planNextMap({ locked: false, seed: 13 });
  const chosen = next.preview();
  assert.equal(next.preview(), chosen);
  assert.equal(next.take(), chosen);
});

test("G06d2 only the current authority advances a locked or drawn round", () => {
  const draw = { ...locked, policy: "Draw" as const, seed: null };
  for (let authority = 0; authority < 6; authority++) {
    for (let sender = 0; sender < 6; sender++) {
      assert.equal(acceptsNext(locked, 0, 0, sender, authority), authority === sender);
      assert.equal(acceptsNext(draw, 0, 15, sender, authority), authority === sender);
      assert(!acceptsNext(locked, 0, 15, sender, authority));
    }
  }
  for (const bad of [-1, 0.5, 6, Infinity]) assert(!acceptsNext(draw, 0, 0, bad, bad));
});

test("G06d3 waking authority cannot spend a seed or advance after loss", () => {
  let spent = 0;
  const take = () => ++spent;
  const sent: unknown[][] = [];
  const session = {
    invitation: locked,
    isAuthority: true,
    live: false,
    settled: true,
    send: (packet: unknown[]) => {
      sent.push(packet);
      return false;
    },
  };
  assert.equal(authorizeNext(session, 4, take), undefined);
  assert.equal(authorizeNext({ ...session, live: true, settled: false }, 4, take), undefined);
  assert.equal(authorizeNext({ ...session, live: true, isAuthority: false }, 4, take), undefined);
  assert.equal(spent, 0);
  assert.equal(authorizeNext({ ...session, live: true }, 4, take), undefined);
  assert.deepEqual(sent, [["next", 4, 1]]);
  assert.equal(
    authorizeNext({ ...session, live: true, send: () => true }, 4, () => 0),
    0,
  );
  assert.equal(
    authorizeNext({ ...session, live: true, invitation: undefined }, 4, () => 5),
    5,
  );
  assert.equal(
    authorizeNext(undefined, 4, () => 0),
    0,
  );
});
