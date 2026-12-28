import assert from "node:assert/strict";
import { test } from "node:test";
import { gameRoute, reloadForFragment } from "../../../src/games/edition/routes.ts";

const base = "https://mcbradd.github.io/GTFM_Party/";
const route = (suffix: string, saved?: string) => gameRoute(new URL(suffix, base), saved);

test("H01 normal entry and invitation flags reach the shared game without rewriting links", () => {
  for (const suffix of [
    "",
    "?online&action=join&code=ABCDEF",
    "?online&action=solo",
    "?studio",
    "?portrait",
    "?object=drum",
    "?adjective=noisy",
    "?dev",
    "?party",
    "?studio#race=saved",
  ]) {
    const url = new URL(suffix, base);
    const before = url.href;
    assert.equal(gameRoute(url).entry, "party", suffix);
    assert.equal(url.href, before);
  }
});

test("H01 Classic wins conflicting flags, replay bypasses the product page", () => {
  for (const flag of ["classic", "game=classic", "board", "tactic"]) {
    assert.deepEqual(route(`?online&${flag}#race=%ZZ`), { entry: "classic", allowProduct: false });
  }
  assert.equal(route("?library=studio").allowProduct, true);
  assert.deepEqual(route("?studio#race=malformed"), { entry: "party", allowProduct: false });
});

test("H01 restore only an exact saved URL and reload a copied fragment once", () => {
  const saved = `${base}?online`;
  assert.equal(route("?online", saved).entry, "crossing");
  assert.equal(route("?online&action=join", saved).entry, "party");
  assert.equal(route("#challenge=old").entry, "crossing");
  assert.equal(reloadForFragment("party", "#race=new"), true);
  assert.equal(reloadForFragment("party", "#challenge=new"), true);
  assert.equal(reloadForFragment("crossing", "#challenge=new"), false);
  assert.equal(reloadForFragment("party", "#unrelated"), false);
});

test("G27e2 Quick is isolated from legacy replays, library and Classic", () => {
  for (const query of [
    "?quick=1",
    "?quick=ABCDEF&watch=1",
    "?quick=123",
    "?quick=ABCDEF&quick=UVWXYZ",
  ]) {
    assert.deepEqual(route(query), { entry: "quick", allowProduct: false });
  }
  assert.equal(route("?quick=1&classic").entry, "classic");
  assert.equal(route("?quick=1#race=test").entry, "party");
  assert.equal(route("?quick=1#challenge=test").entry, "crossing");
});

test("H30 the Estuary opens directly without taking over existing invitations, saves or Quick links", () => {
  assert.deepEqual(route("?estuary"), { entry: "estuary", allowProduct: false });
  assert.equal(route("?estuary=ABCDEF").entry, "estuary");
  assert.equal(route("?quick=1&estuary").entry, "quick");
  assert.equal(route("?estuary#race=12.").entry, "party");
  assert.equal(route("?estuary&solo").entry, "crossing");
  assert.equal(route("?estuary&board").entry, "classic");
  assert.equal(route("?estuary&studio").entry, "party");
});
