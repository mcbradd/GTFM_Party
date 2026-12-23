import { savedProgress } from "./saveAccess.ts";
import { defaultPreferences, isPreferences, type Preferences, record, snapshot } from "./schema.ts";

export { defaultPreferences, isPreferences, type Preferences } from "./schema.ts";

declare const __BUILD__: { product: string };

type LocalStorage = Pick<Storage, "getItem" | "setItem">;
function systemPreferences() {
  return {
    reducedMotion: globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    contrast: globalThis.matchMedia?.("(prefers-contrast: more)").matches ?? false,
  };
}

const key = "gtfm.preferences.1";
const sessionOnly = "Settings could not be saved. Changes apply only for this session.";

export function createPreferenceStore(storage?: LocalStorage, system = systemPreferences) {
  // Both Pages roots share storage. Respect a saved choice on either root.
  let original =
    typeof __BUILD__ !== "undefined" && __BUILD__.product === "Chibinauts"
      ? snapshot({ ...defaultPreferences, presentation: "Chibinauts" })
      : defaultPreferences;
  let notice = "";
  let incompatible = false;
  let reset = false;
  try {
    storage ??= savedProgress();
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
