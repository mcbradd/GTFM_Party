import { coverageCheck } from "./verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.family",
  source: "content.md:378-389",
  requirements: "a23d88b227863e872833875364d11b68555924d36982a88b68add16eb859abab",
  contrasts: "4d054a2a4276461bb67e5467fc9e52684ad5a4c4eb1700f664e0a5779d02551b",
  obligations: [
    ["custody", "382", "Archive"],
    ["rivals", "383", "Reviewer"],
    ["phrase", "384", "Maker"],
    ["independence", "384", "Examiner"],
    ["screen", "385", "Survey"],
    ["starts", "385", "Runner"],
    ["crossing", "385", "Courier"],
    ["stories", "386", "Commissioner"],
    ["pictures", "386", "Illustrator"],
    ["cold", "387", "Guest"],
    ["ledger", "389", "Archive"],
  ],
});
