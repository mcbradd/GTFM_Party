const irregular = new Map(
  Object.entries({
    cactus: "cacti",
    fungus: "fungi",
    leaf: "leaves",
    bush: "bushes",
    cyclops: "cyclopes",
    giantess: "giantesses",
    child: "children",
    person: "people",
    man: "men",
    woman: "women",
    fisherman: "fishermen",
    fisherwoman: "fisherwomen",
    thief: "thieves",
    hero: "heroes",
    superhero: "superheroes",
    policeman: "policemen",
    policewoman: "policewomen",
    businessman: "businessmen",
    businesswoman: "businesswomen",
    fireman: "firemen",
    firewoman: "firewomen",
    elf: "elves",
    werewolf: "werewolves",
    knife: "knives",
    shelf: "shelves",
    bookshelf: "bookshelves",
    staff: "staves",
    scissors: "scissors",
    shears: "shears",
    pliers: "pliers",
    goose: "geese",
    mouse: "mice",
    sheep: "sheep",
    deer: "deer",
    wolf: "wolves",
    calf: "calves",
    ox: "oxen",
    moose: "moose",
    buffalo: "buffalo",
    tomato: "tomatoes",
    potato: "potatoes",
    fish: "fish",
    bass: "bass",
    salmon: "salmon",
    trout: "trout",
    cod: "cod",
    tuna: "tuna",
    mosquito: "mosquitoes",
    wood: "",
    ice: "",
    snow: "",
    lava: "",
    mail: "",
    freight: "",
    birdseed: "",
  }),
);

// English noun inflections are indexed from authored entries, never guessed
// by stripping a suffix from player input. A pair still takes one placement.
const alternatives = new Map<string, string[]>([
  ["cactus", ["cactuses"]],
  ["fungus", ["funguses"]],
  ["octopus", ["octopi"]],
  ["abacus", ["abaci"]],
  ["hippopotamus", ["hippopotami"]],
  ["rhinoceros", ["rhinoceros"]],
  ["platypus", ["platypi"]],
  ["buffalo", ["buffaloes", "buffalos"]],
  ["fish", ["fishes"]],
  ["bass", ["basses"]],
  ["staff", ["staffs"]],
  ["tornado", ["tornadoes"]],
  ["mosquito", ["mosquitos"]],
  ["cyclops", ["cyclopses"]],
  ["volcano", ["volcanoes"]],
  ["person", ["persons"]],
  ["dormouse", ["dormice"]],
  ["loaf", ["loaves"]],
  ["hoof", ["hooves"]],
  ["foot", ["feet"]],
  ["tooth", ["teeth"]],
  ["scarf", ["scarves"]],
  ["dwarf", ["dwarves"]],
]);
const pairs =
  /^(?:scissors|shears|pliers|binoculars|spectacles|eyeglasses|glasses|sunglasses|goggles|clippers|skates|skis|boots|shoes|tongs|tweezers|bellows|chopsticks|drumsticks|cymbals|maracas|wings)$/;
function plurals(tail: string) {
  const regular =
    irregular.get(tail) ??
    (/[^aeiou]y$/.test(tail)
      ? tail.slice(0, -1) + "ies"
      : /(?:s|x|z|ch|sh)$/.test(tail)
        ? tail + "es"
        : tail + "s");
  const names = [regular, ...(alternatives.get(tail) ?? [])];
  if (/man$/.test(tail) && !["human", "shaman"].includes(tail))
    names.push(tail.slice(0, -3) + "men");
  return names.filter((name) => name && name !== tail);
}
export function nounForms(nouns: ReadonlyMap<string, unknown>) {
  const forms = new Map<string, string>();
  const pluralsOnly = new Set<string>();
  function add(name: string, word: string, plural: boolean) {
    for (const form of [name, name.replaceAll(" ", "")]) {
      if (nouns.has(form) && form !== word) continue;
      if (plural && forms.has(form) && !pluralsOnly.has(form)) continue;
      forms.set(form, word);
      if (plural) pluralsOnly.add(form);
      else pluralsOnly.delete(form);
    }
  }
  for (const word of nouns.keys()) {
    add(word, word, false);
    const parts = word.split(" ");
    const of = parts.indexOf("of");
    const head = of > 0 ? of - 1 : parts.length - 1;
    for (const plural of plurals(parts[head])) {
      const copy = [...parts];
      copy[head] = plural;
      add(copy.join(" "), word, true);
    }
    // Keep earlier links that inflected the last token of an "of" phrase.
    if (of > 0)
      for (const plural of plurals(parts.at(-1)!))
        add([...parts.slice(0, -1), plural].join(" "), word, true);
    if (of < 0 && pairs.test(parts[head])) add("pair of " + word, word, false);
  }
  return { forms, pluralsOnly };
}

// Use compatibility folding on lookup keys only. Reject invisible formatting
// before normalization, including direction changes and unpaired surrogates.
export function invalidDraft(text: string) {
  if (text.length > 256) return "Shorten the phrase before creating it.";
  if (/[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}]/u.test(text))
    return "Remove hidden characters from the phrase.";
}
export function searchKey(text: string) {
  if (invalidDraft(text)) return "";
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/[,\s]+/g, " ")
    .trimStart();
}
