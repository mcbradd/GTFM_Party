import R from "@dimforge/rapier2d-deterministic-compat";
import { controller, gamepads } from "../games/edition/controller.ts";
import { badge, cue, mute, wordmark } from "./art/index.ts";
import {
  type Composition,
  commission,
  crew,
  type Feature,
  lands,
  type Page,
  proofReady,
  routes,
  tasks,
} from "./edition.ts";
import { forecast, journey, type Mode, maps, options, type Snapshot, systems } from "./journey.ts";
import { library } from "./library.ts";
import { atlas, field, illustrate, type Lens, opening } from "./paint.ts";
import { hint, inspect, proof, reach, repair } from "./printing.ts";
import { hostRoom, joinRoom, type Room, type RoomCallbacks } from "./rooms.ts";
import { clamp, hz, localWork, specials, supplies } from "./world.ts";
import "./art/style.css";

declare const __BUILD__: {
  version: string;
  time: string;
  sha: string;
  rules?: string;
  upstream: string;
};
const app = document.querySelector<HTMLElement>("#app")!;
const button = (id: string) => document.getElementById(id) as HTMLButtonElement;
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
const text = (id: string, v: string) => {
  const node = document.getElementById(id);
  if (node && node.textContent !== v) node.textContent = v;
};
const click = (id: string, fn: () => void) => {
  const node = button(id);
  if (node) node.onclick = fn;
};
const esc = (s: string) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const canvas = () => '<canvas width="1800" height="900" aria-label="Shared playfield"></canvas>';
const press = (id: string, title: string, style = "") =>
  `<button id="${id}" class="${style}">${title}</button>`;
const identity = __BUILD__.rules ?? __BUILD__.sha;
const masks: Record<string, number> = {
  ArrowLeft: 1,
  KeyA: 1,
  ArrowRight: 2,
  KeyD: 2,
  ArrowUp: 4,
  Space: 4,
  KeyW: 4,
  ArrowDown: 8,
  KeyS: 8,
  KeyE: 16,
  KeyF: 32,
  KeyQ: 64,
  KeyR: 128,
};
let room: Room | undefined,
  host: ReturnType<typeof journey> | undefined,
  current: Snapshot | undefined;
let me = 0,
  code = "",
  muted = false,
  screen = "",
  isHome = false,
  started = 0,
  log = false;
let physicsReady = false,
  pending = false;
let pinned: string[] = [];
let draft = "",
  selected: number | undefined,
  facing = 1,
  aimX = 385,
  aimY = 181,
  follow = true;
let note = "",
  until = 0,
  lastEvent = 0,
  lastMessage = "",
  lastSeconds = 0;
let pad: ReturnType<typeof controller> | undefined,
  writing = false,
  gamepadKeys = 0,
  lastSent = -1;
const userKeys = new Set<string>();
const touches = new Map<number, number>();
let previousTick = performance.now(),
  accumulator = 0,
  lastPacket = 0;
const player = () => (me < 0 ? "Watch" : "P" + (me + 1) + " " + crew[me]);
const display = (value: string, duration = 2300) => {
  note = value;
  until = performance.now() + duration;
  text("status", value);
};
const controls = () => press("mute", muted ? "Sound on" : "Mute") + press("leave", "Leave");
let drawing: CanvasRenderingContext2D | undefined;

function page(content: string) {
  app.innerHTML = content;
  const ctx = app.querySelector("canvas")?.getContext("2d");
  drawing = ctx ?? undefined;
  if (ctx?.canvas.width === 1800) ctx.setTransform(1.8, 0, 0, 1.8, 0, 0);
  click("mute", () => {
    muted = !muted;
    mute(muted);
    text("mute", muted ? "Sound on" : "Mute");
  });
  click("leave", home);
  touches.clear();
  gamepadKeys = 0;
  pad = undefined;
  writing = false;
  window.scrollTo(0, 0);
}
function cleanup() {
  room?.close();
  room = undefined;
  host?.dispose();
  host = undefined;
  code = "";
  me = 0;
  pending = false;
  current = undefined;
  screen = "";
  isHome = false;
  lastSent = -1;
  pad = undefined;
  drawing = undefined;
  draft = "";
  selected = undefined;
  userKeys.clear();
  touches.clear();
}
function home() {
  cleanup();
  isHome = true;
  log = false;
  started = performance.now();
  page(`<main class="home">
    <section class="showcase">${wordmark()}${canvas()}${press("try", "Try a log")}</section>
    <section class="ticket">
      <h1>Beat the dawn</h1>
      <p>Six couriers. One morning paper. Print a word, change the route and race your crew to the postbox.</p>
      <div class="row">
        <label>Journey<select id="length">${[6, 12, 18, 24].map((n) => `<option value="${n}">${n} races</option>`).join("")}</select></label>
        <label>Atlas<select id="route">${routes.map((s, i) => `<option value="${i}">${s}</option>`).join("")}</select></label>
      </div>
      <div class="row">${press("solo", "Solo", "primary")}${press("host", "Host")}</div>
      <div class="row"><input id="code" aria-label="Room code" placeholder="Code" maxlength="4" autocomplete="off" autocapitalize="characters">${press("join", "Join")}${press("watch", "Watch")}</div>
      <p id="status" class="status" role="status">${physicsReady ? "" : "Starting the press…"}</p>
    </section></main>
    <footer>${["Fieldbook", "Studio", "Index", "Community", "Guide"].map((n) => press(n, n)).join("")}${press("mute", muted ? "Sound on" : "Mute")}
    <small>v${esc(__BUILD__.version)} · ${new Date(__BUILD__.time).toLocaleString()}</small></footer>`);
  click("try", () => {
    log = !log;
    started = performance.now();
    cue(log ? "log" : "print");
    text("try", log ? "Try a cork" : "Try a log");
  });
  click("Guide", guide);
  for (const name of ["Fieldbook", "Studio", "Index", "Community"] as const)
    click(name, () => feature(name));
  for (const name of ["solo", "host", "join", "watch"] as const) click(name, () => enter(name));
  input("code").onkeydown = (e) => {
    if (e.key === "Enter") enter("join");
  };
  input("code").oninput = () => {
    input("code").value = input("code")
      .value.toUpperCase()
      .replace(/[^A-Z]/g, "");
  };
}
function feature(name: Feature, course?: Composition, phrase?: string) {
  cleanup();
  const context: Page = {
    app,
    version: identity,
    home,
    get pinned() {
      return pinned;
    },
    inspect,
    pin(p) {
      pinned = [p, ...pinned.filter((s) => s !== p)].slice(0, 12);
      try {
        localStorage.setItem("press-pins", JSON.stringify(pinned));
      } catch {}
    },
    launch: (_course, mode) => startLocal(mode, _course),
  };
  library.open(name, context, course, phrase);
}
function guide() {
  cleanup();
  page(`<main class="paper"><h1>Before the morning edition</h1>
    <p>Each courier makes one race per circuit. A gold badge shows you. The star marks the maker.</p>
    <h2>Plot a route</h2><p>Pick a stop and lock it. Each line shows its Fare. The maker picks the race. Scouts bring supplies for the high road, change machine timing and move the parcel. The last scout stocks the far bank. Shared orders make narrower decks. The Estuary carries you sideways, the Hanging Line lifts you up and the Night Exchange powers conveyor belts. Each turn adds one Fare.</p>
    <h2>Make trouble</h2><p>Type a noun with optional adjectives. Aim on the field, then Print. Try a noisy floating drum near the sleeping heron in Millwater. Test the route using the same controls as the race. Undo removes the latest print. Everyone starts together when the countdown ends.</p>
    <h2>Deliver</h2><p>Follow your objective, then reach the brass postbox. The street is slower. Jump for a shortcut. During a race you have three fresh stamps within arm’s reach. Tap an item and choose Edit to change a property. The closest courier wins a contested grab. Equal reach leaves it loose.</p>
    <p><b>Keyboard</b> · Arrows or A/D move, Up or Space jumps, Down drops, F grabs, E uses, Q/R cycle targets. Enter prints. Esc keeps the draft and returns control. Tap or drag to aim.</p>
    <p><b>Gamepad</b> · Left stick moves, right stick aims, A jumps, X uses, LT grabs, RT prints. Y opens the letter wheel. Back or Start returns to movement. Bumpers cycle suggested phrases. Start advances. On menus, use the D-pad and A. Bumpers change a selection or code letter. A adds a letter and B erases.</p>
    <h2>Score</h2><p>One point per later or missing rival. Ties share rank. A maker who delivers earns one more. A maker who misses gets −5. Other misses score zero. Highest total wins, including ties.</p>
    ${press("leave", "Back to the press", "primary")}</main>`);
}
function startLocal(mode: Mode, course?: Composition, length = 6, route = 0, observer = false) {
  cleanup();
  if (!physicsReady) {
    home();
    return;
  }
  host = journey(identity, length, route, mode, course);
  if (observer) {
    me = -1;
    host.state.seats = [];
  }
  host.begin();
  previousTick = performance.now();
  accumulator = 0;
  receive(host.snapshot());
}
function enter(mode: "solo" | "host" | "join" | "watch") {
  if (pending || !physicsReady) return;
  const length = Number(input("length").value),
    route = Number(input("route").value);
  const requested = input("code").value.trim();
  if (mode === "solo") return startLocal("Journey", undefined, length, route);
  if (mode === "watch" && !requested) return startLocal("Journey", undefined, length, route, true);
  if (mode === "join" && requested.length !== 4) {
    text("status", "Enter the four letters from your host.");
    return;
  }
  pending = true;
  text("status", "Calling the crew…");
  const callbacks: RoomCallbacks = {
    ready(id, seat) {
      isHome = false;
      me = seat ?? -1;
      code = id;
      pending = false;
      if (mode === "host") {
        host = journey(identity, length, route);
        receive(host.snapshot());
      } else text("status", "Joined " + id + " · Waiting for the press…");
    },
    players(seats, watchers) {
      if (!host) return;
      for (const seat of host.state.seats)
        if (!seats.includes(seat)) host.action(seat, { ...phaseTag(), keys: 0 });
      host.state.seats = seats;
      host.state.watchers = watchers;
      receive(host.snapshot());
      room?.broadcast(host.snapshot());
    },
    message(seat, data) {
      if (host) {
        if (seat !== null && seat > 0) host.action(seat, data);
      } else if (data && typeof data === "object" && "phase" in data) receive(data as Snapshot);
    },
    error(reason) {
      home();
      text("status", reason);
    },
  };
  room = mode === "host" ? hostRoom(callbacks) : joinRoom(requested, mode === "watch", callbacks);
}
function phaseTag() {
  return { round: current?.round, phase: current?.phase };
}
function send(action: object) {
  if (!current || me < 0) return;
  const tagged = { ...phaseTag(), ...action };
  if (host) host.action(me, tagged);
  else room?.send(tagged);
}
function receive(state: Snapshot) {
  current = state;
  const key = [
    state.phase,
    state.round,
    state.mode,
    state.phase === "lobby" || state.phase === "result"
      ? state.seats.join("") + ":" + state.watchers
      : "",
  ].join("/");
  if (screen !== key) {
    screen = key;
    lastMessage = "";
    until = 0;
    lastSeconds = 0;
    lastEvent = 0;
    lastSent = -1;
    if (state.phase === "lobby") lobby(state);
    else if (state.phase === "result") results(state);
    else if (state.phase === "atlas" || state.phase === "travel") mapPage(state);
    else playPage(state);
  }
}
function lobby(s: Snapshot) {
  page(`<main class="paper"><h1>Room <strong id="roomCode">${esc(code)}</strong></h1>
    <p>Share these four letters. Friends can Join or Watch. CPU couriers fill empty seats.</p>
    <div class="grid">${crew.map((name, i) => `<div>${badge(i)} ${name} · ${i === me ? "You" : s.seats.includes(i) ? "Ready" : "CPU"}</div>`).join("")}</div>
    <p>${s.seats.length} of 6 aboard · ${s.watchers} watching · ${routes[s.route]} · ${s.length} races</p>
    <div class="row">${host ? press("start", "Start journey", "primary") : "<p>Waiting for the host</p>"}${controls()}</div></main>`);
  click("start", () => host?.begin());
}
function shell(title: string, objective: string, panel: string) {
  page(`<main class="game">
    <header><strong>${esc(title)}</strong><span id="objective">${esc(objective)}</span><time id="clock"></time>${controls()}</header>
    <section class="stage">${canvas()}</section>
    <aside class="console">${panel}<p id="status" class="status" role="status"></p></aside>
    </main>`);
}
function aimOnCanvas(fn: (x: number, y: number) => void) {
  const node = drawing!.canvas;
  function point(e: PointerEvent) {
    const rect = node.getBoundingClientRect();
    const scale = Math.min(rect.width / 1000, rect.height / 500);
    fn(
      (e.clientX - rect.left - rect.width / 2) / scale + 500,
      (e.clientY - rect.top - rect.height / 2) / scale + 250,
    );
  }
  node.onpointerdown = (e) => {
    node.setPointerCapture(e.pointerId);
    point(e);
  };
  node.onpointermove = (e) => {
    if (node.hasPointerCapture(e.pointerId)) point(e);
  };
}
function mapPage(s: Snapshot) {
  const choosing = s.phase === "atlas" && me >= 0;
  const choices = choosing ? options(s, me) : [];
  const row = choices
    .map(([n, cost]) => press("stop" + n, lands[n].split(" ")[0] + " " + cost))
    .join("");
  shell(
    "Atlas · " + (s.round + 1) + "/" + s.length,
    routes[s.route] + " · " + crew[s.maker] + " makes · " + player() + (code ? " · " + code : ""),
    choosing
      ? `<div class="row pad">${row}</div><div class="row press"><span id="fare"></span>${press("go", "Lock")}</div>`
      : `<div class="row"><strong>${s.phase === "travel" ? lands[s.atlas[s.maker].order] : "Orders open"}</strong></div><div class="row">${systems[s.route]}</div>`,
  );
  if (!choosing) return;
  for (const [n] of choices) click("stop" + n, () => send({ order: n }));
  click("go", () => send({ lock: true }));
  aimOnCanvas((x, y) => {
    const i = maps[s.route].findIndex(([xx, yy]) => Math.abs(xx - x) < 92 && Math.abs(yy - y) < 80);
    if (choices.some(([n]) => n === i)) send({ order: i });
    else display("Choose a connected stop with enough Fare");
  });
}
function drawMap(s: Snapshot, t: number) {
  atlas(drawing!, s, me, t);
  const p = s.atlas[me];
  if (s.phase === "travel") {
    text(
      "status",
      p ? lands[p.at] + " · " + p.note + " · " + p.fare + " Fare left" : "The crew arrives",
    );
  } else if (p) {
    for (const [n] of options(s, me)) {
      const btn = button("stop" + n);
      if (btn) {
        btn.classList.toggle("primary", n === p.order);
        btn.disabled = p.locked;
      }
    }
    button("go").disabled = p.locked;
    text("go", p.locked ? "Locked" : "Lock");
    text("fare", p.fare + " Fare · " + (s.maker === me ? "Pick the race" : "Scout"));
    const competing = s.atlas.filter((q) => q.order === p.order).length;
    text(
      "status",
      t * 1000 < until
        ? note
        : lands[p.order] +
            " · " +
            (competing > 1 ? competing + " split the load · tiny crate" : supplies[p.order]) +
            " · " +
            forecast(s.route, s.round),
    );
  } else text("status", crew[s.maker] + " is choosing the route");
}
function playPage(s: Snapshot) {
  const making = s.phase === "make",
    ready = s.phase === "ready";
  const build = making && me === s.maker;
  const mode = s.mode;
  if (making) {
    draft = pinned[0] ?? s.atlas[me]?.supply ?? "";
    if (!draft)
      draft =
        specials[s.course!.land] === "sleepy magnetic heron"
          ? "noisy floating drum"
          : specials[s.course!.land];
    aimX = 373;
    aimY = 160;
    facing = 1;
    follow = true;
  }
  if (s.phase === "run") cue("go");
  selected = undefined;
  const title = making ? "Make" : ready ? "Ready" : "Run";
  const padButtons = [
    ["1", "◀"],
    ["2", "▶"],
    ["4", "Jump"],
    ["32", "Grab"],
    ["16", "Use"],
    ["8", "↓"],
  ]
    .map(([value, label]) => `<button data-mask="${value}">${label}</button>`)
    .join("");
  const toolbar =
    me < 0
      ? ""
      : `<div class="row pad">${padButtons}</div>
    <div class="row press">
      <button id="ideas" title="Cycle ideas" aria-label="Next phrase">⋯</button>
      <input id="draft" aria-label="Print a word" autocomplete="off" placeholder="Type a word" maxlength="64" spellcheck="false">
      <button id="turn" title="Reverse facing">↔</button>
      ${press("print", "Print", "primary")}${press("edit", "Edit")}
      ${build ? press("undo", "Undo") + press("go", "Run") : ""}
    </div>`;
  const extra =
    mode === "Studio" ? press("save", "Save") + (making ? press("wood", "Pin") : "") : "";
  const rewind =
    mode !== "Journey" ? press("rewind", "Rewind") : build ? press("rewind", "Retry") : "";
  shell(
    title,
    mode === "Fieldbook"
      ? tasks[s.course!.variant] + " · " + commission(s.course!.land, s.course!.variant).brief
      : player() + " · " + tasks[s.course!.variant] + " · " + crew[s.maker] + " makes",
    toolbar,
  );
  if (extra || rewind) button("mute").insertAdjacentHTML("beforebegin", extra + rewind);
  click("save", () => display(library.save(current!.course!)));
  click("rewind", () => {
    if (!making) return startLocal(mode, current!.course!);
    send({ reset: true });
    display("Route reset");
  });
  click("wood", () => send({ wood: true }));
  click("go", () => send({ ready: true }));
  click("undo", () => send({ undo: true }));
  if (me < 0) return;
  document.querySelectorAll<HTMLButtonElement>("[data-mask]").forEach((btn) => {
    const bit = Number(btn.dataset.mask);
    btn.onpointerdown = (e) => {
      e.preventDefault();
      input("draft").blur();
      btn.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, bit);
      transmit();
    };
    btn.onlostpointercapture =
      btn.onpointercancel =
      btn.onpointerup =
        (e) => {
          touches.delete(e.pointerId);
          transmit();
        };
  });
  const box = input("draft");
  box.value = draft;
  box.oninput = () => {
    draft = box.value;
    until = 0;
  };
  box.onfocus = clearKeys;
  box.onkeydown = (e) => {
    if (e.key === "Escape") {
      box.blur();
      e.preventDefault();
    }
    if (e.key === "Enter") {
      e.preventDefault();
      button("print").click();
      box.blur();
    }
  };
  pad = controller(document.querySelector(".stage")!, box);
  click("ideas", () => cycle(1));
  click("turn", () => {
    facing *= -1;
    until = 0;
  });
  click("print", () => stamp(false));
  click("edit", () => stamp(true));
  aimOnCanvas((x, y) => {
    box.blur();
    follow = false;
    until = 0;
    aimX = clamp(x, 12, 988);
    aimY = clamp(y, 20, 315);
    const p = current?.frame?.objects.findLast(
      (p) => Math.abs(p.x - x) <= p.w / 2 + 3 && Math.abs(p.y - y) <= p.h / 2 + 3,
    );
    selected = p?.id;
    if (p)
      display(
        p.word +
          (p.owner >= 0 ? " · P" + (p.owner + 1) + " printed" : "") +
          (p.holder >= 0 ? " · " + crew[p.holder] + " holds" : "") +
          " · " +
          inspect(p.word),
      );
  });
  if (making) display(localWork[s.course!.land], 3400);
}
function cycle(delta: number) {
  if (!current?.course) return;
  const list = [
    ...new Set(
      [
        ...pinned,
        current.atlas[me].supply,
        specials[current.course.land],
        "noisy floating drum",
        "tiny crate",
        "tiny spring",
        "apple",
        "flying log",
        "lamp",
        "heavy basket",
        "magnet",
        "wooden ladder",
        "tray",
        "sled",
      ].filter(Boolean),
    ),
  ];
  draft = list[(Math.max(list.indexOf(draft), 0) + delta + list.length) % list.length];
  input("draft").value = draft;
  until = 0;
  selected = undefined;
}
function targetFor(frame: NonNullable<Snapshot["frame"]>) {
  let target = frame.objects.find((o) => o.id === selected);
  if (!target) {
    let best = Infinity;
    for (const item of frame.objects) {
      if (!["press", "stock"].includes(item.role)) continue;
      const d = Math.hypot(item.x - aimX, item.y - aimY);
      if (d < best) {
        target = item;
        best = d;
      }
    }
  }
  return target;
}
function position(s: Snapshot) {
  const r = s.frame!.runners[me];
  if (s.phase === "run") {
    const direction = r.facing || 1;
    if (follow) {
      aimX = r.x + direction * 117;
      aimY = r.y - 86;
    }
    const dx = aimX - r.x,
      dy = aimY - r.y;
    const factor = Math.min(1, (reach - 3) / Math.hypot(dx, dy));
    aimX = clamp(r.x + dx * factor, 0, 1000);
    aimY = clamp(r.y + dy * factor, 0, 318);
  }
}
function stamp(edit: boolean) {
  const s = current;
  if (!s?.frame || me < 0) return;
  const target = edit ? targetFor(s.frame) : undefined;
  if (edit && !target) {
    display("Tap an object to edit");
    return;
  }
  position(s);
  lastMessage = "";
  send({ x: aimX, y: aimY, facing, phrase: draft.trim(), target: target?.id });
  if (!draft.trim()) display("Type a word first");
  follow = true;
}
let previewWord = "",
  preview: ReturnType<typeof proof> | undefined,
  description = "";
function drawPlay(s: Snapshot, now: number) {
  const frame = s.frame!;
  const build = s.phase === "make";
  const active = me >= 0 && (build ? me === s.maker : s.phase === "run" && !frame.runners[me].done);
  let lens: Lens | undefined;
  const message = s.messages[me];
  if (frame.serial !== lastEvent && frame.event) {
    cue(frame.sound);
    display(frame.event, 1400);
    lastEvent = frame.serial;
  }
  if (message && message !== lastMessage) {
    display(message);
    lastMessage = message;
  }
  if (me >= 0) {
    const count = s.stamps[me];
    text("print", "Print " + count);
    button("print").disabled = !active || count < 1;
    button("edit").disabled = !active || (!build && count < 1);
    text("wood", s.course?.wooden ? "Wood pin" : "Iron pin");
    if (button("undo")) button("undo").disabled = !s.course?.pieces.length;
    if (previewWord !== draft + facing) {
      previewWord = draft + facing;
      try {
        preview = proof(draft, facing);
        description = hint(preview);
      } catch {
        preview = undefined;
        description = repair(draft);
      }
    }
    if (active && (count || build)) {
      position(s);
      const target = frame.objects.find((o) => o.id === selected);
      lens = { x: aimX, y: aimY, idea: preview, facing, target };
    }
  }
  field(drawing!, s, me, lens);
  let status = active
    ? "Aim on the field · 1 stamp · " + description
    : build
      ? "Scout the field and draft your answer"
      : localWork[frame.land];
  if (active && selected && frame.objects.some((p) => p.id === selected)) {
    const p = targetFor(frame)!;
    try {
      status =
        p.word +
        " → " +
        hint(proof(draft, facing, proof(p.word))) +
        (build ? " · Free revision" : " · 1 stamp");
    } catch {
      status = repair(draft);
    }
  }
  if (me < 0) status = "Watching · " + crew[s.maker] + " makes · " + localWork[frame.land];
  if (s.phase === "ready") status = "All couriers start together · " + tasks[s.course!.variant];
  if (s.phase === "run" && me >= 0 && !selected)
    status = frame.runners[me].done
      ? "Delivered · Waiting for the crew"
      : frame.runners[me].goal + " · " + (s.stamps[me] ? description : "No stamps left");
  text("status", now < until ? note : status);
}
function results(s: Snapshot) {
  const report = s.history.at(-1)!;
  const personal = s.mode !== "Journey";
  const complete = s.round + 1 >= s.length;
  const lead = Math.max(...s.scores);
  const winners = crew.filter((_, i) => s.scores[i] === lead).join(" & ");
  const evidence = host?.result ?? { facts: [], subjects: [] };
  const satisfied =
    s.mode !== "Fieldbook" || proofReady(report.course.land, report.course.variant, evidence);
  const headline = personal
    ? report.finishes[0] === null
      ? "Missed the post"
      : satisfied
        ? "Paper delivered"
        : "Delivered · Assignment incomplete"
    : complete
      ? "Dawn · " + winners + " won"
      : "Race " + (s.round + 1) + " · " + crew[(s.maker + 1) % 6] + " makes next";
  const rows = crew
    .map((name, i) => {
      const finish = report.finishes[i],
        change = report.points[i];
      return `<tr><th>${badge(i)} ${name} ${i === me ? "· You" : s.seats.includes(i) ? "" : "· CPU"} ${i === s.maker ? "★" : ""}</th><td>${finish === null ? "Miss" : (finish / hz).toFixed(3) + " s"}</td><td>${change > 0 ? "+" : ""}${change}</td><td>${s.scores[i]}</td></tr>`;
    })
    .join("");
  if (s.mode === "Fieldbook")
    library.record(
      report.course,
      report.finishes[0] !== null && satisfied,
      host?.accepted ?? [],
      evidence,
    );
  const history = (s.round + 1) % 6 === 0 ? s.history.slice(-6) : [report];
  const items = history
    .map(
      (r, j) => `<article><canvas id="incident${j}" width="480" height="200"></canvas>
    <h2>${esc(r.story.title)}</h2><p>${esc(r.story.detail)}</p><div class="row">
    ${press("studio" + j, "Open in Studio")}${r.story.phrase ? press("index" + j, "Index") : ""}</div></article>`,
    )
    .join("");
  page(`<main class="paper"><h1>${esc(headline)}</h1>
    ${
      personal
        ? "<p>" +
          esc(tasks[report.course.variant]) +
          " · " +
          lands[report.course.land] +
          "</p>" +
          (
            s.mode === "Fieldbook"
              ? "<p>" +
                (satisfied ? "✓ " : "Still needed · ") +
                esc(commission(report.course.land, report.course.variant).brief) +
                "</p>"
              : ""
          )
        : `<table><thead><tr><th>Courier</th><th>Arrival</th><th>Change</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
    <p>One point per later rival or miss. Ties earn neither courier a point. ★ Maker gets +1 for delivering or −5 for a miss.</p>`
    }
    <div class="row">${host ? press("go", personal ? "Try again" : complete ? "Rematch" : "Next stop", "primary") : "<p>Waiting for the host</p>"}
    ${s.mode === "Studio" ? press("save", "Save") : ""}${controls()}</div>
    <p id="status" class="status" role="status">${room ? "Opening an incident leaves this room." : ""}</p>
    ${history.length === 6 ? "<h2>The morning edition</h2>" : ""}
    <div class="grid">${items}</div></main>`);
  for (const [j, report] of history.entries()) {
    const node = document.querySelector<HTMLCanvasElement>("#incident" + j)!;
    illustrate(node.getContext("2d")!, report.story, report.course.land);
    click("studio" + j, () => feature("Studio", report.course));
    click("index" + j, () => feature("Index", report.course, report.story.phrase));
  }
  click("go", () => {
    host?.next();
  });
  click("save", () => display(library.save(report.course)));
  cue("win");
}
function transmit() {
  if (!current || me < 0) return;
  let mask = gamepadKeys;
  for (const key of userKeys) mask |= masks[key];
  for (const bit of touches.values()) mask |= bit;
  if (mask === lastSent) return;
  if (mask & 4 && !(lastSent & 4)) cue("jump");
  lastSent = mask;
  send({ keys: mask });
}
function clearKeys() {
  userKeys.clear();
  touches.clear();
  gamepadKeys = 0;
  transmit();
}
window.addEventListener("blur", clearKeys);
window.addEventListener("pagehide", () => {
  clearKeys();
  room?.close();
});
window.addEventListener("keydown", (e) => {
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement ||
    e.target instanceof HTMLSelectElement
  )
    return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape") {
    if (input("draft")) input("draft").blur();
    return;
  }
  if (current?.phase === "atlas") {
    if (e.key === "Enter") button("go")?.click();
    return;
  }
  if (!input("draft")) return;
  if (e.key === "Enter") {
    e.preventDefault();
    button("print")?.click();
    return;
  }
  if (e.code === "KeyT") {
    e.preventDefault();
    input("draft").select();
    return;
  }
  if (!masks[e.code]) return;
  e.preventDefault();
  userKeys.add(e.code);
  transmit();
});
window.addEventListener("keyup", (e) => {
  if (userKeys.delete(e.code)) transmit();
});

let priorButtons: boolean[] = [];
function poll() {
  const device = gamepads().find((p) => p?.mapping === "standard");
  if (!device || !document.hasFocus()) {
    if (gamepadKeys) {
      gamepadKeys = 0;
      transmit();
    }
    priorButtons = [];
    return;
  }
  const buttons = device.buttons.map((b) => b.pressed);
  const edge = buttons.map((down, i) => down && !priorButtons[i]);
  priorButtons = buttons;
  const motion = pad?.poll(device.index);
  if (motion && pad) {
    if (writing) {
      if (edge[8] || edge[9]) {
        writing = false;
        pad.close();
        return;
      }
      pad.write(motion);
      return;
    }
    if (edge[3]) {
      writing = true;
      input("draft").select();
      input("draft").blur();
      return;
    }
    if (edge[4] || edge[5]) cycle(edge[4] ? -1 : 1);
    if (edge[7]) button("print")?.click();
    if (edge[9]) button("go")?.click();
    if (edge[1]) button("undo")?.click();
    if (edge[10]) button("edit")?.click();
    if (motion.rx || motion.ry) {
      follow = false;
      aimX = clamp(aimX + motion.rx * 8, 0, 1000);
      aimY = clamp(aimY + motion.ry * 8, 0, 318);
    }
    gamepadKeys =
      (motion.dx < 0 || motion.x < -0.38 ? 1 : 0) |
      (motion.dx > 0 || motion.x > 0.38 ? 2 : 0) |
      (buttons[0] || motion.dy < 0 ? 4 : 0) |
      (motion.dy > 0 ? 8 : 0) |
      (buttons[2] ? 16 : 0) |
      (buttons[6] ? 32 : 0);
    transmit();
    return;
  }
  const controls = Array.from(
    app.querySelectorAll<HTMLElement>("button:enabled,input,select"),
  ).filter((e) => e.offsetWidth);
  const active = controls.indexOf(document.activeElement as HTMLElement);
  if (edge[9]) {
    (button("go") ?? button("start") ?? button("solo"))?.click();
    return;
  }
  const delta = edge[13] || edge[15] ? 1 : edge[12] || edge[14] ? -1 : 0;
  if (delta && controls.length) {
    const n = active < 0 ? 0 : (active + delta + controls.length) % controls.length;
    controls[n].focus();
  }
  const pick = controls[active];
  if (pick === input("code") && isHome) {
    const code = input("code");
    if (edge[1]) code.value = code.value.slice(0, -1);
    if (edge[0] && code.value.length < 4) code.value += "A";
    if (edge[4] || edge[5]) {
      const index = (code.value.at(-1) ?? "A").charCodeAt(0) - 65;
      code.value =
        code.value.slice(0, -1) + String.fromCharCode(65 + ((index + (edge[4] ? 25 : 1)) % 26));
    }
    return;
  }
  if (pick instanceof HTMLSelectElement && (edge[4] || edge[5])) {
    pick.selectedIndex = (pick.selectedIndex + (edge[4] ? -1 : 1) + pick.length) % pick.length;
    pick.dispatchEvent(new Event("change"));
  }
  if (edge[0]) pick?.click();
}
function pump() {
  const now = performance.now();
  if (!host) {
    previousTick = now;
    return;
  }
  accumulator += Math.min(1.5, (now - previousTick) / 1000);
  previousTick = now;
  const phase = host.state.phase;
  while (accumulator >= 1 / hz) {
    host.advance();
    accumulator -= 1 / hz;
  }
  const s = host.snapshot();
  receive(s);
  if (
    room &&
    (s.phase !== phase || now - lastPacket >= (s.phase === "run" || s.phase === "make" ? 62 : 220))
  ) {
    lastPacket = now;
    room.broadcast(s);
  }
}
function render(now: number) {
  poll();
  if (isHome && drawing) opening(drawing, (now - started) / 1000, log);
  else if (current && drawing) {
    if (current.phase === "atlas" || current.phase === "travel") drawMap(current, now / 1000);
    else if (current.frame && current.phase !== "result") {
      transmit();
      drawPlay(current, now);
    }
    if (current.seconds !== lastSeconds) {
      lastSeconds = current.seconds;
      text("clock", current.seconds ? current.seconds + "s" : "");
      if (current.seconds && current.seconds <= 3) cue("tick");
    }
  }
  requestAnimationFrame(render);
}
try {
  const data = JSON.parse(localStorage.getItem("press-pins") ?? "[]");
  if (Array.isArray(data))
    pinned = data.filter((n) => typeof n === "string" && n.length <= 64).slice(0, 12);
} catch {}
home();
setInterval(pump, 1000 / 60);
requestAnimationFrame(render);
R.init()
  .then(() => {
    physicsReady = true;
    if (isHome) text("status", "");
  })
  .catch(() => text("status", "The press could not start. Reload this page."));
