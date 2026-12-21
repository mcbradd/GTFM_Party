const fs=require('fs'),z=require('zlib'),path=require('path');
const dir=process.argv[2];
let out={rooms:0,complete:0,rounds:0,finish:0,stalls:[],first:{},winner:{},starts:{},lines:0,lineAccepted:0,lineNull:0,creditRoof:{},creditFinish:{},crossCable:0,cableUse:0,water:[0,0]};
for(const file of fs.readdirSync(dir).filter(x=>x.endsWith('.json.gz'))){
 const d=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,file))));
 out.rooms++; if(d.rows.length===6&&d.rows.every(r=>!r.censored))out.complete++;
 for(const r of d.rows){out.rounds++;let winners=r.racers.filter(p=>p.finish!=null&&p.finish===Math.min(...r.racers.map(q=>q.finish??Infinity)));
 for(const p of r.racers){const first=p.route?.[0]?.[5]??'none';out.starts[first]=(out.starts[first]??0)+1;
 if(winners.includes(p)){out.winner[first]=(out.winner[first]??0)+1/winners.length;out.finish++}
 if(p.roof){let n=p.roof.credits;out.creditRoof[n]=(out.creditRoof[n]??0)+1}
 let n=p.assists;out.creditFinish[n]=(out.creditFinish[n]??0)+1;
 if(p.roof&&p.roof.credits<3)out.stalls.push([d.room,r.maker,p.seat??r.racers.indexOf(p),p.roof.credits,p.finish??null]);
 out.water[0]+=p.waterTicks?.[0]??0;out.water[1]+=p.waterTicks?.[1]??0;
 for(const s of p.supports??[])if(s[0]==='long zip line'&&s[1]!=null){out.cableUse++; if(s[5]-s[4]>=120)out.crossCable++}
 }
 for(const a of r.draws??[])if(a.phrase==='long zip line'){out.lines++;if(a.accepted)out.lineAccepted++;else out.lineNull++}
 }
}
console.log(JSON.stringify(out,null,2));
