import assert from "node:assert/strict";
import { createServer } from "vite";

const s = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { courseHash, replayGeneration, replayProfile } = await s.ssrLoadModule(
    "/src/games/edition/raceLink.ts",
  );
  const layout = [12345, null, []];
  for (const n of [4, 5, 6, 7, 12]) {
    const hash = courseHash(layout, false, 0, n === 12 ? 12 : n === 7 ? 7 : 6).replace(
      /^#race=(6|7|12)/,
      "#race=" + n,
    );
    assert.equal(replayGeneration(hash), n === 12 ? 12 : n === 7 ? 7 : 6);
    assert.equal(replayProfile(hash), 12345);
  }
  for (const n of [8, 9, 10, 11, 111, 120]) {
    const hash = "#race=" + n + "." + encodeURIComponent(JSON.stringify([...layout, false, 0]));
    assert.equal(replayGeneration(hash), undefined);
    assert.equal(replayProfile(hash), undefined);
  }
  assert.equal(replayGeneration(courseHash(layout)), 12);
  console.log("Legacy and generation 12 roundtrip, offline versions rejected");
} finally {
  await s.close();
}
