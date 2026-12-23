import type { Preferences } from "./schema.ts";

// Same order as the eight online controls. Store printable KeyboardEvent.key
// values, never device codes or currently held keys.
export const runActions = [
  "left",
  "right",
  "jump",
  "drop",
  "action",
  "grab",
  "cargo",
  "device",
] as const;
export type RunAction = (typeof runActions)[number];
type Keys = Record<RunAction, string>;
type Settings = Pick<Preferences, "bindings" | "shortcuts">;
const defaults: Keys = {
  left: "a",
  right: "d",
  jump: "w",
  drop: "s",
  action: "e",
  grab: "f",
  cargo: "q",
  device: "r",
};
export const runAlternatives: Readonly<Record<RunAction, readonly string[]>> = {
  left: ["ArrowLeft"],
  right: ["ArrowRight"],
  jump: ["ArrowUp", " "],
  drop: ["ArrowDown"],
  action: ["Home"],
  grab: ["End"],
  cargo: ["PageUp"],
  device: ["PageDown"],
};
const labels: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  " ": "Space",
  PageUp: "Page Up",
  PageDown: "Page Down",
};

// IJKL pan the camera and 0 resets it. Leave navigation, IME, punctuation
// and all browser or system chords outside the character picker.
export const shortcutKeys = "abcdefghmnopqrstuvwxyz123456789";
const prefix = "keyboard.run.";
function decode({ bindings }: Settings) {
  const keys = { ...defaults };
  for (const [id, value] of Object.entries(bindings)) {
    if (!id.startsWith(prefix)) continue;
    const action = id.slice(prefix.length);
    if (
      !Object.hasOwn(keys, action) ||
      typeof value !== "string" ||
      value.length !== 1 ||
      !shortcutKeys.includes(value.toLowerCase())
    )
      return;
    keys[action as RunAction] = value.toLowerCase();
  }
  if (new Set(Object.values(keys)).size === runActions.length) return keys;
}

// H12 accepts arbitrary context keys. Preserve the raw save until an explicit
// edit, but never activate a partial or ambiguous legacy keyboard layout.
export function bindingNotice(settings: Settings) {
  return decode(settings)
    ? ""
    : "Saved keys conflict or use a reserved key. Using default race keys.";
}

export function runKeys(settings: Settings): Keys {
  return decode(settings) ?? { ...defaults };
}

export function runAction(key: string, settings: Settings): RunAction | undefined {
  const fixed = runActions.find((action) => runAlternatives[action].includes(key));
  if (fixed || !settings.shortcuts || key.length !== 1) return fixed;
  const keys = runKeys(settings);
  return runActions.find((action) => keys[action] === key.toLowerCase());
}

export function runPrompt(action: RunAction, settings: Settings) {
  const options = runAlternatives[action].map((key) => labels[key] ?? key);
  if (settings.shortcuts) options.unshift(runKeys(settings)[action].toUpperCase());
  return options.join(" / ");
}

export function withRunKeys(settings: Settings, keys: Keys) {
  const bindings = { ...settings.bindings };
  for (const id of Object.keys(bindings)) if (id.startsWith(prefix)) delete bindings[id];
  for (const action of runActions)
    if (keys[action] !== defaults[action]) bindings[prefix + action] = keys[action];
  return bindings;
}
