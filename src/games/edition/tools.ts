import type { Inherit } from "./lexicon";

export function workshop(inherit: Inherit) {
  inherit(
    "block",
    "saw|hand saw|wood saw|crosscut saw|rip saw|bow saw|tenon saw|coping saw|pruning saw|panel saw|back saw",
    {
      tool: "saw",
      cuts: ["wood"],
      metal: true,
      w: 86,
      h: 31,
      color: "#dd782a",
    },
  );
  inherit(
    "saw",
    "chainsaw|chain saw|power saw|circular saw|table saw|band saw|jigsaw|reciprocating saw|electric saw|buzz saw|sawmill",
    {
      w: 105,
      h: 43,
      heavy: true,
      color: "#ec4c34",
    },
  );
  inherit(
    "saw",
    "hacksaw|hack saw|metal saw|band cutter|angle grinder|grinder|plasma cutter|cutting torch|blowtorch|welding torch",
    {
      cuts: ["metal"],
      color: "#5187ba",
    },
  );
  inherit(
    "saw",
    "axe|ax|hatchet|wood axe|lumber axe|felling axe|fire axe|battle axe|hand axe|tomahawk|cleaver|adze|maul|splitting maul",
    {
      tool: "axe",
      w: 52,
      h: 87,
      color: "#cb7033",
    },
  );
  inherit(
    "axe",
    "pickaxe|pickax|pick axe|pick|mining pick|ice pick|ice axe|ice ax|mattock|rock pick|prospector pick|rock hammer",
    {
      tool: "pick",
      cuts: ["stone", "ice"],
      w: 66,
      h: 82,
    },
  );
  inherit("pickaxe", "shovel|spade|snow shovel|entrenching tool|garden spade|trowel|hoe|scoop", {
    tool: "shovel",
    cuts: ["ice"],
    w: 40,
    h: 97,
    color: "#ab693d",
  });
  inherit(
    "axe",
    "hammer|claw hammer|ball peen hammer|mallet|gavel|tack hammer|mason hammer|brick hammer|chisel|stone chisel",
    {
      tool: "hammer",
      cuts: ["glass", "ice"],
      w: 48,
      h: 70,
      color: "#eab335",
    },
  );
  inherit(
    "hammer",
    "sledgehammer|sledge hammer|jackhammer|jack hammer|pneumatic hammer|demolition hammer|battering ram|wrecking hammer",
    {
      cuts: ["glass", "ice", "stone"],
      w: 73,
      h: 103,
      heavy: true,
    },
  );
  inherit(
    "saw",
    "drill|power drill|electric drill|cordless drill|hand drill|auger|drill bit|wood drill|brace and bit|screw gun",
    {
      tool: "drill",
      cuts: ["wood", "ice"],
      w: 73,
      h: 47,
      color: "#f6ab23",
    },
  );
  inherit(
    "drill",
    "rock drill|hammer drill|impact drill|pneumatic drill|tunnel borer|boring machine|concrete drill|masonry drill|diamond drill",
    {
      cuts: ["stone", "ice"],
      w: 94,
      h: 55,
      heavy: true,
      color: "#db6842",
    },
  );
  inherit(
    "saw",
    "scissors|scissor|pair of scissors|shears|garden shears|hedge clippers|pruners|clippers|fabric scissors|sewing scissors|hair scissors|snips|secateurs",
    {
      tool: "shears",
      cuts: ["fabric"],
      w: 68,
      h: 35,
      color: "#eb4258",
    },
  );
  inherit(
    "scissors",
    "wire cutters|wire cutter|bolt cutter|bolt cutters|tin snips|metal shears|pliers|cutting pliers|nippers|cable cutters|diagonal cutters",
    {
      cuts: ["metal"],
      w: 77,
      h: 38,
      color: "#4b9adb",
    },
  );
  inherit(
    "saw",
    "knife|blade|pocket knife|utility knife|razor|razor blade|box cutter|scalpel|kitchen knife|craft knife|paring knife|bread knife|dagger|sickle|paper cutter",
    {
      tool: "blade",
      cuts: ["fabric"],
      w: 66,
      h: 18,
      color: "#83482b",
    },
  );
  inherit(
    "knife",
    "machete|sword|saber|sabre|rapier|cutlass|broadsword|longsword|katana|scythe|falchion|garden knife|brush cutter|hedge trimmer",
    {
      cuts: ["fabric", "wood"],
      w: 108,
      h: 24,
    },
  );

  inherit(
    "plank",
    // Keep structural timber at plank scale. A compound like "wooden beam"
    // wins the noun lookup before the wooden modifier can apply to "beam".
    "lumber|timber|wood beam|wooden beam|timber beam|wood plank|plank of wood|timber plank|floorboard|floor board|hardwood|softwood|plywood|particle board|chipboard|balsa wood",
    { courseSurface: true, floating: true },
  );
  inherit("plank", "driftwood|firewood|rail|pole|branch|tree branch|bough|oar|paddle", {
    w: 158,
    h: 18,
  });
  inherit("board", "gate|garden gate|wooden gate|shutter|screen", { w: 119, h: 88 });
  inherit("gate", "locker door|hut|shed|cabin|doghouse|barn", { w: 112, h: 135 });
  inherit(
    "board",
    "fence|fence panel|picket fence|garden fence|yard fence|wood fence|wooden fence|privacy fence|stockade|barricade|barrier",
    {
      courseSurface: true,
      climbPath: "face",
      art: "fence",
      color: "#d69753",
      w: 119,
      h: 88,
    },
  );
  inherit("fence", "palisade|palisade fence|stockade fence", { h: 154 });
  inherit("fence", "railing|railings|balustrade|guardrail|guard rail", { h: 56 });
  inherit("fence", "fence post|gate post|fencepost|gatepost", { w: 24, h: 118 });
  inherit(
    "fence",
    "chain link fence|chainlink fence|wire fence|wire mesh fence|mesh fence|metal fence|security fence|wire mesh|chicken wire",
    {
      art: "mesh",
      material: "metal",
      metal: true,
      flammable: false,
      color: "#93acbb",
      h: 154,
    },
  );
  inherit("ladder", "treehouse|tree house|tree fort|treetop house|tree hut|tree hideout", {
    art: "treehouse",
    entrance: "optional",
    color: "#4da659",
    w: 142,
    h: 188,
  });
  inherit(
    "box",
    "pallet|shipping pallet|wood pallet|workbench|coffin|trunk|treasure chest|cask|basket|picnic basket",
    { w: 91, h: 57 },
  );
  inherit("box", "lunchbox|lunch box|lunch bag|bento box|snack box", {
    lootContainer: "chest",
    pack: "lunch",
    color: "#4bc3b8",
  });
  inherit("basket", "picnic hamper|food hamper", {
    lootContainer: "chest",
    pack: "basket",
    color: "#d39a53",
  });
  // Empty pails are light enough to carry. Use the shared metal and wood
  // rules so a material edit changes what pulls or floats the same cargo.
  inherit(
    "steel block",
    "bucket|pail|water bucket|water pail|milk bucket|milk pail|tin pail|tin bucket",
    {
      art: "bucket",
      w: 44,
      h: 42,
      color: "#9aaec1",
      heavy: false,
      courseCargo: true,
    },
  );
  inherit(
    "table",
    "desk|writing desk|office desk|study desk|school desk|computer desk|drafting table|standing desk|teacher desk|student desk|dining table|kitchen table|dining room table|wooden table|folding table|picnic table|banquet table|trestle table|card table|pool table|billiard table|ping pong table|table tennis table|console table|countertop|kitchen counter|kitchen island|breakfast bar|vanity table|dressing table|sideboard|buffet table|altar",
  );
  inherit(
    "table",
    "coffee table|end table|side table|tea table|accent table|bedside table|night table|nightstand|night stand|stool|step stool|stepstool|footstool|foot stool|milking stool|piano stool|piano bench|bar stool|barstool|low table|folding stool",
    { w: 82, h: 46 },
  );
  inherit(
    "table",
    "bench|park bench|garden bench|wooden bench|picnic bench|pew|church pew|seat bench|outdoor bench|bus stop bench|locker room bench|weight bench|bench seat",
    { w: 170, h: 48 },
  );
  inherit(
    "table",
    "chair|seat|wooden chair|dining chair|desk chair|folding chair|kitchen chair|school chair|rocking chair|rocker|deck chair|deckchair|patio chair|lawn chair|beach chair|garden chair|office chair|swivel chair|high chair|highchair|director chair|directors chair|throne|barber chair|gaming chair|camp chair|camping chair|plastic chair|wicker chair",
    { art: "chair", w: 68, h: 86 },
  );
  inherit(
    "table",
    "bookshelf|bookcase|book shelf|book case|shelving|shelving unit|book rack|display shelf|display case|library shelf|storage rack|shoe rack|shoe shelf|wall unit",
    { art: "shelf", w: 112, h: 135 },
  );
  inherit(
    "table",
    "shelf|wall shelf|floating shelf|mantel|mantelpiece|shelf board|shelf plank|shelves",
    { w: 145, h: 16 },
  );
  inherit(
    "bookshelf",
    "cabinet|cupboard|wardrobe|dresser|closet|armoire|pantry|kitchen cabinet|medicine cabinet|storage cabinet|china cabinet|linen closet|tool cabinet|chest of drawers|bureau|hutch|credenza|tallboy|drawer unit|chiffonier",
    { art: "cabinet" },
  );
  inherit(
    "cabinet",
    "drawer|desk drawer|bedside cabinet|nightstand drawer|dresser drawer|sock drawer|kitchen drawer|cutlery drawer|storage drawer",
    { w: 82, h: 41 },
  );
  inherit(
    "bed",
    "double bed|single bed|twin bed|king bed|king size bed|queen bed|queen size bed|four poster bed|canopy bed|hospital bed|waterbed|platform bed|cot|camp bed|daybed|day bed|folding bed|rollaway bed|trundle bed|toddler bed|race car bed|hotel bed|guest bed|bedstead|sofa bed|sleeper sofa|pull out bed|murphy bed",
  );
  inherit("bed", "bunk bed|bunk beds|loft bed|raised bed|high sleeper", { h: 121 });
  inherit(
    "sofa",
    "loveseat|love seat|settee|divan|chesterfield|sectional|sectional sofa|leather sofa|leather couch|chaise|chaise longue|chaise lounge|lounge|futon|day sofa|corner sofa|sofabed|sleeper couch|pull out couch|davenport",
  );
  inherit(
    "sofa",
    "armchair|arm chair|recliner|easy chair|lounge chair|club chair|wingback chair|massage chair|reading chair|upholstered chair|comfy chair|rocking recliner|beanbag chair|bean bag chair",
    { w: 96, h: 81 },
  );
  inherit(
    "mattress",
    "air mattress|airbed|inflatable bed|foam mattress|memory foam mattress|box spring|boxspring|mattress topper|bed mattress|sleeping mat|camping mat|gym mat|gymnastics mat|landing mat|tumbling mat|floor mat|sleeping pad",
  );
  inherit(
    "stick",
    "toothpick|matchstick|twig|skewer|chopstick|pencil|paintbrush|ruler|baton|wand|baseball bat|club|handle|dowel|staff|walking stick",
    { w: 84, h: 12, lure: undefined },
  );

  inherit("stick", "broom|broomstick|broom stick|besom|straw broom", {
    art: "broom",
    mountAction: "Ride",
    w: 126,
    h: 26,
    courseSurface: true,
    lure: undefined,
    color: "#ffbd58",
  });
  inherit(
    "broom",
    "magic broom|magic broomstick|witch broom|witch broomstick|witch's broom|witch's broomstick|enchanted broom|enchanted broomstick",
    {
      flying: true,
    },
  );
  inherit(
    "block",
    "fabric|cloth|cotton|wool|linen|silk|felt|velvet|canvas|denim|leather|textile|burlap|nylon|polyester|rag|towel|napkin|handkerchief|bandana|flag|banner|sheet|blanket|quilt|duvet|curtain|tapestry|rug|carpet|tablecloth|bedsheet|sail|tarpaulin|tarp",
    {
      material: "fabric",
      flammable: true,
      w: 117,
      h: 30,
      color: "#ad7cc5",
    },
  );
  inherit(
    "cloth",
    "rope|string|thread|twine|yarn|cord|line|fishing line|shoelace|lace|ribbon|strap|belt|lasso|leash|lead rope|harness|hammock|net|fishing net|safety net|spider web|web",
    { w: 195, h: 11, color: "#e0b875" },
  );
  inherit("cloth", "stuffed animal|plush toy|sleeping bag|airbag|air bag", {
    w: 89,
    h: 49,
    bouncy: true,
    color: "#ffa7b5",
  });
  inherit(
    "mattress",
    "pillow|cushion|pillowcase|pillow case|throw pillow|body pillow|bed pillow|feather pillow|down pillow|neck pillow|travel pillow|bolster|bolster pillow|sofa cushion|seat cushion|floor cushion|throw cushion|chair cushion|couch cushion|beanbag|bean bag|pouf|pouffe|ottoman|hassock|footrest|foot rest|pet bed|dog bed|cat bed|dog cushion|knee pad|knee cushion",
    { w: 89, h: 49, color: "#ffa7b5" },
  );
  inherit(
    "cloth",
    "bag|sack|backpack|rucksack|knapsack|school bag|handbag|purse|satchel|duffel bag|tote bag|shopping bag|laundry basket|tent|canopy|awning|umbrella|parasol",
    { w: 65, h: 69 },
  );
  inherit(
    "paper",
    "cardboard|cardboard sheet|poster|newspaper|magazine|notebook|diary|journal|comic book|textbook|map|scroll|blueprint|drawing|photograph|picture|painting|ticket|receipt|stamp|playing card|paper plate|paper bag",
    { w: 54, h: 20 },
  );

  inherit(
    "stone",
    "granite|basalt|slate|sandstone|limestone|quartzite|obsidian|flint|gravel|cobblestone|concrete|cement|masonry|rubble|ore|coal|clay|shale|chalk|pumice|pebble|meteorite|fossil|cinder block|concrete block|paving stone",
    { w: 66, h: 49 },
  );
  inherit(
    "wall",
    "chimney|column|obelisk|monument|statue|sculpture|tombstone|gravestone|headstone|ruins|mountain|cliff|crag|mesa|hill|pyramid|arch|dam|levee|breakwater",
    { w: 132, h: 143, heavy: true, art: "stone", color: "#89989e" },
  );
  inherit(
    "steel block",
    "metal|steel|iron|aluminum|aluminium|copper|zinc|lead|tin|bronze|brass|nickel|silver|gold|platinum|titanium|scrap|scrap metal|sheet metal|sheet of metal|metal plate|cash register|file cabinet|filing cabinet|locker",
    { w: 76, h: 45, color: "#8796a8" },
  );
  inherit(
    "steel block",
    "wire|chain|cable|steel cable|pipe|tube|rod|rebar|girder|railroad track|railway track|crowbar|file|metal file|spike|spear|fork|spoon|ladle|rake",
    { w: 118, h: 16, heavy: false, color: "#95a8bb" },
  );
  inherit("workbench", "work bench|tool bench|repair bench", { repairs: true });
  inherit(
    "wire",
    "wrench|spanner|socket wrench|ratchet|adjustable wrench|adjustable spanner|pipe wrench|monkey wrench|torque wrench|combination wrench|crescent wrench|lug wrench|box wrench|ratchet wrench|open end wrench|open-ended wrench|open ended spanner|allen wrench|hex wrench|hex key|allen key|tire iron|tyre iron|wheel wrench|socket spanner|ring spanner|plumber's wrench|plumbers wrench|pedal wrench",
    { repairTool: "wrench", w: 74, h: 23 },
  );
  inherit(
    "wire",
    "screwdriver|screw driver|flathead screwdriver|flat head screwdriver|flat-head screwdriver|flat blade screwdriver|phillips screwdriver|crosshead screwdriver|precision screwdriver|electric screwdriver|cordless screwdriver|power screwdriver|nut driver|soldering iron|soldering gun|glue gun|hot glue gun|rivet gun|staple gun|caulking gun|seam roller|bicycle pump|bike pump",
    { repairTool: "driver", w: 73, h: 17, color: "#eb653c" },
  );
  inherit(
    "steel block",
    "toolbox|tool box|tool chest|tool kit|toolkit|tool bag|tool belt|toolbelt|repair kit|repair box|maintenance kit|mechanic kit|mechanic's kit|emergency kit|bike repair kit|bicycle repair kit|tire repair kit|tyre repair kit|patch kit|puncture repair kit|sewing kit|mending kit|soldering kit|welding kit|socket set|wrench set|screwdriver set|tools|set of tools|repair tools|spare parts|spare part|replacement parts|replacement part|repair station|maintenance station",
    { repairTool: "kit", w: 76, h: 45, color: "#e45837" },
  );
  inherit(
    "wire",
    "nail|screw|bolt|pin|needle|sewing needle|safety pin|thumbtack|pushpin|paper clip|staple|hook|fish hook|coin|washer|hinge|latch|ring|chain link",
    { w: 32, h: 12, courseCargo: true },
  );
  inherit(
    "paper clip",
    "paperclip|binder clip|bulldog clip|split pin|cotter pin|thumb tack|push pin|drawing pin|drawing tack|thumb screw|machine screw|wood screw|set screw|hex bolt|carriage bolt|eye bolt|eyebolt|u-bolt|u bolt|rivet|metal fastener|flat washer|lock washer|split washer|spring washer|key link|carabiner|snap hook|fishhook|stapler pin",
  );
  inherit(
    "washer",
    "hex nut|wing nut|wingnut|lock nut|locknut|cap nut|lug nut|wheel nut|nut and bolt|nuts and bolts",
    { w: 25, h: 22 },
  );

  inherit(
    "wire",
    "key|door key|house key|room key|hotel key|spare key|car key|ignition key|bike key|garage key|locker key|mailbox key|vault key|safe key|chest key|treasure key|cabinet key|padlock key|brass key|old key|antique key|iron key|clock key|wind-up key|windup key|key fob|keyfob",
    { keyType: "regular", w: 54, h: 24, color: "#ffbf35" },
  );
  inherit("key", "key ring|keyring|keychain|key chain|bunch of keys|set of keys|ring of keys", {
    keyRing: true,
  });
  inherit(
    "key",
    "master key|masterkey|skeleton key|passkey|pass key|universal key|magic key|golden master key",
    { keyType: "master", color: "#79eed8" },
  );
  inherit(
    "key",
    "keycard|key card|swipe card|access card|hotel key card|room card|security pass|entry card|access pass|id card|badge key",
    { keyType: "card", w: 48, h: 31, color: "#58bdf1" },
  );
  inherit(
    "steel block",
    "lock|padlock|door lock|bike lock|bicycle lock|chain lock|cable lock|luggage lock|combination lock|deadbolt|dead bolt|lockbox|lock box|safe deposit box|safety deposit box|security box",
    { hasLock: true, heavy: false, w: 48, h: 48, color: "#d99231" },
  );
  inherit(
    "safe",
    "vault|bank vault|bank safe|floor safe|wall safe|gun safe|hotel safe|money safe",
    { hasLock: true, w: 90, h: 95 },
  );
  inherit("door", "front door|back door|side door|main door|entrance door|lobby door", {
    doorway: true,
  });
  inherit(
    "gate",
    "security gate|prison gate|castle gate|castle door|house door|hotel door|entrance gate|doorway|portcullis|iron gate|jail door|cell door|security door|bank door|iron door|steel door|airlock|air lock|prison door|fortress gate|draw gate|floodgate|flood gate|sluice gate|garage door|rolling door|roller door|sliding door|sliding gate|elevator door|hangar door|toll gate|tollgate|border gate|turnpike gate|barrier gate|blast door|blast gate|safety gate|baby gate|dog gate|pet gate|farm gate|ranch gate|front gate|back gate|city gate|main gate|factory gate|wrought iron gate|metal gate|metal door|emergency exit|fire door|fire exit|fire exit door|emergency exit door|fire escape door|fire safety door|emergency door|exit door",
    {
      hasLock: true,
      doorway: true,
      pinned: true,
      metal: true,
      material: "metal",
      flammable: false,
      w: 35,
      h: 142,
    },
  );

  inherit(
    "security gate",
    "vault door|bank vault door|safe door|strongroom door|hospital door|school door|office door|station door|train station gate|police station door|subway gate|ticket gate|airport gate|shop door|store door|warehouse door|factory door|loading bay door|shop gate|school gate",
  );

  // A built-in belt stays anchored. A conveying object can still drift or fly.
  inherit(
    "block",
    "conveyor|conveyer|conveyor belt|conveyer belt|belt conveyor|roller conveyor|roller bed|conveyor system|assembly line|production line|factory belt|baggage carousel|luggage carousel|baggage claim|checkout belt|checkout counter|sorting belt|airport conveyor",
    {
      courseSurface: true,
      conveyor: 165,
      w: 275,
      h: 32,
      metal: true,
      color: "#446f87",
    },
  );
  inherit(
    "conveyor",
    "moving walkway|moving sidewalk|moving pavement|travelator|travellator|autowalk|people mover|moving path",
    {
      conveyor: 140,
      w: 394,
      h: 24,
      color: "#387e73",
    },
  );
  inherit(
    "stairs",
    "escalator|moving stairs|moving staircase|moving stairway|moving steps|electric stairs|electric staircase|powered stairs|automatic staircase",
    {
      art: "escalator",
      w: 202,
      h: 128,
      conveyor: 140,
      material: "metal",
      metal: true,
      color: "#387e73",
    },
  );
  inherit(
    "conveyor",
    "treadmill|running machine|running belt|exercise machine|walking pad|treadwheel",
    {
      conveyor: -210,
      w: 157,
      h: 26,
      color: "#c45142",
    },
  );
  inherit(
    "conveyor",
    "launch belt|speed strip|boost pad|speed pad|booster pad|accelerator|catapult belt|launch track",
    {
      conveyor: 395,
      w: 128,
      h: 22,
      color: "#cc7832",
    },
  );
}
