import { communication } from "./communication";
import { group } from "./group";
import { number } from "./number";
import { property } from "./property";
import { place } from "./place";
import { nature } from "./nature";
import { logic } from "./logic";
import { work } from "./work";
import { action } from "./action";
import { conflict } from "./conflict";
import { play } from "./play";
import { plan } from "./plan";
import { result } from "./result";
import { law } from "./law";
import { risk } from "./risk";
import { culture } from "./culture";
import type { Motif } from "./motifs";
export const catalog: Record<string, Record<string, [Motif, Motif]>> = {
  communication,
  group,
  number,
  property,
  place,
  nature,
  logic,
  work,
  action,
  conflict,
  play,
  plan,
  result,
  law,
  risk,
  culture,
};
