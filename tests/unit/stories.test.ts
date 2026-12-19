import assert from "node:assert/strict";
import test from "node:test";
import { layout, reservations, stories } from "../../scripts/stories.ts";

const start = Date.UTC(2026, 11, 19);
function comment(id: number, login: string, body: string) {
  const created_at = new Date(start + id * 1000).toISOString();
  return { id, user: { login }, body, created_at, updated_at: created_at };
}
test("first claim wins, only the owner releases, expired stories return", () => {
  const entries = [
    comment(1, "a", "/claim ember-arch"),
    comment(2, "b", "/claim ember-arch"),
    comment(3, "b", "/release ember-arch"),
    comment(4, "a", "/claim jade-forks"),
  ];
  const held = reservations(entries, start + 5000);
  assert.equal(held.size, 1);
  assert.equal(held.get("ember-arch")?.login, "a");
  entries.push(comment(5, "a", "/release ember-arch"), comment(6, "b", "/claim ember-arch"));
  assert.equal(reservations(entries, start + 7000).get("ember-arch")?.login, "b");
  assert.equal(reservations(entries, start + 15000000).size, 0);
});
test("parallel claims across the catalog remain independent", () => {
  const entries = [...stories.keys()].map((key, i) => comment(i, String(i), `/claim ${key}`));
  assert.equal(reservations(entries, start + 200000).size, 260);
  assert.throws(() => layout("ember-arch", Array(7).fill(".............")));
  assert.throws(() => layout("ember-arch", ["<script>"]));
});
