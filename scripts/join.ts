import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";

import { type Comment, reservations, stories, tactics } from "./stories.ts";

const repo = "repos/mcbradd/GTFM_Party";
function api(path: string, ...args: string[]) {
  return JSON.parse(
    execFileSync("gh", ["api", "--hostname", "github.com", path, ...args], {
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    }),
  );
}
function pages(path: string) {
  return api(`${repo + path}?per_page=100`, "--paginate", "--slurp").flat();
}
function post(body: string) {
  return api(`${repo}/issues/5/comments`, "-f", `body=${body}`);
}
export function claims() {
  return reservations(pages("/issues/5/comments") as Comment[]);
}
function show(key: string, id: number) {
  console.log(
    JSON.stringify(
      {
        login,
        story: key,
        goal: stories.get(key),
        file: `boards/${key}.json`,
        branch: `board/${key}-${id}`,
        claim: `https://github.com/mcbradd/GTFM_Party/issues/5#issuecomment-${id}`,
      },
      null,
      2,
    ),
  );
}
let login: string;
if (import.meta.main) {
  login = api("user").login;
  const done = new Set<string>([...pages("/contents/boards").map((x: { name: string }) => x.name)]);
  for (let attempt = 0; attempt < 8; attempt++) {
    const held = claims();
    const mine = [...held].find(([, value]) => value.login === login);
    if (process.argv[2] === "release") {
      if (mine) post(`/release ${mine[0]}`);
      break;
    }
    if (mine) {
      if (tactics.has(mine[0])) throw Error("Finish your tactics assignment on #5 first");
      if (done.has(`${mine[0]}.json`)) {
        post(`/release ${mine[0]}`);
        continue;
      }
      show(mine[0], mine[1].id);
      break;
    }
    const free = [...stories.keys()].filter(
      (k) => !tactics.has(k) && !held.has(k) && !done.has(`${k}.json`),
    );
    if (!free.length) throw Error("All stories reserved or delivered. Retry later.");
    const key = free[randomInt(free.length)];
    const comment = post(`/claim ${key}`);
    if (claims().get(key)?.id === comment.id) {
      show(key, comment.id);
      break;
    }
    if (attempt === 7) throw Error("Reservation contention. Retry with jitter.");
  }
}
