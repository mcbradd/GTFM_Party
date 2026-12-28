import type { Board } from "../games/edition/atlas/estuary.ts";
import {
  centers,
  type journeyFrame,
  laneCurve,
  type Pace,
  stopPoint,
  travelPoint,
} from "../games/edition/atlas/journey.ts";
import type { settle } from "../games/edition/atlas/settle.ts";
import { estuarySites, type Lane, type Mark, routesAt } from "../games/edition/atlas/survey.ts";
import type { PartyOptions } from "../games/edition/product.ts";
import "./estuaryMap.css";

type Journey = ReturnType<typeof settle>;
type Frame = ReturnType<typeof journeyFrame>;
const label = {
  waiting: "Sealed",
  reveal: "Orders revealed",
  travel: "On the way",
  settle: "Supply vote",
  unfold: "Destination",
  arrival: "Arrival",
  ready: "Arrival",
};
const seatName = (seat: number) => `P${seat + 1}`;
const point = (p: { x: number; y: number }) => `${p.x} ${p.y}`;
function road(leg: Lane) {
  const [a, c, b] = laneCurve(leg);
  return `M${point(a)} Q${point(c)} ${point(b)}`;
}

// This is the Estuary survey. Routes and moving pieces use the same lane
// geometry. Only public, locally reconstructed orders reach the map.
function chart(board: Board, a: Journey, local: number, names: Record<string, string>) {
  const shore =
    "M-20 -15 H740 V140 Q668 180 622 132 T499 103 Q454 76 420 106 Q352 145 268 108 Q208 78 166 134 T-20 133Z M-20 450 V268 Q81 233 158 299 Q187 324 278 285 Q345 268 417 296 Q460 321 517 284 Q576 246 631 277 T740 260 V450Z";
  const island =
    "M135 207 Q180 142 256 164 Q336 175 308 224 T212 255 Q122 254 135 207Z M366 226 Q367 177 452 164 Q544 152 564 210 Q578 244 503 260 Q375 282 366 226Z";
  const roads = routesAt(board.contest, board.length, board.switches).filter(
    (l) => l.kind === "road",
  );
  const coast = shore + island;
  return `<svg id="survey" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420" role="img" aria-label="Six travelers on the Long Estuary">
 <defs>
 <pattern id="ripple" width="52" height="32" patternUnits="userSpaceOnUse">
 <path d="M1 4q6 5 12 0t12 0 M25 19 q6 5 12 0t12 0" fill="none" stroke="#cff3e0" stroke-width="2" opacity=".38"/>
 </pattern>
 <pattern id="reed" width="31" height="30" patternUnits="userSpaceOnUse">
 <path d="M4 10l4 4 3-7 M19 24l4 1" fill="none" stroke="#708f45" stroke-width="2.5" opacity=".26"/>
 </pattern>
 </defs>
 <rect width="720" height="420" fill="#54b2bc"/>
 <rect width="720" height="420" fill="url(#ripple)"/>
 <path d="${coast}" transform="translate(0 9)" fill="#1e6979" stroke="#1e6979" stroke-width="10"/>
 <path d="${coast}" fill="#c8d67d" stroke="#f9df9c" stroke-width="12"/>
 <path d="${coast}" fill="url(#reed)" stroke="#5f8b48" stroke-width="2.5"/>
 <path d="${roads.map(road).join("")}" fill="none" stroke="#7d6b43" stroke-width="3" opacity=".5"/>
 <g fill="#fff4d6" stroke="#846030" stroke-width="2">${Object.keys(estuarySites)
   .map(
     (id) =>
       `<circle transform="translate(${point(stopPoint(id))})" r="${estuarySites[id].service === "flag" ? 8 : 4}"/>`,
   )
   .join("")}</g>
 <g fill="#132e3e" text-anchor="middle" font-size="23" font-weight="1000" stroke="#f7e6af" stroke-width="6" paint-order="stroke">${Object.entries(
   centers,
 )
   .map(
     ([d, [x, y]]) =>
       `<text x="${d === "C" ? 66 : d === "M" ? 637 : x}" y="${y > 300 ? 409 : y < 120 ? 24 : 216}">${names[d]}</text>`,
   )
   .join("")}</g>
 <g fill="none" stroke-linecap="round">${a.orders
   .map(({ quote: q }, seat) => {
     const d = q.legs.map(road).join("");
     return d
       ? `<g data-route="${seat}"><path d="${d}" stroke="#132e3e" stroke-width="16"/><path class="way" d="${d}" stroke="${seat === local ? "#ffc652" : "#fff6d5"}" stroke-width="9"/></g>`
       : "";
   })
   .join("")}</g>
 <g>${a.orders
   .map(
     (_, i) => `<g data-pawn="${i}"><path stroke="#132e3e" stroke-width="4"/><g>
 <circle cy="3" r="23" fill="#132e3e"/>
 <circle r="23" stroke="#132e3e" stroke-width="4" fill="${local === i ? "#ffc652" : "#fffaf1"}"/>
 <text text-anchor="middle" y="9" font-size="27" font-weight="1000" fill="#132e3e">${i + 1}</text></g></g>`,
   )
   .join("")}</g></svg>`;
}

// Leaders separate the labels when travelers cross or share a stop. The
// foot of each leader remains on the lane even in the stationary view.
function place(pawns: SVGGElement[], a: Journey, progress: number) {
  const occupied: { x: number; y: number }[] = [];
  for (const [seat, pawn] of pawns.entries()) {
    const foot = travelPoint(a.orders[seat].quote, progress);
    const tag = { ...foot };
    for (let k = 0; k < 24; k++) {
      if (
        tag.x >= 25 &&
        tag.x <= 695 &&
        tag.y >= 57 &&
        tag.y <= 354 &&
        (tag.y < 160 || tag.y > 253 || (tag.x > 145 && tag.x < 531)) &&
        occupied.every((p) => Math.hypot(tag.x - p.x, tag.y - p.y) > 49)
      )
        break;
      const angle = ((k % 8) * Math.PI) / 4;
      const radius = 52 + Math.floor(k / 8) * 50;
      tag.x = foot.x + radius * Math.cos(angle);
      tag.y = foot.y + radius * Math.sin(angle);
    }
    occupied.push(tag);
    pawn.setAttribute("transform", `translate(${point(foot)})`);
    const delta = `${tag.x - foot.x} ${tag.y - foot.y}`;
    pawn.firstElementChild?.setAttribute("d", `M0 0 L${delta}`);
    pawn.lastElementChild?.setAttribute("transform", `translate(${delta})`);
  }
}

export function estuaryMap(
  trip: HTMLElement,
  a: Journey,
  local: number,
  speed: Pace,
  board: Board,
  adapter: PartyOptions,
  marks: Record<Mark, string>,
  names: Record<string, string>,
) {
  const mine = a.orders[local],
    winner = marks[a.supply.winner];
  const origin = (seat: number) => a.orders[seat].quote.path.map((k) => estuarySites[k].name);
  const path = (seat: number) => {
    const order = a.orders[seat];
    return (
      (order.source === "default" ? "Default · " : order.quote.steps ? "" : "Hold · ") +
      origin(seat).join(" → ")
    );
  };
  trip.innerHTML = `<section id="journey">
 <div class="passage">
 <div class="bar"><strong id="stage" role="status"></strong><span>${speed}</span></div>
 <div class="chart">${chart(board, a, local, names)}</div>
 </div>
 <div class="itinerary">
 <div id="myTrip"><strong>${seatName(local)} · You paid ${mine.debit} Fare</strong><br>${path(local)} · ${marks[mine.quote.mark]}</div>
 <div id="handOver" role="status"></div>
 <div id="follow" aria-label="Follow a traveler">${a.orders.map((_, i) => `<button data-follow="${i}" aria-label="Follow ${seatName(i)}"><img alt=""><span>${seatName(i)}</span></button>`).join("")}</div>
 <div id="watchTrip"></div>
 </div></section>`;
  const pawns = Array.from(trip.querySelectorAll<SVGGElement>("[data-pawn]"));
  const follow = Array.from(trip.querySelectorAll<HTMLButtonElement>("[data-follow]"));
  const paths = Array.from(trip.querySelectorAll<SVGGElement>("[data-route]"));
  const watch = trip.querySelector<HTMLElement>("#watchTrip");
  const stage = trip.querySelector<HTMLElement>("#stage");
  const hand = trip.querySelector<HTMLElement>("#handOver");
  if (!watch || !stage || !hand) throw Error("Missing journey");
  function select(seat: number) {
    for (const [i, b] of follow.entries()) b.setAttribute("aria-pressed", String(i === seat));
    for (const [i, p] of pawns.entries()) p.classList.toggle("following", i === seat);
    for (const el of paths) {
      const selected = el.dataset.route === String(seat);
      el.classList.toggle("following", selected);
      // A later seat can be returning along the very same road.
      if (selected) el.parentElement?.append(el);
    }
    const o = a.orders[seat];
    if (watch)
      watch.textContent =
        seat === local
          ? `${o.purse[2]} Fare left · Choose a seat to follow.`
          : `${seatName(seat)}${seat === a.maker ? " makes" : ""} · ${path(seat)} · ${marks[o.quote.mark]} · ${o.purse[2]} Fare left`;
  }
  follow.forEach((b, i) => {
    b.onclick = () => select(i);
    const img = b.querySelector("img");
    if (img && adapter.crew) img.src = adapter.crew.portrait(i);
    else if (img) img.hidden = true;
  });
  select(local);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let prior = "",
    last = -1;
  return (frame: Frame) => {
    const { phase } = frame;
    if (prior !== phase) {
      stage.textContent = label[phase];
      hand.textContent =
        phase === "reveal" || phase === "travel"
          ? `${seatName(a.maker)} chose ${a.landing.name}`
          : `${a.landing.name} · ${winner} wins${a.supply.deciding !== null ? ` · ${seatName(a.supply.deciding)} broke the tie` : ""}`;
      prior = phase;
    }
    const progress = reduced.matches ? 1 : frame.progress;
    if (last !== progress) place(pawns, a, progress);
    last = progress;
  };
}
