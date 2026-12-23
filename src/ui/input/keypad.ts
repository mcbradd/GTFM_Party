const symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function editNumberOrCode(field: HTMLInputElement) {
  const numeric = field.type === "number";
  const keys = numeric ? "0123456789" : symbols;
  const dialog = document.createElement("dialog");
  dialog.id = "padKeys";
  dialog.setAttribute("aria-label", numeric ? "Enter map seed" : "Enter room code");
  dialog.innerHTML = `<h2>${numeric ? "Map seed" : "Room code"}</h2><output aria-live="polite"></output>
 <div class="letters"></div>
 <footer><button>Erase</button><button>Cancel</button><button>Done</button></footer>`;
  const grid = dialog.querySelector<HTMLElement>(".letters");
  const output = dialog.querySelector("output");
  if (!grid || !output) throw new Error("Missing keypad controls");
  grid.style.setProperty("--cols", numeric ? "5" : "6");
  output.value = field.value;
  for (const char of keys) {
    const button = document.createElement("button");
    button.textContent = char;
    button.onclick = () => {
      if (output.value.length < 6) output.value += char;
    };
    grid.append(button);
  }
  const [erase, cancel, done] = dialog.querySelectorAll<HTMLButtonElement>("footer button");
  erase.onclick = () => {
    output.value = output.value.slice(0, -1);
  };
  cancel.onclick = () => dialog.close();
  done.onclick = () => {
    field.value = output.value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    dialog.close();
  };
  dialog.onclose = () => {
    dialog.remove();
    field.focus();
  };
  document.body.append(dialog);
  dialog.showModal();
}

export function moveKey(dialog: HTMLDialogElement, key: string, target: HTMLElement) {
  if (!(target instanceof HTMLButtonElement)) return;
  const [erase, cancel, done] = dialog.querySelectorAll<HTMLButtonElement>("footer button");
  if (key === "select") return target.click();
  if (key === "erase") return erase.click();
  if (key === "done") return done.click();
  if (key === "back" || key === "menu") return cancel.click();
  const letters = [...dialog.querySelectorAll<HTMLButtonElement>(".letters button")];
  const cols = letters.length === 10 ? 5 : 6;
  const index = letters.indexOf(target);
  const footer = [erase, cancel, done];
  const dir = key === "up" || key === "left" ? -1 : 1;
  const horizontal = key === "left" || key === "right";
  if (index < 0) {
    const i = footer.indexOf(target);
    if (horizontal) footer[(i + dir + 3) % 3].focus();
    else letters[(dir < 0 ? letters.length - cols : 0) + i * 2].focus();
  } else if (horizontal) {
    const col = index % cols;
    letters[index - col + ((col + dir + cols) % cols)].focus();
  } else (letters[index + dir * cols] ?? footer[Math.floor((index % cols) / 2)]).focus();
}
