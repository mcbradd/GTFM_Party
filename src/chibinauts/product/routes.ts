import type { PartyRoute } from "../../games/edition/product";

export const routes = [
  { name: "The Long Estuary", seed: 26, supplies: ["log", "floating drum", "plank"] },
] as const satisfies readonly PartyRoute[];
