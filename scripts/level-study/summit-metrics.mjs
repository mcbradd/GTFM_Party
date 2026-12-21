import assert from "node:assert/strict";
import {contactStats, verifyContact, leaders} from "./contact-metrics.mjs";
export {leaders};
export const names=["stock","bank","roof"];
export const conditions=["pier","native","near","far","rotate1","rotate2"];

export function verifySummit(rows,task,base,deadline) {
  // The ordinary validator expects only the two standard approach additions.
  const expected=JSON.parse(decodeURIComponent(base.hash.split("#race=6.")[1]));
  if(task.site) expected[2].push(["fixed stone",task.site.stone,285],["climbing chalk",task.site.bag,task.site.y??305]);
  if(task.site?.umbrella)expected[2].splice(-1,1,["umbrella",task.site.umbrella,293]);
  expected[2].push(...(task.extras??[]));
  verifyContact(rows,task,undefined,deadline);
  for(const row of rows){
    assert.deepEqual(row.wpm,base.wpm);
    assert.deepEqual(JSON.parse(decodeURIComponent(row.hash.split("#race=6.")[1])),expected);
    for(const [i,p] of row.racers.entries()){
      const role=row.approach[i];
      assert.equal(p.credits.at(-1)[1].length,p.assists);
      assert.equal(p.third?.[0],p.credits.find(c=>c[1].length>=3)?.[0]);
      if(p.defer)assert.equal(role,2);
      if(!role)assert(!p.eligible&&!p.opportunity);
      if(p.opportunity)assert(p.eligible && p.eligible<=p.opportunity);
      if(p.belt)assert(["aid","runway"].includes(task.arm));
      for(const draw of row.draws.filter(d=>d.seat===i)){
        if(draw.plan){
          assert.equal(draw.plan,role);
          assert(draw.tick>=p.opportunity);
          if(role===2&&!task.pier)assert(p.roof?.tick<=draw.tick);
        }
        assert.equal(!!draw.prop,!!draw.accepted);
      }
    }
  }
}

export function summitStats(rows,deadline,openings){
  const summary=contactStats(rows,deadline,openings);
  summary.tactics.forEach((t,i)=>Object.assign(t,{
    name:names[i], opportunities:0, deferred:0, planned:0, accepted:0,
    activated:0, roof:0, roofReady:0, third:0, thirdTicks:0, under30:0,
    under30Finish:0, late:0, belt:0, beltTyping:0, shared:0, thin:0, short:0, farTicks:0, millTicks:0,
  }));
  for(const row of rows)for(const [i,p]of row.racers.entries()){
    const t=summary.tactics[row.approach[i]];
    const plans=row.draws.filter(d=>d.seat===i&&d.plan);
    if(p.opportunity)t.opportunities++;
    if(p.defer)t.deferred++;
    if(plans.length)t.planned++;
    if(plans.some(d=>d.accepted))t.accepted++;
    if(plans.some(d=>d.accepted&&p.used.includes(d.phrase)))t.activated++;
    if(p.roof)t.roof++;
    if(p.roof?.credits>=3)t.roofReady++;
    if(p.third)t.third++;
    t.farTicks+=p.farTick??deadline;
    t.millTicks+=p.millTick??deadline;
    t.thirdTicks+=p.third?.[0]??deadline;
    if(row.wpm[i]<30){
      t.under30++;
      if(p.finish)t.under30Finish++;
    }
    if(p.roof?.credits<3)t.thin++;
    if(p.roof && !p.third)t.short++;
    if(p.roof&&p.third?.[0]>p.roof.tick)t.late++;
    if(p.belt)t.belt++;
    if(p.belt?.[3])t.beltTyping++;
    if(p.sharedRoof)t.shared++;
  }
  return summary;
}

export function plan(pairs,site){
  return {
    pairs,site,tests:conditions,
    hypothesis:pairs.map(({leader,rival})=>names[leader]+" beats "+names[rival]+" because earlier physical use of a third personal item saves time even after accounting for word order and approach distance."),
    measures:"B is total leader minus rival strict beats. T is total rival minus leader third-use tick, capped at 5400 for missing. Retain all 24 assignments per tactic. A 1440-tick sum is 60 ticks per entrant.",
    h1:"Advancing the roof tactic to its first rested pier reduces B by at least 12 and T by at least 1440 relative to trial. Pairs without roof measure indirect changes only.",
    h2:"Normal word order retains B>=12 and T>=1440.",
    h3:"Both near and far bag placements separately retain B>=12 and T>=1440. The original placement repeats one treatment.",
    h4:"Both cyclic reassignments separately retain B>=12 and T>=1440.",
  };
}
export function conclude(stats,pairs){
  return pairs.map(({leader,rival})=>{
    const effects=Object.fromEntries(["trial",...conditions].map(key=>{
      const a=stats[key].tactics[leader],b=stats[key].tactics[rival];
      return [key,{beats:a.beats-b.beats,ticks:b.thirdTicks-a.thirdTicks,uses:a.third-b.third,finishes:a.finishes-b.finishes}];
    }));
    const pass=(a,b={beats:0,ticks:0})=>a.beats-b.beats>=12&&a.ticks-b.ticks>=1440;
    const {trial,pier,native,near,far,rotate1,rotate2}=effects;
    const holds={h1:pass(trial,pier),h2:pass(native),h3:pass(near)&&pass(far),h4:pass(rotate1)&&pass(rotate2)};
    const support=Object.values(holds).every(Boolean);
    const result=support?"all four predictions held":"failed "+Object.keys(holds).filter(k=>!holds[k]).join(", ");
    return {leader,rival,effects,holds,support,
      note:names[leader]+" over "+names[rival]+" "+result+". Strict beats and summed ticks saved across trial, pier, native, near, far and both shifts were "+Object.values(effects).map(e=>e.beats+" / "+e.ticks).join(", ")+". "+(leader===2||rival===2?"Direct timing contrast.":"The pier arm only changes other rivals.")};
  });
}
