// Validate the entire invitation before changing case. A Unicode expansion or
// a truncated paste must never send someone to another room.
export function roomCode(raw: string, watching: boolean) {
  const code = raw.trim();
  if (/^[a-zA-Z]{6}$/.test(code)) return code.toUpperCase();
  if (!watching && /^[0-9]{4}$/.test(code)) return code;
  return undefined;
}

// A text input removes CR and LF. Keep a visible gap so malformed links
// cannot silently become a different valid invitation.
export function invitationDraft(values: string[]) {
  return values.join(" ").replace(/[\r\n]/g, " ");
}

// Back before admission returns to the room picker. A fragment keeps
// corrections off the server and out of storage. It is never a Join action.
export function returnToJoin(home: string, mode: "quick" | "estuary", draft?: string) {
  if (!draft) return home;
  const url = new URL(home);
  url.hash = new URLSearchParams({ returnMode: mode, draft }).toString();
  return url.href;
}

export function readReturn(url: URL) {
  if (url.search || !url.hash.startsWith("#returnMode=")) return;
  const args = new URLSearchParams(url.hash.slice(1));
  const mode = args.get("returnMode");
  const draft = args.get("draft");
  if (args.size === 2 && (mode === "quick" || mode === "estuary") && draft)
    return { mode, draft: invitationDraft([draft]) };
}
