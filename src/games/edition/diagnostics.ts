import { terrainReceipt } from "./courseInspector.ts";

declare const __BUILD__: { version: string; sha: string; time: string; courseGeneration: number };

export type Connection =
  "Local" | "Not connected" | "Connecting" | "Disconnected" | "Signaling offline" | number;

type Context = {
  mode: "Lobby" | "Sandbox" | "Solo race" | "Race" | "Studio" | "Demo" | "Watch";
  connection?: Connection;
  terrain?: Parameters<typeof terrainReceipt>[0];
};

// Raw browser callback spacing, independent of game ticks, smoothing and simulation caps.
export function frameSample() {
  let start: number | undefined;
  let intervals = 0;
  return (now: number) => {
    if (start === undefined) {
      start = now;
      return;
    }
    intervals++;
    const elapsed = now - start;
    if (elapsed < 500) return;
    const average = (elapsed / intervals).toFixed(1);
    const report = `${average} ms avg · ${intervals} ${intervals === 1 ? "interval" : "intervals"}`;
    start = now;
    intervals = 0;
    return report;
  };
}

const unknown = "Unknown";
export function courseDiagnostics({ mode, terrain, connection }: Context) {
  // A lobby has no selected course. Sandbox seeds derive from private room codes.
  const field = mode === "Sandbox" || mode === "Lobby" ? undefined : terrain;
  return {
    Mode: mode,
    Connection:
      typeof connection === "number"
        ? connection + (connection === 1 ? " open channel" : " open channels")
        : (connection ?? unknown),
    Generation: field ? String(field.generation) : unknown,
    Profile: field ? String(field.seed) : unknown,
    Geometry: field ? terrainReceipt(field).id : unknown,
  };
}

export function attachDiagnostics(
  container: HTMLDialogElement | HTMLDetailsElement,
  context: () => Context,
) {
  const dialog = container.closest("dialog");
  if (!dialog) throw new Error("Diagnostics require a dialog");
  const panel =
    container instanceof HTMLDetailsElement ? container : document.createElement("details");
  if (panel !== container) {
    panel.className = "terrainDiagnostics";
    panel.innerHTML = "<summary>Dev panel</summary>";
    container.append(panel);
  }
  const section = document.createElement("section");
  section.className = "buildDiagnostics";
  section.setAttribute("aria-label", "Diagnostics");
  section.innerHTML = `<dl></dl>
    <button type="button">Copy diagnostics</button>
    <textarea readonly hidden rows="6" aria-label="Diagnostics for manual copying"></textarea>`;
  panel.append(section);
  const list = section.querySelector("dl");
  const button = section.querySelector("button");
  const fallback = section.querySelector("textarea");
  if (!list || !button || !fallback) throw new Error("Missing diagnostic controls");
  const { version, sha, time, courseGeneration } = __BUILD__;
  const built = new Date(time).toLocaleString(undefined, { dateStyle: "short", timeStyle: "long" });

  let frames = unknown;
  let sample = frameSample();
  let raf = 0;
  let attempt = 0;

  function snapshot() {
    return {
      Build: version,
      Revision: sha,
      "Built (local time)": built,
      "Default generation": String(courseGeneration),
      ...courseDiagnostics(context()),
      "Browser frames": frames,
    };
  }

  const render = () => {
    const rows = Object.entries(snapshot());
    rows.forEach(([label, value], index) => {
      if (!list.children[index * 2]) {
        const term = document.createElement("dt");
        term.textContent = label;
        list.append(term, document.createElement("dd"));
      }
      const cell = list.children[index * 2 + 1];
      if (cell.textContent !== value) cell.textContent = value;
    });
    return rows.map(([label, value]) => `${label} · ${value}`).join("\n");
  };

  const visible = () => {
    return panel.isConnected && dialog.open && panel.open && !panel.hidden && !document.hidden;
  };
  function update(now: number) {
    if (!visible()) return;
    const measured = sample(now);
    if (measured) {
      frames = measured;
      render();
    }
    raf = requestAnimationFrame(update);
  }
  const reset = () => {
    cancelAnimationFrame(raf);
    attempt++;
    fallback.hidden = true;
    button.textContent = "Copy diagnostics";
    if (!visible()) return;
    frames = unknown;
    sample = frameSample();
    render();
    raf = requestAnimationFrame(update);
  };
  panel.addEventListener("toggle", reset);
  dialog.addEventListener("toggle", reset);
  document.addEventListener("visibilitychange", reset);
  button.onclick = async () => {
    const request = ++attempt;
    const report = render();
    fallback.hidden = true;
    try {
      await navigator.clipboard.writeText(report);
      if (visible() && request === attempt) button.textContent = "Copied";
    } catch {
      if (!visible() || request !== attempt) return;
      button.textContent = "Copy diagnostics";
      fallback.value = report;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
    }
  };
}
