import type { Inherit } from "./lexicon";

export function aquatic(inherit: Inherit) {
  inherit(
    "raft",
    "log raft|wood raft|wooden raft|timber raft|bamboo raft|river raft|raft boat|life raft|liferaft|rescue raft|inflatable raft|rubber raft|rubber boat|paddle raft|pontoon|pontoon raft",
    { w: 192, h: 33, color: "#ba8245" },
  );
  inherit("raft", "floating dock|floating platform|floating island", {
    w: 192,
    h: 33,
    color: "#ba8245",
    mountAction: undefined,
  });
  inherit(
    "canoe",
    "dugout canoe|dugout|outrigger|outrigger canoe|birchbark canoe|birch bark canoe|war canoe|river canoe|kayak boat|sea kayak|whitewater kayak|tandem kayak|rowing boat|row boat|skiff|punt|dory|gondola|coracle|paddle boat|paddleboat|pedal boat|pedalo|swan boat|sampan|longboat|long boat|dragon boat",
    { w: 144, h: 29, speed: 73, color: "#f6904e" },
  );
  inherit(
    "speedboat",
    "speed boat|motor boat|powerboat|power boat|motor launch|jet boat|jet ski|jetski|personal watercraft|water scooter|hydrofoil|hovercraft|hydroplane|racing boat|patrol boat|police boat|lifeboat|life boat|rescue launch|airboat|air boat|water taxi|water bus|river taxi|ferryboat|ferry boat|car ferry|river ferry|tug|tugboat|tug boat|trawler|fishing boat|fishing trawler|paddle steamer|steamboat|steam boat|steamship|steam ship",
    { w: 163, h: 41, speed: 118, color: "#e95243" },
  );
  inherit(
    "ship",
    "cargo ship|cargo boat|container ship|freighter|barge|canal boat|narrowboat|narrow boat|houseboat|house boat|ocean liner|liner|passenger ship|cruise ship|cruise liner|tanker|oil tanker|battleship|warship|destroyer|aircraft carrier|frigate|galleon|pirate boat|longship|viking ship|viking longship|schooner|sloop|sailing ship|sailing boat|sail boat|catamaran|trimaran|clipper ship|tall ship|junk ship|caravel|ark",
    { w: 222, h: 51, speed: 48, color: "#537b99" },
  );
  inherit(
    "pool float",
    "inner tube|rubber ring|swim ring|swimming ring|pool ring|life ring|lifebuoy|life buoy|life saver|pool noodle|floatie|floaty|pool mattress|pool lounger|lilypad|water lily pad",
    { w: 106, h: 24, color: "#27bac3" },
  );
  inherit("pool float", "surfboard|surf board|surfing board", {
    w: 170,
    h: 18,
    color: "#ff7853",
    art: "surfboard",
    mountAction: "Ride",
  });
  inherit(
    "surfboard",
    "paddle board|paddleboard|stand up paddleboard|stand up paddle board|sup|sup board|longboard surfboard|longboard surf board",
    {
      w: 190,
      h: 22,
      color: "#27bac3",
    },
  );
  inherit(
    "surfboard",
    "shortboard|short board|shortboard surfboard|fish surfboard|skimboard|skim board|wakeboard|wake board|kneeboard|knee board",
    {
      w: 132,
      color: "#ffd245",
    },
  );
  inherit(
    "surfboard",
    "kickboard|kick board|boogie board|boogieboard|bodyboard|body board|water ski|water skis",
    {
      w: 106,
      h: 20,
      color: "#27bac3",
    },
  );
  inherit(
    "stick",
    "fishing rod|fishing pole|fly rod|fly fishing rod|fishing tackle|fishing reel|rod and reel|reel|fish trap|fish net|landing net|cast net|trawl|trawl net|lobster trap|crab trap|fish catcher|angler rod",
    {
      aquatic: "rod",
      pinned: true,
      lure: undefined,
      w: 108,
      h: 23,
      lift: 2.6,
      color: "#c58043",
    },
  );
  inherit(
    "fishing rod",
    "industrial fishing net|trawler net|whale net|giant fishing net|deep sea fishing rod",
    { w: 154, h: 32, lift: 5.6, metal: true, color: "#7299b5" },
  );
  inherit(
    "boat",
    "submarine|sub|submersible|mini submarine|midget submarine|yellow submarine|research submarine|underwater vehicle|deep sea submersible|bathyscaphe|bathysphere|diving bell|underwater drone|undersea explorer|u boat",
    {
      aquatic: "sub",
      material: "metal",
      metal: true,
      flammable: false,
      swimming: true,
      diving: true,
      speed: 84,
      w: 114,
      h: 51,
      color: "#ffcc45",
    },
  );
  inherit("submarine", "torpedo", {
    mountAction: undefined,
    waitForDriver: false,
  });
  inherit(
    "submarine",
    "periscope|snorkel|diving mask|snorkeling mask|scuba mask|goggles|swimming goggles|scuba gear|scuba tank|diving helmet|oxygen tank",
    {
      aquatic: "scope",
      speed: 0,
      swimming: false,
      diving: false,
      w: 42,
      h: 65,
      color: "#83b6c4",
    },
  );
  inherit(
    "dolphin",
    "mermaid|merman|merfolk|merperson|sea princess|sea fairy|water nymph|selkie|water spirit|sea spirit|nereid|naiad",
    {
      aquatic: "mermaid",
      mountAction: undefined,
      swimming: true,
      glow: 98,
      w: 84,
      h: 54,
      color: "#30c19e",
      speed: 121,
    },
  );
  inherit(
    "octopus",
    "squid|cuttlefish|calamari|giant squid|blue ringed octopus|dumbo octopus|colossal squid|vampire squid|giant octopus|cephalopod",
    {
      aquatic: "squid",
      w: 84,
      h: 64,
      swimming: true,
      color: "#cb699d",
    },
  );
  inherit(
    "squid",
    "kraken|sea beast|sea serpent|sea dragon|lake monster|river monster|sea horror|tentacle monster|deep sea monster",
    {
      scary: true,
      diving: true,
      w: 157,
      h: 93,
      speed: 69,
      color: "#8551aa",
    },
  );
  inherit(
    "trout",
    "sea bass|striped bass|bluegill|walleye|arctic char|grayling|brown trout|lake trout|brook trout|steelhead|king salmon|sockeye salmon|chinook salmon|pink salmon|salmon trout|bluefish|redfish|red snapper|pollock|grouper|mahi mahi|dorado|hake|mullet|bream|pompano|yellowtail|tarpon|rockfish|dogfish|mudskipper|flying fish|lionfish|stonefish|triggerfish|sturgeon|paddlefish|sawfish|arowana|piranha|arapaima|lungfish|coelacanth",
    {
      swimming: true,
      color: "#5fadc3",
    },
  );
  inherit(
    "minnow",
    "tetra|neon tetra|golden shiner|zebrafish|danio|molly|discus fish|angelfish|butterflyfish|parrotfish|blue tang|tang|surgeonfish|wrasse|goby|loach|barb|platy|killifish|zebra danio|damselfish|golden fish|seahorse|sea horse|pipefish|leafy sea dragon",
    {
      swimming: true,
      w: 46,
      h: 26,
      color: "#f8a440",
    },
  );
  inherit(
    "fish",
    "lanternfish|lantern fish|anglerfish|angler fish|viperfish|gulper eel|dragonfish|deep sea fish|hatchetfish|barreleye|oarfish|blobfish|abyssal fish",
    {
      swimming: true,
      diving: true,
      glow: 128,
      color: "#5266b4",
    },
  );
  inherit(
    "shark",
    "reef shark|nurse shark|lemon shark|basking shark|goblin shark|thresher shark|sand shark|blacktip shark|blue shark|cookiecutter shark|greenland shark|megalodon|prehistoric shark",
    {
      swimming: true,
      scary: true,
      w: 155,
      h: 66,
      color: "#52677b",
    },
  );
}
