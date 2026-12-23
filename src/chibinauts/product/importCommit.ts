import type { Change, ImportPlan } from "./importPlan";

export const recoveryKey = "gtfm.transfer.1.pending";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Recovery = "none" | "restored" | "unavailable";
const changed = "Saved data changed. Open a fresh preview before importing.";
const damaged = "The pending import is damaged. Recovery stopped without replacing your saves.";

// All cooperating tabs share a lock. The journal and exact value comparisons
// still apply in browsers without Web Locks and to edits outside the importer.
async function exclusive<T>(run: () => Promise<T>): Promise<T> {
  if (globalThis.navigator?.locks) return navigator.locks.request(recoveryKey, run);
  return run();
}

// The checksum detects damage, never grants permission to write a key.
async function journal(changes: Change[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(changes));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return JSON.stringify({ version: 1, changes, digest: Array.from(new Uint8Array(digest)) });
}

async function validated(text: string): Promise<Change[]> {
  try {
    const { changes } = JSON.parse(text);
    if (
      !Array.isArray(changes) ||
      !changes.length ||
      changes.length > 144 ||
      text !== (await journal(changes))
    )
      throw Error();
    // These validators have no settings singleton or other eager storage reads.
    const { checkDestination } = await import("./transfer");
    if (changes.some((row) => row?.key?.startsWith("gtfm.course-studio.1.slot"))) {
      const { default: R } = await import("@dimforge/rapier2d-deterministic-compat");
      await R.init();
    }
    const seen = new Set<string>();
    for (const row of changes) {
      const { key, before, after } = row;
      if (
        Object.keys(row).length !== 3 ||
        typeof key !== "string" ||
        seen.has(key) ||
        (before !== null && typeof before !== "string") ||
        typeof after !== "string" ||
        after.trim() === "null" ||
        before === after
      )
        throw Error();
      seen.add(key);
      checkDestination(key, before);
      checkDestination(key, after);
    }
    return changes;
  } catch {
    throw Error(damaged);
  }
}

function owns(store: Store, text: string) {
  if (store.getItem(recoveryKey) !== text) throw Error(changed);
}

function restore(store: Store, text: string, changes: Change[]) {
  owns(store, text);
  // Check the whole snapshot before restoring even the first key. A tab may
  // have edited an unrelated record, or a previous recovery may have stopped.
  for (const { key, before, after } of changes) {
    const current = store.getItem(key);
    if (current !== before && current !== after) throw Error(changed);
  }
  // Reverse order retraces the storage footprint, including on quota failure.
  for (const { key, before, after } of [...changes].reverse()) {
    owns(store, text);
    const current = store.getItem(key);
    if (current === before) continue;
    if (current !== after) throw Error(changed);
    if (before === null) store.removeItem(key);
    else store.setItem(key, before);
    if (store.getItem(key) !== before) throw Error(changed);
  }
  owns(store, text);
  store.removeItem(recoveryKey);
}

/** Run before loading preferences or Studio. An interrupted rollback can be
 * retried because the journal survives until every prior value is restored. */
export async function recoverImport(storage?: Store): Promise<Recovery> {
  let store: Store;
  try {
    store = storage ?? localStorage;
    if (store.getItem(recoveryKey) === null) return "none";
  } catch {
    return "unavailable";
  }
  return exclusive<Recovery>(async () => {
    const text = store.getItem(recoveryKey);
    if (text === null) return "none";
    restore(store, text, await validated(text));
    return "restored";
  });
}

/** Journal removal is the commit point. Never resume partially applied
 * imports on startup, even if all data writes happened to complete. */
export async function commitImport(plan: ImportPlan, storage?: Store): Promise<void> {
  await exclusive(async () => {
    const store = storage ?? localStorage;
    const { reviewedChanges } = await import("./importPlan");
    const changes = reviewedChanges(plan, store);
    if (!changes.length) return;
    const text = await journal(changes);
    reviewedChanges(plan, store);
    if (store.getItem(recoveryKey) !== null)
      throw Error("Reload to recover a pending import first.");
    try {
      store.setItem(recoveryKey, text);
      for (const { key, before, after } of changes) {
        owns(store, text);
        if (store.getItem(key) !== before) throw Error(changed);
        store.setItem(key, after);
      }
      owns(store, text);
      if (changes.some(({ key, after }) => store.getItem(key) !== after)) throw Error(changed);
      store.removeItem(recoveryKey);
    } catch {
      try {
        if (store.getItem(recoveryKey) === text) restore(store, text, changes);
      } catch {
        throw Error("Import interrupted. Reload to recover the previous saves.");
      }
      throw Error("Import failed. Check available space and reopen the preview.");
    }
  });
}
