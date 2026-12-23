import { confidenceOrder, implementationConfidence } from "./word-confidence.ts";

// Preserve module initialization order.

import { checks } from "./verify-vocabulary.mjs";

// Preserve module initialization order.

import assert from "node:assert/strict";
import counts from "./object-frequency.json" with { type: "json" };

// Preserve module initialization order.

import { missingObject } from "../src/games/edition/words.ts";

// Preserve module initialization order.

import {
  adjectiveSpec,
  type Brief,
  briefs,
  orderOf,
  prerequisites,
} from "../src/games/edition/vocabulary.ts";

// Preserve module initialization order.

import { existsSync } from "node:fs";
import { objectSpec } from "../src/games/edition/objects.ts";
import { type Comment, reservations } from "./stories.ts";

export const isWord = (key: string) => /^(object|adjective)-/.test(key);
export function objectPath(key: string) {
  const match = /^(object|adjective)-([a-z]{2,20}(?:-[a-z]{2,20}){0,2})$/.exec(key);
  assert(match && match[2].length <= 42);
  return match[1] + "s/" + match[2] + ".json";
}
export const slugOf = (key: string) => key.slice(key.indexOf("-") + 1);
export function demand(comments: Comment[]) {
  const votes = new Map<string, Set<string>>();
  for (const c of comments) {
    const match = /^\/missing (?:(adjective) )?([a-z-]{2,42})$/.exec(c.body.trim());
    if (!match || c.created_at !== c.updated_at || c.user.login.endsWith("[bot]")) continue;
    const key = (match[1] ?? "object") + "-" + match[2];
    if (!votes.has(key)) votes.set(key, new Set());
    votes.get(key)!.add(c.user.login.toLowerCase());
  }
  return votes;
}

// Project one completion at a time. Never count a shared descendant twice,
// or mistake a reservation for a working prerequisite.
export function priority(
  plan: ReadonlyMap<string, Brief>,
  verified: Set<string>,
  votes: Map<string, Set<string>>,
  usable: (key: string) => boolean = () => true,
) {
  const order = orderOf(plan);
  const waiting = new Map<string, string[]>();
  const unavailable = new Set<string>();
  for (const key of order) {
    if (verified.has(key)) continue;
    if (!usable(key) || prerequisites(plan.get(key)!).some((k) => unavailable.has(k))) {
      unavailable.add(key);
      continue;
    }
    waiting.set(
      key,
      prerequisites(plan.get(key)!).filter((k) => !verified.has(k)),
    );
  }
  const result = [];
  for (const [key, needs] of waiting) {
    if (needs.length) continue;
    const unlocks: string[] = [];
    const reach = new Set([key]);
    for (const [child, parents] of waiting) {
      if (child.startsWith("object-") && parents.length === 1 && parents[0] === key)
        unlocks.push(child);
      if (parents.some((p) => reach.has(p))) reach.add(child);
    }
    const downstream = [...reach].filter((k) => k !== key && k.startsWith("object-"));
    const reports = new Set<string>();
    let images = 0;
    for (const id of reach) {
      for (const login of votes.get(id) ?? []) reports.add(login);
      const word = slugOf(id).replaceAll("-", " ");
      if (id.startsWith("object-") && Object.hasOwn(counts, word))
        images += counts[word as keyof typeof counts];
    }
    result.push({
      key,
      confidence: implementationConfidence(key, plan.get(key)!),
      unlocks,
      downstream,
      votes: reports.size,
      images,
    });
  }
  return result.sort(
    (a, b) =>
      confidenceOrder[b.confidence.level] - confidenceOrder[a.confidence.level] ||
      b.unlocks.length - a.unlocks.length ||
      b.downstream.length - a.downstream.length ||
      b.votes - a.votes ||
      b.images - a.images ||
      a.key.localeCompare(b.key),
  );
}
export function eligible(key: string) {
  const b = briefs.get(key);
  return !!b && b.checks.length > 0 && b.checks.every((check) => checks.has(check));
}
export function ranked(comments: Comment[], verified: Set<string>) {
  return priority(
    briefs,
    verified,
    demand(comments),
    (key) =>
      eligible(key) &&
      !existsSync(objectPath(key)) &&
      missingObject(slugOf(key).replaceAll("-", " ")),
  );
}
export function objectDelivery(comment: Comment, comments: Comment[], verified: Set<string>) {
  const m = /^\/deliver ((?:object|adjective)-[a-z-]+) (.{1,2048})$/.exec(comment.body.trim());
  assert(m, "Use a single line of JSON");
  const key = m[1],
    file = objectPath(key);
  const original = comments.find((c) => c.id === comment.id);
  assert(
    original &&
      original.user.login === comment.user.login &&
      original.created_at === original.updated_at &&
      original.body === comment.body,
    "Use a new comment",
  );
  const owner = reservations(comments).get(key);
  assert(
    owner?.login === comment.user.login && owner.id < comment.id,
    "Need an active object assignment",
  );
  const brief = briefs.get(key);
  assert(
    brief && eligible(key) && prerequisites(brief).every((k) => verified.has(k)),
    "Required word or component has not been verified",
  );
  assert(missingObject(slugOf(key).replaceAll("-", " ")), "Already in library");
  const data = JSON.parse(m[2]);
  if (key.startsWith("adjective-")) adjectiveSpec(data);
  else if (brief.parent)
    assert(
      Array.isArray(data) && data.length === 5,
      "Child needs dimensions, color and two frames",
    );
  else objectSpec(data);
  return { key, file, content: JSON.stringify(data, null, 2) + "\n" };
}
