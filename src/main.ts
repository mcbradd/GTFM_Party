import "./chibinauts/art/fonts.css";
import adapter from "virtual:game-product";
import { gameRoute, reloadForFragment } from "./games/edition/routes";
import { applyDisplaySettings } from "./ui/settings/display";

applyDisplaySettings();
const { entry, allowProduct } = gameRoute(new URL(location.href), history.state?.partyMatch?.url);
if (entry === "classic") {
  import("./classic.ts");
} else {
  window.addEventListener("hashchange", () => {
    if (reloadForFragment(entry, location.hash)) location.reload();
  });
  if (allowProduct && adapter.mountPage?.()) {
    document.body.hidden = false;
  } else {
    const start =
      entry === "crossing"
        ? import("./games/edition/crossing.ts").then(({ play }) => play())
        : import("./games/edition/party.ts").then(({ play }) => play(adapter));
    start.catch(() => {
      document.body.innerHTML =
        'Could not load the crossing. <a href="">Retry</a> or <a href="?classic">play Classic</a>.';
      document.body.hidden = false;
    });
  }
}
