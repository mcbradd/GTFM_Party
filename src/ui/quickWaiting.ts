import { portrait } from "../chibinauts/art/crew.ts";
import { drawMachine, drawSky } from "../chibinauts/art/world.ts";
import type { QuickPeersView } from "../games/edition/online/quickPeers.ts";

declare const __BUILD__: { product: string };
type Actions = { invite: string; ready(): void; start(): void; leave(): void };

export function quickWaiting(root: HTMLElement, options: Actions) {
  const page = document.createElement("section");
  page.className = "quickWaiting";
  page.setAttribute("aria-label", "Make & Race waiting room");
  page.innerHTML = `
 <canvas width="1600" height="800" aria-hidden="true"></canvas>
 <div class="quickPaper">
   <div class="quickTop">
     <button class="quickLeave" type="button">Leave</button>
     <span>Make &amp; Race</span><strong>Quick</strong>
   </div>
   <div class="quickInvite">
     <div><span>Room code</span><strong class="quickCode"></strong></div>
     <button class="quickCopy" type="button">Copy invite</button>
   </div>
   <p class="quickNotice" role="status"></p>
   <input readonly aria-label="Invitation link" hidden>
   <div class="quickSummary"><strong></strong><span></span></div>
   <ol class="quickSeats" aria-label="Six racers in maker order"></ol>
   <div class="quickGuide">
    <h2>Pin Ferry · Spring pilot</h2>
    <p>P1 builds first. Type <strong>spring</strong> to make a shortcut. Only the first landing gets a boost this match. Everyone else takes the lower road.</p>
    <p>Six turns · Make for 36 s, race for 40 s. Beat four rivals for 4 points. Makers get +1 for finishing or −5 total for a miss.</p>
   </div>
   <div class="quickActions">
    <p role="status"></p>
    <button class="quickReady" type="button">Ready</button>
    <button class="quickStart" type="button">Start</button>
   </div>
 </div>`;
  function el<T extends HTMLElement = HTMLElement>(selector: string) {
    const item = page.querySelector<T>(selector);
    if (!item) throw Error("Missing room control");
    return item;
  }
  const key = el(".quickCode"),
    copy = el<HTMLButtonElement>(".quickCopy"),
    notice = el(".quickNotice");
  const link = el<HTMLInputElement>("input");
  const ready = el<HTMLButtonElement>(".quickReady"),
    start = el<HTMLButtonElement>(".quickStart"),
    leave = el<HTMLButtonElement>(".quickLeave");
  const role = el(".quickSummary strong"),
    count = el(".quickSummary span"),
    status = el(".quickActions p");
  const list = el(".quickSeats");
  const seats = Array.from({ length: 6 }, (_, i) => {
    const item = document.createElement("li");
    item.dataset.seat = String(i);
    const image = new Image();
    image.alt = "";
    image.src = portrait(i);
    const name = document.createElement("strong"),
      state = document.createElement("span");
    item.append(image, name, state);
    list.append(item);
    return { item, name, state };
  });
  const ctx = el<HTMLCanvasElement>("canvas").getContext("2d");
  if (ctx) {
    const night = typeof __BUILD__ !== "undefined" && __BUILD__.product === "Chibinauts";
    drawSky(ctx, 1600, 800, night ? 5 : 0, 0);
    drawMachine(ctx, 1460, 710, 350, 0, 0, false);
  }
  let disposed = false;
  let view: QuickPeersView | undefined;
  function update(next: QuickPeersView) {
    if (disposed) return;
    const { connected, seat, started, host, review, canResume, watchers } = next;
    const watch = !host && seat === null;
    const players = next.controllers.filter(Boolean).length;
    const all = next.members.every((m, i) => !m || next.ready[i]);
    const confirmed = seat !== null && next.ready[seat];
    if (view?.membership !== next.membership) {
      notice.textContent = "";
      link.hidden = true;
    }
    view = next;
    key.textContent = next.code;
    copy.disabled = !connected;
    role.textContent = !connected
      ? "Connecting…"
      : watch
        ? "Watching"
        : host
          ? "You · P1 · Host"
          : `You · P${Number(seat) + 1}`;
    count.textContent = `${players} ${players === 1 ? "player" : "players"} · ${6 - players} CPU${watchers ? ` · ${watchers} watching` : ""}`;
    seats.forEach(({ item, name, state }, i) => {
      const local = i === seat;
      const cpu = !next.controllers[i];
      const on = next.ready[i];
      item.dataset.local = String(local);
      item.dataset.state = cpu ? "cpu" : on ? "ready" : "waiting";
      name.textContent = `P${i + 1}${local ? " · You" : ""}`;
      state.textContent = cpu ? (next.members[i] ? "CPU cover" : "CPU") : on ? "Ready" : "Waiting";
    });
    ready.hidden = watch || (started && !review);
    ready.textContent = review ? "Resume" : "Ready";
    ready.disabled = !connected || watch || (review ? !canResume : started || confirmed);
    start.hidden = !host || started;
    start.disabled = !connected || !host || started || !all;
    status.textContent = !connected
      ? "Connecting to the room…"
      : review
        ? canResume
          ? "Caught up. Resume to take control."
          : "Synchronizing your seat. CPU cover is active."
        : started
          ? "The race is underway."
          : watch
            ? "Watching only. The host starts the race."
            : host && all
              ? "Everyone is ready."
              : confirmed
                ? host
                  ? "Waiting for the other players."
                  : "Ready. Waiting for the host."
                : "CPUs fill open seats at the start.";
  }
  copy.onclick = async () => {
    if (disposed || copy.disabled) return;
    try {
      await navigator.clipboard.writeText(options.invite);
      if (disposed) return;
      notice.textContent = "Invite copied.";
      link.hidden = true;
    } catch {
      if (disposed) return;
      notice.textContent = "Copy this link to invite friends.";
      link.value = options.invite;
      link.hidden = false;
      link.focus();
      link.select();
    }
  };
  ready.onclick = () => {
    if (disposed || ready.hidden || ready.disabled) return;
    ready.disabled = true;
    options.ready();
  };
  start.onclick = () => {
    if (disposed || start.hidden || start.disabled) return;
    start.disabled = true;
    options.start();
  };
  leave.onclick = () => {
    if (!disposed) options.leave();
  };
  ready.disabled = start.disabled = copy.disabled = true;
  root.append(page);
  return {
    update,
    dispose() {
      disposed = true;
      page.remove();
      ready.onclick = start.onclick = leave.onclick = copy.onclick = null;
    },
  };
}
