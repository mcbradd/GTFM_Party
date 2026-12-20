import type { Traits } from "./words";

// Translate only complete clauses. The normal noun resolver still decides
// which traits make sense and how a creation is saved or replicated.
const equipment = {
  wings: "winged",
  "a pair of wings": "winged",
  "a set of wings": "winged",
  wheels: "wheeled",
  "a saddle": "rideable",
  "a gate": "gated",
  "a door": "gated",
  "an entrance": "gated",
  "a portcullis": "gated",
  "a lock": "locked",
  "a padlock": "locked",
  "a locked gate": "gated locked",
  "a locked door": "gated locked",
  "an open gate": "gated open",
  "an open door": "gated open",
  "a rope ladder": "rope-laddered",
  "rope ladder": "rope-laddered",
  rungs: "laddered",
  "ladder rungs": "laddered",
  "set of rungs": "laddered",
  handholds: "climbable",
  "hand holds": "climbable",
  footholds: "climbable",
  "foot holds": "climbable",
  "climbing holds": "climbable",
  "rock climbing holds": "climbable",
  "climbing grips": "climbable",
  "set of climbing holds": "climbable",
  "handholds and footholds": "climbable",
  "footholds and handholds": "climbable",
  "hand and foot holds": "climbable",
  "a parachute": "parachuting",
  springs: "spring-loaded",
  "a magnet": "magnetic",
  motor: "motorized",
  engine: "motorized",
  "a motor": "motorized",
  "an engine": "motorized",
  "a steering wheel": "drivable",
  "steering wheel": "drivable",
  handlebars: "drivable",
  "a set of handlebars": "drivable",
  "a helm": "drivable",
  "a steering yoke": "drivable",
  "a rocket engine": "rocket-powered",
  "a jet engine": "jet-powered",
  "rocket boosters": "rocket-powered",
};
// Reuse the resolved parent traits so a new climb works in a "with"
// clause and in completion without registering its synonyms twice.
export function equipmentFor(
  nouns: ReadonlyMap<string, Traits>,
  forms: ReadonlyMap<string, string>,
  lookup: (name: string) => Traits | undefined,
  colors: Iterable<string>,
  courseFood: (base: Traits) => boolean,
  rewardAdjective: (word: string) => boolean,
) {
  const options: Record<string, string> = { ...equipment };
  const routes: Partial<Record<NonNullable<Traits["art"]>, string>> = {
    ladder: "laddered",
    stairs: "stepped",
    escalator: "escalator-equipped",
    ramp: "ramped",
    spiral: "spiral-stepped",
    net: "net-equipped",
    scaffold: "scaffolded",
    rope: "rope-equipped",
    pole: "pole-equipped",
    vine: "vine-covered",
  };
  const standard = nouns.get("lift")!.liftRate!;
  for (const [name, base] of nouns) {
    // Abstract English concepts borrow physics but are not fittings.
    if (base.concept || !base.climbPath || !base.art) continue;
    const route = base.liftRate
      ? base.freight
        ? "freight-lift-equipped"
        : base.liftRate > standard
          ? "express-lift-equipped"
          : "lift-equipped"
      : routes[base.art];
    if (!route) continue;
    options[name] ??= route;
    if (base.art === "escalator") {
      for (const pace of ["", "slow ", "fast "]) {
        for (const direction of ["", "up ", "down "]) {
          if (!pace && !direction) continue;
          const label = pace + direction + name;
          const modifiers = pace + direction + route;
          options[label] = modifiers;
          options[(/^[aeiou]/.test(label) ? "an " : "a ") + label] = modifiers;
        }
      }
    }
    if (base.liftRate) {
      for (const pace of ["fast", "speedy", "slow", "sluggish"]) {
        const lift = pace + " " + name;
        options[lift] = options["a " + lift] = pace + " " + route;
      }
    }
    if (
      !/(?:stairs|steps|bars)$/.test(name.split(" of ", 1)[0]) &&
      !["scaffolding", "ivy", "bamboo"].includes(name)
    )
      options[(/^[aeiou]/.test(name) ? "an " : "a ") + name] ??= route;
  }
  for (const [form, name] of forms) {
    if (
      form !== name &&
      (form.includes(" ") || !name.includes(" ")) &&
      Object.hasOwn(options, name) &&
      nouns.get(name)?.climbPath
    )
      options[form] ??= options[name];
  }
  const contents: Record<string, string> = {};
  const rewards = new Map<string, string>();
  const palette = new Set(colors);
  // Reuse the standalone doorway names and the same lock, color and
  // opening states as ordinary gates without expanding every combination.
  function entranceInside(value: string) {
    const words = value.replace(/^(?:an?|the) /, "").split(" ");
    let paint = "";
    let state = "";
    while (words.length) {
      if (lookup(words.join(" "))?.doorway)
        return [paint ? paint + "-gated" : "gated", ...(state ? [state] : [])];
      const word = words.shift()!;
      if (!paint && palette.has(word)) paint = word;
      else if (!state && (word === "locked" || word === "open" || word === "closed")) state = word;
      else return;
    }
  }
  // Only climbing hardware can move between "a ladder attached to a
  // tower" and "a tower with a ladder attached". Keep other clauses intact.
  function climbFitting(value: string) {
    const name = value.replace(/^(?:an?|the) /, "");
    const route = options[name];
    if (route === "laddered" || route === "climbable" || lookup(name)?.climbPath) return route;
    if (/^(?:iron|steel|metal|wooden) (?:ladder )?rungs$/.test(name)) return "laddered";
  }
  const destination =
    / (?:up to|to|up|along) (?:the |its )?(?:roof|rooftop|top|summit|side|front)$/;
  const motion = / (?:going|leading|running|(?:that |which )?(?:goes|leads|runs))$/;
  function routeInside(name: string) {
    const route = climbFitting(name);
    return route ? route.split(" ") : motorInside(name);
  }
  // Keep the equipment and its host in one build, whichever comes first.
  // A direction may belong to the equipment itself ("fast up escalator").
  function routeFirst(phrase: string) {
    const attached = phrase.match(
      /^(.+?) (?:(?:attached to|mounted on) (?:the (?:side|front) of )?|on the side of )(.+)$/,
    );
    if (attached && routeInside(attached[1]))
      return attached[2].replace(/^(?:an?|the) /, "") + " with " + attached[1];
    for (const part of phrase.matchAll(/ (?:up to|up|to|along) /g)) {
      const route = phrase.slice(0, part.index).replace(motion, "");
      if (!routeInside(route)) continue;
      const rest = phrase.slice(part.index + part[0].length);
      const of = rest.indexOf(" of ");
      let host: string;
      if (of > 0 && destination.test(part[0] + rest.slice(0, of))) host = rest.slice(of + 4);
      else if (/'s (?:roof|rooftop|top|summit|side|front)$/.test(rest))
        host = rest.slice(0, rest.lastIndexOf("'s "));
      else if (part[0] === " up ") host = rest;
      else continue;
      return host.replace(/^(?:an?|the) /, "") + " with " + route;
    }
    return phrase;
  }
  function routeFitting(value: string) {
    const name = value.replace(
      /(?: attached| mounted)? (?:on|to) (?:it|the side|its side|the front|its front)$| (?:attached|mounted)$/,
      "",
    );
    if (destination.test(name))
      return routeInside(name.replace(destination, "").replace(motion, ""));
    return routeInside(name);
  }
  function gatedRoute(entrance: string, path: string) {
    const [door, lock, extra] = entrance.split(" with ");
    const gate = entranceInside(door);
    if (!gate || extra !== undefined) return;
    if (lock !== undefined) {
      const trait = options[lock];
      if (typeof trait !== "string" || !(trait === "locked" || trait.endsWith("-keyed"))) return;
      gate.push(trait);
    }
    const route = routeFitting(path);
    if (route) return [...gate, ...route];
  }
  // Resolve both ends before consuming "to" in "stairs to the roof".
  function fittingInside(value: string) {
    const behind = value.match(
      /^(.+?) (?:behind|beyond|past|through|guarded by|protected by|blocked by) (.+)$/,
    );
    if (behind) return gatedRoute(behind[2], behind[1]);
    const ahead = value.match(
      /^(.+?) (?:(?:that|which) )?(?:leads? to|leading to|(?:opens|opening) (?:onto|to|into)|(?:guard|protect|block)(?:s|ing)|in front of|to) (.+)$/,
    );
    return (
      (ahead && gatedRoute(ahead[1], ahead[2])) || routeFitting(value) || entranceInside(value)
    );
  }
  // Parse modifiers separately so lifts and moving stairs can share the
  // palette without multiplying the completion list by every combination.
  function motorInside(value: string) {
    const words = value.replace(/^(?:an?|the) /, "").split(" ");
    const extra: string[] = [];
    let paint = "";
    while (words.length) {
      const route = options[words.join(" ")];
      if (route === "escalator-equipped")
        return [...extra, paint ? paint + "-escalator" : "escalator-equipped"];
      if (typeof route === "string" && /^(express-|freight-)?lift-equipped$/.test(route)) {
        if (extra.includes("up") || extra.includes("down")) return;
        return [...extra, paint ? paint + "-" + route.replace("-equipped", "") : route];
      }
      const word = words.shift()!;
      if (!paint && palette.has(word)) paint = word;
      else if (["linked", "triggered", "fast", "slow", "up", "down"].includes(word))
        extra.push(word);
      else return;
    }
  }
  // Read the key requirement as a lock, leaving any contents or route
  // after it for the normal attachment parser.
  function lockRequirement(text: string) {
    return text.replace(
      / (?:that |which )?(?:needs|requires|takes|opens with|unlocks with|(?:is )?locked with|can be (?:opened|unlocked) with) (?:an? |the )?(?:(\w+) )?(?:key|keycard|key card|access card)(?= and | with | containing | holding | leading to | guarding | protecting | blocking |$)/g,
      (clause, color = "") => {
        if (color && !palette.has(color)) return clause;
        return (
          " with " + (/^[aeiou]/.test(color) ? "an " : "a ") + (color ? color + " " : "") + "lock"
        );
      },
    );
  }
  // Keep the building, door and lock separate so the most specific
  // color wins in all three word orders.
  function keyTarget(text: string) {
    const lock = text.match(/ with (?:an? |the )?(?:\w+ )?(?:pad)?lock$/)?.[0] ?? "";
    const target = text.slice(0, text.length - lock.length);
    const possessive = target.match(/^(.+?)'s (.+)$/);
    if (possessive && entranceInside(possessive[2]))
      return possessive[1] + " with " + possessive[2] + lock;
    const location = target.match(/^(.+?) (?:of|on|at|in) (?:an? |the )?(.+)$/);
    if (location && entranceInside(location[1])) return location[2] + " with " + location[1] + lock;
    return text;
  }
  // Resolve the named lock once. Saved builds and inventory still use
  // ordinary keys, so a matching lock works even if placed later.
  function keyPurpose(text: string) {
    if (!/key|card/.test(text)) return;
    const plain = text.replace(/^(?:an?|the|my) /, "");
    const match = plain.match(
      /^(.+?) (?:for|to(?: (?:open|unlock))?|(?:that|which) (?:opens|unlocks|fits|can (?:open|unlock))) (.+)$/,
    );
    const suffix = match ? null : plain.match(/^(.+) (keys?|key ?cards?)$/);
    if (!match && !suffix) return;
    if (suffix) {
      const first = plain.split(" ")[0];
      if (lookup(palette.has(first) ? plain.slice(first.length + 1) : plain)?.keyType) return;
    }
    const head = match ? match[1] : suffix![2];
    const first = head.split(" ")[0];
    const paint = palette.has(first) ? first : "";
    const type = lookup(paint ? head.slice(paint.length + 1) : head)?.keyType;
    if (!type) return;
    const target = match ? match[2] : suffix![1];
    // "Castle with a blue gate and a red lock" names one lock.
    // "Blue gate and red lock" names two independent targets.
    const parts = target
      .replace(/ with (.+?) and ((?:an? |the )?(?:\w+ )?(?:pad)?lock)$/, (all, door, lock) =>
        entranceInside(door) ? " with " + door + " with " + lock : all,
      )
      .split(" and ");
    const keys: string[] = [];
    for (const [i, part] of parts.entries()) {
      const universal = /^(?:all |every |any |anything$|everything$)/.test(part);
      const [body, ...fittings] = keyTarget(
        part.replace(/^(?:all |every |any )?(?:an? |the |my )?/, ""),
      ).split(/ with (?:an? |the )?/);
      if (fittings.length > 2) return;
      const words = body.replace(/\blocked\b ?/, "").split(" ");
      let hue = palette.has(words[0]) ? words.shift()! : "";
      // Commas in "keycards for red, blue and green safes" have
      // already become spaces. Each leading color still names a lock.
      while (
        hue &&
        words.length &&
        palette.has(words[0]) &&
        (words.length === 1 || !lookup(words.join(" ")))
      ) {
        if (paint && paint !== hue) return;
        keys.push(type === "master" ? "master key" : hue + (type === "card" ? " keycard" : " key"));
        hue = words.shift()!;
      }
      const name = words.join(" ");
      const base = lookup(name);
      if (
        !base?.hasLock &&
        !base?.entrance &&
        !base?.doorway &&
        !base?.lootContainer &&
        base?.pack !== "box" &&
        !/^(?:locks?|padlocks?|anything|everything)$/.test(name) &&
        !(hue && !name && i < parts.length - 1)
      )
        return;
      for (const [index, fitting] of fittings.entries()) {
        const color = fitting.replace(/\blocked\b ?/, "").split(" ")[0];
        const lock = /^(?:\w+ )?(?:pad)?lock$/.test(fitting);
        if (lock) {
          if (index !== fittings.length - 1 || (fitting.includes(" ") && !palette.has(color)))
            return;
        } else if (index || !base?.entrance || !entranceInside(fitting)) return;
        if (palette.has(color)) hue = color;
      }
      if (paint && hue && paint.replace("grey", "gray") !== hue.replace("grey", "gray")) return;
      if (type === "master" || (universal && !hue && !paint)) keys.push("master key");
      else keys.push([paint || hue, type === "card" ? "keycard" : "key"].filter(Boolean).join(" "));
    }
    return keys.join(" and ");
  }
  function keyInside(text: string) {
    const plain = text.replace(/^(?:a|an|the) /, "").replace(/ inside$/, "");
    const name = keyPurpose(plain) ?? plain;
    const first = name.split(" ")[0];
    const hue = palette.has(first) ? first : "";
    const type = lookup(hue ? name.slice(hue.length + 1) : name)?.keyType;
    if (!type) return;
    const key = type === "master" ? "master key" : type === "card" ? "keycard" : "key";
    const reward = hue ? hue + " " + key : key;
    return reward.replaceAll(" ", "-") + "-inside";
  }
  // Expand a shared plural ending before the ordinary color parser
  // reduces "red and blue" to the final paint on a single object.
  function keyList(text: string, contents = false) {
    text = keyPurpose(text) ?? text;
    if (
      !/(?:keys?|cards?|passes|fobs?)$/.test(text) &&
      !(text.includes(" and ") && /key|card|pass|fob/.test(text))
    )
      return;
    const list = text.replace(/^(?:a |the )?(?:ring|set|bunch) of /, "");
    if (list === "keys") return;
    const parts = list.split(" and ");
    if (list === text && parts.length === 1) return;
    // Reuse registered key variants, including "access cards" and "room keys".
    const last = parts.at(-1)!.replace(/^(?:an? |the )/, "");
    const noun = last.slice(last.indexOf(" ") + 1);
    const shared =
      (noun.endsWith("s") || list.includes(" and a ")) && lookup(noun)?.keyType ? noun : undefined;
    // In a chest, an emerald and a blue key are separate rewards.
    // An explicit "set of emerald and blue keys" still names two keys.
    if (contents && list === text && parts.some((p) => bareReward(p) && !keyInside(p))) return;
    const keys: string[] = [];
    for (const part of parts) {
      const word = part.replace(/^(?:an? |the )/, "");
      // Commas have already been normalized to spaces.
      const hues = word.split(" ");
      if (shared && hues.every((hue) => palette.has(hue))) {
        for (const hue of hues) {
          const key = keyInside(hue + " " + shared);
          if (!key) return;
          keys.push(key);
        }
        continue;
      }
      const key = keyInside(word);
      if (!key) return;
      keys.push(key);
    }
    return keys;
  }
  for (const hue of ["", ...palette]) {
    for (const key of ["key", "keycard", "key card", "master key", "skeleton key"]) {
      const name = hue ? hue + " " + key : key;
      const modifier = keyInside(name)!;
      const article = /^[aeiou]/.test(name) ? "an " : "a ";
      contents[article + name] = modifier;
      if (!rewards.has(modifier)) rewards.set(modifier, name);
    }
  }
  Object.assign(options, contents);
  const pickups = new Map<string, string>();
  for (const [name, base] of nouns) {
    if (
      // Classified food and drink still have real pickup effects. Exclude
      // abstract subjects that merely borrow a pickup's underlying shape.
      (base.concept && base.concept !== "food" && base.concept !== "drink") ||
      !(
        base.lootKind ||
        courseFood(base) ||
        (base.drinkable && !base.needsPower) ||
        base.thrust ||
        base.canopy ||
        base.winged ||
        base.balloon ||
        base.art === "jetpack" ||
        base.art === "jetBoots"
      )
    )
      continue;
    const modifier = name.replaceAll(" ", "-") + "-inside";
    pickups.set(name.replaceAll("-", " "), modifier);
    rewards.set(modifier, name);
    const label = /(?:wings|shoes|boots|skates|sneakers|sandals|jets)$/.test(name)
      ? name
      : (/^[aeiou]/.test(name) ? "an " : "a ") + name;
    contents[label] = modifier;
    if (courseFood(base) || base.drinkable || base.lootKind) contents[name] = modifier;
    options[label] ??= modifier;
  }
  // A material on its own in a treasure list denotes coins. Keep the
  // normal material and color readings outside a container.
  for (const name of ["gold", "money", "cash"]) pickups.set(name, "gold-coin-inside");
  pickups.set("silver", "silver-coin-inside");
  for (const name of ["jewelry", "jewellery"]) pickups.set(name, "jewel-inside");
  function bareReward(text: string) {
    const name = text
      .replace(/^(?:a|an|the) /, "")
      .replace(/ inside$/, "")
      .replaceAll("-", " ");
    return keyInside(text) ?? pickups.get(name) ?? pickups.get(forms.get(name) ?? "");
  }
  // Keep compound words intact and bind each adjective to its own pickup.
  // Decode from the saved name alone so every peer can rebuild it independently.
  const temperatures = new Set(["hot", "warm", "steaming", "cold", "iced", "chilled"]);
  const prefix = (word: string) => rewardAdjective(word) || temperatures.has(word);
  function rewardName(modifier: string) {
    if (!modifier.endsWith("-inside")) return;
    if (!modifier.includes("+")) return rewards.get(modifier);
    const parts = modifier.split("+");
    const name = rewards.get(parts.pop()!);
    if (!name) return;
    const base = lookup(name);
    const serving = base && (base.drinkable || courseFood(base));
    if (parts.every(serving ? prefix : rewardAdjective)) return [...parts, name].join(" ");
  }
  // Keep authored names such as "green tea" intact. An extra adjective
  // inside a serving belongs to that pickup, even in a mixed lunchbox.
  function servingPhrase(text: string) {
    const match = text.match(
      /^(.*?\b)((?:cups?|mugs?|glass(?:es)?|bottles?|plates?|bowls?|slices?|pieces?|scoops?|wedges?|loaf|loaves|wheels?) of )(.+)$/,
    );
    if (!match || lookup(match[2] + match[3])) return text;
    const words = match[3].split(" ");
    for (let i = 1; i < words.length && prefix(words[i - 1]); i++) {
      const serving = match[2] + words.slice(i).join(" ");
      const base = lookup(serving);
      if (base && (base.drinkable || courseFood(base)))
        return match[1] + words.slice(0, i).join(" ") + " " + serving;
    }
    return text;
  }
  function rewardInside(text: string) {
    text = servingPhrase(text);
    const exact = bareReward(text);
    if (exact) return exact;
    const words = text.replace(/^(?:a|an|the) /, "").split(" ");
    for (let i = 1; i < words.length && prefix(words[i - 1]); i++) {
      const item = bareReward(words.slice(i).join(" "));
      if (item) {
        const modifier = [...words.slice(0, i), item].join("+");
        if (rewardName(modifier)) return modifier;
      }
    }
  }
  for (const hue of palette) {
    const article = /^[aeiou]/.test(hue) ? "an " : "a ";
    for (const entry of ["gate", "door", "entrance", "portcullis"]) {
      const part = hue + " " + entry;
      options[article + part] = hue + "-gated";
      options["a locked " + part] = options[article + hue + " locked " + entry] =
        hue + "-gated locked";
      options["an open " + part] = options[article + hue + " open " + entry] = hue + "-gated open";
    }
    options[article + hue + " lock"] = options[article + hue + " padlock"] = hue + "-keyed";
  }
  return {
    options,
    contents,
    rewardName,
    rewardInside,
    keyList,
    keyPurpose,
    lockRequirement,
    servingPhrase,
    fittingInside,
    routeFirst,
    isKeyRing: (word: string) => !!lookup(word)?.keyRing,
    isChest: (word: string) => !!lookup(word)?.lootContainer,
    holdsItems: (word: string) => !!(lookup(word)?.lootContainer || lookup(word)?.pack),
  };
}
const materials =
  "wood metal steel iron glass ice stone granite concrete marble fabric cloth wool canvas cotton crystal porcelain ceramic rubber".split(
    " ",
  );
// Read the surface as part of the verb. "Drive on land and water"
// describes a single capability, even though "on" and "and" can also
// introduce independent clauses such as "on wheels and with wings".
const routes: Record<string, string> = {
  dive: "diving drivable",
  "go underwater": "diving drivable",
  "swim underwater": "diving drivable",
  "drive on land": "wheeled drivable",
};
for (const verb of ["drive", "ride", "travel"]) {
  for (const where of [
    "on water",
    "on the water",
    "across water",
    "across the water",
    "in water",
    "on land and water",
    "on land and in water",
    "on land and on water",
    "on water and land",
  ])
    routes[verb + " " + where] = "amphibious";
  routes[verb + " underwater"] = "diving drivable";
  routes[verb + " under water"] = "diving drivable";
}
const actions = {
  fly: "flying",
  float: "floating",
  swim: "swimming",
  sink: "sinking",
  bounce: "bouncy",
  jump: "jumping",
  hop: "hopping",
  spin: "spinning",
  glide: "gliding",
  hover: "hovering",
  roll: "wheeled",
  drive: "wheeled drivable",
  "float on water": "floating",
  "float on the water": "floating",
  ...routes,
};
const verbs: Record<string, string> = {};
for (const [verb, trait] of Object.entries(actions)) {
  const conjugated = verb.replace(/^\w+/, (word) =>
    word === "fly" ? "flies" : word === "go" ? "goes" : word + "s",
  );
  verbs[conjugated] = trait;
  verbs["can " + verb] = trait;
}
const canContinue = {
  ...actions,
  ...Object.fromEntries(Object.entries(verbs).filter(([key]) => key.startsWith("can "))),
};
const clauses: Record<string, Record<string, string>> = {
  without: { wings: "wingless", wheels: "wheel-less" },
  on: { wheels: "wheeled" },
  made: Object.fromEntries(materials.map((m) => [m, m === "wood" ? "wooden" : m])),
  that: verbs,
  which: verbs,
  player: {
    carry: "light loose",
    "pick up": "light loose",
    ride: "rideable",
    "ride on": "rideable",
    "ride in": "rideable",
    "ride around": "rideable",
    "get on": "rideable",
    "get in": "rideable",
    "get into": "rideable",
    "jump in": "rideable",
    "hop in": "rideable",
    "hop on": "rideable",
    "sit in": "rideable",
    board: "rideable",
    mount: "rideable",
    pedal: "rideable",
    paddle: "floating rideable",
    row: "floating rideable",
    sail: "floating rideable",
    "jump with": "rideable jumping",
    "jump while riding": "rideable jumping",
    "jump while driving": "drivable jumping",
    climb: "climbable",
    scale: "climbable",
    "climb up": "climbable",
    "climb down": "climbable",
    "climb up and down": "climbable",
    "climb over": "climbable",
    "climb on": "climbable",
    "climb onto": "climbable",
    "walk up": "climbable",
    "walk down": "climbable",
    "walk up and down": "climbable",
    "go up": "climbable",
    "go down": "climbable",
    "go up and down": "climbable",
    collect: "collectible",
    open: "openable",
    unlock: "locked",
    drive: "drivable",
    "drive around": "drivable",
    steer: "drivable",
    pilot: "drivable",
    fly: "flying drivable",
    ...routes,
  },
};

// After boarding, "and jump" adds a rider action. Keep the first
// clause's steering trait so a drivable crate keeps its wheels.
const riderActions = { ...clauses.player, jump: "jumping", hop: "jumping", "jump with": "jumping" };

export function trailingTraits(
  phrase: string,
  nounStart: (head: string[]) => number | undefined,
  fixtures: ReturnType<typeof equipmentFor>,
) {
  phrase = fixtures.routeFirst(fixtures.lockRequirement(phrase));
  const purpose = fixtures.keyPurpose(phrase);
  const keys = fixtures.keyList(purpose ?? phrase);
  if (keys) return { words: [...keys, "key", "ring"] };
  if (purpose) return { words: purpose.split(" ") };
  // A key in a chest and a chest containing a key share a saved phrase.
  const inside = phrase.match(/^(.+?) (?:in|inside) (?:an? |the )?(.+)$/);
  if (inside && (fixtures.rewardInside(inside[1]) || fixtures.keyList(inside[1], true)))
    phrase = inside[2] + " containing " + inside[1];
  // A connector may itself belong to a compound noun. Keep the longest head.
  const markers = [
    ...phrase.matchAll(
      / (?:and )?((?:that |which )?i can|made (?:out of|from|of)|with|containing|holding|full of|filled with|of|without|that|which|on|and)(?= |$)/g,
    ),
  ];
  if (!markers.length || nounStart(phrase.split(" ")) !== undefined) return;
  for (let i = markers.length - 1; i >= 0; i--) {
    if (markers[i][1] === "and") continue;
    const head = phrase.slice(0, markers[i].index).split(" ");
    const start = nounStart(head);
    if (start === undefined) continue;
    const container = head.slice(start).join(" ");
    const mixedContents = !fixtures.isKeyRing(container);
    const pouch = /^(?:bags?|pouch(?:es)?|sacks?|purses?|wallets?)$/.test(container);
    if (markers[i][1] === "of" && !pouch && !fixtures.holdsItems(container)) continue;
    const traits: string[] = [];
    let options: Record<string, string> = {};
    let previous: { value: string; options: Record<string, string> } | undefined;
    for (let j = i; j < markers.length; j++) {
      const marker = markers[j],
        connector = marker[1];
      if (connector !== "and")
        options =
          connector === "with"
            ? fixtures.options
            : ["holding", "containing", "of", "full of", "filled with"].includes(connector)
              ? fixtures.contents
              : clauses[connector.endsWith("i can") ? "player" : connector.split(" ")[0]];
      if (
        options === clauses.player &&
        (traits.includes("rideable") || traits.includes("drivable"))
      )
        options = riderActions;
      const offset = marker.index! + marker[0].length;
      // Consume the longest known clause ending at a connector boundary.
      // A later "and jump" or "with wheels" is still parsed separately.
      let end = markers.length;
      let value = phrase.slice(offset).trim();
      const acceptsContents = options === fixtures.options || options === fixtures.contents;
      while (
        end > j + 1 &&
        !Object.hasOwn(options, value) &&
        !(options === fixtures.options && fixtures.fittingInside(value)) &&
        !(
          acceptsContents &&
          (fixtures.rewardInside(value) || fixtures.keyList(value, mixedContents))
        )
      ) {
        end--;
        value = phrase.slice(offset, markers[end].index).trim();
      }
      j = end - 1;
      const fitting =
        options === fixtures.options &&
        !Object.hasOwn(options, value) &&
        fixtures.fittingInside(value);
      if (fitting) {
        traits.push(...fitting);
        previous = undefined;
        continue;
      }
      if (acceptsContents) {
        const list = fixtures.keyList(value, mixedContents);
        if (list) {
          traits.push(...list);
          options = fixtures.options;
          previous = undefined;
          continue;
        }
        // A crate with a parachute descends slowly. A chest containing
        // one equips its opener. Preserve the other existing attachments.
        const attachment =
          options === fixtures.options &&
          Object.hasOwn(options, value) &&
          !fixtures.rewardName(options[value]) &&
          !traits.some(fixtures.rewardName) &&
          !fixtures.isChest(head.slice(start).join(" "));
        const reward = !attachment && fixtures.rewardInside(value);
        if (reward) {
          traits.push(reward);
          options = fixtures.options;
          previous = undefined;
          continue;
        }
      }
      if (!Object.hasOwn(options, value)) {
        // A partial route may have split at "on" or "and". Suggest
        // only its missing ending, preserving the noun and later clauses.
        let from = offset;
        let choices = Object.keys(options);
        const next = markers[j + 1];
        if (next) {
          const split = next.index! + next[0].length;
          const prefix = phrase.slice(offset, split).trim() + " ";
          const endings = choices.filter((key) => key.startsWith(prefix));
          if (endings.length) {
            from = split;
            choices = endings.map((key) => key.slice(prefix.length));
            j++;
            value = phrase.slice(from, markers[j + 1]?.index).trim();
          }
        }
        if (previous && from === offset) {
          const prefix = previous.value + marker[0] + " ";
          const endings = Object.keys(previous.options)
            .filter((key) => key.startsWith(prefix))
            .map((key) => key.slice(prefix.length));
          choices.unshift(...endings);
        }
        const rest = phrase.slice(markers[j + 1]?.index ?? phrase.length);
        return {
          error: phrase.slice(value ? from + 1 : marker.index! + 1),
          value,
          options: choices,
          replace: (choice: string) => phrase.slice(0, from) + " " + choice + rest,
        };
      }
      previous = { value, options };
      traits.push(...options[value].split(" "));
      if (value.startsWith("can ")) options = canContinue;
    }
    // A bare bag keeps its old collectible-card meaning on saved courses.
    if (pouch && traits.some(fixtures.rewardName)) head.splice(start, head.length, "money", "bag");
    head.splice(start, 0, ...traits);
    return { words: head };
  }
}
