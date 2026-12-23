import { temporary, temporaryNotice } from "../../ui/settings/saveAccess";

// Preserve module initialization order.

import R from "@dimforge/rapier2d-deterministic-compat";
import { validCourse } from "../../games/edition/savedCourse";
import {
  clearScene,
  decode,
  pinnedWords,
  pinWord,
  saveScene,
  sceneFrom,
  sceneSlots,
} from "../../games/edition/studioStorage";
import { coursePiece } from "../../games/edition/words";
import { drawItem } from "../art/items";
import { cue } from "../art/sound";
import { drawGoal, drawSky, drawStation } from "../art/world";
import { opening } from "../paint";
import { challenge, commissions, importedCourse, settlements, trialPhrase } from "./catalog";
import { progressPreview } from "./preview";
import { getNotes, oldNote, oldSlots, proofs, saveNotes } from "./storage";

// Preserve module initialization order.

import "./library.css";

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", css = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (css) element.className = css;
  return element;
}

function container(css: string, ...children: HTMLElement[]) {
  const element = node("div", "", css);
  element.append(...children);
  return element;
}

function button(text: string, run: () => void, css = "") {
  const control = node("button", text, css);
  control.type = "button";
  control.onclick = run;
  return control;
}

function link(text: string, url: string, css = "") {
  const element = node("a", text, css);
  element.href = url;
  return element;
}

function select(label: string, choices: readonly string[], current = 0) {
  const field = node("label", label);
  const input = node("select");
  for (const [index, name] of choices.entries()) input.add(new Option(name, String(index)));
  input.selectedIndex = current;
  field.append(input);
  return { field, input };
}

function sketch(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = node("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (context) paint(context);
  return canvas;
}

const playUrl = (hash: string, commission?: string) =>
  `?studio${commission ? `&commission=${commission}` : ""}${hash}`;

function page(app: HTMLElement, title: string, summary: string) {
  const main = node("main", "", "paper library");
  document.title = `${title} · GTFM_Party`;
  main.append(container("row", node("h1", title), link("Main menu", "?")), node("p", summary));
  const note = node("p");
  note.id = "trialStatus";
  note.setAttribute("role", "status");
  if (temporary) main.append(node("p", temporaryNotice));
  main.append(note);
  app.replaceChildren(main);
  return main;
}

function download(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  const anchor = link("", url);
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fieldbook(app: HTMLElement, station = 0) {
  const completed = settlements
    .flatMap((_, i) => commissions(i))
    .filter(({ id }) => proofs(id).length).length;
  const main = page(
    app,
    "Fieldbook",
    `${completed} of 48 current challenges delivered. Keep the objective intact and finish the course to record your time.`,
  );
  const settlement = select("Settlement", settlements, station);
  settlement.input.onchange = () => fieldbook(app, settlement.input.selectedIndex);
  const grid = container("grid commissions");
  for (const [variant, task] of commissions(station).entries()) {
    const best = proofs(task.id)[0];
    const archive = oldNote(station, variant);
    const card = container(
      "slot sample",
      node("h2", task.title),
      node("p", task.briefing),
      sketch(240, 112, (c) => {
        drawSky(c, 240, 112, station, 1);
        drawStation(c, 70, 113, 104, station, 1);
        if (!variant) drawGoal(c, 196, 107, 84);
        else if (variant === 3) drawItem(c, 169, 93, 84, 60, "dragon");
        else {
          const high = variant === 4;
          if (high) drawItem(c, 175, 110, 50, 44, "crate");
          if (variant === 5) drawGoal(c, 213, 109, 78);
          drawItem(
            c,
            variant === 5 ? 142 : 173,
            high ? 66 : 102,
            43,
            39,
            variant === 2 ? "bell" : "parcel",
          );
        }
      }),
      link("Attempt challenge", playUrl(task.hash, task.id)),
      link("Open in Studio", playUrl(task.hash)),
    );
    if (best) card.append(node("strong", `Delivered · ${(best / 120).toFixed(3)}s`));
    if (archive && decode(archive)) {
      card.append(
        button("Export archived delivery", () =>
          download(`Chibinauts-fieldbook-${task.id}.json`, archive),
        ),
      );
    }
    grid.append(card);
  }
  main.append(settlement.field, grid);
}

let physics: Promise<unknown> | undefined;
const init = () => {
  physics ??= R.init();
  return physics;
};

function studio(app: HTMLElement) {
  const main = page(
    app,
    "Studio",
    "Open a shared course to place words, undo edits, save a scene and run it with five rivals. Rewind returns to the opening layout.",
  );
  main.append(link("New generated course", "?studio"), node("h2", "Templates"));
  const settlement = select("Settlement", settlements);
  const variant = select(
    "Challenge",
    commissions(0).map(({ title }) => title),
  );
  const launch = button("Open template", () => {
    const draft = challenge(settlement.input.selectedIndex, variant.input.selectedIndex);
    if (draft) location.assign(playUrl(draft.hash));
  });
  main.append(container("row", settlement.field, variant.field, launch));
  const status = node("p");
  status.setAttribute("role", "status");
  main.querySelector("#trialStatus")?.remove();
  const importInput = node("input");
  importInput.type = "file";
  importInput.accept = "application/json,.json";
  const upload = node("label", "Import scene JSON");
  upload.append(importInput);
  const grid = container("grid slots");
  function drawSlots() {
    grid.replaceChildren();
    for (const [i, scene] of sceneSlots().entries()) {
      if (!scene) continue;
      const title = `Slot ${i + 1}${scene.title ? ` · ${scene.title}` : ""}`;
      const clear = button("Clear", () => {
        if (!window.confirm(`Clear ${title}?`)) return;
        clearScene(i);
        drawSlots();
      });
      grid.append(
        container(
          "slot",
          node("strong", title),
          link("Reopen scene", playUrl(scene.course)),
          button("Export JSON", () =>
            download(`Chibinauts-slot-${i + 1}.json`, JSON.stringify(scene, null, 2)),
          ),
          clear,
        ),
      );
    }
    if (!grid.childElementCount) grid.append(node("p", "No scenes saved yet."));
  }
  async function migrate(text: string, title: string) {
    await init();
    const value = decode(text);
    const shared = sceneFrom(value);
    if (shared) {
      status.textContent = validCourse(shared.course)
        ? saveScene(shared.course, shared.title)
        : "This course cannot open under the current rules. Keep the exported JSON for recovery.";
      drawSlots();
      return;
    }
    const migrated = importedCourse(value);
    if (!migrated) {
      status.textContent = "The JSON does not contain a recognized Studio scene.";
      return;
    }
    status.textContent = `Remapped ${migrated.migrated} of ${migrated.original} starting prints to the shared course. ${saveScene(migrated.hash, title)}`;
    drawSlots();
  }
  importInput.onchange = async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      if (file.size > 64_000) throw Error("Scene file is too large");
      await migrate(await file.text(), "Imported scene");
    } catch {
      status.textContent = "Could not read this scene file.";
    } finally {
      importInput.value = "";
    }
  };
  drawSlots();
  main.append(node("h2", "Local scenes"), upload, status, grid);
  if (!temporary) main.append(progressPreview(init, download, drawSlots));
  const old = container("grid slots");
  for (const [i, text] of oldSlots().entries()) {
    if (!text || text === "null") continue;
    old.append(
      container(
        "slot",
        node("strong", `Original slot ${i + 1}`),
        button(
          "Remap to shared course",
          () =>
            void migrate(text, `Remapped slot ${i + 1}`).catch(() => {
              status.textContent = "Could not remap this scene. Export the original to keep it.";
            }),
        ),
        button("Export original JSON", () =>
          download(`Chibinauts-original-slot-${i + 1}.json`, text),
        ),
      ),
    );
  }
  if (old.childElementCount)
    main.append(
      node("h2", "Original Studio scenes"),
      node(
        "p",
        "Remapping places supported words on the current course. The original terrain, coordinates and machine state stay in the original export.",
      ),
      old,
    );
}

const pairs = [
  ["cork", "log"],
  ["iron drum", "floating drum"],
  ["noisy drum", "padded drum"],
  ["iron ladder", "wooden ladder"],
  ["tiny crate", "fixed tiny crate"],
];

function tryPhrase(phrase: string) {
  const note = document.querySelector<HTMLElement>("#trialStatus");
  function refuse() {
    if (note) note.textContent = "This phrase could not be placed. Try a different object.";
  }
  void init()
    .then(() => {
      const hash = trialPhrase(phrase);
      if (!hash) return refuse();
      location.assign(playUrl(hash));
    })
    .catch(refuse);
}

function index(app: HTMLElement, selected = pairs[0]) {
  const main = page(
    app,
    "Index",
    "Compare two words from the shared dictionary and bring your choice into Studio.",
  );
  const pins = container("row");
  if (Array.isArray(getNotes("press-pins")) && !getNotes("chibinauts.pins.migrated")) {
    main.append(link("Review older pins in Studio", "?library=studio"));
  }
  function listPins() {
    pins.replaceChildren(
      ...pinnedWords().map((phrase) => button(phrase, () => index(app, [phrase, "tiny crate"]))),
    );
  }
  const fields = selected.map((phrase, i) => {
    const input = node("input");
    input.value = phrase;
    input.maxLength = 128;
    input.setAttribute("aria-label", i ? "Compare with" : "Look up");
    const preview = container("specimen");
    const properties = node("p");
    const pin = button("Pin phrase", () => {
      pinWord(input.value);
      listPins();
    });
    const test = button("Try in Studio", () => tryPhrase(input.value));
    function inspect() {
      const idea = coursePiece(input.value);
      pin.disabled = test.disabled = !idea;
      properties.textContent = idea
        ? [
            idea.name,
            idea.floating && "Floats",
            idea.fixed && "Fixed",
            idea.heavy && "Heavy",
            idea.magnetic && "Magnetic",
            idea.noise && "Makes sound",
          ]
            .filter(Boolean)
            .join(" · ")
        : "Try another phrase from the shared dictionary.";
      preview.replaceChildren();
      if (!idea) return;
      preview.append(
        sketch(190, 96, (c) => {
          const scale = Math.min(150 / idea.w, 74 / idea.h);
          drawItem(c, 95, 48 + (idea.h * scale) / 2, idea.w * scale, idea.h * scale, idea.name);
        }),
      );
    }
    input.oninput = inspect;
    inspect();
    return container("sample", input, preview, properties, container("row", pin, test));
  });
  listPins();
  main.append(
    container("grid", ...fields),
    node("h2", "Pinned phrases"),
    pins,
    container("row", ...pairs.map((pair) => button(pair.join(" / "), () => index(app, pair)))),
  );
}

function community(app: HTMLElement) {
  const main = page(
    app,
    "Community",
    "Solve a word challenge on the shared course. Answers stay in this browser.",
  );
  const exercises = [
    ["Wish", "Make a foothold and use it to get higher.", "tiny crate"],
    ["Swap", "Replace an iron ladder with something lighter.", "wooden ladder"],
    ["Foil", "Try a different word to cross the mill faster.", "floating drum"],
  ];
  const cards = exercises.map(([name, prompt, example]) => {
    const answer = node("input");
    const remembered = getNotes(`chibinauts.press.1.reply${name}`);
    answer.value = typeof remembered === "string" ? remembered : example;
    answer.setAttribute("aria-label", `${name} answer`);
    answer.maxLength = 128;
    const test = button("Try in Studio", () => {
      saveNotes(`chibinauts.press.1.reply${name}`, answer.value.trim());
      tryPhrase(answer.value);
    });
    const update = () => {
      test.disabled = !coursePiece(answer.value);
    };
    answer.oninput = update;
    update();
    return container("sample", node("h2", name), node("p", prompt), answer, test);
  });
  main.append(container("grid", ...cards));
}

export function mount(name: string | null) {
  const app = node("div");
  app.id = "libraryApp";
  const sky = sketch(1440, 810, (c) => drawSky(c, 1440, 810, 0, 0));
  app.style.setProperty("--landscape", `url(${sky.toDataURL("image/webp")})`);
  document.body.replaceChildren(app);
  document.body.hidden = false;
  if (name === "fieldbook") fieldbook(app);
  else if (name === "studio") studio(app);
  else if (name === "index") index(app);
  else if (name === "community") community(app);
  else if (name === "guide") guide(app);
}

function guide(app: HTMLElement) {
  const main = page(
    app,
    "Guide",
    "Race five rivals across a shared course. Everyone moves at once, even while you type.",
  );
  main.append(
    node("h2", "Cross the hill, lake and cliff"),
    node(
      "p",
      "Move with A and D or the arrow keys. Jump with Up or Space. On a phone, drag on the left and tap Jump. Try equip bike for the hill, equip paddle for the lake and equip gloves for the cliff. Each crossing needs a different tool of your own.",
    ),
    node(
      "p",
      "Read your objective at Ready. Collect the parcel or ring the bell as requested. The first finish starts a countdown of the same length. Finish before or at zero. Equal times share a place.",
    ),
    node("h2", "What fits through the wheel?"),
    node("p", "Switch between cork and log. Watch how the size of each piece changes its path."),
  );
  const showcase = node("section", "", "showcase");
  const caption = node("p");
  caption.setAttribute("role", "status");
  const canvas = node("canvas");
  canvas.width = 1000;
  canvas.height = 500;
  canvas.setAttribute(
    "aria-label",
    "A cork and a log take different paths through the illustrated mill wheel",
  );
  const context = canvas.getContext("2d");
  let log = false;
  let started = performance.now();
  const sample = button("Try a log", () => {
    log = !log;
    started = performance.now();
    sample.textContent = log ? "Try a cork" : "Try a log";
    cue(log ? "log" : "print", caption);
    if (reduced) paint(started + 3000);
  });
  sample.id = "try";
  const reduced = document.documentElement.hasAttribute("data-reduced-motion");
  function paint(now: number) {
    if (context && showcase.isConnected) opening(context, (now - started) / 1000, log);
  }
  function frame(now: number) {
    paint(now);
    if (showcase.isConnected && !reduced) requestAnimationFrame(frame);
  }
  showcase.append(canvas, sample, caption);
  main.append(showcase);
  if (reduced) paint(started + 3000);
  else requestAnimationFrame(frame);
}
