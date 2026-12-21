import { openServer, shots, source } from "./control-host.mjs";
import { start, layout } from "./policy.mjs";
import { summary, validate } from "../level-qa2/observe.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const out = process.env.QA3_OUT ?? "test-results/p3/" + source.slice(0, 8);
mkdirSync(out, { recursive: true });
const server = await openServer();
try {
  for (const spec of process.argv.slice(2)) {
    const [name, mode = "guided", x = "3116", kind, frames] = spec.split(":");
    const options = { mode, x: +x, profile: kind === "ride" ? 91918 : 240279 };
    const tape = layout(options);
    if (kind === "visible") tape.bag[1] = 175;
    if (kind === "step") {
      tape.reference[0][0].words[906] = "equip ball";
      tape.reference[0][1].words[600] = "equip steps";
    }
    if (kind === "grip") {
      tape.reference[0][1].words[600] = "climbing claws";
      const m = tape.reference[0][1].moves;
      m[1731] = 0;
      delete m[1718];
    }
    if (kind === "fire") {
      tape.reference[0][1].words[600] = "grappling gun";
    }
    if (kind === "retry") {
      const moves = tape.reference[0][1].moves;
      moves[1738] = 8;
      moves[1774] = 0;
    }
    const p = await server.open(tape);
    try {
      await start(p, options);
      if (["grip", "pending", "step", "retry"].includes(kind))
        await p.evaluate(
          ({ kind, mode }) => {
            const q = qa.guest,
              follow = q.reader.decide;
            const first =
              kind === "grip"
                ? 1746
                : kind === "pending"
                  ? 2249
                  : kind === "retry"
                    ? 1788
                    : 1728;
            q.decisions = [];
            q.reader = {
              at: first,
              decide(goal, t) {
                if (t < first + 3) return { mask: 4 };
                if (kind === "retry" && mode === "guided")
                  return follow(goal, t);
                if (
                  !q.decisions.length &&
                  goal.includes("Steps · keep straight") &&
                  !goal.includes("↑")
                ) {
                  q.decisions.push(["steps", t, goal, t + 18]);
                }
                const late = q.decisions[0]?.[3];
                return {
                  mask: mode === "break" && t >= late && t < late + 48 ? 2 : 0,
                };
              },
            };
          },
          { kind, mode },
        );
      // Fixed timing on either link even if a steady straight label
      // replaces the generic in-flight wording.
      if (!kind || kind === "ball")
        if (mode === "right")
          await p.evaluate(() => {
            const q = qa.guest,
              next = q.reader.decide;
            let first;
            q.reader.decide = (goal, t) => {
              const normal = next(goal, t);
              if (
                !first &&
                t > 1728 &&
                /ball · Chalk · (stay straight|steer)/.test(goal)
              ) {
                first = t;
                q.decisions.push(["fixed", t, goal, t + 6, t + 30]);
              }
              return first && t < first + 48
                ? { mask: t >= first + 6 && t < first + 30 ? 2 : 0 }
                : normal;
            };
          });
      if (kind === "ride")
        await p.evaluate(() => {
          const q = qa.guest,
            next = q.reader.decide;
          let takeoff;
          q.reader.decide = (goal, t) => {
            if (
              !takeoff &&
              t > 2120 &&
              goal.includes("Heights") &&
              /Stop . ↑ Launch/.test(goal)
            )
              takeoff = t + 6;
            if (takeoff && t >= takeoff && t < takeoff + 3) return { mask: 4 };
            return next(goal, t);
          };
        });
      if (frames)
        await shots(p, out, name, frames.split(",").map(Number), true);
      await p.evaluate(() => qa.run());
      const host = await p.evaluate(summary, 0);
      const player = await p.evaluate(summary, 1);
      const extra = await p.evaluate(() => {
        const tape = [qa, qa.guest].map((q, seat) => {
          const f = qa.trace.findIndex((a) => a[seat][10]);
          let l = qa.trace.findIndex((a, t) => t > f && !a[seat][10]);
          return {
            f,
            l,
            decisions: q.decisions,
            frames: qa.trace.slice(Math.max(f - 75, 0), l + 110).map((a, i) => {
              const r = a[seat],
                e = r[27];
              return [
                Math.max(f - 75, 0) + i,
                r[13],
                r[3],
                r[4],
                r[9],
                r[10],
                r[5],
                r[7],
                e.axis,
                e.mechanic,
                e.line,
                e.landing,
                r[15],
              ];
            }),
            queue: qa.schedule.filter(
              ([n, t]) => n === seat && t >= f - 80 && t <= l + 20,
            ),
          };
        });
        const all = qa.trace.at(-1).map((r) => [r[7], r[16], r[5], r[27].bags]);
        return { tape, all };
      });
      const r = { source, name, options, host, player, extra };
      writeFileSync(join(out, name + ".json.gz"), gzipSync(JSON.stringify(r)));
      validate(host);
      validate(player);
      console.log(
        name,
        player.finish,
        player.totals,
        player.used,
        player.contact?.[0],
        player.launches.slice(0, 2),
        extra.tape[1].decisions,
      );
    } finally {
      await p.close();
    }
  }
} finally {
  await server.close();
}
