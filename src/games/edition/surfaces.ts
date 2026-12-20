import type { Inherit } from "./lexicon";
import type { Traits } from "./words";

// Bare destinations and their building aliases share one route. Preserve
// the original short pieces under explicit sign names for earlier courses.
export function addDestinations(nouns: Map<string, Traits>) {
  const signs = new Map<string, string>();
  const aliases = new Map<string, string>();
  const highRise = nouns.get("high rise")!;
  function register(color: string, height: number, icon: string, groups: string[]) {
    for (const group of groups) {
      const names = group.split("|");
      const canonical = names[0];
      const building: Traits = {
        ...highRise,
        w: 144,
        h: height,
        color,
        icon,
        concept: "building",
        defaultClimb: "stairs",
      };
      for (const name of names) {
        const prior = nouns.get(name);
        if (prior && prior.concept !== "place" && prior.concept !== "building")
          throw Error("Existing object: " + name);
        const full = prior ? name + " building" : name;
        if (!nouns.has(full)) nouns.set(full, building);
        if (prior) {
          const sign = name + " sign";
          signs.set(name, sign);
          nouns.set(sign, prior);
          aliases.set(sign, canonical);
          nouns.set(name, { ...nouns.get(full)!, concept: prior.concept });
        }
        aliases.set(full, canonical);
        aliases.set(name, canonical);
      }
    }
  }
  register("#496e9e", 152, "★", [
    "police station|police department|police headquarters|police precinct|police office|police hq|police post|cop shop",
    "sheriff's office|sheriff office|sheriff's station|sheriff station",
    "prison|penitentiary|correctional facility",
    "jail|county jail",
    "courthouse|court house",
    "town hall|townhall",
    "city hall|cityhall",
    "embassy",
    "consulate",
    "post office|postoffice|postal office",
  ]);
  register("#458781", 136, "↔", [
    "station",
    "train station|railway station|railroad station|rail station|train depot|railway depot|railroad depot|train terminal",
    "subway station|metro station|underground station|tube station",
    "tram station|streetcar station",
    "bus station|bus depot|bus terminal|coach station",
    "airport|airport terminal|air terminal",
    "ferry terminal|ferry station",
    "gas station|petrol station|service station|filling station|fuel station",
    "garage|parking garage|parking structure|car park",
    "depot",
  ]);
  register("#69aaa7", 184, "+", [
    "hospital|medical center|medical centre|general hospital|city hospital",
    "clinic|medical clinic|health clinic",
    "ambulance station|ambulance depot",
    "pharmacy|drugstore|drug store",
    "laboratory|lab|research lab",
    "veterinary clinic|animal hospital|vet clinic",
  ]);
  register("#b5754c", 156, "⌂", [
    "school|schoolhouse|school house",
    "elementary school|primary school",
    "middle school",
    "high school|secondary school",
    "preschool",
    "kindergarten",
    "daycare|day care",
    "college",
    "university|uni",
    "library|public library",
    "museum",
    "gallery|art gallery",
    "church",
    "chapel",
    "mosque",
    "temple",
    "palace",
    "theater|theatre",
    "cinema|movie theater|movie theatre",
    "gym|gymnasium",
    "stadium",
    "arena",
    "aquarium",
  ]);
  register("#b85951", 134, "▦", [
    "store|shop",
    "supermarket|grocery store|grocery shop",
    "mall|shopping mall|shopping center|shopping centre",
    "bank",
    "restaurant|restraunt|resturant",
    "cafe|coffee shop",
    "bakery",
    "deli|delicatessen",
    "barbershop|barber shop",
    "salon",
    "laundromat",
    "factory",
    "warehouse",
    "workshop",
    "brewery",
    "hangar",
    "inn",
    "motel",
    "guesthouse|guest house",
    "lodge",
    "clubhouse|club house",
    "resort",
    "headquarters",
    "office",
    "apartment",
    "condo",
    "community center|community centre",
    "convention center|convention centre",
    "shopping plaza|strip mall",
  ]);
  const landSigns = new Set<string>();
  const rock = nouns.get("mountain")!;
  function terrain(
    kind: NonNullable<Traits["landform"]>,
    names: string,
    color: string,
    w: number,
    h: number,
  ) {
    const words = names.split("|");
    for (const word of words) {
      const prior = nouns.get(word);
      if (prior?.concept) {
        landSigns.add(word);
        nouns.set(word + " sign", prior);
        aliases.set(word + " sign", words[0]);
      } else if (prior && prior.art !== "holds" && prior.surface !== "sand")
        throw Error("Existing object: " + word);
      nouns.set(word, {
        ...rock,
        ...(kind === "dune" ? { gripFactor: nouns.get("sand")!.gripFactor } : {}),
        landform: kind,
        color,
        w,
        h,
        concept: prior?.concept,
        ...(kind === "ice" ? { cold: true, material: "ice" as const } : {}),
      });
      aliases.set(word, words[0]);
    }
  }
  terrain(
    "rock",
    "mountain|mountaintop|mountain top|mountain peak|mountain summit|mountainside|mountain side|mountain face|peak|summit|mount|mountain range|alpine peak",
    "#89989e",
    132,
    143,
  );
  terrain(
    "rock",
    "cliff|bluff|precipice|escarpment|sea cliff|coastal cliff|cliff top|clifftop|cliff edge|canyon wall|gorge wall|rock bluff",
    "#a48770",
    132,
    143,
  );
  terrain(
    "rock",
    "crag|pinnacle|rock spire|stone spire|rock pinnacle|rock formation|rock column|stone pillar",
    "#89989e",
    132,
    143,
  );
  terrain(
    "rock",
    "mesa|table mountain|tableland|flat-topped mountain|plateau",
    "#c47949",
    132,
    143,
  );
  terrain("rock", "butte|sandstone butte|sandstone tower|desert spire", "#cc6943", 92, 184);
  terrain(
    "hill",
    "hill|hilltop|hill top|hillside|hill side|knoll|hillock|grassy hill|grassy knoll|foothill|mound",
    "#987452",
    132,
    143,
  );
  terrain(
    "hill",
    "ridge|ridgeline|mountain ridge|rocky ridge|ridge line|hillslope",
    "#89735b",
    160,
    105,
  );
  terrain(
    "dune",
    "dune|sand dune|sand hill|sandhill|desert dune|sand mound|sand pile|pile of sand|sand bank|sandbank",
    "#d59a54",
    154,
    94,
  );
  terrain(
    "ice",
    "glacier|glacial wall|ice wall|ice cliff|ice mountain|ice peak|ice ridge|icefall|ice formation",
    "#67bade",
    130,
    178,
  );
  terrain(
    "ice",
    "snowbank|snow bank|snowdrift|snow drift|snow mound|snow hill|snow mountain|pile of snow",
    "#a1ddec",
    136,
    96,
  );
  terrain(
    "volcano",
    "volcano|volcanic mountain|volcanic peak|volcanic cone|lava mountain|stratovolcano|shield volcano|cinder cone|volcanic island",
    "#785553",
    138,
    172,
  );
  return { signs, landSigns, aliases };
}

export type Coating = "oily" | "gluey" | "muddy";

export function surfaces(inherit: Inherit) {
  inherit(
    "ramp",
    "incline|inclined plane|access ramp|wheelchair ramp|boarding ramp|loading ramp|loading dock ramp|wood ramp|walkway ramp|sloping ramp|skate ramp|skateboard ramp|bike ramp",
  );
  inherit(
    "ramp",
    "playground slide|park slide|play slide|sliding board|slippery dip|playground chute|sliding chute",
    {
      slideRate: 340,
      gripFactor: 0.25,
      w: 192,
      h: 104,
      color: "#ed654c",
      material: "metal",
      metal: true,
      flammable: false,
    },
  );
  inherit(
    "playground slide",
    "waterslide|water slide|pool slide|swimming pool slide|water park slide|waterpark slide|flume slide|water chute|water flume",
    { slideRate: 490, gripFactor: 0, w: 224, h: 114, color: "#29badd" },
  );
  inherit("playground slide", "ice slide|snow slide|ice chute|snow chute|toboggan slide", {
    material: "ice",
    metal: false,
    cold: true,
    gripFactor: 0,
    slideRate: 450,
    color: "#81d5ff",
  });
  inherit(
    "stairs",
    "spiral staircase|spiral stairs|spiral stairway|winding stairs|winding staircase|circular staircase|helical staircase|spiral steps",
    { art: "spiral", w: 112, h: 172, color: "#5086ac" },
  );
  inherit(
    "ladder",
    "fire ladder|fire escape ladder|firefighter ladder|fireman's ladder|rescue ladder|hook ladder|chain ladder|hanging ladder|cable ladder|ship ladder|boarding ladder",
    { w: 46, h: 192, color: "#b3c9db", metal: true, material: "metal" },
  );
  // Each rider calls their own platform along the shared shaft.
  inherit(
    "ladder",
    "elevator|lift|passenger elevator|passenger lift|service elevator|service lift|vertical lift|platform lift|hydraulic lift|elevator shaft|lift shaft|paternoster|paternoster elevator|paternoster lift",
    {
      liftRate: 210,
      pinned: true,
      w: 76,
      h: 214,
      color: "#4e99ba",
      material: "metal",
      metal: true,
    },
  );
  inherit(
    "elevator",
    "freight elevator|freight lift|cargo elevator|cargo lift|industrial elevator|construction elevator|construction lift",
    {
      liftRate: 140,
      freight: true,
      w: 120,
      color: "#efa63c",
    },
  );
  inherit("elevator", "express elevator|express lift|high speed elevator|high speed lift", {
    liftRate: 330,
    h: 300,
    color: "#8d7ce6",
  });
  // All racers can share these paths. Use a plain plank for a horizontal deck.
  inherit(
    "ladder",
    "climbing rope|knotted rope|hanging rope|gym rope|rope climb|mountaineering rope|rope with knots|climbing cord|hemp rope|braided rope|climbing line",
    { art: "rope", material: "fabric", w: 16, h: 180, color: "#e0b875" },
  );
  inherit(
    "ladder",
    "cargo net|climbing net|rope net|scramble net|net ladder|rope mesh|cargo net ladder",
    { art: "net", material: "fabric", w: 104, h: 148, color: "#e6ae57" },
  );
  inherit(
    "ladder",
    "scaffolding|scaffold|scaffolding tower|scaffold tower|climbing frame|jungle gym|monkey bars|trellis|fire escape",
    { art: "scaffold", w: 115, h: 152, material: "metal", metal: true, color: "#aabac7" },
  );
  inherit(
    "ladder",
    "fire pole|fireman's pole|fireman pole|firefighter pole|flagpole|flag pole|climbing pole|metal pole|mast|ship mast",
    { art: "pole", material: "metal", metal: true, w: 16, h: 178, color: "#91b5c7" },
  );
  inherit(
    "wall",
    "climbing wall|rock wall|rock climbing wall|climbing tower|bouldering wall|cliff face|rock face|cliffside|rocky cliff|climbing rock",
    { courseSurface: true, climbPath: "face", art: "holds", w: 112, h: 159, color: "#8697aa" },
  );
  // Use the same continuous face from either side and the same solid roof
  // as a climbing wall. Descendants change the route height and width.
  inherit(
    "climbing wall",
    "brick wall|garden wall|retaining wall|city wall|boundary wall|masonry wall|brickwork",
    {
      art: "masonry",
      entrance: "optional",
      w: 120,
      h: 108,
      color: "#b76149",
    },
  );
  inherit(
    "brick wall",
    "castle wall|rampart|ramparts|battlement|battlements|fort wall|fortification",
    {
      w: 166,
      h: 134,
      color: "#8094ab",
    },
  );
  inherit(
    "castle wall",
    "fort|castle|fortress|keep|castle keep|citadel|stronghold|medieval castle|stone castle",
    {
      art: "keep",
      w: 160,
      h: 164,
      heavy: true,
    },
  );
  inherit("castle", "gatehouse|gate house|castle gatehouse|fortified gatehouse", {
    entrance: "gate",
    w: 118,
    h: 168,
  });
  inherit(
    "castle",
    "turret|castle turret|castle tower|watchtower|watch tower|lookout tower|guard tower|defense tower|defence tower",
    {
      w: 82,
      h: 212,
    },
  );
  inherit("castle tower", "clock tower|clocktower|town clock tower", {
    art: "clockTower",
    w: 92,
    h: 232,
    color: "#bc7544",
  });
  inherit(
    "climbing wall",
    "high rise|highrise|high rise building|tower block|apartment building|apartment block|apartment tower|office building|office block|office tower|condominium|hotel",
    {
      art: "highrise",
      entrance: "optional",
      w: 128,
      h: 188,
      color: "#5487ad",
    },
  );
  inherit(
    "high rise",
    "fire station|firehouse|fire house|fire department|fire hall|firehall|fire brigade station|fire and rescue station|fire service station|fire engine house|fire depot|fire brigade headquarters|fire department headquarters",
    { art: "fireStation", defaultClimb: "fire pole", w: 142, h: 164, color: "#c84938" },
  );
  inherit(
    "watchtower",
    "fire tower|fire lookout|fire lookout tower|fire watch tower|fire watchtower|forest fire lookout|forest fire tower|forest lookout tower|fire observation tower",
    { defaultClimb: "fire ladder", color: "#a36644" },
  );
  inherit(
    "stairs",
    "fire stairs|fire stairway|fire staircase|fire escape stairs|fire escape steps|fire escape staircase|escape stairs|emergency stairs|emergency staircase|emergency stairway",
    { material: "metal", metal: true, color: "#7894ac" },
  );
  inherit("high rise", "skyscraper|sky scraper|skyrise|sky rise|high rise tower", {
    w: 104,
    h: 276,
    color: "#447596",
  });
  // Anchored scenery has no owner. Thin decks use each runner's own
  // drop-through mask. A thick pier or causeway blocks ascent from below.
  inherit(
    "plank",
    "boardwalk|board walk|wooden walkway|wooden footbridge|timber bridge|plank bridge|wooden bridge|wood bridge|covered bridge|trestle bridge|railway bridge|railroad bridge",
    {
      courseSurface: true,
      w: 370,
      h: 16,
      pinned: true,
      color: "#c77f43",
    },
  );
  inherit(
    "boardwalk",
    "gangplank|gang plank|gangway|boarding plank|scaffold plank|scaffolding plank|runway plank|wooden platform|treetop platform|tree platform|observation deck|deck|patio deck|balcony|porch|veranda",
    { w: 151, h: 14, color: "#db9956" },
  );
  inherit(
    "boardwalk",
    "dock|jetty|landing stage|boat dock|boat landing|fishing dock|fishing pier|pontoon bridge|pontoon dock|pier|wharf|quay",
    { w: 190, h: 46, color: "#915731" },
  );
  inherit(
    "boardwalk",
    "zip line|zipline|zip wire|zipwire|zip-line|zip-wire|aerial runway|aerial rope slide|canopy zip line|canopy zipline|playground zip line|playground zipline|flying fox zip line",
    {
      climbPath: "cable",
      cableRate: 320,
      pinned: true,
      w: 400,
      h: 12,
      color: "#ffbc40",
      material: "metal",
      metal: true,
      flammable: false,
    },
  );
  inherit(
    "boardwalk",
    "balance beam|gymnastics beam|gymnastic beam|tightrope|tight rope|slackline|slack line|rope bridge|rope walkway|high wire|highwire",
    { w: 224, h: 10, color: "#e2b469" },
  );
  inherit(
    "boardwalk",
    "catwalk|cat walk|skywalk|sky walk|skybridge|sky bridge|metal walkway|metal platform|steel platform|steel bridge|iron bridge|grating|metal grating|service platform|pedestrian bridge|pedestrian overpass|overpass|viaduct",
    { w: 280, h: 16, material: "metal", metal: true, flammable: false, color: "#6f8dad" },
  );
  inherit(
    "boardwalk",
    "stepping stone|steppingstone|stone step|step stone|step|stair|stair tread|curb|kerb|ledge|rock ledge|foothold|paver|flagstone|cobble|floor tile|stone tile",
    { w: 64, h: 16, material: "stone", heavy: true, flammable: false, color: "#968d92" },
  );
  inherit(
    "stepping stone",
    "stone slab|slab|stone platform|stone ledge|rock shelf|outcrop|outcropping|cliff ledge|window ledge|windowsill|window sill|sill|sidewalk|pavement|concrete slab|concrete platform|landing|stair landing",
    { w: 132, h: 26, color: "#938b78" },
  );
  inherit(
    "stepping stone",
    "causeway|stone bridge|stone arch bridge|concrete bridge|road bridge|land bridge|aqueduct|embankment|sea wall|seawall",
    { w: 316, h: 56, color: "#807981" },
  );
  inherit(
    "stepping stone",
    "pedestal|plinth|stone pedestal|column base|podium|starting block|starting blocks|starting platform|jumping block|bollard|mooring post",
    { w: 56, h: 66, color: "#64647d" },
  );
  inherit(
    "stepping stone",
    "road|roadway|street|highway|freeway|motorway|expressway|asphalt|asphalt road|tarmac|runway|landing strip|driveway|boulevard|avenue|lane|bike lane|cycle path|bike path|track|race track|racetrack|raceway|running track|drag strip|speedway|go kart track|go-kart track|race course|racecourse|straightaway",
    { w: 370, color: "#687286" },
  );
  inherit(
    "road",
    "path|footpath|foot path|trail|hiking trail|nature trail|bridle path|bridleway|dirt road|dirt path|dirt track|gravel road|gravel path|gravel track|country road|forest path|garden path|towpath|tow path|cart track|cart path|dust trail",
    { color: "#ca9e69", gripFactor: 1.4 },
  );
  inherit(
    "path",
    "mudflat|mud flat|mud flats|mud track|mud road|mud path|mud trail|swamp|marsh|marshland|bog|peat bog|mire|quagmire|wetland|wetlands|salt marsh|bayou",
    { initialCoating: "muddy", color: "#a57948" },
  );
  inherit(
    "mudflat",
    "mud patch|patch of mud|mud pit|mud hole|mudhole|mud pool|mud wallow|wallow|mud trap|sand trap|quicksand pit",
    { w: 132 },
  );
  inherit(
    "road",
    "oil patch|patch of oil|oil trap|oil strip|grease spot|grease patch|skid pad|skidpad|skid pan|skidpan",
    { w: 152, initialCoating: "oily", color: "#817594" },
  );
  inherit(
    "road",
    "grip mat|grip pad|anti slip mat|anti-slip mat|non slip mat|non-slip mat|nonslip mat|non skid mat|anti skid mat|glue pad|glue strip|glue trap",
    { w: 122, initialCoating: "gluey", color: "#87964f" },
  );
  inherit(
    "boardwalk",
    "ice bridge|frozen bridge|ice rink|skating rink|ice skating rink|ice track|ice road|ice runway|ice path|ice shelf|sheet of ice|ice sheet|ice platform",
    { w: 288, h: 16, material: "ice", cold: true, flammable: false, color: "#81d5ff" },
  );
  inherit(
    "ice bridge",
    "ice slab|ice patch|patch of ice|black ice|ice step|frozen puddle|frozen platform",
    { w: 98, h: 19 },
  );
  // A floe is loose ice. Retain the slab's slick surface and dimensions
  // while letting the same current and weight rules act on it as other cargo.
  inherit("ice slab", "ice floe|floe|ice raft|ice pan", {
    pinned: false,
    courseCargo: true,
    floating: true,
  });
  inherit("ice floe", "drift ice|pack ice", { w: 196 });
  inherit(
    "boardwalk",
    "spring deck|spring platform|bounce platform|bounce deck|rebound platform|trampoline platform|trampoline bed|jump platform|springboard platform|jumping platform|rebound mat|vaulting board|vault board|vaulting springboard",
    {
      w: 99,
      h: 21,
      material: undefined,
      flammable: false,
      bouncy: true,
      launchSpeed: 570,
      color: "#f66184",
    },
  );

  inherit(
    "block",
    "oil|oil slick|oil spill|oil drop|drop of oil|puddle of oil|motor oil|machine oil|engine oil|crude oil|petroleum|lubricant|lubricating oil|grease|axle grease|lard|butter pat|wax|paraffin",
    {
      surface: "spill",
      applies: "oily",
      w: 48,
      h: 21,
      color: "#574257",
      floating: true,
      flammable: true,
    },
  );
  inherit(
    "oil",
    "mud|mud puddle|mud pie|mud ball|mud bath|mudslide|muck|sludge|slurry|silt|loam|peat|compost|topsoil|soil|potting soil|potting mix|earth|dirt|clod|dirt clod|swamp mud|quicksand",
    {
      applies: "muddy",
      floating: false,
      flammable: false,
      color: "#995d39",
      heavy: true,
    },
  );
  inherit(
    "oil",
    "glue|glue stick|bottle of glue|school glue|craft glue|wood glue|super glue|superglue|hot glue|adhesive|sticky tape|tape|duct tape|packing tape|masking tape|double sided tape|electrical tape|insulating tape|repair tape|fabric tape|gaffer tape|gaffers tape|clear tape|cellophane tape|roll of tape|roll of duct tape|epoxy|epoxy glue|rubber cement|contact cement|model glue|fabric glue|tile adhesive|sealant|caulk|silicone sealant",
    { repairs: true, applies: "gluey", flammable: false, color: "#b4e457" },
  );
  inherit(
    "oil",
    "paste|resin|tree sap|sap|gum|bubble gum|chewing gum|tar|pitch|molasses drop|slime|goo|goop|gunk|putty|flypaper",
    {
      applies: "gluey",
      flammable: false,
      color: "#b4e457",
    },
  );
  inherit(
    "block",
    "sponge|kitchen sponge|bath sponge|wash sponge|scrub sponge|sea sponge|loofah|scouring pad|scrubber|scrub pad|scrub brush|cleaning brush|dish brush|eraser|rubber eraser|squeegee|mop|dust mop|dustpan|duster|feather duster|vacuum cleaner|vacuum|cleaner|floor cleaner|carpet cleaner|washcloth|dishcloth|cleaning cloth|microfiber cloth|paper towel|wet wipe|wipe|tissue|wash mitt",
    {
      surface: "sponge",
      cleaner: true,
      w: 49,
      h: 28,
      floating: true,
      color: "#ffda54",
    },
  );
  inherit(
    "sponge",
    "soap|soap bar|bar of soap|hand soap|dish soap|liquid soap|soap suds|suds|foam|shampoo|conditioner|detergent|dish detergent|laundry detergent|washing powder|washing up liquid|body wash|hand wash|bubble bath|cleaning spray|window cleaner|glass cleaner|polish|degreaser|toothpaste",
    {
      surface: "soap",
      color: "#8de4ea",
      gripFactor: 0,
    },
  );
  inherit(
    "block",
    "sand|sand pile|pile of sand|beach sand|sandbank|dune|sand dune|sandbox|sandpit|sand castle|sandcastle|sandbag|sand bag|bag of sand|grit|dust|sawdust|wood chips|wood shavings|mulch|ash|ashes|powder|sandpaper|emery board|grip tape|traction mat|door mat|doormat",
    {
      surface: "sand",
      w: 90,
      h: 30,
      heavy: true,
      gripFactor: 2.5,
      color: "#eac277",
    },
  );
  inherit(
    "block",
    "rubber|natural rubber|silicone|latex|rubber block|rubber sheet|rubber pad|rubber mat|rubber band|elastic band|bungee|bungee cord|shock absorber|foam block|foam pad|foam mat|crash mat|exercise mat|yoga mat|inflatable mattress|air bed|water bed",
    {
      w: 111,
      h: 26,
      bouncy: true,
      waterproof: true,
      floating: true,
      gripFactor: 2.4,
      color: "#587898",
    },
  );
  inherit(
    "duck",
    "rubber duck|rubber ducky|rubber duckie|bath duck|toy duck|plastic duck|bath toy|squeaky duck|inflatable duck|duck float",
    {
      w: 53,
      h: 39,
      speed: 0,
      lift: 0,
      flying: false,
      bouncy: true,
      floating: true,
      waterproof: true,
      lure: "toy",
      color: "#ffdb36",
    },
  );
}
