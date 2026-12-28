import { raceScores } from "../core/raceScores.ts";
import { isCourseProfile } from "../games/edition/terrain.ts";
import { roomCode } from "./join.ts";

// C01 presentation snapshots. Transport owns admission, session identity,
// membership and permissions. Never derive the viewer's seat from the payload.
export type QuickSession = Readonly<{
  kind: "session";
  protocol: 1;
  mode: "quick";
  round: number;
  epoch: number;
  seats: readonly number[];
  seed: number;
  style: "GTFM_Party" | "Chibinauts";
}>;
export type QuickReceipt = Readonly<{
  kind: "receipt";
  mode: "quick";
  maker: number;
  ticks: readonly (number | null)[];
  points: readonly number[];
}>;
export type QuickRoom = Readonly<{ session: QuickSession; receipts: readonly QuickReceipt[] }>;
export type MakerAction =
  { action: "host" | "solo" | "back" | "ready" } | { action: "join" | "watch"; code: string };

export function quickCode(raw: string) {
  return roomCode(raw, true);
}

const seats = [0, 1, 2, 3, 4, 5];
function exact(value: unknown, fields: string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).length === fields.length &&
    fields.every((key) => Object.hasOwn(value, key))
  );
}

function session(value: unknown): value is QuickSession {
  if (!exact(value, ["kind", "protocol", "mode", "round", "epoch", "seats", "seed", "style"]))
    return false;
  const roster = value.seats;
  return (
    value.kind === "session" &&
    value.protocol === 1 &&
    value.mode === "quick" &&
    (value.style === "GTFM_Party" || value.style === "Chibinauts") &&
    typeof value.epoch === "number" &&
    Number.isSafeInteger(value.epoch) &&
    value.epoch >= 0 &&
    isCourseProfile(value.seed) &&
    Array.isArray(roster) &&
    roster.length === 6 &&
    seats.every((i) => roster[i] === i)
  );
}

function receipt(value: unknown, maker: number): value is QuickReceipt {
  if (
    !exact(value, ["kind", "mode", "maker", "ticks", "points"]) ||
    value.kind !== "receipt" ||
    value.mode !== "quick" ||
    value.maker !== maker
  )
    return false;
  const { ticks, points } = value;
  if (!Array.isArray(ticks) || ticks.length !== 6 || !Array.isArray(points) || points.length !== 6)
    return false;
  if (
    !seats.every(
      (i) => ticks[i] === null || (Number.isInteger(ticks[i]) && ticks[i] >= 0 && ticks[i] < 2400),
    )
  )
    return false;
  return raceScores(maker, ticks).every((score, i) => points[i] === score);
}

export function quickBriefing(room: unknown, viewer: unknown) {
  if (
    !exact(room, ["session", "receipts"]) ||
    !session(room.session) ||
    !(viewer === null || (typeof viewer === "number" && seats.includes(viewer)))
  )
    return;
  const { receipts, session: current } = room;
  if (
    !Array.isArray(receipts) ||
    receipts.length > 6 ||
    current.round !== Math.min(6, receipts.length + 1)
  )
    return;
  const totals = seats.map(() => 0);
  const history: number[][] = [];
  // Rebuild from the ordered settlements, never add to a previous rendering.
  for (const [turn, row] of receipts.entries()) {
    if (!receipt(row, turn)) return;
    for (const seat of seats) totals[seat] += row.points[seat];
    history.push([...row.points]);
  }
  const nextMaker = history.length === 6 ? null : history.length;
  return {
    epoch: current.epoch,
    seed: current.seed,
    viewer,
    totals,
    history,
    nextMaker,
    ranks: totals.map((total) => 1 + totals.filter((score) => score > total).length),
    canReady: viewer !== null && nextMaker !== null,
  };
}

type Briefing = NonNullable<ReturnType<typeof quickBriefing>>;
const player = (seat: number) => `P${seat + 1}`;
const example = raceScores(0, [10, 10, 20, 2399, null, null]);
const missed = raceScores(
  0,
  seats.map(() => null),
)[0];

// Import makerEntry.css alongside this controller at the eventual route boundary.
export function makerEntry(
  container: HTMLElement,
  options: {
    onAction: (intent: MakerAction) => void;
    invitation?: string;
    unavailable?: HTMLElement;
    portrait?: (seat: number) => string;
  },
) {
  const sheet = document.createElement("div");
  sheet.className = "makerEntry";
  let current: Briefing | undefined;
  let pending = false;
  let disposed = false;
  let code = options.invitation ?? "";

  function find<T extends HTMLElement>(selector: string) {
    const el = sheet.querySelector<T>(selector);
    if (!el) throw Error(`Missing Quick control ${selector}`);
    return el;
  }

  function notice(message: string) {
    if (disposed) return;
    pending = false;
    for (const button of sheet.querySelectorAll<HTMLButtonElement>("button"))
      button.disabled = false;
    const output = find(".makerNotice");
    output.textContent = message;
    if (message) output.scrollIntoView({ block: "nearest" });
  }

  function send(action: MakerAction) {
    if (disposed) return;
    if (action.action !== "back") {
      if (pending) return;
      pending = true;
      for (const button of sheet.querySelectorAll<HTMLButtonElement>("button:not(.makerBack)"))
        button.disabled = true;
      find(".makerNotice").textContent =
        action.action === "ready" ? "Ready · Waiting for the room" : "Opening Quick…";
      if (!sheet.contains(document.activeElement))
        find(".makerBack").focus({ preventScroll: true });
      find(".makerNotice").scrollIntoView({ block: "nearest" });
    }
    options.onAction(action);
  }

  function render(brief?: Briefing) {
    if (disposed) return;
    current = brief;
    pending = false;
    const maker = brief ? brief.nextMaker : 0;
    const local = brief?.viewer;
    const finished = maker === null;
    const leaders = brief ? seats.filter((i) => brief.ranks[i] === 1) : [];
    const hero = finished
      ? `${leaders.map(player).join(", ")} ${leaders.length === 1 ? "wins" : "share first"}`
      : `Next maker · ${player(maker)}`;
    const role =
      local === null ? "Watching" : local === undefined ? hero : `You · ${player(local)}`;
    const turn = finished ? "All six turns complete" : `Turn ${maker + 1} of 6`;
    const cue = finished
      ? "Final standings"
      : !brief
        ? "Pin Ferry · Six turns, six one-use tools."
        : local === null
          ? "Follow all six racers without playing."
          : local === maker
            ? "Your turn to build the challenge."
            : `${local !== undefined && local > maker ? `You make turn ${local + 1}. ` : ""}Draft while ${player(maker)} builds.`;

    sheet.innerHTML = `
      <div class="makerTop"><button type="button" class="makerBack">Back</button>
        <span>Make &amp; Race</span>
        <div class="makerModes"><b>Quick</b>${brief || options.unavailable ? "" : '<a href="?estuary" aria-description="Board trial for six connected players">The Long Estuary</a>'}</div></div>
      <h2 tabindex="-1">${brief ? hero : "Build a challenge, then all six race it"}</h2>
      <div class="makerTurn"><b>${turn}</b><span>${role}</span></div>
      <ol class="makerLine" aria-label="Maker order and standings"></ol>
      <p class="makerCue">${cue}</p>
      <div class="makerBody">
        <div class="makerRules">
          <h3>How to play</h3>
          <p><b>Make · 36 s</b> Pick a tool or type its name. Aim, print, test or undo. Choose Go to start early. The other five can draft privately.</p>
          <p><b>Race · 40 s</b> All six start together. The first landing spends that class for everyone. Each racer has three stamps to place or lift an unused tool.</p>
          <p>After six turns, the highest total wins. Tied leaders share first.</p>
        </div>
        <div class="makerScore">
          <h3>How to score</h3>
          <p>Finish to earn 1 point for each rival who finishes later or misses. Tied racers earn nothing against each other.</p>
          <p>The maker gets <b>+1</b> for finishing or <b>−${Math.abs(missed)} total</b> for missing, even if everyone misses.</p>
          <p class="makerExample">P1 and P2 tie for first. As maker, P1 gets 4 + 1 = ${example[0]}. P2 gets ${example[1]}.</p>
        </div>
      </div>
      <div class="makerChoices"></div>
      <p class="makerNotice" role="status"></p>`;
    const line = find(".makerLine");
    for (const seat of seats) {
      const card = document.createElement("li");
      if (maker === seat) card.setAttribute("aria-current", "step");
      const last = brief?.history.at(-1)?.[seat];
      const result = brief
        ? `<span>#${brief.ranks[seat]} · ${brief.totals[seat]} pts</span>
        ${last === undefined ? "" : `<small>Last ${last > 0 ? "+" : ""}${last}</small>`}`
        : "";
      card.innerHTML = `<b>${player(seat)}${seat === local ? " · You" : ""}</b>${result}`;
      if (options.portrait) {
        const img = new Image();
        img.alt = "";
        img.src = options.portrait(seat);
        card.prepend(img);
      }
      line.append(card);
    }
    find(".makerBack").onclick = () => send({ action: "back" });
    const choices = find(".makerChoices");
    if (!brief && options.unavailable) {
      choices.innerHTML = '<button type="button" class="makerSolo">Solo with five CPUs</button>';
      choices.append(options.unavailable);
      find(".makerSolo").onclick = () => send({ action: "solo" });
    } else if (!brief) {
      choices.innerHTML = `<button type="button" class="makerHost">Host</button>
        <button type="button" class="makerSolo">Solo with five CPUs</button>
        <form><label>Room code<input autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDEF"></label>
        <button type="submit">Join</button><button type="button" class="makerWatch">Watch</button></form>`;
      const input = find<HTMLInputElement>("input");
      input.value = code;
      input.oninput = () => {
        code = input.value;
        input.removeAttribute("aria-invalid");
        if (!pending) notice("");
      };
      function enter(action: "join" | "watch") {
        if (pending) return;
        const normalized = quickCode(input.value);
        if (!normalized) {
          notice("Enter a six-letter Make & Race room code.");
          input.setAttribute("aria-invalid", "true");
          input.focus();
          return;
        }
        send({ action, code: normalized });
      }
      find("form").onsubmit = (event) => {
        event.preventDefault();
        enter("join");
      };
      find(".makerWatch").onclick = () => enter("watch");
      find(".makerHost").onclick = () => send({ action: "host" });
      find(".makerSolo").onclick = () => send({ action: "solo" });
    } else if (brief.canReady) {
      choices.innerHTML = '<button type="button" class="makerReady">Ready</button>';
      find(".makerReady").onclick = () => send({ action: "ready" });
    }
    if (!sheet.isConnected) container.replaceChildren(sheet);
    find("h2").focus({ preventScroll: true });
    sheet.scrollIntoView({ block: "start" });
    if (code) options.unavailable?.scrollIntoView({ block: "nearest" });
  }
  sheet.onkeydown = (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) send({ action: "back" });
    } else if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  };
  render();
  return {
    menu() {
      render();
    },
    notice,
    preview(room: unknown, viewer: number | null) {
      if (disposed) return false;
      const next = quickBriefing(room, viewer);
      if (!next) {
        if (!current) notice("This room cannot open in Quick. Check the Make & Race invitation.");
        return false;
      }
      if (current) {
        const old = current;
        if (
          old.viewer !== viewer ||
          next.epoch < old.epoch ||
          old.history.some((scores, i) => scores.some((score, s) => next.history[i]?.[s] !== score))
        )
          return false;
        if (old.history.length === next.history.length) {
          if (old.seed !== next.seed) return false;
          old.epoch = next.epoch;
          return true;
        }
      }
      render(next);
      return true;
    },
    dispose() {
      disposed = true;
      sheet.remove();
    },
  };
}
