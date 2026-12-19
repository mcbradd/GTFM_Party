import { maps } from "./maps.ts";
import type { State } from "./types.ts";

export function summary(s: Pick<State, "turn" | "scores" | "delta" | "runners">, seat: number) {
  const high = Math.max(...s.scores);
  const players = s.scores.map((score, i) => ({
    name: `P${i + 1}${i === seat ? " · You" : ""}`,
    score: Number(score),
    won: score === high,
    done: s.runners[i]?.done ?? false,
  }));
  const maker = players[s.turn];
  const n = Math.abs(s.delta);
  const sign = maker.done ? "+" : "−";
  return {
    maker: maker.name,
    players,
    reason: `${n} other${n === 1 ? "" : "s"} ${maker.done ? "missed" : "finished"} × ${sign}1 = ${n ? sign : ""}${n}`,
    total: `${maker.score - s.delta} ${sign} ${n} = ${maker.score}`,
  };
}

const pawn = `<svg class="gtfm-pawn" viewBox="0 0 64 80" aria-hidden="true">
<g fill="#ffcd49" stroke="#231334" stroke-width="4" stroke-linejoin="round">
<ellipse cx="32" cy="68" rx="27" ry="9" fill="#fb775d"/>
<path d="M13 67 Q21 53 20 39 H44 Q43 53 51 67 Q32 73 13 67Z"/>
<path d="M6 8L22 14Q32 10 42 14L58 8L56 28Q61 50 32 50Q3 50 8 28Z"/>
</g><rect x="14" y="22" width="36" height="20" rx="10" fill="#231334"/>
<path stroke="#fff8cd" stroke-width="5" stroke-linecap="round" d="M25 30v4M39 30v4"/>
</svg>`;

function board(turn: number, seat: number) {
  const stops = maps
    .map(({ name, color, walls }, i) => {
      const cells = walls.map((cell) => `M${cell % 13} ${Math.floor(cell / 13)}h1v1h-1Z`).join("");
      return `<div class="gtfm-stop" style="--paper:${color};grid-column:${i < 3 ? i + 1 : 6 - i};grid-row:${i < 3 ? 1 : 2}" ${i === turn ? 'aria-current="step"' : ""}>
 <svg viewBox="0 0 13 7" aria-hidden="true"><path fill="#352144" d="${cells}"/></svg>
 <span>${i + 1} · ${name}</span>${i === turn ? pawn : ""}
 </div>`;
    })
    .join("");
  return `<div class="gtfm-title">${turn === seat ? "You build next" : `P${turn + 1} builds next`} · ${maps[turn].name}</div>
 <div class="gtfm-route">
 <svg class="gtfm-road" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
 <defs><path id="gtfm-trail" d="M100 50 Q200 0 300 50 T500 50 C630 0 630 200 500 150 Q400 100 300 150 T100 150" /></defs><use href="#gtfm-trail" fill="none" stroke="#fa887c" stroke-width="15"/>
 <use href="#gtfm-trail" stroke="#fff3af" stroke-width="5" stroke-dasharray="8 7" fill="none"/>
 </svg>${stops}</div>`;
}

function results(s: State, seat: number) {
  const { players, maker, reason, total } = summary(s, seat);
  const final = s.phase === "final";
  const winners = players.filter((p) => p.won);
  const title = final
    ? winners.length === 1
      ? `${winners[0].name} wins!`
      : `${winners.length} players share the win!`
    : `Maker ${maker} ${players[s.turn].done ? "finished" : "missed"}`;
  const cards = players
    .map(
      (p, i) => `<div class="gtfm-ticket" style="--paper:${maps[i].color}">
 <b>${p.name}</b><strong>${final ? p.score : p.done ? "In!" : "Miss"}</strong>
 <span>${final ? (p.won ? "★ Winner" : "Points") : i === s.turn ? "Maker" : "Runner"}</span></div>`,
    )
    .join("");
  return `<div class="gtfm-title">${title}</div><div class="gtfm-lineup">${cards}</div>
 <div class="gtfm-math">${final ? "Choose Home to play again" : `${reason} <b>Maker total &nbsp; ${total}</b>`}</div>`;
}

export function panel(root: HTMLElement, s: State, seat: number) {
  root.innerHTML = `<div class="gtfm-show">${s.phase === "board" ? board(s.turn, seat) : results(s, seat)}</div>`;
}
