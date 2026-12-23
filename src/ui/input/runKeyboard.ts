import { runAction, runActions } from "../settings/controls.ts";
import type { Preferences } from "../settings/schema.ts";

type PhysicalKey = Pick<
  KeyboardEvent,
  "key" | "code" | "repeat" | "altKey" | "ctrlKey" | "metaKey" | "isComposing" | "shiftKey"
>;

// UI Events distinguishes a layout-dependent key value from the physical
// code. Resolve once on press. Release that same source even after Shift,
// focus or a layout change. The game continues to receive its original mask.
export function runKeyboard() {
  const held = new Map<string, number>();
  let taps = 0;
  return {
    down(event: PhysicalKey, settings: Preferences, racing: boolean) {
      if (
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.repeat ||
        !event.code ||
        event.code === "Unidentified" ||
        held.has(event.code)
      )
        return false;
      const action = runAction(event.key, settings);
      if (!action) return false;
      const bit = 1 << runActions.indexOf(action);
      if (racing && action === "device") {
        taps |= event.shiftKey ? 1 << 20 : bit;
        held.set(event.code, 0);
      } else {
        if (racing) taps |= bit;
        held.set(event.code, bit);
      }
      return true;
    },
    owns: (code: string) => held.has(code),
    up: (code: string) => held.delete(code),
    sample() {
      let mask = taps;
      taps = 0;
      for (const bit of held.values()) mask |= bit;
      return mask;
    },
    clear() {
      held.clear();
      taps = 0;
    },
  };
}
