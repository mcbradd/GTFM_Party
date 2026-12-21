import counts from "./spoken.json";
import { hooks, toolNames, tools, type Tool } from "./raceTools";

function equipped(...roles: Tool[]) {
  return roles.flatMap((role) => tools[role].map((word) => "equip " + word));
}
export const choices = {
  land: [
    ...equipped("roll", "stride", "pedal", "skate", "sail", "race", "brake"),
    "coffee",
    "cheese",
    "milk",
    "banana",
    "pizza",
    "sandwich",
    "apple",
    "bread",
    "tea",
    "orange",
    "wings",
    "umbrella",
    "parachute",
  ],
  river: [
    ...equipped("ferry", "paddle", "swim", "surf", "float", "dive", "waterjet"),
    "speedboat",
    "kayak",
    "long zip line",
  ],
  height: [
    ...equipped(
      "bounce",
      "spring",
      "fan",
      "vault",
      "lift",
      "climb",
      "thrust",
      "flap",
      "step",
    ),
    "grappling hook",
    "rope gun",
    "climbing claws",
    "pitons",
    "harpoon",
  ],
  span: [
    "plank",
    "bridge",
    "road",
    "railway",
    "platform",
    "tree trunk",
    "beam",
    "runway",
  ],
};

export function randomRoll(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let a = Math.imul(state ^ (state >>> 15), 1 | state);
    a ^= a + Math.imul(a ^ (a >>> 7), 61 | a);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}
// Weighted draws without replacement. Use observed phrases and one pseudo-count
// so even unattested game words remain possible.
export function frequency(word: string) {
  const term = word.replace(/^(?:equip|fixed|long) /, "");
  return 1 + (counts[term as keyof typeof counts] ?? 0);
}
export function preference(
  seed: number,
  seat: number,
  phase: keyof typeof choices,
) {
  const random = randomRoll(
    seed * 97 + seat * 7 + Object.keys(choices).indexOf(phase),
  );
  // Give the field a different style each race. Rotate one family
  // to the back of the CPU queue, keeping them as legal fallbacks.
  const family = (word: string) =>
    toolNames.get(word.replace(/^equip /, "")) ??
    (hooks.includes(word) || word === "long zip line"
      ? "tether"
      : word === "speedboat" || word === "kayak"
        ? "ferry"
        : phase);
  const rotate = randomRoll(seed * 773 + Object.keys(choices).indexOf(phase));
  const last = new Set(
    [...new Set(choices[phase].map(family))]
      .map((key) => ({ key, weight: rotate() }))
      .sort((a, b) => a.weight - b.weight)
      .slice(0, phase === "span" || rotate() < 0.35 ? 0 : 1)
      .map((item) => item.key),
  );
  return choices[phase]
    .map((word) => ({
      word,
      order:
        (last.has(family(word)) ? 100 : 0) +
        -Math.log(1 - random()) / frequency(word),
    }))
    .sort((a, b) => a.order - b.order)
    .map((o) => o.word);
}
