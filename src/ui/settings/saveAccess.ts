// A failed rollback must not expose a half-applied profile to this session.
// Private drafts and display settings can still use their in-page defaults.
export let temporary = false;
export const temporaryNotice =
  "We couldn’t recover an interrupted import. You can still play with temporary settings. Saved progress stays untouched.";

export function isolateSaves() {
  temporary = true;
}

export function savedProgress() {
  if (temporary) throw Error(temporaryNotice);
  return localStorage;
}
