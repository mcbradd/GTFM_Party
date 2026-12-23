import { soundPlayer } from "../../audio/instruments";
import { defaultPreferences, type Preferences, preferences } from "./store";

const levels = ["master", "music", "effects"] as const;
const toggles = ["mute", "captions"] as const;
function fields({ master, music, effects, mute, captions }: Preferences) {
  return { master, music, effects, mute, captions };
}

export function soundSettings(group: HTMLElement) {
  const initial = fields(preferences.draft);
  const changes: Partial<typeof initial> = {};
  const player = soundPlayer();
  group.innerHTML = `
    <legend>Sound on this device</legend>
    ${levels
      .map(
        (name) => `<label>
      ${name[0].toUpperCase() + name.slice(1)}<span aria-hidden="true"></span>
      <input name="${name}" type="range" min="0" max="100">
    </label>`,
      )
      .join("")}
    <label>Mute<input type="checkbox" name="mute"></label>
    <label>Captions<input type="checkbox" name="captions"></label>
    <div class="displayActions">
      <button type="button" name="musicSample">Try music</button>
      <button type="button" name="effectsSample">Try effects</button>
    </div>
    <p role="status"></p>
    <button type="button" class="defaults soundReset">Restore sound defaults</button>`;
  function field<T extends HTMLElement>(selector: string) {
    const el = group.querySelector<T>(selector);
    if (!el) throw Error(`Missing sound control ${selector}`);
    return el;
  }
  const status = field("p");
  const input = (name: string) => field<HTMLInputElement>(`input[name="${name}"]`);
  let token = 0;
  function refresh() {
    const settings = preferences.draft;
    if (settings.mute || !settings.master) player.close();
    else player.mix(settings);
    for (const name of levels) {
      const control = input(name);
      const value = Math.round(settings[name] * 100);
      control.value = String(value);
      control.setAttribute("aria-valuetext", `${value}%`);
      field(`label:has(input[name="${name}"]) span`).textContent = `${value}%`;
    }
    for (const name of toggles) input(name).checked = settings[name];
    status.textContent = settings.captions ? "Caption preview · Bell rings" : "";
  }
  function edit() {
    token++;
    preferences.preview(changes);
    refresh();
  }
  for (const name of levels) {
    input(name).oninput = () => {
      changes[name] = Number(input(name).value) / 100;
      edit();
    };
  }
  for (const name of toggles) {
    input(name).onchange = () => {
      changes[name] = input(name).checked;
      edit();
    };
  }
  for (const channel of ["music", "effects"] as const) {
    field<HTMLButtonElement>(`[name="${channel}Sample"]`).onclick = async (event) => {
      if (!event.isTrusted) return;
      const current = ++token;
      const settings = preferences.draft;
      const caption = settings.captions
        ? channel === "music"
          ? "Race started"
          : "Bell rings"
        : "";
      status.textContent = caption;
      if (settings.mute || !settings.master || !settings[channel]) {
        status.textContent = ["Muted", caption].filter(Boolean).join(" · ");
        return;
      }
      const enabled = await player.enable(settings);
      if (current !== token) return;
      if (enabled) player.play(channel === "music" ? "start" : "bell");
      else status.textContent = ["Playback unavailable", caption].filter(Boolean).join(" · ");
    };
  }

  function stop() {
    token++;
    player.close();
  }
  function visibility() {
    if (document.hidden) stop();
  }
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", stop);
  refresh();
  return {
    changes,
    initial,
    restore() {
      Object.assign(changes, fields(defaultPreferences));
      edit();
    },
    dispose() {
      stop();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", stop);
    },
  };
}
