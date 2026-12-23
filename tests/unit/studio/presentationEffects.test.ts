import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const read = (name: string) => readFileSync(`src/games/edition/${name}`, "utf8");
const party = read("party.ts");

test("P05e build expiration preserves the guard, update, submit order and thrown errors", () => {
  const start = party.lastIndexOf('if (phase === "build") {');
  const end = party.indexOf('} else if (phase === "ready")', start);
  assert.ok(start >= 0 && end > start);
  const body = party.slice(start, end);
  const original =
    'if (phase === "build") { if (!room && remaining > 0 && (remaining -= dt) <= 0) submitCourse();';
  function sample(code: string, room: boolean, initial: number, fail: boolean) {
    const frame = runInNewContext(`(room,remaining,frames,submitCourse)=>{
     const phase="build";
     for(const dt of frames){${code}}}
     return remaining;
   }`);
    const events: number[] = [];
    const steps = [0, 0.25, 0.25, 0.5, 1].map((delta) => ({
      valueOf: () => {
        events.push(delta);
        return delta;
      },
    }));
    try {
      const final = frame(room, initial, steps, () => {
        events.push(-1);
        if (fail) throw Error("refused");
      });
      return { events, final };
    } catch (error) {
      assert.match(String(error), /refused/);
      return { events };
    }
  }
  for (const room of [false, true])
    for (const initial of [-1, 0, 0.4, 0.5, 1, 3])
      for (const fail of [false, true]) {
        assert.deepEqual(sample(body, room, initial, fail), sample(original, room, initial, fail));
      }
  assert.doesNotMatch(body, /\(remaining -= dt\)/);
});

const callbacks = [
  ["party.ts", "failed.forEach", "set => set.clear()"],
  ["party.ts", '.querySelectorAll("a")', "(a) => a.remove()"],
  ["draw.ts", "scene.racers.forEach", "(r,i) => rails(c,r,seatColors[i],edition.reduced)"],
  ["controller.ts", "sectors.forEach", '(s,i) => s.classList.toggle("active", i === group)'],
] as const;

for (const [file, marker, original] of callbacks) {
  test(`P05e ${file} ${marker} keeps ordered effects and stops on errors`, () => {
    const source = read(file);
    const start = source.indexOf(marker);
    const effect = source.indexOf(".forEach(", start);
    const end = source.indexOf(");", source.indexOf(")", source.indexOf("=>", effect)) + 1);
    assert.ok(start >= 0 && effect >= start && end > effect);
    const statement = source.slice(effect, end + 2);
    function run(body: string, count: number, fail: number) {
      const log: string[] = [];
      function record(index: number, ...args: unknown[]) {
        log.push([index, ...args].join("/"));
        if (index === fail) throw Error("stop");
        return true;
      }
      const all = Array.from({ length: count }, (_, i) => ({
        index: i,
        clear: () => record(i),
        remove: () => record(i),
        classList: { toggle: (...args: unknown[]) => record(i, ...args) },
      }));
      const call = runInNewContext(`(rows)=>{rows${body}}`, {
        c: "canvas",
        group: 2,
        seatColors: [1, 2, 3, 4, 5, 6],
        edition: { reduced: true },
        rails: (c: string, r: { index: number }, color: number, reduced: boolean) =>
          record(r.index, c, color, reduced),
      });
      if (fail >= 0) assert.throws(() => call(all), /stop/);
      else {
        call(all);
        call(all);
      }
      return log;
    }
    for (const [count, fail] of [
      [0, -1],
      [6, -1],
      [6, 2],
      [8, -1],
    ]) {
      assert.deepEqual(run(statement, count, fail), run(`.forEach(${original});`, count, fail));
    }
    assert.match(statement, /=>\s*\{/);
  });
}

test("P05e party keeps both parser call sites and the animal hint type on the same river export", () => {
  assert.match(party, /describe as describeWord,/);
  assert.match(party, /ReturnType<typeof describeWord>/);
  assert.match(party, /idea \?\? describeWord\(phrase, undefined, true\)/);
  assert.match(party, /coursePiece\(item.name\) \?\? describeWord\(item.name\)/);
});

test("P05e the game fills the dynamic viewport and retains the legacy viewport fallback", () => {
  const css = read("party.css");
  const main = css.match(/\nmain\s*\{([^}]+)\}/)?.[1];
  assert.ok(main);
  assert.deepEqual(main.match(/\bheight:\s*[^;]+;/g), ["height: 100vh;"]);
  assert.match(css, /@supports \(height: 100dvh\)\s*\{\s*main\s*\{\s*height: 100dvh;\s*\}\s*\}/);
});
