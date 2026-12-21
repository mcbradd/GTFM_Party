import type { Inherit } from "./lexicon";

export function transport(inherit: Inherit) {
  inherit(
    "balloon",
    "helium balloon|helium filled balloon|helium-filled balloon|party balloon|birthday balloon|balloon bouquet|bunch of balloons|bundle of balloons|balloon bunch|balloon cluster|balloon animal|balloon dog|toy balloon|rubber balloon|latex balloon|foil balloon|mylar balloon|heart balloon|heart shaped balloon|star balloon|festive balloon|celebration balloon|confetti balloon|gas balloon|weather balloon|meteorological balloon|research balloon|sounding balloon|spy balloon|high altitude balloon|balloon ride|floating balloon|balloon on a string",
  );
  inherit(
    "hot air balloon",
    "hot-air balloon|hotair balloon|hot air baloon|balloon basket|passenger balloon|observation balloon|thermal balloon|air balloon|montgolfier|montgolfière",
  );
  inherit(
    "block",
    "parachute|chute|parachute canopy|reserve parachute|cargo chute|cargo parachute|rescue parachute|drag chute|drogue|drogue chute|round parachute|supply parachute|airdrop|supply drop",
    {
      canopy: "chute",
      w: 126,
      h: 52,
      material: "fabric",
      flammable: true,
      lift: 1.05,
      color: "#ee5747",
    },
  );
  inherit(
    "parachute",
    "paraglider|parasail|parafoil|ram air parachute|steerable parachute|speed wing|powered paraglider",
    {
      speed: 88,
      color: "#6ccf82",
    },
  );
  inherit(
    "paraglider",
    "glider|hang glider|sailplane|hangglider|delta wing|flying wing|wingsuit|wing suit|ultralight|microlight|kite|box kite|stunt kite|power kite",
    {
      canopy: "wing",
      w: 148,
      h: 42,
      speed: 132,
      color: "#ffbd3e",
    },
  );
  inherit(
    "glider",
    "paper plane|paper airplane|paper aeroplane|paper glider|model glider|toy glider|paper dart|origami airplane",
    {
      w: 78,
      h: 26,
      speed: 108,
      lift: 0.2,
      color: "#fff2d8",
    },
  );
  inherit(
    "parachute",
    "parachute pack|parachute backpack|parachute bag|parachute rig|parachute harness|emergency parachute|safety parachute|tandem parachute|sport parachute|military parachute|drogue parachute|recovery parachute|ram air canopy|parachutes|drag parachute|braking parachute|pilot chute|bailout parachute|parachute silk|parachute cloth|air chute",
  );
  inherit(
    "glider",
    "hang-glider|hang gliding wing|gliding suit|gliding wing|bat suit|squirrel suit|sail wing|kite wing|delta kite|diamond kite|dragon kite|sled kite|butterfly kite|fighter kite|foil kite|traction kite|kite sail|kiteboard|kite board|paper kite|toy kite|wind glider|sail plane|soaring plane",
  );
  inherit("parachute", "skydiver|paratrooper|parachutist|parachuter|base jumper|paraglider pilot", {
    canopy: "jumper",
    h: 84,
    w: 86,
    speed: 30,
    lift: 0,
    color: "#69afff",
  });
  inherit(
    "parachute",
    "beach umbrella|patio umbrella|garden parasol|sun umbrella|rain umbrella|golf umbrella|sunshade|brolly|bumbershoot|sun parasol|beach parasol|patio parasol|paper parasol|paper umbrella|oil paper umbrella|cocktail umbrella|folding umbrella|travel umbrella|pocket umbrella|compact umbrella|market umbrella|garden umbrella|clear umbrella|rain parasol|sun shade",
    {
      canopy: "umbrella",
      w: 90,
      h: 58,
      lift: 0,
      color: "#ff7da5",
    },
  );

  inherit(
    "car",
    "automobile|auto|sedan|saloon|compact|compact car|hatchback|coupe|convertible|station wagon|estate car|family car|minivan|van|suv|sport utility vehicle|roadster|crossover|rental car|electric car|hybrid car",
    { w: 145, h: 59 },
  );
  inherit("auto", "vehicle|jeep|off roader|offroader");
  inherit("auto", "duck boat|duck car|amphibian vehicle", { floating: true, swimming: true });
  inherit("auto", "self driving car|driverless car", { waitForDriver: false });
  inherit("auto", "taxi|taxicab|cab|yellow cab|taxi cab|courtesy car|shuttle|airport shuttle", {
    color: "#ffcf43",
    pattern: "checked",
  });
  inherit(
    "auto",
    "police car|patrol car|cop car|police cruiser|squad car|police van|ambulance|paramedic van|emergency vehicle",
    { color: "#437bbc", speed: 168, glow: 79 },
  );
  inherit(
    "auto",
    "race car|racing car|sports car|supercar|rally car|stock car|formula car|dragster|hot rod|racer|speedster|go kart|kart|buggy|dune buggy",
    { w: 128, h: 43, speed: 222, color: "#ef4931" },
  );
  inherit(
    "race car",
    "racecar|racing kart|go-kart|go kart racer|drift car|touring car|drag racer|stockcar|track car|formula one car|rallycross car|muscle car|sprint car|hypercar",
  );
  inherit("auto", "limousine|limo|stretch limo|hearse|luxury car|classic car|vintage car", {
    w: 206,
    h: 60,
    color: "#4b485c",
    speed: 88,
  });
  inherit(
    "auto",
    "toy car|model car|remote control car|rc car|miniature car|bumper car|soapbox car|soapbox racer|golf cart|golf buggy",
    { w: 77, h: 35, speed: 126, bouncy: true, color: "#27afae" },
  );
  inherit(
    "truck",
    "pickup|pickup truck|pick up truck|lorry|delivery truck|moving van|delivery van|moving truck|cargo truck|freight truck|cargo van|freight van|flatbed|flatbed truck|mail truck|postal truck|ice cream truck|food truck|tow truck|garbage truck|trash truck|dump truck|tanker truck|cement mixer|concrete mixer|tractor trailer|semi|semi truck|big rig|moving lorry|box truck",
    { w: 187, h: 81, heavy: true, speed: 96 },
  );
  inherit(
    "truck",
    "monster truck|monster car|off road vehicle|four wheeler|quad bike|atv|all terrain vehicle|off road truck",
    { w: 155, h: 92, bouncy: true, speed: 120, color: "#76ba4c" },
  );
  inherit(
    "bus",
    "school bus|city bus|double decker|double decker bus|tour bus|coach|motor coach|trolleybus|minibus|shuttle bus|party bus|camper|camper van|camping van|motorhome|recreational vehicle|rv|caravan|trailer",
    { w: 205, h: 86, speed: 82, color: "#fac94b" },
  );
  inherit(
    "train",
    "locomotive|steam engine|steam train|railroad car|railway car|boxcar|caboose|freight train|passenger train|trolley|streetcar|tram|tramcar|cable car|subway|subway train|metro|monorail|light rail|minecart|mine cart|mine car|handcar",
    { w: 193, h: 66, heavy: true, color: "#477e94" },
  );
  inherit("train", "bullet train|express train|high speed train|maglev|maglev train", {
    w: 236,
    h: 60,
    speed: 243,
    color: "#d9eeee",
  });
  inherit(
    "truck",
    "tractor|farm tractor|combine|combine harvester|harvester|thresher|lawn mower|riding mower|plow|snowplow|snow plow|snow blower|forklift|forklift truck|crane|mobile crane|tractor loader",
    { art: "tractor", w: 145, h: 91, heavy: true, speed: 69, color: "#79bd42" },
  );
  inherit(
    "tractor",
    "bulldozer|dozer|front loader|loader|backhoe|excavator|digger|earthmover|steamroller|road roller|grader|skid steer|tracked vehicle|crawler|tank",
    { w: 176, h: 89, speed: 63, color: "#f9b23c" },
  );

  inherit(
    "block",
    "bicycle|bike|cycle|push bike|mountain bike|road bike|racing bike|bmx|bmx bike|tricycle|trike|tandem|tandem bicycle|electric bike|e bike|recumbent bicycle|unicycle|penny farthing|motorbike|motorcycle|moped|scooter|motor scooter|electric scooter|kick scooter|dirt bike|chopper|motorized bicycle",
    {
      wheels: true,
      art: "bike",
      nounFamily: "bike",
      waitForDriver: true,
      w: 108,
      h: 62,
      metal: true,
      speed: 126,
      color: "#f34b38",
    },
  );
  inherit(
    "bike",
    "wheelchair|power chair|electric wheelchair|mobility scooter|baby carriage|stroller|pram|pushchair|baby buggy",
    { nounFamily: undefined, w: 81, h: 64, speed: 63, color: "#538dc8" },
  );
  inherit(
    "bike",
    "wheel barrow|shopping cart|shopping trolley|cart|hand cart|pushcart|hand truck|dolly|luggage cart|baggage cart|garden cart|rickshaw|chariot|wagon|red wagon|carriage|coach carriage|horse cart|covered wagon",
    {
      art: "cart",
      nounFamily: undefined,
      w: 117,
      h: 62,
      speed: 74,
      color: "#dc6042",
    },
  );
  inherit(
    "bike",
    "cargo bike|cargo bicycle|freight bicycle|folding bike|folding bicycle|road bicycle|mountain bicycle|cruiser bike|touring bike|balance bike|ten speed|e-bike|ebike|e scooter|e-scooter|motor bike|motor cycle|trail bike|motor trike|motorized tricycle|delivery bike|delivery bicycle",
  );
  inherit(
    "cart",
    "wheelbarrow|grocery cart|shopping buggy|parcel cart|platform trolley|push cart|utility cart|handcart|rail cart|railcar|rail car|flat cart|hospital trolley|tea trolley|serving cart|food cart|hot dog cart|ice cream cart|baggage trolley|airport trolley|luggage trolley|prison wagon|horse drawn carriage|stagecoach|stage coach|buggy cart",
  );
  inherit("cart", "hay wagon|ox cart|farm wagon|wood cart", {
    material: "wood",
    metal: false,
    flammable: true,
    color: "#ac7043",
  });
  inherit(
    "skateboard",
    "skate board|street skateboard|cruiser board|cruiser skateboard|trick skateboard",
  );
  inherit("skateboard", "electric skateboard|electric skate board|motorized skateboard", {
    speed: 195,
    metal: true,
  });
  inherit(
    "skateboard",
    "longboard|caster board|waveboard|wave board|mountain board|mountainboard",
    { w: 84, h: 18, speed: 140 },
  );
  inherit("longboard", "electric longboard", { speed: 195, metal: true });
  inherit("skateboard", "penny board", { w: 54, speed: 140 });
  inherit(
    "skateboard",
    "roller skate|roller skates|inline skate|inline skates|roller blades|rollerblade|skates",
    { art: "skates", w: 48, h: 20, speed: 140 },
  );
  inherit("plank", "caster|casters", { wheels: true, w: 84, h: 22, speed: 140 });
  inherit("plank", "skateboard deck", { w: 142, h: 17, speed: 72, color: "#b86342" });
  // Blades and runners steer on ice. The motor adds propulsion to a snowmobile.
  inherit(
    "plank",
    "sled|sledge|sleigh|toboggan|bobsled|bobsleigh|luge|dog sled|snow sled|ice sled",
    {
      art: "sled",
      mountAction: "Ride",
      w: 118,
      h: 28,
      gripFactor: 0.18,
      iceGrip: 0.1,
      color: "#bd4e32",
    },
  );
  inherit("sled", "snowboard|snow board|splitboard|split board", {
    art: "snowboard",
    w: 98,
    h: 14,
    riderJumpSpeed: 390,
    iceGrip: 0.16,
    color: "#48bbab",
  });
  inherit(
    "snowboard",
    "ski|skis|snow skis|downhill skis|cross country skis|alpine skis|jump skis",
    {
      art: "ski",
      w: 124,
      h: 14,
      color: "#f2ae32",
    },
  );
  inherit(
    "snowboard",
    "ice skate|ice skates|figure skate|figure skates|hockey skates|speed skates|ice skating boots",
    {
      art: "iceSkates",
      w: 44,
      h: 22,
      iceGrip: 0.24,
      color: "#62a4ed",
      metal: true,
    },
  );
  inherit("sled", "snowmobile|snow mobile|snow machine|motor sled|motorized sled|snow scooter", {
    art: "snowmobile",
    mountAction: "Drive",
    w: 124,
    h: 54,
    metal: true,
    material: "metal",
    speed: 175,
    iceGrip: 0.22,
    gripFactor: 0.6,
    color: "#e04c3b",
  });

  // Piloted spacecraft share flight controls. Loose engines, models and
  // fireworks retain the rocket pickup's single boost.
  inherit(
    "plane",
    "spacecraft|space craft|spaceship|space ship|rocketship|rocket ship|starship|star ship|space transport|space vehicle|space rocket|moon rocket|space cruiser|star cruiser|space freighter",
    { art: "shuttle", rocketMotor: true, w: 132, h: 48, color: "#e6edf6" },
  );
  inherit(
    "spacecraft",
    "space shuttle|orbital shuttle|shuttlecraft|shuttle craft|orbiter|spaceplane|space plane|rocket plane|launch vehicle",
    { w: 154, h: 54, color: "#f7bd64" },
  );
  inherit("spacecraft", "interceptor|space fighter|star fighter|starfighter|space fighter jet", {
    w: 112,
    h: 42,
    color: "#72c5f2",
  });
  inherit(
    "spacecraft",
    "space capsule|space pod|lunar module|lunar lander|moon lander|lander|escape pod",
    { w: 86, h: 54, color: "#f2a676" },
  );
  inherit(
    "rocket",
    "satellite|artificial satellite|space station|rocket booster|booster rocket|booster|rocket engine|thruster|jet thruster|turbofan|afterburner|ion engine|warp drive|model rocket|bottle rocket|skyrocket|firework|fireworks|roman candle|flare|signal flare",
    {
      thrust: 278,
      speed: 0,
      color: "#e96646",
    },
  );
  inherit(
    "jetpack",
    "jet belt|rocket pack|rocket backpack|jet backpack|jetpack suit|rocket belt|jump pack|jump jets|jump jet|boost pack|booster pack|propulsion pack|flight pack|flight suit|thruster pack|jet suit|rocket suit|rocketpack|jetbelt|jumpjet|jet propulsion pack|flying backpack|hover pack|hoverpack|jet harness|jet propelled backpack|rocket powered backpack",
    { thrust: 278, speed: 0 },
  );
  inherit(
    "jetpack",
    "jet boots|rocket boots|rocket skates|jump boots|jet shoes|jet skates|rocket shoes|rocket sneakers|boost boots|jetpack boots|thruster boots|jump shoes|jet sneakers|rocket powered boots|booster boots|anti gravity boots",
    { art: "jetBoots", thrust: 278, speed: 0, color: "#408dc9" },
  );
  // Keep the chassis, boarding action and handling of the named vehicle.
  const booster = { rocketMotor: true, waitForDriver: true, color: "#56b1d9" };
  inherit("race car", "rocket car|jet car|land speed car", booster);
  inherit("bike", "rocket bike", booster);
  inherit("skateboard", "rocket board|rocket skateboard", booster);
  inherit("train", "rocket train", booster);
  inherit("truck", "rocket truck", booster);
  inherit("wagon", "rocket wagon", booster);
  inherit("speedboat", "rocket boat", booster);
  inherit("sled", "rocket sled", booster);
  inherit("model rocket", "rocket ship toy|toy rocket ship|toy rocket", {
    thrust: 350,
    w: 129,
    h: 46,
    wheels: true,
    color: "#56b1d9",
  });
  inherit(
    "plane",
    "aircraft|aeroplane|airliner|jetliner|passenger plane|cargo plane|freighter plane|transport plane|biplane|seaplane|floatplane|float plane|bush plane|private jet|business jet|jumbo jet|jumbo plane|fighter plane|fighter jet|jet plane|stunt plane|crop duster|cropdusting plane|ultralight plane|model airplane|model plane|remote control plane|toy plane|air taxi|flying boat|flying car|flying machine|ornithopter",
    {
      speed: 123,
      returns: true,
      lift: 1.45,
      w: 136,
      h: 56,
    },
  );
  inherit(
    "helicopter",
    "helicopter drone|helicopter taxi|rescue helicopter|cargo helicopter|transport helicopter|police helicopter|air ambulance|autogyro|gyrocopter|rotorcraft|tiltrotor|tilt rotor|air crane|sky crane|helicopter crane|heavy lift helicopter",
    {
      speed: 78,
      returns: true,
      lift: 2.5,
      w: 130,
      h: 56,
      color: "#f6ae45",
    },
  );
  inherit(
    "drone",
    "quadcopter|quadrotor|multirotor|quad copter|delivery drone|camera drone|toy drone|flying robot|inspection drone|remote control helicopter|model helicopter|mini helicopter|flying camera",
    {
      speed: 101,
      returns: true,
      lift: 0.86,
      w: 79,
      h: 40,
      color: "#9eabc1",
    },
  );
  inherit(
    "block",
    "wing|wings|pair of wings|bird wing|bird wings|angel wing|angel wings|fairy wings|butterfly wings|dragon wings|bat wings|feathered wings|mechanical wings|artificial wings|wing pack|wing backpack|winged shoes|flying shoes|winged sneakers|winged sandals|flying sandals|winged boots|flying boots|winged helmet|flying hat|propeller hat",
    {
      winged: true,
      flying: true,
      lift: 1.3,
      speed: 101,
      w: 70,
      h: 35,
      color: "#f6f0dc",
    },
  );
  inherit(
    "cart",
    "autonomous vehicle|robot car|robot cart|motor cart|power wheelchair|powered wheelchair|motorized wheelchair|motorized scooter|motorcycle sidecar|go cart|gokart|pedal car|push car|ride on toy|toy truck|toy train|wind up car|motorized cart|electric cart",
    {
      speed: 146,
      color: "#69ad64",
    },
  );
}
