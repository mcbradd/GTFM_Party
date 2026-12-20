import type { Traits } from "./words";
// Frequency targets and corpus attribution are documented in scripts/english-frequency.md.
// Each group selects one concrete race behavior and a visual motif.
export const concepts = {
  person:
    "guy member leader owner wife official manager employee president agent analyst client male terrorist son master husband daughter folk associate director expert individual guest candidate supporter driver girlfriend dealer participant partner patient user extremist foreigner governor specialist spokesman fighter enemy murderer producer representative mama assistant ceo farrier founder graduate investor photographer resident sender chairman chief colleague commander contractor boyfriend civilian cousin designer receptionist reviewer buyer consumer developer diplomat hijacker interviewer manufacturer marketer migrant rep seller suspect trainer aunt carrier criminal dude gentleman idiot immigrant insurgent killer maker mate operator priest scammer supplier veteran witness youth couple counterparty female recipient guerrilla minister operative provider rebel victim counsel relative administrator casualty character fundamentalist martyr islamist chiro jerk ally cleric coordinator host guide general pro adviser advisor affiliate beginner boss co-worker commissioner eater inspector lover nephew offspring pastor payer pioneer politician preacher prisoner prosecutor radical refugee sheik sheikh winner acupuncturist addict advocate appointee attendant atty biologist breeder comedian consultant controller cpa crackpot creditor critic debtor donor elder envoy executive fascist grandchild grandson guardsman hostage innkeeper intellectual intern jihadi liberal lieutenant militant neocon observer patron polluter professional accomplice activist applicant appropriator baba bacteriologist barber basher believer bidder biochemist bioweaponeer bitch bride busybody climber confidante conservative convict correspondent countryman crafter crook dear defendant descendant dictator dignitary employer enthusiast ex-member eyewitness fedayeen fellow follower fool fugitive gal genius grandparent greeter guerilla hairdresser hardliner holder homosexual hooker horseman hostess investigator junkie landlord lawmaker liar loser maniac mommy nationalist native nerd paralegal pipefitter prophet proponent prostitute puller receiver rider ringleader saviour scheduler secessionist seeker senator servant shipper slave sniper stooge stranger stripper stylist supervisor survivor sympathizer taxpayer teen transporter trustee twin uncle vegetarian vice-president volunteer voter warlord webmaster intruder ma moderate raiser regular gay breyer",
  group:
    "group family company business government team administration organization military army nation population community troops department industry agency committee crew society coalition corporation tribe union alliance clan jury public workforce household humanity crowd navy party firm authority class band regime faction commission panel dealership charity forum enovate gcp audience gang militia organisation partnership sect brigade congregation cult enterprise entourage guild institution mankind orchestra parliament assembly clergy colony congress consortium corps council herd infantry legislature minority squadron subsidiary trio llc",
  time: "time year day week month today night hour date minute weekend morning period tomorrow summer yesterday afternoon future evening age decade winter moment tonight century holiday generation season past noon lifetime meantime anniversary calendar birthday schedule timing wait delay while occasion end event history beginning phase session waiting old starting duration everyday midterm pdt deadline era first midst antiquity autumn calender childhood daily expiration lifespan longevity midday pause preseason retirement timeframe timetable tommorow origination phenophase",
  place:
    "place world country area room office restaurant home school site town city market location shop region facility island hospital station territory apartment salon sea college bathroom coast beach church land garage airport lab gulf neighborhood park kitchen bedroom cafe pub studio university valley cafeteria county downtown gym hall campus clinic neighbourhood resort embassy gallery haven headquarters palace peninsula shelter theater village housing suite field port court capital store bank center mosque accommodation pool grounds centre destination hell homeland camp condo cottage countryside district farm heaven lobby mall mine motel paradise pasture warehouse workshop aquarium arena bakery ballroom cinema daycare fishery flat garden library pharmacy prison province airway battlefield boutique bluff cave consulate continent delta factory feild forest governorate grave habitation hangout heartland hub inn jail museum ranch reef residence resturant sanctuary shore showroom smokehouse spa stadium steakhouse subcontinent suburb supermarket surroundings tavern theatre venue ward well yard zone zoo lookout moor pit uni whereabouts er",
  route:
    "stop way course side position back front spot base border corner direction ground stage middle route south edge layer north inside crossing distance row bottom level space range floor down left orbit west east gap northwest on crest entrance northeast roadside southeast threshold over",
  motion:
    "trip cruise delivery flight visit travel tour move movement vacation ride transportation dance stay airline break advance run transfer traffic walk launch riding race drive driving transport trot turn approach progress speed fall start finish action return roll out release distribution swap entry take put expansion exploration grip reaction wake close closing standing up in off opening arrival boarding dispatch flood flooding hurry motion moving pursuit rise slide chase evacuation exit flow follow go intercept journey jump pass passing aviation away cascade dancing drop escape fleeing flopping holidaying honeymoon launching lope migration pull push racing retreat rotation running sinking spin stretch surge swing tow towing transit travelling trickle walking zoom",
  conflict:
    "war weapon attack threat murder suicide conflict crime disaster emergency bomb terror terrorism gun bombing coup execution arrest violence assassination damage destruction assault fight abuse strike battle danger jihad resistance blast earthquake ammunition armament protest warfare insurgency accident crisis incident fighting invasion struggle tragedy atrocity bomber chaos combat defence dispute explosive interference rape aftershock blow boycott burst clash conspiracy fallout grenade hit hunt hunting killing outbreak overthrow aggression artillery beating bedlam biodefense blackmail capture catastrophe collapse conflagration confrontation crackdown escalation fray genocide harm kidnapping kill massacre menace offensive reprisal retaliation revenge revolution rifle siege shrapnel strife surrender theft torture trafficking trap tsunami upheaval looting manhunt nuke provocation rivalry",
  money:
    "price deal rate cost credit tax payment account value budget sale stock settlement fund trading fee share insurance economy finance invoice purchase pricing income discount investment wealth expense liquidation funding premium revenue compensation debt derivative pound salary accounting billing bond commodity deposit equity profit bankruptcy bid collateral euro fare grant lease loan spending volatility transaction charge bill asset cent poverty refund reward toll airfare donation contribution coupon gain incentive estate trade bet gdp inflation appropriation award biz bonus cpi dividend financing fx liability margin scholarship allocation booking buying cashout cheque e-commerce ecommerce economics lottery merger overcharge prepayment acquisition auction brokerage dealing deficit gouging leverage monopoly payout savings sponsorship subscription tariff usd valuation wager worth liq ciac jpy",
  number:
    "number one amount lot bit percentage piece pair thousand hundred unit mile degree half weight size portion ton percent gallon measure minimum volume total height inch lb pint quantity ten billion ft meter ounce sum score m mmbtu bpd million plenty second majority point section circle series set slice bunch capacity extent square mean hr rank grade figure collection curve shape angle cc cm differential k length limit mba medium megapixel megawatt mm peak width all cluster decrease fps handful infinity kilometer kilometre magnitude nano plus px abundance altitude assortment average batch centimetre chunk coefficient depth dose dozen frequency hz kg mass math max micron mpg mwh oz planeload proportion remainder segment third tonnage tonne zero combo low numero pile single streak uno hh tds",
  body: "hand hair head body leg arm foot blood face eye heart muscle mouth neck toe finger tooth brain cheek kidney shoulder skin tail pinkie beard butt lap ass heel tattoo haircut wang belly bladder jaw nerve nose beak breast ear fat knee paw pinky backside claw cortex fin fist flank flesh fur genitals gut hoof knuckle limb liver nostril rib spine stomach throat thumb thyroid toenail tongue waist wrinkle shank poop",
  medical:
    "treatment health pain birth surgery death injury disease disability massage therapy acupuncture affliction diarrhea medicine urine anthrax drug cancer sleep relief strain pedicure epm antibiotic cure discomfort immunity poison recovery wound ailment arthritis atrophy counseling gastroenteritis infection lesion manicure alcoholism childbirth dope fever healthcare herpes medication nausea poisoning pregnancy remedy seizure sickness spay symptom trauma tumor virus gelceutical mani neuter pedi physio wobbler aids nick",
  food: "wine beer fry ingredient taste sauce enchilada pho curry empanada flavor alcohol dining mezza chili morcilla catering consumption cuisine eating protein antipasto champagne cocktail drinking extract foie gras guacamole hibachi hummus icing luncheon margarita mussel nacho scallop spice tasting tempura veggie veggy wonton arabes twinky brack mary",
  nature:
    "animal pet species air atmosphere environment weather heat climate energy temperature nature warming sky habitat wave stream carbon crop gene mineral root bug civet reptile silkie feather litter mold gas electricity fluid warmth force power pressure radiation uvb fuel lighting emission charcoal crude freeze luna predator guinea silky sussex life living breed dioxide ecosystem globe river slope calcium checkerspot creature current ecology evolution hibernation hybrid incubation insect melting propane ammonia chemical darkness fertilizer fusion gravity hide horizon leaf mould rainbow scent shadow shine substance tide ultra-violet uva waterfall weed wild wildlife temp critter degu cichlid lineatus beardy blackworm clownloach cocker cory flatfish killie killy prey ringneck steer trotter appy dempsey",
  building:
    "house cage structure establishment construction roof infrastructure refinery stall annex ceiling foundation frame architecture flooring chapel conduit fountain greenhouse hangar lodging railway stable temple",
  object:
    "thing part stuff item computer equipment tool material product model dress clothing furniture laptop machine engine toy filter pocket pipeline container compressor modem puppet boot jacket pager tablet uniform shoe suit bedding bar cap cover cell waste notch supplies load clothes plaster device can mechanism sump surface cross decor grocery rein spray supplement tap fixture flake goods pack trash hole matter entity element replacement sample crap shit good contents core chandelier component dryer furnace grid jack luggage pad plastic sink accessory appliance comb object perfume pewter potty aperture backdrop brake burner capsule chip cigarette clip cork cutter dial feeder gearbox gel hitch hurdle joystick opener pedal platter pod refrigerator rubbish saddle sampler shell skimmer spur stand stationery sticker thermometer toilet tote tupperware urinal utensil vial vessel junk mortar muff musk omnibus pan peel seating shellac stain starter stockpile strip tract runflat coat hat pants gown jeans lingerie outfit blouse diaper hood raincoat sleeve stocking tie underwear vest",
  communication:
    "thanks question email call information list report review message comment word website regards answer fax response e-mail request address news article page language story statement suggestion internet contact document info video advice menu press data conversation discussion photo quote update code instruction talk attachment film movie notice communication complaint text presentation declaration description mailing reference resume tip title voice paragraph publication greeting reminder writing hotline newsgroup notification posting slogan ad announcement facsimile memoir lyric recording rumor sentence spelling voicemail warning wifi name form plan copy term media sign post image offer proposal claim certificate id song argument guideline blog cartoon recommendation reply revision documentation invitation memo password feedback paperwork speech signature spreadsheet summary command congratulation promise signoff database allegation correction curse debate definition fiction explanation label agenda confirmation expression hymn passcode pic overview topic trivia lesson mark format ps confirm content lie excuse index guidance inventory dpr acronym archive chapter chart compliment correspondence dissemination excerpt headline hint input phrase pledge prayer remark wording accent alert artwork brand catalog copying denial doc exhibit forecast graphic initial insult introduction itinerary logo mantra pr praise propaganda quiz advertising album alias apology audiobook audiotape brief briefing bulletin caveat cheer commercial communique condemnation criticism cue directive disclaimer enquiry epithet essay flyer gesture highlight hype identification listing literature outline preview profile query recipe rfp secret signal slang spam specification suffix symbol tab tag tale talking template thank thx tks tradename transmittal tutorial typo videoconference worksheet bombast bullshit indicator irony kudos lithograph smirk specifics tabs tel theme vocal ph rgd bs dm ed para",
  law: "agreement order case law right contract election campaign policy rule security defense visa regulation constitution liberty clause permit testimony accord justice penalty permission restriction approval hearing freedom vote democracy enforcement trial amendment investigation politics privacy protection passport conviction diplomacy admission registration signing confidentiality isda epc loi dictatorship jurisdiction lawsuit nomination poa prosecution punishment republic authorization colonization deposition deregulation divorce equality extradition imprisonment injustice judgment license monarchy ownership pact patent proceedings racism autonomy citizenship compliance copyright custody deed detention discrimination dui exclusion immigration interrogation lien litigation parole proceeding revocation ruling sanction sovereignty subpoena tort treaty verdict violation voting warrant legal legitimacy guilty mediation pleading",
  work: "service work job meeting process project test activity support effort conference development management operation application repair search interview research appointment education performance training practice parking procedure audit occupation study career duty task assistance planning recruiting employment maintenance printing retail shopping marketing cleaning working help care attempt use check production photography edit leadership aid operating participation inquiry inspection cooperation making filing implementation preparation exam feeding surveillance negotiation act involvement craft demonstration evaluation technique venture try circularisation advancement assessment consulting installation laundry membership metering op optimization promotion referral removal workmanship assignment consolidation convention drilling dusting endeavor fabrication modeling preparedness bottling campaigning checkout chore clean coordination demotion disposal drying examination generating heating labor layoff learning loading mining processing recruitment renovation schooling searching shipment shipping structuring teaching testing tracking tutoring wash leave patrol patronage peacekeeping qualification reconciling representation sampling serving setoff supply phd",
  mind: "experience idea mind opinion attention concern interest decision fun love intelligence thought knowledge faith understanding doubt expectation hope fear sense respect consciousness attitude dream hassle ideation worry feel laughter preference shame sympathy wish belief confidence patience pleasure happiness feeling memory need view look rest luck self skill ability touch favor favorite surprise focus regard trust personality talent wonder expertise honesty integrity observation vision will spite sight motive incompetence anger appetite attraction courtesy craving desire ego embarrassment evil habit horror intention misery notion perfection perspective rudeness affection bravery comfort compassion concentration confusion creativity delight disappointment discretion enjoyment friendship guess hatred imagination impression insight intent meditation motivation passion perception apprehension arrogance blame boredom conscience credence dedication despair determination dislike empathy emptiness enthusiasm fantasy forgiveness friendliness hesitation hunger ignorance instinct intimacy joy kindness panic pride recognition reliance satisfaction sentiment stress suspicion temper temperament thinking uncertainty unwillingness urge viewpoint whim willingness wisdom disgrace disregard gall hear intolerance recall shock think",
  technology:
    "system program link connection access network technology interconnect storage software download channel programme rom usb domain it eol browser gisb ip online pixel processor sensor bitmap console cursor display dongle dsl dslr iphone mac pc plotter popup adsl beta buffer cache chromatograph coding encryption gis interface irc login microcomputer programming seo telephony terminal toolbar transmission upgrade url usenet webpage yahoo insert loop simulation visualisation visualization pos uth",
  play: "game show art wedding goal target chess dating play yoga round scene competition sport magic entertainment adventure victory joke trick kaoshikii applause beat cast concert contest miracle appearance blessing drama episode exhibition fair farce fashion golf hobby match pacman amusement animation ballet calligraphy casting castling collage comedy disco exercise festival fishing gambling jazz jitsu jiu leisure nightlife parade pilates raffle soccer spaceflight tournament diversion mma playing rally tourism",
  risk: "problem issue risk trouble error lack difficulty mistake failure tension fault mess scam hoax incitement extinction exposure aftermath deterioration dilemma inability absence imbalance overflow abomination burden complication defect deficiency downside fallibility flaw instability misfortune scandal setback vulnerability fuss leak miss subterfuge",
  culture:
    "peace marriage style culture relationship behavior gender custom morality religion tradition reputation hospitality unity beauty sex funeral identity reconciliation soul professionalism vice god homosexuality sin behaviour cubism engagement legacy lifestyle memorial nationalism nationality philosophy etiquette fascism honor hypocrisy ideology karma romance solidarity symbolism worship avant kevalam kosa nam manliness obedience overture",
  logic:
    "reason fact example basis difference choice solution theory evidence analysis truth comparison possibility alternative estimate conclusion consideration correlation cause factor science concept calculation clue indication logic mystery proof principle implication finding category kind sort type variety instance meaning origin relation circumstance context distinction essence justification premise assumption contrast discovery discrepancy methodology phenomenon biology chemistry consensus equivalent formula misconception probability recalculation scrutiny speculation substantiation survey conjunction innovation invention parameter misunderstanding",
  action:
    "change increase addition division cut adjustment impact demand challenge rescue influence initiative breeding decline creation exchange termination acceptance changing growth hold holding reintroduction alteration appeal bang absorption breaking build buildup chlorination closure discharge disappearance disintegration draw encounter fix fold hiding ordering poll pre-order preorder raising reading reduction separation sharing sit sleeping slip smile smoking smuggling spread stabilization suspension taking transition usage withdrawal basking catch cease hug inversion picketing pose prod reach rejection reversal rip sacrifice striking rollback",
  result:
    "result benefit opportunity chance effect loss success advantage consequence outcome resolution merit accomplishment convenience destiny extension achievement breakthrough completion defeat downfall fame prestige ramification repercussion surplus",
  plan: "option requirement responsibility purpose selection strategy mission provision commitment method plot tactic priority obligation arrangement reservation warranty guarantee guaranty objection exception control means sake behalf scenario aim assurance offering prospect advisory committment gambit objective precaution proposition routine scheme setup modus must necessity operandi protocol",
  property:
    "state quality other situation source detail version subject condition color standard design status role reserve affair capability property background aspect being presence resource sector reality utility safety stability manner pattern strength complex default function feature rating reception special accessibility availability coverage high mode potential alternate diversity efficiency flexibility hardness original welfare backup blank ease excellence existence fit functionality opposition optionality popularity ambience bad black blue brown casual charm composition conduct consistency constraint dominance duality empowerment golden goodness grandeur green gross harmony importance reliability sensitivity simplicity tint viability virility corporate dry favour foster limitation mix negative nude occupancy output reflection remains remnant reversion setting spare stripe trend void quo",
  symbol:
    "p a x b per c d f aa ss con obsf ca eei ga gda cp ena gtc gtee iv loc nice rac e ets fi h hpl po prc pse q s tva ubs z darn iso mad no phy primary to",
};
export const qualities = {
  giant: "great vast grand fat major overwhelming extensive monumental tremendous maximum super",
  tiny: "minimum slight minor dwarf least compact minimal microscopic miniscule",
  long: "many more much most several additional extra multiple numerous double unlimited infinite substantial considerable broad endless lengthy spacious extended",
  short: "few less limited tight half partial quarter overcrowded cramped",
  tall: "deep upper steep thick",
  flat: "low",
  metal: "ferrous",
  heavy: "mass",
  bouncy: "soft happy excited fun funny comfy cuddly flexible",
  stationary: "permanent stuck set",
  slippery: "smooth fluid",
  sticky: "rough",
  conveying: "active ongoing forward busy direct",
  stone: "hard",
  fast: "quick mobile express rapid",
  sleeping: "dead tired pre-killed",
  sturdy: "strong powerful impenetrable armored robust",
  shy: "afraid worried",
  candied: "sweet",
  checked: "organized detailed digital technical",
  rainbow: "creative weird unusual crazy diverse",
  origin:
    "american iraqi indian arab chinese egyptian pakistani palestinian french iranian israeli canadian afghan saudi asian italian british irish japanese tamil german syrian mexican spanish lebanese russian thai vietnamese european african ethnic racial cuban english jamaican norwegian arakan argentinian bangladeshi caucasian fallujan latin malaysian moldovan philippine sinhalese alaskan arabian aryan australian balochi bosnian brazilian caribbean czech greek kurdish lankan nepalese parisian pashtun scottish sicilian sinhala sri swedish native",
  place:
    "local national international global close western northern central foreign front middle above outside regional southern internal outer eastern near west inner urban east far back polar naval further lunar arctic external inside northeastern rear remote aerial domestic indoor north rural south downstream hind metro nearby transit tropical underground below bottom continental cosmic geographical maritime northwest offshore opposite outward overseas southwestern streamside transatlantic capital worldwide",
  time: "new last first old next early second late former recent final current past daily modern prior third initial previous weekly immediate future monthly present historical latter timely advanced frequent upcoming used ultimate due done prompt gone finished annual chronic fourth subsequent aged brief contemporary temporary yearly ancient antique constant historic instant interim outdated overdue post-war pre-meeting pre-owned routine aforementioned classical expired forthcoming hourly indefinite medieval occasional ole preliminary premature provisional sixth sporadic sudden traditional updated persistent intermediate",
  quantity:
    "same other only whole entire enough single total complete various average separate alone overall net collective equal comprehensive moderate adequate b dual lone medium mere record rest select sole sufficient w",
  quality:
    "good nice excellent amazing fine wonderful awesome perfect beautiful fantastic pleasant glad favorite supreme lovely successful decent outstanding positive okay fabulous proud superb satisfactory acceptable enjoyable impressive superior welcome ok fair interesting appropriate proper lucky kind quality comfortable exceptional extraordinary fascinating incredible marvelous welcoming accommodating beloved delightful exciting favorable memorable suitable adorable agreeable alright beneficial fab flawless ideal impeccable pretty spectacular tolerable worthwhile worthy amusing astounding attractive bella brilliant compelling desirable entertaining favourable fortunate gracious inspiring lovable magnificent mesmerizing phenomenal preferable reputable respectable satisfying soothing unbeatable convincing distinguished honorable imposing inspired noble relaxing renowned vaunted",
  negative:
    "bad poor rude horrible dangerous terrible sick awful ridiculous stupid cruel violent negative disappointed gross dumb crappy unpopular annoying degenerate dire insulting mediocre nasty useless corrupt devastating disgusting distracting dysfunctional frustrating miserable offensive over-rated ugly untalented absurd adverse boring catastrophic confusing defunct destructive embarrassing evil grim harsh hopeless horrific inappropriate ineffective inferior lackluster lame ominous perverted regrettable repulsive senseless stressful tragic troubling unacceptable unfair unfortunate unprofessional deadly erratic fatal hectic invasive lax lethal limp retarded unruly",
  mood: "sure sorry willing pleased concerned aware impressed relaxed confident determined grateful surprised eager patient unsure shocked confused romantic serious peaceful ambitious careful compassionate courteous suspicious caring committed desperate frustrated hopeful humane lonely polite sad unhappy arrogant dedicated delighted dissatisfied embarrassed hospitable humble keen lazy obsessed personable reluctant secretive upset amazed annoyed apprehensive argumentative bored conciliatory conscientious convinced cynical emotional enthusiastic focused fond generous gullible hesitant hysterical naive offended optimistic overbearing respectful thankful troubled unaware uncertain undecided understanding unfriendly vain",
  value:
    "cheap free expensive reasonable worth affordable overpriced dear rich wholesale inexpensive financial economic commercial bankrupt costly fiscal pricey upscale affluent discount non-commercial payable profitable promotional valuable economical luxurious midmarket precious priced reimbursable rental",
  society:
    "united professional military political legal public federal general private senior social corporate civil official executive presidential republican administrative criminal illegal regulatory chief civilized revolutionary communist democratic educational industrial liberal diplomatic electoral legislative academic civilian conservative governmental judicial municipal territorial admin advisory anti-american anti-ship civic constitutional contractual fascist imperial lawless multi-national postal pro-india provincial renegade representative tribal undergraduate controversial elite extracurricular strategic sr",
  belief:
    "islamic sunni muslim shiite moslem religious holy spiritual halal fundamentalist moral christian jewish hindu shi'ite fanatic satanic secular crowleyan psycho-spiritual sacred saintly sectarian shia",
  identity:
    "human personal female gay sexual bearded fellow male naked own cultural individual equine married polygamous unemployed effeminate feathered non-human retired blonde bridal sexy underage vegan vegetarian",
  force:
    "extreme armed competitive severe militant terrorist radical dominate critical defensive dominant intense substantive inhibitory deliberate explosive formidable strict tactical semi-automatic electrostatic glaring transformational fucking very so",
  health:
    "medical healthy biological physical well blind bloody dental mental vital toxic chemical nuclear painful atomic biochemical drunk ill nutritional pregnant infertile neurological schizophrenic spinal wounded alchemical aortic cortical diagnostic glandular ingrown injured natal painless preventive sensitive surgical urinary veterinary mortal recessive",
  skill:
    "able effective responsible reliable knowledgeable smart unable efficient capable useful wise qualified skilled experienced talented ready thorough consistent informative communicative handy intellectual prepared eligible ignorant incompetent innovative intuitive meticulous practical certified investigative responsive sophisticated specialized trained",
  truth:
    "real wrong certain true correct honest actual accurate false pure exact authentic innocent obvious absolute fake legitimate unknown alleged evident known valid apparent approximate imaginary incorrect legit notional definite dishonest genuine implicit logical mistaken mythical precise realistic sketchy suspect unconfirmed virtual",
  rarity:
    "different special particular common normal similar unique original popular usual regular basic standard familiar custom rare typical such specific alternative alike like famous alternate distinctive distinguishing eerie mainstream mysterious predictable silly surprising unbelievable uncommon unexpected universal unprecedented unpredictable",
  size: "important main top key necessary significant prime fundamental crucial essential primary lead prominent unnecessary urgent influential meaningful nonessential secondary trivial",
  difficulty:
    "possible easy likely difficult impossible convenient simple potential challenging unlikely complicated tricky viable accessible complex elementary feasible inevitable intractable straightforward understandable unthinkable",
  style:
    "natural fresh clear cool formal cute bland asymmetrical artistic dramatic conventional mathematical minded scientific straight strange electronic fancy fashioned messy neat odd ordinary random exotic generic homemade impressionist optical subtle technological uneven visual acrylic animated casual elegant graphic melodramatic organised sleek wavy bitter burnt choppy crude ecological environmental juicy mild overcooked plastic raw sour spicy sunny tasteless wordy yummy",
  relation:
    "involved related subject about mutual equivalent joint relevant ulterior dependent compatible identical intercompany respective unitary affected associate associated bilateral comparable inclusive inherent integrated intimate mixed opposed proprietary residual together tripartite looking proof sheer spot tip",
  state:
    "available safe confidential online privileged missing secure on conscious rid vulnerable empty endangered guilty homeless secret bare covert inoperable lost manned noticeable off posted stable uncensored unnamed alive anonymous awol barren bound captive insecure renewable shut unchanged unconnected uncut wasted automatic crowded hookless inclined laid migratory non-approved seperate steady",
  fragile: "weak",
  flying: "magic",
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
  ["horse", "appy"],
  ["hamster", "degu"],
  ["lizard", "beardy"],
  ["fish", "clownloach cory dempsey cichlid lineatus flatfish killie killy"],
  ["worm", "blackworm"],
  ["dog", "cocker"],
  ["parrot", "ringneck"],
  ["cow", "steer"],
  ["horse", "trotter"],
  ["butterfly", "checkerspot"],
  ["ant", "insect"],
  ["rabbit", "prey"],
  ["cat", "critter creature"],
  ["soup", "chili"],
  ["sausage", "morcilla"],
  ["cake", "twinky"],
  ["tortilla", "wonton"],
  ["juice", "champagne margarita cocktail mary"],
  ["bread", "brack"],
  ["ship", "vessel"],
  ["ball", "soccer"],
  ["seafood", "mussel scallop"],
  ["lettuce", "veggie veggy"],
  ["couch", "seating"],
  ["cabinet", "refrigerator"],
  ["pipe", "conduit"],
  ["wheel", "runflat"],

  ["ramp", "slope"],
  ["bridge", "railway"],
  ["door", "entrance"],
  ["tree", "forest"],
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
    "friend customer person child man girl kid vet woman doctor baby parent student police soldier boy judge officer teacher adult father dad tourist trader attorney worker mom citizen lawyer mother pilot dentist lady human mechanic author chef king neighbor reporter surgeon vendor visitor brother instructor player artist astronaut guard professor scientist traveler musician sister waiter waitress broker engineer journalist secretary therapist neighbour count server companion dancer deputy grandma grandmother historian passenger thief writer ballerina bartender cop detective editor hero merchant ranger researcher runner salesman spy technician teenager youngster buddy burglar clerk clown counselor diner electrician emperor farmer florist mayor nurse painter pal performer physician plumber policeman principal queen rancher reader salesperson scholar seamstress sheriff traveller baker guardian",
  animal:
    "cat dog horse wolf bird snake fish chicken rat rabbit bear hamster kitten mouse parakeet puppy worm pig chick cow crab hen budgie pup python ray buck animal pet bug civet reptile silkie predator guinea silky sussex lobster shrimp creature insect butterfly cockatiel duck bee dove finch rooster fly parrot pigeon turkey wasp elk giraffe monkey rodent sheep beaver chameleon cricket earthworm elephant goat kitty lamb lion mare pony shepherd ant bull calf cattle chihuahua deer gerbil opossum roach spaniel betta bass tuna killifish loach seal frog critter degu cichlid lineatus beardy blackworm clownloach cocker cory flatfish killie killy prey ringneck steer trotter appy dempsey checkerspot",
  vehicle:
    "car tank bus ship train vehicle plane truck helicopter boat bike auto coach lifeboat submarine aircraft ambulance cycle jet taxi rocket shuttle airplane cropduster airliner interceptor spacecraft tanker freighter trailer cab tractor camper limo metro pickup suv tandem van wagon tug vessel",
  food: "food dinner meal lunch meat pizza breakfast cake burger salad sandwich cheese steak sushi cream treat pie sausage snack chocolate dessert rice salsa feed fruit vegetable bacon bagel beef bread corn entree pork potato bean bite grain onion seed taco appetizer bait candy cookie donut ham hamburger lettuce pancake pea pepper queso seafood broccoli brunch buffet carrot flatbread hay honey hotdog kebab mayonnaise millet peanut pudding salt sashimi sugar sundae tortilla walnut gravy soup brack",
  money:
    "money dollar cash currency penny prize gem finances medal coin dime fortune quarter sales",
  building:
    "hotel building cabin barn house palace shelter hall garage restaurant school hospital church clinic embassy apartment shed condominium pyramid",
  technology:
    "phone tv camera generator laser telephone satellite computer laptop machine engine modem device tablet pager compressor equipment screen program software booster clock radio switch television amp stereo battery cd heater lamp motor detector dvd microwave radar blower vent ventilator pos uth",
  route: "step street road track path highway trail bridge rail boulevard curb lane slope",
  nature:
    "oil egg mountain rock branch soil earth nest smoke dirt fire shower draft ice bulb spore light breath wind breeze cliff hill falls sap mud steam fungus",
  material:
    "metal wood glass petroleum brass lead bronze clay fabric material plaster charcoal mineral steel scrap stone iron coal cloth paint concrete grease leather linen rubber silk zinc aluminum cotton gold paste powder sand silver tin wool plastic",
  communication:
    "file letter paper note book web card record ticket mail sheet newspaper receipt poster painting map banner envelope flag picture bs magazine manual photograph postcard dictionary journal dm ed para",
  furniture:
    "desk table chair bed seat cabinet couch counter curtain drawer dresser hutch locker shelf altar bench lounge pillow rug seating refrigerator",
  structure:
    "door board box window wall gate fence block net chest tent cage roof structure pipeline balcony platform deck barrier pipe tube brick elevator lift stair landing column skylight conduit railway",
  tool: "nail key drill knife grill lock screw scale tool staff reel ruler pencil brush handle needle pin duster grinder harness mop spoon blade hammer saw scoop vacuum hose pump utensil",
  clothing:
    "belt towel dress boot jacket uniform shoe suit clothes clothing cap mask coat hat pants gown jeans lingerie outfit blouse diaper hood raincoat sleeve stocking tie underwear vest shirt",
  instrument: "speaker alarm piano guitar",
  sport: "football ball ski snowboard soccer golf mma racing jitsu jiu",
  container:
    "bag bowl cup bottle barrel package crate container can pack jar pot suitcase wallet purse tote vial tupperware",
  object:
    "line top balance gift tire wheel chain dish leash wing club statue button wire cargo ring tile stick lens outlet sculpture turbine spring shot plate cleaner blanket fan staple cube freight marble bbq smoker spike gear napkin notepad present thread tissue armature barbecue cable disc oven ribbon stamp stove tape torch candle",
  group: "people couple llc",
  weapon:
    "missile weapon gun bomb armament ammunition launcher rifle nuke grenade artillery mortar",
  fantasy: "dragon spirit nightmare angel demon phantom shade giant",
  drink:
    "water coffee tea wine beer milk drink pop alcohol juice soda punch champagne cocktail margarita mary",
  transport: "transport transportation traffic airline aviation tourism",
  music: "music sound noise song hymn lyric",
  weather: "storm rain snow weather climate tsunami",
  celestial: "moon planet sun star luna",
  plant: "plant flower tree crop root willow aspen grass redwood rose hedge sapling weed",
  body: "feet",
  culture: "manners",
  conflict: "crash",
  medical: "aids nick",
  place: "er",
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
  "people friend staff customer person line child man file letter oil girl kid egg picture light vet woman book doctor baby paper parent note web card star camera record student police top balance soldier window gift ticket boy plant server judge officer teacher adult father dad tourist trader attorney fire mail worker mom citizen sheet lawyer mother pilot screen bag dentist dish flower lady moon generator human leash mechanic package sun newspaper branch author bowl cabin chef king laser neighbor receipt reporter shower surgeon vendor visitor brother club counter glass instructor player poster soil statue artist astronaut blanket guard painting petroleum bottle brass cup drill earth lead map nest planet rain smoke barn belt bronze knife neighbour plate professor scientist traveler wire banner clay cleaner grill lock musician sister tent tile waiter waitress broker count curtain dirt engineer envelope fabric flag journalist lens outlet rail scale sculpture secretary snow stick therapist towel battery bbq cd cloth coal column companion dancer deputy giant grandma grandmother heater historian jar lamp launcher magazine manual motor paint passenger photograph reel ruler sap shed smoker spike thief writer baker ballerina bartender concrete cop detective detector duster dvd editor gear grease grinder guardian harness hero hose leather linen merchant mop napkin notepad pencil postcard pot present ranger researcher rose rubber runner salesman silk spoon spy suitcase technician teenager thread tissue wallet youngster zinc aluminum armature barbecue blade brush buddy burglar cable candle clerk clown cotton counselor dictionary diner disc electrician emperor farmer florist fungus gold hammer handle hedge journal mask mayor microwave mud nurse oven painter pal paste performer physician plumber policeman powder principal pump purse pyramid queen radar rancher reader ribbon rug salesperson sand sapling saw scholar scoop seamstress sheriff silver skylight stamp steam stove tape tin torch traveller vacuum wool".split(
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
