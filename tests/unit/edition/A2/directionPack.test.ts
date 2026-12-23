import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { api, digest, manifest, manifestDigest, vectors } from "./oracle.ts";

const direction = "docs/production2/direction.md";
const historicalPack = "4ad4099bf73978fe6578cae6a53aedd0951d1bfbf3cd4f8faf6173f2ae41ee50";
const currentPack = "0a9306a40ef5274ba7e98a395858317b32754882198b2f8cbf7c6f8a64532a15";
const historicalDigest = "c06839a62facc1a1d70051dd65337678e99915da9ee4c339679aaa723557aebd";
const members = manifest.packets.flatMap((p) => p.members);
const proposals = Object.fromEntries(members.map(({ path }) => [path, readFileSync(path)]));
const current = readFileSync(direction);

// Replay the precise DIR-04 wording before a1416902 without requiring a full Git checkout.
const activeRow = "| 7–12 · edge departure, lost footing,";
const priorRow = "| 7–12 · edge grace, lost footing,";
const previous = Buffer.from(current.toString("utf8").replace(activeRow, priorRow));
const original = { ...manifest, sourcePack: historicalPack };

test("P05f only the DIR-04 departure wording changed between the two source packs", async () => {
  const { affectedPackets } = await api();
  const receipt = JSON.parse(
    readFileSync("docs/production2/operations/bindings/W002-F01-0.json", "utf8"),
  );
  assert.equal(receipt.basis.sourcePack, historicalPack);
  assert.equal(current.toString().split(activeRow).length, 2);
  assert.equal(
    digest(previous),
    "e1ed77fe0dcfd6ded80fa69429eb776cbf726db42d9bc3b24cd48bcfaa9ba00f",
  );
  assert.equal(digest(current), "98d076f21696174114ee736155df0db7cdda24e551e4e6f277bb64339f0b407f");
  assert.equal(digest(JSON.stringify(original)), historicalDigest);
  assert.equal(manifest.sourcePack, currentPack);
  assert.equal(digest(JSON.stringify(manifest)), manifestDigest);
  assert.deepEqual(affectedPackets(original, manifest), ["C4", "C5", "C6"]);
});

for (const [name, inventory, signature, source, crossed] of [
  ["historical", original, historicalDigest, previous, current],
  ["active", manifest, manifestDigest, current, previous],
] as const) {
  test(`P05f ${name} accepts all 47 handoffs only with matching raw evidence`, async () => {
    const { verifyManifest } = await api();
    const verify = (inputs: Record<string, Uint8Array>) =>
      verifyManifest(inventory, { inputs, vectors }, signature);
    const inputs: Record<string, Uint8Array> = { ...proposals, [direction]: source };
    const expected = members.map(({ id, consumer, value }) => ({ id, consumer, value }));
    assert.equal(expected.length, 47);
    assert.deepEqual(await verify(inputs), expected);
    const permuted = Buffer.from(source);
    [permuted[0], permuted[1]] = [permuted[1], permuted[0]];
    assert.notDeepEqual(permuted, source);
    for (const bytes of [
      crossed,
      permuted,
      Buffer.concat([source, Buffer.from("Additional prose.\n")]),
    ]) {
      await assert.rejects(verify({ ...inputs, [direction]: bytes }), { code: "manifest" });
    }
    for (const path of Object.keys(inputs)) {
      const incomplete = { ...inputs };
      delete incomplete[path];
      await assert.rejects(verify(incomplete), { code: "manifest" });
    }
  });
}
