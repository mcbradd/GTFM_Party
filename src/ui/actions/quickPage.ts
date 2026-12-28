import { expeditionPass } from "../../chibinauts/art/index.ts";
import { names, portrait } from "../../games/edition/couriers.ts";
import type { MakeAction } from "../../games/edition/maker/edit.ts";
import { ferryEditor } from "../../games/edition/maker/editor.ts";
import { mountObserver, quickObserver } from "../../games/edition/maker/observer.ts";
import "../../games/edition/maker/observer.css";
import { ferryForMatch, type pinFerry } from "../../games/edition/maker/opening.ts";
import type { QuickView } from "../../games/edition/maker/rotation.ts";
import type { RunAction } from "../../games/edition/maker/stampBank.ts";
import type { TravelInput } from "../../games/edition/matter/travel.ts";
import { quickRun } from "./quickRun.ts";
import "./quickPage.css";

type Options = {
  stage: Awaited<ReturnType<typeof pinFerry>>;
  style: "GTFM_Party" | "Chibinauts";
  local: number | null;
  submit: (action: MakeAction | RunAction) => void;
  rematch: () => void;
  leave: () => void;
};
type Observer = ReturnType<typeof quickObserver>;
type Pins = Map<number, NonNullable<ReturnType<Observer["recap"]>>>;
const label = (seat: number) => `P${seat + 1}`;
const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const score = (n: number) => (n < 0 ? signed(n) : String(n));
const phaseOrder = { make: 0, count: 1, run: 2, result: 3, complete: 4 };
function earlier(next: QuickView, prev: QuickView) {
  return (
    (next.match - prev.match ||
      next.contest - prev.contest ||
      phaseOrder[next.phase] - phaseOrder[prev.phase] ||
      next.tick - prev.tick) < 0
  );
}

// Rows and winners are read from the same ledger the authority validated.
// Keep the selected turn stable during the five-second result countdown.
function scoreboard(root: HTMLElement, state: QuickView, options: Options, pins: Pins) {
  const { local, style } = options;
  const final = state.phase === "complete";
  const ledger = state.ledger;
  const box = document.createElement("section");
  box.className = "quickScores";
  box.innerHTML = `<div class="quickVerdict"><span role="status"></span><time></time></div>
    <h2></h2><p class="quickLeaders"></p>
    <nav><button type="button">Recap</button><label hidden>Turn <select></select></label>
    <button type="button">Rematch</button></nav>
    <p class="quickPin" hidden></p>
    <ol aria-label="Scores"></ol>`;
  root.append(box);
  const [recap, rematch] = box.querySelectorAll("button");
  const [leaders, pin] = box.querySelectorAll("p");
  const [title] = box.querySelectorAll("h2");
  const [verdict] = box.querySelectorAll("span");
  const [clock] = box.querySelectorAll("time");
  const [list] = box.querySelectorAll("ol");
  const [menu] = box.querySelectorAll("label");
  const [select] = box.querySelectorAll("select");
  const portraits = names.map((_, seat) =>
    style === "Chibinauts" ? expeditionPass(seat) : portrait(seat),
  );
  let agreed = false;
  let requested = false;
  if (!final || local !== 0) rematch.remove();
  for (const { maker } of ledger.receipts)
    select.add(new Option(`${maker + 1} · ${label(maker)} made`, String(maker)));
  select.value = String(state.contest);

  function render() {
    const turn = menu.hidden ? state.contest : Number(select.value);
    const receipt = ledger.receipts[turn];
    const rows = ledger.rows[turn];
    const ranking = menu.hidden && final;
    title.textContent = ranking
      ? "Final standings"
      : `Turn ${turn + 1} · ${label(turn)} made Pin Ferry`;
    const winners = ledger.winners.map(label).join(", ");
    leaders.textContent = ranking
      ? agreed
        ? `${winners} ${ledger.winners.length === 1 ? "wins" : "share first"}`
        : "Waiting for room agreement"
      : "Beat a rival for +1. The maker adds 1 for finishing or gets −5 for missing.";
    const idea = pins.get(turn);
    pin.hidden = !idea || ranking;
    if (idea)
      pin.textContent = `Pinned · ${label(idea.owner)} · ${idea.phrase} · ${idea.stamp.x / 1024} m across, ${idea.stamp.y / 1024} m up. ${idea.cause}`;
    const order = rows.map((_, seat) => seat);
    if (ranking) order.sort((a, b) => ledger.ranks[a] - ledger.ranks[b]);
    list.replaceChildren();
    for (const seat of order) {
      const { before, after, beat, makerDelta } = rows[seat];
      const card = document.createElement("li");
      card.dataset.seat = String(seat);
      if (seat === local) card.className = "quickMine";
      const tick = receipt.ticks[seat];
      // A crossing is captured after the named zero-based physical step.
      if (!ranking) card.dataset.finishTick = String(tick ?? "miss");
      const place = ranking
        ? `#${ledger.ranks[seat]}`
        : tick === null
          ? "Missed"
          : `${((tick + 1) / 60).toFixed(2)}s`;
      const detail = ranking
        ? ledger.receipts.map((r) => signed(r.points[seat])).join("  ")
        : `Beat ${beat}${seat === turn ? ` · Maker ${signed(makerDelta)}` : ""}`;
      const sum = ranking
        ? `${score(ledger.totals[seat])} pts`
        : `${score(before)} ${signed(receipt.points[seat])} = ${score(after)}`;
      card.innerHTML = `<img alt=""><strong>${label(seat)} · ${names[seat]}${seat === local ? " · You" : ""}</strong>
        <span>${place}</span><small>${detail}</small><b>${sum}</b>`;
      card.querySelectorAll("img")[0].src = portraits[seat];
      list.append(card);
    }
  }
  recap.onclick = () => {
    menu.hidden = !menu.hidden;
    recap.textContent = menu.hidden ? "Recap" : final ? "Standings" : "Back";
    render();
    if (!menu.hidden) select.focus();
  };
  select.onchange = render;
  rematch.onclick = () => {
    if (!final || !agreed || requested || local !== 0 || !box.isConnected) return;
    requested = true;
    rematch.disabled = true;
    options.rematch();
  };
  render();
  return (view: QuickView, settled: boolean, reply?: string) => {
    if (agreed !== settled) {
      agreed = settled;
      render();
    }
    if (reply && reply !== "pending") requested = false;
    rematch.disabled = !agreed || requested;
    const status = agreed ? "Agreed" : "Provisional";
    if (verdict.textContent !== status) verdict.textContent = status;
    const next = view.ledger.nextMaker;
    clock.textContent = final
      ? local === 0
        ? "Six turns complete"
        : "Waiting for the host"
      : `${next === null ? "Standings" : `${label(next)} makes next`} · ${Math.ceil(view.ledger.remaining / 60)}s`;
  };
}

export function quickPage(root: HTMLElement, options: Options) {
  const { local, style } = options;
  let stage = options.stage;
  const page = document.createElement("section");
  page.className = "quickPage";
  page.innerHTML = `<div class="quickTop"><strong>Quick</strong><span></span>
    <button type="button">Leave</button></div><div class="quickBody"></div>`;
  root.append(page);
  const [body] = page.querySelectorAll<HTMLElement>(".quickBody");
  const [who] = page.querySelectorAll("span");
  const [leave] = page.querySelectorAll("button");
  leave.onclick = options.leave;
  page.addEventListener("keydown", (e) => {
    if (
      e.key === "Enter" &&
      e.repeat &&
      !e.isComposing &&
      (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)
    )
      e.preventDefault();
  });
  const pins: Pins = new Map();
  let view: QuickView | undefined;
  let editor: ReturnType<typeof ferryEditor> | undefined;
  let controls: ReturnType<typeof quickRun> | undefined;
  let observer: Observer | undefined;
  let panel: ReturnType<typeof mountObserver> | undefined;
  let scores: ReturnType<typeof scoreboard> | undefined;
  let draft = "";
  let pending = false;
  let disposed = false;
  let generation = 0;

  function release() {
    generation++;
    if (editor) draft = editor.draft();
    if (controls && !observer) draft = controls.draft();
    const pin = observer?.recap();
    if (pin && view) pins.set(view.contest, pin);
    panel?.dispose();
    controls?.dispose();
    editor?.dispose();
    panel = observer = controls = editor = scores = undefined;
    body.replaceChildren();
    body.scrollTop = 0;
    pending = false;
  }

  function showRun(reply?: string) {
    if (!view?.run || !controls) return;
    const run = view.run;
    const seat = local === null ? undefined : run.seats[local];
    const follow = observer ? (observer.read().follow ?? 0) : (local ?? 0);
    const lifts = run.edits.flatMap(({ body: { id, x, y } }) => {
      const owner = id < 16 ? view?.contest : Math.floor((id - 16) / 3);
      return owner === local ? [{ id, x, y, generation: 1 }] : [];
    });
    controls.update({
      activation: run.activation,
      uses: view.uses,
      tick: run.tick,
      remaining: run.remaining,
      riders: run.riders,
      edits: run.edits,
      spent: seat?.spent ?? 0,
      cooldown: Math.max(0, (seat?.ready ?? 0) - run.tick),
      finished: local !== null && run.finished[local],
      pending: pending || !!seat?.pending,
      refusal: reply === "accepted" ? undefined : reply,
      lifts,
      follow,
    });
    // Mirror only the subject already shown by this camera, in world metres.
    const canvas = body.querySelector("canvas");
    if (canvas) {
      canvas.dataset.x = String(run.riders[follow].x);
      canvas.dataset.y = String(run.riders[follow].y);
    }
  }
  function showMake(reply?: string) {
    if (view)
      editor?.update(
        {
          ...view.sheet,
          consumed: view.proof?.consumed,
          uses: view.uses,
          tick: view.tick,
          pending: pending || view.sheet.pending,
        },
        reply,
        view.proof?.riders,
      );
  }
  // Detached controls can still dispatch a delayed click. Never let the
  // prior page's callback submit against a new phase or contest.
  function submit(generationAtMount: number) {
    return (action: MakeAction | RunAction) => {
      if (
        generationAtMount !== generation ||
        disposed ||
        !view ||
        pending ||
        local === null ||
        observer
      )
        return;
      if (view.phase === "make" && local === view.contest) {
        pending = true;
        showMake();
      } else if (view.phase === "run" && !view.run?.finished[local]) {
        pending = true;
        showRun();
      } else return;
      options.submit(action);
    };
  }
  return {
    update(state: QuickView, reply?: string, settled = false, cover = "") {
      if (disposed || (view && earlier(state, view))) return;
      const fresh = state.match !== view?.match;
      const next = fresh || state.contest !== view?.contest;
      const watching = state.phase === "run" && (local === null || !!state.run?.finished[local]);
      const transition = state.phase !== view?.phase;
      if (
        next ||
        (transition && !(view?.phase === "count" && state.phase === "run")) ||
        watching !== !!observer
      )
        release();
      if (fresh) {
        stage = ferryForMatch(options.stage, state.match);
        pins.clear();
        draft = "";
      }
      // The enclosing room supplies only this seat's correlated receipt.
      // Ordinary snapshots alone cannot release or replace an outstanding action.
      const own = pending && reply !== "pending" ? reply : undefined;
      if (own) pending = false;
      view = state;
      const role = local === null ? "Watch" : `You · ${label(local)}`;
      const title = `${role} · Turn ${state.contest + 1}/6${cover ? ` · CPU P${cover.split(",").join(", P")}` : ""}`;
      if (who.textContent !== title) who.textContent = title;
      if (state.phase === "make") {
        editor ??= ferryEditor(body, { local, stage, style, submit: submit(generation), draft });
        showMake(own);
      } else if (state.phase === "run" || state.phase === "count") {
        controls ??= quickRun(body, {
          local: watching ? null : local,
          stage,
          style,
          submit: submit(generation),
          draft,
        });
        if (watching && state.run) {
          observer ??= quickObserver(local, state.contest);
          observer.update(state.run);
          panel ??= mountObserver(body, observer, () => showRun());
          panel.refresh();
        }
        showRun(own);
      } else {
        scores ??= scoreboard(body, state, options, pins);
        scores(state, settled, reply);
      }
    },
    sample(): TravelInput {
      if (!disposed && view?.phase === "run" && controls && !observer) return controls.sample();
      return { axis: 0, jump: false };
    },
    dispose() {
      disposed = true;
      leave.onclick = null;
      release();
      page.remove();
    },
  };
}
