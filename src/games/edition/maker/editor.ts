import type { Point } from "../matter/solver.ts";
import type { Stamp } from "./edit.ts";
import { type FerryPrint, ferryPrint, type pinFerry } from "./opening.ts";
import { paintFerry } from "./paint.ts";
import "./editor.css";

type Sheet = {
  springUser?: number;
  maker: number;
  tick: number;
  revision: number;
  edits: readonly FerryPrint[];
  proof: boolean;
  pending: boolean;
  closed: boolean;
};
type Action = Stamp | "go" | "proof" | "undo" | "aim";
type Options = {
  stage: Awaited<ReturnType<typeof pinFerry>>;
  local: number | null;
  style: "GTFM_Party" | "Chibinauts";
  submit: (action: Action) => void;
  draft?: string;
};

const replies: Record<string, string> = {
  entrance: "Leave the entrance clear. Try the upper ledge.",
  exit: "Leave the exit clear. Try the upper ledge.",
  road: "Keep the Post Road clear. Aim above the marked path.",
  occupied: "That spot is taken. Move your spring into open space.",
  bounds: "Aim inside the course.",
  accepted: "Spring set. Land on its coils to launch over the wharf.",
  undone: "Last print removed. One stamp returned.",
  proof: "Proof running. No points count here.",
  aim: "Back at the opening. Check your aim before printing.",
  exhausted: "All six stamps used. Undo a print to try another.",
  late: "That print arrived too late. Your last layout stands.",
  invalid: "Type spring to set a launch pad.",
};

export function ferryEditor(root: HTMLElement, options: Options) {
  const { local, stage, style } = options;
  const inspect = ferryPrint(stage);
  const section = document.createElement("section");
  section.className = "ferryMake";
  section.innerHTML = `<header><h2></h2><span class="ferryBank"></span><time></time></header>
 <canvas role="button" tabindex="0" aria-label="Aim on course" aria-description="Point or use arrow keys. Hold Shift for small adjustments."></canvas>
 <div class="ferryTray">
 <div class="ferryStrip"><strong class="ferryPhase"></strong><span class="ferryLog"></span></div>
 <form><input aria-label="Your word" placeholder="Type spring" maxlength="128" autocomplete="off" spellcheck="false">
 <button type="submit">Print</button><button type="button" class="ferrySpot">Suggested spot</button></form>
 <p role="status"></p>
 <div class="ferryTools"><button type="button" data-op="undo">Undo</button><button type="button" data-op="proof">Proof</button><button type="button" data-op="go">Go</button></div>
 </div>`;
  root.append(section);
  function find<T extends HTMLElement>(selector: string) {
    const el = section.querySelector<T>(selector);
    if (!el) throw Error(selector);
    return el;
  }
  const canvas = find<HTMLCanvasElement>("canvas");
  const input = find<HTMLInputElement>("input");
  input.value = options.draft ?? "";
  const print = find<HTMLButtonElement>('[type="submit"]');
  const spot = find<HTMLButtonElement>(".ferrySpot");
  const tools = find(".ferryTools");
  const undo = find<HTMLButtonElement>('[data-op="undo"]');
  const preview = find<HTMLButtonElement>('[data-op="proof"]');
  const go = find<HTMLButtonElement>('[data-op="go"]');
  const log = find(".ferryLog");
  const bank = find(".ferryBank");
  const who = find("h2");
  const phase = find(".ferryPhase");
  const timer = find("time");
  const status = find('[role="status"]');
  let page: Sheet | undefined;
  let target = { x: stage.suggestedX, y: 25.5 };
  let riders: readonly Point[] | undefined;
  let view: ReturnType<typeof paintFerry> | undefined;
  function draw() {
    if (!page || !canvas.clientWidth || !canvas.clientHeight) return;
    view = paintFerry(canvas, {
      stage,
      local: local ?? page.maker,
      style,
      edits: page.edits,
      aim: page.proof || page.closed || local === null ? undefined : target,
      riders: page.proof ? riders : undefined,
      seconds: page.tick / 60,
    });
  }
  const size = new ResizeObserver(draw);
  size.observe(canvas);
  function stamp(phrase: string, p = target): Stamp {
    return { phrase, x: Math.round(p.x * 1024), y: Math.round(p.y * 1024), turn: 0 };
  }
  function aim(point: Point) {
    if (!page || page.closed) return;
    target = {
      x: Math.max(0, Math.min(stage.width, point.x)),
      y: Math.max(0, Math.min(stage.height, point.y)),
    };
    const hit = page.edits.find(
      ({ body: b }) =>
        Math.abs(b.x - target.x) <= b.width / 2 + 0.25 && Math.abs(b.y - target.y) < 0.6,
    );
    status.textContent = hit
      ? `P${page.maker + 1} · ${hit.stamp.phrase} · Land on top for a high bounce.`
      : `Aim ${target.x.toFixed(2)} m across, ${target.y.toFixed(2)} m up. Jump onto the spring from the side.`;
    draw();
  }
  canvas.onclick = (event) => {
    if (!view) return;
    if (!event.detail) {
      input.focus();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    aim(view.unproject({ x: event.clientX - rect.left, y: event.clientY - rect.top }));
  };
  canvas.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      input.focus();
      return;
    }
    const scale = e.shiftKey ? 0.0625 : 0.25;
    const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
    const dy = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
    if (!dx && !dy) return;
    e.preventDefault();
    aim({ x: target.x + dx * scale, y: target.y + dy * scale });
  };
  spot.onclick = () => {
    if (!page || page.proof || page.pending || page.closed) return;
    for (let i = 0; i < 24; i++) {
      const p = { x: stage.suggestedX - i * 2, y: 25.5 };
      if (typeof inspect(stamp("spring", p), page.edits) !== "string") {
        aim(p);
        input.focus({ preventScroll: true });
        return;
      }
    }
  };
  function send(action: Action) {
    if (!page || page.closed || page.pending || page.maker !== local) return;
    options.submit(action);
  }
  find<HTMLFormElement>("form").onsubmit = (event) => {
    event.preventDefault();
    if (
      !page ||
      page.closed ||
      page.pending ||
      page.proof ||
      page.maker !== local ||
      print.disabled
    )
      return;
    if (!input.value.trim()) {
      status.textContent = replies.invalid;
      input.focus();
      return;
    }
    send(stamp(input.value.trim()));
  };
  undo.onclick = () => send("undo");
  preview.onclick = () => send(page?.proof ? "aim" : "proof");
  go.onclick = () => send("go");
  return {
    draft: () => input.value,
    update(sheet: Sheet, decision?: string, actors?: readonly Point[]) {
      const mine = local === sheet.maker;
      const first = !page || page.maker !== sheet.maker;
      page = sheet;
      riders = actors;
      const busy = sheet.closed || sheet.pending;
      const count = sheet.edits.length;
      const label = `P${sheet.maker + 1}`;
      const title = mine ? "Your turn to make" : `${label} is making`;
      if (who.textContent !== title) who.textContent = title;
      bank.textContent = count ? "Spring placed" : "1 spring";
      timer.textContent = `${Math.max(0, Math.ceil((2160 - sheet.tick) / 60))}s`;
      phase.textContent = sheet.closed
        ? "Ready"
        : sheet.pending
          ? "Pending"
          : sheet.proof
            ? "Proof"
            : "Pin Ferry";
      log.textContent = count
        ? `${label} · ${sheet.edits[count - 1].stamp.phrase} · ${count} placed`
        : "Follow the Post Road to the flag";
      print.hidden = tools.hidden = spot.hidden = !mine;
      input.hidden = local === null;
      input.disabled = sheet.closed || sheet.springUser !== undefined;
      print.disabled = spot.disabled =
        busy || sheet.springUser !== undefined || sheet.proof || count >= 1;
      undo.disabled = busy || !count;
      preview.textContent = sheet.proof ? "Back to start" : "Proof";
      preview.disabled = go.disabled = busy;
      if (first)
        status.textContent = mine
          ? "First landing gets the only spring boost this match. Miss the flag and lose 5 points."
          : local === null
            ? "Watch the maker change the course."
            : "Inspect a print or draft your own word for the race. Only you see your text.";
      if (decision && mine)
        status.textContent = replies[decision] ?? "Try spring on the upper ledge.";
      if (sheet.springUser !== undefined) {
        bank.textContent = "Spring spent";
        status.textContent =
          `P${sheet.springUser + 1} used the spring this match. ` +
          (mine ? "Press Go to race the road." : "Follow the Post Road.");
      }
      if (sheet.closed) status.textContent = "Ready · Everyone starts together.";
      draw();
    },
    dispose() {
      size.disconnect();
      section.remove();
    },
  };
}
