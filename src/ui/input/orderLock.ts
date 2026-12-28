// Mouse and keyboard share one scheme. A direct change of scheme can
// present a paid ticket, but must never also buy it.
type Scheme = "keys" | "touch" | "pad";
export function orderLock(root: HTMLElement, commit: () => void) {
  let scheme: Scheme | undefined;
  let version = 0,
    shown = -1;
  let press: { id: number; version: number; released: boolean } | undefined;
  const lock = () => root.querySelector<HTMLButtonElement>("#lock");
  function present() {
    const next = ++version;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (version === next) shown = next;
      }),
    );
  }
  function again() {
    const status = root.querySelector("#status");
    if (status && !lock()?.disabled) status.textContent = "Confirm again";
    present();
  }
  function arm(next: Scheme) {
    const changed = scheme !== undefined && scheme !== next;
    scheme = next;
    if (lock()?.disabled !== false) return false;
    if (changed || shown !== version) {
      again();
      return false;
    }
    return true;
  }
  function cancel() {
    press = undefined;
  }
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", cancel);
  root.addEventListener("pointercancel", cancel, true);
  root.addEventListener(
    "pointerdown",
    (e) => {
      cancel();
      if (!e.isPrimary || e.button !== 0) return;
      const next = e.pointerType === "mouse" ? "keys" : "touch";
      if (e.target !== lock()) scheme = next;
      else if (arm(next)) press = { id: e.pointerId, version, released: false };
    },
    true,
  );
  root.addEventListener(
    "pointerup",
    (e) => {
      if (press?.id === e.pointerId) press.released = e.target === lock();
    },
    true,
  );
  root.addEventListener(
    "lostpointercapture",
    (e) => {
      if (press?.id === e.pointerId && !press.released) cancel();
    },
    true,
  );
  root.addEventListener(
    "keydown",
    (e) => {
      cancel();
      if (e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === "Enter" || e.key === " ") {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        if (e.target === lock()) {
          e.preventDefault();
          if (arm("keys")) commit();
          return;
        }
      } else if (
        !["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
      )
        return;
      scheme = "keys";
    },
    true,
  );
  root.addEventListener("click", (e) => {
    if (e.target !== lock()) return;
    const contact = press;
    cancel();
    // Native keyboard activation is handled on its fresh edge above.
    // Detail zero also permits an assistive click without pointer events.
    if (e.detail === 0) {
      if (arm("keys")) commit();
      return;
    }
    if (
      !contact?.released ||
      contact.version !== version ||
      (e instanceof PointerEvent && e.pointerId >= 0 && e.pointerId !== contact.id)
    ) {
      again();
      return;
    }
    if (!lock()?.disabled) commit();
  });
  function pad(key: string) {
    cancel();
    if (key === "select" && document.activeElement === lock()) {
      if (arm("pad")) commit();
      return true;
    }
    if (["select", "left", "right", "up", "down"].includes(key)) scheme = "pad";
    return false;
  }
  return { present, pad };
}
