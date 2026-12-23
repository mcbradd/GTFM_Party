import assert from "node:assert/strict";
import test from "node:test";
import {
  acceptsInvitation,
  assignedRole,
  confirmsStart,
  type Invitation,
  invitationText,
} from "../../../src/games/edition/admission.ts";

const guest = { build: "abc123", mode: "Race", watching: false } as const;
const facts: Invitation = {
  ...guest,
  seats: 3,
  shareItems: false,
  seed: 0,
  policy: "Locked",
};

test("H06b room rules identify the host policy before binding a seat", () => {
  assert(acceptsInvitation(facts, guest));
  const message = invitationText(facts);
  for (const item of ["Race", "3/6", "abc123", "Creator only", "Locked", "0"])
    assert(message.includes(item));
  const audience = { ...guest, watching: true };
  assert(acceptsInvitation({ ...facts, watching: true }, audience));
  const sandbox = { ...guest, mode: "Sandbox" } as const;
  assert(
    acceptsInvitation(
      { ...facts, ...sandbox, seed: null, policy: "Room", shareItems: true },
      sandbox,
    ),
  );
  assert(acceptsInvitation({ ...facts, seed: null, policy: "Draw" }, guest));
});
test("H06b stale build, changed role, malformed seats and policy cannot claim a place", () => {
  for (const patch of [
    { seats: 0 },
    { seats: 7 },
    { seats: 3.5 },
    { build: "stale" },
    { watching: true },
    { mode: "Sandbox" },
    { policy: "Room" },
    { policy: "Draw" },
    { shareItems: 1 },
    { seed: 393216 },
    { seed: -1 },
    { seed: true },
    { policy: "Replay", seed: null },
    { seat: 1 },
  ]) {
    assert.equal(acceptsInvitation({ ...facts, ...patch }, guest), false, JSON.stringify(patch));
  }
  assert.equal(acceptsInvitation(null, guest), false);
});
test("H06b host must acknowledge exactly the requested role before begin", () => {
  assert.equal(assignedRole(["begin"], true), undefined);
  assert.equal(assignedRole(["watch"], false), undefined);
  assert.equal(assignedRole(["seat", 1], true), undefined);
  assert.equal(assignedRole(["seat", 6], false), undefined);
  assert.equal(assignedRole(["seat", 0], false), undefined);
  assert.equal(assignedRole(["seat", 2], false), 2);
  assert.equal(assignedRole(["watch"], true), "watch");
});
test("H06b no early launch or change in advertised gear or opening map", () => {
  const settings = { shareItems: false, mapSeed: 0 };
  assert(confirmsStart(facts, settings));
  assert(!confirmsStart(undefined, settings));
  assert(!confirmsStart(facts, { ...settings, mapSeed: 1 }));
  assert(!confirmsStart(facts, { shareItems: true, mapSeed: 0 }));
  assert(!confirmsStart(facts, { shareItems: false }));
  assert(confirmsStart({ ...facts, seed: null, policy: "Draw" }, { ...settings, mapSeed: 393215 }));
});
