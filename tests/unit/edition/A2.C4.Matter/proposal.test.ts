import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { control } from "../../../../scripts/edition/cases/A2.C4.Matter/control.ts";

type Proposal = typeof control;
type Bell = Proposal["input"]["bell"];
type Take = Bell["trials"][number];
type Expectation = Proposal["expected"]["bell"]["trials"][number];

// Compare observations only. Each invocation has a complete single-take record.
function checkTake(t: Take, out: Expectation) {
  const unique = new Map(
    t.delivery.map((id) => {
      const source = t.sources.find((s) => s.id === id);
      assert(source, "missing source");
      return [id, source];
    }),
  );
  const notes = [...unique.values()];
  assert.equal(notes.length, t.score.length);
  const signals = notes.map((n) => n.signal).sort((a, b) => a - b);
  assert.deepEqual(out.attacks, signals, "lost or repeated onset");
  assert.deepEqual(out.marks, signals, "lost or repeated onset");
  assert.deepEqual(out.captions, signals, "lost or repeated onset");
  const steps: number[] = [];
  const progress: number[] = [];
  const brackets: number[] = [];
  for (const tick of [...new Set(notes.map((n) => n.tick))].sort((a, b) => a - b)) {
    const pitches = new Set(
      notes.filter((n) => n.tick === tick && n.response === "goal").map((n) => n.pitch),
    );
    if (pitches.size > 1) {
      brackets.push(tick);
      steps.length = 0;
    } else if (pitches.size === 1) {
      const [pitch] = pitches;
      if (pitch !== "LMH"[steps.length]) steps.length = 0;
      if (pitch === "LMH"[steps.length]) steps.push(tick);
    }
    progress.push(steps.length);
  }
  assert.deepEqual(out.progress, progress, "wrong progress");
  assert.deepEqual(out.brackets, brackets, "wrong bracket");
  assert.equal(out.next, "LMH"[steps.length] ?? "done");
  const [a, b, c] = steps;
  const resolved = steps.length === 3;
  const difference = resolved ? Math.abs(a - 2 * b + c) : null;
  assert.deepEqual(out.gaps, resolved ? [b - a, c - b] : []);
  assert.equal(out.difference, difference);
  const awake = t.wake !== null && t.wake <= c;
  const result =
    difference === null ? "retry" : awake ? "wake" : difference <= 15 ? "mastery" : "page";
  assert.equal(out.result, result, "wrong outcome");
  assert.equal(out.sleeper, awake ? "awake" : "asleep", "sleeper state");
  assert.equal(out.mastery, result === "mastery");
  assert.equal(out.page, result === "page" || result === "mastery");
}

function hearing(b: Bell) {
  const [first, middle, last] = b.uncertaintyMs;
  const error = first + 2 * middle + last + b.driftMs;
  return b.audio.map(({ picture, delayMs, ticks }) => {
    assert(delayMs.every((d) => d >= 0 && d <= 80));
    const [a, m, c] = picture.map((v, i) => v / 3 + delayMs[i]);
    const left = m - a;
    const right = c - m;
    if (Math.min(left, right) < -error) return "reject order";
    if (Math.min(left, right) <= error) return "remeasure";
    const heard = Math.abs(right - left);
    if (Math.abs(heard - 250) <= error) return "remeasure";
    const master = Math.abs(ticks[0] - 2 * ticks[1] + ticks[2]) <= 15;
    return master === heard <= 250 ? "agree" : "reject decision";
  });
}
function verify(p: Proposal) {
  const { bell, chain, command, current, receipts, contacts, deck, stop } = p.input;
  const out = p.expected;
  assert.equal(command.intent.target.slot, current.slot);
  assert(command.intent.target.generation < current.generation);
  assert.deepEqual(receipts, [out.receipt, out.receipt], "repeated disposition");
  assert.deepEqual(
    [out.receipt.state, out.cost, out.score, out.cues],
    ["refused", 0, 0, []],
    "recycled slot",
  );
  assert.deepEqual(chain[2].parents, [[chain[1].tick, chain[1].ordinal]]);
  assert.deepEqual(chain[1].parents, [[chain[0].tick, chain[0].ordinal]]);
  assert.deepEqual(
    out.credit,
    chain.map((c) => c.tick),
  );
  assert.deepEqual(out.withoutSupport, { observed: [111, 113], credit: [] }, "missing support");
  for (const [i, c] of contacts.entries()) {
    const witness = control.input.contacts[i];
    assert.deepEqual([c.owner, c.operator], [witness.owner, witness.operator], "wrong attribution");
    assert.deepEqual(
      c.contributors,
      c.parents.map((x) => x.id),
      "missing cause",
    );
    assert.equal(c.received, Math.max(0, c.energy - c.loss - c.damping), "energy mismatch");
    assert.equal(c.response, c.received >= c.threshold ? "accepted" : "damped", "energy mismatch");
    assert.equal(c.end - c.onset, c.sustainTicks);
  }
  const mandatory = contacts.map((c) => c.signal);
  assert.deepEqual(out.attacks, mandatory, "required attacks");
  assert.deepEqual(out.marks, mandatory);
  assert.deepEqual(out.captions, mandatory);
  assert.deepEqual(out.miss, [], "no contact");
  for (const [i, f] of out.frames.entries()) {
    const sample = deck.samples[i];
    for (const field of ["deck", "boot", "tool", "grip", "load"] as const)
      assert.equal(f[field], sample, "split sample");
    assert.equal(
      f.state,
      sample >= deck.detach ? "detached" : sample >= deck.acquire ? "held" : "pending",
    );
  }
  assert(stop.warning <= stop.support && stop.support <= stop.clear[0]);
  assert.equal(stop.clear[1], stop.D);
  assert(stop.D >= stop.warning + 60);
  assert(stop.pulses[0] === stop.D + stop.lead);
  assert.equal(stop.K, stop.D + 27);
  assert.equal(stop.continuation.through, stop.continuation.missing + 27);
  assert.equal(out.recovery.resume, stop.D, "wrong restart");
  assert.equal(out.recovery.keep, stop.continuation.occupied);
  assert.equal(out.recovery.repairOnly, stop.continuation.resume);
  assert(stop.O - stop.U >= 30 && stop.S - stop.O >= 30 && stop.early < stop.O);
  assert.deepEqual(
    out.recovery.alarmEligible,
    [stop.early, ...stop.alarmSamples].filter((t) => t >= stop.O && t <= stop.S),
  );
  assert(stop.vacancy.remainingWallTicks < 30 && !stop.vacancy.available && !stop.vacancy.carry);
  assert.equal(stop.vacancy.choice, null);
  assert.deepEqual(out.stop, control.expected.stop, "stop decision");
  for (const [i, t] of bell.trials.entries()) {
    assert.deepEqual(t.sources, control.input.bell.trials[i].sources, "wrong source");
    checkTake(t, out.bell.trials[i]);
  }
  assert.deepEqual(out.bell.audio, hearing(bell), "hearing verdict");
  assert.equal(bell.pause.activeMs + bell.pause.suspensionMs, bell.pause.grossMs);
  assert.deepEqual(
    out.bell.overflow,
    bell.stress.map((n) => n + bell.protected.length - bell.slots),
  );
  assert.deepEqual(p, control, "changed fixture");
}

test("C4 Matter | intact attribution, contact, support and Bell evidence", () => verify(control));
test("C4 Matter | permute identity, ordinal and arrival independently, replay hull echoes", () => {
  for (const [i, t] of control.input.bell.trials.entries()) {
    const out = control.expected.bell.trials[i];
    for (const identity of [false, true]) {
      for (const ordinal of [false, true]) {
        for (const arrival of [false, true]) {
          const copy = structuredClone(t);
          if (identity) {
            for (const s of copy.sources) {
              s.emitter = 100 - s.emitter;
              s.striker = 100 - s.striker;
              s.id = 100 - s.id;
            }
            copy.delivery = copy.delivery.map((n) => 100 - n);
          }
          if (ordinal) for (const s of copy.sources) s.ordinal = 100 - s.ordinal;
          if (arrival) copy.delivery.reverse();
          copy.delivery.push(...copy.delivery);
          checkTake(copy, out);
        }
      }
    }
  }
});

const faults: ((p: Proposal) => void)[] = [
  (p) => {
    p.expected.bell.trials[0].progress = [3];
  },
  (p) => {
    p.expected.bell.trials[0].attacks.push(101);
  },
  (p) => {
    p.input.contacts[0].contributors.pop();
  },
  (p) => {
    p.input.contacts[0].operator = 3;
  },
  (p) => {
    p.expected.bell.trials[13].result = "mastery";
  },
  (p) => {
    p.expected.bell.audio[3] = "agree";
  },
  (p) => {
    p.expected.cost = 1;
  },
  (p) => {
    Object.assign(p.expected.withoutSupport, { credit: [111, 113] });
  },
  (p) => {
    p.expected.frames[1].grip -= 6;
  },
  (p) => {
    p.expected.stop[6] = "resume";
  },
  (p) => {
    p.expected.attacks.splice(1, 1);
  },
  (p) => {
    Object.assign(p.expected, { miss: [245] });
  },
  (p) => {
    p.input.contacts[0].threshold++;
  },
  (p) => {
    p.expected.bell.trials[2].brackets = [];
  },
  (p) => {
    p.input.receipts[1].delta = 1;
  },
  (p) => {
    p.input.bell.trials[1].sources[2].contributors.pop();
  },
  (p) => {
    p.expected.recovery.resume++;
  },
  (p) => {
    p.expected.bell.trials[13].sleeper = "asleep";
  },
  (p) => {
    p.expected.bell.trials[0].marks.pop();
  },
];
function mutant(i: number) {
  const p: Proposal = JSON.parse(JSON.stringify(control));
  faults[i](p);
  return p;
}
for (const [i, r] of control.refusals.entries()) {
  test(`C4 Matter | reject ${r.case}`, () =>
    assert.throws(() => verify(mutant(i)), new RegExp(r.reason)));
}
test("C4 Matter | six simultaneous sources at one receiver cannot form a melody", () => {
  const file = new URL("proposal.json", import.meta.url);
  if (!existsSync(file)) return verify(mutant(0));
  const bytes = readFileSync(file, "utf8");
  assert(bytes.endsWith("\n") && !bytes.includes("\r"));
  verify(JSON.parse(bytes));
});
