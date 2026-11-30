import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const canvas = document.getElementById("world");
const entryGate = document.getElementById("entryGate");
const enterBtn = document.getElementById("enterBtn");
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
  { title: "GHOSTBUSTERS", year: 1984, director: "Ivan Reitman", cast: "Bill Murray · Dan Aykroyd · Sigourney Weaver", genre: "COMEDY / FANTASY", overview: "Three eccentric researchers set up a paranormal removal service in New York and encounter a threat on a much larger scale." },
  { title: "ALIEN", year: 1979, director: "Ridley Scott", cast: "Sigourney Weaver · Tom Skerritt · John Hurt", genre: "SCI-FI / HORROR", overview: "The crew of a commercial spacecraft answers a distress signal and brings an unknown life form aboard." },
  { title: "SUSPIRIA", year: 1977, director: "Dario Argento", cast: "Jessica Harper · Stefania Casini · Joan Bennett", genre: "HORROR", overview: "A young dancer arrives at a prestigious academy where a series of terrifying events point to something hidden beneath its routines." }
];

const palette = [
  ["#0e2930", "#d06a46", "#d3b88b"], ["#341c2c", "#b7474e", "#d7a76c"],
  ["#1e2b3c", "#65808a", "#d9c5a5"], ["#2b241f", "#a94d32", "#e0c88b"],
  ["#243321", "#a5a35b", "#d3bf8a"], ["#1a1b25", "#674c6c", "#d6c3a0"],
  ["#282020", "#b47a3e", "#e4d3b6"], ["#202e39", "#366f7a", "#d7d1b3"]
];
const posterTextures = [];
const posterCanvases = [];
const boxGeometry = new THREE.BoxGeometry(0.13, 0.36, 0.24);
const SEGMENT_LENGTH = 4.4;
const allTapes = [];
const tapeMeshes = [];
const anomalyFound = new Set();
function loadWatchlist() {
  try {
    const saved = JSON.parse(window.localStorage.getItem("midnight-video-watchlist") || "[]");
    return new Set(Array.isArray(saved) ? saved.filter(function (item) { return typeof item === "string"; }) : []);
  } catch (error) {
    return new Set();
  }
}
const watchedFilms = loadWatchlist();

function saveWatchlist() {
  try {
    window.localStorage.setItem("midnight-video-watchlist", JSON.stringify(Array.from(watchedFilms)));
  } catch (error) {
    showToast("WATCHLIST COULD NOT BE SAVED IN THIS BROWSER.");
  }
}
const keys = Object.create(null);
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
let renderer;
let composer;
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
let pointerLocked = false;
let touchLook = null;
let toastTimer;
let segmentGroups = [];
let animationFrameCount = 0;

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
    "  vec2 uv=vUv;",
    "  float line=sin(uv.y*uResolution.y*1.25+uTime*5.5)*0.018;",
    "  float jitter=sin(uTime*2.7+uv.y*44.0)*0.0007;",
    "  vec2 shift=vec2(0.0014+jitter,0.0);",
    "  vec4 c=texture2D(tDiffuse,uv);",
    "  c.r=texture2D(tDiffuse,uv+shift).r;",
    "  c.b=texture2D(tDiffuse,uv-shift).b;",
    "  c.rgb-=line;",
    "  float grain=(hash(uv*uResolution+uTime*41.0)-0.5)*0.035;",
    "  c.rgb+=grain;",
    "  float vignette=1.0-smoothstep(0.22,0.88,length(uv-0.5));",
    "  c.rgb*=mix(0.70,1.02,vignette);",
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
  ctx.fillStyle = "rgba(207,59,46,.95)";
  ctx.fillRect(20, 350, 216, 5);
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

function makeAnomalyTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#160b0d";
  ctx.fillRect(0, 0, 256, 384);
  const g = ctx.createRadialGradient(128, 177, 12, 128, 177, 160);
  g.addColorStop(0, "#fa4939");
  g.addColorStop(.38, "#641b25");
  g.addColorStop(1, "#10090d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = "#e8d2b1";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.fillStyle = "#e8d7b9";
  ctx.font = "600 12px monospace";
  ctx.fillText("DO NOT REWIND", 22, 38);
  ctx.textAlign = "center";
  ctx.font = "900 105px Arial";
  ctx.fillText("?", 128, 230);
  ctx.font = "600 11px monospace";
  ctx.fillText("SIDE B IS NOT EMPTY", 128, 330);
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
  sign.position.set(0, 4.02, z);
  parent.add(sign);
  const glow = new THREE.PointLight(0xc93b2f, 4.8, 8, 2);
  glow.position.set(0, 3.8, z + .3);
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

function buildSegment(index, pegboard) {
  const group = new THREE.Group();
  group.position.z = index * SEGMENT_LENGTH;
  group.userData.segmentIndex = index;
  const pegMaterial = new THREE.MeshStandardMaterial({ map: pegboard, color: 0x777b76, roughness: .88 });
  const shelfMaterial = new THREE.MeshStandardMaterial({ color: 0x85877f, roughness: .8, metalness: .2 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x181d1e, roughness: .72, metalness: .48 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x5d5e59, roughness: .65, metalness: .36 });
  for (const side of [-1, 1]) {
    addBox(group, [.16, 3.8, SEGMENT_LENGTH], [side * 3.57, 2.12, 0], pegMaterial, false);
    addBox(group, [.11, .13, SEGMENT_LENGTH], [side * 3.12, .48, 0], darkMetal, false);
    for (let row = 0; row < 4; row++) {
      const y = .68 + row * .82;
      addBox(group, [.94, .075, SEGMENT_LENGTH], [side * 3.04, y - .22, 0], shelfMaterial, true);
      addBox(group, [.045, .055, SEGMENT_LENGTH], [side * 2.57, y - .17, 0], trimMaterial, false);
      for (let col = 0; col < 9; col++) {
        const movieIndex = Math.abs(index * 31 + row * 17 + col * 7 + (side + 1) * 13) % filmLibrary.length;
        const movie = filmLibrary[movieIndex];
        const texture = posterTextures[movieIndex];
        const front = new THREE.MeshStandardMaterial({ map: texture, color: 0xffffff, roughness: .56, metalness: .05 });
        const back = new THREE.MeshStandardMaterial({ color: 0x171b1c, roughness: .8, metalness: .12 });
        const edge = new THREE.MeshStandardMaterial({ color: 0x333735, roughness: .7, metalness: .18 });
        const mats = side < 0 ? [front, back, edge, edge, edge, edge] : [back, front, edge, edge, edge, edge];
        const tape = new THREE.Mesh(boxGeometry, mats);
        tape.position.set(side * 2.86, y + .02, -SEGMENT_LENGTH / 2 + .28 + col * .47);
        tape.rotation.y = side < 0 ? 0 : Math.PI;
        tape.castShadow = false;
        tape.receiveShadow = true;
        tape.userData = { movie: movie, canvas: posterCanvases[movieIndex], frontIndex: side < 0 ? 0 : 1, anomaly: false };
        group.add(tape);
        allTapes.push(tape);
        tapeMeshes.push(tape);
      }
    }
    for (let rack = 0; rack < 2; rack++) {
      const z = -SEGMENT_LENGTH / 2 + rack * SEGMENT_LENGTH;
      addBox(group, [.12, 3.9, .12], [side * 3.57, 2.12, z], darkMetal, false);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .55), new THREE.MeshStandardMaterial({ color: 0x262b29, roughness: .45, metalness: .2 }));
    header.position.set(side * 3.02, 4.12, 0);
    group.add(header);
  }
  const tube = new THREE.Mesh(new THREE.BoxGeometry(.09, .055, SEGMENT_LENGTH * .72), new THREE.MeshBasicMaterial({ color: 0xe7dfc8 }));
  tube.position.set(0, 4.18, 0);
  group.add(tube);
  const light = new THREE.PointLight(0xd5d3c4, 3.3, 10, 2);
  light.position.set(0, 3.95, 0);
  group.add(light);
  if (Math.abs(index % 5) === 2) addNeonSign(group, -SEGMENT_LENGTH * .34);
  if (index % 4 === 1) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#161817";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#a23b30";
    ctx.lineWidth = 5;
    ctx.strokeRect(9, 9, 238, 238);
    ctx.fillStyle = "#d9cdb5";
    ctx.font = "900 34px Arial";
    ctx.textAlign = "center";
    ctx.fillText("NEW", 128, 112);
    ctx.fillText("RELEASES", 128, 151);
    const signTex = new THREE.CanvasTexture(c);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(.72, .72), new THREE.MeshBasicMaterial({ map: signTex }));
    poster.position.set(-3.42, 3.72, SEGMENT_LENGTH * .32);
    poster.rotation.y = Math.PI / 2;
    group.add(poster);
  }
  return group;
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
  updateAnomalyCounter();
  showToast("ANOMALY FOUND · " + anomalyFound.size + " / 38");
  if (anomalyFound.size === 38) showToast("ALL 38 ANOMALIES FOUND. THE STORE REMEMBERS YOU.");
}

function openTape(tape) {
  if (!tape || !tape.userData.movie) return;
  const movie = tape.userData.movie;
  document.getElementById("detailCover").src = tape.userData.canvas.toDataURL("image/png");
  document.getElementById("detailTitle").textContent = movie.title;
  document.getElementById("detailMeta").textContent = movie.year + "  ·  92 MIN APPROX.  ·  VHS";
  document.getElementById("detailDirector").textContent = movie.director;
  document.getElementById("detailCast").textContent = movie.cast;
  document.getElementById("detailOverview").textContent = movie.overview;
  document.getElementById("detailGenre").textContent = movie.genre;
  document.getElementById("watchlistStatus").textContent = watchedFilms.has(movie.title) ? "ALREADY IN YOUR WATCHLIST" : "";
  document.getElementById("keepTape").dataset.title = movie.title;
  tapeModal.hidden = false;
  if (document.pointerLockElement) document.exitPointerLock();
  if (tape.userData.anomaly) collectAnomaly(tape.userData.anomalyIndex);
  interactionHint.textContent = "THE TAPE IS IN YOUR HANDS.";
}

function interact() {
  if (tapeFocus) openTape(tapeFocus);
  else showToast("STEP CLOSER TO A TAPE.");
}

function closeTapePanel() {
  tapeModal.hidden = true;
  if (gameStarted && !isTouchDevice) canvas.requestPointerLock();
  interactionHint.textContent = "WALK THE AISLES. FIND SOMETHING TO WATCH.";
}

function setSurvivalMode(next) {
  survivalMode = next;
  survivalToggle.setAttribute("aria-pressed", String(survivalMode));
  survivalToggle.querySelector("b").textContent = survivalMode ? "ON" : "OFF";
  anomalyCounter.hidden = !survivalMode;
  tapeMeshes.forEach(function (mesh) {
    if (mesh.userData.anomaly) {
      const front = mesh.material[mesh.userData.frontIndex];
      front.emissive.set(survivalMode ? 0x7d130f : 0x000000);
      front.emissiveIntensity = survivalMode ? .58 : 0;
    }
  });
  showToast(survivalMode ? "SURVIVAL MODE ENABLED · FIND THE 38 ANOMALIES." : "SURVIVAL MODE DISABLED.");
}

function toggleFlashlight() {
  if (battery <= 0) return showToast("FLASHLIGHT BATTERY DEPLETED.");
  flashlightOn = !flashlightOn;
  flashlight.visible = flashlightOn;
  document.getElementById("flashlightBtn").style.color = flashlightOn ? "#ff9b72" : "";
  showToast(flashlightOn ? "FLASHLIGHT ON." : "FLASHLIGHT OFF.");
}

function setup() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  } catch (error) {
    gpuFallback.hidden = false;
    entryGate.hidden = true;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.xr.enabled = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d0e);
  scene.fog = new THREE.FogExp2(0x0a0e0f, .036);
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, .06, 110);
  camera.position.set(0, 1.62, 3.5);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  scene.add(new THREE.AmbientLight(0x69716c, .58));
  const farLight = new THREE.PointLight(0x6a8490, 1.5, 24, 2);
  farLight.position.set(0, 2.9, -18);
  scene.add(farLight);
  const warmLight = new THREE.PointLight(0xb87556, .8, 13, 2);
  warmLight.position.set(-2.2, 2.4, 2);
  scene.add(warmLight);

  const floorCanvas = document.createElement("canvas");
  floorCanvas.width = 256;
  floorCanvas.height = 256;
  const floorCtx = floorCanvas.getContext("2d");
  floorCtx.fillStyle = "#252827";
  floorCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      floorCtx.fillStyle = ((x + y) / 64) % 2 ? "#242726" : "#202323";
      floorCtx.fillRect(x, y, 63, 63);
    }
  }
  const floorTexture = new THREE.CanvasTexture(floorCanvas);
  floorTexture.wrapS = THREE.RepeatWrapping;
  floorTexture.wrapT = THREE.RepeatWrapping;
  floorTexture.repeat.set(2, 150);
  floorTexture.colorSpace = THREE.SRGBColorSpace;
  const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, color: 0x74746b, roughness: .7, metalness: .15 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 700), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -.09, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(12, 700), new THREE.MeshStandardMaterial({ color: 0x191d1e, roughness: .95 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.42, 0);
  scene.add(ceiling);
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: .96 });
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(700, 4.5), wallMaterial);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.3, 2.15, 0);
  scene.add(leftWall);
  const rightWall = leftWall.clone();
  rightWall.position.x = 4.3;
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  filmLibrary.forEach(function (movie, index) { makePoster(movie, index); });
  const anomalyTexture = makeAnomalyTexture();
  const pegboard = makePegboard();
  for (let i = -10; i < 12; i++) {
    const segment = buildSegment(i, pegboard);
    segmentGroups.push(segment);
    scene.add(segment);
  }

  const anomalyIndices = new Set();
  for (let i = 0; i < 38; i++) anomalyIndices.add(Math.floor(i * (allTapes.length - 1) / 37));
  let anomalyNumber = 0;
  allTapes.forEach(function (mesh, index) {
    if (!anomalyIndices.has(index)) return;
    mesh.userData.anomaly = true;
    mesh.userData.anomalyIndex = anomalyNumber++;
    const front = mesh.material[mesh.userData.frontIndex];
    front.map = anomalyTexture;
    front.emissive.set(0x000000);
    front.emissiveIntensity = 0;
    front.needsUpdate = true;
  });

  flashlight = new THREE.PointLight(0xffddb4, 0, 11, 1.5);
  flashlight.position.set(0, -.08, -.28);
  flashlight.visible = false;
  camera.add(flashlight);

  clock = new THREE.Clock();
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), .45, .55, .82);
  bloom.threshold = .76;
  bloom.strength = .36;
  bloom.radius = .65;
  composer.addPass(bloom);
  composer.addPass(new ShaderPass(VHSShader));
  composer.addPass(new OutputPass());

  if (isTouchDevice) touchControls.hidden = false;
  if (navigator.xr && typeof navigator.xr.isSessionSupported === "function") {
    navigator.xr.isSessionSupported("immersive-vr").then(function (supported) {
      document.getElementById("vrButton").hidden = !supported;
    }).catch(function () {});
  }

  enterBtn.addEventListener("click", beginExperience);
  resumeBtn.addEventListener("click", function () { if (!isTouchDevice) canvas.requestPointerLock(); pauseLayer.hidden = true; });
  closeTape.addEventListener("click", closeTapePanel);
  survivalToggle.addEventListener("click", function () { setSurvivalMode(!survivalMode); });
  document.getElementById("flashlightBtn").addEventListener("click", toggleFlashlight);
  document.getElementById("touchInspect").addEventListener("click", interact);
  document.getElementById("vrButton").addEventListener("click", enterVR);
  document.getElementById("keepTape").addEventListener("click", function (event) {
    const title = event.currentTarget.dataset.title;
    watchedFilms.add(title);
    saveWatchlist();
    document.getElementById("watchlistStatus").textContent = "SAVED TO YOUR WATCHLIST";
    showToast("ADDED TO WATCHLIST · " + title);
  });

  document.addEventListener("keydown", function (event) {
    if (event.code === "Escape" && !tapeModal.hidden) { closeTapePanel(); return; }
    keys[event.code] = true;
    if (event.code === "KeyE" && gameStarted && tapeModal.hidden) interact();
    if (event.code === "KeyF" && gameStarted && tapeModal.hidden) toggleFlashlight();
    if (event.code === "KeyV" && gameStarted) setSurvivalMode(!survivalMode);
    if (event.code === "Space" && gameStarted) event.preventDefault();
  });
  document.addEventListener("keyup", function (event) { keys[event.code] = false; });
  document.addEventListener("pointerlockchange", function () {
    pointerLocked = document.pointerLockElement === canvas;
    if (!gameStarted || isTouchDevice || !tapeModal.hidden) return;
    pauseLayer.hidden = pointerLocked;
  });
  document.addEventListener("mousemove", function (event) {
    if (!pointerLocked || !gameStarted) return;
    yaw -= event.movementX * .00215;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * .00185, -1.26, 1.26);
  });

  canvas.addEventListener("click", function () {
    if (!gameStarted || !tapeModal.hidden) return;
    if (pointerLocked && tapeFocus) interact();
    else if (!isTouchDevice && !pointerLocked) canvas.requestPointerLock();
  });

  canvas.addEventListener("pointerdown", function (event) {
    if (!isTouchDevice || !gameStarted) return;
    touchLook = { x: event.clientX, y: event.clientY, id: event.pointerId };
    try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
  });
  canvas.addEventListener("pointermove", function (event) {
    if (!isTouchDevice || !touchLook || touchLook.id !== event.pointerId) return;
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
    button.addEventListener("pointerdown", function (event) { event.preventDefault(); keys[code] = true; });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (name) {
      button.addEventListener(name, function () { keys[code] = false; });
    });
  });
  document.addEventListener("contextmenu", function (event) { if (isTouchDevice) event.preventDefault(); });

  window.addEventListener("resize", onResize);
  updateAnomalyCounter();
  renderer.setAnimationLoop(animate);
}

function beginExperience() {
  gameStarted = true;
  entryGate.hidden = true;
  hud.hidden = false;
  if (isTouchDevice) touchControls.hidden = false;
  else {
    canvas.requestPointerLock();
    showToast("CLICK THE AISLES TO LOOK AROUND · WASD TO MOVE");
  }
}

async function enterVR() {
  if (!navigator.xr) return showToast("WEBXR IS NOT AVAILABLE IN THIS BROWSER.");
  try {
    const session = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor"] });
    await renderer.xr.setSession(session);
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
  VHSShader.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
}

function updateStreaming() {
  const z = camera.position.z;
  let minZ = Math.min.apply(null, segmentGroups.map(function (g) { return g.position.z; }));
  let maxZ = Math.max.apply(null, segmentGroups.map(function (g) { return g.position.z; }));
  for (const group of segmentGroups) {
    if (group.position.z > z + SEGMENT_LENGTH * 7) {
      group.position.z = minZ - SEGMENT_LENGTH;
      minZ = group.position.z;
    } else if (group.position.z < z - SEGMENT_LENGTH * 7) {
      group.position.z = maxZ + SEGMENT_LENGTH;
      maxZ = group.position.z;
    }
  }
}

function updatePlayer(delta) {
  if (!gameStarted || !tapeModal.hidden) return;
  const forward = Number(keys.KeyW || keys.ArrowUp) - Number(keys.KeyS || keys.ArrowDown);
  const strafe = Number(keys.KeyD || keys.ArrowRight) - Number(keys.KeyA || keys.ArrowLeft);
  const running = Boolean(keys.ShiftLeft || keys.ShiftRight);
  const speed = running ? 5.2 : 2.65;
  const direction = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const move = direction.multiplyScalar(forward).add(right.multiplyScalar(strafe));
  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(speed * delta);
    camera.position.x += move.x;
    camera.position.z += move.z;
  }
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -2.05, 2.05);
  const crouched = keys.KeyC || keys.ControlLeft;
  if (keys.Space && jumpHeight === 0) verticalVelocity = 5.1;
  verticalVelocity -= 15 * delta;
  jumpHeight = Math.max(0, jumpHeight + verticalVelocity * delta);
  if (jumpHeight === 0) verticalVelocity = 0;
  const targetHeight = crouched ? .93 : 1.62;
  camera.position.y += (targetHeight + jumpHeight - camera.position.y) * Math.min(1, delta * 10);
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  if (flashlightOn && battery > 0) {
    battery = Math.max(0, battery - delta * .75);
    flashlight.intensity = 4.1 * (battery / 100);
    document.getElementById("batteryLevel").style.width = battery + "%";
    if (battery === 0) { flashlightOn = false; flashlight.visible = false; showToast("FLASHLIGHT BATTERY DEPLETED."); }
  }
  updateStreaming();
}

function updateFocus() {
  if (!gameStarted || !tapeModal.hidden) return;
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  raycaster.far = 3.7;
  const hits = raycaster.intersectObjects(tapeMeshes, false);
  const next = hits.length ? hits[0].object : null;
  if (next !== tapeFocus) {
    tapeFocus = next;
    focusPrompt.hidden = !tapeFocus;
    if (tapeFocus) interactionHint.textContent = tapeFocus.userData.anomaly && survivalMode ? "SOMETHING IS WRONG WITH THIS TAPE." : "A FILM IS WAITING FOR YOU.";
    else interactionHint.textContent = "WALK THE AISLES. FIND SOMETHING TO WATCH.";
  }
}

function animate() {
  if (!renderer || !scene) return;
  const delta = Math.min(clock.getDelta(), .04);
  updatePlayer(delta);
  animationFrameCount++;
  if (gameStarted && animationFrameCount % 4 === 0) updateFocus();
  VHSShader.uniforms.uTime.value += delta;
  if (renderer.xr.isPresenting) renderer.render(scene, camera);
  else composer.render();
}

setup();