import { coverageCheck } from "../Audit.family/verifier.ts";

// Authority from #3 .1 at 1be3960, independent of this receipt.
// requirements binds production.md 36–78 and the cited source range (LF line arrays).
// contrasts binds the five trimmed columns of decision.md in row order.
export const examine = coverageCheck({
  order: "Audit.release",
  source: "verification.md:412-456",
  requirements: "fa6c145fae4650e3bdb4f293a197308302a6bcd1ee564847f39fa47733bff382",
  contrasts: "ed342f4c74ae9dd7a4abedcfcc355c6a2c7acd51a16d25b7833ab8e5ffeebc01",
  obligations: [
    ["platform", "416", "Integrator"],
    ["entry", "417", "Visitor"],
    ["lineage", "418", "Release"],
    ["workflow", "418", "Builder"],
    ["welcome", "418", "Guide"],
    ["bytes", "419", "Release"],
    ["long-room", "420", "Guest"],
    ["report", "421", "Archive"],
    ["panel", "425", "Executive"],
    ["first-contact", "427", "Reviewer"],
    ["return", "429", "Reviewer"],
    ["disciplines", "433-442", "Executive"],
    ["ballot", "444-446", "Moderator"],
    ["drift", "448", "Release"],
    ["cost", "450-452", "Producer"],
    ["failure", "454", "Executive"],
  ],
});
