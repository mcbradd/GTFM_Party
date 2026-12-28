import { gamepads, controller as letterWheel } from "../../games/edition/controller.ts";
import type { Stamp } from "../../games/edition/maker/edit.ts";
import type { FerryPrint, pinFerry } from "../../games/edition/maker/opening.ts";
import { type FerryView, paintFerry } from "../../games/edition/maker/paint.ts";
import {
  type Activation,
  remainingTools,
  spentReason,
  type ToolUses,
  toolFor,
  toolLabel,
} from "../../games/edition/maker/tools.ts";
import type { Point } from "../../games/edition/matter/solver.ts";
import type { TravelInput } from "../../games/edition/matter/travel.ts";
import { quickPad } from "../input/quickPad.ts";
import { runKeyboard } from "../input/runKeyboard.ts";
import { runAction, runPrompt } from "../settings/controls.ts";
import { preferences } from "../settings/store.ts";
import { floatingStick } from "./floatingStick.ts";
import "./quickRun.css";

type Lift = Point & { id: number; generation: number };
export type QuickRunView = {
  tick: number;
  activation?: Activation;
  uses: ToolUses;
  remaining: number;
  riders: NonNullable<FerryView["riders"]>;
  edits: readonly FerryPrint[];
  finished: boolean;
  spent: number;
  pending: boolean;
  cooldown: number;
  refusal?: string;
  lifts?: readonly Lift[];
  follow?: number;
};
type Options = {
  stage: Awaited<ReturnType<typeof pinFerry>>;
  local: number | null;
  style: FerryView["style"];
  draft?: string;
  submit: (action: Stamp | { lift: number; generation: number }) => void;
};

const reasons: Record<string, string> = {
  claimed: "Spot claimed · Stamp kept",
  occupied: "Occupied · move your aim",
  stale: "Tool moved · aim again",
  owner: "Lift your own tool",
  blocked: "Aim in clear sight",
  range: "Aim within 4.5 m",
  entrance: "Leave the start clear",
  exit: "Leave the exit clear",
  road: "Keep the marked path clear",
  bounds: "Aim inside the course",
  "short warning": "Leave rivals time to move",
  "Try spring": "Try spring",
  busy: "Wait for the last print",
  "Tool already placed": "Tool already placed",
  "Spring already placed": "Spring already placed",
  "Spring already used this match": "Spring already used this match",
  cooldown: "Wait for the stamp to refill",
  exhausted: "All three stamps spent",
  closed: "Race closed",
};
function refusalNotice(reason: string, local: number | null) {
  // Only a confirmed, distinct seat can be named. Old hosts may
  // report the loss without the winning seat.
  const winner = /^claimed:P([1-6])$/.exec(reason)?.[1];
  if (winner && local !== null && Number(winner) !== local + 1)
    return `P${winner} claimed it · Stamp kept`;
  if (reason.endsWith("already used this match")) return reason;
  return Object.hasOwn(reasons, reason) ? reasons[reason] : "Refused · try another spot";
}
const neutral = (): TravelInput => ({ axis: 0, jump: false });
const aimKeys: Record<string, Point> = {
  i: { x: 0, y: 1 },
  j: { x: -1, y: 0 },
  k: { x: 0, y: -1 },
  l: { x: 1, y: 0 },
};

export function quickRun(root: HTMLElement, options: Options) {
  const { local, stage, style } = options;
  const screen = document.createElement("section");
  screen.className = "quickRun";
  screen.innerHTML = `<div class="quickField">
    <canvas role="button" aria-label="Aim a tool" tabindex="0"
      aria-description="Point or use I J K L to aim. Zero follows your racer. Enter to type."></canvas>
    <strong class="quickCount" hidden></strong>
  </div>
  <div class="quickDock">
    <header><b></b><time></time><span class="quickBank"></span><span role="status"></span></header>
    <form>
      <div class="quickMove">
        <button type="button" aria-label="Move left">←</button>
        <button type="button" aria-label="Move right">→</button>
        <button type="button" aria-label="Jump">↑</button>
      </div>
      <input aria-label="Your word" placeholder="Type spring" maxlength="128" autocomplete="off" spellcheck="false"
        aria-description="Use arrows to race. Shift and arrows select text. Escape returns to aim.">
      <button type="submit">Print</button><button type="button" class="quickLift" title="Spend one stamp to remove your tool">Lift</button>
      <small></small>
    </form>
  </div>`;
  root.append(screen);
  function find<T extends HTMLElement>(selector: string) {
    const el = screen.querySelector<T>(selector);
    if (!el) throw Error(selector);
    return el;
  }
  const canvas = find<HTMLCanvasElement>("canvas");
  const form = find<HTMLFormElement>("form");
  const input = find<HTMLInputElement>("input");
  const print = find<HTMLButtonElement>('[type="submit"]');
  const lift = find<HTMLButtonElement>(".quickLift");
  const count = find(".quickCount"),
    status = find('[role="status"]'),
    hints = find("small");
  const timer = find("time"),
    bank = find(".quickBank"),
    player = find("b");
  const moves = Array.from(screen.querySelectorAll<HTMLButtonElement>(".quickMove button"));
  input.value = local === null ? "" : (options.draft ?? "");
  if (local === null) {
    form.remove();
    bank.hidden = true;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Pin Ferry");
    canvas.removeAttribute("aria-description");
    canvas.tabIndex = -1;
  }
  const keys = runKeyboard();
  const pad = quickPad();
  const wheel = local === null ? undefined : letterWheel(find(".quickField"), input);
  let writing = false;
  let showPad = false;
  function clearPad() {
    pad.reset();
    showPad = writing = false;
    wheel?.close();
  }
  const touch = local !== null && navigator.maxTouchPoints > 0;
  const { mirrored, scale } = preferences.original.touchLayout;
  const typingKeys = new Map<number, { button: HTMLButtonElement; draft: string }>();
  const held = new Map<number, { bit: number; sampled: boolean }>();
  let taps = 0;
  let page: QuickRunView | undefined;
  let camera: ReturnType<typeof paintFerry> | undefined;
  let pinned: Point | undefined;
  let composing = false;
  let sent = false;
  let disposed = false;
  let notice = "";
  const playable = () =>
    !disposed && local !== null && !!page && !page.finished && !page.remaining && page.tick < 2400;
  const stick = touch
    ? floatingStick(canvas, mirrored, playable, (x, y) => {
        if (camera) aim(camera.unproject({ x, y }));
      })
    : undefined;
  const busy = () =>
    !playable() ||
    !!page?.activation ||
    !!page?.pending ||
    sent ||
    !!page?.cooldown ||
    (page?.spent ?? 0) >= 3;
  let press: Lift | undefined;
  function reset() {
    clearPad();
    keys.clear();
    held.clear();
    typingKeys.clear();
    stick?.reset();
    taps = 0;
    press = undefined;
  }
  function target(): Point {
    if (pinned) return pinned;
    const rider = page?.riders[local ?? 0] ?? stage.from;
    const direction =
      (rider.y > 11 && rider.y < 17 && rider.x < 57) || rider.x > stage.width - 4 ? -1 : 1;
    return { x: rider.x + direction * 3.5, y: rider.y + 0.9 };
  }
  function selected() {
    const aim = target();
    return page?.lifts?.find((p) => Math.abs(p.x - aim.x) < 1 && Math.abs(p.y - aim.y) < 0.55);
  }
  function draw() {
    if (disposed || !page || !canvas.clientWidth || !canvas.clientHeight) return;
    camera = paintFerry(canvas, {
      stage,
      style,
      local: local ?? page.follow ?? 0,
      edits: page.edits,
      run: true,
      riders: page.riders,
      seconds: page.tick / 60,
      aim: playable() ? target() : undefined,
    });
  }
  const size = new ResizeObserver(draw);
  size.observe(canvas);
  function refresh() {
    if (!page || disposed) return;
    const { remaining, tick, finished, spent, pending, cooldown } = page;
    const who = local === null ? "Watch" : `P${local + 1}`;
    if (player.textContent !== who) player.textContent = who;
    count.hidden = !remaining;
    if (remaining) count.textContent = `Ready · ${(remaining / 60).toFixed(1)}`;
    const time = `${Math.max(0, Math.ceil((2400 - tick) / 60))}s`;
    if (timer.textContent !== time) timer.textContent = time;
    const balance = page.activation
      ? `P${page.activation.seat + 1} used ${page.activation.tool}`
      : `${3 - spent}/3 stamps`;
    if (bank.textContent !== balance) bank.textContent = balance;
    input.placeholder = "Type " + (remainingTools(page.uses)[0] ?? "tool");
    input.disabled = !!page.activation || finished || tick >= 2400;
    print.disabled = busy() || page.edits.length > 0;
    lift.disabled = busy() || !selected();
    for (const button of moves) button.disabled = !playable();
    const placed = toolFor(page.edits[0]?.stamp.phrase);
    const msg = finished
      ? "Finished"
      : tick >= 2400
        ? "Time up"
        : remaining
          ? placed
            ? "Land on " + placed + " first"
            : "Start together"
          : page.activation
            ? "Spent · Follow the arrows"
            : local === null
              ? "Follow the flag"
              : pending || sent
                ? "Pending"
                : cooldown
                  ? `Accepted · ${(cooldown / 60).toFixed(1)}s`
                  : notice ||
                    (placed ? "Jump onto " + toolLabel(placed) : "") ||
                    (touch
                      ? `Drag ${mirrored ? "right" : "left"} side · Tap to aim`
                      : "Follow the arrows to the flag");
    if (status.textContent !== msg) status.textContent = msg;
    const settings = preferences.original;
    const text = writing
      ? "Aim stick · Match face button · Click left stick to finish"
      : showPad
        ? "A jump · Y type · X print · RB lift · Right stick aim · B follow"
        : document.activeElement === input
          ? "Arrows to race · Shift + arrows select · Esc to aim"
          : `${runPrompt("left", settings)}  ${runPrompt("right", settings)} move · ${runPrompt("jump", settings)} jump · IJKL aim · 0 follow · Enter type`;
    if (hints.textContent !== text) hints.textContent = text;
    draw();
  }
  function aim(point?: Point) {
    if (!playable()) return;
    pinned = point;
    notice = point
      ? touch
        ? "Aim set · Tap ◎ to follow"
        : showPad
          ? "Aim set · B to follow"
          : "Aim set · 0 to follow"
      : "Aim follows you";
    refresh();
  }
  canvas.onclick = (e) => {
    if (!camera || local === null) return;
    if (!e.detail) {
      input.focus();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    aim(camera.unproject({ x: e.clientX - rect.left, y: e.clientY - rect.top }));
  };
  function submit(kind: "print" | "lift") {
    if (busy() || composing || local === null || !page) return;
    if (kind === "print" && page.edits.length) {
      notice = "Tool already placed";
      refresh();
      return;
    }
    const spent = spentReason(input.value, page.uses);
    if (kind === "print" && spent) {
      notice = spent;
      refresh();
      return;
    }
    const rider = page.riders[local];
    const selection = kind === "lift" ? selected() : undefined;
    const point = kind === "lift" ? selection : target();
    if (!point || Math.hypot(point.x - rider.x, point.y - rider.y) > 4.5) {
      notice = point ? reasons.range : "Aim at your own tool";
      refresh();
      return;
    }
    const phrase = input.value.trim();
    if (kind === "print" && !phrase) {
      notice = "Choose an unused tool";
      input.focus({ preventScroll: true });
      refresh();
      return;
    }
    const action = selection
      ? { lift: selection.id, generation: selection.generation }
      : { phrase, x: Math.round(point.x * 1024), y: Math.round(point.y * 1024), turn: 0 };
    // Block duplicate native submit and Enter before the next receipt arrives.
    sent = true;
    refresh();
    options.submit(action);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    submit("print");
  };
  // A held mouse or Space key must never pick up a newer generation
  // at the old location. A fresh click may use the replacement.
  function bindLift() {
    const current = selected();
    press = current && { ...current };
  }
  lift.onpointerdown = (e) => {
    if (!touch || e.pointerType !== "touch") bindLift();
  };
  lift.onkeydown = (e) => {
    if (e.key === " " && !e.repeat) bindLift();
  };
  lift.onclick = (e) => {
    const current = selected();
    const stale =
      (e.detail > 0 || press) &&
      (!press || press.id !== current?.id || press.generation !== current.generation);
    press = undefined;
    if (stale) {
      notice = reasons.stale;
      refresh();
    } else submit("lift");
  };
  input.addEventListener("compositionstart", () => {
    composing = true;
    reset();
  });
  input.addEventListener("compositionend", () => {
    composing = false;
  });
  input.onfocus = refresh;
  input.onblur = () => {
    typingKeys.clear();
    composing = false;
    refresh();
  };
  function keydown(e: KeyboardEvent) {
    if (
      local === null ||
      !page ||
      disposed ||
      composing ||
      e.isComposing ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (e.target instanceof Element && e.target !== document.body && !screen.contains(e.target))
      return;
    const typing = e.target === input;
    if (typing && e.key === "Escape") {
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      return;
    }
    if (e.key === "Enter" || (e.key === " " && e.target instanceof HTMLButtonElement)) {
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (typing) submit("print");
        else input.focus({ preventScroll: true });
      }
      return;
    }
    if (!playable()) return;
    if (typing && (e.shiftKey || !["ArrowLeft", "ArrowRight", "ArrowUp"].includes(e.key))) return;
    const key = e.key.toLowerCase();
    if (!typing && Object.hasOwn(aimKeys, key)) {
      e.preventDefault();
      const step = e.shiftKey ? 0.0625 : 0.25;
      const p = target();
      aim({ x: p.x + aimKeys[key].x * step, y: p.y + aimKeys[key].y * step });
      return;
    }
    if (!typing && key === "0") {
      e.preventDefault();
      aim();
      return;
    }
    const action = runAction(e.key, preferences.original);
    if (action === "grab") {
      e.preventDefault();
      if (!e.repeat) submit("lift");
      return;
    }
    if (action !== "left" && action !== "right" && action !== "jump") return;
    e.preventDefault();
    keys.down(e, preferences.original, true);
  }
  // A tap between samples counts once. A longer press preserves the held
  // mask so that travel can vary jump height without launching on landing.
  moves.forEach((button, index) => {
    const bit = 1 << index;
    button.onpointerdown = (e) => {
      if (!playable() || e.button !== 0) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      held.set(e.pointerId, { bit, sampled: false });
    };
    button.onpointerup = (e) => {
      const press = held.get(e.pointerId);
      if (press && !press.sampled) taps |= bit;
      held.delete(e.pointerId);
    };
    button.onlostpointercapture = button.onpointercancel = (e) => {
      held.delete(e.pointerId);
    };
    button.onclick = (e) => {
      if (!e.detail && playable()) taps |= bit;
    };
  });
  if (touch) {
    screen.classList.add("quickTouch");
    screen.classList.toggle("quickMirrored", mirrored);
    screen.style.setProperty("--touch-size", String(scale));
    input.inputMode = "none";
    input.placeholder = "Word";
    canvas.setAttribute(
      "aria-description",
      `Drag the ${mirrored ? "right" : "left"} side to move. Tap to aim. Use Follow to aim ahead again.`,
    );
    // Only the primary touch gets a native click. Commit on release
    // for either thumb, with capture and draft checks like itemKeyboard.
    screen.addEventListener(
      "touchstart",
      (e) => {
        if (e.target !== input) e.preventDefault();
      },
      { passive: false },
    );
    screen.addEventListener(
      "click",
      (e) => {
        if (e.detail && e.pointerType === "touch" && e.target !== input) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
    function action(button: HTMLButtonElement) {
      button.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "touch" || button.disabled || composing) return;
        for (const key of typingKeys.values()) if (key.button === button) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        if (button === lift) bindLift();
        typingKeys.set(e.pointerId, { button, draft: input.value });
      });
      button.onpointerup = (e) => {
        const key = typingKeys.get(e.pointerId);
        typingKeys.delete(e.pointerId);
        if (
          key?.button !== button ||
          composing ||
          document.elementFromPoint(e.clientX, e.clientY) !== button
        )
          return;
        if (button === print && key.draft !== input.value) return;
        button.click();
      };
      button.onlostpointercapture = button.onpointercancel = (e) => typingKeys.delete(e.pointerId);
    }
    moves[2].textContent = "Jump";
    const follow = document.createElement("button");
    follow.type = "button";
    follow.className = "quickTouchKey quickFollow";
    follow.setAttribute("aria-label", "Follow your racer");
    follow.textContent = "◎";
    follow.onclick = () => aim();
    for (const button of [follow, print, lift]) action(button);
    const keyboard = document.createElement("div");
    keyboard.className = "quickLetters";
    keyboard.setAttribute("role", "group");
    keyboard.setAttribute("aria-label", "Item keyboard");
    screen.append(keyboard);
    function type(key: string) {
      if (input.disabled || composing) return;
      input.focus({ preventScroll: true });
      let start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      if (key === "Backspace" && start === end) start = Math.max(0, start - 1);
      const value = key === "Backspace" ? "" : key === "Space" ? " " : key;
      if (input.value.length + value.length - (end - start) > input.maxLength) return;
      input.setRangeText(value, start, end, "end");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    for (const key of [..."qwertyuiopasdfghjklzxcvbnm-", "Space", "Backspace"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.letter = key;
      button.className = "quickTouchKey";
      button.setAttribute("aria-label", key);
      button.textContent = key === "Backspace" ? "⌫" : key;
      button.onclick = () => type(key);
      action(button);
      keyboard.append(button);
    }
    keyboard.append(follow);
  }
  function padMask() {
    if (
      !wheel ||
      composing ||
      document.hidden ||
      !document.hasFocus() ||
      document.querySelector("dialog[open]")
    ) {
      clearPad();
      return 0;
    }
    const state = wheel.poll();
    if (!state || state.pressed[9]) {
      clearPad();
      return 0;
    }
    if (writing) {
      if (state.pressed[10]) {
        clearPad();
        showPad = true;
        canvas.focus({ preventScroll: true });
      } else wheel.write(state);
      return 0;
    }
    const intent = pad.sample(gamepads(), true);
    if (intent.active) showPad = true;
    if (intent.aim) {
      const at = target();
      aim({ x: at.x + intent.aim.x, y: at.y + intent.aim.y });
    }
    if (!input.disabled && intent.action === "focus") {
      writing = true;
      pad.reset();
      input.focus({ preventScroll: true });
      wheel.write({ ...state, pressed: [] });
      return 0;
    }
    if (intent.action === "follow") aim();
    if (intent.action === "print" || intent.action === "lift") submit(intent.action);
    return intent.mask;
  }
  const controller = new AbortController();
  const { signal } = controller;
  for (const event of ["gamepadconnected", "gamepaddisconnected", "keydown", "pointerdown"])
    window.addEventListener(event, clearPad, { signal, capture: true });
  window.addEventListener("keydown", keydown, { signal });
  window.addEventListener("keyup", (e) => keys.up(e.code), { signal });
  window.addEventListener("blur", reset, { signal });
  window.addEventListener("pagehide", reset, { signal });
  if (touch) window.addEventListener("resize", reset, { signal });
  document.addEventListener("visibilitychange", reset, { signal });
  return {
    draft: () => input.value,
    update(next: QuickRunView) {
      if (disposed) return;
      const was = playable();
      if (next.pending || next.spent !== page?.spent || next.refusal) sent = false;
      if (next.refusal)
        notice =
          next.refusal === "Try spring"
            ? "Try " + remainingTools(next.uses)[0]
            : refusalNotice(next.refusal, local);
      else if (next.spent !== page?.spent && page) notice = "Accepted";
      if (next.activation && writing) {
        clearPad();
        canvas.focus({ preventScroll: true });
      }
      page = { ...next };
      if (was !== playable()) reset();
      refresh();
    },
    sample(): TravelInput {
      if (!playable()) return neutral();
      let mask = keys.sample() | taps | (stick?.sample() ?? 0) | padMask();
      taps = 0;
      for (const press of held.values()) {
        mask |= press.bit;
        press.sampled = true;
      }
      return { axis: Number(!!(mask & 2)) - Number(!!(mask & 1)), jump: !!(mask & 4) };
    },
    dispose() {
      disposed = true;
      reset();
      controller.abort();
      size.disconnect();
      screen.remove();
    },
  };
}
