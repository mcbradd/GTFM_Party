import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { startBrowser } from "../level-study/instrument.mjs";

const [out, source = "scripts/level-study/approach.mjs"] = process.argv.slice(2);
const { observeApproach } = await import(pathToFileURL(resolve(source)));
const b = await startBrowser(4561, observeApproach);
const data = [];
try {
  for (const x of [3048, 3080, 3090]) {
    const w = await b.worker(45);
    try {
      const [r] = await w.match({
        profile: 271325,
        room: 45220,
        layout: 5,
        block: 0,
        site: { stone: 3170, umbrella: x },
      });
      data.push({ x, opened: r.hash });
    } catch (e) {
      if (!e.message.includes("Rejected course")) throw e;
      data.push({ x, rejected: e.message });
    } finally {
      await w.close();
    }
    console.log(data.at(-1));
  }
  assert.deepEqual(
    data.map((d) => !!d.opened),
    [false, false, true],
  );
  writeFileSync(resolve(out, "271325-boundary.json"), JSON.stringify(data, null, 2));
} finally {
  await b.close();
}
