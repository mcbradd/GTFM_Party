import { key } from "./tasks.mjs";

// Only a second independent fresh run at the same input digest can confirm
// convergence. The worker never gets to mark a task complete.
export function loop({ load, scan, repair, record, limit = 8 }) {
  if (!Number.isSafeInteger(limit) || limit < 3)
    throw Error("At least three passes required including intake");
  let lastClean, priorOpen;
  for (let pass = 1; pass <= limit; pass++) {
    const { summary, open, findings, complete } = load(pass);
    const state = key([summary.digest, findings]);
    const unresolved = key([summary.digest, open.map((t) => t.id).sort()]);
    const confirmed = complete && summary.open === 0 && pass > 2 && state === lastClean;
    record({ pass, summary, complete, confirmed });
    if (confirmed) return summary;
    if (pass > 1 && !complete && !summary.open)
      throw Error("Retest did not produce complete case evidence");
    if (pass === limit) break;
    if (pass > 1 && summary.open) {
      if (unresolved === priorOpen)
        throw Error("No progress after worker retest. Open tickets retained.");
      priorOpen = unresolved;
      if (open.some((t) => t.issue.type !== "change")) repair(open, pass);
    }
    lastClean = pass > 1 && complete && !summary.open ? state : null;
    scan();
  }
  throw Error("Pass limit reached. The report is not clean.");
}
