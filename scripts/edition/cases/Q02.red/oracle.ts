// Independent C1.v1 sense sample from the Q02.red decision. Sense 35 is retired.
const senses = [
  { id: 17, forms: ["reed"], family: "plant", hull: "stalk", socket: "root", verb: "bend" },
  {
    id: 2048,
    forms: ["heron", "crane-bird"],
    family: "animal",
    hull: "wing",
    socket: "beak",
    verb: "peck",
  },
  { id: 65535, forms: ["otter"], family: "animal", hull: "torso", socket: "paw", verb: "grasp" },
];
const ids = senses.map(({ id }) => id);

function exactKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function exactlyOnce(value: unknown, expected: readonly unknown[]): boolean {
  if (!Array.isArray(value) || value.length !== expected.length) return false;
  const seen = new Set(value);
  return seen.size === expected.length && expected.every((key) => seen.has(key));
}

function checkForms(value: unknown) {
  return (
    exactKeys(
      value,
      senses.flatMap((sense) => sense.forms),
    ) && senses.every(({ id, forms }) => forms.every((form) => value[form] === id))
  );
}

function checkAssembly(value: unknown) {
  if (!exactKeys(value, ids.map(String))) return false;
  return senses.every(({ id, hull, socket, verb }) => {
    const row = value[id];
    return (
      exactKeys(row, ["hull", "socket", "verb"]) &&
      row.hull === hull &&
      row.socket === socket &&
      row.verb === verb
    );
  });
}

const metrics = ["semantic", "silhouette", "use"] as const;
const pairs = [
  { a: 17, b: 2048, semantic: 1, silhouette: 3, use: 2, forward: "e", reverse: "f" },
  { a: 17, b: 65535, semantic: 1, silhouette: 1, use: 3, forward: "a", reverse: "c" },
  { a: 2048, b: 65535, semantic: 2, silhouette: 2, use: 1, forward: "b", reverse: "d" },
];

// Rank each subject separately. Reciprocal judgments never stand in for one another.
function nearest(from: number) {
  const candidates = pairs.filter(({ a, b }) => a === from || b === from);
  return candidates.flatMap((pair) => {
    const reasons = metrics.filter((metric) =>
      candidates.every((other) => pair[metric] <= other[metric]),
    );
    if (!reasons.length) return [];
    const to = pair.a === from ? pair.b : pair.a;
    const suffix = pair.a === from ? pair.forward : pair.reverse;
    return [{ from, to, reasons, suffix }];
  });
}

const edges = ids.flatMap(nearest);
function checkRivals(value: unknown) {
  return (
    Array.isArray(value) &&
    value.length === edges.length &&
    edges.every(({ from, to, reasons, suffix }) =>
      value.some(
        (row) =>
          exactKeys(row, ["from", "to", "reasons", "visual", "functional"]) &&
          row.from === from &&
          row.to === to &&
          exactlyOnce(row.reasons, reasons) &&
          row.visual === `V2${suffix}` &&
          row.functional === `F2${suffix}`,
      ),
    )
  );
}

function square(keys: string[]) {
  return keys.flatMap((left) => keys.map((right) => `${left}/${right}`));
}

const families = square([...new Set(senses.map((sense) => sense.family))]);
const operations = square(["lift", "tint"]);
const compatibility = senses.flatMap(({ id, family }) => [
  `${id}/lift:${family === "plant" ? "rooted" : "rise"}`,
  `${id}/tint:amber`,
]);

const checkpoints = [
  { ordinal: 1, action: "pull peg", cue: "short bar", openingBodies: 22 },
  { ordinal: 50, action: "set stop", cue: "low marimba", openingBodies: 23 },
  { ordinal: 100, action: "draw spoon", cue: "muffled bell", openingBodies: 24 },
];

function checkStudio(value: unknown) {
  if (!exactKeys(value, ["mix", "takes", "clock", "blindCredit", "checkpoints", "withoutMagnet"]))
    return false;
  const { mix, checkpoints: rows } = value;
  if (
    !Array.isArray(mix) ||
    mix.length !== 4 ||
    ![30, 30, 20, 20].every((count, i) => mix[i] === count)
  )
    return false;
  if (
    value.takes !== 1 ||
    value.clock !== false ||
    value.blindCredit !== 0 ||
    value.withoutMagnet !== "spoon stays"
  )
    return false;

  return (
    Array.isArray(rows) &&
    rows.length === checkpoints.length &&
    checkpoints.every(({ ordinal, action, cue, openingBodies }) =>
      rows.some(
        (row) =>
          exactKeys(row, ["ordinal", "action", "cue", "seats", "openingBodies"]) &&
          row.ordinal === ordinal &&
          row.action === action &&
          row.cue === cue &&
          row.openingBodies === openingBodies &&
          exactlyOnce(row.seats, [1, 2, 3, 4, 5, 6]),
      ),
    )
  );
}

const checks: Record<string, (value: unknown) => boolean> = {
  packet: (v) => v === "C1.v1",
  evidence: (v) => v === 4,
  catalog: (v) => v === "press-v1",
  notice: (v) => v === "credits-v1",
  source: (v) => exactlyOnce(v, ids),
  compiled: (v) => exactlyOnce(v, ids),
  rendered: (v) => exactlyOnce(v, ids),
  usable: (v) => exactlyOnce(v, ids),
  forms: checkForms,
  assembly: checkAssembly,
  rivals: checkRivals,
  compatibility: (v) => exactlyOnce(v, compatibility),
  families: (v) => exactlyOnce(v, families),
  operations: (v) => exactlyOnce(v, operations),
  studio: checkStudio,
};

export function inspectQ02Observation(value: unknown): string[] {
  const fields = Object.keys(checks);
  if (!exactKeys(value, fields)) return ["invalid-observation"];
  return fields.filter((field) => !checks[field](value[field]));
}
