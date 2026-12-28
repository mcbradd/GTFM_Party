import { gamepads } from "../../games/edition/controller";
import { editNumberOrCode, moveKey } from "./keypad";
import "./gamepad.css";

type Action = "select" | "back" | "erase" | "done" | "menu" | "up" | "down" | "left" | "right";
const actions: Partial<Record<number, Action>> = {
  0: "select",
  1: "back",
  2: "erase",
  3: "done",
  9: "menu",
  12: "up",
  13: "down",
  14: "left",
  15: "right",
};

// Require one deliberate press followed by a real release. Stick noise
// near a direction threshold must not turn into a series of button edges.
function command(pad: Gamepad): Action | "neutral" | undefined {
  const [x = 0, y = 0] = pad.axes;
  const down = pad.buttons.flatMap((b, i) => (b.pressed ? [i] : []));
  const amount = Math.max(Math.abs(x), Math.abs(y));
  if (amount < 0.3)
    return down.length === 0
      ? "neutral"
      : down.length === 1
        ? (actions[down[0]] ?? undefined)
        : undefined;
  if (down.length || amount < 0.6) return;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down";
}

function controls(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>("button, a[href], input, select, summary")].filter(
    (el) =>
      !el.matches(":disabled,[hidden],input[type=hidden]") &&
      !el.closest("[inert]") &&
      (!el.closest("details:not([open])") || el.tagName === "SUMMARY") &&
      el.getClientRects().length,
  );
}

function focus(el?: HTMLElement) {
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function move(root: HTMLElement, key: Action) {
  const items = controls(root);
  const index =
    document.activeElement instanceof HTMLElement ? items.indexOf(document.activeElement) : -1;
  const target = items[index];
  if (!target) return focus(items[0]);
  if (root.id === "padKeys") {
    moveKey(root as HTMLDialogElement, key, target);
    return;
  }
  if (key === "back" || key === "menu") {
    if (root.id === "estuary") root.querySelector<HTMLButtonElement>("#leave")?.click();
    else if (root.matches(".makerEntry, .quickWaiting"))
      root.querySelector<HTMLButtonElement>(".makerBack, .quickLeave")?.click();
    else if (root.id === "libraryApp")
      root.querySelector<HTMLAnchorElement>('a[href="?"]')?.click();
    else if (root.id === "raceRoom") {
      // Run the same Dev collapse or protected departure as Escape.
      root.dispatchEvent(new Event("cancel", { cancelable: true }));
    } else if (root instanceof HTMLDialogElement) root.close();
    return;
  }
  const sign = key === "up" || key === "left" ? -1 : 1;
  if (key === "select") {
    if (
      target instanceof HTMLInputElement &&
      target.matches(".joinRoom input, .makerChoices input, #devPanel input[type=number]")
    )
      editNumberOrCode(target);
    else if (!(target instanceof HTMLSelectElement)) target.click();
    return;
  }
  if (key === "erase" || key === "done") return;
  if (key === "left" || key === "right") {
    if (target instanceof HTMLSelectElement) {
      const options = [...target.options].filter((o) => !o.disabled);
      if (!options.length) return;
      const i = options.findIndex((o) => o.selected);
      target.value = options[(i + sign + options.length) % options.length].value;
    } else if (target instanceof HTMLInputElement && target.type === "range") {
      target.stepUp(sign);
    } else return focus(items[(index + sign + items.length) % items.length]);
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  focus(items[(index + sign + items.length) % items.length]);
}

export function bindGamepad(
  room?: HTMLDialogElement,
  interrupt?: () => void,
  handle?: (key: Action) => boolean,
) {
  const prompt = document.createElement("div");
  prompt.className = "padPrompt";
  prompt.setAttribute("role", "status");
  let id = "",
    armed = false,
    active = false;
  function reset() {
    armed = false;
    active = false;
    id = "";
    prompt.remove();
  }
  function switchInput(event: Event) {
    active = false;
    armed = false;
    // Leave the target in place until pointerup has generated its click.
    if (event.type === "pointerdown") prompt.setAttribute("aria-hidden", "true");
    else prompt.remove();
  }
  document.addEventListener(
    "pointerup",
    () => {
      if (prompt.isConnected && !active)
        requestAnimationFrame(() => {
          if (!active) prompt.remove();
        });
    },
    true,
  );
  window.addEventListener("blur", reset);
  window.addEventListener("gamepaddisconnected", reset);
  window.addEventListener("gamepadconnected", reset);
  document.addEventListener("visibilitychange", reset);
  document.addEventListener("keydown", switchInput, true);
  document.addEventListener("pointerdown", switchInput, true);
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden || !document.hasFocus()) return;
    const pad = gamepads().find((p) => p?.connected && p.mapping === "standard");
    if (!pad) {
      if (id) reset();
      return;
    }
    const current = `${pad.index}/${pad.id}`;
    if (id !== current) {
      id = current;
      armed = false;
      active = true;
    }
    const sample = command(pad);
    const key = armed && sample !== "neutral" ? sample : undefined;
    armed = sample === "neutral";
    if (key) {
      active = true;
      interrupt?.();
    }
    if (!active) return;
    const root =
      document.querySelector<HTMLElement>(
        "#padKeys[open], #roomExit[open], #displaySettings dialog[open]",
      ) ??
      document.querySelector<HTMLElement>("#displaySettings[open]") ??
      (room?.open
        ? room
        : (document.getElementById("libraryApp") ??
          document.getElementById("estuary") ??
          document.querySelector<HTMLElement>(
            ".quickSession .makerEntry, .quickSession .quickWaiting",
          )));
    if (!root) {
      prompt.remove();
      // In play B owns camera zoom. Menu opens the existing protected
      // Back action, and never advances a round or enters a word.
      if (
        key === "menu" &&
        history.state?.roomSession &&
        !document.querySelector("dialog[open]") &&
        !document.activeElement?.matches("input,textarea,[contenteditable]")
      )
        history.back();
      return;
    }
    const entering = prompt.parentElement !== root || prompt.hasAttribute("aria-hidden");
    if (entering) {
      prompt.textContent =
        root.id === "padKeys"
          ? "A Add · X Erase · Y Done · B Cancel"
          : root.id === "roomExit"
            ? "↑↓ Move · A Select · Menu Cancel"
            : "↑↓ Move · ←→ Change · A Select · B Back";
      prompt.removeAttribute("aria-hidden");
      if (prompt.parentElement !== root) root.prepend(prompt);
      if (!root.contains(document.activeElement)) return focus(controls(root)[0]);
    }
    // The active camera still polls B behind the exit overlay. Use Menu
    // or the focused Stay button there, never one press for two actions.
    if (root.id === "roomExit" && !room?.open && key === "back") return;
    if (key && !(root.id === "estuary" && handle?.(key))) move(root, key);
  }
  requestAnimationFrame(frame);
}
