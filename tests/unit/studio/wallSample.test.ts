import assert from "node:assert/strict";
import test from "node:test";
import { wallSample } from "../../../scripts/studio/wallSample.ts";

const flight = [0, 0.4, 0.9, 1.3, 1.6, 1.75, 1.6, 1.3, 0.9, 0.4, 0];
function series(...arc: number[]) {
  return [...arc, ...Array(50).fill(0)].map((dy, i) => ({ x: 55.665, y: 16.615 + dy, t: i * 50 }));
}
test("J12 reject a wall pass, an airborne reset, a high jump or an incomplete capture", () => {
  assert.equal(wallSample("walk", series()).flights, 0);
  assert.equal(wallSample("hold", series(...flight)).flights, 1);
  assert.equal(wallSample("repeat", series(...flight, ...flight)).flights, 2);
  assert.throws(() => wallSample("repeat", series(...flight)));
  assert.throws(() => wallSample("hold", series(...flight, ...flight)));
  assert.throws(() => wallSample("hold", series(...flight.slice(0, 8), ...flight.slice(2))));
  assert.throws(() => wallSample("hold", series(...flight, 2.5)));
  assert.throws(() => wallSample("walk", series(0.2)));
  assert.throws(() => wallSample("walk", series().slice(0, 3)));
  const escaped = series();
  escaped[20].x = 56.5;
  assert.throws(() => wallSample("walk", escaped));
});
