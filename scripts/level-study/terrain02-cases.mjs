import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

// Inspect predeclared counterexamples without changing the race.
const [root, ...groups] = process.argv.slice(2), result = {};
for(const group of groups) {
  result[group] = {};
  for(const [room,turn] of [[17332,5],[600,4]]) {
    const {rows}=JSON.parse(gunzipSync(readFileSync(join(root,group,room+".json.gz"))));
    const r=rows[turn-1],first=Math.min(...r.racers.map(p=>p.finish??Infinity));
    result[group][room+"/"+turn]={offset:r.geometry.upperOffset,first,censored:r.censored,
      racers:r.racers.map((p,i)=>({seat:i+1,finish:p.finish,afterFirst:p.finish===null?null:p.finish-first,
        side:classify(p,i,r.geometry),approach:p.route,climbs:p.climbs,layers:p.layers,
        waterTicks:p.waterTicks,logSupport:p.logSupport,supports:p.supports,
        path:p.path?.filter((v,j,a)=>j%12===0||v[3]!==a[j-1]?.[3]||v[5]!==a[j-1]?.[5])})),
      draws:r.draws};
  }
}
console.log(JSON.stringify(result,null,2));
