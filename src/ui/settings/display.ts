import "./display.css";

// Preserve module initialization order.

import adapter from "virtual:game-product";
import { controlEditor } from "./controlEditor";
import { soundSettings } from "./sound";
import { defaultPreferences, type Preferences, preferences } from "./store";

function paintPasses() {
  const crew = adapter.crew;
  const preview = document.querySelector(".crewPreview");
  if (!crew || !preview) return;
  const images = document.querySelectorAll<HTMLImageElement>("#raceRoom .passes img");
  const cards = document.querySelectorAll<HTMLElement>("#standings article");
  const passes = crew.names.map((_, seat) => {
    const image = new Image();
    image.alt = "";
    image.src = crew.portrait(seat);
    if (images[seat]) images[seat].src = image.src;
    cards[seat]?.style.setProperty("--pass", `url(${image.src})`);
    return image;
  });
  preview.replaceChildren(...passes);
}

export function applyDisplaySettings() {
  const root = document.documentElement;
  const { textSize, contrast, reducedMotion, presentation } = preferences.effective;
  root.style.setProperty("--menu-scale", String(textSize / 100));
  root.toggleAttribute("data-high-contrast", contrast);
  root.toggleAttribute("data-reduced-motion", reducedMotion);
  if (root.dataset.presentation !== presentation || document.querySelector(".crewPreview:empty")) {
    root.dataset.presentation = presentation;
    paintPasses();
  }
}

// One pair per page, independent of how many times Settings opens.
for (const query of ["(prefers-reduced-motion: reduce)", "(prefers-contrast: more)"]) {
  matchMedia(query).addEventListener("change", applyDisplaySettings);
}

function choice(select: HTMLSelectElement) {
  return select.value === "system" ? "system" : select.value === "true";
}

export function openDisplaySettings(trigger: HTMLElement) {
  if (document.getElementById("displaySettings")) return;
  // Both sites use the shared crew. Lock the choice once admission starts.
  const canChoose =
    !!adapter.crew && !document.querySelector("#raceRoom form[hidden], main.race-active");
  function displayFields({ textSize, contrast, reducedMotion, presentation }: Preferences) {
    return { textSize, contrast, reducedMotion, ...(canChoose && { presentation }) };
  }
  const initial = displayFields(preferences.draft);
  const dialog = document.createElement("dialog");
  dialog.id = "displaySettings";
  dialog.setAttribute("aria-labelledby", "displayTitle");
  dialog.setAttribute("aria-describedby", "displayNote displayStatus");
  dialog.onkeydown = (event) => event.stopPropagation();
  const options = `<option value="system">System</option><option value="true">On</option><option value="false">Off</option>`;
  dialog.innerHTML = `
    <h2 id="displayTitle">Settings <span aria-hidden="true"></span></h2>
    <p id="displayNote">Display on this device</p>
    <p id="displayStatus" role="status"></p>
    <div class="displayEditor">
      <div class="settingFields">
      <label>Menu text size<select name="size" autofocus></select></label>
      ${
        canChoose
          ? `<label>Presentation<select name="presentation">
        <option>GTFM_Party</option><option>Chibinauts</option>
      </select></label>
      <div class="crewPreview" aria-hidden="true"></div>`
          : ""
      }
      <label>High contrast<select name="contrast">${options}</select></label>
      <label>Reduced motion<select name="motion">${options}</select></label>
      <button type="button" class="defaults">Restore defaults</button>
      <fieldset class="controlSettings"></fieldset>
      <fieldset class="soundSettings"></fieldset>
      </div>
      <div class="displayActions">
        <button type="button" class="cancel">Cancel</button>
        <button type="button" class="primary">Apply</button>
      </div>
    </div>

    <button type="button" class="close" hidden>Close</button>
    <dialog aria-labelledby="resetTitle" aria-describedby="resetNote">
      <h2 id="resetTitle">Restore defaults?</h2>
      <p id="resetNote">Preview ${canChoose ? "GTFM_Party with " : ""}100% menu text and follow your system for contrast and motion. Choose Apply to keep these changes.</p>
      <div class="displayActions">
        <button type="button" class="back" autofocus>Back</button>
        <button type="button" class="primary restore">Restore</button>
      </div>
    </dialog>`;
  function field<T extends HTMLElement>(selector: string) {
    const element = dialog.querySelector<T>(selector);
    if (!element) throw Error(`Missing display control ${selector}`);
    return element;
  }
  const size = field<HTMLSelectElement>("[name=size]");
  const presentation = dialog.querySelector<HTMLSelectElement>("[name=presentation]");
  const contrast = field<HTMLSelectElement>("[name=contrast]");
  const motion = field<HTMLSelectElement>("[name=motion]");
  const reset = field<HTMLDialogElement>("dialog");
  const status = field("#displayStatus");
  const close = field(".close");
  const editor = field(".displayEditor");
  const sound = soundSettings(field(".soundSettings"));
  const apply = field<HTMLButtonElement>(".displayEditor .primary");
  const controls = controlEditor(field(".controlSettings"), apply);
  // Preserve any valid intermediate size saved by another settings surface.
  for (const value of [...new Set([100, 125, 150, initial.textSize])].sort((a, b) => a - b)) {
    size.add(new Option(`${value}%`, String(value)));
  }
  let applied = false;
  function refresh() {
    size.value = String(preferences.draft.textSize);
    if (presentation) presentation.value = preferences.draft.presentation;
    contrast.value = String(preferences.draft.contrast);
    motion.value = String(preferences.draft.reducedMotion);
    // Display reset never grants permission to replace an incompatible save.
    status.textContent = preferences.notice
      ? applied
        ? "Settings could not be saved. Changes apply only for this session."
        : "Saved settings are unavailable. Changes apply only for this session."
      : "";
    applyDisplaySettings();
  }
  editor.onchange = () => {
    preferences.preview({
      ...(presentation && {
        presentation: presentation.value === "Chibinauts" ? "Chibinauts" : "GTFM_Party",
      }),
      textSize: Number(size.value),
      contrast: choice(contrast),
      reducedMotion: choice(motion),
    });
    applyDisplaySettings();
  };
  const note = field("#resetNote");
  const displayNote = note.textContent;
  field(".defaults").onclick = () => {
    reset.dataset.kind = "display";
    note.textContent = displayNote;
    reset.showModal();
  };
  field(".soundReset").onclick = () => {
    reset.dataset.kind = "sound";
    note.textContent =
      "Preview full volume with captions on and mute off. Choose Apply to keep these changes.";
    reset.showModal();
  };
  field(".controlReset").onclick = () => {
    reset.dataset.kind = "controls";
    note.textContent =
      "Preview the original race keys, shortcuts on, left thumb movement and 100% touch size. Choose Apply to keep them.";
    reset.showModal();
  };
  field(".back").onclick = () => reset.close();
  field(".restore").onclick = () => {
    if (reset.dataset.kind === "controls") {
      reset.close();
      controls.restore();
      return;
    }
    if (reset.dataset.kind === "sound") {
      sound.restore();
      reset.close();
      field("[name=master]").focus();
      return;
    }
    preferences.preview(displayFields(defaultPreferences));
    refresh();
    reset.close();
    size.focus();
  };

  apply.onclick = () => {
    sound.dispose();
    // Retain unrelated pending edits, including audio fields the player left untouched.
    const pending = preferences.draft;
    preferences.preview({
      ...preferences.original,
      ...displayFields(pending),
      ...sound.changes,
      ...controls.changes,
    });
    const saved = preferences.apply();
    document.dispatchEvent(new Event("controlSettingsApplied"));
    document.dispatchEvent(new Event("soundSettingsApplied"));
    preferences.preview(pending);
    applied = true;
    if (saved) return dialog.close();
    editor.hidden = true;
    close.hidden = false;
    refresh();
    close.focus();
  };
  close.onclick = field(".cancel").onclick = () => dialog.close();
  dialog.onclose = () => {
    sound.dispose();
    if (!applied) {
      preferences.preview({ ...initial, ...sound.initial, ...controls.initial });
      applyDisplaySettings();
    }
    dialog.remove();
    trigger.focus();
  };
  document.body.append(dialog);
  refresh();
  dialog.showModal();
}
