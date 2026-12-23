import { preferences } from "../../ui/settings/store";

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
  zone.setAttribute("aria-label", "Movement stick");
  const ring = document.createElement("div"),
    knob = document.createElement("div");
  ring.append(knob);
  zone.append(ring);
  const panel = document.createElement("div");
  panel.className = "touch-act";
  zone.hidden = panel.hidden = true;
  field.append(zone, panel);
  const deadZone = 5;
  let stick:
    | { id: number; x: number; y: number; radius: number; left: number; top: number }
    | undefined;
  let horizontal = 0,
    vertical = 0;
  const surface = field.closest("main");
  let layout = preferences.original.touchLayout;
  function arrange() {
    // Don't move a target or change stick leverage underneath a held thumb.
    if (held.size) return;
    layout = preferences.original.touchLayout;
    surface?.classList.toggle("right-stick", layout.mirrored);
    surface?.style.setProperty("--touch-scale", String(layout.scale));
  }
  arrange();
  document.addEventListener("controlSettingsApplied", arrange);

  function down(code: string) {
    for (const keys of held.values()) if (keys.includes(code)) return true;
    return false;
  }
  function press(e: PointerEvent, next: string[]) {
    // Steering is continuous. Queuing both signs during a fast reversal
    // would cancel the new direction for the next network sample.
    const fresh = next.filter((code) => code !== codes[0] && code !== codes[1] && !down(code));
    held.set(e.pointerId, next);
    fresh.forEach(tap);
    changed(e);
  }
  function center() {
    stick = undefined;
    horizontal = vertical = 0;
    ring.removeAttribute("style");
    knob.removeAttribute("style");
    zone.classList.remove("active", "steering", "running");
  }
  function release(e: PointerEvent) {
    if (stick?.id === e.pointerId) center();
    if (held.delete(e.pointerId)) {
      changed(e);
      highlight();
      if (layout !== preferences.original.touchLayout) arrange();
    }
  }
  function capture(el: HTMLElement) {
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = release;
  }
  capture(zone);
  function position(x: number, y: number) {
    ring.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  }
  zone.onpointerdown = (e) => {
    if (stick || e.button !== 0) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    // Keep drag physics in client coordinates. Only the ring is local to
    // its half of the course, which can also start beside a keyboard.
    const { left, top } = zone.getBoundingClientRect();
    stick = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left,
      top,
      radius: ring.offsetWidth * 0.3,
    };
    position(stick.x - left, stick.y - top);
    zone.classList.add("active");
    held.set(e.pointerId, []);
  };
  zone.onpointermove = move;
  function move(e: PointerEvent) {
    if (!stick || stick.id !== e.pointerId) return;
    const { radius } = stick;
    let dx = e.clientX - stick.x,
      dy = e.clientY - stick.y;
    const distance = Math.hypot(dx, dy);
    // Slide only the excess travel into the base. Reversing after a long
    // swipe takes the same thumb movement as reversing at the rim.
    if (distance > radius) {
      dx *= radius / distance;
      dy *= radius / distance;
      stick.x = e.clientX - dx;
      stick.y = e.clientY - dy;
      position(stick.x - stick.left, stick.y - stick.top);
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    // Both axes can reach full speed on a diagonal. Require a deliberate
    // climb/jump/drop angle, then relax it to avoid repeated edges.
    const axis = (v: number) =>
      Math.sign(v) *
      Math.round(
        15 * Math.min(1, Math.max(0, (Math.abs(v) - deadZone) / (radius * 0.68 - deadZone))),
      );
    const x = Math.abs(dx) > Math.abs(dy) * 0.3 ? axis(dx) : 0;
    const engaged = vertical && Math.sign(dy) === Math.sign(vertical);
    const threshold = Math.max(
      radius * (engaged ? 0.25 : 0.4),
      Math.abs(dx) * (engaged ? 0.4 : 0.65),
    );
    const y = Math.abs(dy) >= threshold ? axis(dy) : 0;
    if (x === horizontal && y === vertical) return;
    horizontal = x;
    vertical = y;
    zone.classList.toggle("steering", !!(x || y));
    zone.classList.toggle("running", Math.abs(x) === 15);
    if (x || y) ring.style.setProperty("--bearing", `${Math.atan2(y, x)}rad`);
    else ring.style.removeProperty("--bearing");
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
    if (layout !== preferences.original.touchLayout) arrange();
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
  matchMedia("(orientation: portrait)").addEventListener("change", clear);
  return {
    clear,
    held: down,
    update,
    get side() {
      return layout.mirrored ? "right" : "left";
    },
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
