import { phaseTicks } from "../online/admission.ts";
import type { Stamp } from "./edit.ts";
import type { FerryPrint } from "./opening.ts";
import { type Activation, effectHint, toolFor } from "./tools.ts";

type Frame = {
  activation?: Activation;
  spentPrint?: FerryPrint;
  ticks: readonly (number | null)[];
  edits: readonly FerryPrint[];
};
type Idea = Readonly<{
  id: number;
  phase: "make" | "run";
  owner: number;
  phrase: string;
  stamp: Readonly<Stamp>;
  cause: string;
}>;

// Only read the accepted layout from ferryRun. Pin Ferry reserves IDs 10–15
// for Make, then three per runner, including spent slots after Lift.
function ideaFor(
  maker: number,
  { body: { id }, stamp: { phrase, x, y, turn } }: FerryPrint,
  activation?: Activation,
): Idea {
  const tool = toolFor(phrase);
  const hint = tool && tool !== "spring" ? effectHint[tool] + "." : "Land on top to launch upward.";
  return Object.freeze({
    id,
    phase: id < 16 ? "make" : "run",
    owner: id < 16 ? maker : Math.floor((id - 16) / 3),
    phrase,
    stamp: Object.freeze({ phrase, x, y, turn }),
    cause: activation ? "Used by P" + (activation.seat + 1) + ". " + hint : hint,
  });
}

export function quickObserver(viewer: number | null, maker: number) {
  const seat = (n: number) => Number.isInteger(n) && n >= 0 && n < 6;
  if (!seat(maker) || (viewer !== null && !seat(viewer)))
    throw new RangeError("Invalid observer seat");
  let active = false;
  let follow: number | null = null;
  let targets: number[] = [];
  let ideas: Idea[] = [];
  let inspected: Idea | null = null;
  let pinned: Idea | null = null;
  const canPin = () => !!inspected && inspected.owner !== viewer;
  return {
    update({ ticks, edits, activation, spentPrint }: Frame) {
      active =
        ticks.length === 6 &&
        Array.from(ticks).every(
          (t) => t === null || (Number.isInteger(t) && t >= 0 && t < phaseTicks.run),
        ) &&
        (viewer === null || ticks[viewer] !== null);
      targets = active ? ticks.flatMap((tick, seat) => (tick === null ? [seat] : [])) : [];
      if (follow === null || !targets.includes(follow)) follow = targets[0] ?? null;
      ideas = !active
        ? []
        : activation && spentPrint
          ? [ideaFor(maker, spentPrint, activation)]
          : edits.map((edit) => ideaFor(maker, edit));
      inspected = ideas.find((i) => i.id === inspected?.id) ?? null;
    },
    read: () => ({
      active,
      follow,
      canPin: canPin(),
      targets: [...targets],
      ideas: [...ideas],
      inspected,
      pinned,
    }),
    follow(seat: number) {
      if (!targets.includes(seat)) return false;
      follow = seat;
      return true;
    },
    inspect(id: number) {
      inspected = ideas.find((i) => i.id === id) ?? null;
      return !!inspected;
    },
    pin() {
      if (!canPin()) return false;
      pinned = inspected;
      return true;
    },
    recap: () => pinned,
  };
}

function title(idea: Idea) {
  return `P${idea.owner + 1} · ${idea.phase === "make" ? "Make" : "Run"} · ${idea.phrase}`;
}

export function mountObserver(
  root: HTMLElement,
  observer: ReturnType<typeof quickObserver>,
  onFollow: (seat: number) => void,
) {
  const panel = document.createElement("section");
  panel.className = "ferryObserver";
  panel.setAttribute("aria-label", "Watch racers");
  panel.innerHTML = `<label>Follow<select></select></label>
 <label>Inspect<select></select></label>
 <div><button type="button">Pin</button>
 <button type="button">Recall</button></div>
 <p role="status"></p>`;
  root.append(panel);
  const [follow, inspect] = panel.querySelectorAll("select");
  const [pin, recall] = panel.querySelectorAll("button");
  const [status] = panel.querySelectorAll("p");
  let target: number | null = null;
  let recalling = false;
  let disposed = false;
  follow.onchange = () => {
    observer.follow(Number(follow.value));
    refresh();
  };
  inspect.onchange = () => {
    recalling = false;
    observer.inspect(Number(inspect.value));
    refresh();
  };
  pin.onclick = () => {
    observer.pin();
    refresh();
  };
  recall.onclick = () => {
    recalling = true;
    refresh();
  };
  // Leave focus, the native picker and the live region undisturbed between changes.
  function sync(select: HTMLSelectElement, options: [string, string][], value: string) {
    if (
      options.length !== select.length ||
      options.some(
        ([key, text], i) => select.options[i].value !== key || select.options[i].text !== text,
      )
    ) {
      select.replaceChildren(...options.map(([key, text]) => new Option(text, key)));
    }
    if (select.value !== value) select.value = value;
  }
  function refresh() {
    if (disposed) return;
    const { active, targets, follow: seat, inspected, ideas, pinned, canPin } = observer.read();
    panel.toggleAttribute("hidden", !active);
    if (!active) {
      target = null;
      recalling = false;
      return;
    }
    follow.toggleAttribute("disabled", !targets.length);
    sync(
      follow,
      targets.length ? targets.map((i) => [String(i), `P${i + 1}`]) : [["", "Done"]],
      seat === null ? "" : String(seat),
    );
    inspect.toggleAttribute("disabled", !ideas.length);
    sync(
      inspect,
      [
        ["", ideas.length ? "Prints" : "No prints"],
        ...ideas.map((i): [string, string] => [String(i.id), `${title(i)} #${i.id}`]),
      ],
      recalling || !inspected ? "" : String(inspected.id),
    );
    const idea = recalling ? pinned : inspected;
    const saved = !!idea && idea.id === pinned?.id;
    pin.toggleAttribute("disabled", recalling || !canPin || saved);
    recall.toggleAttribute("disabled", !pinned);
    const message = idea
      ? `${saved ? "Pinned · " : ""}${title(idea)} · ${idea.stamp.x / 1024} m across, ${idea.stamp.y / 1024} m up. ${idea.cause}`
      : ideas.length
        ? "Choose a print to see how it works."
        : "Waiting for a print.";
    if (status.textContent !== message) status.textContent = message;
    if (target !== seat) {
      target = seat;
      if (seat !== null) onFollow(seat);
    }
  }
  refresh();
  return {
    refresh,
    dispose() {
      disposed = true;
      follow.onchange = inspect.onchange = pin.onclick = recall.onclick = null;
      panel.remove();
    },
  };
}
