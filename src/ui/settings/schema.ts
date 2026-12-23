type Choice = boolean | "system";

export type Preferences = Readonly<{
  version: 1;
  master: number;
  music: number;
  effects: number;
  mute: boolean;
  captions: boolean;
  reducedMotion: Choice;
  contrast: Choice;
  textSize: number;
  shortcuts: boolean;
  // Per-context overrides only, e.g. "keyboard.run.jump": "j" or "pad.run.jump": 3.
  bindings: Readonly<Record<string, string | number>>;
  touchLayout: Readonly<{ mirrored: boolean; scale: number }>;
  presentation: "GTFM_Party" | "Chibinauts";
}>;

export function snapshot(value: Preferences): Preferences {
  return Object.freeze({
    ...value,
    bindings: Object.freeze({ ...value.bindings }),
    touchLayout: Object.freeze({ ...value.touchLayout }),
  });
}

export const defaultPreferences = snapshot({
  version: 1,
  master: 1,
  music: 1,
  effects: 1,
  mute: false,
  captions: true,
  reducedMotion: "system",
  contrast: "system",
  textSize: 100,
  shortcuts: true,
  bindings: {},
  touchLayout: { mirrored: false, scale: 1 },
  presentation: "GTFM_Party",
});

export function record(value: unknown): value is Record<string, unknown> {
  return (
    value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype
  );
}

function within(value: unknown, min: number, max: number) {
  return typeof value === "number" && value >= min && value <= max;
}

function validBindings(value: unknown) {
  if (!record(value) || Object.keys(value).length > 256) return false;
  return Object.entries(value).every(([action, input]) => {
    if (!/^(keyboard|pad)\.[a-z][a-zA-Z0-9]{0,31}\.[a-z][a-zA-Z0-9]{0,31}$/.test(action))
      return false;
    return action.startsWith("pad.")
      ? Number.isInteger(input) && within(input, 0, 255)
      : typeof input === "string" && input.length > 0 && input.length <= 32;
  });
}

export function isPreferences(value: unknown): value is Preferences {
  return (
    record(value) &&
    Object.keys(value).length === Object.keys(defaultPreferences).length &&
    Object.keys(defaultPreferences).every((key) => Object.hasOwn(value, key)) &&
    value.version === 1 &&
    within(value.master, 0, 1) &&
    within(value.music, 0, 1) &&
    within(value.effects, 0, 1) &&
    typeof value.mute === "boolean" &&
    typeof value.captions === "boolean" &&
    (value.reducedMotion === "system" || typeof value.reducedMotion === "boolean") &&
    (value.contrast === "system" || typeof value.contrast === "boolean") &&
    Number.isInteger(value.textSize) &&
    within(value.textSize, 100, 150) &&
    typeof value.shortcuts === "boolean" &&
    validBindings(value.bindings) &&
    record(value.touchLayout) &&
    Object.keys(value.touchLayout).length === 2 &&
    typeof value.touchLayout.mirrored === "boolean" &&
    within(value.touchLayout.scale, 1, 1.5) &&
    (value.presentation === "GTFM_Party" || value.presentation === "Chibinauts")
  );
}
