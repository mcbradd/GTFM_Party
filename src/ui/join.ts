// Validate the entire invitation before changing case. A Unicode expansion or
// a truncated paste must never send someone to another room.
export function roomCode(raw: string, watching: boolean) {
  const code = raw.trim();
  if (/^[a-zA-Z]{6}$/.test(code)) return code.toUpperCase();
  if (!watching && /^[0-9]{4}$/.test(code)) return code;
  return undefined;
}
