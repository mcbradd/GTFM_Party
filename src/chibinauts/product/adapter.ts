import { courier, names, portrait, pressColors } from "../../games/edition/couriers";
import type { PartyOptions } from "../../games/edition/product";
import { preferences } from "../../ui/settings/store";
import { drawExpedition, expeditionPass } from "../art";
import { routes } from "./routes";
import "../art/style.css";
import "./routes.css";

// The lobby and painter retain these callbacks before Settings opens. Read
// the local choice at paint time without rebuilding the room or its roster.
export default {
  routes,
  mountPage() {
    const query = new URLSearchParams(location.search);
    const library = query.get("library");
    if (
      location.hash ||
      query.getAll("library").length !== 1 ||
      !library ||
      !["fieldbook", "studio", "index", "guide", "community"].includes(library) ||
      [...query.keys()].some((key) => !["library", "features", "rev"].includes(key))
    )
      return false;
    document.body.replaceChildren();
    void import("./pages")
      .then(({ mount }) => mount(library))
      .catch(() => {
        document.body.innerHTML =
          '<p>Library unavailable. <a href="">Retry</a> or <a href="?">return to the main menu</a>.</p>';
        document.body.hidden = false;
      });
    return true;
  },
  onStudioFinish(opening, tick) {
    const ids = new URLSearchParams(location.search).getAll("commission");
    if (
      ids.length !== 1 ||
      !/^[0-7]\.[0-5]$/.test(ids[0]) ||
      !Number.isSafeInteger(tick) ||
      tick <= 0
    )
      return;
    const [station, variant] = ids[0].split(".").map(Number);
    void Promise.all([import("./catalog"), import("./storage")]).then(([catalog, storage]) => {
      if (catalog.verifiesCommission(new URL(opening).hash, station, variant))
        storage.recordProof(ids[0], tick);
    });
  },
  crew: {
    names,
    colors: pressColors,
    portrait(seat) {
      return preferences.draft.presentation === "Chibinauts"
        ? expeditionPass(seat)
        : portrait(seat);
    },
    draw(...args) {
      if (preferences.draft.presentation === "Chibinauts") drawExpedition(...args);
      else courier(...args);
    },
  },
} satisfies PartyOptions;
