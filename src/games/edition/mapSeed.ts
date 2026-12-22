import { isCourseProfile, mapSeedCount } from "./terrain";

type SeedPreference = { seed?: number; locked: boolean };
const key = "gtfm.map-seed";
let memory: SeedPreference | undefined;

function read(): SeedPreference {
  if (memory) return memory;
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return {
      seed: isCourseProfile(value?.seed) ? value.seed : undefined,
      locked: value?.locked === true,
    };
  } catch {
    return { locked: false };
  }
}

function write(preference: SeedPreference) {
  try {
    if (preference.seed === undefined && !preference.locked) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(preference));
    memory = undefined;
  } catch {
    memory = preference;
  }
}

// Resolve once on the authority starting a fresh map. A locked Automatic
// preference captures the first generated profile and holds it exactly.
export function takeMapSeed(generated: number) {
  const preference = read();
  if (preference.locked) {
    const seed = preference.seed ?? generated;
    if (preference.seed === undefined) write({ seed, locked: true });
    return seed;
  }
  if (preference.seed !== undefined) write({ locked: false });
  return preference.seed;
}

export function mapSeedControls(container: HTMLElement) {
  const wrapper = document.createElement("div");
  wrapper.className = "map-seed-settings";
  wrapper.innerHTML = `
    <label>Map seed <input type="number" min="0" max="${mapSeedCount - 1}" step="1" placeholder="Automatic" autocomplete="off"></label>
    <label><input type="checkbox"> Lock seed</label>
    <button type="button">Lock current seed</button>`;
  container.append(wrapper);
  const [field, lock] = wrapper.querySelectorAll("input");
  const lockCurrent = wrapper.querySelector("button")!;
  let active: number | undefined;
  let editable = true;

  function save(report = false) {
    if (!editable) return true;
    if (!field.validity.valid) {
      if (report) field.reportValidity();
      return false;
    }
    const seed = field.value === "" ? (lock.checked ? active : undefined) : field.valueAsNumber;
    write({ seed, locked: lock.checked });
    if (lock.checked && seed !== undefined) field.value = String(seed);
    return true;
  }

  function show(profile?: number, allowed = true, visible = allowed) {
    active = profile;
    editable = allowed;
    const preference = read();
    field.value = preference.seed === undefined ? "" : String(preference.seed);
    lock.checked = preference.locked;
    field.disabled = lock.disabled = !allowed;
    wrapper.hidden = !visible;
    lockCurrent.hidden = profile === undefined;
  }

  field.onchange = () => save(true);
  lock.onchange = () => {
    if (!lock.checked) field.value = "";
    save(true);
  };
  lockCurrent.onclick = () => {
    if (!editable || active === undefined) return;
    field.value = String(active);
    lock.checked = true;
    save();
  };
  show();
  return { save, show };
}
