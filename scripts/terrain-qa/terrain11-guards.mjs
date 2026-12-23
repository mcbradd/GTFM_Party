import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { courseHash, replayGeneration, replayProfile } = await server.ssrLoadModule(
    "/src/games/edition/raceLink.ts",
  );
  const layout = [12345, null, []];
  for (const n of [4, 5, 6, 7]) {
    const hash = courseHash(layout, false, 0, n === 7 ? 7 : 6).replace(/^#race=[67]/, "#race=" + n);
    assert.equal(replayGeneration(hash), n === 7 ? 7 : 6);
    assert.equal(replayProfile(hash), 12345);
  }
  for (const n of [8, 9, 10, 11, 111]) {
    const hash = "#race=" + n + "." + encodeURIComponent(JSON.stringify([...layout, false, 0]));
    assert.equal(replayGeneration(hash), undefined);
    assert.equal(replayProfile(hash), undefined);
  }
  assert.throws(() => courseHash(layout, false, 0, 11));
  assert.equal(replayGeneration(courseHash(layout)), 7);
  console.log("Legacy prefixes and public generation guards verified");
} finally {
  await server.close();
}
