import { coverageCheck } from "../Audit.family/verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.rooms",
  source: "technology.md:215-368",
  requirements: "0515b5e5ff0220b71d3c3a94912936d6788aa8dbf2fa50e943c458a16a587e2c",
  contrasts: "6c3b7ad972a744f09fb80f04c37f1f36a9a6c499fb092ca78dd3df73792bec4b",
  obligations: [
    ["authority", "217", "Host"],
    ["invite", "221-223", "Guest"],
    ["binding", "224-225", "Host"],
    ["ingress", "229-231", "Adapter"],
    ["latency", "233-238", "Transport"],
    ["resync", "240-244", "Guest"],
    ["sealed-prefix", "248-253", "Host"],
    ["restart", "255-259", "Controller"],
    ["aligned", "261-266", "Guest"],
    ["purchase", "270-276", "Buyer"],
    ["joint-plan", "280-286", "Defender"],
    ["warning", "288-294", "Guest"],
    ["emergency", "296-304", "Controller"],
    ["traffic", "306-308", "Transport"],
    ["checkpoint", "312-321", "Archive"],
    ["history", "323-331", "Archive"],
    ["fault", "337-343", "Guest"],
    ["branch", "345-355", "Returning guest"],
    ["milestone", "357-363", "Host"],
    ["save", "365-367", "Worker"],
  ],
});
