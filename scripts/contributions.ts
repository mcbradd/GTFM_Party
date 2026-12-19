// Run only from main. Read GitHub metadata, never contributor code or run artifacts.
import assert from "node:assert/strict";
import { appendFileSync, existsSync } from "node:fs";
import { type Comment, reservations, stories, tactics, target } from "./stories.ts";

const repo = "mcbradd/GTFM_Party";
const url = `https://github.com/${repo}`;
const site = "https://mcbradd.github.io/GTFM_Party/";
const bot = "github-actions[bot]";
// Limit lookback on settled work. Open issues, active PRs and their checks are always read.
const since = new Date(
  Math.max(Date.parse("2026-12-19T08:05:57Z"), Date.now() - 7 * 86400000),
).toISOString();
type Run = {
  id: number;
  head_sha: string;
  head_branch: string;
  event: string;
  path: string;
  display_title: string;
  conclusion: string | null;
  run_attempt: number;
  updated_at: string;
  html_url: string;
};
type Note = { body: string; user: { login: string } };
type Issue = Note & {
  number: number;
  state: string;
  title: string;
  labels: { name: string }[];
  pull_request?: { merged_at: string | null };
};
type Review = Note & { state: string; commit_id: string };
type File = { filename: string; previous_filename?: string };
type Job = { name: string; conclusion: string; steps: { name: string; conclusion: string }[] };
const marker = (key: string) => `<!-- steward:${key} -->`;
export function sent(notes: Note[], key: string) {
  return notes.some((n) => n.user.login === bot && n.body?.includes(marker(key)));
}
export function route(files: File[]) {
  const paths = files.flatMap((f) => [f.filename, f.previous_filename ?? ""]);
  if (paths.some((p) => /^(boards|tactics)\//.test(p))) return "community";
  if (paths.some((p) => p && !/^(src\/|docs\/|README\.md$|CHANGELOG\.md$)/.test(p)))
    return "sensitive";
  return "ordinary";
}
export function result(run: Run | undefined, jobs: Job[]) {
  const test = jobs.find((j) => j.name === "test");
  if (
    run?.conclusion === "success" &&
    test?.conclusion === "success" &&
    test.steps.some((s) => s.name === "Run npm test" && s.conclusion === "success")
  )
    return "pass";
  if (
    run?.conclusion === "failure" &&
    test?.steps.some((s) => s.name === "Run npm test" && s.conclusion === "failure")
  )
    return "fail";
  return "wait";
}
export function mayRetry(r: Run, now = Date.now()) {
  return (
    ["failure", "timed_out", "startup_failure"].includes(r.conclusion ?? "") &&
    r.run_attempt < 3 &&
    now - Date.parse(r.updated_at) >= 60000 * r.run_attempt
  );
}
export function objections(reviews: Review[]) {
  const states = new Map<string, string>();
  for (const r of reviews)
    if (r.user.login !== bot && ["CHANGES_REQUESTED", "APPROVED", "DISMISSED"].includes(r.state))
      states.set(r.user.login, r.state);
  return [...states.values()].includes("CHANGES_REQUESTED");
}
async function api(path: string, method = "GET", data?: object) {
  const res = await fetch(
    `https://api.github.com/${path === "graphql" ? path : `repos/${repo}/${path}`}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${process.env.GH_TOKEN}`,
        Accept: "application/vnd.github+json",
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(30000),
    },
  );
  if (!res.ok) throw Error(`${method} ${path} HTTP ${res.status}`);
  return JSON.parse((await res.text()) || "null");
}
async function list<T>(path: string, key?: string) {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const data = await api(`${path + (path.includes("?") ? "&" : "?")}per_page=100&page=${page}`);
    const rows = key ? data[key] : data;
    items.push(...rows);
    if (rows.length < 100) return items;
  }
}
export function listed(collection: string, key: string, kind: "board" | "tactic") {
  if (!/^[a-z]+-[a-z]+$/.test(key)) return false;
  const row = `- [${key}](${site}?${kind}=${key}) · ${kind}`;
  return collection.split(/\r?\n/).some((line) => line === row);
}

export function summaryLine(line: string) {
  // Keep GitHub metadata as text, never executable workflow commands or Markdown links.
  return `    ${line.replaceAll("##[", "# #[").replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ")}`;
}

function log(line: string) {
  console.log(summaryLine(line));
}

// Only maintainer-authored Markdown belongs in the job summary.
export function stewardSummary(passed: boolean) {
  const status = passed ? "Reconciliation completed" : "Reconciliation failed";
  return `### ${status}

See the job log for details. [Releases](${url}/actions/workflows/pages.yml) | [Issues](${url}/issues) | [Pull requests](${url}/pulls)
`;
}
const notes = (n: number) => list<Comment>(`issues/${n}/comments`);
async function say(n: number, key: string, body: string, known?: Note[]) {
  if (sent(known ?? (await notes(n)), key)) return;
  const reply = await api(`issues/${n}/comments`, "POST", {
    body: `${body}\n\n${marker(key)}`,
  });
  assert(reply.body.includes(marker(key)));
  log(`Posted [follow-up on #${n}](${reply.html_url})`);
}
const jobs = (r: Run) => list<Job>(`actions/runs/${r.id}/jobs`, "jobs");
async function retry(r: Run) {
  if (!mayRetry(r)) return;
  const path = `actions/runs/${r.id}`;
  const current = await api(path);
  if (current.run_attempt !== r.run_attempt || !mayRetry(current)) return;
  await api(`${path}/rerun-failed-jobs`, "POST");
  log(`Retried failed jobs in ${r.html_url}`);
}
async function blocked(n: number) {
  const res = await api("graphql", "POST", {
    query: `query($n:Int!){repository(owner:"mcbradd",name:"GTFM_Party"){pullRequest(number:$n){reviewDecision reviewThreads(first:100){nodes{isResolved} pageInfo{hasNextPage}} commits(last:1){nodes{commit{statusCheckRollup{state}}}}}}}`,
    variables: { n },
  });
  assert(!res.errors, JSON.stringify(res.errors));
  const pr = res.data.repository.pullRequest;
  return (
    ["CHANGES_REQUESTED", "REVIEW_REQUIRED"].includes(pr.reviewDecision) ||
    pr.reviewThreads.pageInfo.hasNextPage ||
    pr.reviewThreads.nodes.some((t: { isResolved: boolean }) => !t.isResolved) ||
    pr.commits.nodes[0].commit.statusCheckRollup?.state !== "SUCCESS"
  );
}
export async function review(n: number, main: string, runs: Run[]) {
  const path = `pulls/${n}`;
  const pr = await api(path);
  if (pr.state !== "open") return;
  const sha = pr.head.sha;
  const comments = await notes(n);
  const reviews = await list<Review>(`${path}/reviews`);
  // Keep one current CR per revision as independent checks settle.
  async function reject(reason: string, run?: Run, formal = false) {
    log(`Rejected #${n} at ${sha}: ${reason}`);
    const key = `cr-${sha}`;
    const body = `**Rejected for this pass - Changes requested** at \`${sha.slice(0, 7)}\`. ${reason}\n\n[Inspect checks](${run?.html_url ?? `${url}/pull/${n}/checks`})\n\n${marker(key)}`;
    const prior = comments.find((c) => sent([c], key));
    const latest = await api(path);
    if (latest.state !== "open" || latest.head.sha !== sha || latest.base.ref !== pr.base.ref)
      return;
    if (prior?.body !== body) {
      if (prior) await api(`issues/comments/${prior.id}`, "PATCH", { body });
      else await api(`issues/${n}/comments`, "POST", { body });
    }
    if (!formal || sent(reviews, key)) return;
    try {
      await api(`${path}/reviews`, "POST", { commit_id: sha, event: "REQUEST_CHANGES", body });
    } catch (e) {
      if (!/HTTP (403|422)/.test(String(e))) throw e;
      log(`Formal review unavailable for #${n}. CR recorded in the PR conversation.`);
    }
  }
  if (pr.base.ref !== "main") return reject("Retarget this PR to main and rerun Release.");
  if (pr.draft) return reject("Mark this PR ready for review when the work is complete.");
  if (pr.mergeable === false)
    return reject("Resolve the merge conflicts with main and push the updated branch.");
  const files = await list<File>(`${path}/files`);
  if (!files.length || files.length !== pr.changed_files)
    return reject("Split this PR into smaller changes so every file can be reviewed.");
  const kind = route(files);
  const board = pr.head.ref.startsWith("board/");
  if (board || kind === "community") {
    if (!board)
      return reject(
        "Reserve a story with /join and follow the community delivery instructions on #5.",
      );
    const submitted = comments.some(
      (c) =>
        c.user.login === pr.user.login && c.body === "/submit" && c.created_at === c.updated_at,
    );
    if (!submitted)
      return reject("The PR author must post `/submit` while the board reservation is active.");
    const validation = runs.find(
      (r) =>
        r.path === ".github/workflows/boards.yml" &&
        r.display_title === `Board submission on PR ${n}` &&
        r.conclusion !== "skipped",
    );
    if (validation?.conclusion === "failure") {
      const failed = (await jobs(validation)).find(
        (j) => j.name === "validate" && j.conclusion === "failure",
      );
      const invalid = failed?.steps.some(
        (s) => s.conclusion === "failure" && /accept\.ts|npm test/.test(s.name),
      );
      await reject(
        "Board delivery failed. Check the reservation, one-file rule and layout, then resubmit.",
        validation,
        invalid,
      );
      if (!invalid) await retry(validation);
      return;
    }
    return reject(
      validation && !validation.conclusion
        ? "Board validation must finish before acceptance. The board workflow will merge a passing submission automatically."
        : "Renew the reservation if needed and post a fresh `/submit` to validate this board.",
      validation,
    );
  }
  const run = (
    await list<Run>(
      `actions/workflows/pages.yml/runs?event=pull_request&head_sha=${sha}`,
      "workflow_runs",
    )
  ).find((r) => r.display_title.startsWith(`Release PR ${n} base `));
  if (!run?.conclusion)
    return reject(
      "Release must complete for this revision. Check for pending workflow approval or a missing run. The steward rechecks automatically.",
      run,
    );
  const outcome = result(run, await jobs(run));
  if (outcome === "fail")
    return reject("Correct the failing npm test step and push a new revision.", run, true);
  const owner = pr.user.login === "mcbradd" && pr.head.repo?.full_name === repo;
  if (outcome !== "pass") {
    await reject(
      "Restore a complete successful Release run including npm test. Check setup errors or cancellations and rerun.",
      run,
    );
    if (owner) await retry(run);
    return;
  }
  if (run.display_title !== `Release PR ${n} base ${main}` || pr.base.sha !== main)
    return reject("Update this branch from main and test the combined revision.", run);
  const approved = reviews.some(
    (r) => r.state === "APPROVED" && r.commit_id === sha && r.user.login === "mcbradd",
  );
  if (!approved && (!owner || kind === "sensitive"))
    return reject(
      "Release passed. Obtain owner approval for this revision or have a maintainer review and merge it.",
      run,
    );
  if (objections(reviews) || pr.mergeable_state !== "clean" || (await blocked(n)))
    return reject(
      "Resolve outstanding reviews and discussions and ensure all checks pass. The steward retries automatically.",
      run,
    );
  const fresh = await api(path);
  if (fresh.head.sha !== sha || fresh.state !== "open") return;
  if (
    fresh.base.ref !== "main" ||
    fresh.base.sha !== main ||
    fresh.draft ||
    fresh.mergeable_state !== "clean"
  )
    return reject(
      "The merge conditions changed. Confirm the target, readiness and checks against current main.",
      run,
    );
  let merged: { merged: boolean; sha: string };
  try {
    merged = await api(`${path}/merge`, "PUT", { sha, merge_method: "merge" });
  } catch (e) {
    // A competing merge or a new push can invalidate the last clean snapshot.
    if (!/HTTP (405|409)$/.test(String(e))) throw e;
    return reject(
      "GitHub refused the merge. Check branch rules and update this branch from main.",
      run,
    );
  }
  if (!merged.merged)
    return reject("Update this branch and resolve the merge blockers reported by GitHub.", run);
  log(`Accepted #${n} at ${merged.sha}`);
  await api("actions/workflows/pages.yml/dispatches", "POST", { ref: "main" });
  await say(
    n,
    `accepted-${sha}`,
    `**Accepted** at \`${merged.sha.slice(0, 7)}\`. Release was dispatched. Public verification is pending.`,
    comments,
  );
}

async function report(file: string) {
  const data = await api(`contents/${file}?ref=live-report`);
  return Buffer.from(data.content, "base64").toString();
}
async function release(main: string, runs: Run[], issues: Issue[]) {
  let latest = runs.find(
    (r) =>
      r.path === ".github/workflows/pages.yml" &&
      r.head_sha === main &&
      r.head_branch === "main" &&
      ["push", "workflow_dispatch"].includes(r.event),
  );
  if (!latest) {
    const history = await list<Run>(
      `actions/workflows/pages.yml/runs?head_sha=${main}`,
      "workflow_runs",
    );
    latest = history.find(
      (r) => r.head_branch === "main" && ["push", "workflow_dispatch"].includes(r.event),
    );
    if (!latest) {
      const commit = await api(`commits/${main}`);
      if (
        Date.now() - Date.parse(commit.commit.committer.date) > 180000 &&
        (await api("commits/main")).sha === main
      ) {
        await api("actions/workflows/pages.yml/dispatches", "POST", { ref: "main" });
        log(`Recovered missing Release deployment for ${main}`);
      }
      return;
    }
  }
  if (!latest.conclusion) return;
  const checks = await jobs(latest);
  if (latest.conclusion !== "success") {
    const failed = checks.find((j) => j.conclusion === "failure");
    if (
      failed?.steps.some(
        (s) =>
          s.conclusion === "failure" &&
          /npm test|npm run live|scripts\/(audit|report)\.ts/.test(s.name),
      )
    ) {
      await change(
        issues,
        `release-${main}`,
        `Release ${failed.name} failed for ${main.slice(0, 7)}`,
        "Inspect [the failed step](" +
          latest.html_url +
          "), correct the problem and pass Release including public verification.",
        main,
      );
    } else await retry(latest);
    return;
  }
  assert(
    ["test", "deploy", "verify", "publish-report"].every((name) =>
      checks.some((j) => j.name === name && j.conclusion === "success"),
    ),
  );
  const live = await fetch(`${site}build.json?revision=${main}`);
  assert(live.ok && (await live.json()).sha === main, "Public revision mismatch");
  const [changes, score, collection] = await Promise.all(
    ["CHANGELOG.md", "HIGH_SCORE.md", "README.md"].map(report),
  );
  for (const doc of [changes, score, collection])
    assert(doc.includes(`/commit/${main})`), "Report revision mismatch");
  log(
    "Verified [Release](" +
      latest.html_url +
      "), public build, collection, changelog and High Score for " +
      main,
  );
  return { changes, score, collection, link: latest.html_url };
}
async function change(issues: Issue[], key: string, title: string, action: string, ref: string) {
  if (issues.some((i) => sent([i], key))) return;
  const created = await api("issues", "POST", {
    title: `Change request · ${title}`,
    body: `${action}\n\nReference: ${ref}\n\n${marker(key)}`,
  });
  log(`Opened ${created.html_url}`);
}
type Release = Awaited<ReturnType<typeof release>>;
async function studio(runs: Run[], issues: Issue[], live: Release) {
  const comments = await notes(5);
  const held = reservations(comments);
  log(`Checked ${comments.length} intake comments and ${held.size} active reservations.`);
  for (const c of comments) {
    if (
      c.created_at < since ||
      c.created_at !== c.updated_at ||
      !/^\/(deliver |join\b)/.test(c.body)
    )
      continue;
    const run = runs.find(
      (r) =>
        r.path === ".github/workflows/studio.yml" && r.display_title === `Studio request ${c.id}`,
    );
    const name = c.body.split(" ")[1];
    const delivery = c.body.startsWith("/deliver ");
    const known = delivery && stories.has(name);
    const shipped = known && existsSync(target(name));
    const ref = `${url}/issues/5#issuecomment-${c.id}`;
    if (shipped && live) {
      const row = live.changes.split("\n").find((line) => line.includes(`(comment ${c.id})`));
      if (row) {
        const sha = row.match(/commit\/([a-f0-9]{40})/)?.[1];
        const play = `${site}?${tactics.has(name) ? "tactic" : "board"}=${name}`;
        assert(
          sha &&
            row.includes(`/${c.user.login})`) &&
            live.score.includes(`/${c.user.login})`) &&
            listed(live.collection, name, tactics.has(name) ? "tactic" : "board"),
          "Missing credit or story link",
        );
        await say(
          5,
          `live-${c.id}`,
          "@" +
            c.user.login +
            " [" +
            name +
            "](" +
            play +
            ") is live. [Commit](" +
            url +
            "/commit/" +
            sha +
            ") · [Verified checks](" +
            live.link +
            ") · [Credit](" +
            url +
            "/blob/live-report/HIGH_SCORE.md)",
          comments,
        );
      }
    }
    if (!run) {
      if (
        !shipped &&
        Date.now() - Date.parse(c.created_at) > 600000 &&
        !comments.some(
          (x) => x.id > c.id && x.user.login === c.user.login && x.body.startsWith("/"),
        )
      ) {
        await say(
          5,
          `missing-${c.id}`,
          "@" +
            c.user.login +
            " No workflow was found for [this request](" +
            ref +
            "). Check your reservation and post a fresh command.",
          comments,
        );
      }
      continue;
    }
    if (run.conclusion !== "failure" || issues.some((i) => sent([i], `studio-${c.id}`))) continue;
    const steps = await jobs(run);
    const failed = steps.flatMap((j) => j.steps).find((s) => s.conclusion === "failure");
    if (
      !shipped &&
      (!delivery || held.get(name)?.login === c.user.login) &&
      !failed?.name.match(/studio.ts check|npm test/) &&
      run.run_attempt < 3
    ) {
      await retry(run);
      continue;
    }
    if (shipped && live?.changes.includes(`(comment ${c.id})`)) continue;
    if (
      known &&
      comments.some(
        (x) =>
          x.id > c.id && x.user.login === c.user.login && x.body.startsWith(`/deliver ${name} `),
      )
    )
      continue;
    await change(
      issues,
      `studio-${c.id}`,
      `Studio request ${c.id}`,
      "@" +
        c.user.login +
        " [Submission](" +
        ref +
        ") failed at **" +
        (failed?.name ?? "Studio") +
        "**. [Run](" +
        run.html_url +
        "). " +
        (delivery
          ? "Check the assigned story, JSON shape and uniqueness. Correct the data and post a fresh `/deliver` during an active reservation."
          : "Retry `/join` for an active assignment.") +
        " [Rules](" +
        url +
        "/blob/main/CONTRIBUTING.md)",
      known ? `${name} by @${c.user.login}` : `request ${c.id}`,
    );
  }
}
async function follow(i: Issue, live: NonNullable<Release>, main: string) {
  if (i.pull_request?.merged_at && i.pull_request.merged_at >= since) {
    const comments = await notes(i.number);
    if (sent(comments, "published")) return;
    const pr = await api(`pulls/${i.number}`);
    if (pr.base.ref !== "main") return;
    const sha = pr.merge_commit_sha;
    if (
      sha !== main &&
      !["ahead", "identical"].includes((await api(`compare/${sha}...${main}?per_page=1`)).status)
    )
      return;
    const credit = [sha, pr.head.sha].find((id) => live.changes.includes(`/commit/${id})`));
    if (!credit) return;
    const board = /^board\/([a-z]+-[a-z]+)-\d+$/.exec(pr.head.ref)?.[1];
    const play = board ? `${site}?board=${board}` : site;
    if (board && !listed(live.collection, board, "board")) return;
    await say(
      i.number,
      "published",
      "**Accepted** - [Published](" +
        play +
        ") and [verified by Release](" +
        live.link +
        ") at `" +
        main.slice(0, 7) +
        "`. [Contribution record](" +
        url +
        "/blob/live-report/CHANGELOG.md) · [Commit](" +
        url +
        "/commit/" +
        credit +
        ")",
      comments,
    );
  }
  if (i.state !== "open" || i.user.login !== bot) return;
  const story = i.body?.match(/Reference: ([a-z]+-[a-z]+) by @([\w-]+)/);
  const fixed =
    story &&
    live.changes
      .split("\n")
      .some((row) => row.includes(`Add ${story[1]} from`) && row.includes(`/${story[2]})`));
  if (
    (story && i.body.includes("<!-- steward:studio-") && fixed) ||
    i.body?.includes("<!-- steward:release-")
  ) {
    await say(
      i.number,
      `verified-${main}`,
      `Resolved in [verified release](${live.link}) at \`${main.slice(0, 7)}\`.`,
    );
    await api(`issues/${i.number}`, "PATCH", { state: "closed", state_reason: "completed" });
  }
}
// Track explicitly marked change requests without turning general project issues into a queue.
export function linkedRequests(text: string) {
  return [
    ...new Set(
      [
        ...text.matchAll(
          /(?:^|\s)(?:#|https:\/\/github\.com\/mcbradd\/GTFM_Party\/pull\/)(\d+)\b/g,
        ),
      ].map((m) => Number(m[1])),
    ),
  ];
}
async function triage(i: Issue, issues: Issue[], live: Release) {
  if (
    i.pull_request ||
    i.number === 5 ||
    i.user.login === bot ||
    !(
      /^\s*(?:change request\b|\[CR\]|CR\b)/i.test(i.title) ||
      i.labels.some((l) => /^(change request|cr)$/i.test(l.name))
    )
  )
    return;
  const comments = await notes(i.number);
  const refs = linkedRequests(
    [i.body, ...comments.filter((c) => c.user.login !== bot).map((c) => c.body)].join("\n"),
  );
  const linked = issues.filter((x) => x.pull_request && refs.includes(x.number));
  if (!linked.length) {
    await say(
      i.number,
      "needs-link",
      "Link the implementing PR by number so its Release checks and published revision can be tracked here.",
      comments,
    );
    return;
  }
  for (const item of linked) {
    const pr = await api(`pulls/${item.number}`);
    const sha = pr.head.sha;
    if (pr.merged) {
      if (live && [pr.merge_commit_sha, sha].some((h) => live.changes.includes(`/commit/${h})`)))
        await say(
          i.number,
          `verified-pr-${item.number}`,
          `#${item.number} is included in the [verified public release](${live.link}).`,
          comments,
        );
      continue;
    }
    if (pr.state !== "open") continue;
    const run = (
      await list<Run>(
        `actions/workflows/pages.yml/runs?event=pull_request&head_sha=${sha}`,
        "workflow_runs",
      )
    ).find((r) => r.display_title.startsWith(`Release PR ${item.number} base `));
    if (!run?.conclusion) continue;
    const state = result(run, await jobs(run));
    if (state !== "wait")
      await say(
        i.number,
        `checks-${sha}-${state}`,
        `[Release](${run.html_url}) ${state === "pass" ? "passed" : "failed"} for #${item.number} at \`${sha.slice(0, 7)}\`. ${state === "pass" ? "Public verification is pending." : "Correct the failing suite and push a new revision."}`,
        comments,
      );
  }
}
async function reconcile() {
  assert(
    process.env.GITHUB_REPOSITORY === repo &&
      process.env.GITHUB_REF === "refs/heads/main" &&
      process.env.GH_TOKEN,
  );
  const main = (await api("commits/main")).sha;
  const [open, recent, ...groups] = await Promise.all([
    list<Issue>("issues?state=open"),
    list<Issue>(`issues?state=closed&since=${since}`),
    ...["pages", "studio", "boards", "audit"].map((w) =>
      list<Run>(`actions/workflows/${w}.yml/runs?created=%3E%3D${since}`, "workflow_runs"),
    ),
  ]);
  const runs = groups.flat();
  const issues = [...open, ...recent];
  log(`Reconciling ${open.length} open items and ${runs.length} workflow runs.`);
  const errors: unknown[] = [];
  async function attempt<T>(fn: () => Promise<T>) {
    try {
      return await fn();
    } catch (e) {
      errors.push(e);
      console.error(e);
    }
  }
  const live = await attempt(() => release(main, runs, issues));
  await attempt(() => studio(runs, issues, live));
  for (const i of open) if (i.pull_request) await attempt(() => review(i.number, main, runs));
  for (const i of open) await attempt(() => triage(i, issues, live));
  const audit = runs.find(
    (r) =>
      r.path === ".github/workflows/audit.yml" && r.head_sha === main && r.head_branch === "main",
  );
  if (audit?.conclusion === "failure")
    await attempt(async () => {
      if (audit.run_attempt < 3) await retry(audit);
      else
        await change(
          issues,
          `drift-${main}`,
          `Live drift at ${main.slice(0, 7)}`,
          `[Public audit](${audit.html_url}) failed after retries. Check the deployed files against the verified manifest and rerun the audit.`,
          main,
        );
    });
  if (live) for (const i of issues) await attempt(() => follow(i, live, main));
  if (errors.length) throw Error(`${errors.length} reconciliation errors`);
}
if (import.meta.main) {
  let passed = false;
  try {
    await reconcile();
    passed = true;
  } finally {
    if (process.env.GITHUB_STEP_SUMMARY)
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, stewardSummary(passed));
  }
}
