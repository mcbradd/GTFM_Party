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
  main.append(board);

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
      button.onpointerdown = (e) => {
        e.preventDefault();
        type(key);
      };
      button.onclick = (e) => {
        if (!e.detail) type(key);
      };
      row.append(button);
    }
  }
}
