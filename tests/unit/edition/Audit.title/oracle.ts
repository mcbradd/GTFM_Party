import { coverageCheck } from "../Audit.family/verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.title",
  source: "direction.md:21-107",
  requirements: "c025ac28f0c5cc54ea1acfbc7557e9f5ca41bbeb14fb10cc7c05ab97e4e3edd7",
  contrasts: "60fbb700033d11a43e4e614843c0dcbe3cc5c354dba2595a58d571e703faaecf",
  obligations: [
    ["scales", "21-27", "Viewer"],
    ["ready", "31-35", "Visitor"],
    ["intervention", "36", "Visitor"],
    ["recovery", "37-38", "Guest"],
    ["takes", "40", "Operator"],
    ["counterfactual", "42-48", "World author"],
    ["ferry", "50", "Courier"],
    ["silhouette", "54-61", "Artist"],
    ["grammar", "65-72", "Guest"],
    ["opening", "76-81", "Player"],
    ["discovery", "82-85", "Courier"],
    ["stake", "87-89", "Rival"],
    ["cast", "93-102", "Viewer"],
    ["overlap", "104-106", "Viewer"],
  ],
});
