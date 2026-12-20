import type { Inherit } from "./lexicon";
import type { Traits } from "./words";

export type Interest =
  | "treasure"
  | "seeds"
  | "scary creatures"
  | "bees"
  | "fish"
  | "spacecraft"
  | "sleeping creations"
  | "flowers"
  | "messes"
  | "power sources"
  | "music"
  | "books"
  | "animals"
  | "toys"
  | "people"
  | "broken creations"
  | "tools"
  | "food";
export type Costume =
  | "pirate"
  | "straw"
  | "visor"
  | "veil"
  | "helmet"
  | "wizard"
  | "cap"
  | "crown"
  | "hood"
  | "suit"
  | "hat";

export function roles(inherit: Inherit) {
  inherit(
    "coin",
    "gold coin|silver coin|gold piece|doubloon|gold doubloon|penny|nickel coin|dime|quarter|money|cash|dollar|dollar bill|banknote|currency|treasure|loot|booty|bounty|riches|hidden treasure|buried treasure|fortune|gold nugget|gold bullion|medal|gold medal|trophy|prize",
    {
      treasure: true,
      w: 33,
      h: 26,
      color: "#ffcb43",
    },
  );
  inherit(
    "diamond",
    "opal|pearl|jewel|precious stone|treasure gem|jewelry|jewellery|necklace|bracelet|brooch|earring|diamond ring|wedding ring|engagement ring|amulet|pendant|tiara|crown|royal crown|scepter|sceptre",
    {
      treasure: true,
      color: "#59dfc3",
      w: 38,
      h: 32,
    },
  );
  inherit(
    "treasure chest",
    "pirate chest|pirate treasure|chest of gold|pot of gold|money bag|coin purse|coin bag|coin pouch|gem bag|treasure bag|treasure sack|wallet|piggy bank|jewelry box|jewellery box|jewel box|cash box|treasure box|strongbox|strong box",
    {
      treasure: true,
      w: 75,
      h: 52,
      color: "#eba345",
    },
  );
  inherit(
    "book",
    "storybook|picture book|novel|comic|dictionary|encyclopedia|poetry book|spell book|spellbook|grimoire|cookbook|manual|guidebook|atlas|map book|history book|science book|library book|paperback|hardcover|notepad|sketchbook",
    {
      reading: true,
      w: 49,
      h: 32,
      color: "#e58553",
    },
  );
  inherit(
    "block",
    "person|human|man|woman|adult|kid|child|boy|girl|baby|toddler|teenager|parent|mother|father|mom|mum|dad|grandmother|grandfather|grandma|grandpa|brother|sister|friend|buddy|pal|neighbor|neighbour|villager|citizen|pedestrian|traveler|traveller|tourist|visitor|hiker|walker|passenger|companion|helper",
    {
      role: "cap",
      w: 40,
      h: 76,
      speed: 88,
      mood: "loyal",
      color: "#4ab8c2",
    },
  );
  const job = (
    words: string,
    role: Costume,
    interest: Interest,
    color: string,
    traits: Partial<Omit<Traits, "noun">> = {},
  ) => inherit("person", words, { role, interest, color, mood: undefined, ...traits });
  job(
    "pirate|pirate captain|buccaneer|corsair|privateer|swashbuckler|sea robber|sea dog|deckhand|first mate|treasure hunter|treasure seeker|prospector|gold miner|gold digger|adventurer|explorer|archaeologist|archeologist",
    "pirate",
    "treasure",
    "#b83c48",
    { floating: true, speed: 113 },
  );
  job(
    "thief|robber|burglar|bandit|pickpocket|outlaw|raider|rogue|smuggler|cat burglar|highwayman|safecracker|spy|ninja",
    "hood",
    "treasure",
    "#595374",
    { speed: 143 },
  );
  job(
    "king|queen|prince|princess|royal|royalty|emperor|empress|royal monarch|duke|duchess|baron|count|countess|lord|lady|regent|sultan|pharaoh",
    "crown",
    "treasure",
    "#955ca7",
    { speed: 59 },
  );
  job(
    "banker|cashier|accountant|merchant|trader|shopkeeper|vendor|salesperson|salesman|businessman|businesswoman|broker|millionaire|billionaire|mayor|jeweler|jeweller|collector|auctioneer",
    "suit",
    "treasure",
    "#455379",
  );
  job(
    "farmer|rancher|farmhand|farm worker|gardener|groundskeeper|landscaper|nursery worker|horticulturist|crop farmer|field worker|planter|vineyard keeper|orchard keeper|greenkeeper|agriculturist|peasant",
    "straw",
    "seeds",
    "#6aac4e",
    { spray: 127, speed: 84 },
  );
  job(
    "beekeeper|bee keeper|apiarist|honey farmer|bee farmer|entomologist|bug catcher|insect collector",
    "veil",
    "bees",
    "#ffd262",
  );
  job(
    "botanist|florist|flower seller|flower girl|naturalist|herbalist|druid|dryad|wood nymph",
    "straw",
    "flowers",
    "#ed789f",
  );
  job(
    "knight|knight in shining armor|knight in shining armour|armored knight|paladin|champion|hero|heroine|castle guardian|defender|protector|warrior|squire|swordsman|swordswoman|samurai|viking|shield maiden|gladiator|centurion|lancer|cavalier|crusader|dragon slayer|monster hunter",
    "visor",
    "scary creatures",
    "#9cb5c8",
    { metal: true, brave: true, heavy: true, speed: 107 },
  );
  job(
    "guard|royal guard|security guard|soldier|trooper|ranger|police|police officer|policeman|policewoman|cop|sheriff|deputy|detective|marshal|constable|officer|bodyguard|watchman|superhero|super hero|rescuer|lifeguard",
    "cap",
    "scary creatures",
    "#456baa",
    { brave: true, speed: 142 },
  );
  job(
    "diver|scuba diver|free diver|freediver|deep sea diver|deep diver|snorkeler|snorkeller|swimmer|oceanographer|marine biologist|underwater explorer|pearl diver|frogman",
    "helmet",
    "fish",
    "#1791bc",
    { floating: true, waterproof: true },
  );
  job(
    "sailor|fisherman|fisherwoman|fisher|angler|sea captain|captain|skipper|seafarer|mariner|boatman|surfer|sailboarder|kayaker|canoeist|rower|paddler|yachtsman",
    "cap",
    "fish",
    "#eff5eb",
    { floating: true },
  );
  job(
    "astronaut|spaceman|spacewoman|space traveler|space explorer|cosmonaut|taikonaut|moonwalker|space pilot|test pilot|pilot|aviator|flight attendant|co pilot|copilot|astronomer|astrophysicist|alien|extraterrestrial|martian",
    "helmet",
    "spacecraft",
    "#f5f1dd",
    { flying: true, speed: 78 },
  );
  job(
    "wizard|sorcerer|sorceress|magician|mage|enchanter|enchantress|illusionist|conjurer|conjuror|warlock|witch|witch doctor|alchemist|fortune teller|mystic|fairy godmother|seer|oracle|shaman|spellcaster",
    "wizard",
    "sleeping creations",
    "#845bb8",
    { noise: 112, instrument: "bell" },
  );
  job(
    "janitor|custodian|caretaker|housekeeper|maid|sanitation worker|street sweeper|chimney sweep|window washer|car washer|dishwasher|launderer|butler|house cleaner|cleaning lady|garbage collector|trash collector",
    "cap",
    "messes",
    "#64bca6",
    { cleaner: true, speed: 119 },
  );
  job(
    "electrician|electrical engineer|technician|engineer|inventor|scientist|researcher|physicist|lab assistant|professor of physics|programmer|computer scientist|roboticist|mechanical engineer",
    "suit",
    "power sources",
    "#88c3db",
  );
  job(
    "musician|singer|dancer|ballerina|ballet dancer|performer|actor|actress|composer|pianist|guitarist|drummer|violinist|trumpeter|flutist|flautist|rapper|vocalist|rock star|pop star|dj|disc jockey|band leader|bard|minstrel|jester|entertainer",
    "hat",
    "music",
    "#df659b",
    { bouncy: true },
  );
  job(
    "librarian|reader|writer|author|novelist|poet|journalist|reporter|editor|illustrator|artist|painter|scholar|student|schoolgirl|schoolboy|pupil|teacher|tutor|professor|instructor|principal|historian|philosopher|judge|lawyer|attorney|clerk|secretary",
    "suit",
    "books",
    "#718caa",
  );
  job(
    "doctor|nurse|medic|paramedic|surgeon|dentist|physician|pediatrician|paediatrician|pharmacist|therapist|counselor|counsellor|optician|hospital worker|first responder|emergency responder|ambulance driver",
    "suit",
    "people",
    "#efefdc",
  );
  job(
    "vet|veterinarian|animal trainer|zookeeper|zoo keeper|dog walker|pet sitter|sheep herder|shepherdess|animal keeper|cowboy|cowgirl|horse trainer|jockey|zoologist|wildlife photographer|park ranger",
    "hat",
    "animals",
    "#ca8857",
  );
  job(
    "clown|acrobat|gymnast|athlete|player|soccer player|football player|baseball player|basketball player|tennis player|sports coach|referee|runner|sprinter|skater|skateboarder|cyclist|gamer|toy maker|toymaker|babysitter",
    "cap",
    "toys",
    "#f58443",
    { speed: 145 },
  );
  job(
    "mechanic|handyman|handywoman|handyperson|repairman|repairwoman|repair person|repair worker|repair technician|repairer|fixer|tinkerer|tinker|maintenance worker|maintenance technician|service technician|bike mechanic|bicycle mechanic|car mechanic|auto mechanic|automotive mechanic|aircraft mechanic|diesel mechanic|motor mechanic|machinist|millwright|fitter|watchmaker|clockmaker|cobbler|shoemaker|tailor|seamstress|restorer|repair specialist|pit crew|pit crew member|maintenance engineer",
    "helmet",
    "broken creations",
    "#23a29b",
    { repairs: true, speed: 132 },
  );
  job(
    "builder|carpenter|woodworker|plumber|construction worker|mason|bricklayer|roofer|welder|blacksmith|smith|craftsman|miner|lumberjack|woodcutter|architect|sculptor|apprentice|factory worker|worker|laborer|labourer",
    "helmet",
    "tools",
    "#f4b63f",
  );
  job(
    "waiter|waitress|server|bartender|barista|butcher|grocer|food critic|customer|diner|delivery driver|delivery person|delivery man|pizza delivery man|courier|messenger|postman|mail carrier|postal worker",
    "suit",
    "food",
    "#e26948",
  );
}
