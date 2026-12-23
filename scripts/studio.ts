import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { briefs } from "../src/games/edition/vocabulary.ts";
import { confirmed } from "./word-evidence.ts";

// Preserve module initialization order.

import { isWord, objectDelivery, objectPath, ranked, slugOf } from "./object-queue.ts";

// Preserve module initialization order.

import { requests } from "./join.ts";
import { layout, reservations, stories, strategy, tactics, target } from "./stories.ts";

const repo = "mcbradd/GTFM_Party";
const { issue, comment } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? "", "utf8"));
const { login, id } = comment.user;
assert(issue.number === 5 && /^[a-zA-Z0-9-]+$/.test(login) && Number.isSafeInteger(id));
const run = `https://github.com/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`;
function post(body: string) {
  execFileSync("gh", ["api", `repos/${repo}/issues/5/comments`, "-f", `body=${body}`]);
}
function published() {
  const proof = execFileSync(
    "gh",
    [
      "api",
      `repos/${repo}/contents/words.json?ref=live-report`,
      "-H",
      "Accept: application/vnd.github.raw+json",
    ],
    { encoding: "utf8" },
  );
  return confirmed(JSON.parse(proof).words);
}
function assign() {
  const filter = comment.body.trim().split(" ")[1];
  for (let i = 0; i < 12; i++) {
    const comments = requests();
    const held = reservations(comments);
    const mine = [...held].find(([, owner]) => owner.login === login);
    if (mine) {
      const [key, reservation] = mine;
      if (isWord(key)) {
        const file = objectPath(key);
        const rank = ranked(comments, published()).find((r) => r.key === key);
        if (!rank || existsSync(file))
          return post(`@${login} already covered. Post /release ${key} then /join object.`);
        const b = briefs.get(key)!;
        return post(
          `@${login} active story **${key}** • reservation ${reservation.id} • four hours. ${b.goal} ${b.parent ? "Parent: " + b.parent + ". Use the five-field child format." : ""} ${b.adjective ? "Requires " + b.adjective + "." : ""} Required checks: ${b.checks.join(", ")}. Implementation confidence: **${rank.confidence.level}**. ${rank.confidence.reason} Unlocks ${rank.unlocks.length} immediately, ${rank.downstream.length} downstream. Family demand: ${rank.votes} accounts, ${rank.images} image-label counts. [Copy the object prompt](https://github.com/${repo}/blob/main/docs/AI-CONTRIBUTOR.md) for **${key}**. Deliver one new comment starting with /deliver ${key} followed by the JSON array. Own only ${file}.`,
        );
      }
      if (existsSync(target(key))) {
        post(`@${login} already delivered ${key}. Post /release ${key} then /join again.`);
        return;
      }
      post(
        `@${login} active story **${key}** • reservation ${reservation.id}\n\n${stories.get(key)}\n\nOwn ${target(key)} for four hours. Follow [delivery instructions](https://github.com/${repo}/blob/main/CONTRIBUTING.md). Reply with /deliver ${key} followed by the JSON array on the same line.`,
      );
      return;
    }
    if (filter === "object" || filter === "noun" || filter === "adjective") {
      const next = ranked(comments, published()).find(
        ({ key }) =>
          !held.has(key) &&
          (filter === "object" || key.startsWith(filter === "noun" ? "object-" : "adjective-")),
      );
      if (!next)
        return post(`@${login} no available object. Report a missing noun with /missing word.`);
      post(`/assign ${login} ${next.key}\nRequest ${comment.id} • provisional until confirmed`);
      continue;
    }
    const free = [...stories.keys()].filter(
      (key) =>
        !held.has(key) &&
        !existsSync(target(key)) &&
        (!filter || filter === (tactics.has(key) ? "tactic" : "board")),
    );
    if (!free.length) {
      post(`@${login} no matching stories available right now. Try /join later.`);
      return;
    }
    const key = free[randomInt(free.length)];
    post(`/assign ${login} ${key}\nRequest ${comment.id} • provisional until confirmed`);
  }
  throw Error("Retry /join after contention");
}

function delivery() {
  if (/^\/deliver (object|adjective)-/.test(comment.body)) {
    const submitted = objectDelivery(comment, requests(), published());
    assert(!existsSync(submitted.file), "Already in library");
    return submitted;
  }
  const match = /^\/deliver ([a-z]+-[a-z]+) (.{1,512})$/.exec(comment.body.trim());
  assert(match, "Expected /deliver STORY JSON");
  const key = match[1];
  const file = target(key);
  const owner = reservations(requests()).get(key);
  assert(
    owner?.login === login && owner.id < comment.id && !existsSync(file),
    "Need an active assignment for an unshipped story",
  );
  const data = JSON.parse(match[2]);
  if (tactics.has(key)) strategy(key, data);
  else layout(key, data);
  return { key, file, content: `${JSON.stringify(data, null, 2)}\n` };
}

switch (process.argv[2]) {
  case "assign":
    assign();
    break;
  case "check": {
    const { file, content } = delivery();
    writeFileSync(file, content, { flag: "wx" });
    break;
  }
  case "publish": {
    const { key, file, content } = delivery();
    // Publish a single canonical file. If main advances, the non-force push fails closed.
    const folder = file.split("/")[0];
    for (const name of readdirSync(folder).filter((n) => n.endsWith(".json"))) {
      assert.notDeepEqual(
        JSON.parse(readFileSync(`${folder}/${name}`, "utf8")),
        JSON.parse(content),
        "Duplicate contribution",
      );
    }
    writeFileSync(file, content, { flag: "wx" });
    function git(...args: string[]) {
      return execFileSync("git", args, { encoding: "utf8" }).trim();
    }
    git("add", "--", file);
    assert.equal(git("diff", "--cached", "--name-status"), `A\t${file}`);
    git(
      "-c",
      "user.name=github-actions[bot]",
      "-c",
      "user.email=41898282+github-actions[bot]@users.noreply.github.com",
      "commit",
      "--author",
      `${login} <${id}+${login}@users.noreply.github.com>`,
      "-m",
      `Add ${key} from #5 (comment ${comment.id})`,
    );
    const sha = git("rev-parse", "HEAD");
    git("push", "origin", "HEAD:refs/heads/main");
    execFileSync("gh", ["workflow", "run", "pages.yml", "--repo", repo, "--ref", "main"]);
    if (isWord(key)) {
      post(
        `@${login} accepted **${key}** in [${sha}](https://github.com/${repo}/commit/${sha}). [Six-player tests and public browser verification](${run}). [Play](https://mcbradd.github.io/GTFM_Party/?${key.split("-")[0]}=${slugOf(key)}) after verification. Post /release ${key}.`,
      );
      break;
    }
    const url = `https://mcbradd.github.io/GTFM_Party/?${tactics.has(key) ? "tactic" : "board"}=${key}`;
    post(
      `@${login} accepted **${key}** in ${sha}. [Checks](${run}) passed. [Play](${url}) after [Release verification](https://github.com/${repo}/actions/workflows/pages.yml). Post /release ${key}.`,
    );
    break;
  }
  case "failure":
    post(
      `@${login} check [delivery run](${run}) for request ${comment.id}. Check main before retrying. If absent, fix your data and post a new /deliver comment during the lease.`,
    );
    break;
  default:
    throw Error("Unknown studio command");
}
