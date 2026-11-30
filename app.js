import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";

const pageStartTime = performance.now();
const canvas = document.getElementById("world");
const entryGate = document.getElementById("entryGate");
const hud = document.getElementById("hud");
const pauseLayer = document.getElementById("pauseLayer");
const resumeBtn = document.getElementById("resumeBtn");
const tapeModal = document.getElementById("tapeModal");
const closeTape = document.getElementById("closeTape");
const focusPrompt = document.getElementById("focusPrompt");
const interactionHint = document.getElementById("interactionHint");
const toast = document.getElementById("toast");
const survivalToggle = document.getElementById("survivalToggle");
const anomalyCounter = document.getElementById("anomalyCounter");
const touchControls = document.getElementById("touchControls");
const gpuFallback = document.getElementById("gpuFallback");

const filmLibrary = [
  { title: "THE THING", year: 1982, director: "John Carpenter", cast: "Kurt Russell · Wilford Brimley · Keith David", genre: "SCI-FI / HORROR", overview: "An isolated research team in Antarctica is pushed into paranoia when a shape-shifting organism begins to imitate the people around them." },
  { title: "VIDEODROME", year: 1983, director: "David Cronenberg", cast: "James Woods · Debbie Harry · Sonja Smits", genre: "BODY HORROR", overview: "A television executive discovers a pirate broadcast that begins to alter his perception of reality, technology and his own body." },
  { title: "BLUE VELVET", year: 1986, director: "David Lynch", cast: "Kyle MacLachlan · Isabella Rossellini · Dennis Hopper", genre: "MYSTERY", overview: "A discovery in a quiet American town pulls a young man into a hidden world of violence, secrets and desire." },
  { title: "POSSESSION", year: 1981, director: "Andrzej Żuławski", cast: "Isabelle Adjani · Sam Neill · Heinz Bennent", genre: "PSYCHOLOGICAL HORROR", overview: "A marriage begins to disintegrate in an increasingly surreal Berlin, where jealousy and grief take on an unfamiliar shape." },
  { title: "PARIS, TEXAS", year: 1984, director: "Wim Wenders", cast: "Harry Dean Stanton · Nastassja Kinski · Dean Stockwell", genre: "DRAMA", overview: "A man found wandering in the desert slowly reconnects with his young son and searches for the family he left behind." },
  { title: "AFTER HOURS", year: 1985, director: "Martin Scorsese", cast: "Griffin Dunne · Rosanna Arquette · Linda Fiorentino", genre: "DARK COMEDY", overview: "A late-night trip across downtown Manhattan turns into a surreal chain of misadventures that refuses to let its protagonist go home." },
  { title: "BLADE RUNNER", year: 1982, director: "Ridley Scott", cast: "Harrison Ford · Rutger Hauer · Sean Young", genre: "SCI-FI", overview: "In a rain-soaked future Los Angeles, a weary detective is asked to track down artificial humans who have returned to Earth." },
  { title: "THE SHINING", year: 1980, director: "Stanley Kubrick", cast: "Jack Nicholson · Shelley Duvall · Danny Lloyd", genre: "HORROR", overview: "A winter caretaker accepts a job at a remote hotel, where isolation and a violent history begin to fracture his family." },
  { title: "AKIRA", year: 1988, director: "Katsuhiro Otomo", cast: "Mitsuo Iwata · Nozomu Sasaki · Mami Koyama", genre: "ANIMATION / SCI-FI", overview: "In a rebuilt Neo-Tokyo, a motorcycle gang is caught up in a secret military experiment and a power beyond its control." },
  { title: "THE WARRIORS", year: 1979, director: "Walter Hill", cast: "Michael Beck · James Remar · Dorsey Wright", genre: "ACTION", overview: "After a night-time gathering turns deadly, a New York street gang must cross the city to reach its home territory." },
  { title: "BRAZIL", year: 1985, director: "Terry Gilliam", cast: "Jonathan Pryce · Kim Greist · Robert De Niro", genre: "DYSTOPIAN", overview: "A low-level bureaucrat escapes his suffocating world through dreams, only to become trapped in a bureaucratic nightmare." },
  { title: "THE FLY", year: 1986, director: "David Cronenberg", cast: "Jeff Goldblum · Geena Davis · John Getz", genre: "SCI-FI / HORROR", overview: "An ambitious scientist tests a teleportation device and discovers that the smallest mistake can change everything." },
  { title: "ROBOCOP", year: 1987, director: "Paul Verhoeven", cast: "Peter Weller · Nancy Allen · Ronny Cox", genre: "ACTION / SCI-FI", overview: "A wounded Detroit police officer is rebuilt as a corporate law-enforcement experiment and begins to recover fragments of his past." },
  { title: "ERASERHEAD", year: 1977, director: "David Lynch", cast: "Jack Nance · Charlotte Stewart · Allen Joseph", genre: "SURREAL", overview: "A lonely factory worker navigates an unsettling domestic world in a black-and-white industrial dream." },
  { title: "THE LOST BOYS", year: 1987, director: "Joel Schumacher", cast: "Jason Patric · Corey Haim · Dianne Wiest", genre: "HORROR / COMEDY", overview: "Two brothers arrive in a California town where the local nightlife hides a dangerous secret." },
  { title: "ESCAPE FROM NEW YORK", year: 1981, director: "John Carpenter", cast: "Kurt Russell · Lee Van Cleef · Ernest Borgnine", genre: "ACTION / SCI-FI", overview: "A former soldier is sent into a walled-off Manhattan to rescue the President before time runs out." },
  { title: "THE EVIL DEAD", year: 1981, director: "Sam Raimi", cast: "Bruce Campbell · Ellen Sandweiss · Richard DeManincor", genre: "HORROR", overview: "Five friends discover an ancient recording in a remote cabin and wake something that should have stayed buried." },
  { title: "DAWN OF THE DEAD", year: 1978, director: "George A. Romero", cast: "David Emge · Ken Foree · Scott H. Reiniger", genre: "HORROR", overview: "A small group of survivors seek refuge in a shopping mall as the world outside collapses." },
  { title: "THE WICKER MAN", year: 1973, director: "Robin Hardy", cast: "Edward Woodward · Christopher Lee · Britt Ekland", genre: "FOLK HORROR", overview: "A police sergeant arrives on a remote island to investigate a disappearance and finds a community with unfamiliar customs." },
  { title: "HOUSE", year: 1977, director: "Nobuhiko Obayashi", cast: "Kimiko Ikegami · Miki Jinbo · Kumiko Oba", genre: "FANTASY / HORROR", overview: "A schoolgirl and her friends visit a country house where ordinary rooms become playful and increasingly impossible." },
  { title: "THE TERMINATOR", year: 1984, director: "James Cameron", cast: "Arnold Schwarzenegger · Linda Hamilton · Michael Biehn", genre: "SCI-FI / ACTION", overview: "A relentless machine arrives from the future to find a young woman whose life is tied to humanity's survival." },
  { title: "TERMINATOR 2: JUDGMENT DAY", year: 1991, director: "James Cameron", cast: "Arnold Schwarzenegger, Linda Hamilton, Edward Furlong", genre: "SCI-FI / ACTION / THRILLER", overview: "A reprogrammed Terminator protects a young John Connor from a more advanced machine sent to kill him." },
  { title: "GHOSTBUSTERS", year: 1984, director: "Ivan Reitman", cast: "Bill Murray · Dan Aykroyd · Sigourney Weaver", genre: "COMEDY / FANTASY", overview: "Three eccentric researchers set up a paranormal removal service in New York and encounter a threat on a much larger scale." },
  { title: "ALIEN", year: 1979, director: "Ridley Scott", cast: "Sigourney Weaver · Tom Skerritt · John Hurt", genre: "SCI-FI / HORROR", overview: "The crew of a commercial spacecraft answers a distress signal and brings an unknown life form aboard." },
  { title: "SUSPIRIA", year: 1977, director: "Dario Argento", cast: "Jessica Harper · Stefania Casini · Joan Bennett", genre: "HORROR", overview: "A young dancer arrives at a prestigious academy where a series of terrifying events point to something hidden beneath its routines." },
  { title: "PULP FICTION", year: 1994, director: "Quentin Tarantino", cast: "John Travolta · Uma Thurman · Samuel L. Jackson", genre: "CRIME / DRAMA" },
  { title: "GOODFELLAS", year: 1990, director: "Martin Scorsese", cast: "Ray Liotta · Robert De Niro · Joe Pesci", genre: "CRIME / DRAMA" },
  { title: "SE7EN", year: 1995, director: "David Fincher", cast: "Brad Pitt · Morgan Freeman · Gwyneth Paltrow", genre: "CRIME / THRILLER" },
  { title: "FIGHT CLUB", year: 1999, director: "David Fincher", cast: "Edward Norton · Brad Pitt · Helena Bonham Carter", genre: "DRAMA / THRILLER" },
  { title: "TRAINSPOTTING", year: 1996, director: "Danny Boyle", cast: "Ewan McGregor · Ewen Bremner · Jonny Lee Miller", genre: "DRAMA" },
  { title: "HEAT", year: 1995, director: "Michael Mann", cast: "Al Pacino · Robert De Niro · Val Kilmer", genre: "CRIME / ACTION" },
  { title: "THE BIG LEBOWSKI", year: 1998, director: "Joel Coen", cast: "Jeff Bridges · John Goodman · Julianne Moore", genre: "COMEDY / CRIME" },
  { title: "BOOGIE NIGHTS", year: 1997, director: "Paul Thomas Anderson", cast: "Mark Wahlberg · Julianne Moore · Burt Reynolds", genre: "DRAMA" },
  { title: "THE CROW", year: 1994, director: "Alex Proyas", cast: "Brandon Lee · Ernie Hudson · Michael Wincott", genre: "ACTION / FANTASY" },
  { title: "TOTAL RECALL", year: 1990, director: "Paul Verhoeven", cast: "Arnold Schwarzenegger · Rachel Ticotin · Sharon Stone", genre: "SCI-FI / ACTION" },
  { title: "PREDATOR", year: 1987, director: "John McTiernan", cast: "Arnold Schwarzenegger · Carl Weathers · Kevin Peter Hall", genre: "SCI-FI / ACTION" },
  { title: "ALIENS", year: 1986, director: "James Cameron", cast: "Sigourney Weaver · Michael Biehn · Carrie Henn", genre: "SCI-FI / HORROR" },
  { title: "THE ABYSS", year: 1989, director: "James Cameron", cast: "Ed Harris · Mary Elizabeth Mastrantonio · Michael Biehn", genre: "SCI-FI / DRAMA" },
  { title: "JURASSIC PARK", year: 1993, director: "Steven Spielberg", cast: "Sam Neill · Laura Dern · Jeff Goldblum", genre: "SCI-FI / ADVENTURE" },
  { title: "THE SILENCE OF THE LAMBS", year: 1991, director: "Jonathan Demme", cast: "Jodie Foster · Anthony Hopkins · Scott Glenn", genre: "THRILLER / CRIME" },
  { title: "JACOB'S LADDER", year: 1990, director: "Adrian Lyne", cast: "Tim Robbins · Elizabeth Peña · Danny Aiello", genre: "HORROR / THRILLER" },
  { title: "CANDYMAN", year: 1992, director: "Bernard Rose", cast: "Virginia Madsen · Tony Todd · Xander Berkeley", genre: "HORROR" },
  { title: "HELLRAISER", year: 1987, director: "Clive Barker", cast: "Andrew Robinson · Clare Higgins · Ashley Laurence", genre: "HORROR" },
  { title: "A NIGHTMARE ON ELM STREET", year: 1984, director: "Wes Craven", cast: "Heather Langenkamp · Robert Englund · Johnny Depp", genre: "HORROR" },
  { title: "HALLOWEEN", year: 1978, director: "John Carpenter", cast: "Donald Pleasence · Jamie Lee Curtis · Tony Moran", genre: "HORROR" },
  { title: "TAXI DRIVER", year: 1976, director: "Martin Scorsese", cast: "Robert De Niro · Jodie Foster · Cybill Shepherd", genre: "DRAMA / THRILLER" },
  { title: "CARRIE", year: 1976, director: "Brian De Palma", cast: "Sissy Spacek · Piper Laurie · Amy Irving", genre: "HORROR / DRAMA" },
  { title: "STALKER", year: 1979, director: "Andrei Tarkovsky", cast: "Aleksandr Kaidanovsky · Anatoly Solonitsyn · Nikolai Grinko", genre: "SCI-FI / DRAMA" },
  { title: "WILD AT HEART", year: 1990, director: "David Lynch", cast: "Nicolas Cage · Laura Dern · Willem Dafoe", genre: "CRIME / ROMANCE" },
  { title: "LOST HIGHWAY", year: 1997, director: "David Lynch", cast: "Bill Pullman · Patricia Arquette · John Roselius", genre: "MYSTERY / THRILLER" },
  { title: "FARGO", year: 1996, director: "Joel Coen", cast: "Frances McDormand · William H. Macy · Steve Buscemi", genre: "CRIME / COMEDY" },
  { title: "L.A. CONFIDENTIAL", year: 1997, director: "Curtis Hanson", cast: "Kevin Spacey · Russell Crowe · Guy Pearce", genre: "CRIME / DRAMA" },
  { title: "BATMAN", year: 1989, director: "Tim Burton", cast: "Michael Keaton · Jack Nicholson · Kim Basinger", genre: "ACTION / FANTASY" },
  { title: "BATMAN RETURNS", year: 1992, director: "Tim Burton", cast: "Michael Keaton · Michelle Pfeiffer · Danny DeVito", genre: "ACTION / FANTASY" },
  { title: "DIE HARD", year: 1988, director: "John McTiernan", cast: "Bruce Willis · Alan Rickman · Bonnie Bedelia", genre: "ACTION / THRILLER" },
  { title: "STARSHIP TROOPERS", year: 1997, director: "Paul Verhoeven", cast: "Casper Van Dien · Dina Meyer · Denise Richards", genre: "SCI-FI / ACTION" },
  { title: "THE RUNNING MAN", year: 1987, director: "Paul Michael Glaser", cast: "Arnold Schwarzenegger · Maria Conchita Alonso · Richard Dawson", genre: "SCI-FI / ACTION" },
  { title: "MAD MAX", year: 1979, director: "George Miller", cast: "Mel Gibson · Joanne Samuel · Hugh Keays-Byrne", genre: "ACTION / SCI-FI" },
  { title: "THE ROAD WARRIOR", year: 1981, director: "George Miller", cast: "Mel Gibson · Bruce Spence · Michael Preston", genre: "ACTION / SCI-FI" },
  { title: "SCREAM", year: 1996, director: "Wes Craven", cast: "Neve Campbell · Courteney Cox · David Arquette", genre: "HORROR / THRILLER" },
  { title: "THE MUMMY", year: 1999, director: "Stephen Sommers", cast: "Brendan Fraser · Rachel Weisz · John Hannah", genre: "ACTION / FANTASY" },
  { title: "THE WITCHES", year: 1990, director: "Nicolas Roeg", cast: "Anjelica Huston · Mai Zetterling · Jasen Fisher", genre: "FANTASY / HORROR" },
  { title: "THE FUGITIVE", year: 1993, director: "Andrew Davis", cast: "Harrison Ford · Tommy Lee Jones · Sela Ward", genre: "THRILLER / ACTION" },
  { title: "THE MATRIX", year: 1999, director: "The Wachowskis", cast: "Keanu Reeves · Laurence Fishburne · Carrie-Anne Moss", genre: "SCI-FI / ACTION" },
  { title: "THE TRUMAN SHOW", year: 1998, director: "Peter Weir", cast: "Jim Carrey · Laura Linney · Ed Harris", genre: "DRAMA / SCI-FI" },
  { title: "AMERICAN HISTORY X", year: 1998, director: "Tony Kaye", cast: "Edward Norton · Edward Furlong · Beverly D'Angelo", genre: "DRAMA" },
  { title: "THE GREEN MILE", year: 1999, director: "Frank Darabont", cast: "Tom Hanks · Michael Clarke Duncan · David Morse", genre: "DRAMA / FANTASY" },
  { title: "BEING JOHN MALKOVICH", year: 1999, director: "Spike Jonze", cast: "John Cusack · Cameron Diaz · Catherine Keener", genre: "COMEDY / FANTASY" },
  { title: "EYES WIDE SHUT", year: 1999, director: "Stanley Kubrick", cast: "Tom Cruise · Nicole Kidman · Sydney Pollack", genre: "DRAMA / MYSTERY" },
  { title: "STEP BROTHERS", year: 2008, director: "Adam McKay", cast: "Will Ferrell · John C. Reilly · Richard Jenkins", genre: "COMEDY", overview: "Brennan Huff and Dale Doback are grown men whose lives are upended when their single parents marry. Forced to share a home, the two childish rivals turn every ordinary moment into a competition." },
  { title: "BULLY", year: 2001, director: "Larry Clark", cast: "Brad Renfro · Rachel Miner · Nick Stahl", genre: "THRILLER / DRAMA", overview: "A group of disaffected Florida teenagers become entangled in a violent plan to stop the abuse and intimidation inflicted by one of their friends." },
  { title: "BEN-HUR", year: 2016, director: "Timur Bekmambetov", cast: "Jack Huston · Toby Kebbell · Rodrigo Santoro", genre: "ACTION / DRAMA", overview: "Judah Ben-Hur, a prince falsely accused of treason by his adopted brother, survives slavery and returns to seek justice in the Roman world." }
];

const knownRuntimes = {
  "THE THING": "1:49", "VIDEODROME": "1:27", "BLUE VELVET": "2:00",
  "POSSESSION": "2:04", "PARIS, TEXAS": "2:25", "AFTER HOURS": "1:37",
  "BLADE RUNNER": "1:57", "THE SHINING": "2:26", "AKIRA": "2:04",
  "THE WARRIORS": "1:32", "BRAZIL": "2:22", "THE FLY": "1:36",
  "ROBOCOP": "1:42", "ERASERHEAD": "1:29", "THE LOST BOYS": "1:37",
  "ESCAPE FROM NEW YORK": "1:39", "THE EVIL DEAD": "1:25", "DAWN OF THE DEAD": "2:07",
  "THE WICKER MAN": "1:28", "HOUSE": "1:28", "THE TERMINATOR": "1:47",
  "TERMINATOR 2: JUDGMENT DAY": "2:17", "GHOSTBUSTERS": "1:45", "ALIEN": "1:57", "SUSPIRIA": "1:39",
  "BEN-HUR": "2:05", "STEP BROTHERS": "1:38", "BULLY": "1:53"
};
const publicMovieArt = {
  "THE THING": "https://www.musicboxtheatre.com/sites/default/files/promo-poster/the-thing-poster.jpeg",
  "VIDEODROME": "https://filmartgallery.com/cdn/shop/products/Videodrome-Vintage-Movie-Poster-Original_01f21490_1024x1024.jpg?v=1771953110",
  "THE SHINING": "https://filmartgallery.com/cdn/shop/files/The-Shining-Vintage-Movie-Poster-Original_acd1b5da_5000x.jpg?v=1771934771&width=900",
  "AKIRA": "https://www.impawards.com/1988/posters/akira_ver2_xxlg.jpg",
  "THE WARRIORS": "https://filmartgallery.com/cdn/shop/files/The-Warriors-Vintage-Movie-Poster-Original_22d2a999_5000x.jpg?v=1771935245&width=900",
  "BLADE RUNNER": "https://www.orsonandwelles.co.uk/cdn/shop/products/Blade-Runner-1982-US-1-Sheet-NSS-Style-Film-Poster-John-Alvin_2000x.jpg?v=1612268188",
  "ROBOCOP": "https://pixeldemonmg.co.uk/cdn/shop/files/robocop-p290406.jpg?v=1698176766&width=900",
  "GHOSTBUSTERS": "https://www.originalfilmart.com/cdn/shop/products/ghostbusters_1984_original_film_art_b3084825-35a3-4858-ba2d-97a4d9b6563d_5000x.jpg?v=1598431803&width=900",
  "ALIEN": "https://www.originalfilmart.com/cdn/shop/files/alien_1979_linen_original_film_art_1600x.webp?v=1687095639",
  "AFTER HOURS": "https://www.originalfilmart.com/cdn/shop/products/after_hours_1985_styleB_original_film_art_2000x.jpg?v=1584988878",
  "SUSPIRIA": "https://filmartgallery.com/cdn/shop/products/Suspiria-Vintage-Movie-Poster-Original_90470cc2_600x.jpg?v=1771944299",
  "JURASSIC PARK": "https://filmartgallery.com/cdn/shop/files/Jurassic-Park-Vintage-Movie-Poster-Original_5000x.jpg?v=1771935187&width=900",
  "PULP FICTION": "https://filmartgallery.com/cdn/shop/files/Pulp-Fiction-Vintage-Movie-Poster-Original_8d951d93_5000x.jpg?v=1771978705&width=900",
  "STEP BROTHERS": "https://www.sonypictures.com/sites/default/files/styles/max_560x840/public/title-key-art/450688_StepBrothers_2008_1400x2100_US.jpg?itok=qfBBSVlL",
  "BULLY": "https://prod3.agileticketing.net/images/user/fsc_2553/bully-poster.jpg"
};
filmLibrary.forEach(function (movie, index) {
  movie.runtime = knownRuntimes[movie.title] || "—";
  movie.lastRented = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "04 JAN 2021" : movie.title === "BEN-HUR" ? "29 SEP 2025" : movie.title === "STEP BROTHERS" ? "09 JUL 2025" : "NOT IN AVAILABLE ARCHIVE";
  movie.rentalStatus = movie.title === "BULLY" ? "ON HOLD SINCE 20 APR 2026" : "";
  movie.lists = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "LETTERBOXD TOP 50 FILMS · ONE MILLION WATCHED CLUB" : movie.title === "STEP BROTHERS" ? "ONE MILLION WATCHED CLUB" : movie.title === "BULLY" ? "NO HOPE" : "NOT IN AVAILABLE ARCHIVE";
  movie.code = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "TZH-BSN" : movie.title === "BEN-HUR" ? "3YS-PPE" : movie.title === "STEP BROTHERS" ? "2DR-AMC" : movie.title === "BULLY" ? "REO-B3B" : "DEMO-" + String(index + 1).padStart(4, "0");
  movie.brandedSleeve = movie.title === "STEP BROTHERS" || movie.title === "BULLY";
  movie.sleeveSticker = movie.title === "STEP BROTHERS" ? "ONE MILLION WATCHED CLUB" : movie.title === "BULLY" ? "NO HOPE" : "";
  movie.coverUrl = movie.title === "TERMINATOR 2: JUDGMENT DAY"
    ? "https://covers.videotapes.io/sleeves/df69b367-d20c-41ae-b2dc-880d822b50c7/e5663a5a/thumb1200.webp"
    : movie.title === "BEN-HUR"
      ? "https://cdn.cultura.com/cdn-cgi/image/width%3D830/media/pim/TITELIVE/35_5053083103187_vid.jpg"
      : publicMovieArt[movie.title] || "";
  movie.coverPosition = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "right center" : "center center";
  movie.staffPick = movie.title === "TERMINATOR 2: JUDGMENT DAY" || movie.title === "STEP BROTHERS";
  movie.rating = movie.title === "TERMINATOR 2: JUDGMENT DAY" || movie.title === "STEP BROTHERS" ? "★★★★★" : "";
});

const palette = [
  ["#0e2930", "#d06a46", "#d3b88b"], ["#341c2c", "#b7474e", "#d7a76c"],
  ["#1e2b3c", "#65808a", "#d9c5a5"], ["#2b241f", "#a94d32", "#e0c88b"],
  ["#243321", "#a5a35b", "#d3bf8a"], ["#1a1b25", "#674c6c", "#d6c3a0"],
  ["#282020", "#b47a3e", "#e4d3b6"], ["#202e39", "#366f7a", "#d7d1b3"]
];
const posterTextures = [];
const posterCanvases = [];
const spineTextures = [];
const tapeBodyGeometry = new THREE.BoxGeometry(0.13, 0.36, 0.24);
const tapeFrontGeometry = new THREE.PlaneGeometry(0.24, 0.36);
const tapeBodyMaterial = new THREE.MeshStandardMaterial({ color: 0x171b1c, roughness: .8, metalness: .12 });
const shelfLabelTextures = new Map();
const SEGMENT_LENGTH = 4.4;
const allTapes = [];
const tapeMeshes = [];
const tapeInstancedGroups = new Map();
const anomalyMeshes = [];
let tapeBodyMesh = null;
let selectedTapeDisplay = null;
let selectedTapeFront = null;
let selectedTapeBack = null;
let selectedTapeSpine = null;
let selectedTapeAnimation = null;
let selectedTapeRecord = null;
let selectedTapeIsFlipped = false;
const backCoverTextures = new Map();
const anomalyFound = new Set();
const vrButtonStates = new WeakMap();
const browseGenreOptions = [
  { label: "ACTION COMEDY", pattern: /ACTION|COMEDY/ },
  { label: "DRAMA MYSTERY", pattern: /DRAMA|MYSTERY/ },
  { label: "SCI-FI", pattern: /SCI-FI|DYSTOPIAN/ },
  { label: "HORROR", pattern: /HORROR|SURREAL/ },
  { label: "ALL FILMS", pattern: /.*/ }
];
const browseLetterOptions = ["B-C", "D-F", "G-L", "M-R", "S-Z", "ALL"];
let browseGenreIndex = 0;
let browseLetterIndex = 0;
const vrJumpStates = new WeakMap();


const keys = Object.create(null);
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
let renderer;
let composer;
let depthOfFieldPass = null;
let vhsPass;
let scene;
let camera;
let clock;
let flashlight;
let flashlightOn = false;
let battery = 100;
let survivalMode = false;
let gameStarted = false;
let tapeFocus = null;
let yaw = 0;
let pitch = 0;
let verticalVelocity = 0;
let jumpHeight = 0;
let jumpRequested = false;
let pointerLocked = false;
let touchLook = null;
let toastTimer;
let segmentGroups = [];
let animationFrameCount = 0;
let titleLogo = null;
let floorMesh = null;
let ceilingMesh = null;
let endlessWalls = [];
let sessionStartedAt = 0;
let elapsedSeconds = 0;
let sessionAccumulatedSeconds = 0;
let sessionResumeAt = 0;
let sessionTimerPaused = true;
let activeInfo = false;

const VHSShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: [
    "uniform sampler2D tDiffuse;",
    "uniform float uTime;",
    "uniform vec2 uResolution;",
    "varying vec2 vUv;",
    "float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }",
    "void main(){",
    "  vec2 centered=(vUv-0.5)*2.0;",
    "  float radius=dot(centered,centered);",
    "  centered*=1.0+0.045*radius;",
    "  vec2 uv=centered*0.5+0.5;",
    "  float band=floor(uv.y*18.0);",
    "  float jitter=sin(uTime*2.7+band*13.0)*0.0007;",
    "  float tear=step(0.997,hash(vec2(floor(uTime*7.0),band)))*0.012;",
    "  uv.x+=jitter+tear;",
    "  vec2 shift=vec2(0.0017+jitter*1.5,0.0);",
    "  vec4 c=texture2D(tDiffuse,uv);",
    "  c.r=texture2D(tDiffuse,uv+shift).r;",
    "  c.b=texture2D(tDiffuse,uv-shift).b;",
    "  vec3 ghost=texture2D(tDiffuse,uv+vec2(-0.0025,0.0003)).rgb;",
    "  c.rgb=mix(c.rgb,ghost,0.075);",
    "  float scan=sin(uv.y*uResolution.y*1.15+uTime*5.5)*0.014;",
    "  c.rgb-=scan;",
    "  float grain=(hash(uv*uResolution+uTime*41.0)-0.5)*0.045;",
    "  c.rgb+=grain;",
    "  float tracking=step(0.998,fract(uTime*0.113))*step(0.48,uv.y)*step(uv.y,0.51);",
    "  c.rgb=mix(c.rgb,vec3(0.78,0.80,0.74),tracking*0.32);",
    "  float vignette=1.0-smoothstep(0.22,0.91,length(centered));",
    "  c.rgb*=mix(0.56,1.04,vignette);",
    "  if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0) c.rgb*=0.0;",
    "  gl_FragColor=c;",
    "}"
  ].join("\n")
};

function seeded(index, salt) {
  const x = Math.sin((index + 1) * 127.1 + (salt || 0) * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makePoster(movie, index) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d");
  const colors = palette[index % palette.length];
  const grad = ctx.createLinearGradient(0, 0, 256, 384);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(.58, colors[1]);
  grad.addColorStop(1, "#080b0c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);
  ctx.globalAlpha = .45;
  for (let i = 0; i < 13; i++) {
    const x = seeded(index * 17 + i, 2) * 280 - 20;
    const y = seeded(index * 29 + i, 9) * 360;
    const r = 18 + seeded(index * 31 + i, 4) * 85;
    ctx.fillStyle = i % 2 ? colors[2] : colors[0];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(0,0,0,.24)";
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = "rgba(238,223,187,.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.fillStyle = "rgba(236,226,203,.85)";
  ctx.font = "600 12px monospace";
  ctx.fillText("MIDNIGHT VIDEO", 19, 34);
  ctx.fillStyle = colors[2];
  ctx.fillRect(20, 54, 34, 3);
  ctx.save();
  ctx.translate(128, 200);
  ctx.rotate((seeded(index, 6) - .5) * .2);
  ctx.fillStyle = "rgba(8,9,10,.33)";
  ctx.beginPath();
  ctx.ellipse(0, 9, 76, 92, .2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(232,222,199,.96)";
  ctx.font = "900 35px Arial";
  ctx.textAlign = "center";
  const words = movie.title.split(" ");
  let line = "";
  const lines = [];
  for (const word of words) {
    const test = (line + " " + word).trim();
    if (ctx.measureText(test).width > 220) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  const titleY = 268 - Math.max(0, lines.length - 2) * 17;
  lines.slice(0, 3).forEach(function (part, i) { ctx.fillText(part, 128, titleY + i * 36); });
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(229,212,176,.76)";
  ctx.font = "600 11px monospace";
  ctx.fillText(String(movie.year) + "  /  RENTAL COPY", 20, 340);
  if (movie.title === "TERMINATOR 2: JUDGMENT DAY") {
    ctx.fillStyle = "#e3d6b7";
    ctx.fillRect(0, 0, 256, 384);
    const art = ctx.createLinearGradient(0, 0, 256, 300);
    art.addColorStop(0, "#17232a");
    art.addColorStop(.52, "#44535a");
    art.addColorStop(1, "#10171b");
    ctx.fillStyle = art;
    ctx.fillRect(0, 0, 256, 305);
    ctx.save();
    ctx.fillStyle = "rgba(7,12,16,.68)";
    ctx.beginPath();
    ctx.moveTo(40, 270); ctx.lineTo(58, 112); ctx.lineTo(99, 55);
    ctx.lineTo(152, 40); ctx.lineTo(208, 112); ctx.lineTo(232, 278);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(168,185,188,.42)";
    ctx.beginPath(); ctx.ellipse(145, 145, 58, 83, -.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(9,15,20,.8)";
    ctx.fillRect(101, 132, 87, 12);
    ctx.fillStyle = "#f4c18c";
    ctx.fillRect(111, 137, 21, 3); ctx.fillRect(157, 137, 21, 3);
    ctx.fillStyle = "rgba(7,12,16,.72)";
    ctx.beginPath(); ctx.moveTo(45, 296); ctx.lineTo(72, 218); ctx.lineTo(185, 218); ctx.lineTo(233, 296); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#15191b";
    ctx.fillRect(0, 305, 256, 79);
    ctx.fillStyle = "#e9e1d0";
    ctx.font = "900 29px Arial";
    ctx.textAlign = "left";
    ctx.fillText("TERMINATOR 2", 13, 338);
    ctx.font = "700 14px Arial";
    ctx.fillText("JUDGMENT DAY", 14, 357);
    ctx.fillStyle = "#d3b96e";
    ctx.fillRect(0, 375, 256, 9);
    ctx.beginPath(); ctx.arc(205, 277, 36, 0, Math.PI * 2);
    ctx.fillStyle = "#efe8d8"; ctx.fill();
    ctx.fillStyle = "#6c7f87"; ctx.textAlign = "center";
    ctx.font = "700 7px monospace"; ctx.fillText("STAFF PICK", 205, 267);
    ctx.font = "900 11px Arial"; ctx.fillText("★★★★★", 205, 283);
  } else {
    ctx.fillStyle = "rgba(207,59,46,.95)";
    ctx.fillRect(20, 350, 216, 5);
  }
  for (let i = 0; i < 950; i++) {
    const x = seeded(index * 1000 + i, 1) * 256;
    const y = seeded(index * 2000 + i, 3) * 384;
    ctx.fillStyle = "rgba(255,255,255," + (seeded(i, index) * .08) + ")";
    ctx.fillRect(x, y, 1, 1);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  posterCanvases.push(c);
  posterTextures.push(texture);
  return texture;
}

function makeAnomalyTexture(anomalyIndex) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d");
  const oddColors = [["#fa4939","#641b25","#10090d"],["#8bcbba","#1d4b4d","#071517"],["#d2ba77","#5b351d","#140d08"],["#a7a5d8","#39315e","#0c0a18"]];
  const colors = oddColors[anomalyIndex % oddColors.length];
  ctx.fillStyle = colors[2];
  ctx.fillRect(0, 0, 256, 384);
  const g = ctx.createRadialGradient(128, 177, 12, 128, 177, 160);
  g.addColorStop(0, colors[0]);
  g.addColorStop(.38, colors[1]);
  g.addColorStop(1, colors[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = "#e8d2b1";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 232, 360);
  const warningLabels = ["DO NOT REWIND","RETURN TO AISLE 0","NO SIGNAL","SIDE B IS NOT EMPTY","NOT IN CATALOGUE","LAST COPY","TRACKING ERROR","DUE YESTERDAY"];
  const footerLabels = ["PLAYBACK UNKNOWN","NO SIGNAL FOUND","REWIND REQUIRED","RETURN NOT POSSIBLE","SHELF 00","RECORDED 03:17","COPY 000","DO NOT WATCH"];
  ctx.fillStyle = "#e8d7b9";
  ctx.font = "600 11px monospace";
  ctx.fillText(warningLabels[anomalyIndex % warningLabels.length], 18, 38);
  ctx.textAlign = "center";
  ctx.font = "900 " + (anomalyIndex % 3 === 0 ? "105px" : "83px") + " Arial";
  ctx.fillText(anomalyIndex % 4 === 1 ? "!" : anomalyIndex % 4 === 2 ? "∅" : "?", 128, 230);
  ctx.font = "600 10px monospace";
  ctx.fillText(footerLabels[(anomalyIndex * 3) % footerLabels.length], 128, 330);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addBox(parent, size, position, material, castShadow) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow !== false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addNeonSign(parent, z) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#111413";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#bd352e";
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
  ctx.shadowColor = "#e53c34";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#f0d7b4";
  ctx.font = "900 92px Arial";
  ctx.textAlign = "center";
  ctx.fillText("OPEN 24 HOURS", 512, 122);
  ctx.fillStyle = "#ef6350";
  ctx.font = "600 42px monospace";
  ctx.fillText("ALWAYS.", 512, 190);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(3.43, 4.02, z);
  sign.rotation.y = -Math.PI / 2;
  parent.add(sign);
  const glow = new THREE.PointLight(0xc93b2f, 4.8, 8, 2);
  glow.position.set(3.12, 3.8, z + .3);
  parent.add(glow);
}

function makePegboard() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#25292a";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 9; y < 512; y += 14) {
    for (let x = 9; x < 512; x += 14) {
      ctx.fillStyle = "rgba(3,5,6,.45)";
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(167,166,151,.1)";
      ctx.fillRect(x + 2, y - 2, 1, 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 4);
  return t;
}

function makeSpineTexture(movie, index) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d");
  const colors = palette[index % palette.length];
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = "rgba(0,0,0,.24)";
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = colors[2];
  ctx.fillRect(13, 14, 230, 7);
  ctx.fillRect(13, 363, 230, 7);
  ctx.save();
  ctx.translate(128, 192);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#e7dec9";
  ctx.textAlign = "center";
  ctx.font = "700 24px Arial";
  let title = movie.title;
  while (ctx.measureText(title).width > 270) title = title.slice(0, -1);
  ctx.fillText(title, 0, 7);
  ctx.restore();
  ctx.fillStyle = "rgba(231,222,201,.7)";
  ctx.font = "600 12px monospace";
  ctx.fillText(String(movie.year), 18, 54);
  ctx.fillStyle = "rgba(204,56,46,.95)";
  ctx.fillRect(18, 330, 220, 5);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = "rgba(255,255,255," + (seeded(i, index) * .06) + ")";
    ctx.fillRect(seeded(index * 300 + i, 2) * 256, seeded(index * 500 + i, 3) * 384, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  spineTextures[index] = tex;
  return tex;
}

function makeShelfLabel(text) {
  if (shelfLabelTextures.has(text)) return shelfLabelTextures.get(text);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#15191a";
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = "#8b806b";
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = "#d3c7ac";
  ctx.font = "600 37px monospace";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 61);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  shelfLabelTextures.set(text, tex);
  return tex;
}

function addWorldSign(parent, text, position, rotationY, width, height, accent) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 180;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#111516";
  ctx.fillRect(0, 0, 768, 180);
  ctx.strokeStyle = accent || "#a33b31";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 752, 164);
  ctx.fillStyle = "#ded4bf";
  ctx.font = "900 58px Arial";
  ctx.textAlign = "center";
  ctx.fillText(text, 384, 112);
  ctx.fillStyle = accent || "#a33b31";
  ctx.fillRect(28, 143, 712, 7);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width || 2.4, height || .56), new THREE.MeshBasicMaterial({ map: texture }));
  sign.position.set(position[0], position[1], position[2]);
  sign.rotation.y = rotationY || 0;
  parent.add(sign);
  return sign;
}

function buildSegment(index, pegboard) {
  const group = new THREE.Group();
  group.position.z = index * SEGMENT_LENGTH;
  group.userData.segmentIndex = index;
  group.userData.tapeRecords = [];
  const pegMaterial = new THREE.MeshStandardMaterial({ map: pegboard, color: 0x737a70, roughness: .92, metalness: .02 });
  const shelfMaterial = new THREE.MeshStandardMaterial({ color: 0x262d29, roughness: .82, metalness: .24 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x111615, roughness: .72, metalness: .5 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x656b62, roughness: .62, metalness: .38 });
  const leftFascia = new THREE.MeshStandardMaterial({ color: 0x805038, roughness: .94 });
  const rightFascia = new THREE.MeshStandardMaterial({ color: 0x77732b, roughness: .94 });
  const shelfGroups = [
    { label: "A–Z · DRAMA / MYSTERY", match: /DRAMA|MYSTERY/ },
    { label: "A–Z · SCI-FI", match: /SCI-FI|DYSTOPIAN/ },
    { label: "A–Z · ACTION / CULT", match: /ACTION|COMEDY|FANTASY|THRILLER/ },
    { label: "A–Z · HORROR", match: /HORROR|SURREAL/ }
  ];
  const rowMovies = shelfGroups.map(function (shelf) {
    return filmLibrary.filter(function (movie) { return shelf.match.test(movie.genre); }).sort(function (a, b) { return a.title.localeCompare(b.title); });
  });
  const aisleLabels = shelfGroups.map(function (shelf) { return shelf.label; });
  for (const side of [-1, 1]) {
    addBox(group, [.16, 3.92, SEGMENT_LENGTH], [side * 3.57, 2.12, 0], pegMaterial, false);
    addBox(group, [.09, .54, SEGMENT_LENGTH], [side * 3.47, 4.14, 0], side < 0 ? leftFascia : rightFascia, false);
    addBox(group, [.11, .13, SEGMENT_LENGTH], [side * 3.12, .48, 0], darkMetal, false);
    // Promotional sleeves and movie posters above the upper shelf, like the reference store.
    for (let posterIndex = 0; posterIndex < 3; posterIndex++) {
      const movieIndex = Math.abs(index * 11 + posterIndex * 7 + (side + 1) * 5) % filmLibrary.length;
      const posterZ = -1.45 + posterIndex * 1.35;
      const backing = new THREE.Mesh(
        new THREE.PlaneGeometry(.68, .84),
        new THREE.MeshStandardMaterial({ color: 0x111515, roughness: .82, metalness: .08 })
      );
      backing.position.set(side * 3.485, 3.68, posterZ);
      backing.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(backing);
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(.62, .78),
        new THREE.MeshBasicMaterial({ map: posterTextures[movieIndex] })
      );
      poster.userData.movieIndex = movieIndex;
      poster.userData.isPromoPoster = true;
      poster.position.set(side * 3.477, 3.68, posterZ);
      poster.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(poster);
    }
    for (let row = 0; row < 4; row++) {
      const y = .68 + row * .82;
      addBox(group, [.94, .075, SEGMENT_LENGTH], [side * 3.04, y - .22, 0], shelfMaterial, true);
      addBox(group, [.045, .055, SEGMENT_LENGTH], [side * 2.57, y - .17, 0], trimMaterial, false);
      for (let col = 0; col < 16; col++) {
        const candidates = rowMovies[row].length ? rowMovies[row] : filmLibrary;
        const movie = candidates[(col + Math.abs(index) * 2) % candidates.length];
        const movieIndex = filmLibrary.indexOf(movie);
        const isFrontCover = (row === 1 || row === 2) ? col % 2 === 0 : col % 8 === 3;
        if (!isFrontCover && !spineTextures[movieIndex]) makeSpineTexture(movie, movieIndex);
        const record = {
          movie: movie,
          canvas: posterCanvases[movieIndex],
          movieIndex: movieIndex,
          isFrontCover: isFrontCover,
          side: side,
          localX: side * 2.86,
          localY: y + .02,
          localZ: -SEGMENT_LENGTH / 2 + .16 + col * .27,
          frontRotationY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
          segment: group,
          anomaly: false,
          anomalyIndex: -1,
          markerMesh: null,
          frontMesh: null,
          frontInstanceId: -1,
          bodyInstanceId: -1
        };
        group.userData.tapeRecords.push(record);
        allTapes.push(record);
      }
      const labelTexture = makeShelfLabel(aisleLabels[row]);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(.76, .14), new THREE.MeshBasicMaterial({ map: labelTexture }));
      label.position.set(side * 2.54, y - .06, SEGMENT_LENGTH * .39);
      label.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(label);
    }
    for (let rack = 0; rack < 2; rack++) {
      const z = -SEGMENT_LENGTH / 2 + rack * SEGMENT_LENGTH;
      addBox(group, [.12, 3.9, .12], [side * 3.57, 2.12, z], darkMetal, false);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .55), new THREE.MeshStandardMaterial({ color: 0x262b29, roughness: .45, metalness: .2 }));
    header.position.set(side * 3.02, 4.12, 0);
    group.add(header);
  }
  const fixtureHousing = new THREE.Mesh(new THREE.BoxGeometry(1.28, .075, 1.5), new THREE.MeshStandardMaterial({ color: 0x343a36, roughness: .8, metalness: .16 }));
  fixtureHousing.position.set(0, 4.36, 0);
  group.add(fixtureHousing);
  const tube = new THREE.Mesh(new THREE.BoxGeometry(1.08, .036, 1.28), new THREE.MeshBasicMaterial({ color: 0xf2f2df }));
  tube.position.set(0, 4.32, 0);
  group.add(tube);
  const light = new THREE.PointLight(index % 6 === 0 ? 0xb7d2dc : 0xd5d3c4, 2.9, 11, 2);
  light.position.set(0, 3.95, 0);
  group.add(light);
  group.userData.ceilingLight = light;
  group.userData.baseLightIntensity = light.intensity;
  if (Math.abs(index % 5) === 2) addNeonSign(group, -SEGMENT_LENGTH * .34);
  if (index % 4 === 1) {
    addWorldSign(group, "NEW RELEASES", [-3.42, 3.72, SEGMENT_LENGTH * .32], Math.PI / 2, .82, .3, "#a23b30");
  } else if (index % 7 === 0) {
    addWorldSign(group, "MEMBERSHIP REQUIRED", [3.42, 4.02, -SEGMENT_LENGTH * .36], -Math.PI / 2, 2.8, .54, "#6b8a8e");
  } else if (index % 6 === 3) {
    addWorldSign(group, "BE KIND · REWIND", [3.42, 3.7, -SEGMENT_LENGTH * .3], -Math.PI / 2, .82, .3, "#aa7650");
  } else if (Math.abs(index % 9) === 2) {
    addWorldSign(group, "NO HOPE", [-3.42, 3.86, -SEGMENT_LENGTH * .28], Math.PI / 2, .92, .34, "#b7a24a");
  }
  if (index === 0) {
    const cautionCanvas = document.createElement("canvas");
    cautionCanvas.width = 256;
    cautionCanvas.height = 384;
    const cautionContext = cautionCanvas.getContext("2d");
    cautionContext.fillStyle = "#e7c51c";
    cautionContext.fillRect(0, 0, 256, 384);
    cautionContext.strokeStyle = "#121715";
    cautionContext.lineWidth = 12;
    cautionContext.strokeRect(7, 7, 242, 370);
    cautionContext.fillStyle = "#111715";
    cautionContext.beginPath();
    cautionContext.moveTo(128, 45); cautionContext.lineTo(211, 190); cautionContext.lineTo(45, 190);
    cautionContext.closePath(); cautionContext.fill();
    cautionContext.fillStyle = "#e7c51c";
    cautionContext.font = "900 104px Arial";
    cautionContext.textAlign = "center";
    cautionContext.fillText("!", 128, 160);
    cautionContext.fillStyle = "#111715";
    cautionContext.font = "900 25px Arial";
    cautionContext.fillText("CAUTION", 128, 239);
    cautionContext.font = "700 20px Arial";
    cautionContext.fillText("WET FLOOR", 128, 270);
    cautionContext.font = "600 12px Arial";
    cautionContext.fillText("PISO MOJADO", 128, 294);
    const cautionTexture = new THREE.CanvasTexture(cautionCanvas);
    cautionTexture.colorSpace = THREE.SRGBColorSpace;
    const cautionSign = new THREE.Mesh(
      new THREE.PlaneGeometry(.44, .68),
      new THREE.MeshBasicMaterial({ map: cautionTexture, side: THREE.DoubleSide })
    );
    cautionSign.position.set(.56, .53, -.72);
    cautionSign.rotation.y = -.12;
    cautionSign.rotation.z = -.04;
    group.add(cautionSign);
    const cautionLeg = new THREE.Mesh(new THREE.BoxGeometry(.04, .56, .035), darkMetal);
    cautionLeg.position.set(.56, .28, -.74);
    group.add(cautionLeg);
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(.18, .22, .34, 20, 1, false),
      new THREE.MeshStandardMaterial({ color: 0xe7c51c, roughness: .76, metalness: .04 })
    );
    bucket.position.set(1.05, .17, -.98);
    group.add(bucket);
    const bucketRim = new THREE.Mesh(
      new THREE.TorusGeometry(.19, .018, 6, 24),
      new THREE.MeshStandardMaterial({ color: 0x2a2a25, roughness: .7, metalness: .25 })
    );
    bucketRim.rotation.x = Math.PI / 2;
    bucketRim.position.set(1.05, .345, -.98);
    group.add(bucketRim);
  }
  group.userData.neonTube = tube;
  return group;
}

function updateTapeMarkerPosition(record) {
  if (!record.markerMesh) return;
  const x = record.localX + (record.side < 0 ? .082 : -.082);
  const z = record.segment.position.z + record.localZ;
  record.markerMesh.position.set(x, record.localY, z);
  record.markerMesh.rotation.y = record.frontRotationY;
}

function updateTapeRecordMatrices(record, touchedMeshes) {
  const worldZ = record.segment.position.z + record.localZ;
  const identity = new THREE.Quaternion();
  const unitScale = new THREE.Vector3(1, 1, 1);
  const bodyPosition = new THREE.Vector3(record.localX, record.localY, worldZ);
  const bodyMatrix = new THREE.Matrix4().compose(bodyPosition, identity, unitScale);
  tapeBodyMesh.setMatrixAt(record.bodyInstanceId, bodyMatrix);

  const frontX = record.localX + (record.side < 0 ? .066 : -.066);
  const frontPosition = new THREE.Vector3(frontX, record.localY, worldZ);
  const frontQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, record.frontRotationY, 0));
  const frontMatrix = new THREE.Matrix4().compose(frontPosition, frontQuaternion, unitScale);
  record.frontMesh.setMatrixAt(record.frontInstanceId, frontMatrix);
  touchedMeshes.add(record.frontMesh);
  updateTapeMarkerPosition(record);
}

function updateTapeInstancesForSegment(segment) {
  if (!tapeBodyMesh || !segment.userData.tapeRecords) return;
  const touchedMeshes = new Set();
  segment.userData.tapeRecords.forEach(function (record) {
    updateTapeRecordMatrices(record, touchedMeshes);
  });
  tapeBodyMesh.instanceMatrix.needsUpdate = true;
  touchedMeshes.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
}

function buildInstancedTapes() {
  const groups = new Map();
  allTapes.forEach(function (record, bodyIndex) {
    record.bodyInstanceId = bodyIndex;
    const variant = record.isFrontCover ? "cover" : "spine";
    const key = record.movieIndex + ":" + variant;
    if (!groups.has(key)) {
      groups.set(key, { key: key, movieIndex: record.movieIndex, variant: variant, records: [] });
    }
    groups.get(key).records.push(record);
  });

  tapeBodyMesh = new THREE.InstancedMesh(tapeBodyGeometry, tapeBodyMaterial, allTapes.length);
  tapeBodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tapeBodyMesh.frustumCulled = false;
  tapeBodyMesh.castShadow = false;
  tapeBodyMesh.receiveShadow = false;
  scene.add(tapeBodyMesh);

  groups.forEach(function (group) {
    const texture = group.variant === "cover" ? posterTextures[group.movieIndex] : spineTextures[group.movieIndex];
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      color: 0xffffff,
      roughness: .68,
      metalness: .025,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.InstancedMesh(tapeFrontGeometry, material, group.records.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.movieIndex = group.movieIndex;
    mesh.userData.variant = group.variant;
    mesh.userData.items = group.records;
    group.records.forEach(function (record, instanceId) {
      record.frontMesh = mesh;
      record.frontInstanceId = instanceId;
    });
    tapeInstancedGroups.set(group.key, mesh);
    tapeMeshes.push(mesh);
    scene.add(mesh);
  });

  segmentGroups.forEach(updateTapeInstancesForSegment);
  tapeBodyMesh.instanceMatrix.needsUpdate = true;
  tapeMeshes.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.remove("visible"); }, 2400);
}

function updateAnomalyCounter() {
  anomalyCounter.innerHTML = "ANOMALIES <strong>" + anomalyFound.size + " / 38</strong>";
}

function collectAnomaly(index) {
  if (anomalyFound.has(index)) return;
  anomalyFound.add(index);
  if (anomalyMeshes[index]) anomalyMeshes[index].visible = false;
  updateAnomalyCounter();
  showToast("ANOMALY FOUND · " + anomalyFound.size + " / 38");
  if (anomalyFound.size === 38) showToast("ALL 38 ANOMALIES FOUND. THE STORE REMEMBERS YOU.");
}

function makeBackCoverTexture(movie, index) {
  if (backCoverTextures.has(index)) return backCoverTextures.get(index);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");
  const base = palette[index % palette.length];
  const gradient = ctx.createLinearGradient(0, 0, 512, 768);
  gradient.addColorStop(0, base[0]);
  gradient.addColorStop(.52, "#182021");
  gradient.addColorStop(1, "#080c0d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = "rgba(224,226,210,.62)";
  ctx.lineWidth = 5;
  ctx.strokeRect(22, 22, 468, 724);
  ctx.fillStyle = "#e7e1d1";
  ctx.font = "600 26px monospace";
  ctx.fillText("MIDNIGHT VIDEO", 42, 68);
  ctx.fillStyle = base[2];
  ctx.fillRect(42, 91, 428, 3);
  ctx.fillStyle = "#eee9dc";
  ctx.font = "900 35px Arial";
  ctx.fillText(movie.title, 42, 154, 428);
  ctx.fillStyle = "rgba(231,225,209,.85)";
  ctx.font = "600 17px monospace";
  ctx.fillText("A FILM BY " + String(movie.director || "MIDNIGHT VIDEO").toUpperCase(), 42, 194, 428);

  // The reference reverse uses a strip of stills above its synopsis.
  const sourceImage = posterTextures[index] && posterTextures[index].image;
  for (let still = 0; still < 3; still++) {
    const x = 42 + still * 144;
    ctx.fillStyle = "#080d0e";
    ctx.fillRect(x - 2, 218, 136, 94);
    if (sourceImage && (sourceImage.naturalWidth || sourceImage.width)) {
      const iw = sourceImage.naturalWidth || sourceImage.width;
      const ih = sourceImage.naturalHeight || sourceImage.height;
      const sw = iw / 3;
      ctx.drawImage(sourceImage, still * sw, 0, sw, ih, x, 220, 132, 90);
    } else {
      ctx.fillStyle = base[still % base.length];
      ctx.fillRect(x, 220, 132, 90);
      ctx.fillStyle = "rgba(240,232,210,.72)";
      ctx.font = "600 13px monospace";
      ctx.fillText("SIDE " + (still + 1), x + 12, 270);
    }
    ctx.strokeStyle = "rgba(224,226,210,.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 220, 132, 90);
  }

  ctx.fillStyle = "rgba(228,225,215,.9)";
  ctx.font = "400 18px Arial";
  const words = String(movie.overview || "A film from the Midnight Video sample collection.").split(/\\s+/);
  let line = "";
  let y = 358;
  words.forEach(function (word) {
    const test = (line + " " + word).trim();
    if (ctx.measureText(test).width > 420) {
      if (y < 490) ctx.fillText(line, 42, y);
      line = word;
      y += 25;
    } else {
      line = test;
    }
  });
  if (line && y < 490) ctx.fillText(line, 42, y);

  ctx.fillStyle = "#c6c1b2";
  ctx.font = "600 14px monospace";
  ctx.fillText("STARRING  " + String(movie.cast || "CAST NOT LISTED").toUpperCase(), 42, 520, 428);
  ctx.fillStyle = "#e4ddc8";
  ctx.fillRect(42, 552, 428, 126);
  ctx.strokeStyle = "rgba(30,38,34,.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 552, 428, 126);
  ctx.fillStyle = "#334b4b";
  ctx.font = "700 18px Arial";
  ctx.fillText("MIDNIGHT VIDEO", 58, 580);
  ctx.font = "700 12px Arial";
  ctx.fillText("RENTAL RECORD", 58, 598);
  ctx.fillStyle = "#3c403b";
  ctx.font = "600 14px monospace";
  ctx.fillText("TITLE  " + movie.title, 58, 625, 390);
  ctx.fillText("CODE   " + (movie.code || "—"), 58, 647);
  ctx.fillText(movie.rentalStatus || ("LAST RENTED  " + (movie.lastRented || "—")), 58, 667, 390);

  ctx.strokeStyle = "rgba(224,226,210,.45)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(42, 704); ctx.lineTo(470, 704); ctx.stroke();
  ctx.fillStyle = "#c6c1b2";
  ctx.font = "600 17px monospace";
  ctx.fillText("BE KIND · PLEASE REWIND", 42, 738);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  backCoverTextures.set(index, texture);
  return texture;
}

function buildSelectedTapeDisplay() {
  selectedTapeDisplay = new THREE.Group();
  selectedTapeDisplay.visible = false;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 2.08, .18),
    new THREE.MeshStandardMaterial({ color: 0x14191a, roughness: .48, metalness: .18 })
  );
  selectedTapeDisplay.add(body);
  selectedTapeFront = new THREE.Mesh(
    new THREE.PlaneGeometry(1.105, 2.065),
    new THREE.MeshBasicMaterial({ map: posterTextures[0], side: THREE.DoubleSide })
  );
  selectedTapeFront.position.z = .092;
  selectedTapeFront.renderOrder = 20;
  selectedTapeDisplay.add(selectedTapeFront);
  selectedTapeBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.105, 2.065),
    new THREE.MeshBasicMaterial({ map: makeBackCoverTexture(filmLibrary[0], 0), side: THREE.DoubleSide })
  );
  selectedTapeBack.position.z = -.092;
  selectedTapeBack.rotation.y = Math.PI;
  selectedTapeBack.renderOrder = 20;
  selectedTapeDisplay.add(selectedTapeBack);
  selectedTapeSpine = new THREE.Mesh(
    new THREE.PlaneGeometry(.16, 2.035),
    new THREE.MeshBasicMaterial({ map: spineTextures[0], side: THREE.DoubleSide })
  );
  selectedTapeSpine.position.set(-.565, 0, 0);
  selectedTapeSpine.rotation.y = -Math.PI / 2;
  selectedTapeSpine.renderOrder = 21;
  selectedTapeDisplay.add(selectedTapeSpine);
  camera.add(selectedTapeDisplay);
}

function presentTapeInWorld(record) {
  if (!selectedTapeDisplay || !record) return;
  selectedTapeRecord = record;
  const movieIndex = record.movieIndex;
  const movie = record.movie;
  selectedTapeFront.material.map = posterTextures[movieIndex] || posterTextures[0];
  selectedTapeFront.material.needsUpdate = true;
  selectedTapeBack.material.map = makeBackCoverTexture(movie, movieIndex);
  selectedTapeBack.material.needsUpdate = true;
  selectedTapeSpine.material.map = spineTextures[movieIndex] || spineTextures[0];
  selectedTapeSpine.material.needsUpdate = true;
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  record.segment.updateMatrixWorld(true);
  const worldPosition = record.segment.localToWorld(
    new THREE.Vector3(record.localX, record.localY, record.localZ)
  );
  const startPosition = camera.worldToLocal(worldPosition.clone());
  const worldTapeRotation = record.segment.quaternion.clone().multiply(
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, record.frontRotationY, 0))
  );
  const startQuaternion = camera.quaternion.clone().invert().multiply(worldTapeRotation);
  const isSmallViewport = window.innerWidth < 760;
  const targetPosition = isSmallViewport ? new THREE.Vector3(-.34, .025, -1.82) : new THREE.Vector3(-.35, .025, -1.72);
  const targetQuaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-.025, -.12, -.035, "YXZ")
  );
  selectedTapeDisplay.visible = true;
  selectedTapeDisplay.position.copy(startPosition);
  selectedTapeDisplay.quaternion.copy(startQuaternion);
  selectedTapeDisplay.scale.setScalar(.22);
  selectedTapeIsFlipped = false;
  selectedTapeAnimation = {
    startTime: performance.now(),
    duration: 720,
    startPosition: startPosition.clone(),
    targetPosition: targetPosition,
    startQuaternion: startQuaternion.clone(),
    targetQuaternion: targetQuaternion,
    startScale: .22,
    targetScale: isSmallViewport ? .56 : 1
  };
}

function updateSelectedTapeAnimation() {
  if (!selectedTapeAnimation || !selectedTapeDisplay) return;
  const animation = selectedTapeAnimation;
  const progress = THREE.MathUtils.clamp((performance.now() - animation.startTime) / animation.duration, 0, 1);
  const eased = 1 - Math.pow(1 - progress, 3);
  selectedTapeDisplay.position.lerpVectors(animation.startPosition, animation.targetPosition, eased);
  selectedTapeDisplay.quaternion.slerpQuaternions(animation.startQuaternion, animation.targetQuaternion, eased);
  const scale = THREE.MathUtils.lerp(animation.startScale, animation.targetScale, eased);
  selectedTapeDisplay.scale.setScalar(scale);
  if (progress >= 1) selectedTapeAnimation = null;
}

function toggleCoverSide() {
  if (!selectedTapeDisplay || !selectedTapeDisplay.visible) return;
  const button = document.getElementById("flipCover");
  selectedTapeIsFlipped = !selectedTapeIsFlipped;
  const currentPosition = selectedTapeDisplay.position.clone();
  const currentQuaternion = selectedTapeDisplay.quaternion.clone();
  const spin = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    selectedTapeIsFlipped ? Math.PI : -Math.PI
  );
  const targetQuaternion = currentQuaternion.clone().multiply(spin);
  selectedTapeAnimation = {
    startTime: performance.now(),
    duration: 560,
    startPosition: currentPosition.clone(),
    targetPosition: currentPosition.clone(),
    startQuaternion: currentQuaternion,
    targetQuaternion: targetQuaternion,
    startScale: selectedTapeDisplay.scale.x,
    targetScale: selectedTapeDisplay.scale.x
  };
  button.setAttribute("aria-pressed", String(selectedTapeIsFlipped));
  button.innerHTML = selectedTapeIsFlipped ? "VIEW COVER <b>↻</b>" : "TURN OVER <b>↻</b>";
}

function openTape(tape) {
  if (!tape || !tape.movie) return;
  const movie = tape.movie;
  const detailCover = document.getElementById("detailCover");
  detailCover.src = movie.coverUrl || tape.canvas.toDataURL("image/png");
  detailCover.style.objectPosition = movie.coverPosition || "center center";
  detailCover.onerror = function () {
    this.onerror = null;
    this.src = tape.canvas.toDataURL("image/png");
    this.style.objectPosition = "center center";
  };

  const isStaffPick = Boolean(movie.staffPick);
  document.getElementById("detailCoverFrame").classList.toggle("has-source-art", Boolean(movie.coverUrl));
  document.getElementById("coverSticker").hidden = !isStaffPick;
  document.getElementById("coverHeart").hidden = !isStaffPick;
  document.getElementById("coverPromo").hidden = !isStaffPick;
  document.getElementById("detailTitle").textContent = movie.title;
  document.getElementById("detailCode").textContent = "TAPE INFO · " + (movie.code || "DEMO-0000");
  document.getElementById("detailRented").textContent = movie.rentalStatus || ("LAST RENTED " + (movie.lastRented || "—"));
  document.getElementById("detailYear").textContent = String(movie.year || "—");
  document.getElementById("detailRuntime").textContent = movie.runtime || "—";
  document.getElementById("detailGenre").textContent = String(movie.genre || "—").toUpperCase().replace(/\s*\/\s*/g, " · ");
  document.getElementById("detailDirector").textContent = String(movie.director || "—").toUpperCase();
  document.getElementById("detailCast").textContent = String(movie.cast || "—").toUpperCase();

  const hasLists = Boolean(movie.lists && movie.lists !== "NOT IN AVAILABLE ARCHIVE");
  document.getElementById("detailLists").textContent = hasLists ? movie.lists : "";
  document.getElementById("detailListsRow").hidden = !hasLists;
  const synopsis = movie.overview || "Synopsis not included in this sample record.";
  document.getElementById("detailOverview").textContent = synopsis;
  document.getElementById("reverseTitle").textContent = movie.title;
  document.getElementById("reverseOverview").textContent = synopsis;
  document.getElementById("reverseYear").textContent = String(movie.year || "—");
  document.getElementById("reverseRuntime").textContent = movie.runtime || "—";
  document.getElementById("detailSynopsisRow").hidden = true;
  document.getElementById("detailRating").textContent = movie.rating || "";
  document.getElementById("detailCoverFrame").classList.remove("is-flipped");
  const flipButton = document.getElementById("flipCover");
  flipButton.setAttribute("aria-pressed", "false");
  flipButton.innerHTML = "TURN OVER <b>↻</b>";

  presentTapeInWorld(tape);
  tapeModal.hidden = false;
  tapeModal.classList.remove("is-opening");
  void tapeModal.offsetWidth;
  tapeModal.classList.add("is-opening");
  focusPrompt.hidden = true;
  if (document.pointerLockElement) document.exitPointerLock();
  if (tape.anomaly && survivalMode) collectAnomaly(tape.anomalyIndex);
  interactionHint.textContent = "THE TAPE IS IN YOUR HANDS.";
}

function currentBrowseGenre() {
  return browseGenreOptions[browseGenreIndex];
}

function currentBrowseLetter() {
  return browseLetterOptions[browseLetterIndex];
}

function updateBrowseSelectors() {
  const genreButton = document.getElementById("genreFilter");
  const letterButton = document.getElementById("letterFilter");
  genreButton.textContent = "‹ " + currentBrowseGenre().label;
  letterButton.textContent = currentBrowseLetter() + " ›";
  genreButton.setAttribute("aria-label", "Genre section: " + currentBrowseGenre().label + ". Change section.");
  letterButton.setAttribute("aria-label", "Alphabetical section: " + currentBrowseLetter() + ". Change section.");
}

function inBrowseLetterRange(title) {
  const range = currentBrowseLetter();
  if (range === "ALL") return true;
  const initial = String(title || "").replace(/^[^A-Z]*/i, "").charAt(0).toUpperCase();
  const bounds = range.split("-");
  return initial >= bounds[0] && initial <= bounds[1];
}

function matchesBrowseSelection(record) {
  if (!record || !record.movie) return false;
  return currentBrowseGenre().pattern.test(record.movie.genre || "") &&
    inBrowseLetterRange(record.movie.title);
}

function cycleBrowseGenre() {
  browseGenreIndex = (browseGenreIndex + 1) % browseGenreOptions.length;
  tapeFocus = null;
  focusPrompt.hidden = true;
  updateBrowseSelectors();
  showToast("SECTION · " + currentBrowseGenre().label);
  updateFocus();
}

function cycleBrowseLetters() {
  browseLetterIndex = (browseLetterIndex + 1) % browseLetterOptions.length;
  tapeFocus = null;
  focusPrompt.hidden = true;
  updateBrowseSelectors();
  showToast("SHELF RANGE · " + currentBrowseLetter());
  updateFocus();
}

function interact() {
  if (tapeFocus) openTape(tapeFocus);
  else showToast("STEP CLOSER TO A TAPE.");
}

function pauseExperience() {
  if (!gameStarted) return;
  pauseSessionTimer();
  if (document.pointerLockElement) document.exitPointerLock();
  Object.keys(keys).forEach(function (code) { keys[code] = false; });
  jumpRequested = false;
  touchLook = null;
  focusPrompt.hidden = true;
  pauseLayer.hidden = false;
}

function closeTapePanel() {
  tapeModal.hidden = true;
  tapeModal.classList.remove("is-opening");
  if (selectedTapeDisplay) selectedTapeDisplay.visible = false;
  selectedTapeAnimation = null;
  selectedTapeRecord = null;
  selectedTapeIsFlipped = false;
  document.getElementById("flipCover").setAttribute("aria-pressed", "false");
  document.getElementById("flipCover").innerHTML = "TURN OVER <b>↻</b>";
  document.getElementById("detailCoverFrame").classList.remove("is-flipped");
  focusPrompt.hidden = true;
  tapeFocus = null;
  if (gameStarted && !isTouchDevice) canvas.requestPointerLock();
  interactionHint.textContent = "WALK THE AISLES. FIND SOMETHING TO WATCH.";
}

function openInformation() {
  if (activeInfo) return;
  activeInfo = true;
  document.getElementById("informationModal").hidden = false;
  focusPrompt.hidden = true;
  if (document.pointerLockElement) document.exitPointerLock();
}

function closeInformation() {
  activeInfo = false;
  document.getElementById("informationModal").hidden = true;
  focusPrompt.hidden = true;
  tapeFocus = null;
  if (gameStarted && !isTouchDevice && tapeModal.hidden) canvas.requestPointerLock();
}

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600).toString();
  const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return hrs + ":" + mins + ":" + secs;
}

function pauseSessionTimer() {
  if (sessionTimerPaused) return;
  sessionAccumulatedSeconds += Math.max(0, (performance.now() - sessionResumeAt) / 1000);
  sessionResumeAt = 0;
  sessionTimerPaused = true;
  elapsedSeconds = sessionAccumulatedSeconds;
}

function resumeSessionTimer() {
  if (!gameStarted || !sessionTimerPaused) return;
  sessionResumeAt = performance.now();
  sessionTimerPaused = false;
}

function updateTimers() {
  elapsedSeconds = sessionAccumulatedSeconds;
  if (gameStarted && !sessionTimerPaused && sessionResumeAt) {
    elapsedSeconds += Math.max(0, (performance.now() - sessionResumeAt) / 1000);
  }
  const formatted = formatTime(elapsedSeconds);
  const sessionNode = document.getElementById("sessionTimer");
  const entryNode = document.getElementById("entryTimer");
  if (sessionNode) sessionNode.textContent = formatted;
  if (entryNode) entryNode.textContent = formatTime((performance.now() - pageStartTime) / 1000);
}

function setSurvivalMode(next) {
  survivalMode = next;
  survivalToggle.setAttribute("aria-pressed", String(survivalMode));
  survivalToggle.querySelector("b").textContent = survivalMode ? "ON" : "OFF";
  anomalyCounter.hidden = !survivalMode;
  anomalyMeshes.forEach(function (mesh, index) {
    mesh.visible = survivalMode && !anomalyFound.has(index);
  });
  showToast(survivalMode ? "SURVIVAL MODE ENABLED · FIND THE 38 ANOMALIES." : "SURVIVAL MODE DISABLED.");
}

function toggleFlashlight() {
  if (battery <= 0) return showToast("FLASHLIGHT BATTERY DEPLETED.");
  flashlightOn = !flashlightOn;
  flashlight.visible = flashlightOn;
  showToast(flashlightOn ? "FLASHLIGHT ON." : "FLASHLIGHT OFF.");
}

function makeBrandedSleeveTexture(sourceImage, movie) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#282633";
  ctx.fillRect(0, 0, 512, 768);
  const imageWidth = sourceImage.naturalWidth || sourceImage.width;
  const imageHeight = sourceImage.naturalHeight || sourceImage.height;
  const area = { x: 0, y: 102, w: 512, h: 590 };
  const scale = Math.max(area.w / imageWidth, area.h / imageHeight);
  const sw = area.w / scale;
  const sh = area.h / scale;
  const sx = (imageWidth - sw) / 2;
  const sy = (imageHeight - sh) / 2;
  ctx.drawImage(sourceImage, sx, sy, sw, sh, area.x, area.y, area.w, area.h);
  ctx.fillStyle = "#282633";
  ctx.fillRect(0, 0, 512, 102);
  ctx.fillStyle = "#d9d4c2";
  ctx.beginPath(); ctx.arc(48, 47, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#282633";
  ctx.font = "700 34px Georgia";
  ctx.fillText("◐", 31, 59);
  ctx.fillStyle = "#b8d5c7";
  ctx.font = "700 31px Arial";
  ctx.fillText("MIDNIGHT", 82, 45);
  ctx.fillStyle = "#eee9dc";
  ctx.font = "700 20px Arial";
  ctx.fillText("V I D E O", 86, 72);
  const stripe = ["#ef6b6d", "#e7b66a", "#b7cf8e", "#6db9bc", "#8d9bcf"];
  stripe.forEach(function (color, i) {
    ctx.fillStyle = color;
    ctx.fillRect(i * 103, 96, 104, 7);
  });
  const sticker = movie.sleeveSticker || "";
  if (sticker) {
    ctx.fillStyle = movie.title === "BULLY" ? "#f0d26a" : "#c8e66c";
    ctx.beginPath();
    ctx.roundRect(335, 118, 160, 58, 8);
    ctx.fill();
    ctx.fillStyle = "#292b24";
    ctx.font = "700 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("LIST", 415, 139);
    ctx.font = "900 17px Arial";
    ctx.fillText(sticker, 415, 160, 145);
    ctx.textAlign = "left";
  }
  if (movie.title === "STEP BROTHERS") {
    ctx.beginPath();
    ctx.arc(424, 625, 48, 0, Math.PI * 2);
    ctx.fillStyle = "#f3eddf";
    ctx.fill();
    ctx.strokeStyle = "#343744";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#353a52";
    ctx.textAlign = "center";
    ctx.font = "700 12px Arial";
    ctx.fillText("STAFF", 424, 608);
    ctx.fillText("RATING", 424, 622);
    ctx.font = "900 19px Arial";
    ctx.fillText("★★★★★", 424, 644);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#282633";
  ctx.fillRect(0, 700, 512, 68);
  stripe.forEach(function (color, i) {
    ctx.fillStyle = color;
    ctx.fillRect(i * 103, 696, 104, 6);
  });
  ctx.fillStyle = "#e7d4a3";
  ctx.font = "700 18px Arial";
  ctx.fillText("BE KIND · PLEASE REWIND", 30, 744);
  ctx.strokeStyle = "rgba(228,225,211,.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 488, 744);
  const branded = new THREE.CanvasTexture(canvas);
  branded.colorSpace = THREE.SRGBColorSpace;
  branded.anisotropy = 4;
  return branded;
}

function loadReferenceShelfArtwork() {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  filmLibrary.forEach(function (movie, movieIndex) {
    if (!movie.coverUrl) return;
    loader.load(movie.coverUrl, function (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
      let displayTexture = texture;
      if (movie.brandedSleeve) {
        displayTexture = makeBrandedSleeveTexture(texture.image, movie);
        texture.dispose();
      }
      displayTexture.wrapS = THREE.ClampToEdgeWrapping;
      displayTexture.wrapT = THREE.ClampToEdgeWrapping;
      if (movie.title === "TERMINATOR 2: JUDGMENT DAY") {
        displayTexture.offset.set(.555, 0);
        displayTexture.repeat.set(.445, 1);
      }
      displayTexture.anisotropy = 4;
      posterTextures[movieIndex] = displayTexture;
      const cachedBack = backCoverTextures.get(movieIndex);
      if (cachedBack) {
        cachedBack.dispose();
        backCoverTextures.delete(movieIndex);
        if (selectedTapeRecord && selectedTapeRecord.movieIndex === movieIndex && selectedTapeBack) {
          selectedTapeBack.material.map = makeBackCoverTexture(movie, movieIndex);
          selectedTapeBack.material.needsUpdate = true;
        }
      }
      const coverMesh = tapeInstancedGroups.get(movieIndex + ":cover");
      if (coverMesh) {
        coverMesh.material.map = texture;
        coverMesh.material.needsUpdate = true;
      }
      if (selectedTapeDisplay && selectedTapeDisplay.visible && selectedTapeRecord && selectedTapeRecord.movieIndex === movieIndex) {
        selectedTapeFront.material.map = texture;
        selectedTapeFront.material.needsUpdate = true;
      }
      scene.traverse(function (object) {
        if (object.userData.isPromoPoster && object.userData.movieIndex === movieIndex) {
          object.material.map = texture;
          object.material.needsUpdate = true;
        }
      });
    }, undefined, function () {
      // Keep the locally generated sleeve if the public artwork host is unavailable.
    });
  });
}

function buildTitleLogo() {
  titleLogo = new THREE.Group();
  titleLogo.position.set(0, 1.98, -4.35);
  titleLogo.rotation.y = 0;
  titleLogo.scale.set(window.innerWidth < 760 ? .43 : .66, window.innerWidth < 760 ? .55 : .86, window.innerWidth < 760 ? .43 : .66);
  scene.add(titleLogo);
  const glow = new THREE.PointLight(0x5b9eb5, 4.4, 11, 2);
  glow.position.set(0, .3, 1.05);
  titleLogo.add(glow);
  const redGlow = new THREE.PointLight(0xb83a32, 2.2, 8, 2);
  redGlow.position.set(-2.2, -.55, .8);
  titleLogo.add(redGlow);
  const loader = new FontLoader();
  loader.load("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json", function (font) {
    const chrome = new THREE.MeshPhysicalMaterial({ color: 0xdce7e7, metalness: .97, roughness: .16, clearcoat: 1, clearcoatRoughness: .1, reflectivity: 1 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x9fe5ff, emissive: 0x318eb8, emissiveIntensity: 2.0, metalness: .42, roughness: .28 });
    const title = new TextGeometry("MIDNIGHT", { font: font, size: 1.12, depth: .34, curveSegments: 12, bevelEnabled: true, bevelThickness: .055, bevelSize: .035, bevelSegments: 4 });
    title.computeBoundingBox();
    title.translate(-(title.boundingBox.max.x - title.boundingBox.min.x) / 2, 0, 0);
    const titleMesh = new THREE.Mesh(title, chrome);
    titleMesh.position.y = .34;
    titleMesh.castShadow = true;
    titleLogo.add(titleMesh);
    const subtitle = new TextGeometry("VIDEO", { font: font, size: .92, depth: .25, curveSegments: 12, bevelEnabled: true, bevelThickness: .045, bevelSize: .03, bevelSegments: 4 });
    subtitle.computeBoundingBox();
    subtitle.translate(-(subtitle.boundingBox.max.x - subtitle.boundingBox.min.x) / 2, 0, 0);
    const subtitlePlate = new THREE.Mesh(new THREE.BoxGeometry(3.35, .5, .15), new THREE.MeshStandardMaterial({ color: 0x25101a, emissive: 0x7d263f, emissiveIntensity: 1.1, roughness: .35, metalness: .65 }));
    subtitlePlate.position.set(0, -.77, .12);
    titleLogo.add(subtitlePlate);
    const subtitleMesh = new THREE.Mesh(subtitle, blue);
    subtitleMesh.position.y = -.72;
    subtitleMesh.position.z = .22;
    subtitleMesh.castShadow = true;
    titleLogo.add(subtitleMesh);
    const underline = new THREE.Mesh(new THREE.BoxGeometry(3.9, .035, .045), new THREE.MeshBasicMaterial({ color: 0xe15d50 }));
    underline.position.set(0, -.92, .18);
    titleLogo.add(underline);
  }, undefined, function () {
    addWorldSign(titleLogo, "MIDNIGHT VIDEO", [0, 0, 0], 0, 4.2, .76, "#468fa8");
  });
}

function setup() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  } catch (error) {
    gpuFallback.hidden = false;
    entryGate.hidden = true;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.xr.enabled = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d0e);
  scene.fog = new THREE.FogExp2(0x0a0e0f, .033);
  camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, .06, 110);
  camera.position.set(0, 1.62, 3.5);
  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  scene.add(camera);

  scene.add(new THREE.AmbientLight(0x69716c, .42));
  const farLight = new THREE.PointLight(0x6a8490, 1.15, 24, 2);
  farLight.position.set(0, 2.9, -18);
  scene.add(farLight);
  const warmLight = new THREE.PointLight(0xb87556, .48, 13, 2);
  warmLight.position.set(-2.2, 2.4, 2);
  scene.add(warmLight);

  const floorCanvas = document.createElement("canvas");
  floorCanvas.width = 256;
  floorCanvas.height = 256;
  const floorCtx = floorCanvas.getContext("2d");
  floorCtx.fillStyle = "#1c2120";
  floorCtx.fillRect(0, 0, 256, 256);
  // Fine, irregular concrete grain; the reference floor is dark and non-checkered.
  for (let i = 0; i < 4200; i++) {
    const x = seeded(i, 61) * 256;
    const y = seeded(i, 17) * 256;
    const alpha = .012 + seeded(i, 43) * .045;
    floorCtx.fillStyle = "rgba(190,197,185," + alpha + ")";
    floorCtx.fillRect(x, y, 1 + seeded(i, 5) * 2, 1);
  }
  const carpetColours = ["#324a44", "#4d393b", "#6a5836", "#344452", "#72705b"];
  for (let i = 0; i < 580; i++) {
    const x = seeded(i, 151) * 256;
    const y = seeded(i, 91) * 256;
    const length = 2 + seeded(i, 21) * 9;
    floorCtx.strokeStyle = carpetColours[i % carpetColours.length];
    floorCtx.globalAlpha = .18 + seeded(i, 31) * .23;
    floorCtx.lineWidth = .55 + seeded(i, 11) * .9;
    floorCtx.beginPath();
    floorCtx.moveTo(x, y);
    floorCtx.lineTo(x + length, y + (seeded(i, 41) - .5) * 4);
    floorCtx.stroke();
  }
  floorCtx.globalAlpha = 1;
  floorCtx.strokeStyle = "rgba(8,12,12,.2)";
  floorCtx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 64) {
    floorCtx.beginPath(); floorCtx.moveTo(i, 0); floorCtx.lineTo(i, 256); floorCtx.stroke();
    floorCtx.beginPath(); floorCtx.moveTo(0, i); floorCtx.lineTo(256, i); floorCtx.stroke();
  }
  const floorTexture = new THREE.CanvasTexture(floorCanvas);
  floorTexture.wrapS = THREE.RepeatWrapping;
  floorTexture.wrapT = THREE.RepeatWrapping;
  floorTexture.repeat.set(2, 150);
  floorTexture.colorSpace = THREE.SRGBColorSpace;
  const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, color: 0x65685f, roughness: .96, metalness: .015 });
  floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 700), floorMaterial);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -.09, camera.position.z - 200);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const ceilingCanvas = document.createElement("canvas");
  ceilingCanvas.width = 256;
  ceilingCanvas.height = 256;
  const ceilingContext = ceilingCanvas.getContext("2d");
  ceilingContext.fillStyle = "#747a73";
  ceilingContext.fillRect(0, 0, 256, 256);
  ceilingContext.fillStyle = "#888e86";
  ceilingContext.fillRect(3, 3, 250, 250);
  ceilingContext.strokeStyle = "rgba(31,38,34,.74)";
  ceilingContext.lineWidth = 5;
  ceilingContext.strokeRect(2, 2, 252, 252);
  ceilingContext.strokeStyle = "rgba(206,211,197,.16)";
  ceilingContext.lineWidth = 2;
  ceilingContext.strokeRect(9, 9, 238, 238);
  const ceilingTexture = new THREE.CanvasTexture(ceilingCanvas);
  ceilingTexture.wrapS = THREE.RepeatWrapping;
  ceilingTexture.wrapT = THREE.RepeatWrapping;
  ceilingTexture.repeat.set(15, 875);
  ceilingTexture.colorSpace = THREE.SRGBColorSpace;
  ceilingTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const ceilingMaterial = new THREE.MeshStandardMaterial({
    map: ceilingTexture,
    color: 0x9da39a,
    roughness: .97,
    metalness: .015
  });
  ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 700), ceilingMaterial);
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.set(0, 4.42, camera.position.z - 200);
  scene.add(ceilingMesh);
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: .96 });
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(700, 4.5), wallMaterial);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.3, 2.15, camera.position.z - 200);
  scene.add(leftWall);
  const rightWall = leftWall.clone();
  rightWall.position.x = 4.3;
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);
  endlessWalls = [leftWall, rightWall];

  const distantWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.5),
    new THREE.MeshStandardMaterial({ color: 0x080c0d, roughness: 1 })
  );
  distantWall.position.set(0, 2.15, -34);
  scene.add(distantWall);

  const distantFloorCanvas = document.createElement("canvas");
  distantFloorCanvas.width = 128;
  distantFloorCanvas.height = 128;
  const distantFloorContext = distantFloorCanvas.getContext("2d");
  const tileSize = 32;
  for (let tileY = 0; tileY < 4; tileY++) {
    for (let tileX = 0; tileX < 4; tileX++) {
      distantFloorContext.fillStyle = (tileX + tileY) % 2 === 0 ? "#545a52" : "#242a27";
      distantFloorContext.fillRect(tileX * tileSize, tileY * tileSize, tileSize, tileSize);
    }
  }
  distantFloorContext.strokeStyle = "rgba(5,9,8,.45)";
  distantFloorContext.lineWidth = 2;
  for (let mark = 0; mark <= 128; mark += tileSize) {
    distantFloorContext.beginPath();
    distantFloorContext.moveTo(mark, 0);
    distantFloorContext.lineTo(mark, 128);
    distantFloorContext.stroke();
    distantFloorContext.beginPath();
    distantFloorContext.moveTo(0, mark);
    distantFloorContext.lineTo(128, mark);
    distantFloorContext.stroke();
  }
  const distantFloorTexture = new THREE.CanvasTexture(distantFloorCanvas);
  distantFloorTexture.wrapS = THREE.RepeatWrapping;
  distantFloorTexture.wrapT = THREE.RepeatWrapping;
  distantFloorTexture.repeat.set(2, 3);
  const distantFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 9),
    new THREE.MeshStandardMaterial({ map: distantFloorTexture, color: 0x8c9288, roughness: .92 })
  );
  distantFloor.rotation.x = -Math.PI / 2;
  distantFloor.position.set(0, -.07, -27);
  scene.add(distantFloor);

  filmLibrary.forEach(function (movie, index) { makePoster(movie, index); });
  filmLibrary.forEach(function (movie, index) { makeSpineTexture(movie, index); });
  buildSelectedTapeDisplay();
  const anomalyTextures = Array.from({ length: 38 }, function (_, index) { return makeAnomalyTexture(index); });
  const pegboard = makePegboard();
  for (let i = -10; i < 12; i++) {
    const segment = buildSegment(i, pegboard);
    segmentGroups.push(segment);
    scene.add(segment);
  }
  buildInstancedTapes();
  buildTitleLogo();
  loadReferenceShelfArtwork();

  const anomalyIndices = new Set();
  for (let i = 0; i < 38; i++) anomalyIndices.add(Math.floor(i * (allTapes.length - 1) / 37));
  let anomalyNumber = 0;
  allTapes.forEach(function (record, index) {
    if (!anomalyIndices.has(index)) return;
    const anomalyIndex = anomalyNumber++;
    record.anomaly = true;
    record.anomalyIndex = anomalyIndex;
    const markerMaterial = new THREE.MeshBasicMaterial({
      map: anomalyTextures[anomalyIndex],
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const marker = new THREE.Mesh(new THREE.PlaneGeometry(.19, .28), markerMaterial);
    marker.visible = false;
    marker.renderOrder = 8;
    marker.userData.anomalyIndex = anomalyIndex;
    record.markerMesh = marker;
    anomalyMeshes[anomalyIndex] = marker;
    scene.add(marker);
    updateTapeMarkerPosition(record);
  });

  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0, 0, -6);
  camera.add(flashlightTarget);
  flashlight = new THREE.SpotLight(0xffddb4, 0, 20, Math.PI / 7, .36, 1.3);
  flashlight.position.set(0, -.06, -.06);
  flashlight.target = flashlightTarget;
  flashlight.castShadow = false;
  flashlight.visible = false;
  camera.add(flashlight);

  clock = new THREE.Clock();
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  depthOfFieldPass = new BokehPass(scene, camera, { focus: 6.2, aperture: .00008, maxblur: .012 });
  composer.addPass(depthOfFieldPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), .45, .55, .82);
  bloom.threshold = .76;
  bloom.strength = .36;
  bloom.radius = .65;
  composer.addPass(bloom);
  vhsPass = new ShaderPass(VHSShader);
  composer.addPass(vhsPass);
  composer.addPass(new OutputPass());

  if (navigator.xr && typeof navigator.xr.isSessionSupported === "function") {
    navigator.xr.isSessionSupported("immersive-vr").then(function (supported) {
      document.getElementById("vrButton").hidden = !supported;
    }).catch(function () {});
  }

  document.getElementById("stopButton").addEventListener("click", beginExperience);
  resumeBtn.addEventListener("click", function () { if (!isTouchDevice) canvas.requestPointerLock(); pauseLayer.hidden = true; resumeSessionTimer(); });
  closeTape.addEventListener("click", closeTapePanel);
  tapeModal.addEventListener("click", function (event) { if (event.target === tapeModal) closeTapePanel(); });
  document.getElementById("closeTapeBottom").addEventListener("click", closeTapePanel);
  document.getElementById("infoButton").addEventListener("click", openInformation);
  document.getElementById("closeInfo").addEventListener("click", closeInformation);
  survivalToggle.addEventListener("click", function () { setSurvivalMode(!survivalMode); });
  document.getElementById("touchFlashlight").addEventListener("click", toggleFlashlight);
  document.getElementById("touchPause").addEventListener("click", pauseExperience);
  document.getElementById("flipCover").addEventListener("click", toggleCoverSide);
  document.getElementById("genreFilter").addEventListener("click", cycleBrowseGenre);
  document.getElementById("letterFilter").addEventListener("click", cycleBrowseLetters);
  updateBrowseSelectors();
  document.getElementById("touchInspect").addEventListener("click", interact);
  document.getElementById("vrButton").addEventListener("click", enterVR);

  document.addEventListener("keydown", function (event) {
    if (event.code === "Escape" && activeInfo) { closeInformation(); return; }
    if (event.code === "Escape" && !tapeModal.hidden) { closeTapePanel(); return; }
    if (event.code === "Space" && gameStarted) {
      if (!event.repeat) jumpRequested = true;
      event.preventDefault();
    }
    keys[event.code] = true;
    if (event.code === "KeyE" && gameStarted && tapeModal.hidden && !activeInfo) interact();
    if (event.code === "KeyF" && gameStarted && tapeModal.hidden && !activeInfo) toggleFlashlight();
    if (event.code === "KeyV" && gameStarted) setSurvivalMode(!survivalMode);
    if (event.code === "KeyQ" && gameStarted && tapeModal.hidden) cycleBrowseGenre();
    if (event.code === "KeyZ" && gameStarted && tapeModal.hidden) cycleBrowseLetters();
    if (event.code === "KeyR" && !tapeModal.hidden) toggleCoverSide();
  });
  document.addEventListener("keyup", function (event) {
    keys[event.code] = false;
    if (event.code === "Space") jumpRequested = false;
  });
  document.addEventListener("pointerlockchange", function () {
    pointerLocked = document.pointerLockElement === canvas;
    if (!gameStarted || isTouchDevice || !tapeModal.hidden || activeInfo) return;
    pauseLayer.hidden = pointerLocked;
    if (pointerLocked) resumeSessionTimer(); else pauseSessionTimer();
  });
  document.addEventListener("mousemove", function (event) {
    if (!pointerLocked || !gameStarted) return;
    yaw -= event.movementX * .00215;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * .00185, -1.26, 1.26);
  });

  canvas.addEventListener("click", function () {
    if (!tapeModal.hidden || activeInfo) return;
    if (!gameStarted) { beginExperience(); return; }
    if (pointerLocked && tapeFocus) interact();
    else if (!isTouchDevice && !pointerLocked) canvas.requestPointerLock();
  });
  canvas.addEventListener("pointerdown", function (event) {
    if (!isTouchDevice || !gameStarted) return;
    touchLook = { x: event.clientX, y: event.clientY, id: event.pointerId };
    try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
  });
  canvas.addEventListener("pointermove", function (event) {
    if (!isTouchDevice || !gameStarted || !pauseLayer.hidden || !touchLook || touchLook.id !== event.pointerId) return;
    const dx = event.clientX - touchLook.x;
    const dy = event.clientY - touchLook.y;
    yaw -= dx * .006;
    pitch = THREE.MathUtils.clamp(pitch - dy * .004, -1.1, 1.1);
    touchLook.x = event.clientX;
    touchLook.y = event.clientY;
  });
  canvas.addEventListener("pointerup", function () { touchLook = null; });
  canvas.addEventListener("pointercancel", function () { touchLook = null; });
  document.querySelectorAll("[data-key]").forEach(function (button) {
    const code = button.dataset.key;
    button.addEventListener("pointerdown", function (event) { event.preventDefault(); keys[code] = true; if (code === "Space") jumpRequested = true; });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (name) { button.addEventListener(name, function () { keys[code] = false; }); });
  });
  document.addEventListener("contextmenu", function (event) { if (isTouchDevice) event.preventDefault(); });

  window.addEventListener("resize", onResize);
  updateAnomalyCounter();
  renderer.setAnimationLoop(animate);
}

function beginExperience() {
  if (gameStarted) return;
  gameStarted = true;
  sessionStartedAt = performance.now();
  sessionAccumulatedSeconds = 0;
  elapsedSeconds = 0;
  sessionTimerPaused = true;
  resumeSessionTimer();
  entryGate.hidden = true;
  hud.hidden = false;
  if (titleLogo) titleLogo.visible = false;
  if (isTouchDevice) touchControls.hidden = false;
  else {
    canvas.requestPointerLock();
    showToast("WASD TO WALK · MOUSE TO LOOK · CLICK TO TAKE A TAPE");
  }
}

async function enterVR() {
  if (!navigator.xr) return showToast("WEBXR IS NOT AVAILABLE IN THIS BROWSER.");
  try {
    if (!gameStarted) {
      gameStarted = true;
      sessionStartedAt = performance.now();
      sessionAccumulatedSeconds = 0;
      elapsedSeconds = 0;
      sessionTimerPaused = true;
      resumeSessionTimer();
      entryGate.hidden = true;
      hud.hidden = false;
      if (titleLogo) titleLogo.visible = false;
    }
    activeInfo = false;
    document.getElementById("informationModal").hidden = true;
    const session = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor"] });
    await renderer.xr.setSession(session);
    session.addEventListener("select", function () {
      if (tapeModal.hidden && !activeInfo && tapeFocus) interact();
    });
    session.addEventListener("end", function () {
      if (gameStarted && !isTouchDevice) pauseExperience();
    });
    showToast("WELCOME INSIDE.");
  } catch (error) {
    showToast("VR SESSION COULD NOT BE STARTED.");
  }
}

function onResize() {
  if (!renderer || !camera) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  if (vhsPass) vhsPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
}

function updateStreaming() {
  const z = camera.position.z;
  let minZ = Math.min.apply(null, segmentGroups.map(function (g) { return g.position.z; }));
  let maxZ = Math.max.apply(null, segmentGroups.map(function (g) { return g.position.z; }));
  for (const group of segmentGroups) {
    let moved = false;
    if (group.position.z > z + SEGMENT_LENGTH * 7) {
      group.position.z = minZ - SEGMENT_LENGTH;
      minZ = group.position.z;
      moved = true;
    } else if (group.position.z < z - SEGMENT_LENGTH * 7) {
      group.position.z = maxZ + SEGMENT_LENGTH;
      maxZ = group.position.z;
      moved = true;
    }
    if (moved) {
      const sectionIndex = Math.round(group.position.z / SEGMENT_LENGTH);
      group.userData.segmentIndex = sectionIndex;
      if (group.userData.ceilingLight) {
        const palettes = [0xd5d3c4, 0xb7d2dc, 0xd5bca4, 0x9ca5c5, 0xd5d3c4];
        group.userData.ceilingLight.color.setHex(palettes[Math.abs(sectionIndex) % palettes.length]);
        group.userData.baseLightIntensity = sectionIndex % 9 === 0 ? 1.35 : 2.45;
        group.userData.ceilingLight.intensity = group.userData.baseLightIntensity;
      }
      updateTapeInstancesForSegment(group);
    }
  }
  if (floorMesh) floorMesh.position.z = z - 200;
  if (ceilingMesh) ceilingMesh.position.z = z - 200;
  endlessWalls.forEach(function (wall) { wall.position.z = z - 200; });
}

function updatePlayer(delta) {
  const inVR = renderer.xr.isPresenting;
  if (!gameStarted || !tapeModal.hidden || activeInfo || !pauseLayer.hidden || (!isTouchDevice && !pointerLocked && !inVR)) return;
  let forward = Number(keys.KeyW || keys.ArrowUp) - Number(keys.KeyS || keys.ArrowDown);
  let strafe = Number(keys.KeyD || keys.ArrowRight) - Number(keys.KeyA || keys.ArrowLeft);
  if (inVR) {
    const session = renderer.xr.getSession();
    if (session) {
      for (const source of session.inputSources) {
        if (!source.gamepad) continue;
        const axes = source.gamepad.axes || [];
        const x = axes.length >= 4 ? axes[2] : axes[0];
        const y = axes.length >= 4 ? axes[3] : axes[1];
        if (Math.abs(x || 0) > .12 || Math.abs(y || 0) > .12) {
          strafe = x || 0;
          forward = -(y || 0);
        }
        const buttons = source.gamepad.buttons || [];
        const flashlightPressed = Boolean(buttons[1] && buttons[1].pressed);
        if (flashlightPressed && !vrButtonStates.get(source)) toggleFlashlight();
        vrButtonStates.set(source, flashlightPressed);
        const jumpPressed = Boolean(buttons[3] && buttons[3].pressed);
        if (jumpPressed && !vrJumpStates.get(source)) jumpRequested = true;
        vrJumpStates.set(source, jumpPressed);
      }
    }
  }
  const running = Boolean(keys.ShiftLeft || keys.ShiftRight);
  const speed = running ? 5.2 : 2.65;
  const direction = new THREE.Vector3();
  if (inVR) {
    renderer.xr.getCamera(camera).getWorldDirection(direction);
    direction.y = 0;
    direction.normalize();
  } else {
    direction.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  }
  const right = direction.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const move = direction.multiplyScalar(forward).add(right.multiplyScalar(strafe));
  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(speed * delta);
    camera.position.x += move.x;
    camera.position.z += move.z;
  }
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -2.05, 2.05);
  const crouched = keys.KeyC || keys.ControlLeft;
  if (jumpRequested) {
    if (jumpHeight === 0) verticalVelocity = 5.1;
    jumpRequested = false;
  }
  verticalVelocity -= 15 * delta;
  jumpHeight = Math.max(0, jumpHeight + verticalVelocity * delta);
  if (jumpHeight === 0) verticalVelocity = 0;
  const targetHeight = crouched ? .93 : 1.62;
  const moving = forward !== 0 || strafe !== 0;
  const bob = moving ? Math.sin(performance.now() * (running ? .015 : .010)) * .022 : 0;
  camera.position.y += (targetHeight + jumpHeight + bob - camera.position.y) * Math.min(1, delta * 10);
  if (!renderer.xr.isPresenting) camera.rotation.set(pitch, yaw, 0, "YXZ");
  if (flashlightOn && battery > 0) {
    battery = Math.max(0, battery - delta * .75);
    flashlight.intensity = 4.1 * (battery / 100);
    if (battery === 0) { flashlightOn = false; flashlight.visible = false; showToast("FLASHLIGHT BATTERY DEPLETED."); }
  }
  updateStreaming();
}

function updateFocus() {
  if (!gameStarted || !tapeModal.hidden || activeInfo || !pauseLayer.hidden) return;
  const raycaster = new THREE.Raycaster();
  const activeCamera = renderer.xr.isPresenting ? renderer.xr.getCamera(camera) : camera;
  const rayCamera = activeCamera.isArrayCamera && activeCamera.cameras.length ? activeCamera.cameras[0] : activeCamera;
  raycaster.setFromCamera(new THREE.Vector2(0, 0), rayCamera);
  raycaster.far = 4.2;
  const hits = raycaster.intersectObjects(tapeMeshes, false);
  let next = null;
  for (const hit of hits) {
    const record = hit.object.userData.items[hit.instanceId];
    if (matchesBrowseSelection(record)) {
      next = record;
      break;
    }
  }
  if (next !== tapeFocus) {
    tapeFocus = next;
    focusPrompt.hidden = !tapeFocus;
    if (tapeFocus) {
      interactionHint.textContent = tapeFocus.anomaly && survivalMode
        ? "SOMETHING IS WRONG WITH THIS TAPE."
        : "A FILM IS WAITING FOR YOU.";
    } else {
      interactionHint.textContent = "BROWSE " + currentBrowseGenre().label + " · " + currentBrowseLetter() + ".";
    }
  }
}

function animate() {
  if (!renderer || !scene) return;
  const delta = Math.min(clock.getDelta(), .04);
  updatePlayer(delta);
  updateSelectedTapeAnimation();
  if (depthOfFieldPass) {
    const inspectingTape = Boolean(selectedTapeDisplay && selectedTapeDisplay.visible);
    depthOfFieldPass.uniforms.focus.value = inspectingTape ? 1.75 : 6.2;
    depthOfFieldPass.uniforms.aperture.value = inspectingTape ? .00065 : .00008;
    depthOfFieldPass.uniforms.maxblur.value = inspectingTape ? .014 : .012;
  }
  animationFrameCount++;
  if (gameStarted && animationFrameCount % 4 === 0 && !activeInfo) updateFocus();
  if (vhsPass) vhsPass.uniforms.uTime.value += delta;
  updateTimers();
  segmentGroups.forEach(function (group, index) {
    const light = group.userData.ceilingLight;
    if (light) light.intensity = group.userData.baseLightIntensity * (0.985 + Math.sin(performance.now() * .002 + index * 1.7) * .015);
  });
  if (renderer.xr.isPresenting) renderer.render(scene, camera);
  else composer.render();
}

setup();