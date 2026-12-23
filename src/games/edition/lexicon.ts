import { brood } from "./brood.ts";
import { meals } from "./food.ts";
import { artSupplies } from "./paint.ts";

// Preserve module initialization order.

import { homonyms } from "./meanings.ts";
import type { Traits } from "./words";

// Preserve module initialization order.

import { sensors } from "./sensors.ts";
import { sight } from "./sight.ts";

// Preserve module initialization order.

import { aquatic } from "./aquatic.ts";
import { motion } from "./motion.ts";
import { roles } from "./roles.ts";
import { surfaces } from "./surfaces.ts";

// Preserve module initialization order.

import { electrical } from "./power.ts";

// Preserve module initialization order.

import { kitchen } from "./kitchen.ts";
import { music } from "./music.ts";
import { transport } from "./transport.ts";
import { wildlife } from "./wildlife.ts";

// Preserve module initialization order.

import { workshop } from "./tools.ts";

// Derive from the finished parent, including its art and physical exceptions.
// A block is a neutral rectangular body. A box or crate also inherits combustible wood.
export type Inherit = (
  parent: string,
  names: string,
  changes?: Partial<Omit<Traits, "noun">>,
) => void;
export function extendLibrary(nouns: Map<string, Traits>) {
  const inherit: Inherit = (parent, names, changes = {}) => {
    const base = nouns.get(parent);
    if (!base) throw Error(`Missing parent: ${parent}`);
    const body = { ...base, ...changes };
    for (const name of names.split("|")) {
      if (nouns.has(name)) throw Error(`Duplicate noun: ${name}`);
      nouns.set(name, body);
    }
  };

  inherit(
    "cloud",
    "smoke|smoke cloud|smoke screen|smokescreen|smog|haze|soot cloud|ash cloud|dust cloud|volcanic ash",
    { mist: true, color: "#696478" },
  );
  inherit(
    "smoke",
    "fog|fog bank|mist|sea mist|sea fog|ground fog|steam|steam cloud|vapor|vapour|water vapor|water vapour|cloud of steam",
    { color: "#bac6cf" },
  );
  inherit("eagle", "bald eagle|sea eagle|osprey|fish eagle", { w: 102, h: 48, color: "#885337" });
  inherit("eagle", "golden eagle|hawk|red tailed hawk|buzzard|kite bird", {
    speed: 130,
    color: "#b46b32",
  });
  inherit("hawk", "falcon|peregrine|peregrine falcon|kestrel|merlin", {
    w: 68,
    h: 34,
    speed: 175,
    color: "#668197",
  });
  inherit("eagle", "condor|vulture|albatross|california condor|andean condor", {
    w: 142,
    h: 55,
    speed: 68,
    color: "#544754",
  });
  inherit("owl", "snowy owl|barn owl|little owl", { w: 66, h: 54, speed: 74, color: "#fff3ce" });
  inherit("owl", "great horned owl|eagle owl", { lift: 1.3, h: 58, color: "#a16a43" });
  inherit("bird", "raven|crow|rook|magpie|jackdaw|blackbird|starling|grackle", {
    w: 67,
    h: 35,
    color: "#393345",
  });
  inherit("bird", "pigeon|carrier pigeon|homing pigeon|rock dove", {
    w: 56,
    h: 36,
    speed: 108,
    color: "#8087aa",
  });
  inherit("pigeon", "dove|white dove|mourning dove", { color: "#fffbee" });
  inherit("pigeon", "sparrow|wren|finch|swallow|swift|lark|skylark|chickadee|warbler|thrush", {
    w: 42,
    h: 26,
    color: "#ac7749",
  });
  inherit("sparrow", "robin|cardinal|redbird|woodpecker", { color: "#ef493b" });
  inherit("sparrow", "canary|goldfinch|yellowhammer", { color: "#ffda41" });
  inherit("sparrow", "bluebird|blue jay|kingfisher|jay", { color: "#308ae8" });
  inherit("sparrow", "hummingbird|sunbird", { w: 32, h: 18, speed: 156, color: "#28ba8b" });
  inherit("parrot", "macaw|toucan|cockatoo|lorikeet", { color: "#f76336" });
  inherit("parrot", "budgie|parakeet|lovebird|budgerigar|cockatiel", {
    w: 48,
    h: 29,
    color: "#88cb37",
  });
  inherit("duck", "mallard|teal|wood duck|puffin|loon|grebe|cormorant", {
    floating: true,
    color: "#378570",
  });
  inherit("mallard", "duckling|gosling|chick|baby bird|baby duck", {
    w: 39,
    h: 28,
    speed: 52,
    color: "#ffd73e",
  });
  inherit("goose", "swan|stork|pelican|white stork|heron|egret|ibis|crane bird", {
    w: 114,
    h: 54,
    floating: true,
    speed: 78,
    color: "#fff6de",
  });
  inherit("swan", "flamingo|spoonbill", { color: "#ff829f" });
  inherit("seagull", "gull|sea gull|tern|sandpiper|plover", { floating: true, color: "#becfda" });
  inherit("bee", "honeybee|honey bee|bumblebee|bumble bee|wasp|hornet|yellow jacket", {
    w: 30,
    h: 22,
    color: "#ffc632",
  });
  inherit("bee", "fly|housefly|gnat|mosquito|midge|fruit fly|flying ant", {
    w: 18,
    h: 14,
    color: "#514759",
  });
  inherit("bee", "ladybug|ladybird|lady beetle|beetle", { w: 24, h: 18, color: "#f34634" });
  inherit("bee", "dragonfly|damselfly|lacewing", { w: 46, h: 16, speed: 148, color: "#38cfcb" });
  inherit("bee", "firefly|lightning bug", { w: 22, h: 16, color: "#dbff56" });
  inherit("butterfly", "moth|monarch|monarch butterfly|luna moth", {
    w: 44,
    h: 34,
    speed: 49,
    color: "#ef9945",
  });
  inherit("bat", "fruit bat|flying fox|vampire bat", { color: "#624665" });
  inherit("dragon", "wyvern|drake|wyrm|sky dragon", { color: "#4ba75b" });
  inherit(
    "campfire",
    "camp fire|bon fire|fire pit|firepit|fire ring|fire bowl|brazier|hearth|fireplace|open fire|wood fire|log fire|signal fire|cooking fire|camping fire|blaze",
  );
  inherit("torch", "flaming torch|burning torch|tiki torch|garden torch|wall torch|hand torch");
  inherit("wyvern", "fire dragon|fire drake|phoenix|firebird", { flame: true, color: "#ef5325" });
  inherit("wyvern", "ice dragon|frost dragon|snow dragon", { cold: true });
  inherit("eagle", "griffin|gryphon|griffon|hippogriff|thunderbird", {
    mountAction: "Ride",
    w: 145,
    h: 65,
    color: "#d19143",
  });
  inherit("griffin", "roc", { w: 212, h: 90, speed: 64 });
  inherit("pegasus", "winged horse|flying horse|winged unicorn|alicorn", {
    w: 135,
    h: 64,
    color: "#ffedfa",
  });
  inherit("pterodactyl", "pterosaur|pteranodon|quetzalcoatlus", {
    w: 150,
    h: 46,
    color: "#b27b60",
  });

  inherit(
    "fish",
    "trout|rainbow trout|bass|perch|carp|catfish|cod|tilapia|snapper|mackerel|herring|haddock",
    { w: 86, h: 36, color: "#629db2" },
  );
  inherit("trout", "sardine|anchovy|minnow|guppy|smelt|sprat|baitfish|tadpole", {
    w: 35,
    h: 16,
    speed: 60,
  });
  inherit("minnow", "clownfish|clown fish|koi|koi carp|betta|tropical fish", {
    w: 54,
    h: 32,
    color: "#ff8743",
  });
  inherit("trout", "eel|moray|moray eel|electric eel|sea snake|ribbonfish", {
    w: 145,
    h: 21,
    color: "#669958",
  });
  inherit("trout", "swordfish|marlin|sailfish|barracuda|pike|gar", { w: 146, speed: 162 });
  inherit(
    "shark",
    "great white|great white shark|white shark|tiger shark|bull shark|mako|mako shark",
    { w: 160, h: 62, speed: 126, color: "#73859a" },
  );
  inherit(
    "great white shark",
    "hammerhead|hammerhead shark|great hammerhead|great hammerhead shark",
    { art: "hammerhead" },
  );
  inherit(
    "whale",
    "blue whale|humpback whale|sperm whale|fin whale|gray whale|grey whale|right whale|bowhead whale|humpback|leviathan",
    {
      w: 236,
      h: 86,
      speed: 54,
      color: "#396da8",
    },
  );
  inherit("shark", "whale shark", { w: 236, h: 86, speed: 54, color: "#396da8" });
  inherit("whale", "orca|killer whale|blackfish|orca whale", {
    art: "orca",
    h: 69,
    color: "#383541",
  });
  inherit("whale", "beluga|beluga whale|white whale", { w: 159, h: 56, color: "#ece5dd" });
  inherit("beluga", "narwhal|narwhale|narwhal whale", { art: "narwhal" });
  inherit(
    "dolphin",
    "porpoise|harbor porpoise|bottlenose dolphin|bottle nose dolphin|common dolphin|spinner dolphin|river dolphin",
    { speed: 123, color: "#688c9d" },
  );
  inherit("dolphin", "seal|sea lion|otter|sea otter", {
    mountAction: undefined,
    speed: 123,
    color: "#688c9d",
  });
  inherit("fish", "ray|stingray|sting ray|manta|manta ray|eagle ray|devil ray", {
    art: "ray",
    mountAction: "Ride",
    w: 137,
    h: 24,
    speed: 68,
    color: "#527ca3",
  });
  inherit("fish", "skate|skate fish|flounder|halibut", {
    w: 137,
    h: 24,
    speed: 68,
  });
  inherit("fish", "pufferfish|puffer fish|blowfish|sunfish", {
    w: 68,
    h: 64,
    speed: 45,
    bouncy: true,
    color: "#f5cd56",
  });

  inherit("apple", "seed|grain|birdseed|kernel|pea|lentil|pip", {
    flavor: "grain",
    grows: "plant",
    w: 10,
    h: 10,
    color: "#d9bb68",
  });
  inherit("seed", "nut|walnut|hazelnut|chestnut|almond|peanut|pecan", {
    w: 18,
    h: 18,
    color: "#ac673b",
  });
  inherit("apple", "berry|cherry|cranberry|raspberry|strawberry", {
    w: 18,
    h: 18,
    color: "#ec3b43",
  });
  inherit("berry", "blueberry|blackberry|grape|plum", { color: "#75408f" });
  inherit("apple", "peach|apricot|nectarine|mango|persimmon|tangerine", { color: "#ff9962" });
  inherit("apple", "lemon|grapefruit|pear|quince", { color: "#ffe546" });
  inherit("apple", "lime|kiwi|avocado", { color: "#98c64d" });
  inherit("melon", "watermelon|honeydew|cantaloupe", { w: 62, h: 62, color: "#53a755" });
  inherit("melon", "coconut", { w: 45, h: 45, floating: true, color: "#914729" });
  inherit("box", "parcel|package|gift|present|gift box", {
    w: 52,
    h: 42,
    material: "fabric",
    color: "#d8994e",
  });
  inherit("parcel", "letter|envelope|postcard|card|mail|note|paper|sheet of paper", {
    w: 36,
    h: 16,
    color: "#fff6de",
  });
  // Give packing materials their own handling without turning mail or
  // the gold parcel objective into contested cargo.
  inherit(
    "parcel",
    "cardboard box|carton|cardboard carton|shipping box|shipping package|shipping parcel|delivery package|delivery parcel|delivery box|packing box|moving box|shipping carton|packing carton",
    { courseCargo: true },
  );
  inherit(
    "crate",
    "supply crate|cargo|freight|shipping crate|packing crate|cargo crate|freight crate|storage crate",
    { courseSurface: true, w: 102, h: 74 },
  );
  inherit("steel block", "shipping container|cargo container|freight container", {
    courseCargo: true,
    w: 174,
    h: 72,
    color: "#b0533e",
  });
  inherit("steel block", "ingot|iron ingot|steel ingot|iron bar|gold bar|gold ingot", {
    w: 48,
    h: 22,
  });
  inherit(
    "magnet",
    "horse shoe magnet|u magnet|u-shaped magnet|bar magnet|button magnet|disc magnet|disk magnet|ring magnet|permanent magnet|fridge magnet|refrigerator magnet|rare earth magnet|rare-earth magnet|neodymium magnet|ferrite magnet|ceramic magnet|magnetite|loadstone|compass magnet",
  );
  inherit(
    "electromagnet",
    "electro magnet|electro-magnet|electric magnet|lifting magnet|scrap magnet|junkyard magnet|crane magnet|industrial magnet|magnetic crane|wrecking magnet|scrapyard magnet|scrap yard magnet|salvage magnet|hoist magnet|magnetic lifter|lifting electromagnet|junkyard crane|scrapyard crane|scrap yard crane|electromagnetic crane|magnet crane",
    { w: 74, h: 54, color: "#566dc3" },
  );
  inherit("cannonball", "ball bearing|bearing", {
    w: 28,
    h: 28,
    courseCargo: true,
    heavy: false,
    color: "#8f9bac",
  });
  inherit(
    "ball bearing",
    "steel ball|iron ball|metal ball|steelie|steel marble|metal marble|iron marble|steel bearing|roller bearing|bearing ball|ballbearing|steel ball bearing|metal ball bearing|pinball|pin ball",
    { w: 38, h: 38 },
  );
  inherit("ball bearing", "pellet|bb|shot", { w: 12, h: 12 });

  // Lures work by category, so a new breed inherits its parent's interests.
  inherit(
    "ball",
    "fetch ball|dog toy|dog ball|handball|baseball|softball|cricket ball|lacrosse ball",
    { w: 34, h: 34, color: "#ffda48" },
  );
  inherit("fetch ball", "ping pong ball|table tennis ball|golf ball|superball|super ball", {
    w: 20,
    h: 20,
    color: "#fffdee",
  });
  inherit(
    "ball",
    "hamster ball|hamster sphere|human hamster ball|zorb|zorb ball|zorbing ball|orb ball|body zorb|bubble ball|inflatable human ball",
    {
      w: 86,
      h: 86,
      bouncy: false,
      mountAction: "Ride",
      ballStyle: "shell",
      color: "#79d6d2",
    },
  );
  inherit(
    "ball",
    "spare tire|spare tyre|rubber tire|rubber tyre|car tire|car tyre|tractor tire|tractor tyre|rubber wheel|car wheel|wagon tire|wagon tyre",
    {
      w: 66,
      h: 66,
      bouncy: false,
      ballStyle: "tire",
      color: "#41485a",
    },
  );
  inherit("cannonball", "wrecking ball|demolition ball|iron ball weight|steel wrecking ball", {
    w: 78,
    h: 78,
    courseCargo: true,
    color: "#62768a",
  });
  inherit("basketball", "basket ball|streetball|street ball|netball|net ball");
  inherit(
    "soccer ball",
    "soccerball|foot ball|futsal ball|match ball|football training ball|training ball",
  );
  inherit("beach ball", "beachball|inflatable ball|inflatable beach ball");
  inherit(
    "beach ball",
    "volleyball|volley ball|beach volleyball|beach volley ball|water polo ball|water polo|waterpolo ball",
    { w: 46, h: 46, color: "#ffca35" },
  );
  inherit(
    "ball",
    "playground ball|dodgeball|dodge ball|kickball|kick ball|four square ball|foursquare ball|exercise ball|gym ball|yoga ball|balance ball|fitness ball",
    { w: 58, h: 58, color: "#e54967" },
  );
  inherit(
    "tennis ball",
    "tennisball|dog tennis ball|padel ball|paddle tennis ball|squash ball|racquetball|racketball|pickleball|pickle ball",
    { w: 27, h: 27 },
  );
  inherit(
    "ping pong ball",
    "ping-pong ball|pingpong ball|table-tennis ball|tabletennis ball|practice golf ball|wiffle ball|whiffle ball",
  );
  inherit(
    "marble",
    "billiard ball|billiards ball|pool ball|snooker ball|eight ball|eightball|8 ball|8-ball",
    { w: 31, h: 31, ballStyle: "pool", color: "#353044" },
  );
  inherit(
    "marble",
    "cue ball|cueball|carom ball|croquet ball|bocce ball|boccia ball|boule|petanque ball",
    { w: 31, h: 31, color: "#fffbee" },
  );
  inherit(
    "bowling ball",
    "bowlingball|tenpin ball|ten pin ball|ten-pin bowling ball|tenpin bowling ball",
  );
  inherit("stick", "bone|dog bone|chew toy|rawhide", {
    w: 46,
    h: 14,
    flammable: false,
    color: "#fff5ca",
  });
  inherit("apple", "tomato|radish|beet|turnip|beetroot", { flavor: "vegetable", color: "#e33d45" });
  inherit("melon", "lettuce|cabbage|head of lettuce|broccoli|vegetable|brussels sprout", {
    w: 42,
    h: 42,
    flavor: "vegetable",
    color: "#83bb46",
  });
  inherit("apple", "potato|onion|yam|sweet potato", { flavor: "vegetable", color: "#c88a47" });
  inherit("block", "carrot|baby carrot|sweet corn|corn|corn cob", {
    w: 44,
    h: 18,
    flavor: "vegetable",
    color: "#ff8832",
    lure: "produce",
  });
  inherit("carrot", "cucumber|zucchini|courgette|celery|leek|asparagus", { color: "#60ad40" });
  inherit("carrot", "banana|plantain|ear of corn", { flavor: "fruit", color: "#ffdc39" });
  inherit("box", "hay|hay bale|bale of hay|straw|alfalfa|grass", {
    w: 80,
    h: 46,
    lure: "produce",
    flavor: "grain",
    color: "#d8b240",
  });
  inherit("block", "cheese|cheddar|swiss cheese|gouda|cheese block|cheese wedge|brie", {
    w: 38,
    h: 27,
    lure: "cheese",
    color: "#ffcf47",
  });
  inherit(
    "block",
    "meat|steak|beef|pork|ham|chop|pork chop|bacon|sausage|chicken leg|drumstick|venison",
    { w: 49, h: 24, lure: "meat", color: "#d65950" },
  );
  inherit("meat", "fish fillet|sushi|fish stick|fish cake|sashimi", {
    lure: "fish",
    color: "#ff9879",
  });

  inherit(
    "block",
    "dog|hound|mutt|pooch|canine|retriever|golden retriever|labrador|labrador retriever|beagle|sheepdog|collie|border collie|spaniel|setter|pointer|shepherd|german shepherd",
    { animal: "hound", seeks: "toy", w: 82, h: 53, speed: 110, color: "#d69242" },
  );
  inherit("dog", "puppy|pup|doggy|doggie|chihuahua|pug|terrier|yorkie|pomeranian|shih tzu", {
    w: 46,
    h: 34,
    speed: 90,
  });
  inherit("dog", "dachshund|sausage dog|wiener dog|corgi|basset hound", {
    w: 75,
    h: 32,
    speed: 83,
  });
  inherit("dog", "greyhound|whippet|saluki|sighthound", {
    w: 90,
    h: 48,
    speed: 188,
    color: "#ab7455",
  });
  inherit("dog", "husky|malamute|sled dog|dalmatian|poodle|samoyed", {
    floating: true,
    color: "#f6f2e3",
  });
  inherit("dog", "great dane|mastiff|bulldog|saint bernard|newfoundland|rottweiler", {
    w: 116,
    h: 72,
    heavy: true,
    speed: 85,
  });
  inherit("dog", "wolf|wild dog|coyote|jackal|hyena|dire wolf|dingo", {
    seeks: "meat",
    color: "#858393",
    speed: 133,
  });
  inherit("wolf", "fox|red fox|vixen", { w: 68, h: 43, color: "#ed7033" });
  inherit("fox", "arctic fox|fennec fox", { color: "#fff3df" });

  inherit(
    "block",
    "cat|kitty|house cat|tabby|tabby cat|calico|calico cat|tomcat|feline|ginger cat",
    { animal: "cat", seeks: "fish", w: 62, h: 42, speed: 102, color: "#ef8a39" },
  );
  inherit("cat", "kitten|kitty cat", { w: 39, h: 31, speed: 80 });
  inherit("cat", "siamese|siamese cat|persian cat|ragdoll|persian", { color: "#fff1dc" });
  inherit("cat", "maine coon|bobcat|lynx|wildcat|caracal", { w: 83, h: 58, color: "#ad7547" });
  inherit(
    "cat",
    "tiger|bengal tiger|lion|lioness|cougar|puma|mountain lion|jaguar|leopard|snow leopard|saber toothed tiger",
    { w: 126, h: 76, speed: 135, seeks: "meat" },
  );
  inherit("tiger", "panther|black panther", { color: "#464358" });
  inherit("tiger", "cheetah", { heavy: false, speed: 222, h: 61, color: "#ffbf43" });
  inherit("block", "bear|brown bear|grizzly|grizzly bear|black bear", {
    animal: "bear",
    seeks: "fish",
    heavy: true,
    w: 138,
    h: 92,
    speed: 77,
    color: "#87543c",
  });
  inherit("bear", "polar bear", { floating: true, color: "#fffdfa" });
  inherit("bear", "panda|giant panda|panda bear|koala|koala bear", {
    seeks: "produce",
    color: "#ede5d8",
    speed: 46,
  });
  inherit("bear", "cub|bear cub|teddy bear", { heavy: false, w: 65, h: 58, bouncy: true });

  inherit("block", "rabbit|bunny|bunny rabbit|cottontail|lop|cottontail rabbit", {
    animal: "rabbit",
    seeks: "produce",
    w: 49,
    h: 49,
    bouncy: true,
    speed: 99,
    color: "#fff4dc",
  });
  inherit("rabbit", "hare|jackrabbit|snowshoe hare", {
    speed: 159,
    w: 65,
    h: 57,
    color: "#b57950",
  });
  inherit("block", "mouse|rat|field mouse|house mouse|rodent|gerbil|hamster", {
    animal: "mouse",
    seeks: "cheese",
    w: 35,
    h: 24,
    speed: 117,
    color: "#9b9093",
  });
  inherit("mouse", "squirrel|chipmunk|groundhog|marmot|guinea pig|chinchilla|gopher|prairie dog", {
    seeks: "produce",
    w: 48,
    h: 33,
    color: "#b27143",
  });
  inherit("squirrel", "beaver|capybara|muskrat|nutria", {
    w: 76,
    h: 46,
    floating: true,
    speed: 68,
  });
  inherit("block", "horse|stallion|mare|mustang|gelding|steed|zebra", {
    animal: "horse",
    mountAction: "Ride",
    seeks: "produce",
    w: 139,
    h: 88,
    speed: 153,
    color: "#b0643a",
  });
  inherit("horse", "racehorse|race horse|thoroughbred|thoroughbred horse", { speed: 195 });
  inherit("horse", "show jumper|showjumper|show jumping horse|showjumping horse", {
    riderJumpSpeed: 560,
  });
  inherit("horse", "draft horse|draught horse|workhorse|work horse|cart horse|carthorse", {
    heavy: true,
    w: 155,
    h: 100,
    speed: 112,
  });
  inherit("horse", "pony|donkey|mule|foal|colt|filly|burro", {
    w: 99,
    h: 68,
    speed: 90,
    color: "#9f8063",
  });
  inherit("horse", "deer|doe|buck|gazelle|antelope|impala|reindeer|caribou", {
    w: 112,
    h: 84,
    speed: 170,
    color: "#d39754",
  });
  inherit("horse", "unicorn|magic horse", { bouncy: true, color: "#f6bdee" });
  inherit("block", "cow|bull|ox|cattle|bison|buffalo|water buffalo|yak|moose|elk", {
    animal: "cow",
    seeks: "produce",
    heavy: true,
    w: 147,
    h: 93,
    speed: 66,
    color: "#ebe2ce",
  });
  inherit("cow", "goat|ram|sheep|ewe|calf|lamb|alpaca|llama|mountain goat", {
    heavy: false,
    w: 83,
    h: 64,
    speed: 90,
    bouncy: true,
  });
  inherit("block", "pig|hog|boar|wild boar|sow|swine|warthog", {
    animal: "pig",
    seeks: "produce",
    w: 94,
    h: 57,
    speed: 83,
    color: "#ff9d9d",
  });
  inherit("pig", "piglet|potbelly pig|baby pig", { w: 54, h: 36 });

  inherit("block", "glass|glass block|crystal|quartz|gem|gemstone|diamond", {
    material: "glass",
    fragile: true,
    color: "#99e7f2",
    w: 48,
    h: 48,
    art: "stone",
  });
  inherit(
    "glass",
    "window|windowpane|window pane|pane|pane of glass|mirror|looking glass|windshield|windscreen",
    { w: 124, h: 76 },
  );
  inherit("window", "skylight|glass sheet|sheet of glass|glass panel|solar panel", {
    w: 185,
    h: 15,
  });
  inherit("mirror", "stained glass|stained glass window", { color: "#c589f8" });
  inherit(
    "glass",
    "vase|urn|jug|pitcher|bottle|flask|beaker|decanter|wine bottle|milk bottle|thermos",
    { w: 36, h: 61 },
  );
  inherit("vase", "jar|mason jar|jam jar|fishbowl|fish bowl|bowl|pot|flower pot|flowerpot", {
    w: 54,
    h: 44,
  });
  inherit("vase", "goblet|cup|teacup|tea cup|mug|tumbler|drinking glass|wine glass", {
    w: 32,
    h: 35,
  });
  inherit("glass", "tile|plate|saucer|dish|dinner plate|china plate", {
    w: 61,
    h: 12,
    color: "#fffbea",
  });
  inherit("glass", "ruby|garnet", { color: "#f33152" });
  inherit("glass", "emerald|jade|peridot", { color: "#36d688" });
  inherit("glass", "sapphire|aquamarine|topaz", { color: "#489bee" });
  inherit("glass", "amethyst|geode", { color: "#bc6cff" });
  inherit("orb", "crystal ball|snow globe|bauble|ornament|light bulb|lightbulb", {
    material: "glass",
    fragile: true,
    color: "#baf1ff",
  });
  inherit("crystal ball", "soap bubble|bubble gum bubble", { w: 33, h: 33, floating: true });

  inherit(
    "block",
    "fan|electric fan|desk fan|table fan|box fan|cooling fan|oscillating fan|ventilator|air circulator",
    {
      art: "fan",
      courseSurface: true,
      w: 62,
      h: 62,
      metal: true,
      airflow: 1,
      color: "#59c3c2",
    },
  );
  inherit(
    "fan",
    "blower|leaf blower|air blower|air compressor|air cannon|wind cannon|jet engine|turbine|wind machine|industrial fan|exhaust fan",
    {
      w: 86,
      h: 74,
      airflow: 1.5,
      color: "#f5a643",
    },
  );
  inherit("fan", "hair dryer|blow dryer|hand dryer|portable fan|hand fan|computer fan", {
    w: 39,
    h: 39,
    airflow: 0.78,
    color: "#ef7895",
  });
  inherit("fan", "bellows|accordion bellows|fire bellows|hand pump|air pump", {
    metal: false,
    flammable: true,
    w: 70,
    h: 44,
    color: "#b66744",
  });
  inherit("fan", "air vent|vent|floor fan|floor vent|air cushion|air jet|launch fan", {
    w: 108,
    h: 32,
    outlet: "up",
    airflow: 1.25,
  });
  inherit("air vent", "ceiling fan|ceiling vent|air curtain", { outlet: "down" });
  inherit(
    "block",
    "wind|gust|gust of wind|wind gust|draft|draught|tailwind|tail wind|air current|air stream|airstream|crosswind|cross wind|jet stream|blast of air|air blast",
    {
      art: "gust",
      courseSurface: true,
      w: 28,
      h: 94,
      airflow: 1,
      color: "#d5faff",
    },
  );
  inherit("wind", "breeze|gentle breeze|sea breeze|zephyr|puff of air|breath", {
    airflow: 0.52,
    h: 69,
  });
  inherit("wind", "headwind|head wind|countercurrent", { outlet: "left" });
  inherit(
    "wind",
    "gale|windstorm|wind storm|hurricane|typhoon|squall|tempest|storm|blizzard|sandstorm|sand storm|dust storm",
    { airflow: 1.65, h: 155 },
  );
  inherit(
    "wind",
    "updraft|updraught|thermal|upwind|rising air|air spout|geyser|waterspout|whirlwind|tornado|twister|dust devil|vortex|cyclone",
    {
      w: 94,
      h: 26,
      outlet: "up",
      airflow: 1.45,
    },
  );
  inherit("blower", "wind tunnel|horizontal wind tunnel|jet blast|jet wash|jetwash", {
    w: 42,
    h: 112,
    outlet: "right",
  });
  inherit(
    "air vent",
    "vertical wind tunnel|skydiving tunnel|indoor skydiving tunnel|air column|column of air|updraft fan",
    {
      w: 144,
      h: 32,
      airflow: 1.45,
    },
  );
  inherit("updraft", "downdraft|downdraught|downburst|microburst", { outlet: "down" });

  // Mature plants share flammability and attract grazers. Only seeds can sprout.
  inherit(
    "box",
    "plant|sapling|sprout|seedling|houseplant|potted plant|fern|herb|mint|basil|parsley|sage|cilantro|coriander|thyme|rosemary|oregano|dill|aloe|succulent|ivy|shrub|bush",
    {
      art: "leaf",
      lure: "produce",
      w: 70,
      h: 68,
      color: "#69bc48",
    },
  );
  inherit(
    "plant",
    "tree|oak|oak tree|elm|elm tree|ash tree|beech|birch|birch tree|aspen|chestnut tree|hickory|sycamore|poplar|walnut tree|magnolia|olive tree|eucalyptus|acacia|baobab",
    {
      art: "tree",
      climbPath: "vertical",
      w: 130,
      h: 144,
      color: "#439953",
    },
  );
  inherit("tree", "maple|maple tree|red maple|autumn tree|sugar maple", { color: "#eb703b" });
  inherit("tree", "willow|weeping willow|willow tree|banyan|fig tree|mangrove|mangrove tree", {
    w: 176,
    h: 128,
    color: "#69ac41",
  });
  inherit(
    "tree",
    "pine|pine tree|fir|fir tree|spruce|cedar|conifer|evergreen|cypress|juniper|christmas tree",
    { art: "pine", w: 100, h: 166, color: "#16815d" },
  );
  inherit("pine", "redwood|giant sequoia|sequoia|redwood tree", { w: 128, h: 232 });
  inherit(
    "tree",
    "apple tree|pear tree|cherry tree|plum tree|peach tree|fruit tree|pomegranate tree",
    { art: "fruit", w: 119, h: 118 },
  );
  inherit(
    "fruit tree",
    "orange tree|lemon tree|lime tree|citrus tree|mango tree|banana tree|coconut tree|palm|palm tree|date palm",
    { w: 98, h: 134, color: "#84b532" },
  );
  inherit("tree", "cherry blossom|cherry blossom tree|flowering tree|dogwood", {
    color: "#ff9ac4",
  });
  inherit(
    "plant",
    "hedge|hedgerow|bramble|thicket|rose bush|blackberry bush|berry bush|tea bush|blueberry bush|boxwood",
    { w: 156, h: 65 },
  );
  inherit(
    "plant",
    "vine|creeper|grapevine|grape vine|beanstalk|bean stalk|magic beanstalk|magic bean stalk|jungle vine|hanging vine|climbing vine|climbing ivy|liana|wisteria",
    { courseSurface: true, climbPath: "vertical", art: "vine", w: 46, h: 178, color: "#87b934" },
  );
  inherit("plant", "bamboo|bamboo stalk|bamboo pole", {
    courseSurface: true,
    climbPath: "vertical",
    art: "pole",
    w: 21,
    h: 178,
    color: "#87b934",
  });
  inherit("plant", "bean plant|reed|rush|sugar cane|sugarcane|corn stalk|cornstalk", {
    w: 46,
    h: 178,
    color: "#87b934",
  });
  inherit("plant", "cactus|prickly pear|saguaro|barrel cactus|agave", {
    art: "cactus",
    w: 66,
    h: 110,
    color: "#559e69",
  });
  inherit(
    "plant",
    "flower|rose|poppy|tulip|carnation|hibiscus|amaryllis|geranium|poinsettia|camellia|petunia",
    { art: "flower", w: 61, h: 74, color: "#ed4d51" },
  );
  inherit("flower", "sunflower|dandelion|daffodil|buttercup|marigold|goldenrod", {
    h: 107,
    color: "#ffc732",
  });
  inherit("flower", "daisy|lily|orchid|snowdrop|jasmine|chamomile|gardenia|edelweiss", {
    color: "#fff7e5",
  });
  inherit("flower", "violet|lavender|lilac|iris|bluebell|hyacinth|pansy|aster|crocus|hydrangea", {
    color: "#ac74fb",
  });
  inherit("flower", "lotus|water lily|lotus flower", {
    floating: true,
    w: 102,
    h: 46,
    color: "#fa96cf",
  });
  inherit("plant", "seaweed|kelp|algae|seagrass|eelgrass|waterweed|pondweed|duckweed", {
    floating: true,
    w: 124,
    h: 42,
    color: "#349875",
  });
  inherit(
    "plant",
    "mushroom|fungus|toadstool|fly agaric|red mushroom|puffball|morel|shiitake|portobello|chanterelle|truffle",
    { art: "mushroom", bouncy: true, w: 94, h: 64, color: "#f05b38" },
  );

  inherit("seed", "sunflower seed|flower seed|sunflower kernel", { grows: "sunflower" });
  inherit("seed", "acorn|oak seed", { grows: "oak", w: 18, h: 18, color: "#ad6733" });
  inherit("seed", "pinecone|pine cone|pine nut|pine seed", {
    grows: "pine",
    w: 23,
    h: 23,
    color: "#905434",
  });
  inherit("seed", "apple seed|apple pip|fruit seed", { grows: "apple tree" });
  inherit(
    "seed",
    "bean|magic bean|bean seed|kidney bean|soybean|soy bean|green bean|lima bean|broad bean|magic seed",
    { grows: "beanstalk", w: 17, h: 17, color: "#9ad442" },
  );
  inherit("seed", "spore|mushroom spore|fungal spore", { grows: "mushroom", color: "#ee8760" });
  inherit("seed", "bulb|flower bulb|tulip bulb", { grows: "tulip", w: 19, h: 19 });
  inherit("seed", "lotus seed|water lily seed", { grows: "lotus" });
  inherit("seed", "cactus seed", { grows: "cactus" });
  inherit("seed", "bamboo seed|bamboo shoot", { grows: "bamboo" });
  inherit(
    "cloud",
    "rain|rain cloud|rainstorm|rain shower|downpour|storm cloud|monsoon|shower|drizzle|sprinkler|watering can",
    { rain: true, w: 152, color: "#62afd9" },
  );
  inherit(
    "orb",
    "water|water drop|droplet|drop of water|raindrop|rain drop|water balloon|water ball|snowmelt|dew|dewdrop|splash|fresh water|drinking water|spring water|rainwater|tap water",
    { waterDrop: true, drinkable: true, w: 36, h: 36, color: "#47bbff" },
  );
  inherit("water", "salt water|seawater|sea water|saltwater|brine", { drinkable: false });

  inherit(
    "block",
    "lamp|lantern|light|light source|light fixture|desk lamp|table lamp|bedside lamp|camping lantern|electric lantern|hurricane lamp|oil lamp|gas lamp|night light",
    {
      art: "lamp",
      w: 42,
      h: 58,
      glow: 185,
      color: "#ffdb53",
      metal: true,
    },
  );
  inherit(
    "lamp",
    "flashlight|electric torch|headlamp|headlight|torchlight|glow stick|penlight|reading light|bike light|safety light",
    { w: 26, h: 39, glow: 155 },
  );
  inherit(
    "lamp",
    "floodlight|flood light|searchlight|spotlight|stage light|studio light|beacon|signal lamp|lighthouse|street lamp|streetlight|lamp post|street light",
    { w: 64, h: 118, glow: 265 },
  );
  inherit("lamp", "candle|candlestick|tea light|taper|birthday candle|candelabra|wax candle", {
    w: 22,
    h: 49,
    metal: false,
    flame: true,
    glow: 95,
  });
  inherit("lamp", "paper lantern|chinese lantern|sky lantern|festival lantern", {
    metal: false,
    flammable: true,
    flying: true,
    color: "#f36836",
    glow: 143,
  });
  inherit(
    "orb",
    "sun|sunlight|sunshine|star|starlight|light orb|ball of light|will o the wisp|wisp|fairy light",
    { glow: 222, color: "#ffe25c", flying: true },
  );
  inherit("orb", "disco ball|mirror ball|party light", {
    pattern: "rainbow",
    glow: 145,
    metal: true,
  });
  inherit("firefly", "glowworm|glow worm|glowing insect", { glow: 105 });
  inherit("plant", "glowing moss|glow moss|bioluminescent plant", { glow: 96, color: "#a3f886" });
  inherit("mushroom", "glow mushroom|luminescent fungus", { glow: 121, color: "#40fada" });

  inherit(
    "block",
    "firefighter|fire fighter|fireman|firewoman|fire chief|fire captain|fire marshal|volunteer firefighter|fire warden|forest firefighter|smokejumper|wildland firefighter|fire brigade",
    {
      art: "firefighter",
      respondsToFire: true,
      spray: 125,
      speed: 124,
      w: 46,
      h: 76,
      color: "#ef5528",
    },
  );
  inherit("firefighter", "fire rescue robot|firefighting robot|fire bot", {
    metal: true,
    color: "#ffc040",
    w: 57,
    h: 62,
    speed: 93,
  });
  inherit(
    "truck",
    "fire truck|fire engine|ladder truck|fire apparatus|pumper truck|fire tender|water tender|rescue truck|crash tender|fire wagon",
    {
      respondsToFire: true,
      spray: 195,
      w: 154,
      h: 72,
      speed: 153,
      color: "#e93726",
    },
  );
  inherit("boat", "fire boat|rescue boat|fire tug|fire ship", {
    respondsToFire: true,
    spray: 180,
    speed: 107,
    metal: true,
    flammable: false,
    color: "#ec362d",
  });
  inherit("plane", "water bomber|fire plane|air tanker|firefighting aircraft|fire drone", {
    respondsToFire: true,
    spray: 260,
    speed: 160,
    color: "#ed5330",
  });
  inherit("helicopter", "fire helicopter|water helicopter", {
    respondsToFire: true,
    spray: 260,
    speed: 160,
    color: "#ed5330",
  });
  inherit(
    "block",
    "fire extinguisher|extinguisher|foam extinguisher|spray bottle|water sprayer|sprayer|squirt bottle|garden sprayer|mister",
    {
      art: "extinguisher",
      metal: true,
      w: 32,
      h: 55,
      spray: 117,
      color: "#ea4431",
    },
  );
  inherit(
    "extinguisher",
    "fire hydrant|hydrant|fire plug|standpipe|water pump|pump|fire pump|fire sprinkler|fire suppression system",
    { w: 53, h: 65, spray: 151 },
  );
  inherit(
    "extinguisher",
    "fire hose|hose|hosepipe|garden hose|water hose|hose reel|water cannon|water gun|squirt gun|water pistol|water blaster|pressure washer|power washer|fire monitor",
    { w: 69, h: 34, spray: 205, color: "#218dd0" },
  );
  workshop(inherit);
  wildlife(inherit);
  transport(inherit);
  music(inherit);
  kitchen(inherit);
  electrical(inherit);
  surfaces(inherit);
  roles(inherit);
  motion(inherit);
  aquatic(inherit);
  sight(inherit);
  sensors(inherit);
  homonyms(inherit);
  artSupplies(inherit);
  meals(inherit);
  brood(inherit, nouns);
  inherit(
    "kitchen knife",
    "chef's knife|chefs knife|chef knife|cook's knife|cooks knife|butcher's knife|butchers knife|butcher knife",
  );
  inherit(
    "pickaxe",
    "miner's pick|miner's pickaxe|miner pick|miners pick|prospector's pick|mountaineer's pick|climber's pick",
  );
  inherit(
    "sword",
    "knight's sword|knights sword|pirate's sword|pirates sword|samurai sword|samurai's sword",
  );
  inherit("saw", "carpenter's saw|carpenters saw|carpenter saw");
  inherit(
    "axe",
    "woodcutter's axe|woodcutters axe|lumberjack's axe|fireman's axe|firefighter's axe",
  );
  inherit(
    "cafe au lait",
    "café au lait|café latte|caffè latte|café mocha|café americano|caffè americano|café con leche|cafe con leche",
  );
  inherit("crepe", "crêpe|french crêpe|french crepe|crêpe suzette|crepe suzette");
  inherit(
    "eclair",
    "éclair|chocolate éclair|chocolate eclair|crème brûlée|creme brulee|soufflé|souffle",
  );
  inherit("t rex", "t. rex|t.rex|t. rex dinosaur|tyrannosaurus-rex");
  inherit(
    "ufo",
    "u.f.o.|u.f.o|unidentified flying craft|unidentified flying object|alien ship|alien spacecraft|alien spaceship|alien space ship|alien saucer",
  );
  inherit(
    "airship",
    "air ship|dirigible|zeppelin|rigid airship|passenger airship|helium airship|advertising blimp",
  );
  inherit("atv", "a.t.v.|a.t.v");
  inherit("bmx", "b.m.x.|b.m.x|b.m.x. bike");
  inherit(
    "saber toothed tiger",
    "sabre toothed tiger|saber tooth tiger|sabre tooth tiger|sabre toothed cat|saber toothed cat",
    { pattern: "striped" },
  );
}
