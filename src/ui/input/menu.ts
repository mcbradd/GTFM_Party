import "./menu.css";
import { bindGamepad } from "./gamepad";

const menu = "#raceRoom[open], #displaySettings[open], #roomExit[open], #padKeys[open]";

export function bindMenuInput(room: HTMLDialogElement) {
  const hint = document.createElement("span");
  hint.className = "joinHint";
  hint.textContent = matchMedia("(pointer: coarse)").matches ? "Tap Join." : "Enter to join.";
  room.querySelector(".homeJoin p")?.append(" ", hint);
  function prompt(text: string) {
    if (hint.textContent !== text) hint.textContent = text;
  }

  // Native click follows pointerup even if a Tab or a switch to another
  // window moved focus during the press. Only a fresh press can re-arm it.
  let pressed = false;
  let interrupted = false;
  function interrupt() {
    if (pressed) interrupted = true;
    pressed = false;
  }
  bindGamepad(room, interrupt);
  window.addEventListener("blur", interrupt);
  document.addEventListener("pointercancel", interrupt, true);
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      interrupted = false;
      pressed = event.target instanceof Element && !!event.target.closest(menu);
      if (pressed) prompt(event.pointerType === "mouse" ? "Click Join." : "Tap Join.");
    },
    true,
  );
  document.addEventListener(
    "pointerup",
    (event) => {
      if (event.isPrimary && event.button === 0) pressed = false;
    },
    true,
  );
  document.addEventListener(
    "click",
    (event) => {
      // Keyboard, assistive activation and the host's auto-start use detail 0.
      if (
        !interrupted ||
        !event.detail ||
        !(event.target instanceof Element) ||
        !event.target.closest(menu)
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
  // A held key can outlive the layer it opened. Catch repeats before
  // native activation even when the next dialog stops propagation.
  document.addEventListener(
    "keydown",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(menu)) return;
      if (["Control", "Meta", "Shift", "Alt"].includes(event.key)) return;
      interrupt();
      prompt("Enter to join.");
      if (!event.repeat) return;
      if (
        event.key === "Enter" ||
        event.key === "Escape" ||
        (event.key === " " && target.matches("button, summary, input[type=checkbox]"))
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );
}
