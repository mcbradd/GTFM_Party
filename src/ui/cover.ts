import { brass, brush, ivory } from "../chibinauts/art/brush";
import { drawCourier } from "../chibinauts/art/crew";
import { drawItem } from "../chibinauts/art/items";
import { drawPlatform, drawSky } from "../chibinauts/art/world";
import { bank, river } from "../games/edition/river";

const word = "bridge";
const buildTime = 1.2;

// A short excerpt at the lake, using the same physics, shared placement and
// seat inputs as Race. Never subscribe this world to room input or audio.
function crossing() {
  const scene = river();
  scene.lineUp();
  scene.startRace();
  const { near, far, water } = scene.terrain;
  const inputs = scene.racers.map((racer, seat) => {
    racer.body.setTranslation({ x: near - 32 - 55 * seat, y: bank - 24 }, true);
    return {
      direction: 0,
      jump: false,
      down: false,
      dropPressed: false,
      use: false,
      take: false,
      nextCargo: false,
      nextDevice: false,
    };
  });
  const jumped = new Set<number>();
  let tick = 0;
  const lead = scene.racers[0];
  function advance(seconds: number) {
    while (tick * scene.dt < seconds) {
      const time = tick * scene.dt;
      if (tick === Math.round(buildTime / scene.dt) && !scene.buildCrossing(0, word, true))
        return false;
      inputs.forEach((input, seat) => {
        input.direction = Number(time >= 1.5 + seat * 0.25 && time < 3.06);
        // The bridge deck sits above the bank. Each runner must clear
        // the lip with a normal jump before the deck can carry them.
        input.jump =
          !!input.direction &&
          !jumped.has(seat) &&
          scene.racers[seat].body.translation().x >= near - 85;
        if (input.jump) jumped.add(seat);
      });
      scene.race(inputs);
      tick++;
    }
    return true;
  }
  function draw(context: CanvasRenderingContext2D, seconds: number) {
    const { rect, line, grad, star } = brush(context);
    drawSky(context, 800, 320, 0, seconds);
    rect(0, 0, 800, 320, grad(0, 280, "#fff1cd00", "#fff1cd88", "#fff1cd66"));
    context.save();
    context.translate(0, -90);
    rect(near, water, far - near, 40, grad(water, water + 40, "#49cbd4", "#136580"));
    line(ivory, 3, near, water, far, water);
    for (let i = 0; i < 12; i++) {
      const x = near + 12 + ((i * 79 + seconds * 35) % (far - near - 40));
      const y = water + 6 + ((i * 13) % 27);
      line("#aff3ef", 2, x, y, x + 20, y);
    }
    drawPlatform(context, -4, bank, near + 4, 105, 0);
    drawPlatform(context, far, bank, 810 - far, 105, 0);
    const bridge = scene.sharedBuilds[0];
    if (bridge) {
      const { x, y } = bridge.body.translation();
      drawItem(context, x, y + bridge.h / 2, bridge.w, bridge.h, bridge.name);
      const burst = (seconds - buildTime) / 0.4;
      if (burst > 0 && burst < 1) {
        const size = 18 * Math.sin(Math.PI * burst);
        for (const offset of [-120, 0, 120]) {
          const height = y - 16 - 42 * burst;
          star(x + offset, height, size, brass);
          star(x + offset, height, size * 0.7, ivory);
        }
      }
    }
    const leadX = lead.body.translation().x;
    const across =
      leadX > far && !lead.standing && Math.abs(lead.body.translation().y + 24 - bank) < 1;
    const height = 72 + Math.min(1, Math.max(0, seconds - 1.5)) * 14;
    scene.racers.forEach(({ body }, seat) => {
      const { x, y } = body.translation();
      const pose =
        !seat && !bridge
          ? "print"
          : Math.abs(body.linvel().y) > 20
            ? "jump"
            : Math.abs(body.linvel().x) > 1
              ? "run"
              : !seat && across
                ? "win"
                : "idle";
      drawCourier(context, x, y + 24, height, seat, seconds, pose);
    });
    context.restore();
    if (!bridge) return "typing";
    if (across) return "across";
    return lead.standing === bridge && leadX >= (near + far) / 2 ? "crossing" : "built";
  }
  return { advance, draw, dispose: scene.dispose };
}

export function showCover(room: HTMLDialogElement) {
  const form = room.querySelector("form");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context || !form) return;
  canvas.width = 1600;
  canvas.height = 640;
  context.scale(2, 2);
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "One racer types bridge so all six can run across the lake.");
  const cover = document.createElement("div");
  cover.className = "raceCover";
  const caption = document.createElement("span");
  caption.setAttribute("aria-hidden", "true");
  cover.append(canvas, caption);
  form.before(cover);
  const preview = crossing();
  let frame = 0;
  let seconds = 0;
  let last = performance.now();
  let complete = false;
  function finish() {
    if (complete) return;
    complete = true;
    cancelAnimationFrame(frame);
    preview.dispose();
  }
  function remove() {
    finish();
    observer.disconnect();
    cover.remove();
  }
  const paint = (now: number) => {
    const still = document.documentElement.hasAttribute("data-reduced-motion");
    const end = 3.35;
    seconds = still ? end : Math.min(end, seconds + Math.max(0, now - last) / 1000);
    last = now;
    if (!preview.advance(seconds)) return remove();
    const phase = preview.draw(context, seconds);
    const state = still ? "still" : phase;
    if (canvas.dataset.phase !== state) canvas.dataset.phase = state;
    const letters = word.slice(0, 1 + Math.floor(seconds * 6));
    const text = phase === "typing" ? `Type “${letters}”` : `Type “${word}” to cross the lake`;
    if (caption.textContent !== text) caption.textContent = text;
    if (seconds === end) finish();
    else frame = requestAnimationFrame(paint);
  };
  const observer = new MutationObserver(() => {
    if (!room.open || form.hidden) remove();
  });
  observer.observe(room, { attributes: true, attributeFilter: ["open"] });
  observer.observe(form, { attributes: true, attributeFilter: ["hidden"] });
  paint(last);
}
