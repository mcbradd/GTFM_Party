import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import test from "node:test";
import { createServer } from "vite";
import { coursePiece, describe as parse, UnknownWord } from "../../../src/games/edition/words.ts";

test("P05e the noun parser and its callbacks satisfy the repository's existing rules", () => {
  const cli = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");
  const check = spawnSync(
    process.execPath,
    [
      cli,
      "lint",
      "--only=correctness/usePlaywrightValidDescribeCallback",
      "--only=suspicious/useIterableCallbackReturn",
      "src/games/edition/words.ts",
      "src/games/edition/challenge.ts",
      "src/games/edition/courseWordMenu.ts",
      "src/games/gtfm_party/art.ts",
    ],
    { encoding: "utf8" },
  );
  assert.equal(check.status, 0, check.stderr);
});

test("P05e shared nouns keep separators between placements and group the keys", () => {
  assert.equal(parse("spring").word, "spring");
  assert.throws(() => parse("zzzyyy"), UnknownWord);
  assert.equal(coursePiece("red and blue zzzyyy"), undefined);
  assert.equal(coursePiece("red, green and blue keys")?.word, "key ring");
  for (let i = 0; i < 2; i++) {
    const pair = coursePiece("red and blue safes");
    assert.equal(pair?.name, "red locked safe");
    assert.deepEqual(pair?.nextBuilds, ["blue safe"]);
  }
});

test("P05e menu selection updates each option before announcing and scrolling", async (t) => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { courseWordMenu } = await server.ssrLoadModule("/src/games/edition/courseWordMenu.ts");
  const trace: string[] = [];
  const buttons: { id: string; setAttribute: () => void }[] = [];
  const input = {
    value: "equip ",
    addEventListener() {},
    removeAttribute() {},
    setAttribute(attr: string, value: string) {
      trace.push(`${attr}=${value}`);
    },
  };
  const list = {
    replaceChildren() {
      buttons.length = 0;
    },
    append(b: (typeof buttons)[number]) {
      buttons.push(b);
    },
  };
  const document = {
    createElement() {
      return {
        id: "",
        setAttribute(attr: string, value: string) {
          trace.push(`${this.id}:${attr}=${value}`);
        },
        scrollIntoView() {
          trace.push(`scroll:${this.id}`);
        },
      };
    },
  };
  Object.defineProperties(globalThis, {
    window: { value: {}, configurable: true },
    document: { value: document, configurable: true },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "window");
  });
  const menu = courseWordMenu(
    input,
    list,
    {},
    () => undefined,
    () => undefined,
  );
  assert.equal(menu.cycle(1), false);
  menu.show();
  assert(buttons.length > 1);
  for (const index of [0, 1]) {
    trace.length = 0;
    assert.equal(menu.cycle(1), true);
    assert.deepEqual(trace, [
      ...buttons.map(({ id }, i) => `${id}:aria-selected=${i === index}`),
      `aria-activedescendant=${buttons[index].id}`,
      `scroll:${buttons[index].id}`,
    ]);
  }
  const failure = new Error("interrupted selection");
  buttons[1].setAttribute = () => {
    throw failure;
  };
  trace.length = 0;
  assert.throws(() => menu.cycle(-1), failure);
  assert.deepEqual(trace, [`${buttons[0].id}:aria-selected=true`]);
  menu.clear();
  assert.equal(menu.cycle(-1), false);
});
