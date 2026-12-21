import assert from "node:assert/strict";
import { createServer } from "vite";
import R from "@dimforge/rapier2d-deterministic-compat";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { coursePiece } = await server.ssrLoadModule("/src/games/edition/words.ts");
  const { river, courseBounds } = await server.ssrLoadModule("/src/games/edition/river.ts");
  for (const [name, mode] of Object.entries({
    ball: "Held",
    hook: "Single",
    "sticky ball": "Single",
    rope: "Multiple",
    ropes: "Multiple",
    chain: "Multiple",
    lasso: "Multiple",
  }))
    assert.equal(coursePiece(name)?.attachmentPoint, mode, name);
  for (const mode of [
    "drag",
    "swing",
    "wrap",
    "bridge",
    "pin",
    "contest",
    "switch",
    "held",
    "lasso",
  ]) {
    const s = river(undefined, undefined, undefined, courseBounds, 1);
    try {
      s.lineUp();
      const { x, y } = s.startPoint;
      const put = (name, dx, dy) => {
        s.drop(coursePiece(name), { x: x + dx, y: y + dy });
        return s.props.at(-1);
      };
      const tool = put(
        mode === "pin" ? "hook" : mode === "held" ? "ball" : mode === "lasso" ? "lasso" : "rope",
        36,
        mode === "held" ? -5 : 10,
      );
      const a =
        mode === "swing"
          ? put("platform", 0, -130)
          : mode === "switch"
            ? put("fixed tiny triggered bell", -42, 0)
            : mode === "lasso"
              ? put("dog", -62, -5)
              : put("ball", -51, -5);
      const b = mode === "bridge" ? put("box", 90, -10) : undefined;
      s.startRace();
      const r = s.racers[0];
      function tick(input = {}, n = 1, rival = {}) {
        while (n--)
          s.race(
            s.racers.map((_, i) => ({ direction: 0, ...(i === 0 ? input : i === 5 ? rival : {}) })),
          );
      }
      tick({}, 10);
      const grab = { take: true, requestedItem: tool };
      tick(grab, 1, grab);
      assert.ok(
        s.racers.every((p) => !p.cargo),
        "Equal reach must leave the item free",
      );
      tick(grab);
      assert.ok(r.cargo?.item === tool, mode + " grip");
      if (mode === "held") {
        tick({ direction: 1 }, 12);
        assert.ok(r.cargo?.item === tool);
        tick({ take: true });
        assert.ok(!r.cargo);
        continue;
      }
      const activate = { use: true, requestedDevice: a };
      tick(activate, 1, mode === "contest" ? { take: true, requestedItem: a } : {});
      if (mode === "contest") {
        assert.ok(s.racers[5].cargo?.item === a && !tool.binding);
        continue;
      }
      assert.ok(tool.binding?.first.item === a, mode + " first end");
      if (mode === "pin" || mode === "lasso") {
        assert.ok(!r.cargo && tool.binding.complete);
        assert.equal(a.bound === tool, mode === "lasso");
        continue;
      }
      assert.ok(r.cargo?.item === tool);
      if (mode === "switch") {
        tick(activate, 1, activate);
        assert.ok(!a.bound && s.racers[5].switched);
      } else if (mode === "bridge" || mode === "wrap") {
        tick({ use: true, requestedDevice: b ?? a });
        assert.ok(!r.cargo && tool.binding?.second.item === (b ?? a));
        if (b) {
          a.body.setLinvel({ x: -450, y: 0 }, true);
          tick({}, 30);
          const { anchorPosition } = await server.ssrLoadModule(
            "/src/games/edition/attachments.ts",
          );
          const p = anchorPosition(tool.binding.first),
            q = anchorPosition(tool.binding.second);
          assert.ok(Math.hypot(p.x - q.x, p.y - q.y) <= tool.binding.length + 2);
        } else assert.ok(a.bound === tool && s.racers.every((p) => !p.cargoOptions.includes(a)));
      } else {
        const before = a.body.translation().x;
        tick({ direction: 1 }, 45, { take: true, requestedItem: a });
        assert.ok(!s.racers[5].cargo);
        if (mode === "drag") assert.ok(a.body.translation().x > before + 15);
        else {
          const top = r.body.translation();
          assert.ok(top.y < y - 35 && top.x > x + 50);
          tick({}, 180);
          assert.ok(r.body.translation().x < top.x, "gravity swings back");
        }
        tick({ take: true });
        assert.ok(!r.cargo && !tool.binding);
      }
    } finally {
      s.dispose();
    }
  }
  console.log("Six-seat attachment checks passed");
} finally {
  await server.close();
}
