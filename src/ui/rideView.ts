import type { RideView } from "../games/edition/atlas/district.ts";
import { chairs } from "../games/edition/atlas/estuary.ts";
import { pad, petal, rinseX, shutterX } from "../games/edition/atlas/fen.ts";
import { punt, raft } from "../games/edition/atlas/fork.ts";
import { supplyStops } from "../games/edition/atlas/orders.ts";
import { bark, hasReed, lampX, reed, shadeX } from "../games/edition/atlas/panel.ts";
import { encode, type Frame, type Ride } from "../games/edition/atlas/ride.ts";
import { rackX } from "../games/edition/atlas/spill.ts";
import { pegX, pinX } from "../games/edition/atlas/wheel.ts";
import { gamepads } from "../games/edition/controller.ts";
import { type FerryView, paintFerry } from "../games/edition/maker/paint.ts";
import { rideButton } from "./input/rideButtons.ts";
import { preferences } from "./settings/store.ts";
import "./rideView.css";

const hints = {
  M1A: "Wedge the wheel, or wait for the sentry to leave and pull the pin.",
  M1B: "Watch the raft. Jump from the edge to skip the lower road.",
  M1C: "Pull the rack before the beavers collect the twig.",
  F5A: "Light the lamp or drop the shade to move the swarm.",
  F5B: "Rinse the pad to help it rise. Land before jumping again.",
  F5C: "Pull the shutter. Shade opens the flower into a bridge.",
};
const names = {
  M1A: "Return wheel",
  M1B: "Sorting fork",
  M1C: "Repair berth",
  F5A: "Lanterns",
  F5B: "Frog pad",
  F5C: "Wayflower",
};
const player = (i: number) => "P" + (i + 1);
const road = (fen: boolean) =>
  fen
    ? "Left · right on the middle deck · left to finish"
    : "Right · left on the middle deck · right to finish";

function moving(r: Ride, f: Frame) {
  if ("water" in f) {
    const w = f.water;
    return [
      { ...raft, x: w.raftX },
      ...(w.launched && w.puntX !== null ? [{ ...punt, x: w.puntX }] : []),
    ];
  }
  const s = f.state;
  if ("padY" in s) return [{ ...pad, y: s.padY }];
  const deck = "panelX" in s ? { ...bark, x: s.panelX } : { ...petal, x: s.petalX };
  return hasReed(r.kit, s.launched) ? [deck, { ...reed, x: s.reedX }] : [deck];
}
type Handle = [number, number, string, number | null];
function handles(r: Ride, f?: Frame): Handle[] {
  const b = r.board;
  const list: Handle[] = [[r.socket ?? 0, r.fen ? 25 : 24, r.name, f?.owner ?? r.owner]];
  const w = f && "water" in f ? f.water : undefined;
  const s = f && "state" in f ? f.state : undefined;
  if (r.key === "M1A") {
    list.push([pegX, 24, "Wedge", w && "pegSeat" in w ? w.pegSeat : b.pegOwner]);
    list.push([
      pinX,
      24,
      w && "clear" in w && !w.clear ? "Guarded" : "Pin",
      w && "pinSeat" in w ? w.pinSeat : b.pinOwner,
    ]);
  }
  if (r.key === "M1C")
    list.push([rackX, 24, "Rack", w && "rackSeat" in w ? w.rackSeat : b.rackOwner]);
  if (r.key === "F5A") {
    list.push([lampX, 29, "Lamp", s && "lampOwner" in s ? s.lampOwner : b.lampOwner]);
    list.push([shadeX, 29, "Shade", s && "shadeOwner" in s ? s.shadeOwner : b.shadeOwner]);
  }
  if (r.key === "F5B")
    list.push([rinseX, 29, "Rinse", s && "rinseOwner" in s ? s.rinseOwner : b.rinseOwner]);
  if (r.key === "F5C")
    list.push([
      shutterX,
      29,
      "Shutter",
      s && "shutterOwner" in s ? s.shutterOwner : b.shutterOwner,
    ]);
  return list;
}

function fixtures(r: Ride, f?: Frame): FerryView["fixtures"] {
  return (c, cam) => {
    c.save();
    const scale = cam.scale;
    const pin = (x: number, y: number, color: string, radius: number) => {
      c.fillStyle = color;
      c.strokeStyle = "#142d3b";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    };
    if (f && "state" in f) {
      const s = f.state;
      const x = "swarm" in s ? s.swarm : pad.x;
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4 + f.tick / 24,
          p = cam.project({ x: x + Math.cos(a) * 1.24, y: 26 + Math.sin(a) * 0.78 });
        pin(p.x, p.y, "#fff187", Math.min(4, scale * 0.14));
      }
    }
    for (const [x, y, caption, owner] of handles(r, f)) {
      const p = cam.project({ x, y });
      const h = Math.max(14, scale * 1.48);
      const color = owner === null ? "#ffd050" : "#b2c5c4";
      c.fillStyle = "#142d3b";
      c.fillRect(p.x - 2, p.y - h, 4, h);
      pin(p.x, p.y - h, color, Math.min(8, Math.max(4, scale * 0.24)));
      if (!f && x !== r.socket) continue;
      const label = owner === null ? caption : caption + " · " + player(owner);
      c.font = '900 14px "Nunito Sans", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      const width = c.measureText(label).width + 14;
      // Keep the local crew and the map above the deck unobstructed.
      const span = c.canvas.clientWidth;
      if (p.x < 0 || p.x > span) continue;
      const center = Math.max(width / 2 + 2, Math.min(span - width / 2 - 2, p.x));
      const top = f ? p.y + scale + 5 : Math.max(2, p.y - h - 32);
      c.fillStyle = "#132e3e";
      c.beginPath();
      c.roundRect(center - width / 2, top, width, 22, 6);
      c.fill();
      c.fillStyle = color;
      c.fillText(label, center, top + 11);
    }
    c.restore();
  };
}

function controls(root: HTMLElement, signal: AbortSignal, localStart: number) {
  // The countdown may accept steering. A completed Jump or Pull during
  // the countdown cannot become a fresh edge on tick zero.
  function admitted(action: string, at: number) {
    return action === "left" || action === "right" || at >= localStart;
  }
  const keys = new Set<string>(),
    touch = new Map<number, string>();
  const bindings: Record<string, string> = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    Space: "jump",
    KeyW: "jump",
    ArrowUp: "jump",
    KeyE: "pull",
    Enter: "pull",
  };
  const held = (action: string) =>
    [...keys].some((k) => bindings[k] === action) || [...touch.values()].includes(action);
  const jump = rideButton(),
    pull = rideButton();
  let padJump = false,
    padPull = false;
  const edges = () => {
    jump.change(held("jump") || padJump);
    pull.change(held("pull") || padPull);
  };
  const clear = () => {
    jump.clear();
    pull.clear();
    padJump = false;
    padPull = false;
    keys.clear();
    touch.clear();
  };
  window.addEventListener("blur", clear, { signal });
  document.addEventListener("visibilitychange", clear, { signal });
  for (const kind of ["keydown", "keyup"] as const)
    window.addEventListener(
      kind,
      (e) => {
        if (
          !Object.hasOwn(bindings, e.code) ||
          e.isComposing ||
          document.querySelector("dialog[open]")
        )
          return;
        if (
          e.target instanceof HTMLButtonElement &&
          e.target.id === "leave" &&
          (e.code === "Space" || e.code === "Enter")
        )
          return;
        e.preventDefault();
        if (kind === "keyup") keys.delete(e.code);
        else if (!e.repeat && admitted(bindings[e.code], e.timeStamp)) keys.add(e.code);
        edges();
      },
      { signal },
    );
  for (const btn of root.querySelectorAll<HTMLButtonElement>("[data-ride]")) {
    btn.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        if (!admitted(btn.dataset.ride ?? "", e.timeStamp)) return;
        btn.setPointerCapture(e.pointerId);
        touch.set(e.pointerId, btn.dataset.ride ?? "");
        edges();
      },
      { signal },
    );
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const)
      btn.addEventListener(
        event,
        (e) => {
          touch.delete(e.pointerId);
          edges();
        },
        { signal },
      );
  }
  let armed = false;
  return () => {
    if (document.hidden || document.querySelector("dialog[open]")) {
      clear();
      armed = false;
      return 1;
    }
    const pad = gamepads().find((p) => p?.connected && p.mapping === "standard");
    const down = (i: number) => !!pad?.buttons[i]?.pressed;
    if (!down(0) && !down(2)) armed = true;
    const left = held("left") || down(14) || (pad?.axes[0] ?? 0) < -0.35;
    const right = held("right") || down(15) || (pad?.axes[0] ?? 0) > 0.35;
    padJump = armed && down(0);
    padPull = armed && down(2);
    edges();
    return encode({
      axis: Number(right) - Number(left),
      jump: jump.sample(),
      pull: pull.sample(),
    });
  };
}

export function rideView(root: HTMLElement, seat: number, time: () => number): RideView {
  const get = <T extends HTMLElement = HTMLElement>(id: string) => {
    const el = root.querySelector<T>("#" + id);
    if (!el) throw Error("Missing ride control " + id);
    return el;
  };
  const trip = get("trip");
  const lifetime = new AbortController();
  let ride: Ride, frame: Frame | undefined;
  let clock = 0;
  let input = () => 1;
  let observer: ResizeObserver | undefined;
  function draw() {
    const canvas = get<HTMLCanvasElement>("rideCanvas");
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const base = ride.stage;
    const stage = frame ? { ...base, decks: [...base.decks, ...moving(ride, frame)] } : base;
    paintFerry(canvas, {
      stage,
      local: seat,
      run: !!frame,
      edits: [],
      style: preferences.draft.presentation,
      riders: frame?.riders,
      seconds: (frame?.tick ?? 0) / 60,
      fixtures: fixtures(ride, frame),
    });
  }
  function reset() {
    clearInterval(clock);
    observer?.disconnect();
    lifetime.abort();
  }
  function watch() {
    const canvas = get<HTMLCanvasElement>("rideCanvas");
    observer?.disconnect();
    observer = new ResizeObserver(draw);
    observer.observe(canvas);
    trip.closest("article")?.scrollTo(0, 0);
    draw();
  }
  function update() {
    get("rackPosition").textContent =
      ride.owner === null
        ? ride.name + " · " + ride.socket + " m"
        : ride.name + " spent by " + player(ride.owner);
    if (ride.maker === seat && ride.owner === null) {
      get<HTMLButtonElement>("backEdit").disabled = !ride.edits;
      for (const b of root.querySelectorAll<HTMLButtonElement>("[data-position]"))
        b.disabled = Number(b.dataset.position) === ride.socket || ride.edits >= 6;
    }
    draw();
  }
  return {
    invite(r, start) {
      ride = r;
      const offer = get("rideOffer");
      offer.innerHTML = `<div><strong>${r.fen ? "Moth Hollow" : "Pin Ferry"} · ${names[r.key]}</strong>
    <p>${hints[r.key]} ${player(r.maker)} sets up the supply. All six race for up to 40 seconds.</p></div>
    <button id="joinRide">Race here</button><span id="votes">0 of 6 ready</span>`;
      get("kit").after(offer);
      const join = get<HTMLButtonElement>("joinRide");
      join.onclick = () => {
        join.disabled = true;
        join.textContent = "Ready";
        start();
      };
    },
    votes(n) {
      get("votes").textContent = n === 6 ? "Opening the course…" : n + " of 6 ready";
    },
    make(r, edit) {
      root.dataset.phase = "make";
      const canMove = r.owner === null && seat === r.maker;
      trip.innerHTML = `<div class="rideBar"><strong>${names[r.key]} · ${player(seat)}</strong><span id="rideTime">36s</span></div>
    <canvas id="rideCanvas" aria-label="Route preview"></canvas>
    <fieldset disabled id="supplyControls" class="ridePrep">
    <strong id="rackPosition"></strong>
    <p>${hints[r.key]} ${canMove ? "Move the supply along the deck or keep it here." : player(r.maker) + " starts the race."}</p>
    ${
      canMove
        ? `<div class="rideOptions">${supplyStops(r.fen)
            .map(
              (x, i) => `<button data-position="${x}">${["Early", "Middle", "Late"][i]}</button>`,
            )
            .join("")}<button id="backEdit">Undo</button></div>`
        : ""
    }
    <p><b>Post Road</b> · ${road(r.fen)}.</p>
    <p>Arrow keys to run · Space to jump · E to pull. First pull spends the item for everyone.</p>
    ${r.maker === seat ? '<button id="rideGo">Go</button>' : ""}</fieldset>`;
      for (const btn of root.querySelectorAll<HTMLButtonElement>("[data-position]"))
        btn.onclick = () => edit(Number(btn.dataset.position));
      if (canMove) get("backEdit").onclick = () => edit(null);
      if (seat === r.maker) get("rideGo").onclick = () => edit("go");
      watch();
      update();
    },
    clock(n, active, pending) {
      const field = get<HTMLFieldSetElement>("supplyControls");
      if (field.disabled === active) field.disabled = !active;
      const choices = field.querySelector<HTMLElement>(".rideOptions");
      if (choices) choices.inert = !!pending;
      const label = pending ? "Sending…" : active ? n + "s" : "Ready";
      if (get("rideTime").textContent !== label) get("rideTime").textContent = label;
    },
    update,
    count(f, at) {
      root.dataset.phase = "count";
      frame = f;
      trip.innerHTML = `<div class="rideBar"><strong>${player(seat)} · ${names[ride.key]}</strong><span id="rideTime">Ready</span></div>
   <div id="rideScene"><canvas id="rideCanvas" aria-label="Race course"></canvas><strong id="rideCount">Ready</strong></div>
   <div id="rideInfo">${road(ride.fen)}</div>
   <div class="rideOptions">${["left", "right", "jump", "pull"].map((k, i) => `<button data-ride="${k}" aria-label="${k}">${["←", "→", "Jump", "Pull"][i]}</button>`).join("")}</div>`;
      input = controls(root, lifetime.signal, performance.now() + (at - time()));
      watch();
      clock = window.setInterval(() => {
        if (time() >= at) {
          clearInterval(clock);
          get("rideCount").hidden = true;
          root.dataset.phase = "run";
        } else get("rideCount").textContent = String(Math.ceil((at - time()) / 500));
      }, 40);
    },
    input: () => input(),
    paint(f) {
      frame = f;
      const me = f.riders[seat],
        tick = f.ticks[seat],
        clock = get("rideTime");
      clock.textContent = f.closed ? "Checking…" : Math.ceil((2400 - f.tick) / 60) + "s";
      const point = handles(ride, f).find(
        // The visible frame is behind the input tick by the transit window.
        // Cue the approach. Only feet inside the actual grip can pull.
        ([x, y]) =>
          me.support &&
          Math.abs(me.x + me.vx * 0.24 - x) <= 0.55 &&
          Math.abs(me.y - y - 0.615) < 0.08,
      );
      const w = "water" in f ? f.water : undefined;
      const unavailable =
        point && point[3] === null
          ? point[2] === "Guarded"
            ? "Wait for the sentry"
            : point[2] === "Shade" && "state" in f && "lamp" in f.state && !f.state.lamp
              ? "Light the lamp first"
              : point[2] === "Rack" && w && "wet" in w && (w.wet >= 1 || w.dislodged)
                ? "Twig already collected"
                : point[2] === ride.name && ride.kit !== "S" && w
                  ? "jammed" in w && !w.jammed
                    ? "Wedge the wheel first"
                    : "seal" in w && w.seal <= 0
                      ? "Wait for the leak to seal"
                      : null
                  : null
          : null;
      const owner = f.owner;
      const direction = ride.fen
        ? me.y < 17 && me.y > 11
          ? "→"
          : "←"
        : me.y < 17 && me.y > 11
          ? "←"
          : "→";
      const status = owner === null ? ride.name + " available" : ride.name + " · " + player(owner);
      const info = get("rideInfo");
      info.textContent =
        tick !== null
          ? `Finished · ${(tick / 60).toFixed(2)}s · ${status}`
          : (unavailable ??
            (point
              ? point[3] === null
                ? "Pull · " + point[2]
                : point[2] + " spent by " + player(point[3])
              : "Post Road " + direction + "   ·   " + status));
      draw();
    },
    result(v) {
      reset();
      root.dataset.phase = "result";
      trip.innerHTML = `<section class="result"><strong>${names[ride.key]} · Results</strong>
    <h2>${player((ride.maker + 1) % 6)} makes next</h2>
    <table id="rideScores"><thead><tr><th>Seat</th><th>Time</th><th>Points</th><th>Total</th></tr></thead><tbody>
    ${chairs.map((i) => `<tr class="${seat === i ? "own" : ""}"><th>${player(i)}${ride.maker === i ? " ★" : ""}</th><td>${v.ticks[i] === null ? "Miss" : (v.ticks[i] / 60).toFixed(2) + "s"}</td><td>${v.points[i]}</td><td>${v.scores[i]}</td></tr>`).join("")}
    </tbody></table><p>One per slower or missing rival. ★ Maker gets one extra for finishing or −5 total for missing.</p><strong>Next orders in 5 seconds</strong></section>`;
      trip.closest("article")?.scrollTo(0, 0);
    },
    close: reset,
  };
}
