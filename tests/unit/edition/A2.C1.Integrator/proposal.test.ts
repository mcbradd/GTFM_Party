import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

type Sense = [id: number, key: string];
type Proposal = {
  packet: string;
  owner: string;
  input: {
    senses: Sense[];
    refs: {
      sense: number;
      operation: number;
      form: number;
      part: number;
      lane: number;
      direction: number;
    };
    release: Record<string, string>;
    pages: Record<string, string>;
    seed: number;
    credit: string;
    sample: { slug: string; comparison: string; grant: number; eligible: boolean };
  };
  expected: {
    reversed: number[];
    pages: Record<string, string>;
    manifest: string;
    content: string;
    receipt: string;
    draws: Record<string, number[]>;
    afterDecoration: number[];
  };
  refusals: { case: string; reason: string; grant: number }[];
};

const read = (): Proposal =>
  JSON.parse(readFileSync(new URL("proposal.json", import.meta.url), "utf8"));
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const hash = (value: unknown) => digest(JSON.stringify(value));
const ids = (rows: Sense[]) => rows.toReversed().map(([id]) => id);

test("identifiers control accepts a stable reversal and exposes a positional swap", () => {
  const expected = ids([
    [17, "reed"],
    [2048, "heron"],
  ]);
  assert.deepEqual(expected, [2048, 17]);
  assert.notDeepEqual(expected, [17, 2048]);
});

test("identifiers survive actual source reversal", () => {
  const { input, expected } = read();
  assert.deepEqual(input.senses, [
    [17, "reed"],
    [2048, "heron"],
  ]);
  assert.deepEqual(expected.reversed, ids(input.senses));
});

test("release binds the content independently of build time and sample receipt", () => {
  const { packet, owner, input: x, expected: y } = read();
  assert.deepEqual([packet, owner], ["C1.v1", "Integrator"]);
  const keys = ["boards", "catalogue", "plates", "presentation", "receivers", "rules"];
  assert.deepEqual(Object.keys(x.pages).sort(), keys);
  const pages = keys.map((k) => [k, digest(x.pages[k])]);
  assert.deepEqual(y.pages, Object.fromEntries(pages));
  assert.equal(y.manifest, hash(pages));
  const content = hash([
    y.manifest,
    x.senses,
    Object.entries(x.refs).sort(),
    x.credit,
    x.sample.slug,
    x.sample.comparison,
  ]);
  assert.equal(y.content, content);
  const names = [
    "app",
    "build",
    "catalog",
    "data",
    "engine",
    "protocol",
    "receipt",
    "rights",
    "rules",
    "save",
    "sha",
    "source",
    "survey",
    "time",
  ];
  assert.deepEqual(Object.keys(x.release).sort(), names);
  assert.match(x.release.sha, /^[0-9a-f]{40}$/);
  assert.equal(new Date(x.release.time).toISOString(), x.release.time);
  assert.equal(x.release.engine, "@dimforge/rapier2d-deterministic-compat@0.21.0");
  assert.equal(x.release.protocol, "edition-v1");
  assert.equal(
    y.receipt,
    hash([content, names.map((k) => [k, x.release[k]]), x.sample.grant, x.sample.eligible]),
  );
  assert.deepEqual([x.sample.slug, x.sample.grant, x.sample.eligible], ["press-m01", 10001, true]);
  assert.ok(x.credit.trim());
});

test("six independent u32 draws survive a decoration-only advance", () => {
  const { packet, input, expected } = read();
  assert.equal(input.seed, 4294967295);
  const domains = ["atlas", "behavior", "bots", "decoration", "relationships", "terrain"];
  assert.deepEqual(Object.keys(expected.draws).sort(), domains);
  for (const domain of domains) {
    const values = [0, 1].map((i) =>
      Buffer.from(hash([packet, input.seed, domain, i]), "hex").readUInt32BE(),
    );
    assert.deepEqual(expected.draws[domain], values);
  }
  assert.equal(new Set(Object.values(expected.draws).flat()).size, 12);
  assert.deepEqual(
    expected.afterDecoration,
    domains.map((d) => expected.draws[d][d === "decoration" ? 1 : 0]),
  );
});

test("single-fact refusals preserve existing evidence and invalidate changed samples", () => {
  const { input, expected, refusals } = read();
  assert.deepEqual(input.refs, {
    sense: 17,
    operation: 65535,
    form: 4294967295,
    part: 70000,
    lane: 65535,
    direction: 1,
  });
  const inspect = (x: Proposal["input"]) => {
    for (const [key, n] of Object.entries(x.refs)) {
      const max =
        key === "direction"
          ? 1
          : key === "sense"
            ? 2048
            : ["part", "form"].includes(key)
              ? 4294967295
              : 65535;
      if (!Number.isInteger(n) || n > max || n < (key === "direction" ? 0 : 1)) return "range";
    }
    const live = x.senses.find(([id]) => id === x.refs.sense);
    if (!live?.[1]) return "sense-in-use";
    if (live[1] !== "reed") return "id-rebound";
    if (!x.credit.trim()) return "missing-credit";
    if (digest(x.pages.plates) !== expected.pages.plates) return "page-mismatch";
    if (x.sample.slug === input.sample.slug && x.sample.comparison !== input.sample.comparison)
      return "new-proof";
    if (x.release.build !== input.release.build) return "build-mismatch";
    return "ok";
  };
  assert.equal(inspect(input), "ok");
  const mutations: Record<string, (x: Proposal["input"]) => void> = {
    tombstone: (x) => {
      x.senses[0][1] = "";
    },
    rebind: (x) => {
      x.senses[0][1] = "heron";
    },
    absent: (x) => {
      x.refs.sense = 0;
    },
    overflow: (x) => {
      x.refs.sense = 2049;
    },
    operation: (x) => {
      x.refs.operation = 65536;
    },
    form: (x) => {
      x.refs.form = 4294967296;
    },
    direction: (x) => {
      x.refs.direction = 2;
    },
    page: (x) => {
      x.pages.plates += "!";
    },
    credit: (x) => {
      x.credit = "";
    },
    comparison: (x) => {
      x.sample.comparison += "!";
    },
    attempt: (x) => {
      x.release.build += ".2";
    },
  };
  const observed = Object.entries(mutations).map(([name, change]) => {
    const x = structuredClone(input);
    change(x);
    const reason = inspect(x);
    assert.notEqual(reason, "ok");
    return { case: name, reason, grant: x.sample.grant };
  });
  assert.deepEqual(refusals, observed);
});
