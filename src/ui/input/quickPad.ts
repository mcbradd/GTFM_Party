// The caller owns polling and focus. Keep a separate latch per local view so
// switching controls never mutates a draft or another racer's inputs.
type Pad = Pick<Gamepad, "connected" | "index" | "id" | "mapping" | "axes"> & {
  buttons: readonly Pick<GamepadButton, "pressed">[];
};

export type QuickPadIntent = {
  active: boolean;
  mask: number;
  aim?: { x: number; y: number };
  action?: "print" | "lift" | "focus" | "follow";
};

const commands = [
  [2, "print"],
  [5, "lift"],
  [3, "focus"],
  [1, "follow"],
] as const;
const idle = (): QuickPadIntent => ({ active: false, mask: 0 });

// Match the menu dead zone. Deflections between thresholds keep the last
// direction, avoiding flicker near the boundary of a digital press.
function axis(value: number, previous = 0) {
  if (Math.abs(value) >= 0.6) return Math.sign(value);
  return value * previous >= 0.3 ? previous : 0;
}

export function quickPad() {
  let source: string | undefined;
  let armed = false;
  let direction = 0;
  let aiming = false;
  let commandHeld = false;

  function reset() {
    source = undefined;
    armed = false;
    direction = 0;
    aiming = commandHeld = false;
  }

  function sample(pads: readonly (Pad | null)[], focused: boolean): QuickPadIntent {
    const pad = focused && pads.find((p) => p?.connected && p.mapping === "standard");
    if (!pad || pad.buttons[9]?.pressed) {
      reset();
      return idle();
    }
    const id = `${pad.index}/${pad.id}`;
    if (source !== id) {
      reset();
      source = id;
    }
    const [x = 0, y = 0, rx = 0, ry = 0] = pad.axes;
    const down = (i: number) => !!pad.buttons[i]?.pressed;
    const reach = Math.max(Math.abs(rx), Math.abs(ry));
    if (!armed) {
      armed =
        Math.max(Math.abs(x), Math.abs(y), reach) < 0.3 && !pad.buttons.some((b) => b.pressed);
      return idle();
    }

    direction = axis(x, direction);
    const move = down(14) || down(15) ? Number(down(15)) - Number(down(14)) : direction;
    // Travel detects the rising edge and shortens the arc on release.
    // Preserve the hold for a full jump, even when aim or movement changes.
    const mask = (move < 0 ? 1 : move > 0 ? 2 : 0) | (down(0) ? 4 : 0);
    const result: QuickPadIntent = { mask, active: mask !== 0 };
    if (reach < 0.3) aiming = false;
    if (!aiming && reach >= 0.6) {
      result.aim = { x: axis(rx) * 0.25, y: axis(-ry) * 0.25 };
      aiming = true;
    }
    // Resolve only one fresh command. Releasing one side of an ambiguous
    // chord must not spend a stamp on the remaining button.
    const pressed = commands.filter(([button]) => down(button));
    if (!commandHeld && pressed.length === 1) result.action = pressed[0][1];
    commandHeld = pressed.length > 0;
    result.active ||= aiming || commandHeld;
    return result;
  }
  return { sample, reset };
}
