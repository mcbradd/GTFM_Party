import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual as equal } from "node:util";

// Private shape of the synthetic observation, independent of the producers' validators.
type Guard<T> = (value: unknown) => value is T;
type Checked<G> = G extends Guard<infer T> ? T : never;
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && Object.getPrototypeOf(v) === Object.prototype;
const word = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.trim() === v;
const integer = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const count = (v: unknown): v is number => integer(v) && v >= 0;
const flag = (v: unknown): v is boolean => typeof v === "boolean";

function list<T>(guard: Guard<T>, length?: number): Guard<T[]> {
  return (v): v is T[] =>
    Array.isArray(v) &&
    (length === undefined || v.length === length) &&
    Object.keys(v).length === v.length &&
    v.every(guard);
}
function fields<S extends Record<string, Guard<unknown>>>(checks: S) {
  const entries = Object.entries(checks);
  return (v: unknown): v is { [K in keyof S]: Checked<S[K]> } =>
    record(v) &&
    Object.keys(v).length === entries.length &&
    entries.every(([key, validate]) => Object.hasOwn(v, key) && validate(v[key]));
}

const words = list(word);
const pair = list(count, 2);
const transfer = (v: unknown): v is [number, string, string] =>
  Array.isArray(v) && v.length === 3 && count(v[0]) && word(v[1]) && word(v[2]);
const observation = fields({
  revision: word,
  custody: fields({
    signer: word,
    finder: word,
    closer: word,
    signed: flag,
    fresh: flag,
    access: words,
    deposits: count,
    sealedAt: count,
    inspectedAt: count,
  }),
  opening: fields({
    history: pair,
    draws: list(count),
    selected: count,
    cell: word,
    retry: word,
    committed: word,
    restored: word,
    plans: words,
    fallbacks: count,
    constructions: count,
    broken: count,
  }),
  activity: fields({
    motionTick: count,
    changes: list(transfer, 2),
    usefulTick: count,
    renewedTick: count,
    aperture: count,
    withoutSource: count,
    changedLoad: count,
    intakeDirection: integer,
    paintedDirection: integer,
    patch: pair,
    feed: count,
  }),
  route: fields({
    fixedBeforeMake: words,
    ticks: count,
    stamps: count,
    clearanceMm: list(integer),
    paths: words,
  }),
  challenge: fields({
    substitutes: count,
    nearMisses: count,
    unrelatedTransfer: count,
    matchedMissTransfer: count,
    winsByWorldMask: fields({ flight: count, giant: count, ice: count, bridge: count }),
  }),
  job: fields({
    methods: words,
    wrongTakes: list(flag),
    substitution: word,
    target: count,
    contact: count,
    holdTicks: count,
    orderedTicks: list(count, 3),
    retryCounters: pair,
    prepared: word,
    retried: word,
    firstCredit: flag,
    first: word,
    decisive: (v): v is string | null => v === null || word(v),
    nouns: list(word, 2),
    colors: list(word, 2),
    incidental: word,
    alternate: flag,
    picture: word,
    masteryCondition: flag,
    mastery: flag,
  }),
  studio: fields({
    pins: count,
    slots: count,
    edits: count,
    freshStamps: count,
    step: pair,
    composition: words,
    refusedSave: words,
    reset: words,
    optedIn: flag,
    copied: words,
  }),
});

const planShape = fields({
  cells: list(fields({ id: word, screened: count })),
  starts: words,
  destinations: words,
  encounters: words,
  pairs: words,
  pins: words,
});

// One-way check against the approved public site table. No comparison to a generated game registry.
function expectedPlan() {
  const table = readFileSync(
    new URL("../../../../docs/production2/lock/sites.ndjson", import.meta.url),
    "utf8",
  ).replaceAll("\r\n", "\n");
  const digest = "707a5034a11099a5657ab0ec9dab8cac72ef0a3a0bfd93b32d320b5b6e602565";
  if (createHash("sha256").update(table).digest("hex") !== digest)
    throw new Error("Q03 unapproved site table");
  const sites = table
    .trim()
    .split("\n")
    .map((row) => JSON.parse(row) as [string, string, string, string]);
  const cells = new Set<string>();
  const starts = new Set<string>();
  const destinations = new Set<string>();
  const encounters = new Set<string>();
  const pairs = new Set<string>();
  const pins = new Set<string>();
  for (const land of "MOBTCFYS") {
    for (let number = 1; number <= 6; number++) {
      const plate = land + number;
      for (const a of "123") for (const b of "123") if (a !== b) pairs.add(`${plate}/${a}${b}`);
      for (const encounter of "ABC") {
        encounters.add(`${plate}/${encounter}`);
        for (const supply of ["Gear", "Leaf", "Sail"]) {
          const cell = `${plate}/${encounter}/${supply}`;
          cells.add(cell);
          starts.add(`${cell}/1`);
          starts.add(`${cell}/2`);
        }
      }
    }
    for (const variant of [1, 2])
      for (const run of ["actual", "counter"]) {
        const prefix = `${land}/${variant}/${run}/`;
        for (let pin = 1; pin <= 6; pin++) pins.add(`${prefix}pin${pin}`);
        for (let suggestion = 1; suggestion <= 3; suggestion++)
          pins.add(`${prefix}suggestion${suggestion}`);
        pins.add(`${prefix}other`);
      }
  }
  for (const [id, , plate] of sites) {
    for (const start of starts)
      if (start.startsWith(`${plate}/`)) destinations.add(`${id}/${start}`);
  }
  if (sites.length !== 192 || destinations.size !== 3456)
    throw new Error("Q03 site inventory mismatch");
  return { cells, starts, destinations, encounters, pairs, pins };
}
const expected = expectedPlan();

function exact(actual: string[], wanted: Set<string>) {
  return (
    actual.length === wanted.size &&
    new Set(actual).size === wanted.size &&
    actual.every((key) => wanted.has(key))
  );
}

function checkPlan(plan: Checked<typeof planShape>, failures: string[]) {
  if (
    !exact(
      plan.cells.map((cell) => cell.id),
      expected.cells,
    ) ||
    plan.cells.some((cell) => cell.screened < 19)
  )
    failures.push("screening");
  for (const key of ["starts", "destinations", "encounters", "pairs", "pins"] as const) {
    if (!exact(plan[key], expected[key])) failures.push(`plan-${key}`);
  }
}

type Sample = Checked<typeof observation>;
function checkOpening(o: Sample["opening"], failures: string[]) {
  const [left, right] = o.history;
  const tie = left === right;
  const picked = tie ? o.draws[0] : left < right ? 1 : 2;
  if (o.draws.length !== (tie ? 1 : 0) || ![1, 2].includes(picked) || o.selected !== picked)
    failures.push("selection");
  // This synthetic probe forces the first construction to fail before commitment.
  const replacement = `${o.cell}/${3 - picked}`;
  if (
    [1, 2].includes(picked) &&
    (!expected.cells.has(o.cell) || o.retry !== replacement || o.committed !== replacement)
  )
    failures.push("sibling");
  if (o.restored !== o.committed) failures.push("restore");
  if (o.plans.length !== 2 || o.plans[0] === o.plans[1]) failures.push("variant");
  if (o.constructions === 0 || o.fallbacks > Math.floor(o.constructions / 100))
    failures.push("fallback");
  if (o.broken !== 0) failures.push("broken-start");
}

function checkActivity(a: Sample["activity"], failures: string[]) {
  const [[t1, source, link], [t2, input, target]] = a.changes;
  if (a.motionTick < 1 || a.motionTick > 60) failures.push("motion");
  if (
    t1 < a.motionTick ||
    t2 <= t1 ||
    t2 > 240 ||
    source !== "current" ||
    link !== "wheel" ||
    input !== link ||
    target !== "gate"
  )
    failures.push("linked-change");
  if (a.usefulTick < t2 || a.usefulTick > 600 || a.aperture === 0) failures.push("opportunity");
  if (a.renewedTick !== 3600) failures.push("renewal");
  if (a.withoutSource === a.aperture) failures.push("causal-ablation");
  if (a.changedLoad === a.aperture) failures.push("intervention");
  if (Math.abs(a.intakeDirection) !== 1 || a.intakeDirection !== a.paintedDirection)
    failures.push("mirrored-intake");
  if (a.feed < a.patch[0] || a.feed > a.patch[1]) failures.push("wrong-patch");
}

function checkJob(job: Sample["job"], failures: string[]) {
  if (
    job.methods.length !== 3 ||
    new Set(job.methods).size !== 3 ||
    !job.methods.includes(job.first) ||
    (job.decisive !== null && !job.methods.includes(job.decisive))
  )
    failures.push("methods");
  if (job.wrongTakes.length !== 3 || job.wrongTakes.some(Boolean)) failures.push("misses");
  if (job.methods.includes(job.substitution)) failures.push("fresh-method");
  if (job.target !== job.contact) failures.push("original");
  if (job.holdTicks < 120 || job.holdTicks > 2400) failures.push("hold");
  const [one, two, three] = job.orderedTicks;
  if (!(0 < one && one < two && two < three && three <= 2400)) failures.push("event-order");
  if (job.retried !== job.prepared || job.retryCounters.some((n) => n !== 0))
    failures.push("retry");

  // Credit follows the decisive transfer, never palette, noun, stunt or mastery.
  const second = job.decisive !== null && job.decisive !== job.first;
  if (!job.firstCredit) failures.push("first-credit");
  if (job.alternate !== second) failures.push("alternate");
  if (job.picture !== (second ? job.decisive : job.first)) failures.push("picture");
  if (job.masteryCondition !== job.mastery) failures.push("mastery");
}

function checkStudio(s: Sample["studio"], failures: string[]) {
  if (s.pins !== 6 || s.slots !== 12 || s.edits !== 24 || s.freshStamps !== 3)
    failures.push("studio-budget");
  if (s.step[1] - s.step[0] !== 1) failures.push("step");
  if (
    !equal(s.composition, ["base", "print"]) ||
    !equal(s.refusedSave, s.composition) ||
    !equal(s.reset, s.composition)
  )
    failures.push("composition");
  const chosen = s.optedIn ? [...s.composition, "drum"] : s.composition;
  if (!equal(s.copied, chosen)) failures.push("optional-pin");
}

/** Inspect a synthetic sample, optionally joined to the entire planned case inventory. */
export function inspectQ03Observation(value: unknown, expectedRevision: string): string[] {
  if (!record(value)) return ["invalid-observation"];
  const { plan, ...sample } = value;
  if (!observation(sample)) return ["invalid-observation"];
  const failures: string[] = [];
  if (sample.revision !== expectedRevision || expectedRevision !== "synthetic-r1")
    failures.push("revision");
  if (Object.hasOwn(value, "plan")) {
    if (!planShape(plan)) return ["invalid-observation"];
    checkPlan(plan, failures);
  }

  const { custody: c, route: r, challenge: h } = sample;
  const identities = [c.signer, c.finder, c.closer].map((id) => id.normalize("NFKC").toLowerCase());
  if (new Set(identities).size !== 3) failures.push("alias");
  if (!c.fresh) failures.push("exposed");
  if (!c.signed) failures.push("unsigned");
  if (c.deposits !== 1) failures.push("deposit");
  if (c.inspectedAt <= c.sealedAt) failures.push("early-review");
  if (!exact(c.access, new Set(["opening", "goal", "controls", "deposit"])))
    failures.push("projection");

  checkOpening(sample.opening, failures);
  checkActivity(sample.activity, failures);
  if (!equal(r.fixedBeforeMake, ["entrance", "exit"])) failures.push("gates");
  if (r.ticks < 22 * 60 || r.ticks > 30 * 60) failures.push("road-time");
  if (r.stamps !== 0) failures.push("assistance");
  if (r.clearanceMm.length !== 4 || r.clearanceMm.some((n) => n < 100)) failures.push("sweep");
  if (r.paths.length !== 3 || new Set(r.paths).size !== 3 || !r.paths.includes("road"))
    failures.push("routes");

  if (h.substitutes !== 10 || h.nearMisses !== 10) failures.push("challenge-count");
  if (h.unrelatedTransfer === 0 || h.matchedMissTransfer !== 0) failures.push("substitution");
  if (Object.values(h.winsByWorldMask).some((mask) => mask >= 255)) failures.push("universal");
  checkJob(sample.job, failures);
  checkStudio(sample.studio, failures);
  return failures;
}
