import { openDisplaySettings } from "./settings/display";

type Layer = "dev" | "settings" | "defaults" | "soundDefaults";

const menuReturns = new WeakSet<PopStateEvent>();
export function isMenuReturn(event: PopStateEvent) {
  return menuReturns.has(event);
}

// This instance owns only user-opened menu layers, never entry URLs or sessions.
// Keep the form and pending edits in place. History only needs the layer names.
export function bindHomeNavigation(
  room: HTMLDialogElement,
  settings: HTMLButtonElement,
  dev: HTMLDetailsElement,
) {
  const summary = dev.querySelector("summary");
  if (!summary) throw new Error("Missing Dev panel summary");
  const controller = new AbortController();
  const { signal } = controller;
  const owner = performance.timeOrigin;
  let stack: Layer[] = [];
  let returning = false;
  let userDev = false;
  let editor: HTMLDialogElement | null = null;
  let reset: HTMLDialogElement | null = null;
  const observer = new MutationObserver(sync);
  const watch = (node: HTMLElement) => observer.observe(node, { attributeFilter: ["open"] });
  watch(dev);
  watch(room);
  const form = room.querySelector("form");
  if (form) observer.observe(form, { attributeFilter: ["hidden"] });

  function openSettings() {
    openDisplaySettings(settings);
    editor = document.querySelector<HTMLDialogElement>("#displaySettings");
    reset = editor?.querySelector("dialog") ?? null;
    if (editor) watch(editor);
    if (reset) watch(reset);
  }

  function sync() {
    if (!room.open || form?.hidden) {
      observer.disconnect();
      controller.abort();
      // Admission takes over history. Keep Settings usable in the waiting room.
      settings.onclick = () => openDisplaySettings(settings);
      // The focused Host or Join control just disappeared. Land on a
      // non-destructive action, never Start or Leave.
      if (room.open && form?.hidden) settings.focus();
      return;
    }
    if (returning) return;
    const layers: Layer[] = [];
    if (dev.open && userDev) layers.push("dev");
    if (!dev.open) userDev = false;
    if (editor?.open) layers.push("settings");
    if (reset?.open) layers.push(reset.dataset.kind === "sound" ? "soundDefaults" : "defaults");

    // Native Escape, Apply, Cancel and the summary can dismiss a layer directly.
    // Consume its entry before recording another user action.
    if (layers.length < stack.length) {
      returning = true;
      // Admission can replace this layer's history entry before the
      // browser delivers popstate. Tag only the pending return, even
      // if the navigation controller below has handed off to the room.
      window.addEventListener("popstate", (event) => menuReturns.add(event), { once: true });
      history.go(layers.length - stack.length);
    }
    while (layers.length > stack.length) {
      try {
        const next = layers.slice(0, stack.length + 1);
        history.pushState({ ...history.state, homeSurfaces: { owner, layers: next } }, "");
        stack = next;
      } catch {
        // A blocked history write must not send Escape back to another page.
        break;
      }
    }
  }

  function traverse(event: PopStateEvent) {
    if (!room.open || form?.hidden) return;
    const entry = event.state?.homeSurfaces;
    const previous = stack;
    stack = entry?.owner === owner ? entry.layers : [];
    if (returning) {
      returning = false;
      sync();
      return;
    }
    // Restore the same controls on Forward. Closing the dialogs runs their
    // normal cancellation handlers, including preview rollback and focus.
    if (!stack.includes("defaults") && !stack.includes("soundDefaults")) reset?.close();
    if (!stack.includes("settings")) editor?.close();
    if (previous.includes("dev") && !stack.includes("dev")) {
      dev.open = false;
      summary?.focus();
    }
    if (stack.includes("dev")) {
      userDev = true;
      dev.open = true;
    }
    restoreDialogs();
  }

  function restoreDialogs() {
    if (stack.includes("settings") && !editor?.open) {
      // An immediate Forward may precede the editor's queued close event.
      // Wait for its normal rollback and removal before reopening.
      if (editor?.isConnected) {
        editor.addEventListener("close", restoreDialogs, { once: true, signal });
        return;
      }
      openSettings();
    }
    const sound = stack.includes("soundDefaults");
    if ((stack.includes("defaults") || sound) && !reset?.open) {
      const trigger = editor?.querySelector<HTMLButtonElement>(sound ? ".soundReset" : ".defaults");
      trigger?.focus();
      trigger?.click();
    }
  }

  settings.onclick = () => {
    openSettings();
    sync();
  };
  summary.addEventListener(
    "click",
    () => {
      userDev = true;
    },
    { signal },
  );
  room.addEventListener(
    "cancel",
    () => {
      if (!dev.open) return;
      dev.open = false;
      summary.focus();
    },
    { signal },
  );
  window.addEventListener("popstate", traverse, { signal });
}
