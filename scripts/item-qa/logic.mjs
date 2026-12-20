import { resolve } from "./catalog.mjs";

// Each family is a question, not a presumption that every member should react.
export const families = {
  attraction: ["magnetic", "hasMagnet"],
  wind: ["airflow", "hasWind"],
  conduct: ["conductive"],
  power: ["powerSource", "energized", "needsPower", "solar", "electrical"],
  ignite: ["flammable"],
  extinguish: ["spray", "waterDrop", "rain", "respondsToFire"],
  heat: ["flame", "burning", "hot"],
  chill: ["cold"],
  wet: ["wet", "thirsty"],
  rebound: ["bouncy", "launchSpeed"],
  carry: ["carryable", "courseCargo", "canCarry"],
  climb: ["climbPath", "hasLadder"],
  lift: ["liftRate"],
  belt: ["conveyor", "hasBelt"],
  propel: ["thrust", "speed", "jumpSpeed"],
  flight: ["flying", "canopy", "balloon"],
  ride: ["roadRide", "waterRide", "wheels"],
  swim: ["swimming", "floating"],
  unlock: ["unlocks", "keyType"],
  gate: ["doorway", "locked"],
  sound: ["noise", "instrument"],
  sense: ["sensor", "optic", "beam"],
  cut: ["cuts"],
  break: ["fragile", "broken"],
  repair: ["repairing", "repairs", "repairTool"],
  paint: ["paint", "paintTool", "sampleColor"],
  wash: ["cleaner", "waterproof", "unpainted"],
  mature: ["maturesTo", "grownName", "grows"],
  hatch: ["hatchesTo", "nursery", "broodRange"],
  pollinate: ["pollinator"],
  behavior: ["mood", "seeks", "hungry", "brave", "fed", "scary", "interest"],
  cook: ["kitchen", "cooksTo", "cookRange", "servingTemperature"],
  fish: ["fishing", "aquatic", "diving"],
  grip: ["gripFactor", "iceGrip"],
  apply: ["tool", "applies", "surface", "initialCoating"],
  launch: ["balloonLift", "rocketMotor", "rotor", "winged"],
  light: ["glow", "sparkle"],
  attach: ["attachedSteps", "attachedClimb", "linked"],
  rotate: ["spin"],
  smoke: ["mist", "smoky"],
  eat: ["edible", "diet", "food"],
  drink: ["drinkable"],
  pickup: ["pickupOnly", "lootKind"],
  switch: ["trigger", "switchedOff"],
  transform: ["coating", "painted", "colorChanging"],
  storage: ["lootContainer", "rewards"],
  signal: ["objectSpec"],
};
const tools = {
  wood: "saw",
  metal: "hacksaw",
  stone: "pickaxe",
  glass: "hammer",
  fabric: "scissors",
  ice: "pickaxe",
};
const facts = {
  "steel ball": ["metal", true],
  "iron ball": ["metal", true],
  fan: ["airflow", true],
  magnet: ["magnetic", true],
  "fire extinguisher": ["spray", true],
  "fire hose": ["spray", true],
  "water pistol": ["spray", true],
  apple: ["edible", true],
  bell: ["noise", true],
  ladder: ["climbPath", true],
  key: ["unlocks", true],
  trampoline: ["bouncy", true],
  ball: ["bouncy", true],
  glass: ["fragile", true],
};
const modifierFacts = {
  fireproof: ["flammable", false],
  insulated: ["conductive", false],
  wooden: ["material", "wood"],
  metal: ["material", "metal"],
  icy: ["cold", true],
  edible: ["edible", true],
  inedible: ["edible", false],
  bouncy: ["bouncy", true],
  reinforced: ["reinforced", true],
  locked: ["locked", true],
  open: ["locked", false],
  broken: ["broken", true],
  drinkable: ["drinkable", true],
};
const skip = new Set([
  "w",
  "h",
  "color",
  "name",
  "word",
  "useKey",
  "art",
  "modifiers",
  "concept",
  "emblem",
  "icon",
  "noun",
  "initialAngle",
  "pattern",
]);
function active(p, keys) {
  return keys.some((k) => (Array.isArray(p[k]) ? p[k].length : !!p[k]));
}
function keyFor(p) {
  return p.miniature ? "picture" : p.art || p.animal || p.instrument || p.concept;
}
export function inspect(g, rows) {
  const toolsByName = Object.fromEntries(Object.values(tools).map((t) => [t, g.describe(t)]));
  const scene = g.river();
  scene.lineUp();
  const all = [],
    cohorts = new Map(),
    unmapped = new Map();
  const mapped = new Set(Object.values(families).flat());
  const keys = ["key", "red key", "blue key", "master key"].map((k) => g.describe(k));
  try {
    for (const r of rows) {
      const p = resolve(g, r);
      if (!p) {
        all.push(null);
        continue;
      }
      const observed = Object.keys(families).filter((k) => active(p, families[k]));
      if (p.handling === "carry" && !observed.includes("carry")) observed.push("carry");
      const cohort = keyFor(p);
      const evidence = { observed, cohort, checks: [], questions: [], attributes: {} };
      all.push(evidence);
      for (const [k, v] of Object.entries(p)) {
        if (!v || skip.has(k) || typeof v === "object") continue;
        evidence.attributes[k] = v;
        if (!mapped.has(k)) unmapped.set(k, (unmapped.get(k) ?? 0) + 1);
      }
      function check(test, expected, actual, basis, source = "words.ts") {
        evidence.checks.push({
          test,
          expected,
          actual,
          basis,
          source,
          ok: JSON.stringify(expected) === JSON.stringify(actual),
        });
      }
      if (r.required && r.library)
        check("required maker eligibility", true, false, "frequency fixture");
      if (r.kind === "noun" && r.required)
        check("requested noun", r.word, p.word, "frequency fixture");
      if (r.kind === "adjective") {
        check("modifier retained", true, p.modifiers.includes(r.word), "modifier registry");
        if (!r.delta?.length)
          evidence.questions.push(
            "No effective change on " + r.host + ". Check default and modifier priority.",
          );
      }
      if (r.kind === "noun" && cohort && cohort !== "picture") {
        const k = [r.library ? "raw" : "race", cohort, p.material, p.fixed].join("/");
        if (!cohorts.has(k)) cohorts.set(k, []);
        cohorts.get(k).push({ r, evidence });
      }
      const fact = r.kind === "noun" ? facts[r.word] : modifierFacts[r.word];
      if (Array.isArray(fact)) {
        const [k, value] = fact;
        const actual = typeof value === "boolean" ? !!p[k] : p[k];
        if (actual !== value)
          evidence.questions.push(
            "Meaning suggests " +
              k +
              " = " +
              value +
              ", resolved " +
              String(actual) +
              ". Check sense, exceptions and host.",
          );
      }
      if (p.miniature) {
        check(
          "picture cannot act as subject",
          [],
          ["airflow", "magnetic", "unlocks", "spray", "powerSource", "flame", "noise"].filter(
            (k) => p[k],
          ),
          "collectible exception",
        );
        check("picture pickup", true, !!p.pickupOnly, "collectible exception");
      }
      if (p.concept === "food" && !r.library && r.kind === "noun")
        check("food use", true, !!(p.edible || p.drinkable), "English fixture");
      if (p.concept === "drink" && !r.library && r.kind === "noun")
        check("drink use", true, !!p.drinkable, "English fixture");
      if (r.word === "rubberized") {
        check("grip", 3, p.friction, "rubberized brief");
        check("rebound", true, p.bouncy, "rubberized brief");
      }
      if (p.material && tools[p.material]) {
        const name = tools[p.material],
          tool = toolsByName[name];
        check("cut by " + name, !p.reinforced, g.canCut(tool, p), "material matrix", "river.ts");
        check(
          "reinforced twin",
          false,
          g.canCut(tool, { ...p, reinforced: true }),
          "reinforced exclusion",
          "river.ts",
        );
      }
      if (p.locked || p.keyType) evidence.keys = keys.map((key) => [key.name, g.keyFits(p, key)]);
      if (p.noise > 0) {
        const at = (d) => g.audibleAt(p, { x: 0, y: 0 }, { x: d, y: 0 });
        check(
          "audible at range then one unit farther",
          [true, false],
          [at(p.noise), at(p.noise + 1)],
          "boundary",
          "river.ts",
        );
      }
      // Test the runtime target query, including an independently materialized control.
      const target = { ...p, body: { translation: () => ({ x: 299, y: 0 }) } };
      const attracted = (q, x) =>
        [...scene.magneticTargets({ x, y: 0 }, undefined, [q])].length > 0;
      check(
        "private magnet at 299 and 300",
        [p.material === "metal" && !p.fixed && !p.pickupOnly, false],
        [attracted(target, 0), attracted(target, -1)],
        "material, mobility, pickup exclusion",
        "river.ts",
      );
      if (
        !p.miniature &&
        p.material === "metal" &&
        !p.conductive &&
        !p.broken &&
        !p.switchedOff &&
        !p.modifiers.some((x) => ["unpowered", "insulated"].includes(g.traits.get(x)))
      )
        evidence.questions.push(
          "Metal without conduction. Check insulation, power and switch state.",
        );
      if (p.objectSpec) {
        const brief = g.briefs?.get("object-" + p.word.replaceAll(" ", "-"));
        evidence.intent = brief?.goal;
        evidence.rules = p.objectSpec.rules.map(([trigger, signal, effect]) => {
          const supported =
            (p.word === "shirt" &&
              ((trigger === "wind" && effect === "lift") ||
                (trigger === "near" && effect === "glide" && signal === "wind") ||
                (trigger === "heat" && effect === "drop" && signal === "heat"))) ||
            (p.word === "building" &&
              ((trigger === "charge" && effect === "lift") ||
                (trigger === "near" && effect === "brake" && signal === "wind") ||
                (trigger === "heat" && effect === "lift" && signal === "wind") ||
                (trigger === "sound" && effect === "drop")));
          if (!supported && !brief?.parent)
            evidence.questions.push(
              trigger +
                " → " +
                effect +
                " emits " +
                signal +
                ". No explicit justification in the short brief. Check the intended convention and player cue.",
            );
          return {
            trigger,
            signal,
            effect,
            basis: supported ? "brief" : brief?.parent ? "inherited" : "unexplained",
          };
        });
      }
    }
  } finally {
    scene.dispose();
  }
  const gaps = [];
  for (const [key, group] of cohorts) {
    const keys = new Set(group.map((x) => x.r.useKey));
    if (keys.size < 6) continue;
    for (const family of Object.keys(families)) {
      const byKey = new Map(
        group.filter((x) => x.evidence.observed.includes(family)).map((x) => [x.r.useKey, x]),
      );
      if (byKey.size / (keys.size - 1) < 0.9) continue;
      for (const { r, evidence } of group) {
        if (evidence.observed.includes(family)) continue;
        const support = [...byKey.values()].filter((x) => x.r.useKey !== r.useKey);
        if (support.length / (keys.size - 1) < 0.9) continue;
        const gap = {
          id: r.id,
          word: r.word,
          family,
          cohort: key,
          support: support.length,
          peers: keys.size - 1,
          examples: support.slice(0, 4).map((x) => x.r.word),
        };
        gaps.push(gap);
        evidence.questions.push(
          "Missing " +
            family +
            " compared with " +
            gap.support +
            "/" +
            gap.peers +
            " peers including " +
            gap.examples.join(", ") +
            ". Verify intended exception.",
        );
      }
    }
  }
  return { all, gaps, unmapped: Object.fromEntries(unmapped), families };
}
