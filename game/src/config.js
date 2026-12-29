// Sheet geometry and tuning for Sweep & Stone. All units are canvas pixels;
// the sheet is seen from above, hack at the bottom, house at the top.
export const SHEET = {
  width: 520, height: 680,
  iceLeft: 60, iceRight: 460, iceTop: 26, iceBottom: 654,
  centerX: 260,
  houseX: 260, houseY: 148,
  ring12: 112, ring8: 76, ring4: 42, button: 13,
  teeY: 148, hogY: 300, backY: 34, hackY: 622,
  stoneR: 15,
};

export const PHYSICS = {
  friction: 62,          // px/s^2 of deceleration on clean ice
  curlAccel: 11,         // sideways px/s^2 at full spin, grows as stone slows
  sweepFrictionCut: 0.42,
  sweepCurlCut: 0.55,
  restitution: 0.92,     // stone-on-stone energy kept
  stopSpeed: 4,
};

export const MATCH = {
  ends: 4,
  stonesPerEnd: 6,       // per team, alternating throws
  playerColor: "#e04434",
  rivalColor: "#f4c542",
};

// Weight presets: release speed in px/s for each called shot.
export const SHOT_WEIGHTS = {
  guard: 228,   // stops in front of the house
  draw: 252,    // settles on the button
  takeout: 372, // arrives with hitting speed
};

export const CLUBS = [
  { name: "Pondside Beginners", skill: 0.35, blurb: "Friendly ice, forgiving aim." },
  { name: "Harbour Town CC", skill: 0.5, blurb: "They guard the house early." },
  { name: "Granite & Sons", skill: 0.64, blurb: "Heavy take-outs, no free draws." },
  { name: "Northern Lights SC", skill: 0.78, blurb: "Reads the curl like a book." },
  { name: "The Button Barons", skill: 0.9, blurb: "Champions. Hammer or heartbreak." },
];

export const UPGRADES = [
  { id: "brush", name: "Pro Brush Heads", desc: "Sweeping bends the line harder", max: 3, cost: [60, 110, 180] },
  { id: "polish", name: "Stone Polish", desc: "Truer curl, less wobble", max: 3, cost: [50, 100, 170] },
  { id: "scout", name: "Ice Scout", desc: "Longer aim guide + rest marker", max: 3, cost: [40, 90, 150] },
];
