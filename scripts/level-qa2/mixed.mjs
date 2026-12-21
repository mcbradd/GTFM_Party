import fs from "node:fs";
import { resolve } from "node:path";
import { reader } from "../level-qa/read.mjs";
import { setup, shots, source } from "./control-host.mjs";
import { summary, validate } from "./observe.mjs";
import tape from "./player-openings.json" with { type: "json" };

const [dir = "test-results/p2/frozen", type = "both"] = process.argv.slice(2);
const out = resolve(dir);
function request(late, authored, aligned) {
  const profile = 192467;
  const reference = structuredClone([tape[profile]]);
  const [h, g] = reference[0];
  const replace = (seq, last, extra) =>
    Object.assign(Object.fromEntries(Object.entries(seq).filter(([t]) => +t <= last)), extra);
  if (authored) {
    h.words = replace(h.words, 720, {});
    h.moves = replace(h.moves, 1599, {
      1675: 0,
      ...(aligned ? { 1710: 2, 1718: 0 } : {}),
      1745: 4,
      1746: 0,
    });
    g.words = replace(g.words, 648, {});
    g.moves = replace(g.moves, 1552, { 1608: 0, 1740: 2, 1750: 0, 1792: 4, 1795: 0 });
    return { profile, bag: [3100, 237], humans: [0, 1], reference };
  }
  h.words = replace(h.words, 720, { 1974: "climbing chalk" });
  h.moves = replace(h.moves, 1599, { 1761: 256, 1985: 0 });
  g.moves = replace(g.moves, 1615, late ? { 1979: 4, 1983: 0 } : { 1767: 256, 1985: 0 });
  g.words = replace(g.words, 648, late ? {} : { 1974: "climbing chalk" });
  return { profile, humans: [0, 1], reference };
}
function respond({ at, seat }) {
  const q = seat ? qa.guest : qa,
    climb = q.reader;
  let launched = false,
    up = -1,
    first = -1;
  q.reader = {
    at,
    decide(goal, t) {
      const move = (mask) => ({ mask });
      if (launched || goal.includes("Climbing")) {
        launched = true;
        return climb.decide(goal, t);
      }
      const m = goal.match(/Chalk ([←→]) (\d+)/);
      const n = goal.match(/Mill ([←→]) (\d+)/) || goal.match(/([←→]) (\d+) · Mill/);
      const ready = goal.includes("↑ Launch") || goal.includes("↑ Rope") || goal.includes("↑ Fire");
      if (m && first < 0) first = t;
      if (first >= 0 && t - first < 24) return move(0);
      if (m) return move(m[1] === "←" ? 1 : 2);
      if (n && +n[2] > 36) return move(n[1] === "←" ? 1 : 2);
      if (ready && t - up > 22) {
        up = t;
        return move(4);
      }
      return move(0);
    },
  };
}
const b = await setup();
async function mixed(stem) {
  const late = stem === "late",
    aligned = stem === "aligned",
    authored = aligned || stem === "outside";
  const task = request(late, authored, aligned);
  const p = await b.open(task);
  try {
    await p.evaluate(() => qa.start());
    for (const seat of [0, 1]) {
      const args = { seat, at: authored ? (seat ? 1797 : 1748) : 1992 };
      await p.evaluate(reader, args);
      if (!authored) await p.evaluate(respond, args);
    }
    const times = {
      late: [1969, 1975, 1978, 1981],
      contest: [1900, 1975, 1987, 2017, 2092, 2185, 3652],
      aligned: [1705, 1717, 1732, 1747, 1753, 1795, 1801, 3652],
      outside: [1732, 1753],
    }[stem];
    const frames = await shots(p, out, stem, times, true);
    for (const r of frames.filter((r) => r.seat === 1)) console.log(r.t, r.goal, r.info);
    await p.evaluate(() => qa.run());
    for (const seat of [0, 1]) {
      const r = await p.evaluate(summary, seat);
      console.log(
        stem,
        seat,
        r.finish,
        r.contact,
        r.launches[0],
        r.used,
        r.built,
        r.goals.at(-1),
        r.compared,
      );
      validate(r);
      fs.writeFileSync(resolve(out, `${stem + seat}.json`), JSON.stringify({ source, stem, ...r }));
    }
    if (stem === "contest") {
      const rows = await p.evaluate(() => {
        const rounds = [];
        for (let i = 1; i <= 6; i++) {
          qa.start();
          const clear = qa.trace[0].every(
            (s) =>
              !s[5] &&
              !s[6].length &&
              !s[7].length &&
              s[8] === null &&
              !s[16].length &&
              !s[27].pursuits.length &&
              s[27].pursuing === -1 &&
              s[27].bags.every((b) => !b[6]),
          );
          if (i === 6) qa.run(90);
          else qa.run();
          const { maker, totals, compared, finish, preOverride } = qa.result();
          rounds.push({
            maker,
            totals,
            clear,
            synced: JSON.stringify(qa.trace) === JSON.stringify(qa.guest.trace),
            states: qa.trace.length,
            ...(i < 6 ? { compared, finish, preOverride } : {}),
          });
        }
        return rounds;
      });
      console.log("rematch", rows.at(-1));
      fs.writeFileSync(resolve(out, "reset.json"), JSON.stringify({ source, rows }));
    }
  } finally {
    await p.close();
  }
}
try {
  for (const name of ["contest", "late", "aligned", "outside"])
    if (type === "both" || type === name) await mixed(name);
} finally {
  await b.close();
}
