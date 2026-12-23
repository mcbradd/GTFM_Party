import "./roomExit.css";
import { isMenuReturn } from "./surfaces";

// Preserve the existing document, seat, and input until a departure is confirmed.
// Never push a second join URL when Back is canceled or a guest reconnects.
export function guardRoomExit(home: string, release: () => void, leave: () => void) {
  const marker = { roomSession: performance.timeOrigin };
  const here = location.href;
  if (history.state?.homeSurfaces || history.state?.roomSession) {
    history.replaceState(marker, "", here);
  } else {
    history.replaceState(null, "", home);
    history.pushState(marker, "", here);
  }
  const controller = new AbortController();
  const { signal } = controller;
  let prompt: HTMLDialogElement | undefined;
  function dispose() {
    controller.abort();
    prompt?.remove();
    prompt = undefined;
  }
  function ask() {
    if (signal.aborted || prompt) return;
    const trigger = document.activeElement;
    release();
    const dialog = document.createElement("dialog");
    prompt = dialog;
    dialog.id = "roomExit";
    dialog.setAttribute("aria-labelledby", "roomExitTitle");
    dialog.setAttribute("aria-describedby", "roomExitNotice");
    dialog.innerHTML = `<h2 id="roomExitTitle">Leave this room?</h2>
    <p id="roomExitNotice">Leaving discards unfinished text. If you host, leaving closes the room for everyone.</p>
    <form method="dialog"><button value="stay" autofocus>Stay</button><button value="leave">Leave room</button></form>`;
    dialog.onkeydown = (event) => {
      event.stopPropagation();
      // Back may open this prompt without a fresh user activation. Escape
      // would then cancel the lobby in the same native close-watcher group.
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
      event.preventDefault();
      if (!event.repeat) dialog.close("stay");
    };
    // Modal focus restoration precedes the queued close event. Settle in
    // the current microtask checkpoint before another Tab or Escape arrives.
    const closed = new MutationObserver(() => {
      if (dialog.open) return;
      closed.disconnect();
      dialog.remove();
      prompt = undefined;
      if (signal.aborted) return;
      if (dialog.returnValue === "leave") {
        dispose();
        leave();
      } else if (
        document.activeElement === document.body &&
        trigger instanceof HTMLElement &&
        trigger.isConnected
      ) {
        trigger.focus({ preventScroll: true });
      }
    });
    document.body.append(dialog);
    dialog.showModal();
    closed.observe(dialog, { attributeFilter: ["open"] });
  }
  window.addEventListener(
    "popstate",
    (event) => {
      // Stay on the current session URL even when the guest's seat link changed.
      history.pushState(marker, "", currentUrl);
      if (isMenuReturn(event)) return;
      if (prompt) return prompt.close("stay");
      const layer =
        document.querySelector<HTMLDialogElement>(
          "#displaySettings dialog[open], #terrainInspector[open], #studioLibrary[open]",
        ) ?? document.querySelector<HTMLDialogElement>("#displaySettings[open]");
      if (layer) layer.close();
      else ask();
    },
    { signal },
  );
  let currentUrl = here;
  window.addEventListener("pagehide", dispose, { signal });
  return {
    ask,
    dispose,
    rejoin(url: string) {
      history.replaceState(marker, "", url);
      currentUrl = location.href;
    },
  };
}
