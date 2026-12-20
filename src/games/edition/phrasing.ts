// Translate only complete clauses. The normal noun resolver still decides
// which traits make sense and how a creation is saved or replicated.
const equipment = {
  wings: "winged",
  wheels: "wheeled",
  "a saddle": "rideable",
  "a parachute": "parachuting",
  springs: "spring-loaded",
  "a magnet": "magnetic",
  "a motor": "motorized",
};
const materials =
  "wood metal steel iron glass ice stone granite concrete marble fabric cloth wool canvas cotton crystal porcelain ceramic rubber".split(
    " ",
  );
const actions = {
  fly: "flying",
  float: "floating",
  swim: "swimming",
  sink: "sinking",
  bounce: "bouncy",
  jump: "jumping",
  hop: "hopping",
  spin: "spinning",
  glide: "gliding",
  hover: "hovering",
  roll: "wheeled",
};
const verbs: Record<string, string> = {};
for (const [verb, trait] of Object.entries(actions)) {
  verbs[verb === "fly" ? "flies" : verb + "s"] = trait;
  verbs["can " + verb] = trait;
}
const canContinue = {
  ...actions,
  ...Object.fromEntries(Object.entries(verbs).filter(([key]) => key.startsWith("can "))),
};
const clauses: Record<string, Record<string, string>> = {
  with: equipment,
  without: { wings: "wingless", wheels: "wheel-less" },
  on: { wheels: "wheeled" },
  made: Object.fromEntries(materials.map((m) => [m, m === "wood" ? "wooden" : m])),
  that: verbs,
  which: verbs,
  player: {
    ride: "rideable",
    climb: "climbable",
    collect: "collectible",
    drive: "drivable",
    steer: "drivable",
    pilot: "drivable",
    fly: "flying drivable",
  },
};

export function trailingTraits(phrase: string, nounStart: (head: string[]) => number | undefined) {
  // A connector may itself belong to a compound noun. Keep the longest head.
  const markers = [
    ...phrase.matchAll(
      / (?:and )?((?:that |which )?i can|made (?:out of|from|of)|with|without|that|which|on|and)(?= |$)/g,
    ),
  ];
  if (!markers.length || nounStart(phrase.split(" ")) !== undefined) return;
  for (let i = markers.length - 1; i >= 0; i--) {
    if (markers[i][1] === "and") continue;
    const head = phrase.slice(0, markers[i].index).split(" ");
    const start = nounStart(head);
    if (start === undefined) continue;
    const traits: string[] = [];
    let options: Record<string, string> = {};
    for (let j = i; j < markers.length; j++) {
      const marker = markers[j],
        connector = marker[1];
      if (connector !== "and")
        options = clauses[connector.endsWith("i can") ? "player" : connector.split(" ")[0]];
      const offset = marker.index! + marker[0].length;
      const value = phrase.slice(offset, markers[j + 1]?.index).trim();
      if (!Object.hasOwn(options, value)) {
        const rest = phrase.slice(markers[j + 1]?.index ?? phrase.length);
        return {
          error: phrase.slice(value ? offset + 1 : marker.index! + 1),
          value,
          options: Object.keys(options),
          replace: (choice: string) => phrase.slice(0, offset) + " " + choice + rest,
        };
      }
      traits.push(...options[value].split(" "));
      if (value.startsWith("can ")) options = canContinue;
    }
    head.splice(start, 0, ...traits);
    return { words: head };
  }
}
