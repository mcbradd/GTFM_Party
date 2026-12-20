import type { Traits } from "./words";
// Frequency targets and corpus attribution are documented in scripts/english-frequency.md.
// Each group selects one concrete race behavior and a visual motif.
export const concepts = {
  person:
    "abuser acquaintance addressee adherent adolescent aficionado aide alumnus amateur ambassador anti-semite anti-smoker aquarist arabist arbitrator arch-murderer artisan assailant assassin asshole attendee avenger beneficiary bf blogger bloke bodyworker boxer bozo brat bro campaigner cannibal cartoonist caucasian celebrity cellist chairperson chambermaid chap classmate co-founder co-ordinator columnist combatant comer commentator communicator conferee connoisseur conservationist conspirator contemporary contender contributor coreligionist coward coworker cretin culprit curate curator czar daddy deacon dean degenerate delegate demonstrator detainee detractor dieter doer douchebag dr druggy dweller ecologist economist educator energyphile environmentalist evacuee evictee ex-astronaut ex-con ex-pat exporter expressionist exterminator fiance filmmaker financier flier foe forecaster forger fucker gf girlie golfer grad granddaughter gunman guru hairstylist heavyweight heir herder heterosexual hippie hippy homeopath homo hothead hottie humanist hunter ideologue ignoramus illegal imposter industrialist infidel infiltrator innocent insider insurer intermediary interrogator invitee jackass jihadist joe jurist juvenile kiddie kido kinesiologist lawman lender libertarian linguist listener literalist lobbyist local logician longshoreman looter lunatic maam madam mastermind mercenary microbiologist midget militiaman miscreant moderator molester mujahideen mujahidin mulla mullah multi-millionnaire multimillion national negotiator neo-conservative neoconservative newborn nominee non-smoker noncombatant nun organizer orphan orthodontist outsider over-eater packer paramilitary pariah parishioner peacekeeper peer perfectionist perp perv phony physiotherapist pietist plaintiff planner polyglot pope predecessor preschooler proclaimer profiler proprietor psychiatrist publisher punk qualifier ratepayer realist recruit rector redistributor reformer registrar regulator respondent separatist sergeant shopper shyster signatory signer sir slayer sleeper slut sommelier somone sonny sophomore spokesperson spouse stockholder stoner successor suckup superintendent superior svp sweetheart sweety tenant thinker thug trafficker trainee traitor traitress triplet tsar tyrant undergraduate valet viewer villain virtuoso vp warmonger winger worshipper young yuppy zealot retailer returnee revisionist rival saboteur sadist salespeople aggregator ag converso dandy dwarf espeaker goliath md shrink sweeper thai you poor bachelor datamanager guy member leader owner wife official manager employee president agent analyst client male terrorist son master husband daughter folk associate director expert individual guest candidate supporter driver girlfriend dealer participant partner patient user extremist foreigner governor specialist spokesman fighter enemy murderer producer representative mama assistant ceo farrier founder graduate investor photographer resident sender chairman chief colleague commander contractor boyfriend civilian cousin designer receptionist reviewer buyer consumer developer diplomat hijacker interviewer manufacturer marketer migrant rep seller suspect trainer aunt carrier criminal dude gentleman idiot immigrant insurgent killer maker mate operator priest scammer supplier veteran witness youth couple counterparty female recipient guerrilla minister operative provider rebel victim counsel relative administrator casualty character fundamentalist martyr islamist chiro jerk ally cleric coordinator host guide general pro adviser advisor affiliate beginner boss co-worker commissioner eater inspector lover nephew offspring pastor payer pioneer politician preacher prisoner prosecutor radical refugee sheik sheikh winner acupuncturist addict advocate appointee attendant atty biologist breeder comedian consultant controller cpa crackpot creditor critic debtor donor elder envoy executive fascist grandchild grandson guardsman hostage innkeeper intellectual intern jihadi liberal lieutenant militant neocon observer patron polluter professional accomplice activist applicant appropriator baba bacteriologist barber basher believer bidder biochemist bioweaponeer bitch bride busybody climber confidante conservative convict correspondent countryman crafter crook dear defendant descendant dictator dignitary employer enthusiast ex-member eyewitness fedayeen fellow follower fool fugitive gal genius grandparent greeter guerilla hairdresser hardliner holder homosexual hooker horseman hostess investigator junkie landlord lawmaker liar loser maniac mommy nationalist native nerd paralegal pipefitter prophet proponent prostitute puller receiver rider ringleader saviour scheduler secessionist seeker senator servant shipper slave sniper stooge stranger stripper stylist supervisor survivor sympathizer taxpayer teen transporter trustee twin uncle vegetarian vice-president volunteer voter warlord webmaster intruder ma moderate raiser regular gay breyer",
  group:
    "association choir chorus commitee conglomerate contingent delegation dept ensemble fam familia federation fleet flock franchise govt international livestock municipality ngo ompany org populace rabble senate shura superpower cfc ees ferc icc lipa mmc puc clientelage waitstaff group family company business government team administration organization military army nation population community troops department industry agency committee crew society coalition corporation tribe union alliance clan jury public workforce household humanity crowd navy party firm authority class band regime faction commission panel dealership charity forum enovate gcp audience gang militia organisation partnership sect brigade congregation cult enterprise entourage guild institution mankind orchestra parliament assembly clergy colony congress consortium corps council herd infantry legislature minority squadron subsidiary trio llc",
  time: "advent aging bday birthdate brumation daytime eighties eta fifteenth fifth fourth heure heyday hiatus inception instant interval meanwhile mid-afternoon mid-day mid-evening mid-nineties midmorning midnight millennium o'clock once overnight pending posterity postponement semester sixth sixties someday stint tenth twilight weekday bc et offing pst pt vintage time year day week month today night hour date minute weekend morning period tomorrow summer yesterday afternoon future evening age decade winter moment tonight century holiday generation season past noon lifetime meantime anniversary calendar birthday schedule timing wait delay while occasion end event history beginning phase session waiting old starting duration everyday midterm pdt deadline era first midst antiquity autumn calender childhood daily expiration lifespan longevity midday pause preseason retirement timeframe timetable tommorow origination phenophase",
  place:
    "abyss airbase archipelago backyard barbershop barracks basement bay biolab biosphere boardroom booth brewery brothel campsite canal casino chamber chasm clubhouse coastline confines courtroom dale darkroom deli depot desert emirate environs farmland fiji gangland garrison guesthouse gymnasium hallway harbour hemisphere hideout hotspot icu islad izakaya jobsite jungle kennel kindergarten labyrinth landmark laundromat lodge madrasa marketplace metroplex mid-city milieu mill moorland mountaintop multiplex musem offsite oilfield outside patio petshoppe plain preschool rainforest realm reservoir restraunt seaview shipyard shrine sideline slum storefront streamside summit sunroom townhouse township tributary tundra underground universe upland volcano waterfront wildland wonderland workplace alma aquirium baja bdr dump lieu limbo niche rangoon scenery shu tangier toledo turkistan versaille where place world country area room office restaurant home school site town city market location shop region facility island hospital station territory apartment salon sea college bathroom coast beach church land garage airport lab gulf neighborhood park kitchen bedroom cafe pub studio university valley cafeteria county downtown gym hall campus clinic neighbourhood resort embassy gallery haven headquarters palace peninsula shelter theater village housing suite field port court capital store bank center mosque accommodation pool grounds centre destination hell homeland camp condo cottage countryside district farm heaven lobby mall mine motel paradise pasture warehouse workshop aquarium arena bakery ballroom cinema daycare fishery flat garden library pharmacy prison province airway battlefield boutique bluff cave consulate continent delta factory feild forest governorate grave habitation hangout heartland hub inn jail museum ranch reef residence resturant sanctuary shore showroom smokehouse spa stadium steakhouse subcontinent suburb supermarket surroundings tavern theatre venue ward well yard zone zoo lookout moor pit uni whereabouts er",
  route:
    "about above ahead apogee around ave brink foreground interior into opposite rear doorstep sub-division stop way course side position back front spot base border corner direction ground stage middle route south edge layer north inside crossing distance row bottom level space range floor down left orbit west east gap northwest on crest entrance northeast roadside southeast threshold over",
  motion:
    "airlift bounce breakaway blowing climbing cycling dash departure derailing dispersal diving docking drag entering exploring falling floating forwarding hike hover influx jog leap manoeuvre march mounting navigation nudging outing pace plunge pullback recoil shift shifting spacewalk spurt steering stride surfing traveling turnaround undocking wading domestic moto cruiseline hooptie minicab skidoo trailor wheeler convoy trip cruise delivery flight visit travel tour move movement vacation ride transportation dance stay airline break advance run transfer traffic walk launch riding race drive driving transport trot turn approach progress speed fall start finish action return roll out release distribution swap entry take put expansion exploration grip reaction wake close closing standing up in off opening arrival boarding dispatch flood flooding hurry motion moving pursuit rise slide chase evacuation exit flow follow go intercept journey jump pass passing aviation away cascade dancing drop escape fleeing flopping holidaying honeymoon launching lope migration pull push racing retreat rotation running sinking spin stretch surge swing tow towing transit travelling trickle walking zoom",
  conflict:
    "bashing beheading bout brainwashing bullfight ceasefire collision collusion conquest counter-attack counter-terrorism d'etat deployment disarming duress expulsion extermination firepower fistfight havoc holocaust hostility interception intifada intrusion knifing landmine mistreatment murdering mutilation ouster ousting petard pogrom rebellion reconnaissance shooting shotgun showdown tasering thievery uprising vengeance wreck ak arsenal flashpoint revolt wmd war weapon attack threat murder suicide conflict crime disaster emergency bomb terror terrorism gun bombing coup execution arrest violence assassination damage destruction assault fight abuse strike battle danger jihad resistance blast earthquake ammunition armament protest warfare insurgency accident crisis incident fighting invasion struggle tragedy atrocity bomber chaos combat defence dispute explosive interference rape aftershock blow boycott burst clash conspiracy fallout grenade hit hunt hunting killing outbreak overthrow aggression artillery beating bedlam biodefense blackmail capture catastrophe collapse conflagration confrontation crackdown escalation fray genocide harm kidnapping kill massacre menace offensive reprisal retaliation revenge revolution rifle siege shrapnel strife surrender theft torture trafficking trap tsunami upheaval looting manhunt nuke provocation rivalry",
  money:
    "acquistion allowance aud bail banking buy capitalism debit earning earnings endowment financial fine forex fundraising hedging invoicing ipo irr ledger overage payoff prosperity recession rent rental selling stake stipend subsidy takeover underwriting windfall withholding ap ar garch lc lme nymex otc postage ppi prma reappropriation saving turnover volalatility price deal rate cost credit tax payment account value budget sale stock settlement fund trading fee share insurance economy finance invoice purchase pricing income discount investment wealth expense liquidation funding premium revenue compensation debt derivative pound salary accounting billing bond commodity deposit equity profit bankruptcy bid collateral euro fare grant lease loan spending volatility transaction charge bill asset cent poverty refund reward toll airfare donation contribution coupon gain incentive estate trade bet gdp inflation appropriation award biz bonus cpi dividend financing fx liability margin scholarship allocation booking buying cashout cheque e-commerce ecommerce economics lottery merger overcharge prepayment acquisition auction brokerage dealing deficit gouging leverage monopoly payout savings sponsorship subscription tariff usd valuation wager worth liq ciac jpy",
  number:
    "aggregation amplitude approximation bandwidth bcf bundle crapload double elevation fraction gb gpa gram headcount hight iq kb km latitude legnth maximum metre mileage minimunm modicum multitude par pi ppm quad rectangle sequence shitload statistics thickness trillion watt wodge bac ct dh dot glut heckuvalot long mach mt roomful sliver slot tier titer vol wight whole number one amount lot bit percentage piece pair thousand hundred unit mile degree half weight size portion ton percent gallon measure minimum volume total height inch lb pint quantity ten billion ft meter ounce sum score m mmbtu bpd million plenty second majority point section circle series set slice bunch capacity extent square mean hr rank grade figure collection curve shape angle cc cm differential k length limit mba medium megapixel megawatt mm peak width all cluster decrease fps handful infinity kilometer kilometre magnitude nano plus px abundance altitude assortment average batch centimetre chunk coefficient depth dose dozen frequency hz kg mass math max micron mpg mwh oz planeload proportion remainder segment third tonnage tonne zero combo low numero pile single streak uno hh tds",
  body: "actin artery baldness bile boob bowel carotid cere chorion cuticle dna embryo eyebrow eyelid forearm gland intestine joint jugular lip lipid lung mane maw membrane metabolism pulse scruff secretion sholder skull sweat testosterone thigh tit tummy urethra appendix hairstyle hicky posture updo piss hand hair head body leg arm foot blood face eye heart muscle mouth neck toe finger tooth brain cheek kidney shoulder skin tail pinkie beard butt lap ass heel tattoo haircut wang belly bladder jaw nerve nose beak breast ear fat knee paw pinky backside claw cortex fin fist flank flesh fur genitals gut hoof knuckle limb liver nostril rib spine stomach throat thumb thyroid toenail tongue waist wrinkle shank poop",
  medical:
    "ache addiction adhd allergy anesthetic aspirin blindness bruise burn carcinoma cavity chiropractic cold depression deworming diet disorder dysentery dyspepsia exhaustion fitness gash gout haemorrhage healing hernia hydration hydrocele hygiene hysteria illness infertility influenza injection insomnia lethargy listlessness lymphoma malaria menstruation metastasis microdermabrasion morbidity neurology obesity orthodontics osteo overdose pancreatitis pathogen phobia plague prognosis psychology radiograph relapse remission screening spasm starvation stenosis stroke suffering thirst toothache triage urination vaccine vitamin vomiting xray boil cla demise hca hmb htp lsd mct med nap physical retardation scarring seakness uterine vom bcaa treatment health pain birth surgery death injury disease disability massage therapy acupuncture affliction diarrhea medicine urine anthrax drug cancer sleep relief strain pedicure epm antibiotic cure discomfort immunity poison recovery wound ailment arthritis atrophy counseling gastroenteritis infection lesion manicure alcoholism childbirth dope fever healthcare herpes medication nausea poisoning pregnancy remedy seizure sickness spay symptom trauma tumor virus gelceutical mani neuter pedi physio wobbler aids nick",
  food: "additive ale arancini benedict blend bleu calzone ceviche chimichanga condiment crust dairy delicacy dip donair eat eatables forkful fritter frosting garnish grist ipa kabob laffa liquor mein mousse mush nutrient omelet panko pao parmigiana patty puff refreshment relleno semifreddo sesame smorgasbord starch thali tofu vanilla vege wrap riso risotto saag salatim saltimbocca satay alla barese col cordobes di misto scampi sinnel tidbit fino morelias esa mimosa colada wine beer fry ingredient taste sauce enchilada pho curry empanada flavor alcohol dining mezza chili morcilla catering consumption cuisine eating protein antipasto champagne cocktail drinking extract foie gras guacamole hibachi hummus icing luncheon margarita mussel nacho scallop spice tasting tempura veggie veggy wonton arabes twinky brack mary",
  nature:
    "acidity airhole arsenic asbestos bark blossoming bluegrass cadmium chitosan chloride chlorine choramine chromium coastal cob compound confluence cosmos cyanide dark debris diffusion eclipse electric electrolyte enviroment erosion exhaust feces flash flicker freezing frost fumarase fume genetics glow gunpowder hailstorm hackles landscape leafy lightning liquid macrocosm magnesium mercury microcosm mildew moisture mound neon nitrogen ocean organism oxygen phenology pollution polution ripple rot sandalwood sewage silicon snowstorm sodium spawning substrate sulfur thawed toxin undercurrent uranium uv ventilation lng tussock alga apso birdie birdy bloodworm cavy crustacean cuckoo daphnia doberman gourami hammie hammy hoss krib lhasa meadowlark pekin pinscher redwing shih tankmate tzu amazon gardnerus tom phoebe capelin saithe whiting caralluma cottonwood gorse heather hoodia laurel phlox wildflower animal pet species air atmosphere environment weather heat climate energy temperature nature warming sky habitat wave stream carbon crop gene mineral root bug civet reptile silkie feather litter mold gas electricity fluid warmth force power pressure radiation uvb fuel lighting emission charcoal crude freeze luna predator guinea silky sussex life living breed dioxide ecosystem globe river slope calcium checkerspot creature current ecology evolution hibernation hybrid incubation insect melting propane ammonia chemical darkness fertilizer fusion gravity hide horizon leaf mould rainbow scent shadow shine substance tide ultra-violet uva waterfall weed wild wildlife temp critter degu cichlid lineatus beardy blackworm clownloach cocker cory flatfish killie killy prey ringneck steer trotter appy dempsey",
  building:
    "bulwark coop decking enclosure facade rig roofing sacristy shaft siding slat house cage structure establishment construction roof infrastructure refinery stall annex ceiling foundation frame architecture flooring chapel conduit fountain greenhouse hangar lodging railway stable temple",
  object:
    "airpart amalgam antique anyting apparatus badge baggage balsa barometer bath blender blocker bobber bullet bumper cassette charger cigar clamp clicker clutter coating converter cordon counterweight crucible cutlery cylinder dent dreg duct dumpster eyedropper fender figurine filigree filler fragrance furnishing furnishings handcuffs hardware headboard helm hull insignia instrumentation insulation jimmy keystone khaki kimberwick kit lazer litterbox locator lube manikin marionette memorabilia mesh miniature molding mouthpiece nerf netting packet paraphernalia partition pelham pendulum pesticide petrol pipette piping plug plumbing potpourri pouch powerhead printer prong rack reactor reflector replica shield silverware snaffle softener souvenir splitter strobe stirrup styrofoam thinset tray trimmer tweezer valve varnish vhs videotape vinyl walkie wares watch wedge wok yoke aquasafe brase bryer collectable garbage gimmick grail hunk manifold mixture rosette shred stipe stub tat whatnot woolly apron armour blindfold bodice bras cape chemise cloak collar costume dancewear earmuff fleece footwear garment garter glove hoodie nightgown nightie onesie panties robe shirtsleeve sweater trousers veil thing part stuff item computer equipment tool material product model dress clothing furniture laptop machine engine toy filter pocket pipeline container compressor modem puppet boot jacket pager tablet uniform shoe suit bedding bar cap cover cell waste notch supplies load clothes plaster device can mechanism sump surface cross decor grocery rein spray supplement tap fixture flake goods pack trash hole matter entity element replacement sample crap shit good contents core chandelier component dryer furnace grid jack luggage pad plastic sink accessory appliance comb object perfume pewter potty aperture backdrop brake burner capsule chip cigarette clip cork cutter dial feeder gearbox gel hitch hurdle joystick opener pedal platter pod refrigerator rubbish saddle sampler shell skimmer spur stand stationery sticker thermometer toilet tote tupperware urinal utensil vial vessel junk mortar muff musk omnibus pan peel seating shellac stain starter stockpile strip tract runflat coat hat pants gown jeans lingerie outfit blouse diaper hood raincoat sleeve stocking tie underwear vest",
  communication:
    "adage addendum adjective advert anecdote annotation annoucement anwser appellation assertaion assertion audio autobiography barcode billboard blogosphere boast brochure caricature catalogue chant chat chatter checklist clarification comma commentary confession congrat convo counter-propaganda credential cry cussing cv defamation denunciation depiction determiner dialague directory disclosure disinformation e'mail ebook editorial efax encouragement entreaty exposition faq followup footer grammar guestbook header heading hiss hissing homepage icon interpretation invitaion keyword leaflet lecture legend litho mailer metaphor misinformation missive misstatement motto naming newsletter nickname nomenclature notation opinon overstatement parentheses parody petition placard preamble prediction pronunciation psa pseudonym punchline punctuation questionsand read reaffirmation reassurance recount reiteration reporting reprint retransmission roster rsvp rumour saga sarcasm satire saying scream screenshot semicolon sermon sidenote signage smail sms songbook speadsheet speak spiel subparagraph talkie talkshow testament texting thesis timesheet transcript translation travelguide urging whisper workpaper yell yelling bio bodytalk browncover buzzing clamoring com comm conf cpy dischord ext hissy hoot how knowledgement layout lisp lp meowing moo mumbo outreach promotional purr rattling re-wording sobriquet squeak tagg tele trace truthout welcome yes articulating ding spoiler ans thanks question email call information list report review message comment word website regards answer fax response e-mail request address news article page language story statement suggestion internet contact document info video advice menu press data conversation discussion photo quote update code instruction talk attachment film movie notice communication complaint text presentation declaration description mailing reference resume tip title voice paragraph publication greeting reminder writing hotline newsgroup notification posting slogan ad announcement facsimile memoir lyric recording rumor sentence spelling voicemail warning wifi name form plan copy term media sign post image offer proposal claim certificate id song argument guideline blog cartoon recommendation reply revision documentation invitation memo password feedback paperwork speech signature spreadsheet summary command congratulation promise signoff database allegation correction curse debate definition fiction explanation label agenda confirmation expression hymn passcode pic overview topic trivia lesson mark format ps confirm content lie excuse index guidance inventory dpr acronym archive chapter chart compliment correspondence dissemination excerpt headline hint input phrase pledge prayer remark wording accent alert artwork brand catalog copying denial doc exhibit forecast graphic initial insult introduction itinerary logo mantra pr praise propaganda quiz advertising album alias apology audiobook audiotape brief briefing bulletin caveat cheer commercial communique condemnation criticism cue directive disclaimer enquiry epithet essay flyer gesture highlight hype identification listing literature outline preview profile query recipe rfp secret signal slang spam specification suffix symbol tab tag tale talking template thank thx tks tradename transmittal tutorial typo videoconference worksheet bombast bullshit indicator irony kudos lithograph smirk specifics tabs tel theme vocal ph rgd bs dm ed para",
  law: "adoption amendmnet amnesty annexation arbitration ballot balloting ban certification confiscation consent countersignature cross-examination curfew immigeration lawlessness libel litgation negligence non-compete non-interference privilege probation proviso re-election rehearing retrial sentencing slavery statehood stipulation sue trademark trademarking veto waiver ada csa despotism liberation secession ucc nonenforcement filibuster agreement order case law right contract election campaign policy rule security defense visa regulation constitution liberty clause permit testimony accord justice penalty permission restriction approval hearing freedom vote democracy enforcement trial amendment investigation politics privacy protection passport conviction diplomacy admission registration signing confidentiality isda epc loi dictatorship jurisdiction lawsuit nomination poa prosecution punishment republic authorization colonization deposition deregulation divorce equality extradition imprisonment injustice judgment license monarchy ownership pact patent proceedings racism autonomy citizenship compliance copyright custody deed detention discrimination dui exclusion immigration interrogation lien litigation parole proceeding revocation ruling sanction sovereignty subpoena tort treaty verdict violation voting warrant legal legitimacy guilty mediation pleading",
  work: "admin advocacy attendance baking barcoding bathing blacksmithing blowdry browsing calibration calling cater childcare co-ordination collaboration commercialization compaign conditioning conservation contracting cooking corking counterintelligence cutting detection downsizing editing engineering experiment extraction filming fixing forestry gathering gardening granting grooming hairstyling handling hauling herding hire hosting homework internship intervention keeping landscaping listening manufacture manufacturing mapping marking milling mixing modernization negotiating organizing periodizing petting procurement profession rallying re-homing re-wiring reconstruction recordkeeping redevelopment refurb remodel remodeling renegotiation restoration restructuring resupply sacking salvage sculpting servicing shave sourcing spadework spying submission tasking tooling unloading volunteering whistleblowing wrapping graduation hustle hnd nvq reball scheduling roundtable sandwicheering pvt service work job meeting process project test activity support effort conference development management operation application repair search interview research appointment education performance training practice parking procedure audit occupation study career duty task assistance planning recruiting employment maintenance printing retail shopping marketing cleaning working help care attempt use check production photography edit leadership aid operating participation inquiry inspection cooperation making filing implementation preparation exam feeding surveillance negotiation act involvement craft demonstration evaluation technique venture try circularisation advancement assessment consulting installation laundry membership metering op optimization promotion referral removal workmanship assignment consolidation convention drilling dusting endeavor fabrication modeling preparedness bottling campaigning checkout chore clean coordination demotion disposal drying examination generating heating labor layoff learning loading mining processing recruitment renovation schooling searching shipment shipping structuring teaching testing tracking tutoring wash leave patrol patronage peacekeeping qualification reconciling representation sampling serving setoff supply phd",
  mind: "admiration aggravation affinity allegiance ambition annoyance appetitie appreciation aspiration audacity aversion awareness belonging bliss bonding calmness caring certainty comprehension courage crush desperation diligence discontent disdain dismay dissatisfaction distress emotion enlightenment envy esteem excitement familiarity fancy fave fervor fixation frustration fulfillment guilt haste hate heed hindsight hopelessness hubris humiliation hurt ideal illusion incredulity intellect intrigue introspection intuition ire irritation judgement know like likes loyalty mercy mindedness mindset mirth misanthropy mischief mood morale mourning naivety outrage perseverance prejudice regret relaxation retrospect sensation shrewdness sincerity smell standpoint stupidity supposition temptation tenacity uneasiness vibe willpower wit wrath bore brainer damn doublethink experice greed heebee indignity lost lovin pep persuasion preconception pretense rage rapport realisation scare scorn solemnity stance tenterhooks wile experience idea mind opinion attention concern interest decision fun love intelligence thought knowledge faith understanding doubt expectation hope fear sense respect consciousness attitude dream hassle ideation worry feel laughter preference shame sympathy wish belief confidence patience pleasure happiness feeling memory need view look rest luck self skill ability touch favor favorite surprise focus regard trust personality talent wonder expertise honesty integrity observation vision will spite sight motive incompetence anger appetite attraction courtesy craving desire ego embarrassment evil habit horror intention misery notion perfection perspective rudeness affection bravery comfort compassion concentration confusion creativity delight disappointment discretion enjoyment friendship guess hatred imagination impression insight intent meditation motivation passion perception apprehension arrogance blame boredom conscience credence dedication despair determination dislike empathy emptiness enthusiasm fantasy forgiveness friendliness hesitation hunger ignorance instinct intimacy joy kindness panic pride recognition reliance satisfaction sentiment stress suspicion temper temperament thinking uncertainty unwillingness urge viewpoint whim willingness wisdom disgrace disregard gall hear intolerance recall shock think",
  technology:
    "api app binary broadband calculater cellfone chrome digic downloading e-reader electronics ereader firewall firmware fm gps hash hd headfone html icq imaging intranet landline mips module motherboard networking node os pathalias pdf phonne portal satelite scada simulator ssd streaming tech tibco www xbox comp eos paq sitara sprdopt vm system program link connection access network technology interconnect storage software download channel programme rom usb domain it eol browser gisb ip online pixel processor sensor bitmap console cursor display dongle dsl dslr iphone mac pc plotter popup adsl beta buffer cache chromatograph coding encryption gis interface irc login microcomputer programming seo telephony terminal toolbar transmission upgrade url usenet webpage yahoo insert loop simulation visualisation visualization pos uth",
  play: "amuse baiting billiard billiards birding bodybuilding carnival celebration classic crapfest dressage embroidery festivity fresco gaming handcraft hockey humor humour juggling kidding kung masquerade mmog musical opera origami padmasana poker quilling rhythm roughhouse sailing sitcom snorkeling stunt sumo tennis tune bullseye caper chord multiplayer prelude rave schtick scoring shoot spell fives game show art wedding goal target chess dating play yoga round scene competition sport magic entertainment adventure victory joke trick kaoshikii applause beat cast concert contest miracle appearance blessing drama episode exhibition fair farce fashion golf hobby match pacman amusement animation ballet calligraphy casting castling collage comedy disco exercise festival fishing gambling jazz jitsu jiu leisure nightlife parade pilates raffle soccer spaceflight tournament diversion mma playing rally tourism",
  risk: "aberration absurdity blackout blowout blunder botching breakdown bungling conundrum controversy disrepair disruption folly fraud glitch handicap hardship hazard hindrance impasse impediment inconsistency inconvenience lapse leakage mis-match obstacle obstruction omission ordeal outage peril pitfall plight rift runaround shortage spoilage turmoil understaffing unemployent weakness semi-sketchiness whoopsie misdirection buster problem issue risk trouble error lack difficulty mistake failure tension fault mess scam hoax incitement extinction exposure aftermath deterioration dilemma inability absence imbalance overflow abomination burden complication defect deficiency downside fallibility flaw instability misfortune scandal setback vulnerability fuss leak miss subterfuge",
  culture:
    "abstinence affectation anti-proliferation antisocialism brinkmanship burial cabalah ceremony chauvinism civilization conformity cruelty divinity eid ethic ethicity ethnicity fanaticism feminism fetishism formality futurism goddess governance grace heritage islamophobia lasciviousness misogyny mysticism myth non-violence norm palmistry politeness polygamy righteousness sensuality socialism socialization spirituality sub-culture temperance transcendence upbringing utilitarianism devil feng mainstream militarism mommism moral nonrespect paedophilia pedantry polite purus'a reign shastra shui vaastu yorkedness anti-americanism peace marriage style culture relationship behavior gender custom morality religion tradition reputation hospitality unity beauty sex funeral identity reconciliation soul professionalism vice god homosexuality sin behaviour cubism engagement legacy lifestyle memorial nationalism nationality philosophy etiquette fascism honor hypocrisy ideology karma romance solidarity symbolism worship avant kevalam kosa nam manliness obedience overture",
  logic:
    "abstraction astrology astronomy combination criteria criterion equation fallacy falsehood forensic gemology genealogy generalization geopolitics likelihood mathematics matrix over-generalization paradigm resubstantiation similarity synthesis validity simplification solving reason fact example basis difference choice solution theory evidence analysis truth comparison possibility alternative estimate conclusion consideration correlation cause factor science concept calculation clue indication logic mystery proof principle implication finding category kind sort type variety instance meaning origin relation circumstance context distinction essence justification premise assumption contrast discovery discrepancy methodology phenomenon biology chemistry consensus equivalent formula misconception probability recalculation scrutiny speculation substantiation survey conjunction innovation invention parameter misunderstanding",
  action:
    "accumulation activation adaptation avoidance bind biting boost breathing cancellation chew churn click compression contraction convergence crack dissent diversification embrace endorsement find gasp halt hanging interaction intercourse kick kiss knock lurking marrying matching mobilising muster occurrence pairing pat picket pledging prevention re-boot re-run re-start rebirth refill renewal reopening reorg repeat retention scratch scratching send settle shrug sitting slam snap soaking split spraying stare substitution synchronization transformation transmutation tuning twist watching bound discrediting dissipation do drip entered found give inclusion intake let mitigating orientation proliferation pry puffing repition scanning scooping scramble see sent shedding snub solicitation spree synch toss uppercasing following change increase addition division cut adjustment impact demand challenge rescue influence initiative breeding decline creation exchange termination acceptance changing growth hold holding reintroduction alteration appeal bang absorption breaking build buildup chlorination closure discharge disappearance disintegration draw encounter fix fold hiding ordering poll pre-order preorder raising reading reduction separation sharing sit sleeping slip smile smoking smuggling spread stabilization suspension taking transition usage withdrawal basking catch cease hug inversion picketing pose prod reach rejection reversal rip sacrifice striking rollback",
  result:
    "blowback enhancement fate improvement outgrowth survival godsend oscar result benefit opportunity chance effect loss success advantage consequence outcome resolution merit accomplishment convenience destiny extension achievement breakthrough completion defeat downfall fame prestige ramification repercussion surplus",
  plan: "alignment contingency ploy quest regimen safeguard stategy option requirement responsibility purpose selection strategy mission provision commitment method plot tactic priority obligation arrangement reservation warranty guarantee guaranty objection exception control means sake behalf scenario aim assurance offering prospect advisory committment gambit objective precaution proposition routine scheme setup modus must necessity operandi protocol",
  property:
    "accountability accuracy ambiance amenity approved avail brightness brunt bustle clump coincidence coloration colour complexity compromise conditon credibility deliciousness dependence dependency deviation discipline domination durability dynamics effectiveness eligibility emphasis expectancy flair freshness greatness hierarchy inferiority inequity irregularity luxury manifestation monotony normality obscurity potentiality predominance proficiency regularity responsiveness seriousness stamina stature superiority supremacy tendency texture transferability triviality ubiquity useability vacancy vastness visibility weirdness auspices coarse convience decided duplicity dynamic echelon endangered entery entire epitome extra fake gamut given glob gray grey hallmark ilk jumbo macho mater new normal open oppositon predisposition pretext quiet quietness red resemblance residency rut seclusion sham solid stardom static sturdy tradeoff trifurcation unconsumable unilevel unprofessionalism varietal warm wrong threatened topline state quality other situation source detail version subject condition color standard design status role reserve affair capability property background aspect being presence resource sector reality utility safety stability manner pattern strength complex default function feature rating reception special accessibility availability coverage high mode potential alternate diversity efficiency flexibility hardness original welfare backup blank ease excellence existence fit functionality opposition optionality popularity ambience bad black blue brown casual charm composition conduct consistency constraint dominance duality empowerment golden goodness grandeur green gross harmony importance reliability sensitivity simplicity tint viability virility corporate dry favour foster limitation mix negative nude occupancy output reflection remains remnant reversion setting spare stripe trend void quo",
  symbol:
    "adn be cdwr cec ces chrissake cpim da ecp eesi ews ff fuck g garde gee gi gmat heck j ld lo ls majeure mo mopa mtle mtm muni mvb nt ntkb nwp oc ofo ole pa parama pgt plt qe qf quadra que r rnr rp sci sonus sp sr ste stl tau tc tca tee this tm tms udc uin v var verde vpp wa we white wsi ye p a x b per c d f aa ss con obsf ca eei ga gda cp ena gtc gtee iv loc nice rac e ets fi h hpl po prc pse q s tva ubs z darn iso mad no phy primary to",
};
export const qualities = {
  giant:
    "gargantuan macro immense great vast grand fat major overwhelming extensive monumental tremendous maximum super",
  tiny: "undersized wee minimum slight minor dwarf least compact minimal microscopic miniscule",
  long: "ample multi-compartment rambling many more much most several additional extra multiple numerous double unlimited infinite substantial considerable broad endless lengthy spacious extended",
  short: "few less limited tight half partial quarter overcrowded cramped",
  tall: "gangly deep upper steep thick",
  flat: "level shallow low",
  metal: "ferrous",
  heavy: "laden mass",
  bouncy: "supple mushy spongy soft happy excited fun funny comfy cuddly flexible",
  stationary: "idle permanent stuck set",
  slippery: "slimy silky smooth fluid",
  sticky: "abrasive scratchy rough",
  conveying: "active ongoing forward busy direct",
  stone: "hard",
  fast: "automated supersonic quick mobile express rapid",
  sleeping: "dead tired pre-killed",
  sturdy: "non-crumbly strong powerful impenetrable armored robust",
  shy: "afraid worried",
  candied: "sweet",
  checked: "organized detailed digital technical",
  rainbow: "creative weird unusual crazy diverse",
  origin:
    "albanian alexandrine belgian carribean chilean filipino jordanian kuwaiti latino libyan mongolian non-arab nordic panjsheri portugese saxon siamese swiss taiwanese texan trinidadian turkish venezuelan american iraqi indian arab chinese egyptian pakistani palestinian french iranian israeli canadian afghan saudi asian italian british irish japanese tamil german syrian mexican spanish lebanese russian thai vietnamese european african ethnic racial cuban english jamaican norwegian arakan argentinian bangladeshi caucasian fallujan latin malaysian moldovan philippine sinhalese alaskan arabian aryan australian balochi bosnian brazilian caribbean czech greek kurdish lankan nepalese parisian pashtun scottish sicilian sinhala sri swedish native",
  place:
    "adjacent coastal distant downtown earthly in innermost intrastate isolated landlocked mediterranean mountainous nationwide out outdoor overland planetary residential secluded side sided southeastern spacefaring spatial statewide suburban upstairs under widespread atlantic local national international global close western northern central foreign front middle above outside regional southern internal outer eastern near west inner urban east far back polar naval further lunar arctic external inside northeastern rear remote aerial domestic indoor north rural south downstream hind metro nearby transit tropical underground below bottom continental cosmic geographical maritime northwest offshore opposite outward overseas southwestern streamside transatlantic capital worldwide",
  time: "advance dated delayed diurnal emphemeral ended eventual eventually everyday fifth fisrt fleeting imminent inaugural intial intra-day lasting lifelong memorial mid newfound nineteenth nocturnal opening pending post-accident post-chavez post-op post-saddam pre-arrest pre-university pre-war punctual quarterly recurrent repeat seasonal simultaneous soon transitional uninterrupted vintage underway new last first old next early second late former recent final current past daily modern prior third initial previous weekly immediate future monthly present historical latter timely advanced frequent upcoming used ultimate due done prompt gone finished annual chronic fourth subsequent aged brief contemporary temporary yearly ancient antique constant historic instant interim outdated overdue post-war pre-meeting pre-owned routine aforementioned classical expired forthcoming hourly indefinite medieval occasional ole preliminary premature provisional sixth sporadic sudden traditional updated persistent intermediate",
  quantity:
    "aggregate aplenty basis bountiful countless couple excess fractional lack marginal meager metric numerical par peak remaining rife sample scarce sized solo spare utter lo same other only whole entire enough single total complete various average separate alone overall net collective equal comprehensive moderate adequate b dual lone medium mere record rest select sole sufficient w",
  quality:
    "advantaged approachable beneficent breathtaking brill calming charming classy constructive dazzling eminent exquisite favourite finest fitting gorgeous graceful gratifying handsome harmonious heartwarming homey laudable laudatory majestic neighborly optimal passable pleasing preeminent preferred premier prestigious profound rejuvenating respected restful rewarding sensational splendid stellar stunning succesfull supportive terrific uplifting valiant vivid choice phat swell good nice excellent amazing fine wonderful awesome perfect beautiful fantastic pleasant glad favorite supreme lovely successful decent outstanding positive okay fabulous proud superb satisfactory acceptable enjoyable impressive superior welcome ok fair interesting appropriate proper lucky kind quality comfortable exceptional extraordinary fascinating incredible marvelous welcoming accommodating beloved delightful exciting favorable memorable suitable adorable agreeable alright beneficial fab flawless ideal impeccable pretty spectacular tolerable worthwhile worthy amusing astounding attractive bella brilliant compelling desirable entertaining favourable fortunate gracious inspiring lovable magnificent mesmerizing phenomenal preferable reputable respectable satisfying soothing unbeatable convincing distinguished honorable imposing inspired noble relaxing renowned vaunted",
  negative:
    "alarming apocalyptic belittling bleak brutal burdensome condescending counterproductive crap damaging deathly depressing despective detrimental dingy disappointing disastrous discouraging discourteous disrespecting disruptive disturbing dodgy doltish downtrodden farcical gimmicky grotesque heartbreaking heartless hellish horrendous impolite incoherent inconsiderate inefficient inhuman insane insensitive insidious irrational lousy meh misleading monotonous murderous needless nonsensical outrageous pesky pointless preposterous provocative ramshackle ratty rotten ruthless sadistic shameful shitty shocking shoddy spoiled stale sub-par subpar superficial trashy troublesome unbearable uncaring uncomfortable undesirable unfavourable unforgivable uninspired uninteresting unpalatable unpleasant unreliable unsafe unsociable unsuccessful untrustworthy unwanted upsetting vacuous worrisome worrying concerning fraught obtuse startling unsolicited bad poor rude horrible dangerous terrible sick awful ridiculous stupid cruel violent negative disappointed gross dumb crappy unpopular annoying degenerate dire insulting mediocre nasty useless corrupt devastating disgusting distracting dysfunctional frustrating miserable offensive over-rated ugly untalented absurd adverse boring catastrophic confusing defunct destructive embarrassing evil grim harsh hopeless horrific inappropriate ineffective inferior lackluster lame ominous perverted regrettable repulsive senseless stressful tragic troubling unacceptable unfair unfortunate unprofessional deadly erratic fatal hectic invasive lax lethal limp retarded unruly",
  mood: "adventurous amused apathetic apologetic appalled ashamed astonished avid bereaved boisterous brazen careless charitable combative content depressed desparate discouraged disgruntled entertained feisty flattered flirty flustered giddy gloomy goofy hateful heartbroken impatient intrepid irate jealous kindly loathe meek mystified nostalgic nuts oblivious paranoid placid prideful pushy rambunctious receptive relieved sincere skeptical smug snooty sociable sympathetic tearful tense thrilled tolerant unapologetic uneasy vigilant watchful aspirational insatiable probing prudish quixotic reclusive surly sure sorry willing pleased concerned aware impressed relaxed confident determined grateful surprised eager patient unsure shocked confused romantic serious peaceful ambitious careful compassionate courteous suspicious caring committed desperate frustrated hopeful humane lonely polite sad unhappy arrogant dedicated delighted dissatisfied embarrassed hospitable humble keen lazy obsessed personable reluctant secretive upset amazed annoyed apprehensive argumentative bored conciliatory conscientious convinced cynical emotional enthusiastic focused fond generous gullible hesitant hysterical naive offended optimistic overbearing respectful thankful troubled unaware uncertain undecided understanding unfriendly vain",
  value:
    "broke bullish discounted lucrative over-priced pricy prudential refundable spendy thrifty transactional uninsured unpaid unpriced wealthy worthless cheap free expensive reasonable worth affordable overpriced dear rich wholesale inexpensive financial economic commercial bankrupt costly fiscal pricey upscale affluent discount non-commercial payable profitable promotional valuable economical luxurious midmarket precious priced reimbursable rental",
  society:
    "anti-army anti-bush anti-democratic anti-gay anti-india anti-indian anti-israeli anti-muslim anti-shiite anti-shipping anti-trust antiwar authoritarian baathist bureaucratic communistic congressional counter-cultural counter-terrorism demographic discriminatory election expeditionary forbidden hawkish hegemonic hierarchical holocaust-esque humanatarian humanitarian inalienable incarcerated islamist jihadi journalistic leftist licensed martial multi-nation nationalist neo-nazi neoconservative non-social non-violent nonjudgmental officiol olympic oppressive organizational outcast parliamentary populist pro-palestinian pro-same pro-zionist progressive regulated royale secessionist senatorial societal socio-political totalitarian undeclared unlawful unofficial unrestricted unweaponized zionist bolivar logistical non-microsoft permissive prescriptive procedural united professional military political legal public federal general private senior social corporate civil official executive presidential republican administrative criminal illegal regulatory chief civilized revolutionary communist democratic educational industrial liberal diplomatic electoral legislative academic civilian conservative governmental judicial municipal territorial admin advisory anti-american anti-ship civic constitutional contractual fascist imperial lawless multi-national postal pro-india provincial renegade representative tribal undergraduate controversial elite extracurricular strategic sr",
  belief:
    "baptist blessed churchy devout ethical heavenly idelogical ideological kosher liturgical masonic methodist mormon mystical neoplatonic non-moslem pagan parochial salafi scriptural theocratic theological transcendent transcendental wahhabi islamic sunni muslim shiite moslem religious holy spiritual halal fundamentalist moral christian jewish hindu shi'ite fanatic satanic secular crowleyan psycho-spiritual sacred saintly sectarian shia",
  identity:
    "avian bald bareback behavioral bisexual born childish divorced elder freelance furry hippie homosexual horse interracial lay maternal newlywed non-veg parental skinned teen teenage womanish assistant human personal female gay sexual bearded fellow male naked own cultural individual equine married polygamous unemployed effeminate feathered non-human retired blonde bridal sexy underage vegan vegetarian",
  force:
    "ballistic bustling forceful hardcore intensive potent rampant relentless semiautomatic unrestrained mighty extreme armed competitive severe militant terrorist radical dominate critical defensive dominant intense substantive inhibitory deliberate explosive formidable strict tactical semi-automatic electrostatic glaring transformational fucking very so",
  health:
    "agonizing anemic benign blooded cancerous cardiac circulatory coagulated cognitive crippled cutaneous demented dizzy drunken dying excitatory fertile fertilized forensic gastric genetic handicapped holistic infected inflammatory inhalable injurious itchy malignant neonatal non-hodgkin poison poisonous rabid renal reproductive sensory sterile stricken symptomatic therapeutic thermal umbilical unconscious unexercised unfertilized unhealthy untreated viral virile virulent wholesome addicting addictive intoxicating psychic psycholical psychological bicuspid medical healthy biological physical well blind bloody dental mental vital toxic chemical nuclear painful atomic biochemical drunk ill nutritional pregnant infertile neurological schizophrenic spinal wounded alchemical aortic cortical diagnostic glandular ingrown injured natal painless preventive sensitive surgical urinary veterinary mortal recessive",
  skill:
    "analytical apt authoritative clueless commonsense dependable diligent discriminating educated eloquent employable encyclopedic enlightened executable expert fixable functioning inexperienced informed instructive intelligent literate methodical proficient prudent seasoned sensible shrewd specialist trainable undereducated unemployable unknowledgeable untrained virtuoso workable persuasive solicitous worldly able effective responsible reliable knowledgeable smart unable efficient capable useful wise qualified skilled experienced talented ready thorough consistent informative communicative handy intellectual prepared eligible ignorant incompetent innovative intuitive meticulous practical certified investigative responsive sophisticated specialized trained",
  truth:
    "affirmative artificial biased bogus conceivable credible definitive detectable dubious empirical evidentary experimental guaranteed hyperbolic intentional justified manifest misinformed ostensible phoney pretend probable rational reasoned rightful semi-objective speculative suppose tentative undeniable undisputed unmistakable unrealistic untrue vague veritable real wrong certain true correct honest actual accurate false pure exact authentic innocent obvious absolute fake legitimate unknown alleged evident known valid apparent approximate imaginary incorrect legit notional definite dishonest genuine implicit logical mistaken mythical precise realistic sketchy suspect unconfirmed virtual",
  rarity:
    "abnormal accidental changeable classic distinct freaky miscellaneous nonconventional nondescript nonexistent normall obscure repeatable singular spontaneous stochastic uniform unheard unparalleled varied different special particular common normal similar unique original popular usual regular basic standard familiar custom rare typical such specific alternative alike like famous alternate distinctive distinguishing eerie mainstream mysterious predictable silly surprising unbelievable uncommon unexpected universal unprecedented unpredictable",
  size: "core focal foremost imperative indispensable notable pivotal principal seminal nessasary non-essential principle max important main top key necessary significant prime fundamental crucial essential primary lead prominent unnecessary urgent influential meaningful nonessential secondary trivial",
  difficulty:
    "actionable contentious grueling inconvenient optinal pressured reachable rigorous strenuous trying unavoidable unclear unreachable untouchable possible easy likely difficult impossible convenient simple potential challenging unlikely complicated tricky viable accessible complex elementary feasible inevitable intractable straightforward understandable unthinkable",
  style:
    "accented architectural artsy asymmetric audio bent blak botanical bready browned brownian cajunish chewy comic concentric conversational cosmetic creme crisp crispy cubist curly delectable descriptive dilute disproportionate diy dried elaborate epic expressionless feathery filling flashy flavored flavorful flavorless fledged fluffy freewheeling fuzzy geometric handwritten homely homestyle iconic indie ironic linguistic luster mannered material milky mod modest motley orwellian perishable phenological picked poignant pre-fab pre-fabricated primitive proverbial pyrimidal quaint roast rosy salty scrummy scrumptious shakespearean shaped slant slanted spartan spruce stilted stylish succint succulent sweeping symbolic synthetic tangible tasteful telegraphic tidy touristy twisted unpretentious vanilla vocal worn absorbing coiled dumpy fit gaunt lean liquid lopsided molten mousey orthographic revealing tee touch trenchant whitish skinny shady natural fresh clear cool formal cute bland asymmetrical artistic dramatic conventional mathematical minded scientific straight strange electronic fancy fashioned messy neat odd ordinary random exotic generic homemade impressionist optical subtle technological uneven visual acrylic animated casual elegant graphic melodramatic organised sleek wavy bitter burnt choppy crude ecological environmental juicy mild overcooked plastic raw sour spicy sunny tasteless wordy yummy",
  relation:
    "acquainted akin applicable attributable based catalytic causal cellular cohesive coincidental concerted conjunct contrary converted coupled cross-functional defining dependant derivative inseparable instrumental integral interactive intermediary interpersonal intertwined intrinsic irreconcilable irrelevant oriented parallel pertinent preferential underlying unrelated battery dth fated freakin nat outright prone putting redlined run severly sight treat involved related subject about mutual equivalent joint relevant ulterior dependent compatible identical intercompany respective unitary affected associate associated bilateral comparable inclusive inherent integrated intimate mixed opposed proprietary residual together tripartite looking proof sheer spot tip",
  state:
    "apprised awash bugless carless classified cocked complicit contactable covered cut desisted devoid disappeared disposable dispossesed existent exposed extinct faced fitted hung occupied packed ported proofed repressed riddled settled trapped unaffected uncommitted uncontaminated unequipped unexplored unheeded unmanned unmolested unorganized unprocessed unresolved unresponsive unscreened unset unspecified unspoken untouched unturned veiled vested void zipped adjustable leaky peregrinate threatened traceable transferable treated wireless obligated available safe confidential online privileged missing secure on conscious rid vulnerable empty endangered guilty homeless secret bare covert inoperable lost manned noticeable off posted stable uncensored unnamed alive anonymous awol barren bound captive insecure renewable shut unchanged unconnected uncut wasted automatic crowded hookless inclined laid migratory non-approved seperate steady",
  fragile: "feeble shaky unstable unsteady weak",
  flying: "magickal magic",
  noisy: "audible bass resounding shrill squeaky stereo",
  slow: "slowed",
  young: "yound",
  light: "portable",
  wet: "humid soaking watery",
  sharp: "pointed prickly thorny",
  broken: "smashed shattered",
  square: "sq",
  glowing: "reflective",
  icy: "chill freeze",
  fabric: "silk micro-fiber",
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

// Additional headwords from the British National Corpus. Laboratory and ridge
// already use destination and terrain models in surfaces.ts.
const britishNouns = {
  person:
    "academic ancestor archbishop attacker auditor bastard bishop bowler capitalist carer chancellor chemist colonel communist competitor constituent councillor counterpart darling democrat distributor earl feminist goalkeeper headmaster housewife inhabitant jew keeper lad landowner learner lecturer lordship magistrate majesty mistress monk motorist newcomer offender opponent organiser pensioner porter practitioner promoter psychologist purchaser republican saint senior shareholder socialist solicitor spectator sponsor steward striker substitute sufferer surveyor theorist treasurer unionist vicar virgin widow",
  group:
    "bureaucracy commons commonwealth constituency electorate elite empire faculty grouping kingdom league manpower ministry parish personnel regiment squad troop",
  time: "dawn daylight debut ending fortnight lunchtime maturity outset renaissance succession wartime",
  place:
    "asylum borough cemetery clearing courtyard frontier locality mainland quarry refuge surrounding",
  route: "bend boundary corridor junction passage queue trench tunnel upstairs",
  motion:
    "circulation climb curl descent drift expedition footstep impulse mobility momentum procession reverse thrust velocity voyage",
  conflict: "boom breach disagreement disturbance explosion offence raid riot robbery unrest",
  money:
    "bargain commerce expenditure export import inheritance mortgage pay pension profitability quid repayment shilling taxation treasury voucher wage",
  number:
    "acre bulk calorie census density diameter dimension excess few hectare incidence litre measurement prevalence quota ratio",
  body: "ankle brow chin colon corpse elbow forehead hip receptor skeleton tear vein wrist",
  medical:
    "abortion agony antibody anxiety counselling diagnosis fertility heroin mortality nursing pill plasma prescription rehabilitation serum sick syndrome tumour ulcer x-ray",
  food: "brandy flavour produce whisky",
  nature:
    "acid atom bacteria beast electron enzyme galaxy harvest holly hydrogen ion lake lawn mammal meadow molecule mutation nucleus ozone particle pest pond quantum sediment stem sulphur vegetation woodland",
  building:
    "abbey academy cathedral cellar classroom dome drainage dwelling institute manor monastery nursery polytechnic ruin terrace villa",
  object:
    "arrow basin bin bow bracket compartment decoration doll drain fibre fitting fragment fringe heap helmet ivory knot lid lump make-up overall patch polymer portfolio remain residue skirt sock specimen stitch strand t-shirt tobacco trouser vat whip",
  communication:
    "advertisement biography booklet broadcast circular critique diagram dialogue discourse echo edition gaze glance glimpse gossip graph illustration manuscript memorandum mention multimedia narrative nonsense noun publicity publishing questionnaire quotation rhetoric script shout silence syllable telecommunication tone transcription utterance verb vocabulary",
  law: "accusation charter covenant decree entitlement exemption injunction inquest legislation licence pardon plea precedent presidency referendum statute tribunal",
  work: "agriculture appraisal co-operation computing dismissal farming labour liaison monitoring productivity redundancy resignation seminar supervision undertaking unemployment",
  mind: "anticipation bias calm contempt curiosity fury gloom grief inhibition inspiration optimism outlook pity preoccupation reluctance resentment stimulation stimulus want",
  technology: "desktop machinery mainframe mains monitor telly voltage workstation",
  play: "boxing championship final marathon midfield recreation rugby semi-final swimming wicket",
  risk: "caution corruption decay deprivation disadvantage exile exploitation isolation neglect nuisance restraint",
  culture:
    "bible communism creed doctrine geography gig gospel honour independence knitting literacy mosaic motif poem poetry portrait pottery realism rehearsal ritual sketch sociology solo spectacle theology tribute verse",
  logic:
    "ambiguity analogy arc array axis classification conception contradiction contrary differentiation equilibrium hypothesis parallel physics reasoning symmetry variable variation vector",
  action:
    "abolition backing clearance consultation continuation conversion decision-making doing dressing emergence excavation fluctuation formation formulation grasp grin insistence integration laugh manipulation modification placement possession preservation print privatisation privatization proceed projection refusal relate repetition reproduction revelation sigh washing",
  result: "attainment concession glory revival salvation triumph win yield",
  plan: "configuration curriculum framework reform",
  property:
    "accordance attribute characteristic clarity competence continuity dignity disposition distortion extreme favourite inequality innocence intensity make odd odour particular precision relevance sexuality short significance spectrum trait urgency variant virtue",
} satisfies Partial<Record<keyof typeof concepts, string>>;

const britishAdjectives = {
  quality:
    "astonishing competent decisive encouraging enhanced glorious honourable improved invaluable marvellous remarkable sound systematic winning",
  origin: "alien indigenous polish",
  place: "inland interior marine metropolitan neighbouring surrounding",
  time: "coming continued continuing continuous established eternal full-time gradual long-term old-fashioned part-time prolonged prospective repeated short-term successive up-to-date waiting",
  quantity:
    "added combined estimated excessive increased increasing insufficient lesser proportional quantitative reduced statistical supplementary surplus",
  negative:
    "appalling awkward doubtful dreadful foolish grave harmful inadequate notorious petty redundant stolen unreasonable wicked",
  mood: "cheerful desired helpless passionate unwilling",
  value: "accounting luxury monetary paid retail sterling trading waste",
  society:
    "accused allied appointed bourgeois clerical co-operative colonial compulsory departmental disciplinary elected institutional labour managerial managing mandatory middle-class ministerial occupational ruling socialist statutory voluntary working-class",
  belief: "divine just orthodox papal philosophical",
  identity: "amateur elderly feminine resident",
  force: "acute striking vigorous",
  health: "bodily clinical deaf immune nursing oral psychiatric sore tender terminal",
  skill: "clever imaginative incapable organisational productive thinking vocational",
  truth:
    "abstract ambiguous arbitrary coherent comparative conceptual expected explicit marked nominal objective perceived plausible so-called subjective supposed theoretical",
  rarity: "bizarre novel peculiar unfamiliar well-known",
  size: "head large-scale leading",
  difficulty: "liable optional required restricted restrictive",
  style:
    "aesthetic decorative fashionable gothic informal linear literary mechanical pale photographic printed spoken verbal video-taped written",
  relation:
    "agricultural archaeological binding characteristic complementary corresponding depending differential exclusive geological grammatical indirect irrespective lexical molecular organic relative rival semantic sociological structural syntactic",
  state:
    "absent agreed applied approved attempted balanced changing chosen controlled developed developing distributed evolutionary existing given growing intact intent lacking manufacturing planned proposed renewed resulting revised selected shared specified supporting unlike vacant variable varying",
  fast: "dynamic running swift",
  slow: "walking",
  tiny: "minute",
  flat: "horizontal slim",
  firm: "stiff",
  tall: "raised",
  "self-propelled": "driving",
  awake: "living",
  bouncy: "lively",
};

const concrete = new Map<string, string>();
for (const [parent, names] of [
  ["juice", "brandy whisky"],
  ["lettuce", "produce"],
  ["coin", "quid shilling voucher"],
  ["dog", "mammal"],
  ["tiger", "beast"],
  ["beetle", "pest"],
  ["wetland", "lake pond"],
  ["bush", "holly vegetation"],
  ["tree", "woodland"],
  ["pipe", "drain drainage"],
  ["rope", "knot"],
  ["stairs", "upstairs"],
  ["bridge", "corridor passage"],
  ["ramp", "descent"],
  ["playground slide", "slide"],
  ["ladder", "climb"],
  ["bucket", "bin vat basin"],
  ["trousers", "trouser"],
  ["crate", "compartment"],
  ["rope", "whip"],
  ["board", "lid"],
  ["metal plate", "bracket"],
  ["rock", "lump fragment"],
  ["fabric", "patch"],
  ["cloud", "ozone"],
  ["fabric", "sock t-shirt skirt fibre overall"],
  ["book", "bible booklet manuscript biography"],
  ["bell", "echo"],
  ["television", "monitor telly"],
  ["iron", "machinery"],
  ["stone", "sediment"],
  ["ball", "rugby"],
  ["ball", "doll"],
  ["wall", "boundary"],
  ["tower", "cathedral abbey monastery manor villa"],
  ["steel block", "helmet"],
  ["paper", "memorandum questionnaire circular"],
  ["bottle", "serum"],
  ["gem", "triumph win"],
  ["wood", "balsa"],
  ["net", "mesh"],
  ["steel block", "cadmium chromium"],
  ["metal plate", "armour clamp"],
  ["cannonball", "bullet"],
  ["foam pad", "styrofoam insulation"],
  ["board", "slat"],
  ["parachute", "cape cloak"],
  ["speaker", "headfone"],
  ["bush", "heather laurel gorse tussock"],
  ["cactus", "hoodia caralluma"],
  ["flower", "wildflower phlox"],
  ["book", "ereader e-reader"],
  ["fabric", "fleece garment apron"],
  ["jar", "pesticide"],
  ["bottle", "varnish"],
  ["bag", "pouch"],
  ["horse", "hoss"],
  ["parrot", "amazon"],
  ["bird", "phoebe birdie birdy redwing cuckoo meadowlark"],
  ["dog", "apso lhasa doberman pinscher shih tzu"],
  ["cat", "tom"],
  ["hamster", "hammy hammie"],
  ["guinea pig", "cavy"],
  ["worm", "bloodworm"],
  ["lobster", "crustacean"],
  ["fish", "capelin gardnerus gourami krib tankmate saithe whiting"],
  ["truck", "convoy"],
  ["car", "hooptie"],
  ["taxi", "minicab moto"],
  ["ship", "cruiseline"],
  ["snowmobile", "skidoo"],
  ["trailer", "trailor"],
  ["juice", "ale ipa liquor esa mimosa"],
  ["milk", "dairy"],
  ["rice", "arancini riso risotto thali"],
  ["pizza", "calzone"],
  ["burrito", "chimichanga donair morelias"],
  ["bread", "laffa"],
  ["soup", "mush"],
  ["cake", "sinnel"],
  ["pudding", "mousse semifreddo"],
  ["seafood", "ceviche scampi"],
  ["chicken", "pekin"],
  ["sausage", "saltimbocca"],
  ["pasta", "parmigiana"],
  ["phone", "cellfone phonne landline"],
  ["plank", "decking"],
  ["crate", "baggage"],
  ["pipe", "duct"],
  ["rope", "cordon"],
  ["fence", "enclosure"],
  ["tree", "cottonwood"],
  ["cloud", "fume"],
  ["ball", "bullseye"],
  ["stairs", "doorstep"],
  ["steel block", "handcuffs"],
  ["ice", "frost"],
  ["cabinet", "headboard"],
  ["ladder", "climbing"],
  ["spring", "bounce leap"],
  ["bell", "ding"],
  ["boat", "hull"],
  ["fan", "ventilation"],
  ["shrimp", "daphnia"],
  ["atv", "wheeler"],
  ["coffee", "colada"],
  ["kebab", "kabob satay"],
  ["sandwich", "wrap"],
  ["hamburger", "patty"],
  ["lettuce", "salatim"],
  ["spinach", "saag"],
  ["taco", "relleno"],
  ["donut", "puff"],
  ["soda", "refreshment"],
  ["cheese", "tofu"],
  ["cucumber", "vege"],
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
    "accountant actress apprentice bodyguard builder businessman captain caretaker carpenter cashier cowboy crusader dj explorer fitter grandfather grocer guitarist helper herbalist infant jester laborer landscaper lifeguard magician maid peasant philosopher pirate poet prince princess rescuer robber rogue sailor skater tailor toddler veterinarian warrior brute watcher mulla mullah friend customer person child man girl kid vet woman doctor baby parent student police soldier boy judge officer teacher adult father dad tourist trader attorney worker mom citizen lawyer mother pilot dentist lady human mechanic author chef king neighbor reporter surgeon vendor visitor brother instructor player artist astronaut guard professor scientist traveler musician sister waiter waitress broker engineer journalist secretary therapist neighbour count server companion dancer deputy grandma grandmother historian passenger thief writer ballerina bartender cop detective editor hero merchant ranger researcher runner salesman spy technician teenager youngster buddy burglar clerk clown counselor diner electrician emperor farmer florist mayor nurse painter pal performer physician plumber policeman principal queen rancher reader salesperson scholar seamstress sheriff traveller baker guardian",
  animal:
    "beast mammal pest badger calico camel crawfish dinosaur dogs flea fox gorilla heifer lizard lynx mole moose mutt prawn ram scorpion serpent snail tabby weasel zebra bat cockatoo hornet macaw mosquito ostrich plover swallow woodpecker eagle shark whale catfish cod haddock halibut herring piranha salmon sardine apso birdie birdy bloodworm cavy crustacean cuckoo doberman gourami hammie hammy hoss krib lhasa meadowlark pekin pinscher redwing shih tankmate tzu amazon gardnerus tom capelin whiting phoebe saithe daphnia cat dog horse wolf bird snake fish chicken rat rabbit bear hamster kitten mouse parakeet puppy worm pig chick cow crab hen budgie pup python ray buck animal pet bug civet reptile silkie predator guinea silky sussex lobster shrimp creature insect butterfly cockatiel duck bee dove finch rooster fly parrot pigeon turkey wasp elk giraffe monkey rodent sheep beaver chameleon cricket earthworm elephant goat kitty lamb lion mare pony shepherd ant bull calf cattle chihuahua deer gerbil opossum roach spaniel betta bass tuna killifish loach seal frog critter degu cichlid lineatus beardy blackworm clownloach cocker cory flatfish killie killy prey ringneck steer trotter appy dempsey checkerspot",
  vehicle:
    "barge canoe destroyer ferry houseboat liner sub bicycle limousine motorcycle rv subway lander ufo cruiseline hooptie minicab skidoo trailor wheeler convoy hull car tank bus ship train vehicle plane truck helicopter boat bike auto coach lifeboat submarine aircraft ambulance cycle jet taxi rocket shuttle airplane cropduster airliner interceptor spacecraft tanker freighter trailer cab tractor camper limo metro pickup suv tandem van wagon tug vessel",
  food: "apple asparagus banana batter berry bun burrito butter cabbage cauliflower celery cereal chorizo coconut coleslaw cracker crepe croissant cucumber dough feast flour garlic gelato ginger gnocchi herb jalapeno kale mango meatball nigiri oatmeal orange parmesan pasta pastry pepperoni picnic plantain popcorn pretzel pumpkin quesadilla ration romaine sirloin spaghetti spinach strawberry sweet toast tomato waffle wheat yam morelias mousse food dinner meal lunch meat pizza breakfast cake burger salad sandwich cheese steak sushi cream treat pie sausage snack chocolate dessert rice salsa feed fruit vegetable bacon bagel beef bread corn entree pork potato bean bite grain onion seed taco appetizer bait candy cookie donut ham hamburger lettuce pancake pea pepper queso seafood broccoli brunch buffet carrot flatbread hay honey hotdog kebab mayonnaise millet peanut pudding salt sashimi sugar sundae tortilla walnut gravy soup brack",
  money:
    "loot treasure diamond pearl money dollar cash currency penny prize gem finances medal coin dime fortune quarter sales",
  building:
    "keep stronghold hotel building cabin barn house palace shelter hall garage restaurant school hospital church clinic embassy apartment shed condominium pyramid",
  technology:
    "cellphone conveyor smartphone switchboard timer fridge kiln probe robot wiring disk lightbulb spotlight e-reader ereader cellfone phonne headfone phone tv camera generator laser telephone satellite computer laptop machine engine modem device tablet pager compressor equipment screen program software booster clock radio switch television amp stereo battery cd heater lamp motor detector dvd microwave radar blower vent ventilator pos uth",
  route:
    "avenue dock driveway gaps walkway ramp step street road track path highway trail bridge rail boulevard curb lane slope",
  nature:
    "blaze bog wetland iceberg seas bubble saltwater sunlight dust lava fossil peat sludge oil egg mountain rock branch soil earth nest smoke dirt fire shower draft ice bulb spore light breath wind breeze cliff hill falls sap mud steam fungus",
  material:
    "fibre ivory polymer sediment sulphur straw timber plywood cement driftwood glue gravel pane pigment rubble silicone wax windscreen windshield yarn ink polish balsa cadmium chromium mesh insulation silicon styrofoam sulfur uranium varnish vinyl metal wood glass petroleum brass lead bronze clay fabric material plaster charcoal mineral steel scrap stone iron coal cloth paint concrete grease leather linen rubber silk zinc aluminum cotton gold paste powder sand silver tin wool plastic",
  communication:
    "cookbook drawing encyclopedia notebook novel file letter paper note book web card record ticket mail sheet newspaper receipt poster painting map banner envelope flag picture bs magazine manual photograph postcard dictionary journal dm ed para",
  furniture:
    "bureau countertop nightstand sofa carpet hammock headboard desk table chair bed seat cabinet couch counter curtain drawer dresser hutch locker shelf altar bench lounge pillow rug seating refrigerator",
  structure:
    "beam pedestal plank podium porch pillar escalator pole tower enclosure bulwark coop decking door board box window wall gate fence block net chest tent cage roof structure pipeline balcony platform deck barrier pipe tube brick elevator lift stair landing column skylight conduit railway",
  tool: "chopstick pen lawnmower magnet flashlight pick scissors scope shovel sponge whiteboard barometer blender clamp cutlery eyedropper pipette printer trimmer tweezer wok yoke handcuffs nail key drill knife grill lock screw scale tool staff reel ruler pencil brush handle needle pin duster grinder harness mop spoon blade hammer saw scoop vacuum hose pump utensil",
  clothing:
    "helmet skirt t-shirt trouser sock overall crown earring jewelry sunglasses apron blindfold bodice bras cape chemise cloak collar costume dancewear earmuff fleece footwear garment garter glove hoodie nightgown nightie onesie panties robe shirtsleeve sweater trousers veil belt towel dress boot jacket uniform shoe suit clothes clothing cap mask coat hat pants gown jeans lingerie outfit blouse diaper hood raincoat sleeve stocking tie underwear vest shirt",
  instrument: "bell drum horn instrument organ speaker alarm piano guitar",
  sport:
    "boxing marathon midfield rugby swimming wicket baseball basketball fives billiard billiards bodybuilding dressage hockey sumo tennis surfing kung football ball ski snowboard soccer golf mma racing jitsu jiu",
  container:
    "vat bin basin compartment basket carton tub bucket backpack canister cauldron coffin handbag jug teacup vase baggage pouch litterbox dumpster bag bowl cup bottle barrel package crate container can pack jar pot suitcase wallet purse tote vial tupperware",
  object:
    "parcel pitch grindstone ornament sphere hinge parachute sandbag umbrella washer conditioner fuse glasses palette register shampoo soap string cord line top balance gift tire wheel chain dish leash wing club statue button wire cargo ring tile stick lens outlet sculpture turbine spring shot plate cleaner blanket fan staple cube freight marble bbq smoker spike gear napkin notepad present thread tissue armature barbecue cable disc oven ribbon stamp stove tape torch candle",
  group: "insurgents mechanics people couple llc",
  weapon:
    "arrow bow whip cannon saber ak bullet armour gunpowder landmine petard shotgun wmd missile weapon gun bomb armament ammunition launcher rifle nuke grenade artillery mortar",
  fantasy: "ghost mermaid devil goddess dragon spirit nightmare angel demon phantom shade giant",
  drink:
    "whisky brandy beverage cola freshwater latte lemonade oolong splash mimosa colada esa ale ipa liquor refreshment dairy water coffee tea wine beer milk drink pop alcohol juice soda punch champagne cocktail margarita mary",
  transport: "airlift navigation transport transportation traffic airline aviation tourism",
  music: "hifi jukebox microphone chord rhythm tune music sound noise song hymn lyric",
  weather:
    "cloud mist vapor whirlwind hailstorm snowstorm frost storm rain snow weather climate tsunami",
  celestial: "galaxy cosmos eclipse moon planet sun star luna",
  plant:
    "holly vegetation dogwood maple oak palm pine bush cactus daisy dandelion lotus oregano rush shrub caralluma gorse heather hoodia laurel phlox wildflower alga tussock cottonwood plant flower tree crop root willow aspen grass redwood rose hedge sapling weed",
  body: "bone feet",
  culture: "manners",
  conflict: "crash",
  medical: "caffeine aids nick",
  place: "ridge er",
  law: "controls remedies filibuster",
  symbol: "cps prs",
  mind: "respects views",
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
  for (const [key, names] of [...Object.entries(concepts), ...Object.entries(britishNouns)]) {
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
  "accountant actress apprentice backpack bodyguard brute bubble builder bush businessman cactus caffeine canister cannon captain caretaker carpenter carpet cashier cauldron cement chopstick coffin conditioner cookbook cord cowboy crown crusader daisy dandelion disk dj drawing driftwood dust earring encyclopedia explorer fitter flashlight fossil fridge fuse glasses glue grandfather gravel grindstone grocer guitarist hammock handbag helper herbalist infant ink jester jewelry jug kiln laborer landscaper lava lifeguard lightbulb lotus magician maid mist notebook novel oregano ornament palette pane parcel peasant peat pen philosopher pick pigment pirate pitch poet polish prince princess probe register rescuer robber robot rogue rubble rush saber sailor saltwater scissors scope shampoo shovel shrub silicone skater sludge soap sphere sponge spotlight string sunglasses sunlight tailor teacup toddler vapor vase veterinarian warrior watcher wax whiteboard windscreen windshield wiring yarn people friend staff customer person line child man file letter oil girl kid egg picture light vet woman book doctor baby paper parent note web card star camera record student police top balance soldier window gift ticket boy plant server judge officer teacher adult father dad tourist trader attorney fire mail worker mom citizen sheet lawyer mother pilot screen bag dentist dish flower lady moon generator human leash mechanic package sun newspaper branch author bowl cabin chef king laser neighbor receipt reporter shower surgeon vendor visitor brother club counter glass instructor player poster soil statue artist astronaut blanket guard painting petroleum bottle brass cup drill earth lead map nest planet rain smoke barn belt bronze knife neighbour plate professor scientist traveler wire banner clay cleaner grill lock musician sister tent tile waiter waitress broker count curtain dirt engineer envelope fabric flag journalist lens outlet rail scale sculpture secretary snow stick therapist towel battery bbq cd cloth coal column companion dancer deputy giant grandma grandmother heater historian jar lamp launcher magazine manual motor paint passenger photograph reel ruler sap shed smoker spike thief writer baker ballerina bartender concrete cop detective detector duster dvd editor gear grease grinder guardian harness hero hose leather linen merchant mop napkin notepad pencil postcard pot present ranger researcher rose rubber runner salesman silk spoon spy suitcase technician teenager thread tissue wallet youngster zinc aluminum armature barbecue blade brush buddy burglar cable candle clerk clown cotton counselor dictionary diner disc electrician emperor farmer florist fungus gold hammer handle hedge journal mask mayor microwave mud nurse oven painter pal paste performer physician plumber policeman powder principal pump purse pyramid queen radar rancher reader ribbon rug salesperson sand sapling saw scholar scoop seamstress sheriff silver skylight stamp steam stove tape tin torch traveller vacuum wool".split(
    " ",
  ),
);

// Derived illustrations keep the same per-racer collection rules as the parent.
for (const [name, parent] of concrete) {
  if (cardSubjects.has(parent)) cardSubjects.add(name);
}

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
  for (const [group, names] of [
    ...Object.entries(qualities),
    ...Object.entries(britishAdjectives),
  ]) {
    const icon = Object.hasOwn(emblems, group) ? emblems[group as keyof typeof emblems] : undefined;
    for (const word of names.split(" ")) {
      if (traits.has(word)) throw Error("Duplicate adjective " + word);
      if (icon) markings.set(word, { group, icon });
      traits.set(word, icon ? "emblem" : group);
    }
  }
}
