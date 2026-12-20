import type { Inherit } from "./lexicon";

export function wildlife(inherit: Inherit) {
  inherit(
    "cow",
    "elephant|african elephant|asian elephant|pachyderm|mammoth|woolly mammoth|mastodon",
    { mountAction: "Ride", animal: "elephant", w: 174, h: 114, speed: 73, color: "#8893a7" },
  );
  inherit("elephant", "baby elephant|elephant calf", {
    w: 93,
    h: 69,
    heavy: false,
    mood: "playful",
  });
  inherit("cow", "hippo|hippopotamus|pygmy hippo|rhino|rhinoceros|tapir", {
    w: 146,
    h: 85,
    floating: true,
    color: "#a1899e",
  });
  inherit("cow", "wildebeest|musk ox|waterbuck|gaur|aurochs|buffalo bull|longhorn|texas longhorn", {
    speed: 122,
    mood: "angry",
    color: "#775035",
  });
  inherit("goat", "ibex|chamois|bighorn sheep|billy goat|mountain sheep|gazelle calf", {
    mood: "shy",
    speed: 132,
  });
  // Neck height changes clearance without raising the rider above the head.
  // Saddle heights are fractions of the full body measured from its feet.
  inherit("deer", "giraffe|reticulated giraffe|masai giraffe", {
    art: "giraffe",
    w: 115,
    h: 144,
    saddleHeight: 0.54,
    pattern: "spotted",
    color: "#e6ae62",
  });
  inherit("deer", "okapi|forest giraffe", {
    art: "okapi",
    w: 124,
    h: 110,
    saddleHeight: 0.62,
    color: "#975537",
  });
  inherit("deer", "camel|bactrian camel|two humped camel|two hump camel|pack camel", {
    art: "camel",
    w: 150,
    h: 132,
    saddleHeight: 0.68,
    color: "#e6ae62",
    speed: 135,
  });
  inherit(
    "camel",
    "dromedary|dromedary camel|arabian camel|one humped camel|one hump camel|racing camel",
    {
      art: "dromedary",
      saddleHeight: 0.76,
      speed: 170,
    },
  );
  inherit("deer", "vicuna|vicuña|guanaco", {
    art: "guanaco",
    w: 106,
    h: 122,
    saddleHeight: 0.58,
    color: "#cd915a",
  });
  inherit("rabbit", "kangaroo|wallaby|joey|springbok|jerboa", {
    w: 79,
    h: 84,
    speed: 156,
    mood: "shy",
    color: "#bf8654",
  });
  inherit("mouse", "hedgehog|porcupine|echidna|tenrec|pika|vole|shrew|mole|lemming|dormouse", {
    mood: "shy",
    w: 47,
    h: 33,
    color: "#a0714f",
  });
  inherit(
    "squirrel",
    "raccoon|badger|skunk|opossum|possum|red panda|wombat|meerkat|ferret|marten|weasel|stoat|mongoose|honey badger|wolverine",
    { mood: "curious", pattern: "striped", w: 72, h: 44, color: "#817475" },
  );

  inherit(
    "bear",
    "ape|gorilla|silverback|mountain gorilla|great ape|sasquatch|bigfoot|yeti|abominable snowman",
    { animal: "ape", seeks: "produce", w: 108, h: 94, speed: 95, color: "#634949" },
  );
  inherit(
    "ape",
    "monkey|chimp|chimpanzee|macaque|baboon|orangutan|bonobo|gibbon|capuchin|lemur|gorilla baby|tamarin|marmoset",
    { mood: "playful", w: 65, h: 60, heavy: false, speed: 130, color: "#ad6949" },
  );
  inherit("ape", "sloth|tree sloth|three toed sloth|slow loris", {
    w: 61,
    h: 47,
    heavy: false,
    speed: 39,
    color: "#c6a17d",
  });

  inherit(
    "block",
    "snake|serpent|python|boa|boa constrictor|garter snake|grass snake|corn snake|anaconda|king snake|rat snake|slow worm",
    { animal: "serpent", w: 114, h: 32, speed: 83, seeks: "meat", color: "#66b348" },
  );
  inherit(
    "snake",
    "cobra|king cobra|viper|rattlesnake|rattler|asp|adder|black mamba|mamba|pit viper|sidewinder|basilisk",
    { scary: true, mood: "angry", speed: 113, color: "#69933c" },
  );
  inherit(
    "snake",
    "worm|earthworm|nightcrawler|maggot|slug|leech|caterpillar|inchworm|grub|larva|silkworm",
    { mood: "shy", w: 54, h: 16, speed: 50, color: "#e58d87" },
  );
  inherit(
    "snake",
    "lizard|gecko|iguana|skink|anole|salamander|newt|monitor lizard|bearded dragon|komodo dragon|gila monster",
    { animal: "lizard", w: 89, h: 35, mood: "curious", speed: 110, color: "#7dbd4e" },
  );
  inherit(
    "lizard",
    "chameleon|chamaeleon|chamaeleon lizard|chameleon lizard|veiled chameleon|panther chameleon|common chameleon|carpet chameleon|jewel chameleon|flap necked chameleon|senegal chameleon|jackson chameleon|jackson's chameleon|parson's chameleon|three horned chameleon|four horned chameleon|meller's chameleon|namaqua chameleon|indian chameleon|madagascar chameleon",
    {
      animal: "chameleon",
      colorChanging: true,
      speed: 51,
      color: "#84c54b",
    },
  );
  inherit(
    "chameleon",
    "pygmy chameleon|dwarf chameleon|leaf chameleon|baby chameleon|brookesia|cape dwarf chameleon|bearded pygmy chameleon|stub tailed chameleon|minute leaf chameleon|tiny leaf chameleon",
    { w: 51, h: 29, speed: 40 },
  );
  inherit(
    "anole",
    "green anole|brown anole|carolina anole|american chameleon|knight anole|jamaican anole|giant anole|anolis|tree anole",
    { colorChanging: true },
  );
  inherit("lizard", "axolotl|mexican walking fish|mudpuppy|water dragon", {
    floating: true,
    mood: "shy",
    w: 73,
    h: 39,
    speed: 76,
    color: "#fcafbc",
  });
  inherit(
    "lizard",
    "tree frog|green tree frog|toad|bullfrog|poison dart frog|tree toad|leopard frog",
    { w: 55, h: 47, floating: true, bouncy: true, mood: "shy", color: "#82c74c" },
  );
  inherit("lizard", "platypus|duck billed platypus|duckbill", {
    floating: true,
    w: 95,
    h: 43,
    color: "#965b38",
  });
  inherit(
    "block",
    "armadillo|pangolin|tortoise|box turtle|terrapin|snail|garden snail|sea snail|nautilus",
    { animal: "shell", seeks: "produce", w: 73, h: 52, speed: 52, color: "#7b9b5b" },
  );
  inherit(
    "armadillo",
    "hermit crab|crab|king crab|fiddler crab|horseshoe crab|lobster|crayfish|crawfish|shrimp|prawn|krill",
    { seeks: "fish", floating: true, w: 63, h: 43, speed: 81, color: "#da6257" },
  );
  inherit(
    "armadillo",
    "ankylosaurus|stegosaurus|triceratops|dinosaur|brontosaurus|brachiosaurus|diplodocus|sauropod|apatosaurus",
    { w: 163, h: 96, heavy: true, speed: 65, color: "#74a465" },
  );
  inherit(
    "lizard",
    "tyrannosaurus|tyrannosaurus rex|t rex|raptor|velociraptor|allosaurus|carnotaurus|spinosaurus",
    { w: 141, h: 93, scary: true, mood: "angry", speed: 149, color: "#b4603b" },
  );

  inherit(
    "block",
    "spider|tarantula|black widow|wolf spider|jumping spider|orb weaver|arachnid|scorpion|centipede|millipede|daddy longlegs",
    { animal: "spider", w: 58, h: 33, seeks: "meat", speed: 95, scary: true, color: "#534659" },
  );
  inherit(
    "spider",
    "ant|worker ant|fire ant|termite|roach|cockroach|flea|tick|mite|earwig|silverfish|cricket|grasshopper|locust|mantis|praying mantis|stick insect",
    { scary: false, mood: "hungry", w: 32, h: 18, speed: 86, color: "#a36339" },
  );
  inherit(
    "ant",
    "dung beetle|scarab|stag beetle|rhinoceros beetle|weevil|ground beetle|woodlouse|pill bug|roly poly",
    { animal: "beetle", mood: "playful", w: 44, h: 31, color: "#405565" },
  );

  inherit(
    "block",
    "robot|bot|automaton|android|droid|robot helper|companion robot|cyborg|mechanical man|mechanical friend|mech|golem|iron golem",
    { art: "robot", mood: "loyal", metal: true, speed: 109, w: 56, h: 81, color: "#9bbad5" },
  );
  inherit(
    "robot",
    "toy robot|wind up robot|clockwork robot|robot dog|robot cat|robot puppy|robot pet",
    { mood: "playful", w: 43, h: 46, speed: 135, color: "#eaa941" },
  );
  inherit("robot", "guard robot|security robot|sentry|guardian|sentinel|robot guard|watchdog", {
    mood: "angry",
    heavy: true,
    speed: 72,
    w: 78,
    h: 95,
    color: "#c76d49",
  });
  inherit(
    "robot",
    "explorer robot|rover|moon rover|mars rover|probe|space probe|robot vacuum|vacuum robot",
    { mood: "curious", w: 61, h: 42, speed: 76, color: "#c4d66d" },
  );
  inherit(
    "cloud",
    "ghost|spirit|phantom|specter|spectre|apparition|poltergeist|wraith|banshee|shade|haunt|spook",
    { art: "ghost", scary: true, mood: "loyal", w: 62, h: 75, speed: 86, color: "#efeafa" },
  );
  inherit("ghost", "fairy|faerie|pixie|sprite|sylph|angel|guardian angel|cherub|genie|djinn", {
    scary: false,
    glow: 103,
    w: 37,
    h: 48,
    speed: 104,
    color: "#ffe698",
  });
  inherit("ghost", "demon|fiend|imp|nightmare|bogeyman|boogeyman|evil spirit|shadow monster", {
    mood: "angry",
    w: 81,
    h: 93,
    color: "#a77cd1",
  });
  inherit("fabric", "mask|costume mask|masquerade mask|carnival mask|eye mask", {
    art: "mask",
    w: 70,
    h: 40,
    color: "#9256ca",
  });
  inherit("mask", "monster mask|horror mask|halloween mask|ghost mask|demon mask", {
    scary: true,
    color: "#ee6540",
  });
  inherit("ghost", "scarecrow|straw man|effigy|decoy", {
    mood: undefined,
    speed: 0,
    flying: false,
    material: "fabric",
    flammable: true,
    w: 66,
    h: 95,
    color: "#d7a641",
  });

  inherit("wolf", "werewolf|lycanthrope|dire hound|hellhound", {
    mood: "angry",
    scary: true,
    w: 114,
    h: 64,
  });
  inherit("ghost", "elf|forest elf|wood elf|goblin|gnome|gremlin|leprechaun", {
    scary: false,
    mood: "curious",
    flying: false,
    color: "#50b871",
  });
}
