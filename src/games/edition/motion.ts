import type { Inherit } from "./lexicon";

export function motion(inherit: Inherit) {
  inherit(
    "spring",
    "spring mattress|coil spring|spring pad|bounce mat|jump mat|trampoline mat|rebounder|diving springboard|bouncing castle|inflatable castle|bounce house|bouncy house|moon bounce|moonwalk|jump house|jumping castle|jumping pillow|crash pad|safety netting|spring floor|spring bed",
    {
      w: 145,
      h: 31,
      launchSpeed: 512,
      color: "#f36389",
    },
  );
  inherit(
    "spring",
    "launcher|launch platform|launch ramp|launchpad|ejector seat|ejection seat|slingshot|sling shot|trebuchet|ballista|siege engine|mortar launcher|air launcher|potato cannon|confetti cannon|cannon|cannon launcher|air catapult|jump booster|jump booster pad|super spring",
    {
      w: 98,
      h: 48,
      launchSpeed: 744,
      color: "#648695",
    },
  );
  inherit(
    "spring",
    "jack in the box|jumping jack|jumping bean|mexican jumping bean|pogo|pogo ball|space hopper|hopper ball|hopping ball|kangaroo ball|bouncing toy|wind up toy|windup toy|wind up frog|toy frog|toy rabbit|bouncing robot|pogo boots|jumping stilts|spring shoes|moon boots",
    {
      w: 45,
      h: 42,
      launchSpeed: 0,
      jumpSpeed: 394,
      courseSurface: true,
      lure: "toy",
      color: "#a9c932",
    },
  );
  inherit(
    "wheel",
    "yo-yo|yoyo|yo yo|spinning top|top|spinner|fidget spinner|hand spinner|diabolo|spinning toy|whirligig|pinwheel|wind spinner|wind wheel|wind toy|toy wheel",
    {
      rotor: "toy",
      w: 46,
      h: 46,
      spin: 6,
      lure: "toy",
      color: "#ef5550",
    },
  );
  inherit(
    "spinner",
    "hula hoop|hoop|gym wheel|cartwheel|wagon wheel|steering wheel|ship wheel|spinning wheel|pottery wheel|potter wheel|millstone|grindstone|grinding wheel|water wheel|waterwheel|paddle wheel|turbine rotor|wheel of fortune|prize wheel|roulette wheel|record|vinyl record|disc|disk|compact disc|cd|dvd",
    {
      w: 78,
      h: 78,
      spin: 2.4,
      lure: undefined,
      color: "#5686ce",
    },
  );
  inherit(
    "spinner",
    "flying disc|flying disk|throwing disc|frisbee|disc golf disc|flying ring|discus|skipping stone",
    {
      flying: true,
      speed: 152,
      spin: 5,
      returns: true,
      color: "#74d36a",
    },
  );
  inherit(
    "block",
    "boomerang|returning boomerang|throwing stick|throwing club|returning disc|throwing star|shuriken",
    {
      rotor: "boomerang",
      w: 71,
      h: 45,
      lure: "toy",
      flying: true,
      speed: 172,
      spin: 6.2,
      returns: true,
      color: "#f69b41",
    },
  );
  inherit(
    "plank",
    "turnstile|rotating platform|spinning platform|rotating bridge|swing bridge|rotating plank|revolving door|revolving platform|rotating beam|windmill blade|wind turbine blade|propeller|propeller blade|helicopter blade|rotor blade|sweep arm|spinning bar|spinning beam|swing arm|paddlewheel|pinball flipper",
    {
      rotor: "arm",
      w: 192,
      h: 21,
      spin: 1.35,
      pinned: true,
      color: "#ee8747",
    },
  );
  inherit(
    "turnstile",
    "carousel|merry go round|roundabout|carnival ride|fairground ride|spinning ride|amusement ride|playground spinner|rotating walkway",
    {
      w: 249,
      h: 29,
      spin: 0.8,
      color: "#da5f8a",
    },
  );
  inherit(
    "block",
    "racket|racquet|tennis racket|tennis racquet|badminton racket|badminton racquet|squash racket|squash racquet|table tennis bat|table tennis paddle|ping pong paddle|pickleball paddle|paddleball racket|paddle ball|fly swatter",
    {
      rotor: "racket",
      w: 102,
      h: 44,
      bouncy: true,
      lure: "toy",
      color: "#45c5ae",
    },
  );
}
