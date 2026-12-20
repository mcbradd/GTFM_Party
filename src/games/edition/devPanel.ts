import { raceSeconds } from "./terrain";

// Zero on the wire means unlimited. Only P1 chooses the match settings.
export type Timers = { building: number; race: number };
export const buildingSeconds = 35;
const maxSeconds = 3600;
export function validTimers(value: unknown): value is Timers {
  const valid = (n: unknown) =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= maxSeconds;
  return (
    !!value &&
    typeof value === "object" &&
    "building" in value &&
    valid(value.building) &&
    "race" in value &&
    valid(value.race)
  );
}

export function devPanel(dialog: HTMLDialogElement) {
  const panel = document.createElement("details");
  panel.id = "devPanel";
  panel.innerHTML = `<summary>Dev panel <span></span></summary>
    <small>P1 sets the timers for all six players before hosting.</small>`;
  dialog.querySelector("form")!.after(panel);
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
    read() {
      const build = building(true);
      if (Number.isNaN(build)) return;
      const settings = { building: build, race: race(true) };
      return validTimers(settings) ? settings : undefined;
    },
    lock(host: boolean) {
      panel.hidden = !host;
      panel.open = false;
      for (const input of panel.querySelectorAll("input")) input.disabled = true;
    },
  };
}
