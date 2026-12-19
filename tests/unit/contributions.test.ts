import assert from "node:assert/strict";
import test from "node:test";
import {
  linkedRequests,
  listed,
  mayRetry,
  objections,
  result,
  review,
  route,
  sent,
  stewardSummary,
  summaryLine,
} from "../../scripts/contributions.ts";

const run = {
  id: 1,
  head_sha: "abc",
  head_branch: "main",
  path: "",
  display_title: "",
  event: "push",
  run_attempt: 1,
  updated_at: new Date(0).toISOString(),
  html_url: "",
  conclusion: "success",
};
const suite = (conclusion: string, name = "Run npm test") => [
  { name: "test", conclusion, steps: [{ name, conclusion }] },
];
test("only an executed, successful suite and run can pass", () => {
  assert.equal(result(run, suite("success")), "pass");
  assert.equal(result(run, []), "wait");
  assert.equal(result({ ...run, conclusion: null }, suite("success")), "wait");
  assert.equal(result({ ...run, conclusion: "failure" }, suite("failure", "Run npm ci")), "wait");
  assert.equal(result({ ...run, conclusion: "failure" }, suite("failure")), "fail");
});
test("route renamed protected paths and community submissions separately", () => {
  assert.equal(route([{ filename: "README.md" }]), "ordinary");
  assert.equal(
    route([{ filename: "src/f.ts", previous_filename: ".github/workflows/pages.yml" }]),
    "sensitive",
  );
  assert.equal(route([{ filename: "boards/test.json" }]), "community");
  assert.equal(route([{ filename: "tactics/test.json" }]), "community");
});
test("only the bot can mark a response as sent and a new revision is independent", () => {
  const note = { user: { login: "github-actions[bot]" }, body: "<!-- steward:fix-abc -->" };
  assert(sent([note], "fix-abc"));
  assert(!sent([note], "fix-def"));
  assert(!sent([{ ...note, user: { login: "contributor" } }], "fix-abc"));
});
test("backoff and two retries, no replay on success", () => {
  const failed = { ...run, conclusion: "failure" };
  assert(!mayRetry(run));
  assert(!mayRetry(failed, 59999));
  assert(mayRetry(failed, 60000));
  assert(!mayRetry({ ...failed, run_attempt: 2 }, 119999));
  assert(mayRetry({ ...failed, run_attempt: 2 }, 120000));
  assert(!mayRetry({ ...failed, run_attempt: 3 }));
});
test("one reviewer cannot clear another reviewer's objection", () => {
  const objection = { user: { login: "a" }, body: "", commit_id: "a", state: "CHANGES_REQUESTED" };
  const ok = { ...objection, state: "APPROVED" };
  assert(objections([objection, { ...ok, user: { login: "b" } }]));
  assert(!objections([objection, ok]));
});
test("deduplicate local CR links and ignore other repositories", () => {
  assert.deepEqual(
    linkedRequests(
      "Fix #12 and #12 via https://github.com/mcbradd/GTFM_Party/pull/14 https://github.com/other/project/pull/15",
    ),
    [12, 14],
  );
});

test("published credit requires an exact collection entry", () => {
  const row = "- [ember-arch](https://mcbradd.github.io/GTFM_Party/?board=ember-arch) · board";
  assert(listed(`# Collection\r\n${row}\r\n`, "ember-arch", "board"));
  assert(!listed(row, "ember-arch", "tactic"));
  assert(!listed(`${row}-other`, "ember-arch", "board"));
  assert(!listed(row.replace("arch)", "arch-long)"), "ember-arch", "board"));
  assert(!listed(row.replace("https://", "https://example.org/https://"), "ember-arch", "board"));
});
test("log metadata stays in a single indented text line", () => {
  assert.equal(summaryLine("Reviewed\r\n# Heading"), "    Reviewed  # Heading");
});
test("steward summary uses fixed links and reports failure separately", () => {
  assert.match(stewardSummary(false), /Reconciliation failed/);
  assert.match(stewardSummary(true), /Reconciliation completed/);
  for (const passed of [false, true]) {
    const links = [...stewardSummary(passed).matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    assert.deepEqual(
      links,
      ["actions/workflows/pages.yml", "issues", "pulls"].map(
        (path) => `https://github.com/mcbradd/GTFM_Party/${path}`,
      ),
    );
  }
  assert(!summaryLine("##[warning]message").includes("##["));
});
test("each pass updates a CR or merges the tested head and dispatches live publication", async (t) => {
  const pr = {
    state: "open",
    base: { ref: "main", sha: "base" },
    head: { sha: "abc", ref: "feature", repo: { full_name: "mcbradd/GTFM_Party" } },
    user: { login: "mcbradd" },
    changed_files: 1,
    mergeable_state: "clean",
    draft: true,
  };
  const writes: string[] = [];
  const comments: { body: string; id: number; user: { login: string } }[] = [];
  const release = { ...run, display_title: "Release PR 7 base base" };
  let filename = "src/game.ts";
  let unresolved = true;
  let refused = true;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.replace("/repos/mcbradd/GTFM_Party/", "");
    const reply = (value: unknown) => Response.json(value);
    if (init.method === "GET") {
      switch (path) {
        case "pulls/7":
          return reply(pr);
        case "issues/7/comments":
          return reply(comments);
        case "pulls/7/reviews":
          return reply([]);
        case "pulls/7/files":
          return reply([{ filename }]);
        case "actions/workflows/pages.yml/runs":
          return reply({ workflow_runs: [release] });
        case "actions/runs/1/jobs":
          return reply({ jobs: suite(release.conclusion) });
      }
    }
    const data = JSON.parse(String(init.body));
    if (path === "/graphql")
      return reply({
        data: {
          repository: {
            pullRequest: {
              reviewThreads: { nodes: [{ isResolved: !unresolved }], pageInfo: {} },
              commits: { nodes: [{ commit: { statusCheckRollup: { state: "SUCCESS" } } }] },
            },
          },
        },
      });
    writes.push(path);
    switch (path) {
      case "issues/7/comments":
        comments.push({ ...data, id: 9, user: { login: "github-actions[bot]" } });
        return reply(data);
      case "issues/comments/9":
        comments[0].body = data.body;
        return reply(data);
      case "pulls/7/reviews":
        assert.equal(data.event, "REQUEST_CHANGES");
        return new Response(null, { status: 403 });
      case "pulls/7/merge":
        assert.equal(data.sha, "abc");
        if (refused) return new Response(null, { status: 405 });
        return reply({ merged: true, sha: "merged" });
      case "actions/workflows/pages.yml/dispatches":
        assert.equal(data.ref, "main");
        return reply({});
      default:
        throw Error(path);
    }
  });
  async function cr(pattern: RegExp) {
    await review(7, "base", []);
    assert.equal(comments.length, 1);
    assert.match(comments[0].body, pattern);
    assert(!writes.includes("pulls/7/merge"));
  }
  await cr(/ready for review/);
  await cr(/ready for review/);
  assert.deepEqual(writes, ["issues/7/comments"]);
  pr.draft = false;
  pr.base.ref = "other";
  await cr(/Retarget/);
  pr.base.ref = "main";
  filename = "boards/test.json";
  await cr(/Reserve/);
  filename = "package.json";
  await cr(/owner approval/);
  filename = "src/game.ts";
  release.conclusion = "failure";
  await cr(/failing npm test/);
  assert(writes.includes("pulls/7/reviews"));
  release.conclusion = "cancelled";
  await cr(/cancellations/);
  release.conclusion = "success";
  release.display_title = "Release PR 7 base old";
  await cr(/combined revision/);
  release.display_title = "Release PR 7 base base";
  await cr(/discussions/);
  unresolved = false;
  await review(7, "base", []);
  assert.match(comments[0].body, /GitHub refused/);
  assert(!writes.includes("actions/workflows/pages.yml/dispatches"));
  refused = false;
  await review(7, "base", []);
  assert.deepEqual(writes.slice(-3), [
    "pulls/7/merge",
    "actions/workflows/pages.yml/dispatches",
    "issues/7/comments",
  ]);
  assert.match(comments[1].body, /Accepted/);
});
