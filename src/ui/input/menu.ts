import "./menu.css";

const menu = "#raceRoom[open], #displaySettings[open], #roomExit[open]";

export function bindMenuInput() {
  // A held key can outlive the layer it opened. Catch repeats before
  // native activation even when the next dialog stops propagation.
  document.addEventListener(
    "keydown",
    (event) => {
      const target = event.target;
      if (!event.repeat || !(target instanceof Element) || !target.closest(menu)) return;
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
