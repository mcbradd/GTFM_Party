import { drawSky } from "../chibinauts/art/world";
import { sceneSlots } from "../games/edition/studioStorage";
import { showCover } from "./cover";
import { prepareExplore } from "./explore";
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
  bindHomeNavigation(room, settings, dev);
  tools.append(dev);
  showCover(room);
  dev.addEventListener("toggle", () => {
    if (dev.open) dev.scrollIntoView({ block: "nearest" });
  });
}
