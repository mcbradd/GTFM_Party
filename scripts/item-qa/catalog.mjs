import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";
import bnc from "../bnc-frequency.json" with { type: "json" };
import ewt from "../english-frequency.json" with { type: "json" };
import { edits, examples } from "./hosts.mjs";

export async function runtime() {
  await R.init();
  // Export test handles only in this process. Never change the shipped game.
  const server = await createServer({
    configFile: false,
    appType: "custom",
    server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
    plugins: [
      {
        name: "inspect-items",
        enforce: "pre",
        transform(code, id) {
          if (id.endsWith("/edition/words.ts"))
            return code + "\nexport { nouns, forms, modifierNames, traits, colors, readings };";
          if (id.endsWith("/edition/river.ts")) return code + "\nexport { R };";
          if (id.endsWith("/edition/draw.ts"))
            return code.replace(
              "Object.assign(drawScene, {",
              "Object.assign(drawScene, { object, racePixels(){pixelWorld=true},",
            );
        },
      },
    ],
  });
  const game = { server };
  for (const mod of ["words", "river", "raceLink", "objects", "vocabulary"])
    Object.assign(game, await server.ssrLoadModule("/src/games/edition/" + mod + ".ts"));
  return game;
}
const ignored = new Set(["word", "name", "modifiers", "useKey", "outputs"]);
export function changes(a, b) {
  return Object.keys({ ...a, ...b }).filter(
    (k) => !ignored.has(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k]),
  );
}
function raw(g, text) {
  try {
    return g.describe(text);
  } catch {
    return undefined;
  }
}
export function resolve(g, r) {
  if (r.library && r.edit) return g.describe(r.word, g.describe(r.host));
  if (r.library) return raw(g, r.input);
  if (r.edit) return g.coursePiece(r.word, g.coursePiece(r.host));
  return g.coursePiece(r.input);
}
export function inventory(g) {
  const rows = [],
    excluded = [],
    forms = [],
    senses = [];
  const targets = new Set([...Object.keys(ewt.NOUN), ...Object.keys(bnc.NOUN)]);
  const requiredAdj = new Set([...Object.keys(ewt.ADJ), ...Object.keys(bnc.ADJ)]);
  const names = new Set([...g.courseNames, ...targets]);
  function add(kind, word, input, piece, extra = {}) {
    const personal = g.crossingPiece(input);
    const row = { id: rows.length, kind, word, input, personal: personal?.name ?? null, ...extra };
    if (piece)
      Object.assign(row, {
        name: piece.name,
        noun: piece.word,
        useKey: piece.useKey,
        mods: piece.modifiers,
        family: piece.concept ?? piece.art ?? piece.noun,
        art: piece.art,
        material: piece.material,
        card: !!piece.miniature,
      });
    rows.push(row);
  }
  for (const word of new Set([...g.nouns.keys(), ...names])) {
    const piece = g.coursePiece(word);
    if (!piece && !names.has(word)) {
      // A private build can also have an independent library sense. Test both.
      if (!g.crossingPiece(word)) excluded.push(word);
      add("noun", word, word, raw(g, word), { library: true });
      continue;
    }
    add("noun", word, word, piece, { required: targets.has(word) });
  }
  for (const [alias, parent] of g.forms) {
    const p = g.coursePiece(alias),
      base = g.coursePiece(parent);
    forms.push({
      alias,
      parent,
      resolved: p?.word,
      key: p?.useKey,
      expected: base?.useKey,
      personal: g.crossingPiece(alias)?.name,
    });
  }
  for (const [word] of g.readings) {
    const options = g.meanings(word);
    senses.push({
      word,
      options: options.map(({ idea, label }) => ({
        label,
        name: idea.name,
        accepted: !!g.coursePiece(idea.name),
      })),
    });
    for (const { idea, label } of options)
      if (!names.has(idea.name) && g.coursePiece(idea.name)) {
        add("sense", word, idea.name, g.coursePiece(idea.name), { label });
        names.add(idea.name);
      }
  }
  for (const word of new Set([...requiredAdj, ...g.modifierNames])) {
    // Inverse modifiers need a positive starting state. A clean block cannot prove cleaning.
    const trait = g.traits.get(word);
    const inverse = new Map(
      Object.entries({
        plain: "zebra",
        visible: "invisible block",
        decaf: "coffee",
        matte: "sparkly block",
        grown: "puppy",
        blunt: "sharp block",
        grounded: "jumping dog",
        nonspinning: "spinning wheel",
        smokeless: "smoky block",
        colorfast: "color-changing block",
        clean: "muddy block",
        absorbent: "waterproof block",
        omnivorous: "picky dog",
        independent: "curious dog",
        gentle: "scary dog",
        repaired: "broken block",
        awake: "sleeping dog",
      }),
    );
    const edit = Object.hasOwn(edits, word) ? edits[word] : inverse.get(trait);
    const hosts = new Set([
      edit ?? (Object.hasOwn(examples, word) ? examples[word] : "block"),
      "block",
      "dog",
      "car",
      "fan",
      "apple",
      "plank",
      "ball",
      "door",
      "spring",
      "lamp",
      "boat",
      "wall",
      "crate",
      "shirt",
      "building",
      "ladder",
      "tree",
      "bell",
      "fire",
      "water",
      "rocket",
    ]);
    let found;
    for (const host of hosts) {
      const parent = g.coursePiece(host);
      if (!parent) continue;
      const input = word + " " + host;
      const p = edit === host ? g.coursePiece(word, parent) : g.coursePiece(input);
      if (!p?.modifiers.includes(word)) continue;
      const delta = changes(parent, p);
      found = { host, input: edit === host ? p.name : input, p, delta, edit: edit === host };
      if (delta.length) break;
    }
    if (!found) {
      for (const host of [
        ...hosts,
        "bird",
        "wire",
        "battery",
        "camera",
        "torch",
        "magnet",
        "generator",
        "sponge",
        "key",
        "hammer",
        "brush",
        "saw",
        "wheel",
        "kite",
        "light bulb",
        "robot",
        "gun",
        "fish",
        "cloth",
        "book",
        "box",
        "wood",
        "paper",
        "steel ball",
        "balloon",
      ]) {
        const base = raw(g, host);
        let p;
        try {
          p = host === edit && base ? g.describe(word, base) : raw(g, word + " " + host);
        } catch {
          continue;
        }
        if (p?.modifiers.includes(word) && base) {
          found = {
            host,
            input: host === edit ? p.name : word + " " + host,
            edit: host === edit,
            p,
            delta: changes(base, p),
            library: true,
          };
          if (found.delta.length) break;
        }
      }
    }
    add("adjective", word, found?.input ?? word, found?.p, {
      library: found?.library,
      host: found?.host,
      edit: found?.edit,
      delta: found?.delta,
      required: requiredAdj.has(word),
    });
  }
  return { rows, forms, excluded, senses };
}
