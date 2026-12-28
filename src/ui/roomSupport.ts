import { util } from "peerjs";
import "./roomSupport.css";

// Use the transport's capability check. A temporary disconnection on a
// supported browser still follows the normal retry and rejoin paths.
export const canUseRooms = util.supports.data && typeof WebSocket === "function";

export function roomNotice(draft: string, alternative: string) {
  const note = document.createElement("div");
  note.className = "roomNotice";
  const title = document.createElement("h3");
  title.textContent = "Online rooms unavailable";
  const reason = document.createElement("p");
  reason.setAttribute("role", "status");
  reason.textContent =
    "To play with friends, open this link in a browser that supports " +
    (util.supports.data ? "WebSockets. " : "WebRTC. ") +
    alternative;
  note.append(title, reason);
  if (draft) {
    const label = document.createElement("label");
    label.textContent = "Room code";
    const input = document.createElement("input");
    input.readOnly = true;
    input.value = draft;
    input.autocomplete = "off";
    input.size = 7;
    input.onfocus = () => input.select();
    label.append(input);
    note.append(label);
  }
  return note;
}
