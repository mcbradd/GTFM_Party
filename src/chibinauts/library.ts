import {
  drawCourier,
  drawItem,
  drawMachine,
  drawPlatform,
  drawSky,
  drawStation,
} from "./art/index.ts";
import {
  type Composition,
  commission,
  crew,
  type Evidence,
  type FeatureLibrary,
  lands,
  type Page,
  proofReady,
  tasks,
} from "./edition.ts";
import { footprint, proof } from "./printing.ts";
import { localWork } from "./world.ts";

type Solution = { signature: string; actions: string[]; used: string[] };
type Entry = { version: string; solutions: Solution[] };
const changed = [
  "Pin out",
  "Lift grounded",
  "Bell padded",
  "Counter lowered",
  "Steam diverted",
  "Swarm steered",
  "Metal lifted",
  "Ice cracked",
];
const intact = [
  "Pin retained",
  "Lift free",
  "Bell free",
  "Counter free",
  "Jet straight",
  "Swarm unsteered",
  "Prints safe",
  "Ice intact",
];
function solution(result: Evidence): Solution {
  const actions = result.facts
    .filter((f) => ["shortcut", "held", "altered", "unloaded", "replaced", "roost"].includes(f))
    .sort();
  // Include objects with observed contacts or world effects only. Ignore cosmetic changes and aliases.
  const used = [...new Set(result.applied ?? [])];
  const patterns = used.map((phrase) => {
    try {
      const o = proof(phrase);
      return JSON.stringify([
        o.word,
        o.w,
        o.h,
        o.heavy,
        o.metal,
        o.fixed,
        o.flying,
        o.floating,
        o.magnetic,
        o.noise,
        o.bouncy,
        o.conveyor,
        o.modifiers.includes("padded"),
      ]);
    } catch {
      return phrase;
    }
  });
  return { signature: JSON.stringify([actions, [...new Set(patterns)].sort()]), actions, used };
}
function solutionNote(land: number, s: Solution) {
  const labels = [s.actions.includes("altered") ? changed[land] : intact[land]];
  if (s.actions.includes("replaced")) labels.push("pin replaced");
  if (s.actions.includes("unloaded")) labels.push("picker released");
  if (s.actions.includes("roost")) labels.push("roost awake");
  if (s.actions.includes("shortcut")) labels.push("rode the deck");
  if (s.actions.includes("held")) labels.push("held cargo");
  return [...labels, ...s.used].join(" · ");
}
function vignette(land: number, variant: number, solution?: Solution) {
  return drawing(240, 113, (c) => {
    const event = solution?.actions ?? [];
    const flipped = variant === 3 || variant === 5;
    const rider = event.includes("shortcut");
    const altered = event.includes("altered");
    const active =
      land === 2
        ? event.includes("roost")
        : land === 0
          ? !altered || event.includes("replaced")
          : land === 1
            ? !altered || event.includes("unloaded")
            : land === 7
              ? !altered
              : true;
    const prop = ["paper", "parcel", "switch", "apple", "parcel", "apple"][variant];
    c.beginPath();
    c.roundRect(0, 0, 240, 113, 9);
    c.clip();
    drawSky(c, 240, 113, land, 0.3);
    c.save();
    if (flipped) {
      c.translate(240, 0);
      c.scale(-1, 1);
    }
    drawMachine(c, 126, 101, 93, land, variant * 0.5, active);
    drawPlatform(c, -1, 94, 242, 22, land);
    const level =
      land === 7 && altered
        ? 104
        : (land === 1 && altered && !active) || (land === 3 && altered)
          ? 88
          : 74;
    drawPlatform(c, 87, level, 80, 9, land, true);
    if (solution) {
      drawCourier(
        c,
        rider ? 101 : 46,
        rider ? level : 94,
        rider ? 53 : 63,
        0,
        2.6,
        event.includes("held") ? "grab" : "win",
      );
      if (!solution.used.length) drawItem(c, 196, 78, 37, 31, "paper");
      solution.used.slice(0, 3).forEach((phrase, j) => {
        const gx = solution.used.length === 1 ? 198 : 184 + j * 17,
          gy = solution.used.length === 1 ? 87 : 42 + j * 25;
        drawItem(
          c,
          gx,
          gy,
          solution.used.length === 1 ? 60 : 40,
          solution.used.length === 1 ? 44 : 26,
          phrase,
        );
      });
    } else {
      drawCourier(
        c,
        42,
        94,
        62,
        (variant + land) % 6,
        1.1,
        ["run", "grab", "print", "jump", "jump", "run"][variant],
      );
      drawItem(c, 194, variant === 4 ? 46 : 84, 34, 30, prop);
      if (variant === 5) drawItem(c, 222, 84, 30, 27, prop);
    }
    c.restore();
  });
}
const prefix = "chibinauts.press.1.";
const cache = new Map<string, string>();
function load<T>(key: string): T | undefined {
  try {
    const text = cache.get(key) ?? localStorage.getItem(prefix + key);
    if (text) return JSON.parse(text);
  } catch {
    /* Storage is optional for offline or private play. */
  }
}
function store(key: string, value: unknown) {
  const text = JSON.stringify(value);
  try {
    localStorage.setItem(prefix + key, text);
    cache.delete(key);
    return true;
  } catch {
    cache.set(key, text);
    return false;
  }
}
const slots = () => Array.from({ length: 12 }, (_, i) => load<Composition>(`slot${i}`));
const keyFor = (land: number, variant: number) => `book${land}.${variant}`;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", style = "") {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (style) el.className = style;
  return el;
}
function action(label: string, run: () => void, primary = false) {
  const b = node("button", label, primary ? "primary" : "");
  b.type = "button";
  b.onclick = run;
  return b;
}
function group(style: string, ...children: HTMLElement[]) {
  const element = node("div", "", style);
  element.append(...children);
  return element;
}
function select(label: string, choices: string[], value: number, change: (n: number) => void) {
  const field = node("label", label);
  const box = node("select");
  choices.forEach((text) => {
    box.append(node("option", text));
  });
  box.selectedIndex = value;
  box.onchange = () => change(box.selectedIndex);
  field.append(box);
  return field;
}
function pageTop(page: Page, title: string, subtitle: string) {
  const root = node("main", "", "paper library");
  const back = action("Back", page.home);
  root.append(group("row", node("h1", title), back), node("p", subtitle));
  page.app.replaceChildren(root);
  window.scrollTo(0, 0);
  return root;
}
function drawing(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = node("canvas");
  el.width = width * 2;
  el.height = height * 2;
  el.style.width = `${width}px`;
  el.setAttribute("aria-hidden", "true");
  const c = el.getContext("2d");
  if (c) {
    c.scale(2, 2);
    paint(c);
  }
  return el;
}
function start(page: Page, land = 0, variant = 0): Composition {
  return {
    land,
    variant,
    seed: 31 * land + variant + 1,
    version: page.version,
    wooden: false,
    pieces: [],
  };
}
function book(page: Page, land = 0) {
  const stats = lands.map((_, i) =>
    tasks.map((_, v) => {
      const record = load<Entry>(keyFor(i, v));
      return record?.version === page.version && Array.isArray(record.solutions)
        ? record.solutions.filter((s) => s && Array.isArray(s.actions) && Array.isArray(s.used))
        : [];
    }),
  );
  const completed = stats.flat().filter((v) => v.length > 0).length;
  const root = pageTop(
    page,
    "Fieldbook",
    `${completed} of 48 deliveries · Deliver after both tasks. Change the route, cargo, or an object you actually use to earn a second illustration.`,
  );
  const panel = group("grid commissions");
  root.append(
    group(
      "row",
      select("Settlement", lands, land, (v) => book(page, v)),
      node("p", localWork[land]),
    ),
    panel,
  );
  tasks.forEach((task, i) => {
    const card = action("", () => page.launch(start(page, land, i), "Fieldbook"));
    const solutions = stats[land][i];
    card.append(
      node("small", `Commission ${land * 6 + i + 1}`),
      node("strong", commission(land, i).brief),
      node("span", task),
    );
    if (!solutions.length) card.append(vignette(land, i));
    for (const record of solutions) {
      card.append(vignette(land, i, record), node("small", solutionNote(land, record)));
    }
    if (solutions.length)
      card.append(
        node(
          "strong",
          solutions.length === 2 ? "Two solutions ✓" : "Delivered ✓ · Try another way",
        ),
      );
    panel.append(card);
  });
  if (cache.size)
    root.append(node("p", "Browser storage is unavailable. New entries last for this visit."));
}
function compatible(page: Page, course: Composition) {
  if (
    course.version !== page.version ||
    !lands[course.land] ||
    !tasks[course.variant] ||
    !Number.isSafeInteger(course.seed) ||
    typeof course.wooden !== "boolean" ||
    !Array.isArray(course.pieces) ||
    course.pieces.length > 6
  )
    return false;
  return course.pieces.every((piece) => {
    try {
      return (
        Number.isInteger(piece.author) &&
        piece.author >= 0 &&
        piece.author < 6 &&
        (piece.editor === undefined ||
          (Number.isInteger(piece.editor) && piece.editor >= 0 && piece.editor < 6)) &&
        [-1, 1].includes(piece.facing) &&
        typeof piece.phrase === "string" &&
        piece.phrase.length <= 64 &&
        Number.isFinite(piece.x) &&
        Number.isFinite(piece.y) &&
        footprint(proof(piece.phrase, piece.facing), piece.x, piece.y)
      );
    } catch {
      return false;
    }
  });
}
function studio(page: Page, current?: Composition) {
  const course = structuredClone(current ?? start(page));
  const root = pageTop(
    page,
    "Studio",
    "Choose a starting scene. Print, run and rewind it as often as you like. Twelve slots are kept in this browser.",
  );
  const ready = compatible(page, course);
  const launch = action("Open scene", () => page.launch(course, "Studio"), true);
  launch.disabled = !ready;
  const sketch = drawing(130, 115, (c) => {
    if (lands[course.land]) drawStation(c, 65, 114, 108, course.land, 1);
  });
  root.append(
    group(
      "row",
      sketch,
      select("Settlement", lands, course.land, (i) => studio(page, start(page, i, course.variant))),
      select("Route", tasks, course.variant, (i) => studio(page, start(page, course.land, i))),
      launch,
    ),
  );
  if (ready) {
    root.append(
      node("p", localWork[course.land]),
      node(
        "p",
        `Seed ${course.seed} · Rules ${course.version} · ${course.pieces.length} starting prints`,
      ),
    );
    if (course.land === 0)
      root.append(
        group(
          "row",
          action(course.wooden ? "Wooden pin · Switch to iron" : "Iron pin · Switch to wood", () =>
            studio(page, { ...course, wooden: !course.wooden }),
          ),
          action("Try the heron and drum", () => {
            const example = start(page);
            example.wooden = course.wooden;
            example.pieces.push(
              { phrase: "sleepy magnetic heron", x: 576, y: 135, author: 2, facing: 1 },
              {
                phrase: "noisy floating drum",
                x: 416,
                y: 96,
                author: 3,
                facing: 1,
              },
            );
            studio(page, example);
          }),
        ),
      );
    for (const [i, piece] of course.pieces.entries()) {
      const swapDrum = piece.phrase === "padded drum" || piece.phrase === "noisy floating drum";
      root.append(
        group(
          "row",
          node(
            "span",
            `P${piece.author + 1} ${crew[piece.author]} printed ${piece.phrase}${piece.editor === undefined ? "" : ` · ${crew[piece.editor]} edited`} ${piece.facing < 0 ? "←" : "→"} (${piece.x}, ${piece.y})`,
          ),
          ...(swapDrum
            ? [
                action(piece.phrase === "padded drum" ? "Make noisy" : "Pad drum", () => {
                  piece.phrase =
                    piece.phrase === "padded drum" ? "noisy floating drum" : "padded drum";
                  piece.editor = 0;
                  studio(page, course);
                }),
              ]
            : []),
          action("Remove", () => {
            course.pieces.splice(i, 1);
            studio(page, course);
          }),
        ),
      );
    }
  } else
    root.append(
      node(
        "p",
        "This scene is incompatible with the current rules. Select a new settlement or a compatible slot.",
      ),
    );
  root.append(node("h2", "Local scenes"));
  const grid = group("grid slots");
  slots().forEach((entry, i) => {
    const title = `Slot ${i + 1}`;
    if (!entry) {
      grid.append(node("span", `${title} · Empty`));
      return;
    }
    const valid = compatible(page, entry);
    const open = action(`${title} · ${valid ? lands[entry.land] : "Incompatible"}`, () =>
      studio(page, entry),
    );
    open.disabled = !valid;
    const forget = action("Clear", () => {
      if (window.confirm(`Clear the scene in slot ${i + 1} from this browser?`)) {
        store(`slot${i}`, null);
        studio(page, course);
      }
    });
    grid.append(
      group(
        "slot",
        open,
        node("small", valid ? tasks[entry.variant] : `Rules ${entry.version}`),
        action("Export JSON", () => {
          const href = URL.createObjectURL(
            new Blob([JSON.stringify(entry, null, 2)], { type: "application/json" }),
          );
          const link = node("a");
          link.download = `Chibinauts-slot-${i + 1}.json`;
          link.href = href;
          link.click();
          setTimeout(() => URL.revokeObjectURL(href), 1000);
        }),
        forget,
      ),
    );
  });
  root.append(grid);
}
const comparisons = [
  ["sleepy magnetic heron", "awake magnetic heron"],
  ["iron pin", "wooden pin"],
  ["noisy floating drum", "padded drum"],
  ["heavy drum", "floating drum"],
  ["heavy basket", "basket"],
  ["padded clapper", "bell"],
  ["iron ladder", "wooden ladder"],
  ["lamp", "shade"],
  ["cork", "log"],
  ["tray", "pan"],
  ["sled", "tiny spring"],
];
function index(page: Page, phrase = "") {
  const root = pageTop(
    page,
    "Index",
    "Compare the first effect of two phrases. Pin one to recall at the press.",
  );
  const columns = group("grid");
  const selected = phrase || comparisons[0][0];
  const compare =
    comparisons.find((pair) => pair.includes(selected))?.find((q) => q !== selected) ??
    "wooden pin";
  const fields = [selected, compare].map((initial, i) => {
    const field = node("input");
    field.value = initial;
    field.maxLength = 64;
    field.setAttribute("aria-label", i ? "Compare with" : "Look up");
    const image = group("specimen");
    const info = node("p");
    const add = action(
      "Pin phrase",
      () => {
        page.pin(field.value.trim());
        pinned();
        add.textContent = "Pinned ✓";
      },
      true,
    );
    const card = group("sample", field, image, info, add);
    columns.append(card);
    function refresh() {
      const text = field.value.trim();
      const result = text ? page.inspect(text) : "Enter a phrase";
      const notes: Record<string, string> = {
        "heavy basket":
          "The orchard lift stalls with this load. Move it away to let the picker rise.",
        basket: "Leave the basket light and the fruit lift can rise.",
        "padded clapper":
          "Keep it near the keeper to quiet the bell. A noisy pan can still wake the roost.",
        tray: "Place across the Cinder Works vent to send the steam right.",
        pan: "An impact can wake the roost. The steam jet stays put.",
        lamp: "Hold it in Lantern Fen to lead the swarm.",
        shade: "The swarm moves away from this shade in Lantern Fen.",
        log: "The long log spans two paddles in the opening and jams the wheel.",
        cork: "The short cork can ride the paddle out of the channel.",
        "sleepy magnetic heron": "A drum impact can wake it. Padding absorbs the beat.",
        "awake magnetic heron": "An iron pin comes loose. A wooden pin stays put.",
        "iron ladder": "The crane in Lodestone Yard lifts it.",
        "wooden ladder": "The crane leaves wood alone.",
        "iron pin": "An awake magnetic heron can pull this out of the ferry.",
        "wooden pin": "The Millwater ferry can run beside an awake magnetic heron.",
      };
      info.textContent =
        result + (notes[text.toLowerCase()] ? ` · ${notes[text.toLowerCase()]}` : "");
      add.disabled = !text || result.startsWith("Try ");
      add.textContent = "Pin phrase";
      image.replaceChildren();
      if (!add.disabled) {
        const item = proof(text);
        const traits: string[] = [];
        if (item.heavy) traits.push("Heavy loads lower the counter and crack ice.");
        if (item.floating) traits.push("Floats on water.");
        if (item.metal && !item.fixed) traits.push("The yard crane attracts this metal.");
        if (item.modifiers.includes("padded")) traits.push("Padding silences impact.");
        else if (item.noise)
          traits.push(
            item.instrument === "drum" || item.word.endsWith("pan")
              ? "A hard landing wakes sleepers within 300 units."
              : "Can wake the Bell Cavern roost.",
          );
        if (item.fixed) traits.push("Anchored where stamped.");
        if (item.handling === "carry") traits.push("Fits in a glove.");
        if (item.magnetic) traits.push("Attracts loose metal.");
        if (traits.length) info.append(node("small", traits.join(" "), "properties"));
        image.append(
          drawing(190, 96, (c) => {
            const scale = Math.min(140 / item.w, 80 / item.h);
            drawItem(c, 95, 48 + (item.h * scale) / 2, item.w * scale, item.h * scale, text);
          }),
        );
      }
    }
    field.oninput = refresh;
    refresh();
    return { field, refresh };
  });
  const list = group("row");
  function pinned() {
    list.replaceChildren();
    for (const name of page.pinned)
      list.append(
        action(name, () => {
          fields[0].field.value = name;
          fields[0].refresh();
        }),
      );
    if (!page.pinned.length) list.append(node("p", "No pinned phrases yet."));
  }
  pinned();
  root.append(
    columns,
    node("h2", "Pinned"),
    list,
    node("h2", "Experiments"),
    group("row", ...comparisons.map((pair) => action(pair[0], () => index(page, pair[0])))),
    action("Try the first phrase in Studio", () => {
      const text = fields[0].field.value.trim();
      const course = start(page);
      if (text && !page.inspect(text).startsWith("Try ") && footprint(proof(text), 340, 144)) {
        course.pieces.push({ phrase: text, x: 340, y: 144, author: 0, facing: 1 });
      }
      studio(page, course);
    }),
  );
}
const challenges = [
  [
    "Wish",
    "The picker needs a way to reach the high parcel. Print a foothold, then jump from it.",
    "tiny crate",
    1,
    4,
  ],
  [
    "Swap",
    "Replace the metal ladder with something the crane will leave in place.",
    "wooden ladder",
    6,
    0,
  ],
  [
    "Foil",
    "Wake the heron and stall the ferry. Then deliver the paper along the street.",
    "noisy floating drum",
    0,
    0,
  ],
] as const;
function community(page: Page) {
  const root = pageTop(
    page,
    "Community",
    "Try a challenge with a friend. Test your answer in Studio, then pass the device to the next player. These examples stay on this device.",
  );
  const panel = group("grid");
  for (const [kind, description, example, land, variant] of challenges) {
    const answer = node("input");
    answer.value = load<string>(`reply${kind}`) ?? example;
    answer.maxLength = 64;
    answer.setAttribute("aria-label", `${kind} answer`);
    const preview = node("p");
    const test = action(
      "Try in Studio",
      () => {
        const course = start(page, land, variant);
        course.pieces.push({
          phrase: answer.value.trim(),
          x: kind === "Foil" ? 416 : 305,
          y: kind === "Foil" ? 96 : 180,
          facing: 1,
          author: 0,
        });
        const permanent = store(`reply${kind}`, answer.value.trim());
        if (!permanent) preview.textContent = "This answer lasts for this visit.";
        page.launch(course, "Studio");
      },
      true,
    );
    function check() {
      const text = answer.value.trim();
      preview.textContent = text ? page.inspect(text) : "Enter an answer";
      test.disabled = !text || preview.textContent.startsWith("Try ");
      if (!test.disabled) {
        const item = proof(text);
        if (!footprint(item, kind === "Foil" ? 416 : 305, kind === "Foil" ? 96 : 180)) {
          test.disabled = true;
          preview.textContent = "Too large for this setup. Try a tiny version.";
        }
      }
    }
    answer.oninput = check;
    check();
    panel.append(
      group(
        "sample",
        node("h2", kind),
        drawing(170, 109, (c) => drawStation(c, 85, 108, 105, land, 0.7)),
        node("p", description),
        answer,
        preview,
        test,
      ),
    );
  }
  root.append(
    panel,
    node(
      "p",
      "Original Chibinauts exercises · Before sharing someone else’s idea, replay it, check its source and ask how they want to be credited. Nothing is published here.",
    ),
  );
}
export const library: FeatureLibrary = {
  open(feature, page, course, phrase) {
    switch (feature) {
      case "Studio":
        studio(page, course);
        break;
      case "Fieldbook":
        book(page, course?.land);
        break;
      case "Index":
        index(page, phrase);
        break;
      case "Community":
        community(page);
        break;
    }
  },
  record(course, won, _phrases, result) {
    if (
      !won ||
      !result?.facts.includes("delivered") ||
      !proofReady(course.land, course.variant, result)
    )
      return;
    const key = keyFor(course.land, course.variant);
    const existing = load<Entry>(key);
    const solutions =
      existing?.version === course.version && Array.isArray(existing.solutions)
        ? existing.solutions.filter((s) => s?.signature)
        : [];
    const next = solution(result);
    if (solutions.length < 2 && !solutions.some((s) => s.signature === next.signature)) {
      solutions.push(next);
      store(key, { version: course.version, solutions });
    }
  },
  save(course) {
    const entries = slots();
    const first = entries.findIndex((entry) => !entry);
    if (first === -1) return "All 12 slots are full. Clear one in Studio to save another scene.";
    const saved = store(`slot${first}`, course);
    return `Saved to Studio slot ${first + 1}${saved ? " on this device" : " for this visit only"}`;
  },
};
