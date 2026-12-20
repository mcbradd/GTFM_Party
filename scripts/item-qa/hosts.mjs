const examples = {};
for (const [noun, words] of [
  ["dog", "running swift walking dynamic"],
  ["spring", "stiff"],
  ["apple", "sweet"],
  [
    "dog",
    "quick mobile tired dead afraid worried friendly helpful full interested fast warm slow live mad bright satisfied loving cozy hungry nervous electric angry electrical scared",
  ],
  ["ball", "set permanent stuck fixed frozen"],
  ["puppy", "adult"],
  [
    "dog",
    "anxious automated cowardly energetic furious greedy idle inquisitive motionless rideable selective shy skittish slowed supersonic timid vicious",
  ],
  ["car", "autonomous driving"],
  ["plank", "ice concrete"],
  ["fan", "inactive"],
  ["wall", "gated"],
  ["cat", "wild"],
  ["mudflat", "clean"],
  ["car", "right"],
  ["door", "open"],
  ["firefly", "dark"],
  ["bell", "quiet silent noiseless"],
  ["conveyor", "left"],
  [
    "dog",
    "aggressive attentive devoted brave dehydrated hostile mean curious express faithful loyal protective affectionate attached bold fed fussy picky pre-killed rapid tame terrified trusty",
  ],
  ["fan", "up calm down"],
  ["spring", "firm"],
  ["puppy", "mature"],
  ["zebra", "plain"],
])
  for (const word of words.split(" ")) examples[word] = noun;
const edits = {
  awake: "sleeping dog",
  living: "dead dog",
  dull: "sparkly block",
  independent: "loyal dog",
  gentle: "scary dog",
  visible: "hidden block",
  closed: "open door",
  functional: "broken block",
  operational: "broken block",
  harmless: "sharp block",
  wary: "brave dog",
  cautious: "brave dog",
  indifferent: "loyal dog",
  comforting: "scary dog",
};

export { edits, examples };
