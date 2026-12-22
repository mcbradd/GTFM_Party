import { courier, names, portrait, pressColors } from "../../games/edition/couriers";
import type { PartyOptions } from "../../games/edition/product";
import { routes } from "./routes";
import { recordProof } from "./storage";

export default {
  crew: { names, colors: pressColors, portrait, draw: courier },
  routes,
  mountPage() {
    const query = new URLSearchParams(location.search);
    if (location.hash || [...query.keys()].some((key) => key !== "library" && key !== "features"))
      return false;
    void import("./pages")
      .then(({ mount }) => mount(query.get("library")))
      .catch(() => {
        document.body.textContent = "Chibinauts could not load. Refresh to retry.";
        document.body.hidden = false;
      });
    return true;
  },
  onStudioFinish(opening, tick) {
    const id = new URLSearchParams(location.search).get("commission");
    if (!id || !tick || !/^[0-7]\.[0-5]$/.test(id)) return;
    const [station, variant] = id.split(".").map(Number);
    void import("./catalog").then(({ verifiesCommission }) => {
      if (verifiesCommission(new URL(opening).hash, station, variant)) recordProof(id, tick);
    });
  },
} satisfies PartyOptions;
