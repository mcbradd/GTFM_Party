import "./landscape.css";

export const touchScreen =
  navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;

async function enterFullscreen() {
  if (!document.fullscreenElement) {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // The viewport layout and rotation gate work without fullscreen permission.
    }
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock(mode: "landscape"): Promise<void>;
    };
    await orientation.lock("landscape");
  } catch {
    // Unsupported on some phones and embedded browsers.
  }
}

export function landscapePrompt(
  clear: () => void,
  playSelector = "main",
  startSelector = "button, canvas",
) {
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        target.closest("[data-fullscreen]") ||
        (!document.fullscreenElement && target.closest(startSelector))
      )
        void enterFullscreen();
    },
    true,
  );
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
  const prompt = document.createElement("dialog");
  prompt.id = "rotateDevice";
  prompt.setAttribute("aria-label", "Rotate your device");
  prompt.innerHTML = `<div aria-hidden="true">↻</div><b>Rotate your device</b><span>Turn your screen sideways to play.</span><button data-fullscreen>Fullscreen</button>`;
  document.body.append(prompt);
  prompt.oncancel = (e) => e.preventDefault();
  const portrait = matchMedia("(orientation: portrait)");
  const sync = () => {
    clear();
    if (portrait.matches) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (!prompt.open) prompt.showModal();
    } else prompt.close();
  };
  portrait.addEventListener("change", sync);
  sync();
  return () => portrait.matches;
}
