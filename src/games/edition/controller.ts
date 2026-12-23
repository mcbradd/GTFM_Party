import "./controller.css";

export function gamepads() {
  try {
    return navigator.getGamepads?.() ?? [];
  } catch {
    return [];
  }
}

const groups = ["abcd", "efgh", "ijkl", "mnop", "qrst", "uvwx", "yz -", "⌫ ⌫ "];

// Each group reads clockwise from the top face button, independent of the pad's labels.
export function controller(stage: HTMLElement, input: HTMLInputElement) {
  const wheel = document.createElement("div");
  wheel.id = "wheel";
  wheel.hidden = true;
  const sectors = groups.map((group, i) => {
    const sector = document.createElement("div");
    sector.style.left = 50 + 36 * Math.sin((i * Math.PI) / 4) + "%";
    sector.style.top = 50 - 36 * Math.cos((i * Math.PI) / 4) + "%";
    for (const char of group) {
      const letter = document.createElement("span");
      letter.textContent = char === " " ? "␣" : char;
      sector.append(letter);
    }
    wheel.append(sector);
    return sector;
  });
  const note = document.createElement("strong");
  note.textContent = "Aim stick · Match face button";
  wheel.append(note);
  stage.append(wheel);
  let prior: boolean[] = [],
    group = 0,
    index = -1;
  function close() {
    wheel.hidden = true;
  }
  function activePad(requested?: number) {
    try {
      return (
        document.hasFocus() &&
        gamepads().find(
          (p) => p?.mapping === "standard" && (requested === undefined || p.index === requested),
        )
      );
    } catch {
      // An embedded browser may deny gamepad access.
      return undefined;
    }
  }
  function poll(requested?: number) {
    const pad = activePad(requested);
    if (!pad) {
      prior = [];
      index = -1;
      close();
      return;
    }
    const down = pad.buttons.map((b) => b.pressed);
    const edge = (i: number) => down[i] && !prior[i];
    if (index !== pad.index) {
      prior = down;
      index = pad.index;
    }
    const pressed = down.map((_, i) => edge(i));
    prior = down;
    const [x, y, rx = 0, ry = 0] = pad.axes;
    const axis = (n: number) => Math.sign(n) * Math.max(0, (Math.abs(n) - 0.18) / 0.82);
    const dx = Number(down[15]) - Number(down[14]),
      dy = Number(down[13]) - Number(down[12]);
    return { pressed, x, y, dx, dy, rx: axis(rx), ry: axis(ry) };
  }
  function write(pad: NonNullable<ReturnType<typeof poll>>) {
    wheel.hidden = false;
    const { x, y, pressed, dx, dy } = pad;
    if (Math.hypot(x, y) > 0.55 || dx || dy) {
      group =
        (Math.round((Math.atan2(dx || dy ? dx : x, dx || dy ? -dy : -y) * 4) / Math.PI) + 8) % 8;
    }
    sectors.forEach((s, i) => {
      s.classList.toggle("active", i === group);
    });
    const face = [3, 1, 0, 2].findIndex((i) => pressed[i]);
    const char = pressed[4] ? "⌫" : pressed[5] ? " " : groups[group][face];
    if (!char) return;
    const start = input.selectionStart ?? input.value.length,
      end = input.selectionEnd ?? start;
    if (char === "⌫") {
      input.setRangeText("", start === end ? Math.max(0, start - 1) : start, end, "end");
    } else if (input.value.length - (end - start) < input.maxLength) {
      input.setRangeText(char, start, end, "end");
    }
    input.dispatchEvent(new Event("input"));
  }
  return { close, poll, write };
}
