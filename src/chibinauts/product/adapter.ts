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
