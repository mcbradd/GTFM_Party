import { coverageCheck } from "../Audit.family/verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.time",
  source: "verification.md:217-281",
  requirements: "686c5c6310ac8786140c315b2c16fc2c2d92d925875a986a9de5d784c7859d87",
  contrasts: "1adde191f3eaaf05edebeb57f5fe42783f731a753ec3df03436ca016ec392d2b",
  obligations: [
    ["clocks", "219-221", "Host"],
    ["directions", "222-223", "Transport"],
    ["inversion", "224-225", "Guest"],
    ["inventory", "229-237", "Examiner"],
    ["pairs", "239-241", "Operator"],
    ["rank", "243", "Analyst"],
    ["cost", "245-251", "Producer"],
    ["grant", "255-257", "Controller"],
    ["aligned", "258-261", "Buyer"],
    ["custody", "265", "Buyer"],
    ["ruling", "266", "Analyst"],
    ["ceiling", "267-268", "Guest"],
    ["lead", "272-273", "Defender"],
    ["vacancy", "274-275", "Controller"],
    ["opportunity", "276-278", "Guest"],
    ["abuse", "279-280", "Examiner"],
  ],
});
