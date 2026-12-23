import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, base, contact] = process.argv.slice(2);
assert(root && base && contact);
const manifest = (group) => JSON.parse(readFileSync(join(root, group, "manifest.json")));
const rooms = manifest(base).rooms;
assert.deepEqual(manifest(contact).rooms, rooms);
const read = (g, n) => JSON.parse(gunzipSync(readFileSync(join(root, g, n + ".json.gz")))).rows;
let turns = 0,
  posts = 0;
for (const room of rooms) {
  const a = read(base, room),
    b = read(contact, room);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    for (const draw of b[i].draws)
      if (draw.attempt?.postCheck) {
        assert.equal(draw.attempt.postCheck.posts?.length, 2);
        posts++;
        delete draw.attempt.postCheck;
      }
    assert.deepEqual(b[i], a[i], `room ${room} turn ${i + 1}`);
    turns++;
  }
}
console.log(JSON.stringify({ base, contact, rooms: rooms.length, turns, posts }));
