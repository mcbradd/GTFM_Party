import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { reservations, strategy, target } from "../../scripts/stories.ts";
import { useStrategy } from "../../src/games/gtfm_party/bots.ts";
import { advance, create } from "../../src/games/gtfm_party/match.ts";
import { path } from "../../src/games/gtfm_party/physics.ts";

test("only the studio can assign another login and first reservation wins", () => {
  const time = new Date().toISOString();
  const events = ["impersonator", "github-actions[bot]", "github-actions[bot]"].map((login, i) => ({
    id: i + 1,
    user: { login },
    body: `/assign person${i} jade-arch\nRequest`,
    created_at: time,
    updated_at: time,
  }));
  assert.equal(reservations(events).get("jade-arch")?.login, "person1");
  assert.throws(() => target("../src/main.ts"));
  assert.throws(() => strategy("jade-jump", ["spring", "star", "fire", "water", "<script>"]));
  assert.throws(() => strategy("jade-jump", ["ice", "star", "fire", "water", "spring"]));
});
test("every distinct strategy yields five legal stamps and a safe route on both bot stops", () => {
  const seen = new Set<string>();
  for (const file of readdirSync("tactics").filter((name) => name.endsWith(".json"))) {
    const words = strategy(file.slice(0, -5), JSON.parse(readFileSync(`tactics/${file}`, "utf8")));
    assert(!seen.has(words.join("|")), file);
    seen.add(words.join("|"));
    for (const turn of [0, 1] as const) {
      useStrategy(turn, words);
      const s = create([]);
      s.turn = turn;
      for (let i = 0; i < 100 && s.phase !== "ready"; i++) advance(s);
      assert.equal(s.phase, "ready");
      assert.deepEqual(
        s.stamps.map((stamp) => stamp.word),
        words,
        file,
      );
      assert(path(s, s.start));
    }
  }
});
