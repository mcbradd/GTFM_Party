import { isCourseProfile } from "./terrain";
import { mapSeedControls } from "./mapSeed";

export type MatchSettings = { shareItems: boolean; mapSeed?: number };
export const buildingSeconds = 35;
export function validSettings(value: unknown): value is MatchSettings {
  return (
    !!value &&
    typeof value === "object" &&
    "shareItems" in value &&
    typeof value.shareItems === "boolean" &&
    (!("mapSeed" in value) || value.mapSeed === undefined || isCourseProfile(value.mapSeed))
  );
}

export function devPanel(dialog: HTMLDialogElement) {
  const panel = document.createElement("details");
  panel.id = "devPanel";
  panel.innerHTML = `<summary>Race settings</summary>
    <small>P1 sets these rules for all six players before hosting.</small>
    <div><label for="itemSharing">Items built by racers</label>
    <select id="itemSharing" autocomplete="off">
      <option value="all" selected>All players</option>
      <option value="creator">Creator only</option>
    </select></div>`;
  dialog.querySelector("form")!.after(panel);
  const sharing = panel.querySelector("select")!;
  const seeds = mapSeedControls(panel);
  return {
    show() {
      panel.open = true;
    },
    read(readSeed = true) {
      if (readSeed && !seeds.save()) {
        panel.open = true;
        seeds.save(true);
        return;
      }
      const settings = { shareItems: sharing.value === "all" };
      return validSettings(settings) ? settings : undefined;
    },
    lock(host: boolean) {
      panel.hidden = !host;
      panel.open = false;
      seeds.show(undefined, false, host);
      sharing.disabled = true;
      for (const input of panel.querySelectorAll("input")) input.disabled = true;
    },
  };
}
