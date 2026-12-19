import type { Action, Effect, State } from "./types.ts";
import { adjectives, nouns, parse } from "./words.ts";

const effects: Record<Effect, string> = {
  solid: "Blocks runners",
  reset: "Sends runners back to entry",
  slow: "Slows runners",
  slide: "Slides runners",
  jump: "Launches runners",
  clear: "Leaves the floor clear",
};

const limit = 8;
const invalidWord = "Use an object and an optional modifier.";

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const item = document.createElement(tag);
  item.className = className;
  if (text) item.textContent = text;
  return item;
}

function picker(name: string, prompt: string, choices: string[]) {
  const label = element("label", "gtfm-editor-picker", name);
  const select = document.createElement("select");
  select.add(new Option(prompt, ""));
  for (const choice of choices) select.add(new Option(choice, choice));
  label.append(select);
  return { label, select };
}

export function editor(root: HTMLElement, send: (action: Action) => void) {
  const header = element("div", "gtfm-editor-header");
  const heading = element("h2", "gtfm-editor-heading", "Course Builder");
  const count = element("span", "gtfm-editor-count");
  count.setAttribute("aria-label", "Stamp count");
  header.append(heading, count);
  const hint = element("p", "gtfm-editor-hint");
  hint.setAttribute("aria-live", "polite");

  const pickers = element("div", "gtfm-editor-pickers");
  const modifier = picker("Modifier", "None", adjectives);
  const object = picker("Object", "Choose", nouns);
  pickers.append(modifier.label, object.label);

  const form = element("form", "gtfm-editor-form");
  const input = document.createElement("input");
  input.setAttribute("aria-label", "Stamp words");
  input.setAttribute("aria-describedby", "gtfm-editor-preview");
  input.placeholder = "frozen rock";
  input.enterKeyHint = "done";
  input.autocomplete = "off";
  input.autocapitalize = "none";
  input.spellcheck = false;
  input.maxLength = 32;
  const done = element("button", "gtfm-editor-done", "Done");
  done.type = "submit";
  form.append(input, done);
  const preview = element("p", "gtfm-editor-preview");
  preview.id = "gtfm-editor-preview";
  preview.setAttribute("aria-live", "polite");

  const actions = element("div", "gtfm-editor-actions");
  const undo = element("button", "gtfm-editor-undo", "Undo");
  const go = element("button", "gtfm-editor-go", "Go");
  undo.type = "button";
  go.type = "button";
  actions.append(undo, go);
  root.replaceChildren(header, hint, pickers, form, preview, actions);

  let state: State | undefined;
  const word = () => input.value.trim().toLowerCase().replace(/\s+/g, " ");
  const active = () => state?.phase === "build" && state.left > 0;

  function showPreview(message?: string) {
    const phrase = word();
    const effect = parse(phrase);
    const label = message ?? (effect ? effects[effect] : phrase ? invalidWord : "Try frozen rock.");
    if (preview.textContent !== label) preview.textContent = label;
    preview.dataset.invalid = String(Boolean(message || (phrase && !effect)));
    input.setAttribute("aria-invalid", String(Boolean(phrase && !effect)));
  }

  function fromPickers() {
    input.value = [modifier.select.value, object.select.value].filter(Boolean).join(" ");
    showPreview();
  }

  function fromText() {
    const parts = word().split(" ");
    const noun = parts.at(-1) ?? "";
    modifier.select.value = adjectives.includes(parts[0]) ? parts[0] : "";
    object.select.value = nouns.includes(noun) ? noun : "";
    showPreview();
  }

  modifier.select.addEventListener("change", fromPickers);
  object.select.addEventListener("change", fromPickers);
  input.addEventListener("input", fromText);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!active()) return;
    if (parse(word())) input.value = word();
    showPreview();
    input.blur();
  });
  undo.addEventListener("click", () => {
    if (active()) send({ kind: "undo" });
  });
  go.addEventListener("click", () => {
    if (active()) send({ kind: "go" });
  });

  showPreview();

  return {
    update(next: State): void {
      state = next;
      const building = active();
      const hasDoors = next.start >= 0 && next.end >= 0;
      const full = next.stamps.length >= limit;
      const instruction = !building
        ? "Build closed"
        : next.start < 0
          ? "Tap a floor tile for the entry"
          : next.end < 0
            ? "Tap a distant floor tile for the exit"
            : full
              ? "Stamp limit reached"
              : "Choose words, then tap a floor tile";
      if (hint.textContent !== instruction) hint.textContent = instruction;
      const total = `${next.stamps.length} / ${limit}`;
      if (count.textContent !== total) count.textContent = total;
      const canStamp = building && hasDoors && !full;
      if (!canStamp && document.activeElement === input) input.blur();
      input.disabled =
        done.disabled =
        modifier.select.disabled =
        object.select.disabled =
          !canStamp;
      undo.disabled = !building || next.start < 0;
      go.disabled = !building;
    },
    tap(cell: number): void {
      if (!state || !active()) return;
      if (state.start < 0 || state.end < 0) {
        send({ kind: "place", cell, word: "" });
        return;
      }
      if (state.stamps.length >= limit) return;
      const phrase = word();
      if (!parse(phrase)) {
        showPreview(phrase ? invalidWord : "Choose an object or type a word first.");
        return;
      }
      input.blur();
      send({ kind: "place", cell, word: phrase });
    },
  };
}
