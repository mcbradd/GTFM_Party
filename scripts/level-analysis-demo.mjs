// #3. Analyze genuine Demo matches, including unfinished prefixes, in the requested order.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { draw } from "./level-analysis-demo-draw.mjs";
import { classify } from "./level-study/piers.mjs";

const hash = (b) => createHash("sha256").update(b).digest("hex");
const n = (a, p) => a.filter(p).length;
const sum = (a, p) => a.reduce((s, x) => s + p(x), 0);
const by = (a, f, fn) =>
  Object.fromEntries(Object.entries(Object.groupBy(a, f)).map(([k, v]) => [k, fn(v)]));
const mean = (a) => (a.length ? sum(a, (x) => x) / a.length : null);
const median = (a) => {
  const v = a.toSorted((a, b) => a - b);
  return v.length ? (v[Math.floor(v.length / 2)] + v[Math.floor((v.length - 1) / 2)]) / 2 : null;
};
const measure = (a, k) => a.map((p) => p[k]).filter(Number.isFinite);
const seats = [0, 1, 2, 3, 4, 5];
const crate = ["fixed tiny crate", 242, 300.75];
const initial = [
  [[728, 268], [crate], false],
  [[805, 290], [], false],
  [null, [["fixed tiny triggered bell", 228, 306.79998779296875]], true],
  [null, [["left dragon", 620, 269]], false],
  [0, [["fixed tiny crate", 250, 300.75]], false],
  [[728, 268], [crate], false],
];
const flag = [2996, 3047, 2950, 3062.5, 3020, 2962];

function checkGeometry(row, arm) {
  const m = row.maker,
    g = row.geometry;
  assert.deepEqual(g.start, { x: 135, y: 294 });
  assert.equal(g.base, -2305);
  const { left, right } = g.path.creek;
  assert.equal(left, 660 + (m % 2 ? 1280 : 330) + (m % 3) * 38);
  const span =
    { narrow: 610, wide: 790, span730: 730, span760: 760 }[arm] ??
    610 + 30 * ((4 * row.room + 4 * m) % 7);
  assert.equal(right - left, span);
  const varied = arm === "varied";
  const rotation = arm === "rotation" || arm === "candidate" || arm === "bank";
  if (arm === "bank") {
    assert.equal(g.generation, 8);
    assert.equal(g.upperOffset, [0, 92, 116][(row.room + row.profile) % 3]);
    const step = [0, 4, 5].includes(m);
    assert.equal(g.path.solids.length, step ? 4 : 3);
    if (step)
      assert.deepEqual(g.path.solids[3], {
        kind: "rock",
        attachmentPoint: "Single",
        rigidity: 10,
        x: 280,
        width: 60,
        y: 304,
        bottom: 320,
      });
  }
  const shift = rotation
    ? [0, 92, 116][(row.room + row.profile) % 3]
    : varied
      ? (row.room + row.profile) % 2
        ? 116
        : 92
      : Number(arm.match(/^(?:offset|terrace)(\d+)$/)?.[1] ?? 0);
  const landing = varied || rotation || arm === "landing" || arm.startsWith("terrace");
  const x = 2978 + shift;
  const log = g.path.solids[0];
  const gap = arm === "near" ? [112, 142] : arm === "far" ? [176, 210] : [144, 176];
  assert.equal(log.x + 66, m % 2 ? right + gap[1] : left - gap[0]);
  const stack = g.shelves.filter((s) => s.kind === "viaduct" || s.kind === "mill");
  assert.equal(stack.length, 7);
  for (const [i, s] of stack.entries()) {
    const b = s.bearings[0];
    assert.equal(s.y, i < 6 ? -1 - i * 375 : -2305);
    if (arm !== "comparison") {
      assert.equal(b.x, landing && !i ? 2978 : x);
      assert.equal(s.width, i === 6 ? 560 : landing && !i ? 608 : 368);
      assert.equal(s.x + s.width / 2, b.x);
    }
    assert(s.x >= -500 && s.x + s.width <= 3600);
    if (i) {
      const lower = stack[i - 1];
      assert.equal(b.floor, lower.y);
      assert(b.x - b.half >= lower.x && b.x + b.half <= lower.x + lower.width);
    }
  }
  if (arm !== "comparison") {
    assert.equal(
      g.flag.x,
      arm === "mirror" ? 5956 - flag[m] : arm === "center" ? 2978 : flag[m] + shift,
    );
  }
  assert.equal(g.ledges.length, 3);
  assert.equal(g.flag.x, g.ledges[2].x + g.ledges[2].width / 2);
  assert.equal(g.flag.y, g.ledges[2].y - 54);
  const roof = stack.at(-1);
  assert(g.ledges.every((l) => l.x >= roof.x && l.x + l.width <= roof.x + roof.width));
}

function summarizeEntrant(p, i, row, first, tied) {
  const finish = p.finish;
  assert(finish === null ? row.censored : finish > 0 && finish <= row.ticks && p.assists >= 3);
  assert.equal(p.credits.at(-1)[1].length, p.assists);
  assert.equal(p.credits.find((c) => c[1].length >= 3)?.[0], p.third);
  assert.equal(
    p.chalk,
    n(p.route, (r) => r[5] === "chalk"),
  );
  assert.equal(
    p.built.length,
    n(row.draws, (d) => d.seat === i && d.accepted),
  );
  const side = classify(p, i, row.geometry);
  const role = p.route[0]?.[5] ?? "none",
    start = p.route[0]?.[0];
  const shot = p.climbs.find((c) => c.tick > start);
  const water = p.waterTicks.map((v) => +!!v).join("");
  const score = row.censored
    ? null
    : n(row.racers, (q) => q.finish > finish) + Number(i === row.maker);
  if (!row.censored) assert.equal(row.scores[i], score);
  const win = finish !== null && finish === first ? 1 / tied : 0;
  return {
    seat: i,
    maker: i === row.maker,
    wpm: row.wpm[i],
    opening: row.draws.find((d) => d.seat === i)?.phrase,
    side,
    tool: role,
    water,
    signature: `${water}/${p.route.map((a) => a[5]).join("/")}`,
    courseTick: p.nearTick,
    far: p.farTick,
    creek: p.creekTick,
    bank: p.bankTick,
    mill: p.millTick,
    waterTicks: p.waterTicks[1],
    typing: p.typing,
    launch: start,
    x: p.route[0]?.[1],
    gripX: shot?.x,
    travel: shot ? Math.abs(shot.x - p.route[0][1]) : null,
    alignment: shot ? shot.tick - start : null,
    climb: p.roof && shot ? p.roof.tick - shot.tick : null,
    roof: p.roof?.tick,
    roofX: p.roof?.x,
    credits: p.roof?.credits,
    flagLeg: p.roof && finish ? finish - p.roof.tick : null,
    third: p.third,
    chalk: p.chalk,
    touch: p.touch?.[0],
    finish,
    win,
    score,
    close: !!finish && finish <= first + 120,
    at: p.at,
    used: p.used,
    built: p.built,
  };
}

const opposite = (a, threshold = Infinity) =>
  new Set(a.filter((p) => p.side && p.finish && p.finish <= threshold).map((p) => p.side)).size ===
  2;
export function readArm(dir, rooms, probe) {
  const get = (file) => readFileSync(join(dir, file));
  const m = JSON.parse(get("manifest.json"));
  const events = get("events.jsonl")
    .toString()
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  assert(events.at(-1).complete);
  assert.deepEqual(
    m.rooms.toSorted((a, b) => a - b),
    rooms.toSorted((a, b) => a - b),
  );
  const arm = probe ?? m.arm;
  const matches = rooms.map((room, index) => {
    const bytes = get(`${room}.json.gz`),
      event = events.find((e) => e.room === room);
    assert.equal(hash(bytes), event.sha256);
    const data = JSON.parse(gunzipSync(bytes));
    assert.equal(data.room, room);
    assert.equal(data.arm, m.arm);
    const totals = seats.map(() => 0);
    assert.equal(data.rows.length, event.races);
    const races = data.rows.map((r, j) => {
      assert.equal(r.maker, j);
      assert.equal(r.profile, room * 6 + j);
      assert.equal(r.room, room);
      assert.deepEqual(r.wpm, data.rows[0].wpm);
      const header = arm === "bank" ? "#race=8." : arm === "candidate" ? "#race=7." : "#race=6.";
      assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.split(header)[1])), [
        r.profile,
        ...initial[j],
        0,
      ]);
      checkGeometry(r, arm);
      if (r.censored) {
        assert.equal(r.ticks, m.censor);
        assert.equal(r.scores, null);
        assert.equal(r.totals, null);
        assert.equal(j + 1, data.rows.length);
      }
      assert.equal(r.racers.length, 6);
      const ticks = r.racers
        .map((p) => p.finish)
        .filter(Number.isFinite)
        .sort((a, b) => a - b);
      assert.equal(ticks.length < 6, r.censored);
      const first = ticks[0],
        tied = n(ticks, (v) => v === first);
      const entrants = r.racers.map((p, i) => summarizeEntrant(p, i, r, first, tied));
      if (!r.censored) {
        for (const p of entrants) totals[p.seat] += p.score;
        assert.deepEqual(r.totals, totals);
      }
      const gaps = ticks.slice(1).map((t, i) => t - ticks[i]);
      return {
        id: r.profile,
        roundDigest: hash(JSON.stringify(r, (k, v) => (k === "totals" ? undefined : v))),
        room,
        turn: j,
        censored: r.censored,
        first,
        last: ticks[5],
        tied,
        secondGap: gaps[0],
        closest: gaps.length ? Math.min(...gaps) : null,
        spread: ticks.length === 6 ? ticks[5] - first : null,
        split: opposite(entrants, first + 120),
        both: opposite(entrants),
        coarse: new Set(entrants.filter((p) => p.close).map((p) => p.signature)).size >= 2,
        rejected: n(r.draws, (d) => d.accepted === false),
        pending: n(r.draws, (d) => !d.submitted),
        block: Math.floor(index / 7),
        entrants,
      };
    });
    assert(races.at(-1).censored || races.length === 6);
    return {
      room,
      block: Math.floor(index / 7),
      races,
      digest: event.sha256,
      gameplay: hash(JSON.stringify(data.rows)),
    };
  });
  return { manifest: m, matches };
}

function counts(a) {
  return {
    starts: a.length,
    finishes: n(a, (p) => p.finish),
    makers: n(a, (p) => p.maker),
    sent: n(a, (p) => p.launch),
    chalk: n(a, (p) => p.chalk),
    six: n(a, (p) => p.chalk === 6),
    three: n(a, (p) => p.third),
    receipts: n(a, (p) => p.touch),
    shortRoof: n(a, (p) => p.credits < 3),
    points: sum(a, (p) => p.score ?? 0),
    wins: sum(a, (p) => p.win),
    outright: n(a, (p) => p.win === 1),
    firstRecords: n(a, (p) => p.win),
    left: n(a, (p) => p.side === "left"),
    right: n(a, (p) => p.side === "right"),
    leftWins: sum(a, (p) => (p.side === "left" ? p.win : 0)),
    rightWins: sum(a, (p) => (p.side === "right" ? p.win : 0)),
    earlier: n(a, (p) => p.close),
    ...Object.fromEntries(
      [
        "far",
        "creek",
        "bank",
        "mill",
        "waterTicks",
        "typing",
        "launch",
        "x",
        "travel",
        "alignment",
        "climb",
        "roof",
        "flagLeg",
        "finish",
      ].map((k) => [k, mean(measure(a, k))]),
    ),
  };
}
export function metrics(races) {
  const a = races.flatMap((r) => r.entrants);
  return {
    ...counts(a),
    races: races.length,
    certified: n(races, (r) => !r.censored),
    tied: n(races, (r) => r.tied > 1),
    split: n(races, (r) => r.split),
    both: n(races, (r) => r.both),
    coarse: n(races, (r) => r.coarse),
    rejected: sum(races, (r) => r.rejected),
    pending: sum(races, (r) => r.pending),
    firstMedian: median(measure(races, "first")),
    lastMedian: median(measure(races, "last")),
    gap: mean(measure(races, "secondGap")),
    closest: mean(measure(races, "closest")),
    spread: mean(measure(races, "spread")),
  };
}

export function summarize(matches) {
  const rounds = matches.flatMap((m) => m.races);
  const entrants = rounds.flatMap((r) => r.entrants);
  const main = metrics(rounds);
  return {
    main: {
      rooms: matches.length,
      completeMatches: n(matches, (m) => !m.races.at(-1).censored),
      opportunities: matches.length * 6,
      unplayed: matches.length * 6 - rounds.length,
      ...main,
    },
    blocks: by(rounds, (r) => r.block, metrics),
    turn: by(rounds, (r) => r.turn, metrics),
    seat: by(entrants, (p) => p.seat, counts),
    tools: by(entrants, (p) => p.tool, counts),
    bySpeed: by(entrants, (p) => (p.wpm < 30 ? "under30" : "other"), counts),
    byWater: by(entrants, (p) => p.water, counts),
    side: by(entrants, (p) => p.side, counts),
    sideByTool: by(entrants, (p) => `${p.side}/${p.tool}`, counts),
    censored: rounds
      .filter((r) => r.censored)
      .map((r) => ({
        room: r.room,
        turn: r.turn,
        unresolved: r.entrants.filter((p) => !p.finish),
      })),
  };
}
function interval(rooms) {
  // One independent cluster per fresh launch. Keep all six turns and both arms paired.
  const strata = Object.values(Object.groupBy(rooms, (r) => r.room % 7));
  assert.equal(strata.length, 7);
  assert(strata.every((s) => s.length === strata[0].length));
  let state = 0x30854129;
  const resample = () =>
    strata.flatMap((g) =>
      g.map(() => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return g[Math.floor((g.length * state) / 2 ** 32)];
      }),
    );
  const samples = Array.from({ length: 2500 }, resample);
  return Object.fromEntries(
    [
      "split",
      "beforeCutoff",
      "both",
      "coarse",
      "left",
      "leftWins",
      "completed",
      "firstMean",
      "lastMean",
    ].map((k) => {
      const change = (rs) => mean(rs.map((r) => r[k]).filter(Number.isFinite));
      const v = samples
        .map(change)
        .filter(Number.isFinite)
        .sort((a, b) => a - b);
      return [
        k,
        {
          delta: change(rooms),
          lower: v[Math.floor(v.length * 0.025)],
          upper: v[Math.floor(v.length * 0.975)],
        },
      ];
    }),
  );
}
export function compare(original, altered) {
  assert.equal(original.length, altered.length);
  const pairs = [];
  const examples = [];
  const perRoom = original.map((before, i) => {
    const after = altered[i],
      room = before.room;
    assert.equal(room, after.room);
    const q = before.races.slice(0, after.races.length).map((r, j) => {
      const t = after.races[j];
      assert.equal(t.id, r.id);
      const cutoff = opposite(t.entrants, r.first + 120);
      if (t.split !== r.split || t.censored !== r.censored || t.split !== cutoff)
        examples.push([room, j, +r.split, +t.split, +cutoff, r.first, t.first, r.last, t.last]);
      for (const [seat, a] of r.entrants.entries()) {
        const b = t.entrants[seat];
        assert.equal(a.wpm, b.wpm);
        const change = (k) => (Number.isFinite(a[k]) && Number.isFinite(b[k]) ? b[k] - a[k] : null);
        pairs.push({
          ...a,
          changedTool: a.tool !== b.tool,
          changedBuild: a.built.join("|") !== b.built.join("|"),
          becameLeft: a.side === "right" && b.side === "left",
          becameRight: a.side === "left" && b.side === "right",
          won: !a.win && !!b.win,
          lost: !!a.win && !b.win,
          earlier: change("finish") < 0,
          later: change("finish") > 0,
          delta: change("finish"),
          preLaunch: change("launch"),
          atFirstClimb: change("alignment"),
          laterClimbs: change("climb"),
          shift: change("travel"),
          lastLeg: change("flagLeg"),
        });
      }
      return { r, t, cutoff };
    });
    const diff = (f) => (sum(after.races, f) - sum(before.races, f)) / 6;
    const times = (k) =>
      mean(
        q
          .filter(({ r, t }) => Number.isFinite(r[k]) && Number.isFinite(t[k]))
          .map(({ r, t }) => t[k] - r[k]),
      );
    return {
      room,
      split: diff((r) => +r.split),
      both: diff((r) => +r.both),
      coarse: diff((r) => +r.coarse),
      completed: diff((r) => +!r.censored),
      firstMean: times("first"),
      lastMean: times("last"),
      left: diff((r) => n(r.entrants, (p) => p.side === "left") / 6),
      leftWins: diff((r) => sum(r.entrants, (p) => (p.side === "left" ? p.win : 0))),
      gained: n(q, (x) => x.t.split && !x.r.split),
      lost: n(q, (x) => !x.t.split && x.r.split),
      before: n(q, (x) => x.cutoff),
      beforeCutoff: (n(q, (x) => x.cutoff) - n(q, (x) => x.r.split)) / 6,
      matched: q.length,
      pairedComplete: n(q, (x) => !x.r.censored && !x.t.censored),
    };
  });
  function effects(ps) {
    return {
      n: ps.length,
      ...Object.fromEntries(
        [
          "changedTool",
          "changedBuild",
          "becameLeft",
          "becameRight",
          "won",
          "lost",
          "earlier",
          "later",
        ].map((k) => [k, n(ps, (p) => p[k])]),
      ),
      ...Object.fromEntries(
        ["delta", "preLaunch", "atFirstClimb", "laterClimbs", "shift", "lastLeg"].map((k) => [
          k,
          mean(measure(ps, k)),
        ]),
      ),
    };
  }
  return {
    matched: sum(perRoom, (r) => r.matched),
    pairedComplete: sum(perRoom, (r) => r.pairedComplete),
    gained: sum(perRoom, (r) => r.gained),
    lost: sum(perRoom, (r) => r.lost),
    originalCutoff: sum(perRoom, (r) => r.before),
    intervals: interval(perRoom),
    sameField: effects(pairs),
    byPriorTool: by(pairs, (p) => p.tool, effects),
    byPriorSide: by(pairs, (p) => p.side, effects),
    bySeat: by(pairs, (p) => p.seat, effects),
    bySpeed: by(pairs, (p) => (p.wpm < 30 ? "under30" : "other"), effects),
    examples,
    perRoom,
  };
}

export function archive(arms, output) {
  mkdirSync(output);
  for (const [k, v] of Object.entries(arms)) {
    const bytes = gzipSync(JSON.stringify(v), { level: 9 });
    writeFileSync(join(output, `${k}.json.gz`), bytes, { flag: "wx" });
    console.log(k, bytes.length, hash(bytes));
  }
}
const baseArms = [
  "control",
  "offset76",
  "offset92",
  "offset116",
  "center",
  "mirror",
  "narrow",
  "wide",
  "near",
  "far",
  "landing",
  "terrace92",
  "terrace116",
  "varied",
  "rotation",
];
if (import.meta.main) {
  const [mode, root, out] = process.argv.slice(2);
  assert(["sample", "archive"].includes(mode));
  const rooms = draw("discovery");
  const records = Object.fromEntries(baseArms.map((arm) => [arm, readArm(join(root, arm), rooms)]));
  const results = {};
  const control = records.control.matches;
  for (const style of ["varied", "rotation"])
    for (const [i, m] of records[style].matches.entries()) {
      for (const r of m.races) {
        const key =
          style === "rotation"
            ? ["landing", "terrace92", "terrace116"][(r.room + r.id) % 3]
            : (r.room + r.id) % 2
              ? "terrace116"
              : "terrace92";
        assert.equal(r.roundDigest, records[key].matches[i].races[r.turn].roundDigest);
      }
    }
  for (const [k, v] of Object.entries(records)) {
    const description = summarize(v.matches);
    const result = { ...description, paired: compare(control, v.matches) };
    results[k] = result;
    if (k.startsWith("terrace") || k === "varied" || k === "rotation")
      result.versusLanding = compare(records.landing.matches, v.matches);
    if (k === "narrow") result.versusWide = compare(records.wide.matches, v.matches);
    if (k === "near") result.versusFar = compare(records.far.matches, v.matches);
    if (k === "rotation") result.versusVaried = compare(records.varied.matches, v.matches);
    const { main: m } = result;
    console.log(
      k,
      m.races,
      m.certified,
      m.left,
      m.leftWins,
      m.split,
      m.both,
      m.coarse,
      result.paired.originalCutoff,
      m.firstMedian,
      m.lastMedian,
    );
  }
  if (mode === "archive") archive({ records, results }, out);
  else if (out) writeFileSync(out, `${JSON.stringify(results, null, 2)}\n`);
}
