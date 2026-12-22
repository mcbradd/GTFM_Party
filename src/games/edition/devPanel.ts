import { isCourseProfile, raceSeconds } from "./terrain";
import { mapSeedControls } from "./mapSeed";

// Zero on the wire means unlimited. Only P1 chooses the match settings.
export type MatchSettings = { building: number; race: number; shareItems: boolean; mapSeed?: number };
export const buildingSeconds = 35;
const maxSeconds = 3600;
export function validSettings(value: unknown): value is MatchSettings {
  const valid = (n: unknown) =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= maxSeconds;
  return (
    !!value &&
    typeof value === "object" &&
    "building" in value &&
    valid(value.building) &&
    "race" in value &&
    valid(value.race) &&
    "shareItems" in value &&
    typeof value.shareItems === "boolean" &&
    (!("mapSeed" in value) || value.mapSeed === undefined || isCourseProfile(value.mapSeed))
  );
}

export function devPanel(dialog: HTMLDialogElement) {
  const panel = document.createElement("details");
  panel.id = "devPanel";
  panel.innerHTML = `<summary>Dev panel <span></span></summary>
    <small>P1 sets these rules for all six players before hosting.</small>
    <div><label for="itemSharing">Items built by racers</label>
    <select id="itemSharing" autocomplete="off">
      <option value="all" selected>All players</option>
      <option value="creator">Creator only</option>
    </select></div>`;
  dialog.querySelector("form")!.after(panel);
  const sharing = panel.querySelector("select")!;
  const summary = panel.querySelector("span")!;
  function timer(name: string, seconds: number) {
    const row = document.createElement("div");
    row.innerHTML = `<label>${name} time <input type="number" required min="1" max="${maxSeconds}" value="${seconds}"> sec</label>
    <label><input type="checkbox" autocomplete="off" role="switch" aria-label="${name} timer"><span></span></label>`;
    panel.append(row);
    const [field, toggle] = row.querySelectorAll("input");
    return (validate = false) => {
      if (!toggle.checked) return 0;
      if (field.validity.valid) return field.valueAsNumber;
      if (validate) {
        panel.open = true;
        field.reportValidity();
      }
      return NaN;
    };
  }
  const building = timer("Building", buildingSeconds);
  const race = timer("Race", raceSeconds);
  const seeds = mapSeedControls(panel);
  function update() {
    const duration = (n: number) => (n ? n + "s" : Number.isNaN(n) ? "Invalid" : "Off");
    summary.textContent =
      building() === 0 && race() === 0
        ? "Timers off"
        : "Build " + duration(building()) + " · Race " + duration(race());
  }
  panel.oninput = update;
  update();
  return {
    show() {
      panel.open = true;
    },
    read(readSeed = true) {
      if (readSeed && !seeds.save()) {
        panel.open = true;
        seeds.save(true);
        return;
      }
      const build = building(true);
      if (Number.isNaN(build)) return;
      const settings = { building: build, race: race(true), shareItems: sharing.value === "all" };
      return validSettings(settings) ? settings : undefined;
    },
    lock(host: boolean) {
      panel.hidden = !host;
      panel.open = false;
      seeds.show(undefined, false, host);
      sharing.disabled = true;
      for (const input of panel.querySelectorAll("input")) input.disabled = true;
    },
  };
}
