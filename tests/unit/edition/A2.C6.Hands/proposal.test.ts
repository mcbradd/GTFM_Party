import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type Ledger = {
  sent: number;
  arrived: number;
  locked: number;
  debited: number;
  defaulted: boolean;
};

const paid = { sent: 1, arrived: 1, locked: 1, debited: 1, defaulted: false };
const expired = { sent: 0, arrived: 0, locked: 0, debited: 0, defaulted: true };

function lastTick(navigated: Ledger, direct: Ledger) {
  assert.deepEqual(navigated, paid, "fresh South after navigation and paint sends once");
  assert.equal(direct.sent, 0, "direct switch at 899 must consume South without dispatch");
  assert.deepEqual(direct, expired, "no fresh confirmation before Orders closes");
}

test("Hands first-edge controls", () => {
  const direct = { ...expired };
  if (process.env.HANDS_DIRECT_MUTANT === "1") direct.sent = 1;
  lastTick(paid, direct);
  assert.throws(() => lastTick(paid, { ...expired, sent: 1 }), /without dispatch/);
  assert.throws(() => lastTick(expired, expired), /after navigation/);
});

type Trace = { events: string[]; observations: string[] };
type Packet = {
  packet: "C6.v1";
  owner: "Hands";
  input: { quote: object; cases: Record<string, string[]> };
  expected: { cases: Record<string, string[]>; ledger: Record<string, Ledger> };
  refusals: { case: string; reason: string }[];
};

// Each input event has one corresponding observation. Pair them by index to
// reject a correct ending obtained by spending or moving on the wrong edge.
function checkTrace(id: string, trace: Trace, pairs: [string, string][]) {
  assert.deepEqual(
    trace.events,
    pairs.map(([event]) => event),
    id + " input",
  );
  assert.deepEqual(
    trace.observations,
    pairs.map(([, result]) => result),
    id + " outcome",
  );
}

function examine(p: Packet) {
  assert.equal(p.packet, "C6.v1");
  assert.equal(p.owner, "Hands");
  assert.deepEqual(Object.keys(p).sort(), ["expected", "input", "owner", "packet", "refusals"]);
  assert.deepEqual(Object.keys(p.input).sort(), ["cases", "quote"]);
  assert.deepEqual(Object.keys(p.expected).sort(), ["cases", "ledger"]);
  assert.deepEqual(p.input.quote, {
    seat: "Quill",
    role: "scout",
    epoch: 2,
    binding: 3,
    phase: "Orders",
    lastTick: 899,
    action: "Lock",
    route: ["Windbreak", "Cracked Summit", "Runner Shed"],
    costFare: 1,
    extraSteps: 1,
    mark: "Sail",
    passingClaim: false,
    accessibleName: "Lock to Runner Shed for 1 Fare, vote Sail",
    optionalProseVisible: false,
    fallback: "published free route",
  });
  const ids: string[] = [];
  function trace(id: string, ...pairs: [string, string][]) {
    ids.push(id);
    checkTrace(id, { events: p.input.cases[id], observations: p.expected.cases[id] }, pairs);
  }
  trace(
    "navigate",
    ["touch select", "trip selected"],
    ["pad neutral", "ready"],
    ["pad right", "focus Lock once"],
    ["paint pad quote", "Lock armed"],
    ["899 South down", "send Q7 once"],
    ["switch to touch and press Lock", "Q7 pending, same quote and deadline"],
    ["Q7 custody before cutoff", "waiting, zero reserved"],
    ["Q7 accepted", "locked, reserve 1 Fare"],
    ["Q7 duplicate and late custody", "still locked, reserve unchanged"],
    ["reveal", "pay 1 Fare, Sail"],
  );
  trace(
    "direct",
    ["touch focus Lock", "trip selected"],
    ["pad neutral", "ready"],
    ["899 South down", "Confirm again"],
    ["paint pad quote with South held", "release required"],
    ["900 South up", "timeout, published free route"],
  );
  lastTick(p.expected.ledger.navigate, p.expected.ledger.direct);
  assert.deepEqual(p.expected.ledger, {
    navigate: paid,
    direct: expired,
    late: { ...expired, sent: 1, arrived: 1 },
  });
  trace(
    "late",
    ["keys focus Lock and paint", "desktop armed"],
    ["899 mouse down up click Lock", "send Q8 once"],
    ["Q8 arrives exactly at cutoff", "expired, Fare kept, published free route"],
  );
  trace(
    "review",
    ["pad focus Lock and paint", "pad armed"],
    ["touch Lock down up click", "Confirm again"],
    ["paint touch quote", "touch armed"],
    ["fresh touch Lock down up click", "send Q9 once"],
  );
  for (const term of ["price", "target generation", "binding"]) {
    trace(
      term,
      ["mouse down Lock on painted quote", "contact captured"],
      ["change " + term, "cancel activation"],
      ["mouse up and delayed click", "no send"],
      ["Enter before paint", "review required"],
      ["release Enter and paint legal revision", "desktop armed"],
      ["fresh Enter", "send revised order once"],
    );
  }
  trace(
    "offer",
    ["authority rejects stale Workshop offer", "no route, vote or fee, keep editable trip"],
    ["Travel only", "remove offer, retain private draft, no send"],
    ["paint trip without offer", "1 Fare, Sail, fresh Lock required"],
    ["fresh Lock while open", "send trip without offer once"],
  );
  trace(
    "exit",
    ["composition active, suggestions focused", "committed, range and pre-edit separate"],
    ["Tab to Back to play then Space down", "fence editor before blur, field focused, no Jump"],
    ["old compositionend, input, Enter and click", "ignore, no submit or disclosure"],
    ["Space repeat", "blocked until release"],
    ["fresh ArrowRight", "move right once"],
    ["Space up", "neutral, no Jump"],
    ["fresh Space", "Jump once"],
    ["reopen after safety", "review original range locally, no automatic insertion"],
  );
  trace(
    "displaced",
    ["touch down on suggestion", "editor owns contact"],
    ["alarm displaces row under finger", "cancel contact"],
    ["ready pad East", "Back to play, no Drop or movement"],
    ["old touch up and delayed click over Jump", "cleanup only"],
    ["fresh touch right", "move right once"],
  );
  trace(
    "revoked",
    ["warning acknowledged", "proof current"],
    ["focus obstructed at D closure", "revoke, block force"],
    ["late release after closure", "no repair or replacement"],
  );
  trace(
    "gap",
    ["D prefix missing closing sequence", "block force, vacancy unproved"],
    ["release at cutoff", "late, no rewrite"],
    ["attempt renewed Jump", "no invitation, interrupt if unresolved"],
  );
  trace(
    "ordinary",
    ["K-1 Jump down", "record edge"],
    ["K held", "record hold, no second edge"],
    ["end K still held", "seal prefix, block ordinary input"],
    ["old K+1 release", "cleanup only"],
    ["new epoch K+1 fresh Jump", "record fresh edge once"],
  );
  trace(
    "renewed",
    ["proven vacant slot, U=H+250ms", "forecast Jump"],
    ["H+700ms press", "too early"],
    ["H+750ms held at opening", "release then Jump"],
    ["release", "ready, no Jump"],
    ["H+900ms fresh press", "sample Jump once"],
    ["release and press again", "occupied, original stands"],
    ["proof and seal before H+1750ms", "acknowledge, wait"],
    ["common restart H+2000ms", "execute original once"],
  );
  for (const ms of [1350, 1500]) {
    trace(
      "sample" + ms,
      ["vacant, U=H+250ms, open H+750ms", "Jump now"],
      ["fresh Jump H+" + ms + "ms", "sample once"],
      ["proof and seal H+1600ms", "acknowledge, wait"],
      ["common restart H+2000ms", "execute once"],
    );
  }
  trace(
    "proofLate",
    ["vacant, U=H+250ms, open H+750ms", "Jump now"],
    ["fresh Jump H+1500ms", "sample once"],
    ["proof H+1750ms", "late, no certified execution or retry"],
  );
  for (const entries of [p.input.cases, p.expected.cases]) {
    assert.deepEqual(Object.keys(entries).sort(), [...ids].sort());
  }
  assert.deepEqual(p.refusals, [
    { case: "direct", reason: "A switch onto Lock consumes the gesture." },
    { case: "late", reason: "Arrival must precede the cutoff." },
    { case: "exit", reason: "The exit binding cannot also Jump." },
    { case: "revoked", reason: "Obstruction wins a closure tie." },
    { case: "gap", reason: "A missing closure does not prove vacancy." },
    { case: "renewed", reason: "A held press cannot fill the slot at opening." },
    { case: "proofLate", reason: "Proof at the receipt deadline is late." },
  ]);
}

test("Hands portable observations and hostile replays", () => {
  const bytes = readFileSync(new URL("./proposal.json", import.meta.url));
  const raw = bytes.toString("utf8");
  assert(raw.endsWith("\n") && !raw.includes("\r") && !raw.includes("\uFFFD"));
  const p: Packet = JSON.parse(raw);
  examine(p);
  for (const [id, index, wrong] of [
    ["navigate", 6, "debit on custody"],
    ["review", 3, "Confirm again"],
    ["target generation", 2, "send old target"],
    ["exit", 2, "send draft"],
    ["displaced", 3, "Jump"],
    ["revoked", 1, "apply force"],
    ["gap", 0, "invite"],
    ["ordinary", 3, "change prefix"],
    ["renewed", 2, "sample Jump once"],
    ["proofLate", 2, "execute"],
  ] as const) {
    const bad = structuredClone(p);
    bad.expected.cases[id][index] = wrong;
    assert.throws(() => examine(bad), new RegExp(id + " outcome"));
  }
});
