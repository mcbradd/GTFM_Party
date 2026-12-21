import { action } from "./action";
import { body } from "./body";
import { building } from "./building";
import { clothing } from "./clothing";
import { communication } from "./communication";
import { conflict } from "./conflict";
import { container } from "./container";
import { culture } from "./culture";
import { furniture } from "./furniture";
import { group } from "./group";
import { law } from "./law";
import { logic } from "./logic";
import { material } from "./material";
import { medical } from "./medical";
import { mind } from "./mind";
import { money } from "./money";
import type { Motif } from "./motifs";
import { motion } from "./motion";
import { nature } from "./nature";
import { number } from "./number";
import { object } from "./object";
import { place } from "./place";
import { plan } from "./plan";
import { plant } from "./plant";
import { play } from "./play";
import { property } from "./property";
import { result } from "./result";
import { risk } from "./risk";
import { route } from "./route";
import { sport } from "./sport";
import { symbol } from "./symbol";
import { technology } from "./technology";
import { tool } from "./tool";
import { transport } from "./transport";
import { weather } from "./weather";
import { work } from "./work";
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
  technology,
  motion,
  mind,
  medical,
  body,
  object,
  building,
  tool,
  clothing,
  material,
  container,
  sport,
  transport,
  weather,
  plant,
  furniture,
  route,
  money,
  symbol,
};
