import adapter from "virtual:game-product";
import { gameRoute, reloadForFragment } from "./games/edition/routes";
import { exploreFailure, exploreReturn } from "./ui/explore";
import { applyDisplaySettings } from "./ui/settings/display";

applyDisplaySettings();
const { entry, allowProduct } = gameRoute(new URL(location.href), history.state?.partyMatch?.url);
if (entry === "estuary") {
  import("./games/edition/atlas/room.ts")
    .then(({ estuaryRoom }) => estuaryRoom(adapter))
    .catch(exploreFailure);
} else if (entry === "quick") {
  import("./games/edition/quickSession.ts")
    .then(({ playQuick }) => playQuick(adapter))
    .catch(exploreFailure);
} else if (entry === "classic") {
  import("./classic.ts").then(exploreReturn).catch(exploreFailure);
} else {
  window.addEventListener("hashchange", () => {
    if (reloadForFragment(entry, location.hash)) location.reload();
  });
  if (allowProduct && adapter.mountPage?.()) {
    document.body.hidden = false;
    // The product mounts the library asynchronously after accepting the route.
    void import("./ui/input/gamepad").then(({ bindGamepad }) => bindGamepad());
  } else {
    const start =
      entry === "crossing"
        ? import("./games/edition/crossing.ts").then(({ play }) => play())
        : import("./games/edition/party.ts").then(({ play }) => play(adapter)).then(exploreReturn);
    start.catch(exploreFailure);
  }
}
