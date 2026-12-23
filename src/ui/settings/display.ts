import "./display.css";
import { defaultPreferences, type Preferences, preferences } from "./store";

function displayFields({ textSize, contrast, reducedMotion }: Preferences) {
  return { textSize, contrast, reducedMotion };
}

export function applyDisplaySettings() {
  const root = document.documentElement;
  const { textSize, contrast, reducedMotion } = preferences.effective;
  root.style.setProperty("--menu-scale", String(textSize / 100));
  root.toggleAttribute("data-high-contrast", contrast);
  root.toggleAttribute("data-reduced-motion", reducedMotion);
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
  const initial = displayFields(preferences.draft);
  const dialog = document.createElement("dialog");
  dialog.id = "displaySettings";
  dialog.setAttribute("aria-labelledby", "displayTitle");
  dialog.setAttribute("aria-describedby", "displayNote displayStatus");
  dialog.onkeydown = (event) => event.stopPropagation();
  const options = `<option value="system">System</option><option value="true">On</option><option value="false">Off</option>`;
  dialog.innerHTML = `
    <h2 id="displayTitle">Settings <span aria-hidden="true"></span></h2>
    <p id="displayNote">Menu display on this device</p>
    <p id="displayStatus" role="status"></p>
    <div class="displayEditor">
      <label>Menu text size<select name="size" autofocus></select></label>
      <label>High contrast<select name="contrast">${options}</select></label>
      <label>Reduced motion<select name="motion">${options}</select></label>
      <button type="button" class="defaults">Restore defaults</button>
      <div class="displayActions">
        <button type="button" class="cancel">Cancel</button>
        <button type="button" class="primary">Apply</button>
      </div>
    </div>

    <button type="button" class="close" hidden>Close</button>
    <dialog aria-labelledby="resetTitle" aria-describedby="resetNote">
      <h2 id="resetTitle">Restore defaults?</h2>
      <p id="resetNote">Preview 100% menu text and follow your system for contrast and motion. Choose Apply to keep these changes.</p>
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
  const contrast = field<HTMLSelectElement>("[name=contrast]");
  const motion = field<HTMLSelectElement>("[name=motion]");
  const reset = field<HTMLDialogElement>("dialog");
  const status = field("#displayStatus");
  const close = field(".close");
  const editor = field(".displayEditor");
  // Preserve any valid intermediate size saved by another settings surface.
  for (const value of [...new Set([100, 125, 150, initial.textSize])].sort((a, b) => a - b)) {
    size.add(new Option(`${value}%`, String(value)));
  }
  let applied = false;
  function refresh() {
    size.value = String(preferences.draft.textSize);
    contrast.value = String(preferences.draft.contrast);
    motion.value = String(preferences.draft.reducedMotion);
    // Display reset never grants permission to replace an incompatible save.
    status.textContent = preferences.notice
      ? applied
        ? "Settings could not be saved. Changes apply only for this session."
        : "Saved settings are unavailable. Display changes apply only for this session."
      : "";
    applyDisplaySettings();
  }
  editor.onchange = () => {
    preferences.preview({
      textSize: Number(size.value),
      contrast: choice(contrast),
      reducedMotion: choice(motion),
    });
    applyDisplaySettings();
  };
  field(".defaults").onclick = () => reset.showModal();
  field(".back").onclick = () => reset.close();
  field(".restore").onclick = () => {
    preferences.preview(displayFields(defaultPreferences));
    refresh();
    reset.close();
    size.focus();
  };

  field(".displayEditor .primary").onclick = () => {
    // Persist only these three changes, retaining any other pending edits.
    const pending = preferences.draft;
    preferences.preview({ ...preferences.original, ...displayFields(pending) });
    const saved = preferences.apply();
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
    if (!applied) {
      preferences.preview(initial);
      applyDisplaySettings();
    }
    dialog.remove();
    trigger.focus();
  };
  refresh();
  document.body.append(dialog);
  dialog.showModal();
}
