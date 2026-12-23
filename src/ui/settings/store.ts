type Choice = boolean | "system";
type LocalStorage = Pick<Storage, "getItem" | "setItem">;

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

function snapshot(value: Preferences): Preferences {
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

function record(value: unknown): value is Record<string, unknown> {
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

function systemPreferences() {
  return {
    reducedMotion: globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    contrast: globalThis.matchMedia?.("(prefers-contrast: more)").matches ?? false,
  };
}

const key = "gtfm.preferences.1";
const sessionOnly = "Settings could not be saved. Changes apply only for this session.";

export function createPreferenceStore(storage?: LocalStorage, system = systemPreferences) {
  let original = defaultPreferences;
  let notice = "";
  let incompatible = false;
  let reset = false;
  try {
    storage ??= window.localStorage;
    const raw = storage.getItem(key);
    if (raw !== null) {
      let value: unknown;
      try {
        value = JSON.parse(raw);
      } catch {
        // Leave the original bytes in place until a confirmed reset is applied.
      }
      if (isPreferences(value)) original = snapshot(value);
      else {
        incompatible = true;
        notice =
          "Saved settings are incompatible. Using defaults for this session. Restore defaults to save again.";
      }
    }
  } catch {
    storage = undefined;
    notice = "Storage is unavailable. Using defaults for this session.";
  }

  let draft = original;
  return {
    get original() {
      return original;
    },
    get draft() {
      return draft;
    },
    get notice() {
      return notice;
    },
    get effective() {
      const current = system();
      return {
        ...draft,
        contrast: draft.contrast === "system" ? current.contrast : draft.contrast,
        reducedMotion:
          draft.reducedMotion === "system" ? current.reducedMotion : draft.reducedMotion,
      };
    },
    preview(patch: Partial<Preferences>) {
      const next = { ...draft, ...patch };
      if (!record(patch) || !isPreferences(next)) return false;
      draft = snapshot(next);
      return true;
    },
    restoreDefaults(confirmed: boolean) {
      if (confirmed !== true) return;
      draft = defaultPreferences;
      reset = true;
    },
    cancel() {
      draft = original;
      reset = false;
    },
    apply() {
      original = draft;
      const canReplace = !incompatible || reset;
      reset = false;
      if (!canReplace) {
        notice =
          "Changes apply only for this session. Restore defaults to replace incompatible settings.";
        return false;
      }
      notice = sessionOnly;
      if (!storage) return false;
      try {
        storage.setItem(key, JSON.stringify(original));
        incompatible = false;
        notice = "";
        return true;
      } catch {
        return false;
      }
    },
  };
}

// All routes in one page share the same pending edits and session fallback.
export const preferences = createPreferenceStore();
