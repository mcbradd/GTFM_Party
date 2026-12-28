import type { Effect, Stamp } from "./types.ts";

const nounEffects = new Map<string, Effect>([
  ["rock", "solid"],
  ["tree", "solid"],
  ["crate", "solid"],
  ["fire", "reset"],
  ["spike", "reset"],
  ["water", "slow"],
  ["mud", "slow"],
  ["ice", "slide"],
  ["spring", "jump"],
  ["star", "jump"],
]);
export const adjectiveEffects: ReadonlyMap<string, Effect> = new Map<string, Effect>([
  ["frozen", "slide"],
  ["fiery", "reset"],
  ["sticky", "slow"],
  ["bouncy", "jump"],
]);

export const itemClasses = new Set(nounEffects.values());
export const nouns = [...nounEffects.keys()];
export const adjectives = [...adjectiveEffects.keys()];

export function parse(word: string): Effect | null {
  const [first, second, ...rest] = word.split(" ");
  if (second === undefined) return nounEffects.get(first) ?? null;
  if (rest.length || !nounEffects.has(second)) return null;
  return adjectiveEffects.get(first) ?? null;
}

export function classes(word: string) {
  const base = nounEffects.get(word.split(" ").at(-1) ?? "");
  const action = parse(word);
  return base && action ? [...new Set([base, action])] : [];
}

export function effect(stamps: Stamp[], cell: number): Effect {
  const stamp = stamps.find((entry) => entry.cell === cell);
  if (!stamp) return "clear";
  const base = parse(stamp.word) ?? "clear";
  if (base !== "reset" || stamp.word.split(" ").at(-1) !== "fire") return base;

  const adjacentWater = stamps.some(
    ({ cell: other, word }) =>
      Math.abs((cell % 13) - (other % 13)) +
        Math.abs(Math.floor(cell / 13) - Math.floor(other / 13)) ===
        1 &&
      word.split(" ").at(-1) === "water" &&
      parse(word) === "slow",
  );
  return adjacentWater ? "clear" : base;
}
