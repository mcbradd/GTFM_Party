import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export const versionKeys = [
  "app",
  "protocol",
  "rules",
  "engine",
  "survey",
  "data",
  "save",
  "source",
  "publicCatalog",
  "rights",
  "build",
  "receipt",
] as const;

export const contentKeys = [
  "boardGraphs",
  "rulesTables",
  "receiverFixtures",
  "catalogue",
  "plates",
  "presentation",
  "fileManifest",
] as const;

type VersionKey = (typeof versionKeys)[number];
type ContentKey = (typeof contentKeys)[number];
type Release = {
  git: string;
  buildTime: string;
  versions: Record<VersionKey, string>;
  hashes: Record<ContentKey, string>;
};

type Sense = { id: number; key: string; state: "active" | "tombstone" };
type Credit = { path: string; author: string; source: string; terms: string };
type Reservation = { grant: string; comparisonHash: string; receipt: string };
type RandomTrace = {
  layout: string[];
  encounter: string[];
  encounterWithExtraLayoutDraw: string[];
};

export type Input = {
  trustedRelease: Release;
  candidate: {
    release: Release;
    content: Record<ContentKey, string>;
    comparison: { slug: string; path: string; revision: string; pageHash: string };
    credit: Credit[];
    reservation: Reservation;
    proof: { revision: string; pageHash: string; receipt: string };
  };
  prior: { slug: string; reservation: Reservation };
  registry: { prior: Sense[]; source: Sense[]; canonical: Sense[]; used: number[] };
  seed: { value: number; trace: RandomTrace };
};

export type Mutation = { case: string; reason: string; path: string[]; value: unknown };

export type Accepted = {
  comparisonHash: string;
  reservation: Reservation;
  senseIds: number[];
};

export function digest(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function manifestBytes(pageHash: string, credit: Credit) {
  return JSON.stringify([credit.path, pageHash, credit.author, credit.source, credit.terms]) + "\n";
}

export function traceSeed(seed: number): RandomTrace {
  const next = (name: string) => {
    let counter = 0;
    return () => digest(JSON.stringify([seed, name, counter++])).slice(0, 8);
  };
  const layout = next("layout");
  const encounter = next("encounter");
  const first = { layout: [layout()], encounter: [encounter(), encounter()] };
  const pairedLayout = next("layout");
  const pairedEncounter = next("encounter");
  pairedLayout();
  pairedLayout();
  return { ...first, encounterWithExtraLayoutDraw: [pairedEncounter(), pairedEncounter()] };
}

export function replace(input: Input, { path, value }: Mutation): Input {
  const changed = structuredClone(input);
  let target: unknown = changed;
  for (const key of path.slice(0, -1)) {
    assert(target && typeof target === "object" && key in target);
    target = (target as Record<string, unknown>)[key];
  }
  const last = path.at(-1);
  assert(last && target && typeof target === "object" && last in target);
  (target as Record<string, unknown>)[last] = value;
  return changed;
}

export function observe(input: Input): Accepted | string {
  const { candidate, prior, registry, seed, trustedRelease } = input;
  const { comparison, credit, proof, release, reservation } = candidate;
  if (
    !/^[0-9a-f]{40}$/.test(release.git) ||
    release.git !== trustedRelease.git ||
    release.buildTime !== trustedRelease.buildTime ||
    !Number.isFinite(Date.parse(release.buildTime)) ||
    new Date(release.buildTime).toISOString() !== release.buildTime
  ) {
    return "release-identity";
  }
  for (const key of versionKeys) {
    if (!release.versions[key] || release.versions[key] !== trustedRelease.versions[key]) {
      return "release-version";
    }
  }
  for (const key of contentKeys) {
    const bytes = candidate.content[key];
    if (
      typeof bytes !== "string" ||
      digest(bytes) !== release.hashes[key] ||
      release.hashes[key] !== trustedRelease.hashes[key]
    ) {
      return "content-digest";
    }
  }
  const pageHash = release.hashes.presentation;
  if (
    comparison.slug !== prior.slug ||
    comparison.revision !== release.git ||
    comparison.pageHash !== pageHash
  ) {
    return "sample-mismatch";
  }
  const pageCredit = credit.find((row) => row.path === comparison.path);
  if (!pageCredit?.author || !pageCredit.source || !pageCredit.terms) {
    return "missing-credit";
  }
  if (manifestBytes(pageHash, pageCredit) !== candidate.content.fileManifest) {
    return "credit-mismatch";
  }
  if (
    reservation.grant !== prior.reservation.grant ||
    reservation.comparisonHash !== prior.reservation.comparisonHash ||
    reservation.receipt !== prior.reservation.receipt
  ) {
    return "reservation-changed";
  }
  if (
    proof.revision !== release.git ||
    proof.pageHash !== pageHash ||
    !proof.receipt ||
    proof.receipt === prior.reservation.receipt
  ) {
    return "fresh-proof";
  }
  const ids = new Set<number>();
  for (const row of registry.source) {
    if (!Number.isInteger(row.id) || row.id < 1 || row.id > 65_535 || ids.has(row.id)) {
      return "invalid-sense-id";
    }
    ids.add(row.id);
  }
  const sourceById = new Map(registry.source.map((row) => [row.id, row]));
  for (const row of registry.prior) {
    const current = sourceById.get(row.id);
    if (
      !current ||
      current.key !== row.key ||
      (row.state === "tombstone" && current.state !== row.state)
    ) {
      return "immutable-sense-id";
    }
  }
  const sorted = [...registry.source].sort((left, right) => left.id - right.id);
  if (
    sorted.length !== registry.canonical.length ||
    sorted.some(({ id, key, state }, index) => {
      const row = registry.canonical[index];
      return id !== row.id || key !== row.key || state !== row.state;
    })
  ) {
    return "canonical-order";
  }
  if (registry.used.some((id) => sourceById.get(id)?.state !== "active")) {
    return "inactive-sense";
  }
  const trace = traceSeed(seed.value);
  for (const key of ["layout", "encounter", "encounterWithExtraLayoutDraw"] as const) {
    if (trace[key].join(",") !== seed.trace[key].join(",")) {
      return "seed-stream";
    }
  }
  return { comparisonHash: pageHash, reservation, senseIds: sorted.map(({ id }) => id) };
}
