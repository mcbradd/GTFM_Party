// A tap aims on either side. A drag on the chosen side steers one
// local racer. The pointer that starts a drag owns it through release.
export function floatingStick(
  canvas: HTMLCanvasElement,
  mirrored: boolean,
  playable: () => boolean,
  aim: (x: number, y: number) => void,
) {
  const ring = document.createElement("div");
  ring.className = "quickStick";
  ring.setAttribute("aria-label", "Movement stick");
  ring.hidden = true;
  const knob = document.createElement("div");
  ring.append(knob);
  canvas.after(ring);
  const points = new Map<number, { x: number; y: number; dragged: boolean }>();
  let owner: number | undefined;
  let mask = 0;
  function reset() {
    points.clear();
    owner = undefined;
    ring.hidden = true;
    mask = 0;
  }
  function release(e: PointerEvent) {
    const p = points.get(e.pointerId);
    points.delete(e.pointerId);
    if (owner === e.pointerId) {
      owner = undefined;
      ring.hidden = true;
      mask = 0;
    }
    if (
      p &&
      e.type === "pointerup" &&
      !p.dragged &&
      Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8 &&
      playable()
    ) {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX < rect.right &&
        e.clientY >= rect.top &&
        e.clientY < rect.bottom
      )
        aim(e.clientX - rect.left, e.clientY - rect.top);
    }
  }
  canvas.onpointerdown = (e) => {
    if (e.pointerType !== "touch" || !playable()) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const steering = x < rect.width / 2 !== mirrored;
    if (steering && owner !== undefined) return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY, dragged: false });
    if (steering) {
      owner = e.pointerId;
      ring.hidden = false;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      knob.style.transform = "";
    }
  };
  canvas.onpointermove = (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    let dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.hypot(dx, dy) >= 8) p.dragged = true;
    if (owner !== e.pointerId || !p.dragged) return;
    // Slide the base only past the rim, as on Race. A long swipe
    // should need the same reverse travel as a short one.
    const radius = ring.offsetWidth * 0.3;
    if (Math.abs(dx) > radius) {
      dx = Math.sign(dx) * radius;
      p.x = e.clientX - dx;
      ring.style.left = `${p.x - canvas.getBoundingClientRect().left}px`;
    }
    mask = dx < -5 ? 1 : dx > 5 ? 2 : 0;
    knob.style.transform = `translateX(${dx}px)`;
  };
  canvas.onpointerup = canvas.onlostpointercapture = canvas.onpointercancel = release;
  return { sample: () => mask, reset };
}
