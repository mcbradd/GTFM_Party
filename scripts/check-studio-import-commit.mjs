import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const loaded = [];
  // Treat any implicit access to settings or the ambient store as a startup ordering error.
  globalThis.window = {
    get localStorage() {
      loaded.push("read preferences");
      throw Error("unavailable");
    },
  };
  const load = (name) => server.ssrLoadModule(`/src/chibinauts/product/${name}.ts`);
  const { recoverImport, commitImport, recoveryKey } = await load("importCommit");
  assert.equal(recoveryKey, "gtfm.transfer.1.pending");
  assert.equal(await recoverImport(), "unavailable");
  assert.equal(await recoverImport({ getItem: () => null }), "none");
  assert.deepEqual(loaded, []);
  const { planImport } = await load("importPlan");
  const { defaultPreferences } = await server.ssrLoadModule("/src/ui/settings/schema.ts");
  await R.init();
  const prefs = "gtfm.preferences.1",
    pins = "gtfm.course-studio.1.pinned",
    scene = "gtfm.course-studio.1.slot0";
  const reply = "chibinauts.press.1.replyWish";
  const secret = "gtfm.match-seat.ABCDEF";
  const original = new Map([
    [secret, "private"],
    [prefs, JSON.stringify(defaultPreferences, null, 2)],
    [pins, '[ "crate" ]'],
  ]);
  const file = () => ({
    format: "GTFM_Party",
    version: 1,
    records: [
      {
        kind: "preferences",
        key: prefs,
        raw: JSON.stringify({ ...defaultPreferences, mute: true }),
      },
      { kind: "pins", key: pins, raw: '["log"]' },
      { kind: "reply", key: reply, raw: '"brick"' },
      {
        kind: "scene",
        key: scene,
        raw: JSON.stringify({
          format: "shared-race-link",
          course: `#race=7.${encodeURIComponent("[6,null,[],false,0]")}`,
        }),
      },
    ],
  });
  function device(data = new Map(original), interrupt = Infinity, quota = Infinity) {
    const writes = [];
    let stopped = false;
    function write(key, raw) {
      if (stopped) throw Error("device off");
      writes.push(key);
      if (writes.length === quota) throw new DOMException("full", "QuotaExceededError");
      if (raw === null) data.delete(key);
      else data.set(key, raw);
      if (writes.length === interrupt) {
        stopped = true;
        throw Error("interrupted");
      }
    }
    const storage = {
      getItem(key) {
        if (stopped) throw Error("device off");
        return data.get(key) ?? null;
      },
      setItem: write,
      removeItem: (key) => write(key, null),
    };
    const review = () => planImport(file(), { [prefs]: "replace", [pins]: "both" }, storage);
    return { storage, review, writes, data };
  }
  const ok = device();
  const planned = ok.review();
  await commitImport(planned, ok.storage);
  const size = planned.changes.length + 2;
  assert.equal(ok.writes.length, size);
  assert.equal(ok.data.has(recoveryKey), false);
  assert.deepEqual(
    ok.data,
    new Map([...original, ...planned.changes.map((c) => [c.key, c.after])]),
  );
  await commitImport(ok.review(), ok.storage);
  assert.equal(ok.writes.length, size);
  for (let stop = 1; stop <= size; stop++) {
    const failed = device(new Map(original), Infinity, stop);
    await assert.rejects(commitImport(failed.review(), failed.storage));
    assert.deepEqual(failed.data, original, `quota on mutation ${stop}`);
    const interrupted = device(new Map(original), stop);
    await assert.rejects(commitImport(interrupted.review(), interrupted.storage));
    const reboot = device(interrupted.data);
    assert.equal(await recoverImport(reboot.storage), stop === size ? "none" : "restored");
    assert.deepEqual(
      reboot.data,
      stop === size ? ok.data : original,
      `restart after mutation ${stop}`,
    );
    assert.equal(await recoverImport(reboot.storage), "none");
  }
  const stale = device();
  const plan = stale.review();
  stale.data.set(pins, '["changed"]');
  await assert.rejects(commitImport(plan, stale.storage), /changed/i);
  assert.deepEqual(stale.writes, []);
  const changed = device();
  const poisoned = changed.review();
  poisoned.changes[0].key = secret;
  await assert.rejects(commitImport(poisoned, changed.storage));
  assert.deepEqual(changed.data, original);
  const partial = device(new Map(original), 3);
  await assert.rejects(commitImport(partial.review(), partial.storage));
  const pending = partial.data.get(recoveryKey);
  // Even an internally consistent checksum cannot authorize a foreign key,
  // a live completion, an unsupported schema or duplicate writes.
  async function forged(changes) {
    const bytes = new TextEncoder().encode(JSON.stringify(changes));
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return JSON.stringify({ version: 1, changes, digest: Array.from(new Uint8Array(hash)) });
  }
  const badKey = { key: secret, before: null, after: "private" };
  const badProof = { key: "chibinauts.fieldbook.2.proof0.0", before: null, after: "[1]" };
  const badSettings = { key: prefs, before: '{"version":2}', after: partial.data.get(prefs) };
  const duplicate = { key: pins, before: null, after: partial.data.get(pins) };
  for (const corrupt of [
    "{",
    pending.replace(prefs, secret),
    pending.replace("crate", "plank"),
    await forged([badKey]),
    await forged([badProof]),
    await forged([badSettings]),
    await forged([duplicate, duplicate]),
  ]) {
    const state = new Map(partial.data);
    state.set(recoveryKey, corrupt);
    const attempt = device(state);
    await assert.rejects(recoverImport(attempt.storage));
    assert.deepEqual(attempt.writes, []);
  }
  const halfway = device(new Map(partial.data), 1);
  await assert.rejects(recoverImport(halfway.storage));
  const retry = device(halfway.data);
  assert.equal(await recoverImport(retry.storage), "restored");
  assert.deepEqual(retry.data, original);
  partial.data.set(reply, '"concurrent"');
  const foreign = device(partial.data);
  await assert.rejects(recoverImport(foreign.storage));
  assert.deepEqual(foreign.writes, []);
  assert.deepEqual(loaded, []);
  console.log(
    "H24b journal, quota, concurrent edits, corrupt data, restart at every write and cold settings order passed",
  );
} finally {
  await server.close();
}
