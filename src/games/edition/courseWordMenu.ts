import { toolNames } from "./raceTools";
import {
  coursePiece,
  describe as parseNoun,
  raceSuggestions,
  rejectedModifier,
  UnknownWord,
} from "./words";

// Load the course dictionary before the menu painter.

import { painter } from "./draw";
import type { Prop } from "./river";

const matchPrompt = "Choose a match or keep typing.";

export function courseWordMenu(
  input: HTMLInputElement,
  list: HTMLElement,
  status: HTMLElement,
  target: () => Prop | undefined,
  crossing?: (name: string) => ReturnType<typeof coursePiece>,
  conflict?: (idea: NonNullable<ReturnType<typeof coursePiece>>, phrase: string) => string,
) {
  let active = -1;
  const options: HTMLButtonElement[] = [];
  function fitSuggestions() {
    if (document.activeElement !== input) return;
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const height = viewport?.height ?? window.innerHeight;
    const field = input.getBoundingClientRect();
    if (field.bottom > top + height) input.scrollIntoView({ block: "end", inline: "nearest" });
    list.style.setProperty("--available", Math.max(48, height - field.height - 12) + "px");
  }
  window.visualViewport?.addEventListener("resize", fitSuggestions);
  function clear() {
    active = -1;
    options.length = 0;
    list.replaceChildren();
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    input.removeAttribute("aria-invalid");
  }
  function ready() {
    const idea = crossing ? crossing(input.value) : coursePiece(input.value, target());
    if (!idea)
      return crossing ? "Press Build to check this phrase." : "Press Enter to check this phrase.";
    const blocked = conflict?.(idea, input.value);
    if (blocked) return blocked;
    return crossing ? `Ready to build ${input.value}.` : `Ready to place ${input.value}.`;
  }
  function choose() {
    const option = options[active];
    if (!option) return;
    input.value = option.value;
    input.setSelectionRange(input.value.length, input.value.length);
    clear();
    status.textContent = target() ? "Press Enter to apply or choose a new position." : ready();
  }
  function highlight(index: number) {
    if (!options.length) return;
    active = (index + options.length) % options.length;
    options.forEach((button, i) => {
      button.setAttribute("aria-selected", String(i === active));
    });
    input.setAttribute("aria-activedescendant", options[active].id);
    options[active].scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function cycle(step: number) {
    if (!options.length) return false;
    highlight(active === -1 && step < 0 ? options.length - 1 : active + step);
    return true;
  }
  function show() {
    clear();
    const prefix = input.value.trim().toLowerCase();
    let names: string[] = [];
    if (crossing && prefix.startsWith("equip")) {
      for (const word of toolNames.keys()) {
        const name = "equip " + word;
        if (!name.startsWith(prefix)) continue;
        if (conflict) {
          const item = crossing(name);
          if (!item || conflict(item, name)) continue;
        }
        names.push(name);
        if (names.length === 8) break;
      }
    } else names = raceSuggestions(input.value, target(), crossing);
    for (const name of names) {
      const index = options.length;
      const option = document.createElement("button");
      option.id = (crossing ? "crossing-" : "") + "suggestion-" + index;
      option.type = "button";
      option.tabIndex = -1;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.textContent = option.value = name;
      const idea = crossing ? crossing(name) : coursePiece(name, target());
      if (idea) {
        const icon = document.createElement("canvas");
        icon.width = icon.height = 72;
        icon.setAttribute("aria-hidden", "true");
        painter(icon.getContext("2d")!).icon(idea);
        option.prepend(icon);
      }
      option.onpointerdown = (e) => e.preventDefault();
      option.onclick = (event) => {
        highlight(index);
        choose();
        // Editing in place still needs Enter to confirm the change.
        if (!target() && event instanceof PointerEvent && event.pointerType === "touch")
          input.blur();
      };
      options.push(option);
      list.append(option);
    }
    list.hidden = !options.length;
    fitSuggestions();
    input.setAttribute("aria-expanded", String(!list.hidden));
  }
  function explain(focus: boolean) {
    if (focus) input.focus();
    show();
    input.setAttribute("aria-invalid", "true");
    try {
      const idea = parseNoun(input.value, target());
      if (crossing && coursePiece(input.value)) {
        const range = rejectedModifier(input.value, idea.word, undefined, crossing);
        if (range) {
          input.setSelectionRange(range.start, range.end);
          status.textContent =
            "Replace “" + input.value.slice(range.start, range.end) + "” or choose a match.";
          return;
        }
        status.textContent =
          "“" +
          input.value.trim() +
          "” needs a different form for your crossing. " +
          (options.length ? "Pick a match or edit it." : "Try a plank, kayak or ladder.");
        return;
      }
      // Preserve the rest of a known phrase if one race-incompatible word can be isolated.
      if (coursePiece(idea.word)) {
        const range = rejectedModifier(input.value, idea.word, target());
        if (range) {
          const { start, end } = range;
          input.setSelectionRange(start, end);
          status.textContent =
            "“" +
            input.value.slice(start, end) +
            "” doesn’t work in this combination. Replace it or choose a match.";
          return;
        }
      }
      status.textContent = coursePiece(idea.word)
        ? "These words don’t work together in the race. Try another modifier."
        : "“" + idea.word + "” isn’t available in this race. Try a boardwalk, apple or kayak.";
    } catch (error) {
      if (error instanceof UnknownWord) {
        input.setSelectionRange(error.start, error.end);
        status.textContent =
          error.message +
          (options.length
            ? " Pick a match or replace the highlighted word."
            : " Replace the highlighted word.");
      } else status.textContent = error instanceof Error ? error.message : "Choose another word.";
    }
  }
  input.addEventListener("input", () => {
    show();
    status.textContent = options.length ? matchPrompt : ready();
  });
  input.addEventListener("blur", (event) => {
    // Tabbing to Build moves focus before the form submits.
    if (
      crossing &&
      event.relatedTarget instanceof HTMLButtonElement &&
      event.relatedTarget.type === "submit" &&
      event.relatedTarget.form === input.form
    )
      choose();
    clear();
  });
  return {
    show,
    clear,
    dismissEmptyPrompt() {
      if (
        document.activeElement !== input &&
        !input.value.trim() &&
        status.textContent === matchPrompt
      )
        status.textContent = "";
    },
    choose,
    cycle,
    explain,
    get open() {
      return !list.hidden;
    },
  };
}
