import { coverageCheck } from "../Audit.family/verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.force",
  source: "technology.md:156-189",
  requirements: "d394835441726e723e93c21467fe78d08a6dda91140b8665699b9ac594aa1a62",
  contrasts: "4197219fdb2270f1a0a3f19158b17cd366d3844b9c6b445da514e17e07c98e26",
  obligations: [
    ["units", "158", "Worker"],
    ["claim", "162", "Maker"],
    ["load", "163", "Rider"],
    ["speed", "163", "Worker"],
    ["tension", "164", "Mechanic"],
    ["sweep", "165", "Courier"],
    ["contact", "166", "Receiver"],
    ["finish", "167", "Courier"],
    ["publish", "168", "Worker"],
    ["damping", "170", "Listener"],
    ["shells", "172", "Striker"],
    ["travel", "176", "Courier"],
    ["handle", "177", "Operator"],
    ["pressure", "178", "Maker"],
    ["clear", "179", "Courier"],
    ["creature", "183", "Creature"],
    ["runner", "185", "Contestant"],
    ["atlas", "187", "Planner"],
  ],
});
