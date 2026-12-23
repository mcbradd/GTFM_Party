import { reviewProgress } from "./review";
import { exportTransfer, previewTransfer, type TransferRecord, transferLimit } from "./transfer";

const names: Record<TransferRecord["kind"], string> = {
  scene: "Studio scene",
  legacyScene: "Original scene",
  pins: "Pinned phrases",
  legacyPins: "Original phrases",
  reply: "Community answer",
  proof: "Archived times",
  note: "Fieldbook note",
  preferences: "Device settings",
};

function description({ kind, key, raw }: TransferRecord) {
  const value = JSON.parse(raw);
  switch (kind) {
    case "proof":
      return `${key.slice(-3)} · ${value.length} saved · Best ${(value[0] / 120).toFixed(3)}s`;
    case "reply":
      return `${key.split("reply").at(-1)} · ${value}`;
    case "scene":
    case "legacyScene":
      return `Slot ${Number(key.split("slot").at(-1)) + 1} · ${value.title || (kind === "scene" ? "Saved course" : "Original layout")}`;
    case "pins":
    case "legacyPins":
      return value.join(", ");
    case "preferences":
      return `${value.presentation} · Text ${value.textSize}%`;
    case "note":
      return key.slice(-3);
  }
}

export function progressPreview(
  init: () => Promise<unknown>,
  download: (name: string, contents: string) => void,
  refresh: () => void,
) {
  const area = document.createElement("section");
  area.innerHTML = `<h2>Move your progress</h2>
  <p>Save a private file with scenes, pins, device settings, notes, answers and finish times. It excludes room codes and seat reservations.</p>
  <div class="row">
    <button type="button">Export progress</button>
    <label>Preview progress file<input type="file" accept=".json,application/json"></label>
  </div>
  <p id="transferStatus" aria-live="polite"></p>
  <div id="transferPreview" hidden></div>`;
  const button = area.querySelector("button");
  const input = area.querySelector("input");
  const status = area.querySelector<HTMLElement>("#transferStatus");
  const preview = area.querySelector<HTMLElement>("#transferPreview");
  if (!button || !input || !preview || !status) throw Error("Missing progress controls");
  let selection = 0;
  button.onclick = async () => {
    button.disabled = true;
    try {
      await init();
      download("GTFM_Party-progress.json", exportTransfer());
      status.textContent = "Progress file prepared. Keep it private.";
    } catch {
      status.textContent = "Could not export. Check browser storage and saved records.";
    } finally {
      button.disabled = false;
    }
  };
  input.onchange = async () => {
    const current = ++selection;
    const file = input.files?.[0];
    input.value = "";
    preview.hidden = true;
    preview.replaceChildren();
    status.textContent = "";
    if (!file) return;
    try {
      if (file.size > transferLimit) throw Error("File too large");
      const [data] = await Promise.all([file.text(), init()]);
      if (selection !== current) return;
      const fileData = previewTransfer(data);
      const { records } = fileData;
      const title = document.createElement("h3");
      title.textContent = `Preview · ${records.length} ${records.length === 1 ? "record" : "records"}`;
      const explanation = document.createElement("p");
      explanation.textContent =
        "Your saves are unchanged. Archived times never award a Fieldbook win.";
      const list = document.createElement("ul");
      for (const record of records) {
        const row = document.createElement("li");
        row.textContent = `${names[record.kind]} · ${description(record)}`;
        list.append(row);
      }
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Cancel preview";
      cancel.onclick = () => {
        selection++;
        preview.replaceChildren();
        preview.hidden = true;
        status.textContent = "Preview closed. No changes saved.";
        input.focus();
      };
      preview.append(title, explanation, cancel, list);
      reviewProgress(
        fileData,
        preview,
        status,
        (saving) => {
          cancel.disabled = input.disabled = button.disabled = saving;
        },
        description,
        refresh,
      );
      preview.hidden = false;
    } catch {
      if (selection === current)
        status.textContent =
          "Could not preview. Use a supported progress file up to 2 MB. No changes saved.";
    }
  };
  return area;
}
