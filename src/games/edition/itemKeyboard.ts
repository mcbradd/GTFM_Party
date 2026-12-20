import "./itemKeyboard.css";

export function itemKeyboard(
  main: HTMLElement,
  maker: HTMLInputElement,
  racer: HTMLInputElement,
  form: HTMLFormElement,
) {
  maker.inputMode = racer.inputMode = "none";
  const board = document.createElement("div");
  board.className = "item-keys";
  board.setAttribute("role", "group");
  board.setAttribute("aria-label", "Item keyboard");
  // Misses between keys must not blur the field or reach the level.
  board.onpointerdown = (event) => event.preventDefault();
  main.append(board);

  // Keep the canvas flush with the selection bar even when maker actions wrap.
  const nav = main.querySelector("nav")!;
  const fit = new ResizeObserver(() => {
    const height = form.hidden
      ? nav.getBoundingClientRect().height
      : form.getBoundingClientRect().height;
    main.style.setProperty("--bar", height + "px");
  });
  fit.observe(nav);
  fit.observe(form);

  function type(key: string) {
    const field = form.hidden ? maker : racer;
    if (!field.getClientRects().length) return;
    field.focus({ preventScroll: true });
    if (key === "Enter") {
      if (field === racer) form.requestSubmit();
      else
        field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      return;
    }
    let start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    if (key === "Backspace" && start === end) start = Math.max(0, start - 1);
    const value = key === "Backspace" ? "" : key === "Space" ? " " : key;
    if (field.value.length + value.length - (end - start) > field.maxLength) return;
    field.setRangeText(value, start, end, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  for (const keys of [
    [..."qwertyuiop"],
    [..."asdfghjkl"],
    [..."zxcvbnm", "Backspace"],
    ["-", "Space", "Enter"],
  ]) {
    const row = document.createElement("div");
    board.append(row);
    for (const key of keys) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.letter = key;
      button.textContent = key === "Backspace" ? "\u232b" : key;
      button.setAttribute("aria-label", key);
      button.onpointerdown = () => type(key);
      button.onclick = (e) => {
        if (!e.detail) type(key);
      };
      row.append(button);
    }
  }
}
