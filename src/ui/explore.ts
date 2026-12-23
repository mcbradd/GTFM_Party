import type { Scene } from "../games/edition/studioStorage";
import "./home.css";

function link(name: string, href: string) {
  const anchor = document.createElement("a");
  anchor.textContent = name;
  anchor.href = href;
  return anchor;
}

export function prepareExplore(room: HTMLDialogElement, slots: (Scene | undefined)[]) {
  const explore = room.querySelector(".homeExplore");
  const classic = explore?.querySelector('a[href="?classic"]');
  if (!explore || !classic) throw new Error("Missing Explore controls");
  const note = explore.querySelector(".homeNote");
  if (note) note.textContent = "Build together without a timer or edit a course in Studio.";

  const group = (label: string, ...items: Element[]) => {
    const row = document.createElement("div");
    row.className = "exploreGroup";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", label);
    const title = document.createElement("b");
    title.textContent = label;
    row.append(title, ...items);
    explore.append(row);
  };
  const scenes = slots.flatMap((slot, index) =>
    slot ? [link(slot.title || `Studio slot ${index + 1}`, `?studio${slot.course}`)] : [],
  );
  group(
    "Library",
    link("Fieldbook", "?library=fieldbook"),
    link("Studio library", "?library=studio"),
    link("Index", "?library=index"),
    link("Guide", "?library=guide"),
    link("Community", "?library=community"),
  );
  if (scenes.length) group("Saved scenes", ...scenes);
  group(
    "Preview words",
    link("Building", "?object=building"),
    link("Shirt", "?object=shirt"),
    link("Rubberized crate", "?adjective=rubberized"),
  );
  group("Archive", classic);
}

function homeLink() {
  const home = link("Home", location.pathname);
  home.className = "exploreHome";
  return home;
}

// The archive and previews launch in separate documents. Leave active rooms
// and their exit confirmation entirely under the room's navigation guard.
export function exploreReturn() {
  const menu = document.querySelector("#menu");
  if (menu) {
    document.querySelector("body > header")?.prepend(homeLink());
    document.querySelector("#rotate")?.append(homeLink());
    return;
  }
  const params = new URLSearchParams(location.search);
  const preview = (params.has("object") || params.has("adjective")) && !params.has("online");
  if (!params.has("studio") && !preview) return;
  if (document.querySelector("#raceRoom[open]")) return;
  document.querySelector(".play-surface > header")?.prepend(homeLink());
  document.querySelector("#rotateDevice")?.append(homeLink());
}

// Reload retains both the query and the complete saved scene fragment.
export function exploreFailure() {
  const panel = document.createElement("div");
  panel.className = "exploreFailure";
  const message = document.createElement("p");
  message.textContent = "The game couldn’t load. Check your connection and try again.";
  const retry = document.createElement("button");
  retry.className = "exploreRetry";
  retry.textContent = "Retry";
  retry.onclick = () => location.reload();
  panel.append(message, retry, homeLink());
  document.body.replaceChildren(panel);
  document.body.hidden = false;
  retry.focus();
}
