import type { PartyRoute } from "../../games/edition/product";

export const routes = [
  { name: "The Long Estuary", seed: 26, supplies: ["log", "floating drum", "plank"] },
  {
    name: "The Hanging Line",
    seed: 87,
    supplies: ["wooden ladder", "grappling gun", "tiny crate"],
  },
  { name: "The Night Exchange", seed: 168, supplies: ["lamp", "spring", "iron ladder"] },
] as const satisfies readonly PartyRoute[];
