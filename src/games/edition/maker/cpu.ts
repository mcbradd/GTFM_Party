import type { Point } from "../matter/solver.ts";
import type { Rider, TravelInput } from "../matter/travel.ts";
import { phaseTicks } from "../online/admission.ts";
import type { MakeAction, Stamp } from "./edit.ts";
import { type FerryPrint, ferry, ferryRoute } from "./opening.ts";
import type { FerrySheet } from "./proof.ts";
import type { RunAction, StampSeat } from "./stampBank.ts";

type MakeView = FerrySheet & { closed: boolean; pending: boolean; proof: boolean };
type ProofView = { revision: number; tick: number; riders: readonly Point[] };
type RunView = {
  tick: number;
  remaining: number;
  closed: boolean;
  riders: readonly Rider[];
  finished: readonly boolean[];
  seats: readonly StampSeat[];
  edits: readonly FerryPrint[];
};
type Move = { input: TravelInput; action?: RunAction };

// Pilot only. The publicly visible upper quay and the end of the middle
// deck define the two lines. No hidden crossing trace or future simulator.
const lip = ferry.decks[0].x + ferry.decks[0].width / 2;
// Every accepted Pin Ferry stamp is a spring, regardless of its typed alias.
export const offshoreSpring = (stamp: Stamp) => stamp.x / 1024 > lip + 1;
const farEdge = ferry.decks[1].x + ferry.decks[1].width / 2;
const spring = (x: number, y: number): Stamp => ({
  phrase: "spring",
  x: x * 1024,
  y: y * 1024,
  turn: 0,
});
const main = (x = lip - 1) => spring(x, 25.5);
const plans = [
  { second: [50, 28], lead: 2.55, print: 0 },
  { second: [53, 29], lead: 2.7, print: 4.2 },
  { second: [52, 29], lead: 2.4, print: 3.8 },
  { second: [49, 28], lead: 0, print: 0 },
  { second: [56, 28], lead: 2.85, print: 3.4 },
  { second: [55, 30], lead: 2.55, print: 0 },
];
const valid = (index: number) => Number.isInteger(index) && index >= 0 && index < 6;

// Authority samples once per sealed tick. Style is reassigned by public
// order. Takeover uses the existing revision, clock and accepted edits.
export function cpuMake(
  seat: number,
  tick: number,
  sheet: MakeView,
  proof?: ProofView,
  style = seat,
  suggestedX = lip - 1,
): MakeAction | undefined {
  if (
    !valid(seat) ||
    !valid(style) ||
    seat !== sheet.maker ||
    sheet.closed ||
    sheet.pending ||
    !Number.isInteger(tick) ||
    tick < 0 ||
    tick >= phaseTicks.make
  )
    return;
  // This runner prefers to print on approach. Never fast-forward a
  // human maker's remaining turn when taking over an existing session.
  if (style === 4 && tick === 0 && !sheet.revision && !sheet.edits.length && !sheet.proof)
    return "go";
  if (tick >= 936 + style * 12) return "go";
  if (tick % 12 !== 0) return;
  if (sheet.revision === 0 && !sheet.edits.length && tick >= 72)
    return sheet.proof ? "aim" : main(suggestedX);
  const first = sheet.edits[0]?.body;
  if (!first || first.x !== suggestedX || first.y !== 25.5) return;
  if (sheet.revision === 1 && sheet.edits.length === 1 && tick >= 144 && tick <= 228) {
    if (sheet.proof) return "aim";
    if (tick >= 204) {
      const [x, y] = plans[style].second;
      return spring(x, y);
    }
  }
  // At this point the rehearsal should have cleared the switchback.
  // Only undo the trial pad after watching the same published revision.
  if (
    sheet.revision === 2 &&
    sheet.edits.length === 2 &&
    sheet.proof &&
    proof?.revision === sheet.revision &&
    proof.tick >= 640
  ) {
    const [x, y] = plans[style].second;
    const pad = sheet.edits[1].body;
    if (pad.x === x && pad.y === y && proof.riders[seat].x <= farEdge) return "undo";
  }
}

const roadMark = lip - 5.4;
const lateMark = lip - 4.9;
// Estimate the outer edge of a running jump from the top deck, using
// travel's 60 Hz gravity step. A lower landing buys more time in the air.
// This only selects a target. Ground contact still controls the launch.
const deckTop = ferry.decks[0].y + ferry.decks[0].height / 2;
function landingTime(body: FerryPrint["body"]) {
  // A descending foot can contact the rounded edge just before
  // reaching the flat face. Account for that margin when aiming.
  const height = body.y + body.height / 2 - deckTop - 0.06;
  const rise = 9 + 24 / 120;
  const remaining = rise * rise - 48 * height;
  return remaining < 0 ? 0 : (rise + Math.sqrt(remaining)) / 24;
}
function earlyLanding(body: FerryPrint["body"], rider: Rider) {
  // One spring flight at running speed has to reach the next landing.
  const reach = (rider.vx * 2 * (570 / 40)) / 24;
  return body.x < lip - 1.75 && body.x + reach + body.width / 2 >= lip - 1 && landingTime(body) > 0;
}
// Only a real spring boost on a visible early landing is evidence.
export function earlyBoost(state: RunView, rider: Rider): Point | undefined {
  if (rider.vy <= 14) return;
  const pad = state.edits.find(
    ({ body }) => rider.hits.some((h) => h.id === body.id) && earlyLanding(body, rider),
  );
  return pad && { x: pad.body.x, y: pad.body.y };
}
function launchPad(state: RunView, suggestedX: number) {
  let nearest: FerryPrint["body"] | undefined;
  for (const { body } of state.edits) {
    if (nearest && nearest.x <= body.x) continue;
    if ((body.x < lip - 1.75 && body.x !== suggestedX) || body.y < 21) continue;
    const flight = landingTime(body);
    if (!flight) continue;
    if (body.x - body.width / 2 <= lip + 5.4 * flight) nearest = body;
  }
  return nearest;
}

function obstructed(edits: RunView["edits"], pad: FerryPrint["body"] | undefined) {
  const target = pad?.x ?? lip - 1;
  // Before the bounce the helmet stays within 3 m of the deck.
  // A high shelf behind the spring cannot obstruct either arc.
  return edits.some(
    ({ body }) =>
      body !== pad &&
      body.x > Math.min(lip, target) - 3 &&
      body.x < target + 2 &&
      body.y > 25 &&
      body.y < 28.75 &&
      (body.y - body.height / 2 <= deckTop + 3 ||
        body.x + body.width / 2 >= target - (pad?.width ?? 0) / 2),
  );
}

export function cpuRun(seat: number, state: RunView, style = seat, maker?: number): Move {
  return drive(seat, state, style, maker, false);
}

function drive(
  seat: number,
  state: RunView,
  style: number,
  maker: number | undefined,
  watchLate: boolean,
  seen: readonly number[] | undefined = undefined,
  learned = false,
  suggestedX = lip - 1,
): Move {
  if (!valid(seat) || !valid(style) || state.closed || state.remaining || state.finished[seat])
    return { input: { axis: 0, jump: false } };
  const rider = state.riders[seat];
  const input = ferryRoute(rider, false);
  const { lead, print } = plans[style];
  // The road rival can spend a stamp to cover a newly printed takeoff.
  // A prepared route and an already passed launch are left alone.
  if (
    style === 3 &&
    maker !== undefined &&
    seat !== maker &&
    seen &&
    rider.support?.id === 1 &&
    rider.vx > 4.5
  ) {
    const bank = state.seats[seat];
    const fresh = state.edits.find(
      ({ body }) =>
        !seen.includes(body.id) &&
        earlyLanding(body, rider) &&
        body.x - rider.x >= 2 &&
        body.x - rider.x <= 4.5,
    );
    if (fresh && bank.remaining && !bank.pending && state.tick >= bank.ready)
      return { input, action: spring(fresh.body.x, fresh.body.y + 1) };
  }
  let pad = launchPad(state, suggestedX);
  const covered = obstructed(state.edits, pad);
  if (covered) {
    // Run under the covered pad. The road style contests a second
    // landing, while the long jumper can build and use one.
    if (!pad || pad.x > lip) return { input };
    // After a winning offshore print, stagger two fallback approaches.
    // Give the long jumper priority and wait out the ordinary cooldown.
    const retryPrint = learned && (style === 1 || style === 4);
    if (lead && style !== 0 && !retryPrint) return { input };
    const edits = state.edits.filter(({ body }) => body.x > lip + 1);
    pad = launchPad({ ...state, edits }, suggestedX);
    if ((style === 0 || retryPrint) && maker !== undefined && seat !== maker) {
      const target = lip + 2.5;
      const mark = target - (retryPrint ? (style === 1 ? 3.4 : 3.1) : 3.8);
      const purse = state.seats[seat];
      // Leave the approach alone while a rival is in flight nearby.
      const busy = state.riders.some(
        (r, i) => i !== seat && !state.finished[i] && !r.support && Math.abs(r.x - rider.x) < 2,
      );
      if (
        !pad &&
        !busy &&
        rider.vx > 4.5 &&
        rider.support?.id === 1 &&
        rider.x >= mark &&
        rider.x - rider.displacement.x < mark &&
        !purse.pending &&
        purse.remaining > 0 &&
        state.tick >= purse.ready
      )
        return { input, action: spring(target, 25.5) };
    }
    if (!pad || obstructed(edits, pad)) return { input };
  }
  if (rider.y < 24 || rider.x >= lip) {
    // Continue the existing press across open water. Releasing at the
    // deck edge cuts the arc short before the far spring.
    input.jump = !!pad && rider.held && rider.lift !== undefined && rider.x < pad.x;
    return { input };
  }
  const target = pad?.x ?? suggestedX;
  const distance = target - rider.x;
  const purse = state.seats[seat];
  const ready = !purse.pending && purse.remaining > 0 && state.tick >= purse.ready;
  if (!lead || watchLate) {
    // From the road, cover a visible landing once within stamp range.
    // On low or distant routes an overhead spring can help the leader.
    // Offer a nearer takeoff to the other racers instead.
    const offshore = target > lip + 1;
    const atEdge = offshore && (target > lip + 3.6 || (pad && pad.y < 25));
    const cover = atEdge ? lip - 0.25 : offshore ? target : target - 1;
    const mark = watchLate ? lateMark : cover - (offshore ? 3.8 : 3.4);
    if (
      pad &&
      maker !== undefined &&
      seat !== maker &&
      ready &&
      rider.support?.id === 1 &&
      rider.x >= mark &&
      (rider.x - rider.displacement.x < mark || (covered && seen && !seen.includes(pad.id))) &&
      state.riders.some(
        (other, i) =>
          i !== seat &&
          !state.finished[i] &&
          other.support?.id === 1 &&
          other.vx > 4.5 &&
          other.x >= rider.x - 2 &&
          other.x < target,
      )
    )
      return { input, action: spring(cover, atEdge ? 25.5 : pad.y + 1) };
    if (!lead) return { input };
  }
  if (pad) {
    // Grounded approach and an already held jump are distinct. Never
    // issue a new jump on expiry of a grace or buffer timer.
    const runUp = Math.max(lead, target - lip + 0.1);
    const launch =
      rider.support?.id === 1 &&
      !rider.held &&
      rider.vx > 4.5 &&
      distance <= runUp &&
      distance >= 2;
    input.jump = launch || (rider.held && rider.lift !== undefined && distance > 0);
    return { input };
  }
  // Crossing the aiming mark gives one ordinary press, not a per-tick
  // retry. Inspect a rival's accepted shortcut on the following sample.
  if (
    print &&
    distance <= print &&
    distance + rider.displacement.x > print &&
    rider.support?.id === 1 &&
    ready
  )
    return { input, action: main(suggestedX) };
  return { input };
}

// G28e's alternate approach follows visible contacts and positions. Each
// controller gets one attempt per Run and discards it on a change of driver.
export function cpuRunner() {
  let phase: "approach" | "back" | "return" | "coast" | "done" = "approach";
  let until = 0;
  let shared: number | undefined;
  let retry: "unused" | "check" | "back" | "done" = "unused";
  // The first frame after takeover is a baseline. A lift and purchase
  // can change the visible IDs without changing the number of edits.
  let seen: number[] | undefined;
  let scan: "waiting" | "watching" | "done" = "waiting";
  return (
    seat: number,
    state: RunView,
    style: number,
    maker: number,
    learned = false,
    previous?: Point,
    suggestedX = lip - 1,
  ): Move => {
    // One rival watches the gap between the first two Run printers.
    // Only challenge a newly revealed spring. A prepared launch stays
    // available, as does a print after the second look.
    const rider = state.riders[seat];
    if (
      style === 5 &&
      scan === "waiting" &&
      rider &&
      !state.remaining &&
      !state.closed &&
      !state.finished[seat] &&
      rider.x >= roadMark &&
      rider.x - rider.displacement.x < roadMark
    ) {
      scan = launchPad(state, suggestedX) ? "done" : "watching";
    }
    // A second landing may appear after the usual aiming mark.
    // Read each public revision once, even when admission refuses it.
    const normal = drive(
      seat,
      state,
      style,
      maker,
      style === 5 && scan === "watching",
      seen,
      learned,
      suggestedX,
    );
    seen = state.edits.map(({ body }) => body.id);
    // Give the road racer the first opportunity. The second approach
    // is a fallback if the takeoff is still open. Respect prepared pads.
    if (
      previous &&
      (style === 3 || style === 4) &&
      seat !== maker &&
      !state.remaining &&
      !state.closed &&
      !state.finished[seat] &&
      rider.support?.id === 1 &&
      rider.vx > 4.5
    ) {
      const mark = previous.x - (style === 3 ? 3.75 : 3.4);
      const bank = state.seats[seat];
      if (
        rider.x >= mark &&
        rider.x - rider.displacement.x < mark &&
        bank.remaining &&
        !bank.pending &&
        state.tick >= bank.ready &&
        !state.edits.some(
          ({ body }) =>
            Math.abs(body.x - previous.x) < body.width && Math.abs(body.y - previous.y) <= 1,
        )
      )
        return { input: normal.input, action: spring(previous.x, previous.y + 1) };
    }
    if (rider && rider.x >= lateMark) scan = "done";
    // A passing jump can protect the landing zone against every first
    // print. Take one fresh run-up instead of firing into the same crowd.
    if (retry === "unused") {
      if (seat !== maker && (style === 1 || style === 2) && normal.action && !state.edits.length)
        retry = "check";
    } else if (retry !== "done") {
      const purse = state.seats[seat];
      if (
        state.closed ||
        state.remaining ||
        state.finished[seat] ||
        state.edits.length ||
        rider.support?.id !== 1 ||
        !purse.remaining ||
        purse.pending ||
        state.tick < purse.ready
      ) {
        retry = "done";
      } else {
        if (retry === "check") {
          retry = "back";
          until = state.tick + 120;
        }
        if (state.tick < until && rider.x > lip - 7) return { input: { axis: -1, jump: false } };
        retry = "done";
      }
    }
    const follow =
      style === 0 ||
      style === 4 ||
      style === 5 ||
      (style === 1 && (shared !== undefined || launchPad(state, suggestedX) !== undefined));
    if (
      (!follow && style !== 2) ||
      state.closed ||
      state.remaining ||
      state.finished[seat] ||
      phase === "done"
    )
      return normal;
    const r = state.riders[seat];
    // A publicly visible early pad lets a rival enter the recovery line
    // on the first approach. Read the actual landing, never the buyer's input.
    if (follow && phase === "approach") {
      const pad = state.edits.find(
        ({ body }) =>
          // On the seventh layout the ordinary launch is in recovery range.
          // Coasting there drops a successful jump onto the road.
          !(body.x === suggestedX && body.y === 25.5) &&
          earlyLanding(body, r) &&
          r.x >= body.x - 2.7 &&
          r.x < body.x - 2,
      );
      if (
        !pad ||
        r.support?.id !== 1 ||
        r.vx <= 4.5 ||
        r.held ||
        state.edits.some(
          ({ body }) =>
            body.y > pad.body.y &&
            body.y < pad.body.y + 2 &&
            Math.abs(body.x - pad.body.x) < body.width,
        )
      )
        return normal;
      shared = pad.body.x;
      phase = "return";
      until = state.tick + 180;
    }
    const purse = state.seats[seat];
    const at = (x: number, y: number) =>
      state.edits.some(({ body }) => body.x === x && body.y === y);
    const ready = !purse.pending && purse.remaining > 0 && state.tick >= purse.ready;
    const takeoff = at(lip - 4.5, 25.5);
    const pair = at(lip - 1, 25.5) && at(lip - 2, 26.5);
    if (phase === "approach") {
      if (
        !pair ||
        (!takeoff && !ready) ||
        r.support?.id !== 1 ||
        r.x < lip - 3.4 ||
        r.x >= lip - 2 ||
        r.vx <= 0
      )
        return normal;
      phase = "back";
      until = state.tick + 240;
    }
    const road = ferryRoute(r, false);
    if ((!follow && !pair) || state.tick >= until || r.y < 24) {
      phase = "done";
      return { input: road };
    }
    if (phase === "back") {
      if (r.x > lip - 7) return { input: { axis: -1, jump: false } };
      phase = "return";
      if (!takeoff && ready) return { input: road, action: spring(lip - 4.5, 25.5) };
    }
    if (phase === "return") {
      if (!follow && !takeoff) {
        phase = "done";
        return { input: road };
      }
      if (r.x >= lip - (follow && style !== 4 ? 3 : 2.5) && r.y > 27) phase = "coast";
      else {
        const target = shared ?? lip - 4.5;
        return { input: { axis: 1, jump: r.vx > 0 && r.x >= target - 2.7 && r.x < target - 1.05 } };
      }
    }
    if (r.vy < 0 && r.y <= (follow ? (style === 4 ? 29.5 : 30.25) : 29.05)) {
      phase = "done";
      return { input: road };
    }
    return { input: { axis: 0, jump: false } };
  };
}
