import type { Traits } from "./words";
// Frequency targets and corpus attribution are documented in scripts/english-frequency.md.
// Each group selects one concrete race behavior and a visual motif.
export const concepts = {
  person:
    "guy member leader owner wife official manager employee president agent analyst client male terrorist son master husband daughter folk associate director expert individual guest candidate supporter driver girlfriend dealer participant partner patient user extremist foreigner governor specialist spokesman fighter enemy murderer producer representative mama assistant ceo farrier founder graduate investor photographer resident sender chairman chief colleague commander contractor boyfriend civilian cousin designer receptionist reviewer buyer consumer developer diplomat hijacker interviewer manufacturer marketer migrant rep seller suspect trainer aunt carrier criminal dude gentleman idiot immigrant insurgent killer maker mate operator priest scammer supplier veteran witness youth couple counterparty female recipient guerrilla minister operative provider rebel victim counsel relative administrator casualty character fundamentalist martyr islamist chiro jerk ally cleric coordinator host guide general pro",
  group:
    "group family company business government team administration organization military army nation population community troops department industry agency committee crew society coalition corporation tribe union alliance clan jury public workforce household humanity crowd navy party firm authority class band regime faction commission panel dealership charity forum enovate gcp",
  time: "time year day week month today night hour date minute weekend morning period tomorrow summer yesterday afternoon future evening age decade winter moment tonight century holiday generation season past noon lifetime meantime anniversary calendar birthday schedule timing wait delay while occasion end event history beginning phase session waiting old starting",
  place:
    "place world country area room office restaurant home school site town city market location shop region facility island hospital station territory apartment salon sea college bathroom coast beach church land garage airport lab gulf neighborhood park kitchen bedroom cafe pub studio university valley cafeteria county downtown gym hall campus clinic neighbourhood resort embassy gallery haven headquarters palace peninsula shelter theater village housing suite field port court capital store bank center mosque accommodation pool grounds centre destination hell homeland",
  route:
    "stop way course side position back front spot base border corner direction ground stage middle route south edge layer north inside crossing distance row bottom level space range floor",
  motion:
    "trip cruise delivery flight visit travel tour move movement vacation ride transportation dance stay airline break advance run transfer traffic walk launch riding race drive driving transport trot turn approach progress speed fall start finish action return roll out release distribution swap entry take put expansion exploration grip reaction wake close closing standing up in off opening",
  conflict:
    "war weapon attack threat murder suicide conflict crime disaster emergency bomb terror terrorism gun bombing coup execution arrest violence assassination damage destruction assault fight abuse strike battle danger jihad resistance blast earthquake ammunition armament protest warfare insurgency accident crisis incident fighting invasion struggle tragedy",
  money:
    "price deal rate cost credit tax payment account value budget sale stock settlement fund trading fee share insurance economy finance invoice purchase pricing income discount investment wealth expense liquidation funding premium revenue compensation debt derivative pound salary accounting billing bond commodity deposit equity profit bankruptcy bid collateral euro fare grant lease loan spending volatility transaction charge bill asset cent poverty refund reward toll airfare donation contribution coupon gain incentive estate trade bet gdp inflation appropriation award",
  number:
    "number one amount lot bit percentage piece pair thousand hundred unit mile degree half weight size portion ton percent gallon measure minimum volume total height inch lb pint quantity ten billion ft meter ounce sum score m mmbtu bpd million plenty second majority point section circle series set slice bunch capacity extent square mean hr rank grade figure collection curve shape",
  body: "hand hair head body leg arm foot blood face eye heart muscle mouth neck toe finger tooth brain cheek kidney shoulder skin tail pinkie beard butt lap ass heel tattoo haircut wang",
  medical:
    "treatment health pain birth surgery death injury disease disability massage therapy acupuncture affliction diarrhea medicine urine anthrax drug cancer sleep relief strain pedicure epm",
  food: "wine beer fry ingredient taste sauce enchilada pho curry empanada flavor alcohol dining mezza",
  nature:
    "animal pet species air atmosphere environment weather heat climate energy temperature nature warming sky habitat wave stream carbon crop gene mineral root bug civet reptile silkie feather litter mold gas electricity fluid warmth force power pressure radiation uvb fuel lighting emission charcoal crude freeze luna predator guinea silky sussex life living",
  building: "house cage structure establishment construction roof infrastructure refinery stall",
  object:
    "thing part stuff item computer equipment tool material product model dress clothing furniture laptop machine engine toy filter pocket pipeline container compressor modem puppet boot jacket pager tablet uniform shoe suit bedding bar cap cover cell waste notch supplies load clothes plaster device can mechanism sump surface cross decor grocery rein spray supplement tap fixture flake goods pack trash hole matter entity element replacement sample crap shit good contents core",
  communication:
    "thanks question email call information list report review message comment word website regards answer fax response e-mail request address news article page language story statement suggestion internet contact document info video advice menu press data conversation discussion photo quote update code instruction talk attachment film movie notice communication complaint text presentation declaration description mailing reference resume tip title voice paragraph publication greeting reminder writing hotline newsgroup notification posting slogan ad announcement facsimile memoir lyric recording rumor sentence spelling voicemail warning wifi name form plan copy term media sign post image offer proposal claim certificate id song argument guideline blog cartoon recommendation reply revision documentation invitation memo password feedback paperwork speech signature spreadsheet summary command congratulation promise signoff database allegation correction curse debate definition fiction explanation label agenda confirmation expression hymn passcode pic overview topic trivia lesson mark format ps confirm content lie excuse index guidance inventory dpr",
  law: "agreement order case law right contract election campaign policy rule security defense visa regulation constitution liberty clause permit testimony accord justice penalty permission restriction approval hearing freedom vote democracy enforcement trial amendment investigation politics privacy protection passport conviction diplomacy admission registration signing confidentiality isda epc loi",
  work: "service work job meeting process project test activity support effort conference development management operation application repair search interview research appointment education performance training practice parking procedure audit occupation study career duty task assistance planning recruiting employment maintenance printing retail shopping marketing cleaning working help care attempt use check production photography edit leadership aid operating participation inquiry inspection cooperation making filing implementation preparation exam feeding surveillance negotiation act involvement craft demonstration evaluation technique venture try circularisation",
  mind: "experience idea mind opinion attention concern interest decision fun love intelligence thought knowledge faith understanding doubt expectation hope fear sense respect consciousness attitude dream hassle ideation worry feel laughter preference shame sympathy wish belief confidence patience pleasure happiness feeling memory need view look rest luck self skill ability touch favor favorite surprise focus regard trust personality talent wonder expertise honesty integrity observation vision will spite sight motive incompetence",
  technology:
    "system program link connection access network technology interconnect storage software download channel programme rom usb domain it eol",
  play: "game show art wedding goal target chess dating play yoga round scene competition sport magic entertainment adventure victory joke trick kaoshikii",
  risk: "problem issue risk trouble error lack difficulty mistake failure tension fault mess scam hoax incitement extinction exposure",
  culture:
    "peace marriage style culture relationship behavior gender custom morality religion tradition reputation hospitality unity beauty sex funeral identity reconciliation soul professionalism vice",
  logic:
    "reason fact example basis difference choice solution theory evidence analysis truth comparison possibility alternative estimate conclusion consideration correlation cause factor science concept calculation clue indication logic mystery proof principle implication finding category kind sort type variety instance meaning origin relation",
  action:
    "change increase addition division cut adjustment impact demand challenge rescue influence initiative breeding decline creation exchange termination",
  result:
    "result benefit opportunity chance effect loss success advantage consequence outcome resolution merit",
  plan: "option requirement responsibility purpose selection strategy mission provision commitment method plot tactic priority obligation arrangement reservation warranty guarantee guaranty objection exception control means sake behalf scenario",
  property:
    "state quality other situation source detail version subject condition color standard design status role reserve affair capability property background aspect being presence resource sector reality utility safety stability manner pattern strength complex default function feature rating reception special accessibility availability coverage high mode potential",
  symbol: "p a x b per c d f aa ss con obsf",
};
export const qualities = {
  giant: "great vast grand fat major overwhelming",
  tiny: "minimum slight minor dwarf least",
  long: "many more much most several additional extra multiple numerous double unlimited infinite substantial considerable",
  short: "few less limited tight",
  tall: "deep upper",
  flat: "low",
  metal: "ferrous",
  heavy: "mass",
  bouncy: "soft happy excited fun funny",
  stationary: "permanent stuck set",
  slippery: "smooth",
  sticky: "rough",
  conveying: "active ongoing forward busy direct",
  stone: "hard",
  fast: "quick mobile",
  sleeping: "dead tired",
  sturdy: "strong powerful",
  shy: "afraid worried",
  candied: "sweet",
  checked: "organized detailed digital technical",
  rainbow: "creative weird unusual crazy",
  origin:
    "american iraqi indian arab chinese egyptian pakistani palestinian french iranian israeli canadian afghan saudi asian italian british irish japanese tamil german syrian mexican spanish lebanese russian thai vietnamese european african ethnic racial",
  place:
    "local national international global close western northern central foreign front middle above outside regional southern internal outer eastern near west inner urban east far back polar naval further lunar",
  time: "new last first old next early second late former recent final current past daily modern prior third initial previous weekly immediate future monthly present historical latter timely advanced frequent upcoming used ultimate due done prompt gone finished",
  quantity:
    "same other only whole entire enough single total complete various average separate alone overall net collective equal comprehensive moderate",
  quality:
    "good nice excellent amazing fine wonderful awesome perfect beautiful fantastic pleasant glad favorite supreme lovely successful decent outstanding positive okay fabulous proud superb satisfactory acceptable enjoyable impressive superior welcome ok fair interesting appropriate proper lucky kind quality comfortable",
  negative:
    "bad poor rude horrible dangerous terrible sick awful ridiculous stupid cruel violent negative disappointed gross dumb",
  mood: "sure sorry willing pleased concerned aware impressed relaxed confident determined grateful surprised eager patient unsure shocked confused romantic serious peaceful",
  value:
    "cheap free expensive reasonable worth affordable overpriced dear rich wholesale inexpensive financial economic commercial",
  society:
    "united professional military political legal public federal general private senior social corporate civil official executive presidential republican administrative criminal illegal regulatory chief civilized revolutionary",
  belief: "islamic sunni muslim shiite moslem religious holy spiritual halal fundamentalist moral",
  identity: "human personal female gay sexual bearded fellow male naked own cultural",
  force: "extreme armed competitive severe militant terrorist radical dominate critical",
  health:
    "medical healthy biological physical well blind bloody dental mental vital toxic chemical nuclear",
  skill:
    "able effective responsible reliable knowledgeable smart unable efficient capable useful wise qualified skilled experienced talented ready thorough",
  truth:
    "real wrong certain true correct honest actual accurate false pure exact authentic innocent obvious absolute",
  rarity:
    "different special particular common normal similar unique original popular usual regular basic standard familiar custom rare typical such specific alternative alike like famous",
  size: "important main top key necessary significant prime fundamental crucial",
  difficulty: "possible easy likely difficult impossible convenient simple potential",
  style: "natural fresh clear cool formal cute bland asymmetrical",
  relation: "involved related subject about mutual",
  state: "available safe confidential online privileged missing secure on",
};

// Category, race parent, sign and tint. Inherit the same collision, device,
// carry and pickup behavior as a hand-placed parent. Labels never own scores.
const models: Record<keyof typeof concepts, [string, string, string]> = {
  person: ["person", "♙", "#f5be78"],
  group: ["block", "♟♟", "#f0bd75"],
  time: ["conveyor", "◷", "#7bdbdd"],
  place: ["block", "⌂", "#83cbb0"],
  route: ["bridge", "↔", "#b2d578"],
  motion: ["conveyor", "→", "#7ee2be"],
  conflict: ["spring", "⚡", "#ff8361"],
  money: ["coin", "$", "#ffcb48"],
  number: ["block", "#", "#91baff"],
  body: ["cushion", "♥", "#f2a6bb"],
  medical: ["cushion", "+", "#ed9898"],
  food: ["food", "♨", "#ffbb61"],
  nature: ["block", "☀", "#9bd784"],
  building: ["tower", "⌂", "#dbb693"],
  object: ["crate", "◇", "#e8b873"],
  communication: ["block", "✉", "#8bceea"],
  law: ["wall", "§", "#bac0e9"],
  work: ["stairs", "↑", "#f4c075"],
  mind: ["spring", "?", "#cc9bea"],
  technology: ["conveyor", "⌘", "#74ceea"],
  play: ["trampoline", "★", "#f8b76d"],
  risk: ["ice", "!", "#f99d7b"],
  culture: ["block", "♫", "#e3acf9"],
  logic: ["stairs", "∴", "#98c6ef"],
  action: ["spring", "↑", "#efad54"],
  result: ["gem", "✓", "#b394ee"],
  plan: ["bridge", "◎", "#b5c6ff"],
  property: ["block", "◆", "#accde2"],
  symbol: ["block", "Aa", "#babfec"],
};

const concrete = new Map<string, string>();
for (const [parent, names] of [
  ["dog", "pet animal"],
  ["lizard", "reptile"],
  ["mongoose", "civet"],
  ["beetle", "bug"],
  ["tiger", "predator"],
  ["chicken", "silkie silky sussex"],
  ["fence", "cage"],
  ["rope", "rein"],
  ["rock", "charcoal"],
  ["stone", "plaster"],
  ["iron", "engine machine compressor"],
  ["coin", "pound"],
  ["conveyor", "pipeline"],
  ["net", "network"],
  ["cushion", "rest sleep"],
  ["bed", "bedroom"],
  ["platform", "stage"],

  ["burrito", "empanada"],
  ["sandwich", "mezza"],
  ["guinea pig", "guinea"],
  ["juice", "wine beer alcohol"],
  ["soup", "pho curry"],
  ["burrito", "enchilada"],
  ["french fries", "fry"],
  ["water", "stream fluid"],
  ["stone", "mineral"],
  ["ice", "freeze"],
  ["crate", "container pack load"],
  ["cushion", "bedding"],
  ["table", "furniture"],
  ["tree hut", "house home"],
  ["wall", "border"],
  ["bridge", "crossing floor roof"],
  ["tower", "palace"],
  ["steps", "level"],
  ["ball", "toy"],
  ["coin", "euro cent"],
  ["fan", "air"],
])
  for (const word of names.split(" ")) concrete.set(word, parent);

// Keep the subject independent from its race body. A picture of a doctor
// still represents a person even though its collider is a collectible card.
const subjects = {
  person:
    "friend customer person child man girl kid vet woman doctor baby parent student police soldier boy judge officer teacher adult father dad tourist trader attorney worker mom citizen lawyer mother pilot dentist lady human mechanic author chef king neighbor reporter surgeon vendor visitor brother instructor player artist astronaut guard professor scientist traveler musician sister waiter waitress broker engineer journalist secretary therapist neighbour count",
  animal:
    "cat dog horse wolf bird snake fish chicken rat rabbit bear hamster kitten mouse parakeet puppy worm pig chick cow crab hen budgie pup python ray buck animal pet bug civet reptile silkie predator guinea silky sussex lobster shrimp",
  vehicle:
    "car tank bus ship train vehicle plane truck helicopter boat bike auto coach lifeboat submarine aircraft ambulance cycle jet taxi rocket shuttle",
  food: "food dinner meal lunch meat pizza breakfast cake burger salad sandwich cheese steak sushi cream treat pie sausage snack chocolate dessert rice salsa feed fruit vegetable bacon bagel beef bread corn entree pork potato",
  money: "money dollar cash currency penny prize gem",
  building:
    "hotel building cabin barn house palace shelter hall garage restaurant school hospital church clinic embassy apartment",
  technology:
    "phone tv camera generator laser telephone satellite computer laptop machine engine modem device tablet pager compressor equipment screen server program software",
  route: "step street road track path highway trail bridge rail",
  nature:
    "oil egg mountain rock branch soil earth nest smoke dirt fire shower draft ice bulb spore light",
  material:
    "metal wood glass petroleum brass lead bronze clay fabric material plaster charcoal mineral",
  communication:
    "file letter paper note book web card record ticket mail sheet newspaper receipt poster painting map banner envelope flag picture",
  furniture: "desk table chair bed seat cabinet couch counter curtain",
  structure:
    "door board box window wall gate fence block net chest tent cage roof structure pipeline",
  tool: "nail key drill knife grill lock screw scale tool staff",
  clothing: "belt towel dress boot jacket uniform shoe suit clothes clothing cap",
  instrument: "speaker alarm",
  sport: "football ball",
  container: "bag bowl cup bottle barrel package crate container can pack",
  object:
    "line top balance gift tire wheel chain dish leash wing club statue button wire cargo ring tile stick lens outlet sculpture turbine spring shot plate cleaner blanket fan",
  group: "people couple",
  weapon: "missile weapon gun bomb armament ammunition",
  fantasy: "dragon spirit nightmare",
  drink: "water coffee tea wine beer milk drink pop alcohol",
  transport: "transport transportation traffic airline",
  music: "music sound noise song hymn lyric",
  weather: "storm rain snow weather climate",
  celestial: "moon planet sun star luna",
  plant: "plant flower tree crop root",
};
export type Subject = keyof typeof concepts | keyof typeof subjects;
const classifications = new Map<string, Subject>();
for (const [key, names] of Object.entries(subjects)) {
  for (const word of names.split(" ")) {
    if (classifications.has(word)) throw Error("Duplicate subject " + word);
    classifications.set(word, key as Subject);
  }
}
export function subject(word: string, singular: string, fallback?: Subject) {
  return classifications.get(word) ?? classifications.get(singular) ?? fallback;
}

export function addEnglish(nouns: Map<string, Traits>) {
  for (const [key, names] of Object.entries(concepts)) {
    const group = key as keyof typeof concepts;
    const [parent, icon, color] = models[group];
    for (const word of names.split(" ")) {
      if (nouns.has(word)) throw Error("Duplicate noun " + word);
      const model = word === "stop" ? "wall" : (concrete.get(word) ?? parent);
      const base = nouns.get(model);
      if (!base) throw Error("Missing race parent " + model);
      const sign = !concrete.has(word) && !["person", "food", "money", "result"].includes(group);
      nouns.set(word, {
        ...base,
        concept: group,
        ...(sign ? { icon, color } : {}),
        ...(sign && model === "block" ? { w: 126, h: 48 } : {}),
      });
    }
  }
}

// These existing illustrated subjects have no standalone race controller.
// Make the illustration a per-racer collectible, using the existing card rules.
export const cardSubjects = new Set(
  "people friend staff customer person line child man file letter oil girl kid egg picture light vet woman book doctor baby paper parent note web card star camera record student police top balance soldier window gift ticket boy plant server judge officer teacher adult father dad tourist trader attorney fire mail worker mom citizen sheet lawyer mother pilot screen bag dentist dish flower lady moon generator human leash mechanic package sun newspaper branch author bowl cabin chef king laser neighbor receipt reporter shower surgeon vendor visitor brother club counter glass instructor player poster soil statue artist astronaut blanket guard painting petroleum bottle brass cup drill earth lead map nest planet rain smoke barn belt bronze knife neighbour plate professor scientist traveler wire banner clay cleaner grill lock musician sister tent tile waiter waitress broker count curtain dirt engineer envelope fabric flag journalist lens outlet rail scale sculpture secretary snow stick therapist towel".split(
    " ",
  ),
);

// Relational adjectives (e.g. national) have no literal material. Print
// their category on the piece without assigning ability by nationality.
export const emblems = {
  origin: "◎",
  place: "⌖",
  time: "◷",
  quantity: "#",
  quality: "★",
  negative: "!",
  mood: "☺",
  value: "$",
  society: "§",
  belief: "✧",
  identity: "♙",
  force: "⚡",
  health: "+",
  skill: "✓",
  truth: "=",
  rarity: "♦",
  size: "↑",
  difficulty: "?",
  style: "✿",
  relation: "↔",
  state: "◉",
};
export const markings = new Map<string, { group: string; icon: string }>();
export function addQualities(traits: Map<string, string>) {
  for (const [group, names] of Object.entries(qualities)) {
    const icon = Object.hasOwn(emblems, group) ? emblems[group as keyof typeof emblems] : undefined;
    for (const word of names.split(" ")) {
      if (traits.has(word)) throw Error("Duplicate adjective " + word);
      if (icon) markings.set(word, { group, icon });
      traits.set(word, icon ? "emblem" : group);
    }
  }
}
