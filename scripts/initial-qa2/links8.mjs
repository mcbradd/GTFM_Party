import { build, preview } from "vite";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const data = {
  tree: execFileSync("git", ["rev-parse", "HEAD:src"], {
    encoding: "utf8",
  }).trim(),
  standalone: [],
  sameSeed: [],
  archive: [],
  saved: [],
  remixed: [],
  invalid: [],
  peers: [],
};
const save = () =>
  writeFileSync(join(out, "links8.json"), JSON.stringify(data, null, 2));
const mk = (v, seed = 0, marker = null, rows = []) =>
  "#race=" +
  v +
  "." +
  encodeURIComponent(JSON.stringify([seed, marker, rows, false, 0]));
const archive = JSON.parse(
  readFileSync("docs/level-design/initial-01/qa/production.json"),
).rounds;
const old = mk(6, 0, [3230, 0]),
  current = mk(7, 0, [3300, 0]),
  conflict = mk(7, 0, [3230, 0]),
  priorBank = mk(7, 0, [310, 296]),
  candidate = mk(8, 0, [310, 289]),
  collision = mk(8, 0, [310, 296]);
function transform(source, id) {
  const after = (key, value, before = false) => {
    assert.equal(source.split(key).length, 2, key);
    source = source.replace(
      key,
      before ? value + "\n" + key : key + "\n" + value,
    );
  };
  if (id.endsWith("/edition/raceRoom.ts")) {
    after(
      "function local(humans: number[]) {",
      `
    globalThis.qaLaunch=(sid,draw)=>{seat=sid;seed=draw;launch([0,1,2,3,4,5],panel.read())};
    globalThis.qaWire=[];
    `,
      true,
    );
    after(
      "function send(packet: unknown[]) {",
      "globalThis.qaWire.push(structuredClone(packet));",
    );
    return source;
  }
  if (id.endsWith("/edition/river.ts")) {
    after(
      "    terrain,\n    launchReady,",
      `
     qaFloor(){
        const ray=new R.Ray({x:288,y:260},{x:0,y:1});let nearest=Infinity;
        world.forEachCollider(c=>{
          if(c.parent())return;
          const dist=c.castRay(ray,160,true);
          if(dist>=0)nearest=Math.min(nearest,dist);
        });
        return 260+nearest;
     },
     qaDeck(n){
       const slab=shelves[n],pos=slab.translation(),size=slab.halfExtents();
       return [pos.x-size.x,pos.x+size.x,pos.y-size.y,pos.y+size.y];
     },`,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return;
  after(
    "// Paint the lobby backdrop until the match starts its animation loop.",
    `globalThis.qa.room=true;`,
  );
  after(
    "  if (room) {\n    // Paint the lobby backdrop until the match starts its animation loop.",
    `
   globalThis.qa={
     read(world=display??scene){
       const t=world.terrain,first=t.shelves.findIndex(p=>p.kind==='viaduct');
       return {phase,shore:world.qaFloor(),seed:t.seed,g:t.generation,d:t.upperOffset,deck:world.qaDeck(first),upper:world.qaDeck(t.shelves.findIndex(p=>p.kind==='viaduct'&&p.y<-1)),
         flag:t.flag.x,parcel:world.parcel?[world.parcel.x,world.parcel.y]:null,pieces:world.props.map(p=>p.name),link:new URL(raceLink(world)).hash};
     },
     load(h){build(location.origin+location.pathname+h);return this.read()},
     fresh(h,generation,seed=0){
       const w=courseRiver(seed,generation);
       try{w.lineUp();const accepted=openRace(w,h);return accepted?this.read(w):false}finally{w.dispose()}
     },
     receive,
     peer(sid,draw,packets){
       globalThis.qaLaunch(sid,draw);
       const readings=[];
       for(const packet of packets){
          receive(0,packet);
          readings.push({world:this.read(),accepted:acceptedPreview,opening:opening&&new URL(opening).hash});
       }
       return {readings,wire:globalThis.qaWire};
     }
   };
  `,
    true,
  );
  return source;
}
const config = {
  build: { outDir: "test-results/inlet-links", emptyOutDir: true },
  logLevel: "error",
};
await build({
  ...config,
  plugins: [{ name: "links-proof", enforce: "pre", transform }],
});
const srv = await preview({
  ...config,
  preview: { port: 4554, strictPort: true, host: "127.0.0.1" },
});
const site = srv.resolvedUrls.local[0],
  browser = await chromium.launch();
const errors = [];
async function open(hash = "") {
  const page = await browser.newPage({
    permissions: ["clipboard-write", "clipboard-read"],
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(site + hash);
  await page.waitForFunction(() => !!globalThis.qa);
  return page;
}
function check(w, link) {
  const version = +link[6],
    gen = Math.max(version, 6);
  const [seed, marker] = JSON.parse(decodeURIComponent(link.slice(8)));
  assert.equal(w.seed, seed);
  assert.equal(w.g, gen);
  assert.equal(w.shore, gen === 8 && [0, 4, 5].includes(seed % 6) ? 304 : 320);

  const d = gen >= 7 ? [0, 92, 116][(Math.floor(seed / 6) + seed) % 3] : 0;
  assert.equal(w.d, d);
  assert.deepEqual(
    w.deck,
    gen >= 7 ? [2674, 3282, -1, 11] : [2794, 3162, -1, 11],
  );
  assert.deepEqual(w.upper, [2794 + d, 3162 + d, -376, -364]);
  if (Array.isArray(marker) || marker === null)
    assert.deepEqual(w.parcel, marker);
  assert(w.link.startsWith("#race=" + gen + "."));
  return {
    seed,
    g: gen,
    shore: w.shore,
    d,
    marker,
    deck: w.deck,
    upper: w.upper,
    flag: w.flag,
  };
}
async function copy(p) {
  return p.evaluate(async () => {
    await document.querySelector("#copyCourse").onclick();
    return new URL(await navigator.clipboard.readText()).hash;
  });
}
try {
  for (const link of [
    old,
    current,
    priorBank,
    candidate,
    mk(8, 1),
    mk(8, 2),
    mk(8, 12, [3300, 0]),
    mk(7, 0, null, [["fixed tiny crate", 310, 300.75]]),
    mk(7, 1),
    mk(7, 2),
    mk(4, 0, [3230, 0]),
    mk(5, 0, [3230, 0]),
  ]) {
    const page = await open(link),
      w = await page.evaluate(() => qa.read());
    data.standalone.push(check(w, link));
    await page.reload();
    await page.waitForFunction(() => !!globalThis.qa);
    assert.deepEqual(await page.evaluate(() => qa.read()), w);
    assert.equal(await copy(page), w.link);
    await page.close();
    save();
  }
  const p = await open(old);
  for (const link of [
    current,
    old,
    priorBank,
    candidate,
    priorBank,
    candidate,
  ]) {
    const w = await p.evaluate((h) => qa.load(h), link);
    data.sameSeed.push(check(w, link));
    assert.equal(await copy(p), link);
  }
  for (const r of archive) {
    for (const v of [4, 5, 6, 7, 8]) {
      const hash = r.hash.replace("#race=6.", "#race=" + v + ".");
      const w = await p.evaluate((h) => qa.load(h), hash);
      check(w, hash);
      assert.equal(w.link, hash.replace(/^#race=[45]\./, "#race=6."));
      const repeated = await p.evaluate((h) => qa.load(h), w.link);
      assert.deepEqual(repeated, w);
      data.archive.push([w.seed, v, w.g, w.d]);
    }
  }
  for (const v of [4, 5]) {
    const link = mk(v, 0, null, [["fixed volcano", 850, 240]]);
    const w = await p.evaluate((h) => qa.fresh(h, 6), link);
    assert(w);
    assert.deepEqual(w.pieces, ["fixed volcano sign"]);
    check(w, link);
    data.archive.push([v, w.pieces, w.link]);
  }
  data.accepted = [];
  for (const [v, g] of [
    [7, 7],
    [8, 8],
    [7, 7],
  ]) {
    for (const marker of [
      [310, 296],
      [310, 289],
    ]) {
      const link = mk(v, 0, marker),
        row = await p.evaluate(([h, g]) => qa.fresh(h, g), [link, g]);
      assert.equal(!!row, v !== 8 || marker[1] === 289);
      data.accepted.push([link, !!row]);
    }
  }
  for (const v of [6, 7, 8]) {
    const link =
      "#race=" +
      v +
      "." +
      encodeURIComponent(
        JSON.stringify([0, null, [["apple", 180, 180]], false, 1]),
      );
    const w = await p.evaluate(([h, g]) => qa.fresh(h, g), [link, v]);
    assert(w, link);
    check(w, link);
    assert.equal(w.link, link);
    data.accepted.push([link, !!w]);
  }
  assert(await p.evaluate((link) => qa.fresh(link, 6), old));
  assert(await p.evaluate((link) => qa.fresh(link, 7), current));
  save();
  const bad = [
    [old, 7],
    [candidate, 7],
    [priorBank, 8],
    [collision, 8],
    [mk(9), 8],
    [mk(18), 8],
    ["#race=8.%", 8],
    [mk(8, 0, null, [["fixed tiny crate", 310, 300.75]]), 8],
    [current, 6],
    [conflict, 7],
    [mk(7, 1), 7],
    [mk(6, 1), 6],
    [mk(8), 7],
    ["#race=7.%", 7],
    ["#race=7.{}", 7],
    ["#race=7.[0,null,[],false]", 7],
    [mk(7, 0, [3300, 0], [["bad request", 100, 120]]), 7],
    [mk(6, 0, [3300, 0], [["fixed tiny crate", 242, 300.75, "wrong", -2]]), 6],
    [mk(7, 0, 0), 7],
    [mk(7, 0, null, [["fixed tiny crate", -499, 0]]), 7],
  ];
  for (const [link, g] of bad) {
    const value = await p.evaluate(([h, gen]) => qa.fresh(h, gen), [link, g]);
    assert.equal(value, false, link);
    data.invalid.push([link, g]);
    save();
  }
  await p.close();
  for (const v of [4, 5, 6, 7, 8]) {
    const link =
        v === 8 ? candidate : v === 7 ? priorBank : mk(v, 0, [3230, 0]),
      other = v === 8 ? priorBank : candidate;
    const page = await open(other);
    await page.evaluate(
      ([link, other]) => {
        const record = (h) => ({
          url: location.origin + location.pathname + h,
          finishes: [100, 200, 300, 400, 500, 600],
          missed: Array(6).fill("flag"),
        });
        history.replaceState(
          {
            sixSeatMatch: {
              url: location.href,
              rematches: 0,
              controls: ["WASD", ...Array(5).fill("CPU")],
              rounds: [other, link, other, link, other, link].map(record),
            },
          },
          "",
        );
      },
      [link, other],
    );
    await page.reload();
    await page.click("#resumeMatch");
    const w = await page.evaluate(() => qa.read());
    data.saved.push(check(w, link));
    assert.equal(await copy(page), w.link);
    await page.click("#prior");
    check(await page.evaluate(() => qa.read()), other);
    await page.click("#later");
    await page.click("#remix");
    const after = await page.evaluate(() => qa.read());
    assert.equal(after.phase, "build");
    data.remixed.push(check(after, link));
    assert.equal(await copy(page), w.link);
    await page.close();
    save();
  }
  for (const link of [old, priorBank, candidate, mk(8, 12, [310, 289])]) {
    const draw = JSON.parse(decodeURIComponent(link.slice(8)))[0] / 6;
    const wrong = mk(7, 1),
      good = mk(8, draw * 6, [310, 289]),
      earlier = mk(7, draw * 6, [310, 296]),
      blocked = mk(8, draw * 6, [310, 296]);
    const packets = [good, earlier, wrong, blocked, link].map((h) => [
      "preview",
      0,
      h,
      true,
    ]);
    packets.push(["start", 0, link]);
    for (let sid = 0; sid < 6; sid++) {
      const page = await open();
      const result = await page.evaluate(
        (a) => qa.peer(...a),
        [sid, draw, packets],
      );
      await page.close();
      const w = result.readings.at(-1);
      assert.equal(w.world.phase, "ready");
      check(w.world, link);
      assert.equal(w.opening, link);
      if (sid) {
        for (const [n, source] of [
          good,
          earlier,
          earlier,
          earlier,
          link,
        ].entries())
          check(result.readings[n].world, source);
      } else {
        assert.deepEqual(
          result.readings.slice(0, 5).map((q) => q.accepted),
          [good, earlier, earlier, earlier, link],
        );
        assert.deepEqual(
          result.wire.filter((packet) => packet[0] === "start"),
          [["start", 0, link]],
        );
      }
      data.peers.push([
        sid,
        w.world.seed,
        w.world.g,
        w.world.d,
        w.world.deck[1],
      ]);
      save();
    }
  }
  assert.deepEqual(errors, []);
  save();
  console.log(
    "Verified",
    Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])),
  );
} finally {
  await browser.close();
  await srv.close();
}
