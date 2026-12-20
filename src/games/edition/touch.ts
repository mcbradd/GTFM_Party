// Each thumb owns its pointer until release, even outside the starting zone.
export function touchControls(
  field: HTMLElement,
  codes: string[],
  tap: (code: string) => void,
  changed: (event: Event) => void,
) {
  const held = new Map<number, string[]>();
  const zone = document.createElement("div");
  zone.className = "touch-move";
  const pad = field.closest(".portrait-test");
  zone.setAttribute("aria-label", pad ? "Directional pad" : "Movement stick");
  const ring = document.createElement("div"),
    knob = document.createElement("div");
  ring.append(knob);
  if (pad) {
    for (let angle = 0; angle < 360; angle += 90) {
      const arrow = document.createElement("span");
      arrow.style.setProperty("--angle", angle + "deg");
      arrow.textContent = "\u25b2";
      ring.append(arrow);
    }
  }
  zone.append(ring);
  const panel = document.createElement("div");
  panel.className = "touch-act";
  zone.hidden = panel.hidden = true;
  field.append(zone, panel);
  let stick: { id: number; x: number; y: number } | undefined;
  let horizontal = 0,
    vertical = 0;

  function down(code: string) {
    for (const keys of held.values()) if (keys.includes(code)) return true;
    return false;
  }
  function press(e: PointerEvent, next: string[]) {
    const fresh = next.filter((code) => !down(code));
    held.set(e.pointerId, next);
    fresh.forEach(tap);
    changed(e);
  }
  function center() {
    stick = undefined;
    horizontal = vertical = 0;
    ring.removeAttribute("style");
    knob.removeAttribute("style");
    zone.classList.remove("active");
  }
  function release(e: PointerEvent) {
    if (stick?.id === e.pointerId) center();
    if (held.delete(e.pointerId)) {
      changed(e);
      highlight();
    }
  }
  function capture(el: HTMLElement) {
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = release;
  }
  capture(zone);
  zone.onpointerdown = (e) => {
    if (stick) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const rect = zone.getBoundingClientRect();
    if (pad) {
      stick.x = rect.left + rect.width / 2;
      stick.y = rect.top + rect.height / 2;
      move(e);
      return;
    }
    ring.style.left = e.clientX - rect.left + "px";
    ring.style.top = e.clientY - rect.top + "px";
    zone.classList.add("active");
    held.set(e.pointerId, []);
  };
  zone.onpointermove = move;
  function move(e: PointerEvent) {
    if (!stick || stick.id !== e.pointerId) return;
    const dx = e.clientX - stick.x,
      dy = e.clientY - stick.y;
    const radius = ring.clientWidth * 0.4;
    const scale = Math.min(1, radius / Math.max(1, Math.hypot(dx, dy)));
    knob.style.transform = "translate(" + dx * scale + "px," + dy * scale + "px)";
    // Keep full running speed on diagonals. A rolling thumb must cross
    // a distinct vertical threshold before it can jump or drop a layer.
    const axis = (v: number) =>
      Math.sign(v) *
      Math.round(
        15 * Math.min(1, Math.max(0, (Math.abs(v) - 7) / (Math.min(25, radius * 0.6) - 7))),
      );
    const x = axis(dx);
    const engaged = vertical && Math.sign(dy) === Math.sign(vertical);
    const threshold = radius * (engaged ? 0.26 : x ? 0.5 : 0.38);
    const y = Math.abs(dy) >= threshold ? axis(dy) : 0;
    if (x === horizontal && y === vertical) return;
    horizontal = x;
    vertical = y;
    const next: string[] = [];
    if (x) next.push(codes[x < 0 ? 0 : 1]);
    if (y) next.push(codes[y < 0 ? 2 : 3]);
    press(e, next);
    highlight();
  }
  function button(i: number, label: string) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.key = codes[i];
    b.textContent = label;
    capture(b);
    b.onpointerdown = (e) => {
      if (b.disabled) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      // A button press is a fresh jump even if the stick is still up.
      press(e, i === 2 ? [codes[i], "TouchJump"] : [codes[i]]);
      highlight();
    };
    panel.append(b);
    return b;
  }
  const nextCargo = button(6, "Next item"),
    nextAction = button(7, "Next action");
  const grab = button(5, "Grab"),
    action = button(4, "Activate"),
    jump = button(2, "Jump");
  const buttons = [nextCargo, nextAction, grab, action, jump];
  function highlight() {
    for (const b of buttons) b.classList.toggle("held", down(b.dataset.key!));
  }
  function clear() {
    held.clear();
    center();
    highlight();
  }
  function update(
    label: string,
    secondary: string,
    items: number,
    actions: number,
    blockJump: boolean,
  ) {
    if (action.textContent !== (label || "Activate")) action.textContent = label || "Activate";
    action.disabled = !label;
    grab.disabled = !secondary;
    const secondaryLabel = secondary || "Grab";
    if (grab.textContent !== secondaryLabel) grab.textContent = secondaryLabel;
    nextCargo.hidden = items < 2;
    nextAction.hidden = actions < 2;
    jump.disabled = blockJump;
  }
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", clear);
  return {
    clear,
    held: down,
    update,
    get x() {
      return horizontal;
    },
    get y() {
      return vertical;
    },
    show(active: boolean) {
      clear();
      field.classList.toggle("touching", active);
      zone.hidden = panel.hidden = !active;
      update("", "", 0, 0, false);
    },
  };
}
