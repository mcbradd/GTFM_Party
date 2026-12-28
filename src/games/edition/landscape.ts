import "./landscape.css";

export const touchScreen =
  navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;

// Choose the matching controls before creating the room. Never spend Ready behind
// a rotation prompt. Explicit portrait links still request the upright layout.
const params = new URLSearchParams(location.search);
export const portraitTest =
  params.has("portrait") ||
  (touchScreen &&
    matchMedia("(orientation: portrait)").matches &&
    !["party", "handoff", "solo", "object", "adjective"].some((key) => params.has(key)) &&
    !location.hash.startsWith("#challenge="));
if (portraitTest) {
  const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (manifest) manifest.href = new URL("portrait.webmanifest", manifest.href).href;
}

const root = document.documentElement as HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};
const canFullscreen = document.fullscreenEnabled || !!root.webkitRequestFullscreen;

async function enterFullscreen(lock: boolean, upright: boolean) {
  if (canFullscreen && !document.fullscreenElement) {
    try {
      if (document.fullscreenEnabled) await root.requestFullscreen({ navigationUI: "hide" });
      else await root.webkitRequestFullscreen?.();
    } catch {
      // The viewport layout and rotation gate work without fullscreen permission.
    }
  }
  if (!lock) return;
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock(mode: "landscape" | "portrait-primary"): Promise<void>;
    };
    await orientation.lock(upright ? "portrait-primary" : "landscape");
  } catch {
    // Unsupported on some phones and embedded browsers.
  }
}

export function landscapePrompt(
  clear: () => void,
  playSelector = "main",
  startSelector = "button, canvas",
  lock = true,
  upright = false,
) {
  root.classList.toggle("viewport-only", !canFullscreen);
  // Let the button handler close the menu first. Fullscreening the root over
  // an open dialog can leave WebKit sending the next click to the game canvas.
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (
      target.closest("[data-fullscreen]") ||
      (!document.fullscreenElement &&
        target.closest(startSelector) &&
        !target.closest("dialog[open]"))
    )
      void enterFullscreen(lock, upright);
  });
  for (const name of [
    "contextmenu",
    "selectstart",
    "dragstart",
    "gesturestart",
    "gesturechange",
    "dblclick",
  ]) {
    document.addEventListener(
      name,
      (event) => {
        const target = event.target;
        if (
          target instanceof Element &&
          target.closest(playSelector) &&
          !target.closest("input,textarea,select,[contenteditable]")
        )
          event.preventDefault();
      },
      { passive: false },
    );
  }
  const portrait = matchMedia("(orientation: portrait)");
  if (!lock) {
    portrait.addEventListener("change", clear);
    return () => false;
  }
  const prompt = document.createElement("dialog");
  prompt.id = "rotateDevice";
  prompt.setAttribute("aria-label", "Rotate your device");
  prompt.innerHTML = `<div aria-hidden="true">↻</div><b>Rotate your device</b><span>Turn your screen ${upright ? "upright" : "sideways"} to play.</span><button data-fullscreen>Fullscreen</button>`;
  document.body.append(prompt);
  prompt.oncancel = (e) => e.preventDefault();
  // A native room-code keyboard may shorten the viewport without rotating the phone.
  const blocked = () => {
    if (
      upright &&
      document.activeElement?.matches("#raceRoom input") &&
      screen.orientation?.type.startsWith("portrait")
    )
      return false;
    return portrait.matches !== upright;
  };
  const sync = () => {
    clear();
    if (blocked()) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (!prompt.open) prompt.showModal();
    } else prompt.close();
  };
  portrait.addEventListener("change", sync);
  sync();
  if (upright) {
    screen.orientation?.addEventListener("change", sync);
    document
      .querySelector("#raceRoom input")
      ?.addEventListener("blur", () => requestAnimationFrame(sync));
  }
  return blocked;
}
