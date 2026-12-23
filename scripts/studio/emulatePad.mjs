export function emulatePad() {
  let current;
  Object.defineProperty(navigator, "getGamepads", { value: () => (current ? [current] : []) });
  window.padState = (buttons = [], axes = [0, 0, 0, 0]) => {
    const prior = !!current;
    current = buttons && {
      connected: true,
      index: 0,
      id: "Test controller",
      mapping: "standard",
      axes,
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i) })),
    };
    if (prior !== !!current)
      window.dispatchEvent(new Event(current ? "gamepadconnected" : "gamepaddisconnected"));
  };
  window.padState();
}
