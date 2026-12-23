import { commitImport } from "./importCommit";
import { type ImportChoice, planImport } from "./importPlan";
import type { Transfer, TransferRecord } from "./transfer";

function action(title: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = title;
  return button;
}

export function reviewProgress(
  file: Transfer,
  panel: HTMLElement,
  status: HTMLElement,
  lock: (saving: boolean) => void,
  describe: (item: TransferRecord) => string,
  refresh: () => void,
) {
  const choices: Record<string, ImportChoice> = {};
  const labels = { keep: "Keep current", replace: "Use incoming", both: "Keep both" };
  const controls = document.createElement("div");
  panel.append(controls);
  function render(focus?: string) {
    const plan = planImport(file, choices);
    controls.replaceChildren();
    let target: HTMLSelectElement | undefined;
    for (const conflict of plan.conflicts) {
      const record = file.records.find(({ key }) => key === conflict.key);
      if (!record) throw Error("Unrecognized record");
      const group = document.createElement("fieldset");
      const label = document.createElement("legend");
      const key = conflict.key;
      label.textContent = describe(record);
      const text = (raw: string) => {
        if (record.kind === "pins" || record.kind === "legacyPins")
          return JSON.parse(raw).join(", ");
        if (record.kind === "reply") return JSON.parse(raw);
        return describe({ ...record, raw });
      };
      const current = document.createElement("p");
      const incoming = document.createElement("p");
      current.textContent = `Current · ${text(conflict.before)}`;
      incoming.textContent = `Incoming · ${text(conflict.after)}`;
      const select = document.createElement("select");
      select.setAttribute("aria-label", `Choose for ${label.textContent}`);
      select.add(new Option("Choose an action", ""));
      for (const choice of conflict.options) select.add(new Option(labels[choice], choice));
      select.value = choices[key] ?? "";
      select.onchange = () => {
        if (select.value) choices[key] = select.value as ImportChoice;
        else delete choices[key];
        try {
          render(key);
        } catch {
          panel.hidden = true;
          status.textContent = "Saves changed. Reopen this progress file to check it again.";
        }
      };
      group.append(label, current, incoming);
      if (!["pins", "legacyPins", "reply"].includes(record.kind)) {
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = "Compare saved details";
        details.append(summary);
        for (const value of [conflict.before, conflict.after]) {
          const detail = document.createElement("pre");
          detail.textContent = JSON.stringify(JSON.parse(value), null, 2);
          details.append(detail);
        }
        group.append(details);
      }
      group.append(select);
      controls.append(group);
      if (focus === key) target = select;
    }
    const changes = plan.changes.length;
    const note = document.createElement("p");
    note.setAttribute("aria-live", "polite");
    const missing = plan.conflicts.some(({ key }) => !choices[key]);
    note.textContent = missing
      ? "Choose an action for each conflict."
      : (plan.errors[0] ??
        (changes ? `${changes} saved records will change.` : "Already saved. No changes needed."));
    const review = action("Review import");
    review.disabled = !changes || plan.errors.length > 0 || missing;
    review.onclick = () => {
      const summary = document.createElement("p");
      summary.textContent = `Apply ${changes} changes to this browser? Existing records marked for replacement will be overwritten.`;
      const details = document.createElement("ul");
      for (const row of plan.changes) {
        const li = document.createElement("li");
        const region = row.key.split(".").at(-1);
        const slot = row.key.match(/slot(\d+)$/);
        const title = slot
          ? `Scene in slot ${Number(slot[1]) + 1}`
          : row.key.includes("proof")
            ? "Archived times"
            : row.key.includes("preferences")
              ? "Device settings"
              : row.key.includes("book")
                ? "Fieldbook note"
                : region === "pinned"
                  ? "Pinned phrases"
                  : "Community answer";
        li.textContent = `${title} · ${row.before === null ? "Add" : "Update"}`;
        details.append(li);
      }
      const back = action("Back to choices");
      const apply = action("Apply import");
      const actions = document.createElement("div");
      actions.className = "row";
      actions.append(back, apply);
      back.onclick = () => {
        controls.replaceChildren(...steps);
        review.focus();
      };
      const steps = Array.from(controls.childNodes);
      controls.replaceChildren(summary, details, actions);
      back.focus();
      apply.onclick = async () => {
        lock(true);
        back.disabled = apply.disabled = true;
        try {
          await commitImport(plan);
          panel.hidden = true;
          panel.replaceChildren();
          refresh();
          status.textContent = "Import complete. Reopen the main menu to use imported settings.";
        } catch (error) {
          panel.hidden = true;
          status.textContent =
            error instanceof Error && /changed|interrupted|space|recover/.test(error.message)
              ? error.message
              : "Could not save progress. Open the file again to review.";
        } finally {
          lock(false);
        }
      };
    };
    controls.append(note, review);
    target?.focus();
  }
  render();
}
