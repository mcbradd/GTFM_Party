import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { claims } from "./join.ts";
import { layout, stories, strategy, tactics, target } from "./stories.ts";

const repo = "mcbradd/GTFM_Party";
const { issue, comment } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? "", "utf8"));
const { login, id } = comment.user;
assert(issue.number === 5 && /^[a-zA-Z0-9-]+$/.test(login) && Number.isSafeInteger(id));
const run = `https://github.com/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`;
function post(body: string) {
  execFileSync("gh", ["api", `repos/${repo}/issues/5/comments`, "-f", `body=${body}`]);
}
function assign() {
  const filter = comment.body.trim().split(" ")[1];
  for (let i = 0; i < 12; i++) {
    const held = claims();
    const mine = [...held].find(([, owner]) => owner.login === login);
    if (mine) {
      const [key, reservation] = mine;
      if (existsSync(target(key))) {
        post(`@${login} already delivered ${key}. Post /release ${key} then /join again.`);
        return;
      }
      post(
        `@${login} active story **${key}** • reservation ${reservation.id}\n\n${stories.get(key)}\n\nOwn ${target(key)} for four hours. Follow [delivery instructions](https://github.com/${repo}/blob/main/CONTRIBUTING.md). Reply with /deliver ${key} followed by the JSON array on the same line.`,
      );
      return;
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
  const match = /^\/deliver ([a-z]+-[a-z]+) (.{1,512})$/.exec(comment.body.trim());
  assert(match, "Expected /deliver STORY JSON");
  const key = match[1];
  const file = target(key);
  const owner = claims().get(key);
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
