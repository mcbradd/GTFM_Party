import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/bangers/latin-400.css";
import "@fontsource/space-mono/latin-400.css";
import "./ui/style.css";
import { toggle } from "./audio/signal";
import { mount } from "./scenes/title";

declare const __BUILD__: { version: string; sha: string; time: string };
const { version, sha, time } = __BUILD__;
const label = document.querySelector("#version") as HTMLElement;
label.textContent = `v${version} / ${sha.slice(0, 7)}`;
const clock = document.querySelector("time") as HTMLTimeElement;
clock.dateTime = time;
clock.textContent = `BUILT ${new Date(time).toLocaleString(undefined, {
  dateStyle: "short",
  timeStyle: "long",
})}`;
const button = document.querySelector("button") as HTMLButtonElement;
button.onclick = () => {
  const enabled = toggle();
  button.setAttribute("aria-pressed", String(enabled));
  const state = button.querySelector("b") as HTMLElement;
  state.textContent = enabled ? "ON" : "OFF";
};
mount();

import "./games/gtfm_party/shell.css";
import { boot } from "./games/gtfm_party/shell.ts";

boot();
