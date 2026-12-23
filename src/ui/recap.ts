// Only the accepted starting layout may leave this page. Never copy a room
// query, rejoin capability, player input or an unacknowledged finish.
export function recap(
  opening: string,
  finishes: readonly (readonly (number | null)[])[],
  settled: number,
) {
  const lines: string[] = [];
  if (Number.isInteger(settled) && settled >= 0 && settled <= Math.min(finishes.length, 6)) {
    for (const row of finishes.slice(0, settled)) {
      if (
        row.length !== 6 ||
        !Array.from(row).every((tick) => tick === null || (Number.isSafeInteger(tick) && tick > 0))
      )
        break;
      lines.push(
        row
          .map(
            (tick, i) =>
              "P" + (i + 1) + " " + (tick === null ? "missed" : (tick / 120).toFixed(3) + "s"),
          )
          .join(" · "),
      );
    }
  }
  let link: string | undefined;
  try {
    const hash = new URL(opening).hash;
    const payload = /^#race=[1-9]\d*\.(.+)$/.exec(hash)?.[1];
    if (payload) {
      const layout = JSON.parse(decodeURIComponent(payload));
      if (
        Array.isArray(layout) &&
        layout.length === 5 &&
        Number.isSafeInteger(layout[0]) &&
        Array.isArray(layout[2])
      )
        link = "?studio" + hash;
    }
  } catch {
    // An interrupted start may not have an accepted layout.
  }
  return { lines, link };
}

export function recapPanel(record: ReturnType<typeof recap>) {
  const panel = document.createElement("div");
  panel.id = "raceRecap";
  const heading = document.createElement("h3");
  heading.textContent = record.lines.length ? "Settled rounds" : "No settled rounds";
  panel.append(heading);
  for (const [i, line] of record.lines.entries()) {
    const entry = document.createElement("p");
    entry.textContent = "Round " + (i + 1) + " · " + line;
    panel.append(entry);
  }
  if (record.link) {
    const action = document.createElement("a");
    action.href = record.link;
    action.textContent = "Open course in Studio";
    panel.append(action);
  }
  return panel;
}
