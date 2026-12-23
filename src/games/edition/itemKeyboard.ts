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

  // Only release over the original key commits a touch. An old Enter
  // cannot authorize the next draft or a different editor after blur.
  const pending = new Map<number, { field: HTMLInputElement; draft: string }>();
  const clear = () => pending.clear();
  for (const field of [maker, racer]) field.addEventListener("blur", clear);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", clear);
  matchMedia("(orientation: portrait)").addEventListener("change", clear);
  board.onpointercancel = board.onlostpointercapture = (event) => pending.delete(event.pointerId);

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
      button.onpointerdown = (event) => {
        if (event.button !== 0) return;
        const field = form.hidden ? maker : racer;
        button.setPointerCapture(event.pointerId);
        pending.set(event.pointerId, { field, draft: field.value });
      };
      button.onpointerup = (event) => {
        const press = pending.get(event.pointerId);
        pending.delete(event.pointerId);
        if (!press || press.field !== (form.hidden ? maker : racer)) return;
        if (key === "Enter" && press.draft !== press.field.value) return;
        if (document.elementFromPoint(event.clientX, event.clientY) === button) type(key);
      };
      button.onclick = (e) => {
        if (!e.detail) type(key);
      };
      row.append(button);
    }
  }
}
