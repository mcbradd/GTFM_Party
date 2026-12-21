import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, ...pairs] = process.argv.slice(2);
assert(root && pairs.length);
const report = {};
for(const pair of pairs) {
  const [a,b]=pair.split(":");
  const files=readdirSync(join(root,a)).filter(f=>f.endsWith(".gz")).sort();
  assert.deepEqual(files,readdirSync(join(root,b)).filter(f=>f.endsWith(".gz")).sort());
  let rounds=0;
  for(const f of files) {
    const read=group=>JSON.parse(gunzipSync(readFileSync(join(root,group,f)))).rows;
    const x=read(a),y=read(b); assert.equal(x.length,y.length);
    for(let i=0;i<x.length;i++) {
      for(const key of ["profile","turn","wpm","ticks","openingState","draws","racers","censored"])
        assert.deepEqual(x[i][key],y[i][key],`${pair} ${f} turn ${i+1} ${key}`);
      const {generation:ga,...ag}=x[i].geometry, {generation:gb,...bg}=y[i].geometry;
      assert.deepEqual(ag,bg,`${pair} ${f} turn ${i+1} geometry`);
      rounds++;
    }
  }
  report[pair]={rooms:files.length,rounds};
}
console.log(JSON.stringify(report,null,2));
