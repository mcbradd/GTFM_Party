import { readdirSync, readFileSync } from "node:fs";

import { combinations } from "./combinations.mjs";
import { inspect } from "./logic.mjs";

export function sources(rows) {
  const definitions = new Map(),
    fields = {},
    functions = {};
  const dir = "src/games/edition/";
  const requested = new Set(rows.map((r) => r.word));
  const preferred = ["words.ts", "english.ts", "lexicon.ts", "vocabulary.ts"];
  const dirFiles = readdirSync(dir)
    .filter((x) => x.endsWith(".ts"))
    .sort((a, b) => (preferred.includes(a) ? 0 : 1) - (preferred.includes(b) ? 0 : 1));
  for (const file of dirFiles) {
    const lines = readFileSync(dir + file, "utf8").split(/\r?\n/);
    for (const [i, line] of lines.entries()) {
      const at = file + ":" + (i + 1);
      for (const [, group] of line.matchAll(/"([^"]+)"/g)) {
        for (const word of group.split("|")) {
          if (requested.has(word) && !definitions.has(word)) definitions.set(word, at);
        }
      }
      if (
        !/^(actions|river|power|sensors|tools|surfaces|objects|aquatic|wildlife|motion|food|kitchen|transport)\.ts$/.test(
          file,
        )
      )
        continue;
      const name = line.match(/function\s*\*?\s*(\w+)\(/)?.[1];
      if (name) functions[at] = name;
      for (const [, field] of line.matchAll(/\.(\w+)/g)) {
        if (!Object.hasOwn(fields, field)) fields[field] = [];
        const hits = fields[field];
        if (hits.length < 8 && !hits.includes(at)) hits.push(at);
      }
    }
  }
  for (const r of rows) {
    r.source = definitions.get(r.word) ?? definitions.get(r.noun) ?? "words.ts";
    if (r.word === "shirt" || r.word === "building") r.source = "objects/" + r.word + ".json";
    if (r.word === "rubberized") r.source = "adjectives/rubberized.json";
  }
  return { fields, functions };
}

function pixelFailures(f) {
  if (!f?.idle?.area || !f?.shown?.area) return ["Missing rendered pixels"];
  const result = [];
  if (f.recovery) {
    if (f.later.key === f.idle.key) result.push("Frozen reaction frame");
    if (f.recovery.key !== f.idle.key) result.push("Idle redraw differs");
  }
  return result;
}
function distance(a, b) {
  let intersect = 0,
    union = 0;
  for (let i = 0; i < a.mask.length; i++) {
    if (a.mask[i] === "1" || b.mask[i] === "1") union++;
    if (a.mask[i] === "1" && b.mask[i] === "1") intersect++;
  }
  return 1 - intersect / (union || 1);
}
export function analyze(c, sim, logic, combo, v, baseline) {
  const imageGroups = new Map(),
    nouns = new Map(),
    forms = new Map();
  const current = {},
    issues = [];
  const add = (r, type, detail, source, fix) =>
    issues.push({ id: r?.id, type, word: r?.input, detail, source, fix });
  const byWord = new Map();
  for (const r of c.rows) {
    byWord.set(r.input, r);
    if (r.kind === "noun") nouns.set(r.word, r);
    const image = r.frames?.idle;
    if (!image) continue;
    if (!imageGroups.has(image.key)) imageGroups.set(image.key, []);
    imageGroups.get(image.key).push(r);
  }
  for (const f of c.forms) {
    if (f.expected === f.key) continue;
    if (!forms.has(f.parent)) forms.set(f.parent, []);
    forms.get(f.parent).push(f);
  }
  const masks = new Map();
  for (const group of imageGroups.values()) {
    const r = group[0],
      m = r.frames.idle.mask;
    if (!masks.has(m)) masks.set(m, r);
  }
  const nearest = new Map();
  for (const r of masks.values()) {
    const img = r.frames.idle;
    let best = 0.14,
      word;
    for (const q of masks.values()) {
      if (q === r || q.useKey === r.useKey) continue;
      const d = distance(img, q.frames.idle);
      if (d < best) {
        best = d;
        word = q.input;
      }
    }
    if (word) nearest.set(img.mask, { word, overlap: Math.round((1 - best) * 100) });
  }
  for (const r of c.rows) {
    const n = r.id,
      s = sim[n],
      a = logic.all[n],
      f = r.frames;
    r.status = [];
    function flag(type, detail, source, fix) {
      if (!r.status.includes(type)) r.status.push(type);
      add(r, type, detail, source, fix);
    }
    if (!r.name) {
      flag(
        r.required ? "failure" : "gap",
        "No resolved fixture",
        r.source,
        "Check registration, phrase limits and host compatibility.",
      );
      continue;
    }
    if (!s || !a) throw Error("Missing simulation or contracts for " + r.input);
    for (const x of s.failures)
      flag(
        "failure",
        x,
        "river.ts / raceLink.ts",
        "Compare the placement and replay at the recorded tick. Check role, layer and selected body.",
      );
    for (const x of a.checks)
      if (!x.ok)
        flag(
          "failure",
          x,
          x.source,
          "Compare the resolved traits with the contract and its negative control.",
        );
    for (const q of a.questions)
      flag(
        "candidate",
        q,
        r.source,
        "Check the selected sense, family defaults and explicit exceptions. Reproduce with the listed peers.",
      );
    if (r.kind === "noun" && forms.has(r.word))
      flag(
        "alias",
        forms.get(r.word),
        "spellings.ts / words.ts",
        "Check space and hyphen normalization, competing exact nouns and the canonical credit key.",
      );
    for (const reason of pixelFailures(f))
      flag(
        "failure",
        f?.error ?? reason,
        "draw.ts",
        "Check the painter branch, opacity and reaction animation.",
      );
    if (!f?.idle?.area) continue;
    const score = v.results[n];
    if (!score) throw Error("Missing recognition for " + r.input);
    const same = imageGroups.get(f.idle.key);
    const rivals = same.filter((q) => q.useKey !== r.useKey && q.kind === "noun");
    const base = nouns.get(r.host);
    const host = base?.frames?.idle;
    const key = JSON.stringify([r.kind, r.word, r.input]);
    const signature = [f.shown.key, f.idle.key, f.later.key];
    current[key] = signature;
    if (baseline && JSON.stringify(signature) !== JSON.stringify(baseline[key])) {
      flag(
        "change",
        { previous: baseline[key] ?? null, current: signature },
        "draw.ts",
        "Compare against the previous revision. A changed image can be intentional.",
      );
    }
    r.visual = {
      identicalOtherNouns: rivals.length,
      examples: rivals.slice(0, 5).map((q) => q.word),
      similarMask: nearest.get(f.idle.mask),
      labelDependent: f.idle.labels.some((x) => /[a-z0-9]/i.test(x)),
      touchesCrop: !!f.idle.edge,
      comparedWithHost: host
        ? {
            sameArt: host.key === f.idle.key,
            maskChange: distance(host, f.idle),
            colorDelta: f.idle.rgb.map((x, i) => x - host.rgb[i]),
          }
        : undefined,
    };
    if (score.idle.swap?.margin < v.controls.threshold)
      flag(
        "recognition",
        score.idle.swap,
        "draw.ts",
        "Inspect the label-free crop alongside the competing noun. Check distinguishing features at play size.",
      );
    if (rivals.length && r.kind === "noun" && !r.visual.labelDependent)
      flag(
        "lookalike",
        r.visual.examples,
        "draw.ts",
        "Check whether the same artwork is justified by synonyms or needs a distinct silhouette.",
      );
    if (
      host &&
      host.key === f.idle.key &&
      r.delta.some((k) => ["pattern", "color", "opacity"].includes(k))
    )
      flag(
        "candidate",
        "Visible trait changed without changing the isolated render",
        "draw.ts",
        "Check overlays, patterns and tint for this host.",
      );
  }
  if (baseline)
    for (const key of Object.keys(baseline))
      if (!current[key])
        add(
          null,
          "change",
          { removed: JSON.parse(key) },
          "words.ts",
          "Check removed or renamed entry.",
        );
  for (const x of combo.cases)
    if (!x.ok)
      add(
        byWord.get(x.word),
        "failure",
        x,
        x.source,
        "Replay this exact interaction matrix row. Check order, range and seat ownership.",
      );
  const priority = ["failure", "gap", "candidate", "alias", "change", "recognition", "lookalike"];
  issues.sort((a, b) => priority.indexOf(a.type) - priority.indexOf(b.type));
  return { issues, current };
}

export function selfTest(g) {
  const shirt = {
    frames: {
      shown: { area: 8 },
      idle: { area: 8, key: "A" },
      later: { key: "B" },
      recovery: { key: "A" },
    },
  };
  const fan = g.coursePiece("collectible fan");
  const badCard = inspect({ ...g, coursePiece: () => ({ ...fan, airflow: 1 }) }, [
    { word: "collectible fan", input: "collectible fan", kind: "noun" },
  ]);
  const specs = new Map(g.communityObjects);
  const source = specs.get("shirt") ?? { rules: [] };
  specs.set("shirt", { ...source, rules: source.rules.filter((r) => r[0] !== "wind"), tests: [] });
  const mutated = combinations({ ...g, communityObjects: specs });
  const results = {
    blank: pixelFailures({ ...shirt.frames, idle: { area: 0 } }).length > 0,
    frozen: pixelFailures({ ...shirt.frames, later: shirt.frames.idle }).includes(
      "Frozen reaction frame",
    ),
    forbiddenWind: badCard.all[0].checks.some((t) => !t.ok && t.test.startsWith("picture cannot")),
    missingReaction: mutated.cases.some((t) => t.test === "brief" && !t.ok && t.word === "shirt"),
    unchanged: !pixelFailures(shirt.frames).length,
  };
  if (!Object.values(results).every(Boolean))
    throw Error("Diagnostic controls failed " + JSON.stringify(results));
  return results;
}
