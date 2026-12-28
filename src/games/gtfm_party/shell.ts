import { drawCourse } from "./art.ts";
import { useStrategy } from "./bots.ts";
import { drawCast } from "./cast.ts";
import { editor } from "./editor.ts";
import { maps } from "./maps.ts";
import { act, advance, create } from "./match.ts";
import { panel } from "./panels.ts";
import { host, join } from "./room.ts";
import { cue, silence } from "./sound.ts";
import type { Action, Dir, State } from "./types.ts";
import "./editor.css";
import "./panels.css";

const el = (id: string) => document.getElementById(id) as HTMLElement;
const portrait = () => getComputedStyle(el("rotate")).display !== "none";
const enabled = () => el("sound").getAttribute("aria-pressed") === "true";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const keys = new Map<string, Dir>([
  ["arrowup", -13],
  ["w", -13],
  ["arrowdown", 13],
  ["s", 13],
  ["arrowleft", -1],
  ["a", -1],
  ["arrowright", 1],
  ["d", 1],
]);
let server: Awaited<ReturnType<typeof host>> | undefined;
let client: Awaited<ReturnType<typeof join>> | undefined;
let state: State | undefined,
  seat = -1,
  held: Dir | undefined;
let loop = 0,
  frame = 0,
  notice = 0,
  generation = 0;
let humans = [true, false, false, false, false, false];
let edit: ReturnType<typeof editor> | undefined;
let previous = "",
  placed = 0,
  finished = false;
function home() {
  generation++;
  window.clearInterval(loop);
  cancelAnimationFrame(frame);
  clearTimeout(notice);
  server?.close();
  client?.close();
  server = undefined;
  client = undefined;
  state = undefined;
  edit = undefined;
  previous = "";
  held = undefined;
  seat = -1;
  silence();
  document.getElementById("game")?.remove();
  delete document.body.dataset.phase;
  el("menu").hidden = false;
  el("lobby").hidden = true;
  el("lobby").replaceChildren();
}
function lobby(content: string) {
  el("menu").hidden = true;
  el("lobby").hidden = false;
  el("lobby").innerHTML = `${content}<button id="back">Home</button>`;
  el("back").onclick = home;
}
function problem(reason: string) {
  home();
  lobby(
    '<strong>Room unavailable</strong><div id="problem"></div><small>Check the code or ask the host for a fresh room.</small>',
  );
  el("problem").textContent = reason;
}
function warn(text: string) {
  if (!document.getElementById("notice")) return;
  el("notice").textContent = text;
  clearTimeout(notice);
  notice = window.setTimeout(() => {
    el("notice").textContent = "";
  }, 2100);
  cue("error", enabled());
}
function send(a: Action) {
  if (!state || seat < 0 || portrait()) return;
  if (client) {
    if (a.kind !== "move") {
      const error = act(structuredClone(state), seat, a);
      if (error) {
        warn(error);
        return;
      }
    }
    client.send(a, state);
    return;
  }
  const error = act(state, seat, a);
  if (error && a.kind !== "move") warn(error);
  else render(state);
}
function move(dir: Dir) {
  if (state?.phase !== "race" || portrait() || seat < 0) return;
  held = dir;
  send({ kind: "move", dir });
}
function release() {
  held = undefined;
}
function mountGame() {
  el("menu").hidden = true;
  el("lobby").hidden = true;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<section id="game">
 <div id="bar"><button id="home">Home</button><strong id="status"></strong><span id="timer"></span></div>
 <div id="scores"></div>
 <div id="panel"></div><div id="stage"><canvas id="course" width="1040" height="560" aria-label="GTFM_Party course"></canvas><div id="editor"></div><div id="rail"></div></div>
 <div role="status" id="notice"></div></section>`,
  );
  el("home").onclick = home;
  const canvas = el("course") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  canvas.onclick = (event) => {
    if (!edit || portrait()) return;
    const r = canvas.getBoundingClientRect();
    edit.tap(
      Math.floor(((event.clientX - r.left) * 13) / r.width) +
        13 * Math.floor(((event.clientY - r.top) * 7) / r.height),
    );
  };
  function draw(t: number) {
    if (state && !el("stage").hidden && !portrait()) {
      ctx.clearRect(0, 0, 1040, 560);
      drawCourse(ctx, state);
      if (state.phase === "ready" || state.phase === "race")
        drawCast(ctx, state, seat, t, reduced.matches);
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
function render(s: State) {
  if (!document.getElementById("game")) mountGame();
  state = s;
  const { turn, phase, runners } = s;
  const id = turn + phase;
  const done = !!runners[seat]?.done;
  if (previous && previous !== id) {
    if (phase === "ready") cue("ready", enabled());
    if (phase === "race") cue("go", enabled());
    if (phase === "score") cue("score", enabled());
    if (phase === "final") cue("win", enabled());
  } else if (previous === id) {
    if (phase === "build" && seat === turn && s.stamps.length > placed) cue("place", enabled());
    if (phase === "race" && done && !finished) cue("finish", enabled());
  }
  placed = s.stamps.length;
  finished = done;
  const making = phase === "build" && turn === seat;
  if (previous !== id) {
    previous = id;
    release();
    document.body.dataset.phase = phase;
    el("notice").textContent = "";
    el("editor").replaceChildren();
    edit = undefined;
    el("stage").hidden = ["board", "score", "final"].includes(phase);
    el("panel").hidden = !el("stage").hidden;
    el("editor").hidden = !making;
    el("rail").hidden = making;
    if (el("stage").hidden) panel(el("panel"), s, seat);
    else {
      el("panel").replaceChildren();
      if (making) edit = editor(el("editor"), send);
      const rail = el("rail");
      rail.innerHTML =
        phase === "build"
          ? "<strong>Plan your route</strong>Watch the maker build.<br>Mint entrance → gold exit<br>Fire sends you back."
          : phase === "ready"
            ? "<strong>Get ready!</strong>Find the gold exit."
            : seat < 0
              ? "<strong>CPU race</strong>Watch the six runners."
              : `<strong id="raceLabel">Reach the exit</strong><div id="pad"><button aria-label="Up">↑</button><button aria-label="Left">←</button><button aria-label="Down">↓</button><button aria-label="Right">→</button></div>Arrows or WASD`;
      rail.querySelectorAll("button").forEach((button, i) => {
        button.onpointerdown = (e) => {
          button.setPointerCapture(e.pointerId);
          move(([-13, -1, 13, 1] as Dir[])[i]);
        };
        button.onlostpointercapture = release;
      });
    }
  }
  edit?.update(s);
  el("status").textContent =
    `${turn + 1}/6 · ${maps[turn].name} · ${making ? "You build" : phase === "build" ? `P${turn + 1} builds` : phase.toUpperCase()}`;
  el("timer").textContent = phase === "final" ? "" : `${Math.ceil(s.left / 10)}s`;
  if (document.getElementById("raceLabel"))
    el("raceLabel").textContent = done ? "You made it!" : "Reach the exit";
  const scores = el("scores");
  scores.dataset.totals = s.scores.join(",");
  const html = s.scores
    .map(
      (v, i) =>
        `<span class="${i === seat ? "local" : ""} ${i === turn ? "maker" : ""}">${i + 1} ${seat === i ? "YOU" : s.humans[i] ? "P" : "CPU"} ${v}${runners[i]?.done ? " ✓" : ""}</span>`,
    )
    .join("");
  if (scores.innerHTML !== html) scores.innerHTML = html;
}
function start(count: number) {
  if (portrait()) return;
  seat = count ? 0 : -1;
  if (!server) humans = Array.from({ length: 6 }, (_, i) => i < count);
  server?.start();
  const s = create([...humans]);
  render(s);
  server?.publish(s);
  loop = window.setInterval(() => {
    s.humans = [...humans];
    if (held && !portrait() && seat >= 0 && !s.runners[seat]?.wait)
      act(s, seat, { kind: "move", dir: held });
    advance(s);
    render(s);
    server?.publish(s);
    if (s.phase === "final") clearInterval(loop);
  }, 100);
}
function showCount() {
  const count = document.getElementById("count");
  if (!count) return;
  const n = humans.filter(Boolean).length;
  count.dataset.count = String(n);
  count.textContent = `${n} connected · ${6 - n} CPUs`;
}
async function openRoom() {
  const g = ++generation;
  lobby("<strong>Opening a room…</strong>");
  humans = [true, false, false, false, false, false];
  try {
    const room = await host(
      (next) => {
        if (g === generation) {
          humans = [...next];
          showCount();
        }
      },
      (i, a, t, p) => {
        if (g === generation && state && state.turn === t && state.phase === p && humans[i])
          act(state, i, a);
      },
      (reason) => {
        if (g === generation) problem(reason);
      },
    );
    if (g !== generation) {
      room.close();
      return;
    }
    server = room;
    lobby(
      '<strong>Share this code with friends</strong><div id="code"></div><div id="count"></div><small>Keep this tab active. Closing it ends the room.</small><button id="start">Start</button>',
    );
    el("code").textContent = room.code;
    showCount();
    el("start").onclick = () => start(1);
  } catch (e) {
    if (g === generation) problem(String(e));
  }
}
function enter() {
  lobby(
    '<strong>Enter four letters</strong><input id="letters" aria-label="Room code" maxlength="4" autocomplete="off"><button id="connect">Connect</button>',
  );
  const input = el("letters") as HTMLInputElement;
  input.onkeydown = (e) => {
    if (e.key === "Enter") el("connect").click();
  };
  el("connect").onclick = async () => {
    const code = input.value.toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) {
      input.value = "";
      input.placeholder = "A–Z";
      input.focus();
      return;
    }
    const g = ++generation;
    lobby("<strong>Connecting…</strong>");
    try {
      const room = await join(
        code,
        (s) => {
          if (g !== generation) return;
          render(s);
          if (held && !portrait() && s.phase === "race" && !s.runners[seat]?.wait)
            send({ kind: "move", dir: held });
        },
        (reason) => {
          if (g === generation) problem(reason);
        },
      );
      if (g !== generation) {
        room.close();
        return;
      }
      client = room;
      seat = room.seat;
      if (!state)
        lobby(`<strong>Player ${seat + 1} · ${code}</strong>Waiting for the host to start…`);
    } catch (e) {
      if (g === generation) problem(String(e));
    }
  };
}
export function boot() {
  const id = new URLSearchParams(location.search).get("board");
  const courses = import.meta.glob<string[]>("../../../boards/*.json", {
    eager: true,
    import: "default",
  });
  const rows = courses[`../../../boards/${id}.json`];
  if (id && rows) {
    maps[0] = {
      ...maps[0],
      name: id,
      walls: Array.from(rows.join(""), (tile, i) => (tile === "#" ? i : -1)).filter((i) => i >= 0),
    };
    for (const mode of ["host", "join"]) (el(mode) as HTMLButtonElement).disabled = true;
    el("solo").textContent = "Play board";
  }
  const tactic = new URLSearchParams(location.search).get("tactic");
  const strategies = import.meta.glob<string[]>("../../../tactics/*.json", {
    eager: true,
    import: "default",
  });
  const words = strategies[`../../../tactics/${tactic}.json`];
  if (tactic && words && !rows) {
    for (const mode of ["host", "join"]) (el(mode) as HTMLButtonElement).disabled = true;
    for (const turn of [0, 1] as const) {
      useStrategy(turn, words);
      maps[turn] = { ...maps[turn], name: tactic };
    }
    el("watch").textContent = "Watch bot";
  }
  el("solo").onclick = () => start(1);
  el("watch").onclick = () => start(0);
  el("rules").onclick = () =>
    lobby(`<strong>One circuit • Six makers</strong>
  <div class="guide"><p><b>Build</b> Tap a mint entry, then a gold exit six steps away. Tap to stamp. Keep a plain route open. Each object and modifier class locks for everyone after use.</p>
  <p><b>Race</b> Hold arrows, WASD or the pad to reach gold. Blocks stay put. Ice, springs, mud and fire trigger once. Adjacent fire and water cancel at Go.</p>
  <p><b>Score</b> Finish for +1 per player behind, including misses. Ties give no extra points. Maker gets +1 more for finishing or −5 for missing. Highest total wins.</p></div>`);
  el("host").onclick = openRoom;
  el("join").onclick = enter;
  el("sound").addEventListener("click", () => {
    if (enabled()) cue("ready", true);
    else silence();
  });
  window.addEventListener("keydown", (e) => {
    const dir = keys.get(e.key.toLowerCase());
    if (dir && state?.phase === "race" && !e.repeat) {
      e.preventDefault();
      move(dir);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (keys.get(e.key.toLowerCase()) === held) release();
  });
  for (const event of ["pointerup", "pointercancel", "blur", "resize"])
    window.addEventListener(event, release);
}
