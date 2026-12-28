import assert from "node:assert/strict";
import test from "node:test";
import {chairs, openingBoard, type Board} from "../../../src/games/edition/atlas/estuary.ts";
import { openOrders, type Offer } from "../../../src/games/edition/atlas/orders.ts";
import {supplyVote} from "../../../src/games/edition/atlas/supply.ts";
import type {Mark} from "../../../src/games/edition/atlas/survey.ts";

const scope={room:18,revision:2,epoch:1,start:500,online:true};
const open=(b=openingBoard())=>openOrders(b,scope);
type Desk=Awaited<ReturnType<typeof open>>;
function packet(d:Desk,seat:number,path:string[],offer:Offer=null,id=1,tick=0){
 const plan=d.prepare(seat,path,offer);
 assert(plan);
 return {id,tick,plan};
}
const paths=[["EMa","EMl"],["EFb"],["ETw"],["ESb","ESa"],["EYw"],["EBb","EBl"]];
async function journey(b:Board,chosen:string[][],offers:Record<number,Offer>={},reverse=false){
 const desk=await open(b);
 for(const seat of reverse?chairs.toReversed():chairs){
   const request=packet(desk,seat,chosen[seat],offers[seat]);
   assert.equal(desk.lock(seat,request,500).reason,"sealed");
 }
 const arrival=desk.reveal(500);
 assert(arrival);
 return arrival;
}

test("G32 six atomic orders reveal only the seals, preserve a rejected draft and require a new Lock",async()=>{
 const d=await open();
 const draft=["ESb","ESl","ESw"];
 const rejected=packet(d,3,draft,{kind:"Workshop",recipe:2,receiver:1});
 const before=d.publicState();
 assert.equal(d.lock(3,rejected,500).reason,"offer");
 assert.deepEqual(d.publicState(),before);
 assert.deepEqual(rejected.plan.quote.path,draft);
 const travel=packet(d,3,draft,{kind:"travel"},2);
 assert(!d.publicState().sealed.some(Boolean));
 const ok=d.lock(3,travel,510);
 assert.deepEqual(ok,{reason:"sealed",id:2,reserved:1});
 assert.deepEqual(d.publicState(),{...before,sealed:[false,false,false,true,false,false]});
 assert.deepEqual(d.lock(3,travel,520),ok);
 assert.equal(d.lock(3,{...travel,id:3},520).reason,"closed");
 assert(!d.reveal(530));
 assert(!d.reveal(15699.99));
 const a=d.reveal(15700);assert(a);
 assert.deepEqual(a.orders.map(o=>o.source),["default","default","default","lock","default","default"]);
 assert.equal(a.orders[3].debit,1);
 assert(a.orders.every((o,i)=>i===3||(!o.offer&&o.debit===0)));
 assert.deepEqual(d.lock(3,travel,15720),ok);
 travel.plan.quote.path.pop();a.orders[3].debit=0;
 assert.equal(d.reveal(15800)?.orders[3].debit,1);
 assert.equal(d.lock(3,travel,15730).reason,"conflict");
 assert.deepEqual(d.reveal(15800)?.orders[3].quote.path,draft);
});

test("G32 deny seat, session, drifted charge, false service and wrong cutoff without leaking another order",async()=>{
 const b=openingBoard(),d=await open(b);
 const req=packet(d,0,paths[0]);
 assert.equal(d.lock(1,req,500).reason,"quote");
 const old=await openOrders(b,{...scope,epoch:2});
 assert.equal(old.lock(0,req,500).reason,"quote");
 const corrupt=structuredClone(req);
 corrupt.plan.quote.cost=-1;
 assert.equal(d.lock(0,corrupt,500).reason,"quote");
 assert.equal(d.lock(0,packet(d,0,paths[0],{kind:"Switch",exit:"ESp"},2),510).reason,"offer");
 assert.equal(d.lock(0,packet(d,0,paths[0],null,3,899),511).reason,"early");
 const last=packet(d,0,paths[0],null,4,899);
 assert.equal(d.lock(0,last,15699.999).reason,"sealed");
 assert.equal(d.lock(1,packet(d,1,paths[1],null,1,899),15700).reason,"late");
 const local=await openOrders(b,{...scope,online:false});
 assert.equal(local.lock(0,packet(local,0,paths[0],null,1,899),15500).reason,"late");
 assert(local.reveal(15500)?.orders.every(o=>o.source==="default"));
});

test("G33 a full purse pays before Depot, then finish income. All six share access, Hold pays nothing",async()=>{
 const b=openingBoard();b.positions.fill("EMa");b.fares.fill(4);
 b.positions[5]="EMd";
 const d=await open(b);
 const trips=[["EMa","EMl","EFl","EFa","EBd"],...Array(4).fill(["EMa","EMl","EMd"]),["EMd"]];
 for(const i of chairs)assert.equal(d.lock(i,packet(d,i,trips[i]),500).reason,"sealed");
 const a=d.reveal(500);assert(a);
 assert.deepEqual(a.orders[0].purse,[4,2,3]);
 assert.equal(a.orders[5].quote.depot,0);
 assert.equal(a.orders[5].quote.service,"none");
 assert.deepEqual(a.orders.slice(1,5).map(o=>o.purse),Array(4).fill([4,3,4]));
 assert.throws(()=>d.finish([2400,null,null,null,null,null]));
 const result=d.finish([10,10,20,2399,null,null]);
 assert.deepEqual(result?.points,[5,4,3,2,0,0]);
 assert.deepEqual(result?.fares,[4,4,4,4,4,4]);
 assert.deepEqual(d.finish([10,10,20,2399,null,null]),result);
 assert.throws(()=>d.finish([1,1,1,1,1,1]));
});

test("G34 a switch turns once for two passers, a Keep beats them, and reveal order never changes priority",async()=>{
 const b=openingBoard();
 b.positions.fill("EMa");
 const pass=["EMa","EMs","EMd"];
 const trips=[pass,pass,...Array(4).fill(["EMa","EMs"])];
 const unopposed=await journey(b,trips);
 assert.equal(unopposed.switches,1);
 assert.deepEqual(unopposed.traffic.M,[0,1]);
 const offers:Record<number,Offer>={2:{kind:"Switch",exit:"ESp"},5:{kind:"Switch",exit:"EFc"}};
 const guarded=await journey(b,trips,offers);
 assert.equal(guarded.switches,0);
 assert.deepEqual(guarded.claims["Switch/M"],[5,2]);
 assert.equal(guarded.orders[2].won,false);
 assert.deepEqual(guarded,await journey(b,trips,offers,true));
 const landmarks=await journey(b,chairs.map(()=>["EMa","EMl"]));
 assert.equal(landmarks.flags.M,5);
 assert.deepEqual(landmarks.claims["flag/M"],[5,0,1,2,3,4]);
});

test("G34 cargo already waiting votes now. New arrivals at different posts compete by receiving district",async()=>{
 const b=openingBoard(); b.cargo.M={seat:2,mark:"G"};
 b.positions[1]="ETd";b.positions[5]="ECd";
 const trips=structuredClone(paths);
 trips[1]=["ETd","ETp"];trips[5]=["ECd","ECp"];
 const result=await journey(b,trips,{1:{kind:"Dispatch",district:"M",mark:"L"},5:{kind:"Dispatch",district:"M",mark:"S"}});
 assert.deepEqual(result.claims["Dispatch/M"],[5,1]);
 assert.deepEqual(result.cargo.M,{seat:5,mark:"S"});
 assert.deepEqual(result.supply.cargo,b.cargo.M);
 assert.equal(result.supply.totals.G,4);
 assert.equal(result.supply.winner,"G");
 const d=await open(b);
 assert.equal(d.lock(1,packet(d,1,trips[1],{kind:"Dispatch",district:"S",mark:"S"}),500).reason,"offer");
});

test("G35 Mallow can change the winning kit three ways and gets no decisive credit for a landslide",async()=>{
 const rows=[["ETw","EYw","SGL"],["ETd","EYd","GGG"],["ETl","EYl","LLL"]];
 for(const [pearl,snip,win] of rows)for(const [i,stop] of ["EBb","EBa","EBl"].entries()){
  const trips=structuredClone(paths);
  if(pearl==="ETl"){trips[1].push("EFl");trips[3]=["ESb","ESl"];}
  if(pearl!=="ETw")trips[2].push(pearl);
  if(snip!=="EYw")trips[4].push(snip);
  trips[5]=stop==="EBb"?["EBb"]:["EBb",stop];
  const a=await journey(openingBoard(),trips);
  assert.equal(a.supply.winner,win[i]);
  assert.equal(a.alternatives[5].length,pearl==="ETw"?2:0);
  assert.equal(a.alternatives[0].length,0);
 }
});

test("G35 independent tally across 83,106 endpoint, sender, mark and priority patterns",()=>{
 const colors:Mark[]=["G","L","S"];
 let cases=0;
 for(let pattern=0;pattern<729;pattern++){
   const votes=chairs.map(i=>colors[Math.floor(pattern/3**i)%3]);
   for(let j=-1;j<18;j++)for(const first of chairs){
     const cargo=j<0?null:{seat:Math.floor(j/3),mark:colors[j%3]};
     const ballots=cargo?[...votes,cargo.mark,cargo.mark]:votes;
     const counts=colors.map(c=>ballots.filter(x=>x===c).length);
     const tied=colors.filter((_,i)=>counts[i]===Math.max(...counts));
     const order=chairs.map(i=>(first+i)%6);
     const deciding=order.find(i=>tied.includes(votes[i]));
     assert(deciding!==undefined);
     const result=supplyVote(votes,order,cargo);
     assert.equal(result.winner,votes[deciding]);
     assert.equal(result.deciding,tied.length>1?deciding:null);
     assert.deepEqual(colors.map(c=>result.totals[c]),counts);
     cases++;
   }
 }
 assert.equal(cases,83106);
});
