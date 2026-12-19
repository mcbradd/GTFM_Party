import assert from "node:assert/strict";
import { parse } from "../src/games/gtfm_party/words.ts";

const themes =
  "ember frost coral lunar amber neon cloud mist jade dawn dusk snow rain solar river moss opal storm pearl mint".split(
    " ",
  );
const designs = {
  arch: "frame a central gateway with two open side routes",
  forks: "split a diagonal approach into two choices that meet again",
  steps: "stagger short staircases to reward changing direction",
  orbit: "build a broken ring with shortcuts into its center",
  banks: "leave a winding channel between two banks",
  lanes: "create three racing lanes with crossover gaps",
  teeth: "alternate short barriers from above and below",
  plaza: "keep a spacious central arena with four distinct approaches",
};
export const stories = new Map<string, string>(
  themes.flatMap((theme) =>
    Object.entries(designs).map(
      ([shape, goal]) =>
        [
          `${theme}-${shape}`,
          `As a Solo maker I want a course themed around ${theme} where I can ${goal}. Use an original silhouette.`,
        ] as const,
    ),
  ),
);

const effects = ["jump", "slide", "slow", "solid", "reset"];
export const tactics = new Set<string>();
for (const theme of themes) {
  for (const effect of effects) {
    const key = `${theme}-${effect}`;
    tactics.add(key);
    stories.set(
      key,
      `As a racer I want a CPU builder themed around ${theme} that opens with ${effect}, repeats that effect once later and mixes in two other effects so I must choose between shortcuts and a safe path.`,
    );
  }
}
export function target(key: string) {
  assert(stories.has(key), "Unknown story");
  return `${tactics.has(key) ? "tactics" : "boards"}/${key}.json`;
}
export function strategy(key: string, data: unknown) {
  assert(
    tactics.has(key) && Array.isArray(data) && data.length === 5 && new Set(data).size === 5,
    "Use five distinct stamp phrases",
  );
  const actions = data.map((word) => typeof word === "string" && parse(word));
  const first = key.split("-")[1];
  assert(
    actions.every(Boolean) &&
      actions[0] === first &&
      actions.filter((effect) => effect === first).length === 2 &&
      new Set(actions).size >= 3,
    "Check stamp effects and opener",
  );
  return data as string[];
}
export function layout(id: string, data: unknown) {
  assert(stories.has(id) && !tactics.has(id), "Unknown story");
  assert(
    Array.isArray(data) &&
      data.length === 7 &&
      data.every((row) => typeof row === "string" && /^[.#]{13}$/.test(row)),
    "Expected seven rows of 13 dots or hashes",
  );
  const walls = Array.from(data.join(""), (tile, i) => (tile === "#" ? i : -1)).filter(
    (i) => i >= 0,
  );
  assert(
    walls.length >= 10 && walls.length <= 26 && !walls.includes(0) && !walls.includes(90),
    "Reserve both corner gates and use 10–26 walls",
  );
  return walls;
}

export type Comment = {
  id: number;
  user: { login: string };
  body: string;
  created_at: string;
  updated_at: string;
};
export function reservations(comments: Comment[], now = Date.now()) {
  const held = new Map<string, { login: string; id: number; until: number }>();
  const people = new Map<string, string>();
  for (const c of comments) {
    const assignment =
      c.user.login === "github-actions[bot]"
        ? /^\/assign ([\w-]+) ([a-z]+-[a-z]+)\n/.exec(c.body)
        : null;
    const m = assignment
      ? ["", "claim", assignment[2]]
      : /^\/(claim|release) ([a-z]+-[a-z]+)$/.exec(c.body.trim());
    if (!m || c.updated_at !== c.created_at || !stories.has(m[2])) continue;
    const [, action, key] = m;
    const login = assignment?.[1] ?? c.user.login;
    const at = Date.parse(c.created_at);
    const previous = people.get(login);
    if (action === "release") {
      if (held.get(key)?.login === login) {
        held.delete(key);
        people.delete(login);
      }
    } else if (
      (held.get(key)?.until ?? 0) <= at &&
      (!previous || (held.get(previous)?.until ?? 0) <= at)
    ) {
      held.set(key, { login, id: c.id, until: at + 4 * 3600000 });
      people.set(login, key);
    }
  }
  for (const [key, value] of held) if (value.until <= now) held.delete(key);
  return held;
}
