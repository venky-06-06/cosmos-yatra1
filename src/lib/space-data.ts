export type StageId =
  | "gate"
  | "launch"
  | "deepspace"
  | "galaxies"
  | "milkyway"
  | "solar"
  | "earthmoon"
  | "earth"
  | "location"
  | "nightsky"
  | "missions"
  | "zoom"
  | "final";

export const STAGES: { id: StageId; label: string; caption: string }[] = [
  { id: "launch", label: "Ignition", caption: "Accelerating past the interface" },
  { id: "deepspace", label: "Deep Space", caption: "Billions of stars, nebulae, cosmic dust" },
  { id: "galaxies", label: "Nearby Galaxies", caption: "Spiral, barred, elliptical, irregular" },
  { id: "milkyway", label: "Milky Way", caption: "Our galaxy, and our tiny place in it" },
  { id: "solar", label: "Solar System", caption: "Sun, planets, asteroid belt, Kuiper belt" },
  { id: "earthmoon", label: "Earth & Moon", caption: "ISS, navigation, weather, comms satellites" },
  { id: "earth", label: "Earth", caption: "Atmosphere, cloud layer, the globe" },
  { id: "location", label: "Your Location", caption: "India, your state, your city, you" },
  { id: "nightsky", label: "Your Night Sky", caption: "Stars, planets, constellations overhead" },
  { id: "missions", label: "India in Space", caption: "Aryabhata to Gaganyaan" },
  { id: "zoom", label: "Universe Zoom", caption: "From you to the observable universe" },
  { id: "final", label: "Space Explorer", caption: "Your journey, recorded" },
];

export type Planet = {
  id: string;
  name: string;
  glyph: string;
  type: string;
  radius: number; // scene units
  orbit: number; // scene units
  speed: number;
  color: string;
  emissive?: string;
  ring?: { inner: number; outer: number; color: string };
  atmosphere?: string;
  tilt?: number;
  data: Record<string, string>;
  fact: string;
};

export const PLANETS: Planet[] = [
  {
    id: "mercury",
    name: "Mercury",
    glyph: "☿",
    type: "Terrestrial",
    radius: 0.38,
    orbit: 9,
    speed: 0.62,
    color: "#9b8f86",
    tilt: 0.01,
    data: {
      Diameter: "4,879 km",
      "Distance from Sun": "57.9 million km",
      Gravity: "3.7 m/s²",
      Temperature: "−173 °C to 427 °C",
      Moons: "0",
      "Day length": "1,408 hours",
      "Year length": "88 Earth days",
    },
    fact: "A day on Mercury lasts longer than two of its years around the Sun.",
  },
  {
    id: "venus",
    name: "Venus",
    glyph: "♀",
    type: "Terrestrial",
    radius: 0.62,
    orbit: 12.5,
    speed: 0.45,
    color: "#d9b382",
    atmosphere: "#f7e0b0",
    data: {
      Diameter: "12,104 km",
      "Distance from Sun": "108.2 million km",
      Gravity: "8.87 m/s²",
      Temperature: "≈ 464 °C",
      Moons: "0",
      "Day length": "5,832 hours (retrograde)",
      "Year length": "225 Earth days",
    },
    fact: "Its thick CO₂ atmosphere traps heat so well that Venus is hotter than Mercury.",
  },
  {
    id: "earth",
    name: "Earth",
    glyph: "🌍",
    type: "Terrestrial — inhabited",
    radius: 0.66,
    orbit: 16.5,
    speed: 0.36,
    color: "#2f6fb2",
    atmosphere: "#6fb7ff",
    tilt: 0.41,
    data: {
      Diameter: "12,742 km",
      "Distance from Sun": "149.6 million km (1 AU)",
      Gravity: "9.81 m/s²",
      Temperature: "−89 °C to 57 °C",
      Moons: "1",
      "Day length": "24 hours",
      "Year length": "365.25 days",
    },
    fact: "The only world where liquid water, plate tectonics and life are all known to coexist.",
  },
  {
    id: "mars",
    name: "Mars",
    glyph: "♂",
    type: "Terrestrial",
    radius: 0.5,
    orbit: 21,
    speed: 0.29,
    color: "#c1552e",
    atmosphere: "#e08b63",
    data: {
      Diameter: "6,779 km",
      "Distance from Sun": "227.9 million km",
      Gravity: "3.72 m/s²",
      Temperature: "−140 °C to 20 °C",
      Moons: "2 — Phobos, Deimos",
      "Day length": "24.6 hours",
      "Year length": "687 Earth days",
    },
    fact: "Olympus Mons rises about 22 km — nearly three times the height of Everest.",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    glyph: "♃",
    type: "Gas giant",
    radius: 1.9,
    orbit: 30,
    speed: 0.16,
    color: "#cfa670",
    data: {
      Diameter: "139,820 km",
      "Distance from Sun": "778.5 million km",
      Gravity: "24.79 m/s²",
      Temperature: "≈ −145 °C (cloud tops)",
      Moons: "95 confirmed",
      "Day length": "9.9 hours",
      "Year length": "11.9 Earth years",
    },
    fact: "The Great Red Spot is a storm wider than Earth that has raged for centuries.",
  },
  {
    id: "saturn",
    name: "Saturn",
    glyph: "♄",
    type: "Gas giant",
    radius: 1.6,
    orbit: 39,
    speed: 0.12,
    color: "#e0c68b",
    ring: { inner: 2.1, outer: 3.4, color: "#e6d3a3" },
    tilt: 0.47,
    data: {
      Diameter: "116,460 km",
      "Distance from Sun": "1.43 billion km",
      Gravity: "10.44 m/s²",
      Temperature: "≈ −178 °C",
      Moons: "146 confirmed",
      "Day length": "10.7 hours",
      "Year length": "29.5 Earth years",
    },
    fact: "Saturn's rings are mostly water ice, yet only tens of metres thick.",
  },
  {
    id: "uranus",
    name: "Uranus",
    glyph: "♅",
    type: "Ice giant",
    radius: 1.05,
    orbit: 47,
    speed: 0.09,
    color: "#8fd3d8",
    ring: { inner: 1.5, outer: 2.1, color: "#a9dfe4" },
    tilt: 1.7,
    data: {
      Diameter: "50,724 km",
      "Distance from Sun": "2.87 billion km",
      Gravity: "8.69 m/s²",
      Temperature: "≈ −224 °C",
      Moons: "28 confirmed",
      "Day length": "17.2 hours",
      "Year length": "84 Earth years",
    },
    fact: "Uranus is tipped on its side, so it rolls along its orbit like a barrel.",
  },
  {
    id: "neptune",
    name: "Neptune",
    glyph: "♆",
    type: "Ice giant",
    radius: 1.02,
    orbit: 54,
    speed: 0.07,
    color: "#3f63c9",
    atmosphere: "#6f8fff",
    data: {
      Diameter: "49,244 km",
      "Distance from Sun": "4.5 billion km",
      Gravity: "11.15 m/s²",
      Temperature: "≈ −214 °C",
      Moons: "16 confirmed",
      "Day length": "16.1 hours",
      "Year length": "164.8 Earth years",
    },
    fact: "Winds on Neptune reach about 2,100 km/h — the fastest in the Solar System.",
  },
];

export type Galaxy = {
  id: string;
  name: string;
  kind: "spiral" | "barred" | "elliptical" | "irregular";
  diameter: string;
  distance: string;
  stars: string;
  fact: string;
  color: string;
  position: [number, number, number];
  scale: number;
};

export const GALAXIES: Galaxy[] = [
  {
    id: "andromeda",
    name: "Andromeda (M31)",
    kind: "spiral",
    diameter: "≈ 220,000 light-years",
    distance: "2.5 million light-years",
    stars: "≈ 1 trillion",
    fact: "Andromeda is approaching us and will merge with the Milky Way in ~4.5 billion years.",
    color: "#a9c6ff",
    position: [-42, 10, -60],
    scale: 1.25,
  },
  {
    id: "ngc1300",
    name: "NGC 1300",
    kind: "barred",
    diameter: "≈ 110,000 light-years",
    distance: "61 million light-years",
    stars: "≈ 100 billion",
    fact: "A textbook barred spiral — a straight bar of stars funnels gas into its core.",
    color: "#ffd7a8",
    position: [46, -6, -52],
    scale: 1,
  },
  {
    id: "m87",
    name: "M87",
    kind: "elliptical",
    diameter: "≈ 240,000 light-years",
    distance: "53 million light-years",
    stars: "≈ 1 trillion",
    fact: "Its supermassive black hole was the first ever imaged, in 2019.",
    color: "#ffe9c9",
    position: [8, 22, -78],
    scale: 0.9,
  },
  {
    id: "lmc",
    name: "Large Magellanic Cloud",
    kind: "irregular",
    diameter: "≈ 14,000 light-years",
    distance: "163,000 light-years",
    stars: "≈ 30 billion",
    fact: "A ragged satellite galaxy of the Milky Way, visible to the naked eye from the south.",
    color: "#ffc0d8",
    position: [-20, -20, -40],
    scale: 0.7,
  },
];

export type SkyObject = {
  id: string;
  name: string;
  type: string;
  distance: string;
  brightness: string;
  fact: string;
  az: number; // degrees
  alt: number; // degrees
  mag: number;
  color: string;
};

export const SKY_OBJECTS: SkyObject[] = [
  { id: "moon", name: "Moon", type: "Natural satellite", distance: "384,400 km", brightness: "mag −12.7", fact: "The same face always points at us — its rotation is tidally locked.", az: 110, alt: 38, mag: -12, color: "#e8e3d5" },
  { id: "jupiter", name: "Jupiter", type: "Planet", distance: "≈ 640 million km tonight", brightness: "mag −2.2", fact: "Steady, creamy and bright — binoculars reveal its four Galilean moons.", az: 78, alt: 52, mag: -2.2, color: "#f0d8a8" },
  { id: "saturn", name: "Saturn", type: "Planet", distance: "≈ 1.3 billion km tonight", brightness: "mag 0.6", fact: "A small telescope at 40× is enough to resolve the rings.", az: 152, alt: 30, mag: 0.6, color: "#e8d59b" },
  { id: "venus", name: "Venus", type: "Planet", distance: "≈ 120 million km tonight", brightness: "mag −4.1", fact: "Brightest planet in our sky — often mistaken for an aircraft light.", az: 268, alt: 14, mag: -4.1, color: "#fff3d2" },
  { id: "sirius", name: "Sirius", type: "Main-sequence star (A1V)", distance: "8.6 light-years", brightness: "mag −1.46", fact: "The brightest night-time star; it has a white dwarf companion, Sirius B.", az: 196, alt: 44, mag: -1.46, color: "#cfe3ff" },
  { id: "betelgeuse", name: "Betelgeuse", type: "Red supergiant", distance: "≈ 550 light-years", brightness: "mag 0.5", fact: "So large that if placed at the Sun it would swallow Mars' orbit.", az: 214, alt: 60, mag: 0.5, color: "#ffb894" },
  { id: "vega", name: "Vega", type: "Main-sequence star (A0V)", distance: "25 light-years", brightness: "mag 0.03", fact: "Vega was the northern pole star about 12,000 years ago.", az: 22, alt: 66, mag: 0.03, color: "#dbe8ff" },
  { id: "polaris", name: "Polaris", type: "Yellow supergiant", distance: "445 light-years", brightness: "mag 1.98", fact: "Its altitude above the horizon equals your latitude.", az: 0, alt: 20, mag: 1.98, color: "#fff6e0" },
  { id: "orion", name: "Orion's Belt", type: "Asterism", distance: "≈ 1,200 light-years", brightness: "mag 1.7–2.2", fact: "Alnitak, Alnilam and Mintaka — hot blue supergiants in a near-perfect line.", az: 205, alt: 34, mag: 1.9, color: "#c8dbff" },
  { id: "sadhana", name: "Saptarishi (Big Dipper)", type: "Asterism", distance: "≈ 80 light-years", brightness: "mag 1.8–3.3", fact: "Known in India as the Saptarishi — the seven sages.", az: 340, alt: 50, mag: 2.2, color: "#dfe9ff" },
];

export type Mission = {
  id: string;
  name: string;
  year: string;
  vehicle: string;
  destination: "orbit" | "moon" | "mars" | "l1" | "suborbital";
  summary: string;
  legs: string[];
  status: string;
};

export const MISSIONS: Mission[] = [
  { id: "aryabhata", name: "Aryabhata", year: "1975", vehicle: "Kosmos-3M (USSR)", destination: "orbit", summary: "India's first satellite, built in Bengaluru — X-ray astronomy, aeronomy and solar physics.", legs: ["Kapustin Yar launch", "Low Earth orbit", "First Indian science payload"], status: "Historic" },
  { id: "slv", name: "SLV-3 / Rohini", year: "1980", vehicle: "SLV-3", destination: "orbit", summary: "India's first indigenous orbital launch, placing Rohini RS-1 in orbit.", legs: ["SHAR launch pad", "Four solid stages", "Rohini in orbit"], status: "Historic" },
  { id: "pslv", name: "PSLV", year: "1993 →", vehicle: "PSLV", destination: "orbit", summary: "The workhorse — polar, sun-synchronous and interplanetary injections, including 104 satellites on one flight.", legs: ["Sriharikota", "Coast phase", "Multi-orbit deployment"], status: "Operational" },
  { id: "gslv", name: "GSLV / LVM3", year: "2001 →", vehicle: "GSLV Mk II, LVM3", destination: "orbit", summary: "Cryogenic-stage heavy lift for geostationary comsats and lunar missions.", legs: ["Sriharikota", "Geostationary transfer orbit", "36,000 km GEO slot"], status: "Operational" },
  { id: "chandrayaan", name: "Chandrayaan-3", year: "2023", vehicle: "LVM3-M4", destination: "moon", summary: "First soft landing near the lunar south pole; Vikram lander and Pragyan rover.", legs: ["Earth-bound raising burns", "Trans-lunar injection", "Lunar orbit insertion", "Powered descent — landing"], status: "Success" },
  { id: "mangalyaan", name: "Mangalyaan (MOM)", year: "2013", vehicle: "PSLV-C25", destination: "mars", summary: "India reached Mars orbit on its first attempt, at a fraction of typical mission cost.", legs: ["Earth parking orbit", "Trans-Mars injection", "300-day cruise", "Mars orbit insertion"], status: "Success" },
  { id: "adityal1", name: "Aditya-L1", year: "2023", vehicle: "PSLV-C57", destination: "l1", summary: "India's first solar observatory, halo-orbiting the Sun–Earth L1 point 1.5 million km away.", legs: ["Earth-bound phases", "Cruise to L1", "Halo orbit insertion"], status: "Operational" },
  { id: "gaganyaan", name: "Gaganyaan", year: "Upcoming", vehicle: "HLVM3", destination: "orbit", summary: "India's first crewed orbital mission — crew escape system, life support and safe splashdown.", legs: ["Crewed launch", "400 km orbit", "Re-entry and recovery"], status: "In development" },
];

export const SATELLITE_CLASSES = [
  { id: "iss", label: "ISS", color: "#ffffff", altitude: 1.28, inclination: 51.6, speed: 1.6, count: 1, note: "Crewed laboratory, 408 km, ~7.66 km/s" },
  { id: "navic", label: "Navigation (NavIC / GPS)", color: "#8fd0ff", altitude: 1.9, inclination: 29, speed: 0.55, count: 6, note: "Position, navigation and timing" },
  { id: "weather", label: "Weather (INSAT / MetSat)", color: "#a8ffcf", altitude: 2.4, inclination: 5, speed: 0.32, count: 4, note: "Cyclone tracking and forecasting" },
  { id: "comms", label: "Communications (GSAT)", color: "#ffd39a", altitude: 2.9, inclination: 2, speed: 0.22, count: 5, note: "Broadcast, broadband and disaster comms" },
];

export const DISTANCES = [
  { pair: "Earth → Moon", distance: "384,400 km", light: "1.28 seconds", craft: "≈ 3 days (Apollo-class)" },
  { pair: "Earth → Mars", distance: "78 million km at closest", light: "≈ 4.3 minutes", craft: "≈ 7–9 months" },
  { pair: "Earth → Sun", distance: "149.6 million km", light: "8 minutes 20 seconds", craft: "≈ 6 years (direct transfer)" },
  { pair: "Sun → Jupiter", distance: "778.5 million km", light: "43 minutes", craft: "≈ 2–6 years depending on gravity assists" },
  { pair: "Earth → Aditya-L1", distance: "1.5 million km", light: "5 seconds", craft: "≈ 4 months" },
];

export const ZOOM_LADDER = [
  { label: "You", scale: "≈ 1.7 m", note: "One curious person, looking up." },
  { label: "Your City", scale: "≈ 30 km", note: "Millions of lights — and the reason few stars are visible." },
  { label: "India", scale: "3,200 km across", note: "From Kanyakumari to Ladakh, one sky." },
  { label: "Earth", scale: "12,742 km", note: "Everything you have ever known fits here." },
  { label: "Moon", scale: "384,400 km away", note: "Our only natural satellite, 30 Earths away." },
  { label: "Solar System", scale: "≈ 9 billion km to the Kuiper belt", note: "Light needs about 5.5 hours to reach Neptune." },
  { label: "Milky Way", scale: "≈ 105,000 light-years", note: "Our Sun is one of 100–400 billion stars here." },
  { label: "Nearby Galaxies", scale: "≈ 10 million light-years", note: "The Local Group: Milky Way, Andromeda and ~80 others." },
  { label: "Observable Universe", scale: "93 billion light-years across", note: "About 2 trillion galaxies — and one of them is home." },
];

export const LIGHT_POLLUTION = {
  city: { stars: 40, label: "City sky (Bortle 8–9)", note: "Around 20–50 stars visible. The Milky Way is invisible." },
  dark: { stars: 2400, label: "Dark sky (Bortle 2)", note: "Thousands of stars, plus the Milky Way arching overhead." },
  points: [
    { title: "Astronomy", body: "Skyglow erases faint objects; observatories need dark, dry, high sites." },
    { title: "Energy wastage", body: "Light thrown upward is energy paid for and never used." },
    { title: "Wildlife", body: "Migrating birds, sea turtles and nocturnal insects navigate by natural light." },
    { title: "Human health", body: "Blue-rich night light suppresses melatonin and disturbs sleep cycles." },
    { title: "Responsible lighting", body: "Shield fixtures, aim downward, use warm colour temperatures, dim late at night." },
  ],
};

export const QUIZ = [
  { q: "Which Indian mission first reached Mars orbit?", options: ["Chandrayaan-2", "Mangalyaan", "Aditya-L1", "Gaganyaan"], answer: 1, why: "Mangalyaan (MOM) entered Mars orbit in September 2014, on India's first attempt." },
  { q: "How long does sunlight take to reach Earth?", options: ["8 minutes 20 seconds", "1.3 seconds", "43 minutes", "Instantly"], answer: 0, why: "Light crosses 1 AU (149.6 million km) in about 500 seconds." },
  { q: "Where does Aditya-L1 observe the Sun from?", options: ["Low Earth orbit", "Lunar orbit", "Sun–Earth L1 point", "Mars orbit"], answer: 2, why: "L1 sits 1.5 million km sunward, giving an uninterrupted view of the Sun." },
  { q: "Which planet has the fastest winds in the Solar System?", options: ["Jupiter", "Saturn", "Neptune", "Venus"], answer: 2, why: "Neptune's winds reach roughly 2,100 km/h." },
  { q: "What mainly makes city skies starless?", options: ["Clouds", "Skyglow from light pollution", "Earth's rotation", "Satellites"], answer: 1, why: "Upward-scattered artificial light raises the sky background above faint stars." },
  { q: "Chandrayaan-3 landed near which part of the Moon?", options: ["Equator", "Far side centre", "South pole region", "Mare Tranquillitatis"], answer: 2, why: "Vikram touched down near the lunar south pole in August 2023." },
];

export const ACHIEVEMENTS = [
  { id: "cosmic", icon: "🌌", label: "Cosmic Explorer", how: "Travelled through deep space and the galaxies" },
  { id: "sky", icon: "🔭", label: "Sky Observer", how: "Identified objects in your own night sky" },
  { id: "sat", icon: "🛰", label: "Satellite Tracker", how: "Followed the ISS and satellite constellations" },
  { id: "mission", icon: "🚀", label: "Mission Commander", how: "Flew a simulated launch to orbit" },
  { id: "bharat", icon: "🇮🇳", label: "Bharat Space Explorer", how: "Explored India's missions from Aryabhata to Gaganyaan" },
];

export const ASTRA_TOPICS: { keys: string[]; title: string; body: string }[] = [
  { keys: ["planet", "planets"], title: "Planets", body: "Eight planets orbit the Sun: four small rocky worlds inside the asteroid belt, then two gas giants and two ice giants. Select any planet to see its diameter, gravity, temperature, day and year length." },
  { keys: ["galaxy", "galaxies"], title: "Galaxies", body: "Galaxies are gravitationally bound systems of stars, gas, dust and dark matter. Shapes range from grand spirals and barred spirals to smooth ellipticals and ragged irregulars." },
  { keys: ["nebula", "nebulae"], title: "Nebulae", body: "Nebulae are clouds of gas and dust. Emission nebulae glow because nearby hot stars ionise their hydrogen; reflection nebulae simply scatter starlight; dark nebulae block it." },
  { keys: ["star", "stars"], title: "Stars", body: "A star fuses hydrogen into helium in its core. Blue giants burn hot and die young; red giants are swollen late-life stars; white dwarfs are the dense cinders left behind." },
  { keys: ["satellite", "satellites"], title: "Satellites", body: "Satellites sit at different altitudes for different jobs: imaging in low orbit, navigation in medium orbit, and communications or weather watching from geostationary orbit." },
  { keys: ["iss"], title: "ISS", body: "The International Space Station orbits at about 408 km, circling Earth every ~92 minutes at 7.66 km/s. It has been continuously crewed since November 2000." },
  { keys: ["chandrayaan", "moon mission"], title: "Chandrayaan", body: "Chandrayaan-1 found water signatures on the Moon; Chandrayaan-3 achieved a soft landing near the south pole in 2023 with the Vikram lander and Pragyan rover." },
  { keys: ["mangalyaan", "mars orbiter"], title: "Mangalyaan", body: "The Mars Orbiter Mission launched on PSLV-C25 in 2013 and entered Mars orbit in 2014 — India's first interplanetary mission, and a first-attempt success." },
  { keys: ["black hole", "blackhole"], title: "Black Holes", body: "A black hole is a region where gravity is so strong that nothing, not even light, escapes. Stellar-mass ones form from collapsing massive stars; supermassive ones anchor galaxy centres." },
  { keys: ["space travel", "travel", "spacecraft"], title: "Space Travel", body: "Spacecraft rarely fly straight. They ride transfer orbits — a burn raises the orbit, then months of coasting, then a second burn to arrive. Gravity assists borrow speed from planets." },
  { keys: ["gravity"], title: "Gravity", body: "Gravity is the mutual attraction between masses. In orbit you are not weightless because gravity vanished — you are falling around the planet as fast as it curves away." },
  { keys: ["gps"], title: "GPS", body: "GPS receivers listen to timing signals from several satellites at once and solve for position from the tiny differences in arrival time." },
  { keys: ["navic", "irnss"], title: "NavIC", body: "NavIC is India's regional navigation system — satellites in geosynchronous and geostationary orbits covering India and about 1,500 km beyond its borders." },
  { keys: ["light pollution", "pollution"], title: "Light Pollution", body: "Artificial light scattered into the atmosphere raises the sky background, hiding faint stars. Shielded, downward-facing, warm and dimmed lighting fixes most of it." },
];
