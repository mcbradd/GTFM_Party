import { coverageCheck } from "../Audit.family/verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.service",
  source: "community.md:136-176",
  requirements: "24dfd1d2e179d7969c7bf3a2fba443e59e004de9316b39bc589fe9e1b919e9db",
  contrasts: "f1726b45e976579b4bc75d4860e087790d35f5773c06dbc6ae38492a8411aaef",
  obligations: [
    ["cuts", "138-140", "Producer"],
    ["reserve", "142", "Steward"],
    ["queue", "144", "PressEditor"],
    ["entry", "146", "Visitor"],
    ["identity", "148", "Archive"],
    ["pending", "150-152", "Contributor"],
    ["finding", "153", "Examiner"],
    ["playable", "154", "Release"],
    ["credit", "156-158", "Archive"],
    ["report", "160-162", "Release"],
    ["value", "164", "Producer"],
    ["comparison", "168-170", "Analyst"],
    ["renewal", "172-174", "Producer"],
  ],
});
