// Compare actual race choices to conversational English, conditioned on
// what was legal at that moment. Do not count merely touching a kit as use.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const load = (name) =>
    server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { frequency } = await load("raceChoices");
  const { creationWords } = await load("words");
  const { crossingPiece } = await load("river");
  const norm = (w) => w.replace(/^(?:fixed|long|equip) /, "");
  const cache = new Map();
  function keys(name) {
    if (!cache.has(name)) {
      const phrase = name.replace(/^fixed /, "");
      const item = crossingPiece(phrase);
      assert(item, phrase);
      cache.set(name, [...creationWords(item, phrase).keys()]);
    }
    return cache.get(name);
  }
  const add = (bag, key, value = 1) => (bag[key] = (bag[key] ?? 0) + value);
  const total = (bag) => Object.values(bag).reduce((s, n) => s + n, 0);
  const tv = (a, b) => {
    const n = total(a),
      m = total(b);
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].reduce(
      (s, k) => s + Math.abs((a[k] ?? 0) / n - (b[k] ?? 0) / m) / 2,
      0,
    );
  };
  for (const tag of process.argv.slice(2)) {
    const dir = "test-results/races/" + tag;
    const games = readFileSync(dir + "/races.jsonl", "utf8")
      .trim()
      .split("\n")
      .map(JSON.parse);
    assert.equal(new Set(games.map((g) => g.seed)).size, games.length);
    const built = {},
      used = {},
      expected = {},
      flat = {},
      effects = {},
      wins = {},
      actionUsers = {};
    const itineraries = {}, seatWins = {};
    let conflicts = 0,
      finishes = 0,
      seconds = 0;
    for (const game of games) {
      assert.equal(game.racers.length, 6);
      seconds += Math.max(...game.racers.map((p) => p.finish ?? 7200)) / 120;
      if (game.draws?.[0]?.tick !== undefined)
        assert.equal(new Set(game.draws.filter(d => d.tick === 0).map(d => d.seat)).size, 6);
      const spent = new Set();
      for (const { eligible, phrase } of game.draws ?? []) {
        assert(eligible.includes(phrase));
        const sum = eligible.reduce((s, w) => s + frequency(w), 0);
        for (const word of eligible) {
          add(expected, norm(word), frequency(word) / sum);
          add(flat, norm(word), 1 / eligible.length);
        }
      }
      const best = Math.min(...game.racers.map((p) => p.finish ?? Infinity));
      if (game.racers.every(r => r.route)) {
        for (const racer of game.racers) {
          assert.equal(racer.route.length, 7);
          assert(racer.route.every(Boolean));
        }
        // Exclude the first launch to measure divergence after single-use gear.
        add(itineraries, new Set(game.racers.map(r => r.route.slice(1).join("/"))).size);
      }
      for (const [seat, racer] of game.racers.entries()) {
        if (racer.finish === best) add(seatWins, seat + 1);
        if (racer.finish) finishes++;
        for (const word of racer.built) {
          add(built, norm(word));
          for (const key of keys(word)) {
            if (spent.has(key)) conflicts++;
            spent.add(key);
            if (key.startsWith("noun:effect/")) {
              const effect = key.slice(12);
              add(effects, effect);
              if (racer.finish === best) add(wins, effect);
            }
          }
        }
        for (const word of racer.used) add(used, norm(word));
        for (const word of racer.actions) add(actionUsers, word);
      }
    }
    const summary = {
      races: games.length,
      finishes,
      seconds,
      built: total(built),
      used: total(used),
      vocabulary: Object.keys(built).length,
      conflicts,
      itineraries,
      seatWins,
      ...(total(expected)
        ? {
            speechTV: tv(built, expected),
            usedTV: tv(used, expected),
            uniformTV: tv(flat, expected),
          }
        : {}),
    };
    console.log(tag, summary, effects, wins);
    writeFileSync(
      dir + "/summary.json",
      JSON.stringify(
        { summary, built, used, effects, wins, expected, flat, actionUsers },
        null,
        2,
      ),
    );
    if (process.env.STRICT) {
      assert.equal(conflicts, 0);
      assert.equal(finishes, 6 * games.length);
      assert.equal(Math.round(total(expected)), total(built));
    }
  }
} finally {
  await server.close();
}
