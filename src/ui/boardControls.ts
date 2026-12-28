import type { Board, routeDesk } from "../games/edition/atlas/estuary.ts";
import { chairs, estuarySites } from "../games/edition/atlas/estuary.ts";
import { isPace, type Pace } from "../games/edition/atlas/journey.ts";
import { hasCrossing, type Offer, type openOrders } from "../games/edition/atlas/orders.ts";
import { neighbors } from "../games/edition/atlas/settle.ts";
import type { Mark } from "../games/edition/atlas/survey.ts";
import type { QuickPeersView } from "../games/edition/online/quickPeers.ts";
import type { PartyOptions } from "../games/edition/product.ts";
import { estuaryMap } from "./estuaryMap.ts";
import { orderLock } from "./input/orderLock.ts";
import { roomCode } from "./join.ts";
import "./boardControls.css";

type Actions = {
  stop: () => void;
  connect: (code?: string, speed?: Pace) => void;
  ready: () => void;
  begin: () => void;
  lock: (path: string[], offer: Offer) => void;
};
type Result = NonNullable<ReturnType<Awaited<ReturnType<typeof openOrders>>["reveal"]>>;
const marks = { G: "Gear", L: "Leaf", S: "Sail" };
const stops = (path: string[]) => path.map((k) => estuarySites[k].name).join(" → ");
const names: Record<string, string> = {
  M: "Millwater",
  O: "Orchard",
  C: "Cinder",
  B: "Bell Cavern",
  T: "Brine",
  F: "Fen",
  Y: "Yard",
  S: "Snowglass",
};
const player = (i: number) => `P${i + 1}`;
const mark = (m: Mark) => `<b class="mark ${m}">${marks[m]}</b>`;

// All HTML substitutions are surveyed labels or locally computed numbers.
// Invitations and connection errors use text nodes.
export function boardControls(
  root: HTMLElement,
  adapter: PartyOptions,
  board: Board,
  act: Actions,
) {
  const find = <T extends HTMLElement = HTMLElement>(id: string) => {
    const el = root.querySelector<T>(`#${id}`);
    if (!el) throw Error(`Missing control ${id}`);
    return el;
  };
  root.innerHTML = `<article><header><h1>The Long Estuary</h1><button id="leave">Back</button></header><div id="trip"></div></article>`;
  const trip = find("trip");
  let commit = () => {};
  const guard = orderLock(root, () => commit());
  find("leave").onclick = act.stop;
  function roster(local: number | null) {
    const group = find("crew");
    group.innerHTML = chairs
      .map(
        (i) =>
          `<div class="${i === local ? "own" : ""}"><img alt=""><strong>${player(i)}</strong><small>${estuarySites[board.positions[i]].name}</small></div>`,
      )
      .join("");
    group.querySelectorAll("img").forEach((img, i) => {
      if (adapter.crew) img.src = adapter.crew.portrait(i);
      else img.hidden = true;
    });
  }
  function entry(draft = "", problem = "") {
    root.dataset.phase = "entry";
    trip.innerHTML = `<section class="ticket"><strong>BOARD TRIAL · SIX TRAVELERS</strong>
   <h2>Choose the next course</h2>
   <p>P1 picks the first course. All six vote for supplies by choosing where to stop. Each supply works once for the group.</p>
   <div id="crew"></div>
   <label class="pace">Host pace <select id="pace"><option value="Standard">Standard · 5 seconds</option><option value="Express">Express · 2 seconds</option></select></label>
   <form class="joinRoom"><button type="button" id="host">Host</button><input id="boardCode" aria-label="Room code" aria-describedby="hint" placeholder="Room code" autocapitalize="characters" autocomplete="off" spellcheck="false"><button>Join</button></form>
   <p role="status" id="hint">15 seconds to lock. Six connected players can race at Pin Ferry and Moth Hollow. Other trips end at Arrival.</p></section>`;
    roster(null);
    find("host").onclick = () => {
      const speed = find<HTMLSelectElement>("pace").value;
      if (isPace(speed)) act.connect(undefined, speed);
    };
    const input = find<HTMLInputElement>("boardCode");
    input.value = draft;
    if (problem) {
      find("hint").textContent = problem;
      input.focus();
    }
    const form = trip.querySelector("form");
    if (form)
      form.onsubmit = (e) => {
        e.preventDefault();
        const code = roomCode(input.value, true);
        if (!code) find("hint").textContent = "Enter all six letters of the room code.";
        else act.connect(code);
      };
  }
  entry();
  function connecting() {
    root.dataset.phase = "connecting";
    trip.innerHTML = '<h2 role="status">Opening the room…</h2>';
  }
  function lobby(room: QuickPeersView, pace: Pace) {
    const seat = room.seat;
    if (seat === null) return;
    if (root.dataset.phase !== "lobby") {
      root.dataset.phase = "lobby";
      find("leave").textContent = "Leave";
      trip.innerHTML = `<section class="ticket">
      <strong>SHARE THIS CODE</strong><h2 id="invite"></h2>
      <p>You’re ${player(seat)} · ${seat ? "Scout one step or hold." : "Choose the course in up to three steps."} Spend one Fare for an extra step.</p>
      <div id="crew"></div><div class="confirm"><span id="occupancy"></span><button id="ready"></button></div>
      <p id="tripPace">${pace} · ${pace === "Standard" ? 5 : 2} seconds of travel</p><p>Everyone has 15 seconds. Empty seats and timeouts take free routes. Six connected players can race at Pin Ferry and Moth Hollow. Other trips end at Arrival.</p></section>`;
      find("invite").textContent = room.code;
      roster(seat);
    }
    const ready = find<HTMLButtonElement>("ready");
    const count = room.ready.filter(Boolean).length;
    find("occupancy").textContent = `${count} ready`;
    ready.disabled = room.host
      ? room.members.some((m, i) => m && !room.ready[i])
      : room.ready[seat];
    ready.textContent = room.host ? "Start orders" : ready.disabled ? "Waiting for host" : "Ready";
    ready.onclick = room.host ? act.begin : act.ready;
    find("crew")
      .querySelectorAll("div")
      .forEach((node, i) => {
        node.classList.toggle("ready", room.ready[i]);
        node.classList.toggle("empty", !room.members[i]);
      });
  }
  let pending = false,
    canLock = false,
    running = false;
  function updateLock() {
    const lock = find<HTMLButtonElement>("lock");
    lock.disabled = pending || !running || !canLock;
    find<HTMLFieldSetElement>("paths").disabled = pending;
    const service = trip.querySelector<HTMLSelectElement>("#action");
    if (service) service.disabled = pending;
  }
  function orders(desk: ReturnType<typeof routeDesk>, seat: number) {
    root.dataset.phase = "orders";
    running = false;
    pending = false;
    canLock = false;
    const maker = desk.maker === seat;
    const origin = board.positions[seat];
    const options = desk.choices(seat);
    const course = maker
      ? options
          .filter((q) => hasCrossing(estuarySites[q.endpoint].plate))
          .sort((a, b) => a.cost - b.cost || a.steps - b.steps)[0]
      : undefined;
    const fallback = desk.fallback(seat);
    const path = [origin];
    let selected = false;
    trip.innerHTML = `<div class="bar"><strong>${player(seat)} · ${maker ? "Maker" : "Scout"}</strong><span id="seals">0 locked</span><time id="clock">Ready</time></div>
    <div class="plot">
    <div class="side"><h2>${maker ? "Where will you race?" : "Vote with your stop"}</h2>
    <p>${desk.tide === "low" ? "Low" : "High"} tide · ${maker ? "3 steps" : "1 step"} + 1 for a Fare</p>
    <p class="defaultRoute">Free default · ${stops(fallback.path)}</p>
    <div class="confirm"><div id="quote"></div><button id="lock">Lock</button></div>
    <div id="bids"></div><p id="status" role="status"></p>
    <p id="forecast"></p></div>
    <fieldset id="paths"><legend>Plot from ${estuarySites[origin].name}</legend>
    <div class="tools">${course ? `<button id="course">${estuarySites[course.endpoint].plate === "M1" ? "Pin Ferry" : "Moth Hollow"} · ${course.cost} Fare</button>` : ""}<button id="reset">Reset</button><button id="undo">Back one</button>${maker ? "" : '<button id="hold">Hold</button>'}</div>
    <p id="track" tabindex="-1"></p><div id="roads"></div>
    <p>Land on Gear, Leaf or Sail to vote. The most votes win. Tied supplies go to the first voter in this order.</p>
    <strong>${desk.seal.map(player).join(" · ")}</strong>
    </fieldset></div>
    <div id="crew"></div>
    ${board.contest > 1 ? `<p id="totals">Turn ${board.contest} · Next maker ${player(desk.maker)} · ${board.scores.map((x, i) => player(i) + " " + x).join(" / ")}</p>` : ""}`;
    roster(seat);
    const offer = () => find<HTMLSelectElement>("action").value;
    let actions: Offer[] = [];
    const pick = () => (selected ? path : fallback.path);
    function revise() {
      const plan = desk.forecast(seat, pick());
      const q = plan?.quote;
      canLock = !!q;
      find("track").textContent = selected
        ? stops(path)
        : "Choose your first step or lock the free route.";
      find<HTMLButtonElement>("undo").disabled = path.length === 1;
      find("status").textContent = "";
      find("bids").replaceChildren();
      actions = [null];
      const descriptions: string[] = [];
      if (q && plan) {
        if (maker)
          descriptions.push(
            hasCrossing(estuarySites[q.endpoint].plate)
              ? "Race available with six players."
              : "Trip ends here.",
          );
        const site = estuarySites[q.endpoint];
        find("quote").innerHTML =
          `<strong>${q.steps ? "" : "Hold · "}${site.name}</strong> ${mark(q.mark)}<br>${q.cost} Fare · ${q.after} left`;
        if (q.extra) descriptions.push("One extra step.");
        if (q.tolls) descriptions.push(`${q.tolls} toll.`);
        if (q.waived.length) descriptions.push("Your flag covers a toll.");
        if (q.service === "Depot") descriptions.push(`Depot adds ${q.depot} Fare on arrival.`);
        if (q.service === "flag") descriptions.push("Claim the flag for a future toll waiver.");
        if (q.service === "Workshop")
          descriptions.push("Travel only. No verified recipe is available.");
        if (plan.higherPriority.length)
          descriptions.push(`${plan.higherPriority.map(player).join(", ")} can win this claim.`);
        for (const pass of plan.passages) {
          descriptions.push(
            `Through ${estuarySites[`E${pass.district}s`].name} · next exit turns to ${estuarySites[pass.unopposed].name}${pass.defenders.length ? " unless a rival holds it" : ""}.`,
          );
        }
        const bids = ["No claim"];
        if (plan.gate) {
          const { current, alternate, next } = plan.gate;
          descriptions.push(
            `Next service ${next ? `on trip ${next}` : "after this match"}.${plan.possiblePassers.length ? " Traffic may turn it." : ""}`,
          );
          for (const exit of [current, alternate]) {
            actions.push({ kind: "Switch", exit });
            bids.push((exit === current ? "Keep " : "Set ") + estuarySites[exit].name);
          }
        }
        if (q.service === "Dispatch")
          for (const district of neighbors(site.district)) {
            for (const m of ["G", "L", "S"] as const) {
              actions.push({ kind: "Dispatch", district, mark: m });
              bids.push(`${marks[m]} to ${names[district]}`);
            }
          }
        if (actions.length > 1)
          find("bids").innerHTML =
            `<label>${q.service} <select id="action">${bids.map((text, i) => `<option value="${i}">${text}</option>`).join("")}</select></label>`;
      } else {
        find("quote").textContent = "Choose another step.";
      }
      find("forecast").textContent = descriptions.join(" ");
      const exits = new Map<string, string>();
      for (const route of options) {
        if (!path.every((id, i) => id === route.path[i]) || path.length === route.path.length)
          continue;
        const next = route.path[path.length],
          road = route.legs[path.length - 1];
        if (exits.has(next)) continue;
        const cost = desk.quote(seat, [...path, next])?.cost;
        const total = cost === undefined ? "Pass through" : cost ? `${cost} Fare total` : "Free";
        exits.set(next, `${road.steps} step${road.steps === 1 ? "" : "s"} · ${total}`);
      }
      const roads = find("roads");
      roads.replaceChildren();
      if (!exits.size) roads.textContent = "End of route. Lock or step back.";
      for (const [id, price] of exits) {
        const site = estuarySites[id];
        const button = document.createElement("button");
        button.dataset.to = id;
        button.innerHTML = `<span>${site.name}<small>${price}</small></span>${mark(site.mark)}`;
        button.onclick = () => {
          path.push(id);
          selected = true;
          revise();
          (trip.querySelector<HTMLElement>("#action") ?? find("track")).focus({
            preventScroll: true,
          });
        };
        roads.append(button);
      }
      const action = trip.querySelector<HTMLSelectElement>("#action");
      if (action) action.oninput = action.onchange = guard.present;
      guard.present();
      updateLock();
      trip.closest("article")?.scrollTo(0, 0);
    }
    if (course)
      find("course").onclick = () => {
        path.splice(0, path.length, ...course.path);
        selected = true;
        revise();
      };
    find("reset").onclick = () => {
      path.length = 1;
      selected = false;
      revise();
    };
    find("undo").onclick = () => {
      if (path.length > 1) path.pop();
      selected = path.length > 1;
      revise();
    };
    if (!maker)
      find("hold").onclick = () => {
        path.length = 1;
        selected = true;
        revise();
      };
    commit = () => act.lock(pick(), actions.length > 1 ? actions[Number(offer())] : null);
    revise();
  }
  function clock(ms: number) {
    const active = ms >= 0 && ms < 15000;
    const text = ms < 0 ? "Ready" : `${Math.max(0, Math.ceil((15000 - ms) / 1000))}s`;
    if (find("clock").textContent !== text) find("clock").textContent = text;
    if (active !== running) {
      running = active;
      updateLock();
    }
  }
  function notice(message: string, busy: boolean) {
    pending = busy;
    if (!pending) guard.present();
    find("status").textContent = message;
    updateLock();
  }
  function seals(mask: number) {
    find("seals").textContent = `${chairs.filter((i) => mask & (1 << i)).length} locked`;
  }
  function journey(a: Result, seat: number, speed: Pace) {
    root.dataset.phase = "journey";
    const paint = estuaryMap(trip, a, seat, speed, board, adapter, marks, names);
    trip.closest("article")?.scrollTo(0, 0);
    return paint;
  }
  function arrival(a: Result, seat: number, speed: Pace) {
    root.dataset.phase = "arrival";
    const { winner, totals, deciding } = a.supply;
    const mine = a.orders[seat];
    const other = a.alternatives[seat][0];
    trip.innerHTML = `<section class="result"><strong>ARRIVAL · ${names[a.landing.district]}</strong>
   <h2>${a.landing.name}</h2>
   <p id="kit">${mark(winner)} wins · ${totals.G} Gear / ${totals.L} Leaf / ${totals.S} Sail${deciding === null ? "" : ` · ${player(deciding)} broke the tie`}</p>
   <p>You paid ${mine.debit} Fare. ${other ? `A stop at ${estuarySites[other.path.at(-1) ?? ""].name} would bring ${marks[other.winner]}.` : `Your stop voted for ${marks[mine.quote.mark]}.`}</p>
   <table id="arrivals"><thead><tr><th>Seat</th><th>Stop</th><th>Vote</th><th>Fare</th></tr></thead>
   <tbody>${a.orders.map((o, i) => `<tr class="${i === seat ? "own" : ""}"><th>${player(i)}</th><td>${estuarySites[o.quote.endpoint].name}${o.source === "default" ? " · Default" : o.quote.steps ? "" : " · Hold"}</td><td>${mark(o.quote.mark)}</td><td>${o.purse[2]}</td></tr>`).join("")}</tbody></table>
   <div id="events"></div>
   <details id="reviewRoutes"><summary>Review all six routes</summary><div id="reviewMap"></div></details>
   <div id="rideOffer"><p>End of the trip. No race score was awarded.</p></div>
   <button id="again">New trip</button></section>`;
    for (const [key, seats] of Object.entries(a.claims)) {
      const [kind, d] = key.split("/");
      const service = a.orders[seats[0]].offer;
      const effect =
        service?.kind === "Switch"
          ? ` · exit to ${estuarySites[service.exit].name}`
          : service?.kind === "Dispatch"
            ? ` · ${marks[service.mark]}`
            : "";
      const line = document.createElement("p");
      line.textContent = `${player(seats[0])} won ${names[d]} ${kind}${effect}${seats.length > 1 ? ` ahead of ${seats.slice(1).map(player).join(", ")}` : ""}.`;
      find("events").append(line);
    }
    for (const g of a.gates)
      if (g.passed) {
        const p = document.createElement("p");
        p.textContent = `${names[g.district]} traffic · ${g.defended ? "kept" : "turned to"} ${estuarySites[g.exit].name}.`;
        find("events").append(p);
      }
    const review = find<HTMLDetailsElement>("reviewRoutes");
    review.ontoggle = () => {
      const map = find("reviewMap");
      if (review.open && !map.childElementCount) {
        const show = estuaryMap(map, a, seat, speed, board, adapter, marks, names);
        show({ phase: "ready", progress: 1, readyAt: 0 });
      }
    };
    find("again").onclick = () => location.assign("?estuary");
    trip.closest("article")?.scrollTo(0, 0);
  }
  function failure(message: string) {
    root.dataset.phase = "stopped";
    trip.innerHTML = '<p role="alert"></p><a href="?estuary">Try again</a>';
    const alert = trip.querySelector("p");
    if (alert) alert.textContent = message;
  }
  return {
    pad: guard.pad,
    unavailable(notice: HTMLElement) {
      trip.replaceChildren(notice);
    },
    entry,
    connecting,
    lobby,
    orders,
    clock,
    notice,
    seals,
    journey,
    arrival,
    failure,
  };
}
