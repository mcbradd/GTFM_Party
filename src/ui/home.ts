import { drawSky } from "../chibinauts/art/world";
import { sceneSlots } from "../games/edition/studioStorage";
import { temporary, temporaryNotice } from "./settings/saveAccess";

// Preserve module initialization order.

import { showCover } from "./cover";
import { prepareExplore } from "./explore";
import { bindMenuInput } from "./input/menu";
import { applyDisplaySettings } from "./settings/display";
import { bindHomeNavigation } from "./surfaces";

// Paint the same illustrated landscape as the course without running a second match.
export function prepareHome(room: HTMLDialogElement) {
  applyDisplaySettings();
  const canvas = document.createElement("canvas");
  canvas.width = 1440;
  canvas.height = 810;
  const context = canvas.getContext("2d");
  if (context) {
    drawSky(context, canvas.width, canvas.height, 0, 0);
    room.style.setProperty("--menu-world", `url(${canvas.toDataURL("image/webp")})`);
  }
  const settings = room.querySelector<HTMLButtonElement>("#homeSettings");

  const dev = room.querySelector<HTMLDetailsElement>("#devPanel");
  const tools = room.querySelector(".homeTools");
  if (!settings || !dev || !tools) throw new Error("Missing menu controls");
  prepareExplore(room, sceneSlots());
  bindMenuInput(room);
  bindHomeNavigation(room, settings, dev);
  tools.append(dev);
  const heading = room.querySelector("h2");
  if (heading) {
    const head = document.createElement("div");
    head.className = "homeHead";
    heading.before(head);
    head.append(heading, tools);
  }
  room.querySelector("form button")?.setAttribute("autofocus", "");
  if (temporary) {
    const notice = document.createElement("p");
    notice.textContent = temporaryNotice;
    room.querySelector("form")?.before(notice);
  }
  showCover(room);
  dev.addEventListener("toggle", () => {
    if (dev.open) dev.scrollIntoView({ block: "nearest" });
    else if (room.open && room.querySelector("form:not([hidden])")) {
      // History may restore the scroll offset of the taller, expanded panel.
      // Focusing its already-focused summary alone leaves the control clipped.
      requestAnimationFrame(() => {
        if (!dev.open && room.open && room.contains(document.activeElement)) room.scrollTop = 0;
      });
    }
  });
}
