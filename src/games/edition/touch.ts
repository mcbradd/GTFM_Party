// Match the P1 keyboard bindings while keeping held fingers independent of keys.
export function touchControls(
  field: HTMLElement,
  codes: string[],
  tap: (code: string) => void,
  changed: (event: Event) => void,
) {
  const held = new Map<number, string[]>();
  function down(code: string) {
    for (const value of held.values()) if (value.includes(code)) return true;
    return false;
  }
  const panels = ["move", "act"].map((side) => {
    const panel = document.createElement("div");
    panel.className = "touch-" + side;
    panel.hidden = true;
    field.append(panel);
    return panel;
  });
  const buttons = ["←", "→", "↑", "↓", "Switch", "Grab", "Next item", "Next switch"].map(
    (label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.dataset.key = codes[i];
      b.setAttribute(
        "aria-label",
        ["Move left", "Move right", "Up - jump or step up", "Down - drop through or step down"][
          i
        ] ?? label,
      );
      panels[i < 4 ? 0 : 1].append(b);
      b.oncontextmenu = (e) => e.preventDefault();
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        press(e, [codes[i]]);
      };
      if (i < 4)
        b.onpointermove = (e) => {
          if (!held.has(e.pointerId)) return;
          // Diagonal slides hold a horizontal direction and Up/Down together.
          const left = buttons[0].getBoundingClientRect();
          const right = buttons[1].getBoundingClientRect();
          const next: string[] = [];
          if (e.clientX <= left.right) next.push(codes[0]);
          if (e.clientX >= right.left) next.push(codes[1]);
          if (e.clientY < left.top) next.push(codes[2]);
          if (e.clientY > left.bottom) next.push(codes[3]);
          press(e, next);
        };
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          (e) => {
            if (held.delete(e.pointerId)) {
              changed(e);
              highlight();
            }
          };
      return b;
    },
  );
  function highlight() {
    buttons.forEach((b, i) => b.classList.toggle("held", down(codes[i])));
  }
  function press(event: PointerEvent, next: string[]) {
    const id = event.pointerId;
    const prior = held.get(id);
    if (prior && prior.length === next.length && prior.every((code, i) => code === next[i])) return;
    changed(event);
    const fresh = next.filter((code) => !down(code));
    held.set(id, next);
    highlight();
    fresh.forEach(tap);
  }
  function clear() {
    held.clear();
    for (const b of buttons) b.classList.remove("held");
  }
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", clear);
  return {
    clear,
    held: down,
    show(active: boolean, cargo = 0, devices = 0) {
      clear();
      field.classList.toggle("touching", active);
      for (const panel of panels) panel.hidden = !active;
      buttons[4].hidden = !devices;
      buttons[5].hidden = !cargo;
      buttons[6].hidden = cargo < 2;
      buttons[7].hidden = devices < 2;
    },
    carrying(value: boolean) {
      const label = value ? "Drop" : "Grab";
      if (buttons[5].textContent !== label) {
        buttons[5].textContent = label;
        buttons[5].setAttribute("aria-label", label);
      }
    },
  };
}
