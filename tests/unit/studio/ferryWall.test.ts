import assert from "node:assert/strict";
import test from "node:test";
import { checkOpening } from "../../../src/games/edition/maker/clearance.ts";
import {
  ferry,
  ferryExit,
  ferryRoute,
  ferryStep,
  ferryWorld,
  pinFerry,
} from "../../../src/games/edition/maker/opening.ts";
import { startTravel } from "../../../src/games/edition/matter/travel.ts";

test("G28d six approaches cannot jump up the ferry wall and can still reverse", async () => {
  const field = await ferryWorld([]);
  const inputs = Array.from({ length: 6 }, (_, seat) => ({ seat, dx: 0, dy: 0 }));
  const riders = inputs.map(() => startTravel(ferry.from));
  const stopped = inputs.map(() => false);
  const launched = inputs.map(() => 0);
  try {
    for (let tick = 0; tick < 2400; tick++) {
      field.step(inputs, ({ seat }, _, surfaces) => {
        const p = riders[seat];
        if (ferryExit(p)) return p;
        const jump = [
          false,
          true,
          tick >= 537,
          tick % 2 === 0,
          tick >= 536 && tick % 3 !== 0,
          tick >= 530 && tick % 24 < 18,
        ][seat];
        const probing = tick < 780;
        const next = ferryStep(p, probing ? { axis: 1, jump } : ferryRoute(p, false), surfaces);
        if (next.jumped) {
          assert(p.support?.id === 1 || p.support?.id === 2 || tick === 0, "unsupported jump");
          launched[seat]++;
        }
        if (probing) {
          assert(next.x < 56, "straight Right or a late jump bypassed the turn");
          if (next.x > 55.6 && next.support?.id === 2) stopped[seat] = true;
          if (stopped[seat]) assert(next.y < 18.5, "accumulated height from the vertical face");
        }
        riders[seat] = next;
        return next;
      });
    }
    assert(stopped.every(Boolean));
    assert.equal(launched[0], 0);
    assert.equal(launched[1], 1);
    assert.equal(launched[2], 1);
    assert(launched[3] > 1, "exercise fresh presses after genuine landings");
    assert(riders.every(ferryExit));
  } finally {
    field.dispose();
  }
});
test("G28d the marked six-seat road stays clear of the post", async () => {
  const stage = await pinFerry();
  const post = stage.decks.find((b) => b.id === 7);
  assert(post);
  assert.equal(
    checkOpening(stage)(
      [post],
      stage.decks.filter((b) => b !== post),
    ),
    undefined,
  );
});
