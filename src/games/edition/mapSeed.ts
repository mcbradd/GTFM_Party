import { isCourseProfile, mapSeedCount } from "./terrain.ts";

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

export function openingPolicy(replay?: number) {
  if (replay !== undefined) return { policy: "Replay", seed: replay } as const;
  const { seed, locked } = read();
  return {
    policy: locked ? "Locked" : seed === undefined ? "Draw" : "Next",
    seed: seed ?? null,
  } as const;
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

const recentKey = "gtfm.recent-map-seeds";
const historyLength = 12;
function recentSelections(): number[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(recentKey) ?? "[]");
    if (Array.isArray(saved)) return saved.slice(-historyLength).filter(isCourseProfile);
  } catch {
    // Storage may be disabled for this tab.
  }
  return [];
}
const recent = recentSelections();

function drawMapSeed(current?: number) {
  // Drop the incomplete final range before taking a remainder. Bound the
  // work even if a faulty entropy source returns identical words forever.
  const limit = 2 ** 32 - (2 ** 32 % mapSeedCount);
  const values = crypto.getRandomValues(new Uint32Array(8));
  for (const value of values) {
    const seed = value % mapSeedCount;
    if (value < limit && seed !== current && !recent.includes(seed)) return seed;
  }
  let seed = values[0] % mapSeedCount;
  while (seed === current || recent.includes(seed)) seed = (seed + 1) % mapSeedCount;
  return seed;
}

// Only the authority selects a new map. Opening a saved course preserves
// pending preferences. Atlas is an explicit alternative to Automatic.
export function takeMapSeed({
  replay,
  route,
  opening,
}: {
  replay?: number;
  route?: number;
  opening?: ReturnType<typeof openingPolicy>;
} = {}) {
  const preference = read();
  // Never consume a different tab's later draft or replace an advertised opening.
  const current = openingPolicy(replay);
  const changed = opening && (opening.seed !== current.seed || opening.policy !== current.policy);
  const seed = replay ?? (opening ? opening.seed : preference.seed) ?? route ?? drawMapSeed();
  return remember(seed, replay === undefined && !changed ? preference : undefined);
}

// Network rooms keep the advertised policy. Solo and Demo allow changes
// during review. Reading the preview must never consume a second draw,
// overwrite a Demo restart draft or change the course being inspected.
export function planNextMap(network?: SeedPreference) {
  let random: number | undefined;
  function select(preference: SeedPreference) {
    if (preference.locked && preference.seed !== undefined) return preference.seed;
    random ??= drawMapSeed(network?.seed);
    return random;
  }
  return {
    preview: () => select(network ?? read()),
    take() {
      const preference = network ?? read();
      return remember(select(preference), network ? undefined : preference);
    },
  };
}

function remember(seed: number, preference?: SeedPreference) {
  if (preference) {
    if (preference.locked && preference.seed === undefined) write({ seed, locked: true });
    else if (!preference.locked && preference.seed !== undefined) write({ locked: false });
  }
  rememberRaceMap(seed);
  return seed;
}

// Followers may inherit authority. Record only accepted openings and
// advances, never another player's draft or an uncommitted preview.
export function rememberRaceMap(seed: number) {
  if (!isCourseProfile(seed)) return;
  recent.push(seed);
  if (recent.length > historyLength) recent.shift();
  try {
    sessionStorage.setItem(recentKey, JSON.stringify(recent));
  } catch {
    // The in-memory window still spans all rounds and rematches on this page.
  }
}

export function mapSeedControls(container: HTMLElement, onChange?: () => void) {
  const wrapper = document.createElement("div");
  wrapper.className = "map-seed-settings";
  wrapper.innerHTML = `
    <label>Map seed <input type="number" inputmode="numeric" min="0" max="${mapSeedCount - 1}" step="1" placeholder="Automatic" autocomplete="off"></label>
    <label><input type="checkbox"> Lock seed</label>
    <button type="button">Lock current seed</button>`;
  container.append(wrapper);
  const [field, lock] = wrapper.querySelectorAll("input");
  const lockCurrent = wrapper.querySelector("button")!;
  let active: number | undefined;
  let editable = true;
  let shown: SeedPreference;
  let beforeEdit: SeedPreference;

  // Blur and launch both validate again. They must never republish an
  // unchanged field, even if another tab's storage event is still queued.
  function update(preference: SeedPreference) {
    if (preference.seed === shown.seed && preference.locked === shown.locked) return;
    shown = preference;
    write(preference);
    onChange?.();
  }

  function save(report = false) {
    if (!editable) return true;
    if (!field.validity.valid) {
      if (report) field.reportValidity();
      return false;
    }
    const seed = field.value === "" ? undefined : field.valueAsNumber;
    update({ seed, locked: lock.checked });
    return true;
  }

  function show(profile?: number, allowed = true, visible = allowed) {
    active = profile;
    editable = allowed;
    const preference = read();
    shown = beforeEdit = preference;
    field.value = preference.seed === undefined ? "" : String(preference.seed);
    lock.checked = preference.locked;
    field.disabled = lock.disabled = !allowed;
    wrapper.hidden = !visible;
    lockCurrent.hidden = profile === undefined;
  }

  // Reloading a focused number input can skip change entirely. Keep the
  // valid edit immediately, without rewriting the caret or filling a cleared
  // field mid-keystroke. An invalid suffix must not commit a valid prefix.
  field.onfocus = () => {
    beforeEdit = read();
  };
  field.oninput = () => {
    if (!save()) update(beforeEdit);
  };
  field.onchange = () => save(true);
  lock.onchange = () => {
    if (!lock.checked) field.value = "";
    else if (field.value === "" && active !== undefined) field.value = String(active);
    save(true);
  };
  lockCurrent.onclick = () => {
    if (!editable || active === undefined) return;
    field.value = String(active);
    lock.checked = true;
    save();
  };
  // A hidden tab can retain the focused input. Apply newer selections there
  // too, including the lock and the fallback for an invalid edit.
  function refresh() {
    if (editable) {
      show(active);
      onChange?.();
    }
  }
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) refresh();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refresh();
  });
  show();
  return { save, show };
}
