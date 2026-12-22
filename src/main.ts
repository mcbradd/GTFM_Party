import "./chibinauts/art/fonts.css";
import adapter from "virtual:game-product";
const params = new URLSearchParams(location.search);
if (
  params.get("game") === "classic" ||
  ["classic", "board", "tactic"].some((key) => params.has(key))
) {
  import("./classic.ts");
} else {
  const handoff =
    params.has("handoff") ||
    params.has("solo") ||
    location.hash.startsWith("#challenge=") ||
    history.state?.partyMatch?.url === location.href;
  // Opening a copied challenge on the same path can be a fragment-only navigation.
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#race=") || (!handoff && location.hash.startsWith("#challenge=")))
      location.reload();
  });
  if (!location.hash.startsWith("#race=") && adapter.mountPage?.()) {
    document.body.hidden = false;
  } else {
    const start = handoff
      ? import("./games/edition/crossing.ts").then(({ play }) => play())
      : import("./games/edition/party.ts").then(({ play }) => play(adapter));
    start.catch(() => {
      document.body.innerHTML =
        'Could not load the crossing. <a href="">Retry</a> or <a href="?classic">play Classic</a>.';
      document.body.hidden = false;
    });
  }
}
