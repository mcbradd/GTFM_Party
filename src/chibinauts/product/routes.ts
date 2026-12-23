import type { PartyRoute } from "../../games/edition/product";

export const routes = [
  { name: "The Long Estuary", seed: 26, supplies: ["log", "floating drum", "plank"] },
  {
    name: "The Hanging Line",
    seed: 87,
    supplies: ["wooden ladder", "grappling gun", "tiny crate"],
  },
] as const satisfies readonly PartyRoute[];
