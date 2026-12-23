import {
  bindingNotice,
  type RunAction,
  runAction,
  runActions,
  runKeys,
  runPrompt,
  shortcutKeys,
  withRunKeys,
} from "./controls";
import { defaultPreferences, preferences } from "./store";

const names: Record<RunAction, string> = {
  left: "Move left",
  right: "Move right",
  jump: "Jump",
  drop: "Drop",
  action: "Use",
  grab: "Grab",
  cargo: "Next item",
  device: "Next action",
};

export function controlEditor(group: HTMLElement, apply: HTMLButtonElement) {
  const { bindings, shortcuts, touchLayout } = preferences.draft;
  const initial = { bindings, shortcuts, touchLayout };
  const changes: Partial<typeof initial> = {};
  group.innerHTML = `
    <legend>Controls on this device</legend>
    <p class="controlNotice"></p>
    <label>Movement thumb<select name="thumb">
      <option value="left">Left</option><option value="right">Right</option>
    </select></label>
    <label>Touch size<select name="scale"></select></label>
    <label>Letter and number shortcuts<input type="checkbox" name="shortcuts"></label>
    <label>Race command<select name="command"></select></label>
    <label>Shortcut key<select name="key"></select></label>
    <p class="controlPrompt" role="status"></p>
    <div class="swap" hidden>
      <button type="button">Keep keys</button>
      <button type="button">Swap keys</button>
    </div>
    <button type="button" name="trial">Test keys</button>
    <button type="button" class="defaults controlReset">Restore controls</button>`;
  function field<T extends HTMLElement>(selector: string) {
    const el = group.querySelector<T>(selector);
    if (!el) throw Error(`Missing control ${selector}`);
    return el;
  }
  const select = (name: string) => field<HTMLSelectElement>(`[name=${name}]`);
  const command = select("command");
  const key = select("key");
  const thumb = select("thumb");
  const scale = select("scale");
  const toggle = field<HTMLInputElement>("[name=shortcuts]");
  const trial = field<HTMLButtonElement>("[name=trial]");
  const status = field(".controlPrompt");
  const swap = field(".swap");
  const action = () => command.value as RunAction;
  for (const id of runActions) command.add(new Option(names[id], id));
  for (const k of shortcutKeys) key.add(new Option(k.toUpperCase(), k));
  for (const size of [...new Set([1, 1.25, 1.5, touchLayout.scale])].sort((a, b) => a - b))
    scale.add(new Option(`${Math.round(size * 100)}%`, String(size)));

  function refresh() {
    const draft = preferences.draft;
    field(".controlNotice").textContent = bindingNotice(draft);
    thumb.value = draft.touchLayout.mirrored ? "right" : "left";
    scale.value = String(draft.touchLayout.scale);
    toggle.checked = draft.shortcuts;
    key.value = runKeys(draft)[action()];
    const from = runPrompt(action(), initial);
    const to = runPrompt(action(), draft);
    status.textContent = from === to ? to : `${from} → ${to}`;
    swap.hidden = true;
    apply.disabled = trial.disabled = false;
  }
  function edit(patch: Partial<typeof initial>) {
    if (preferences.preview(patch)) {
      Object.assign(changes, patch);
      refresh();
    } else {
      refresh();
      status.textContent = "Could not change these controls. Previous keys kept.";
    }
  }
  thumb.onchange = scale.onchange = () =>
    edit({ touchLayout: { mirrored: thumb.value === "right", scale: Number(scale.value) } });
  toggle.onchange = () => edit({ shortcuts: toggle.checked });
  command.onchange = refresh;
  function choose(confirm: boolean) {
    const draft = preferences.draft;
    const keys = runKeys(draft);
    const selected = action();
    const other = runActions.find((id) => id !== selected && keys[id] === key.value);
    if (other && !confirm) {
      status.textContent = `${names[other]} uses ${key.value.toUpperCase()}. Swap with ${names[selected]} (${keys[selected].toUpperCase()})?`;
      swap.hidden = false;
      apply.disabled = trial.disabled = true;
      status.scrollIntoView({ block: "nearest" });
      return;
    }
    if (other) keys[other] = keys[selected];
    keys[selected] = key.value;
    edit({ bindings: withRunKeys(draft, keys) });
  }
  key.onchange = () => choose(false);
  field(".swap button:first-child").onclick = () => {
    refresh();
    key.focus();
  };
  field(".swap button:last-child").onclick = () => {
    choose(true);
    key.focus();
  };

  trial.onclick = () => {
    trial.focus();
    status.textContent = "Press a race key to try it here. Tab moves on.";
  };
  trial.onkeydown = (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const match = runAction(event.key, preferences.draft);
    if (!match && event.key.length !== 1) return;
    event.preventDefault();
    if (event.repeat) return;
    status.textContent = match
      ? `${names[match]} · ${runPrompt(match, preferences.draft)}`
      : preferences.draft.shortcuts
        ? "No race command for this key."
        : "Letter and number shortcuts are off.";
  };
  trial.onblur = refresh;
  refresh();
  return {
    changes,
    initial,
    restore() {
      edit({
        bindings: withRunKeys(preferences.draft, runKeys(defaultPreferences)),
        shortcuts: defaultPreferences.shortcuts,
        touchLayout: defaultPreferences.touchLayout,
      });
      command.focus();
    },
  };
}
