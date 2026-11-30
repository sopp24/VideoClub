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
  { title: "SUSPIRIA", year: 1977, director: "Dario Argento", cast: "Jessica Harper · Stefania Casini · Joan Bennett", genre: "HORROR", overview: "A young dancer arrives at a prestigious academy where a series of terrifying events point to something hidden beneath its routines." }
];

const knownRuntimes = {
  "THE THING": "1:49", "VIDEODROME": "1:27", "BLUE VELVET": "2:00",
  "POSSESSION": "2:04", "PARIS, TEXAS": "2:25", "AFTER HOURS": "1:37",
  "BLADE RUNNER": "1:57", "THE SHINING": "2:26", "AKIRA": "2:04",
  "THE WARRIORS": "1:32", "BRAZIL": "2:22", "THE FLY": "1:36",
  "ROBOCOP": "1:42", "ERASERHEAD": "1:29", "THE LOST BOYS": "1:37",
  "ESCAPE FROM NEW YORK": "1:39", "THE EVIL DEAD": "1:25", "DAWN OF THE DEAD": "2:07",
  "THE WICKER MAN": "1:28", "HOUSE": "1:28", "THE TERMINATOR": "1:47",
  "TERMINATOR 2: JUDGMENT DAY": "2:17", "GHOSTBUSTERS": "1:45", "ALIEN": "1:57", "SUSPIRIA": "1:39"
};
filmLibrary.forEach(function (movie, index) {
  movie.runtime = knownRuntimes[movie.title] || "—";
  movie.lastRented = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "04 JAN 2021" : "NOT IN AVAILABLE ARCHIVE";
  movie.lists = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "LETTERBOXD TOP 50 FILMS · ONE MILLION WATCHED CLUB" : "NOT IN AVAILABLE ARCHIVE";
  movie.code = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "TZH-BSN" : "MV-" + String(index + 1).padStart(4, "0");
  movie.coverUrl = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "https://covers.videotapes.io/sleeves/df69b367-d20c-41ae-b2dc-880d822b50c7/e5663a5a/thumb1200.webp" : "";
  movie.rating = movie.title === "TERMINATOR 2: JUDGMENT DAY" ? "★★★★★" : "";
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
function makeTapeGeometry(frontFaceIndex) {
  const geometry = new THREE.BoxGeometry(0.13, 0.36, 0.24);
  const originalIndices = Array.from(geometry.index.array);
  const faceOrder = [frontFaceIndex].concat([0, 1, 2, 3, 4, 5].filter(function (face) { return face !== frontFaceIndex; }));
  const reorderedIndices = [];
  faceOrder.forEach(function (face) {
    for (let i = face * 6; i < face * 6 + 6; i++) reorderedIndices.push(originalIndices[i]);
  });
  geometry.setIndex(reorderedIndices);
  geometry.clearGroups();
  geometry.addGroup(0, 6, 0);
  geometry.addGroup(6, 30, 1);
  return geometry;
}
const tapeGeometryLeft = makeTapeGeometry(0);
const tapeGeometryRight = makeTapeGeometry(1);
const tapeFrontMaterials = new Map();
const shelfLabelTextures = new Map();
const tapeBackMaterial = new THREE.MeshStandardMaterial({ color: 0x171b1c, roughness: .8, metalness: .12 });
const SEGMENT_LENGTH = 4.4;
const allTapes = [];
const tapeMeshes = [];
const anomalyFound = new Set();


const keys = Object.create(null);
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
let renderer;
let composer;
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
  const pegMaterial = new THREE.MeshStandardMaterial({ map: pegboard, color: 0x777b76, roughness: .88 });
  const shelfMaterial = new THREE.MeshStandardMaterial({ color: 0x5d625f, roughness: .72, metalness: .34 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x181d1e, roughness: .72, metalness: .48 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x858074, roughness: .58, metalness: .42 });
  const shelfGroups = [
    { label: "A–Z · DRAMA / MYSTERY", match: /DRAMA|MYSTERY/ },
    { label: "A–Z · SCI-FI", match: /SCI-FI|DYSTOPIAN/ },
    { label: "A–Z · HORROR", match: /HORROR|SURREAL/ },
    { label: "A–Z · ACTION / CULT", match: /ACTION|COMEDY|FANTASY|THRILLER/ }
  ];
  const rowMovies = shelfGroups.map(function (shelf) {
    return filmLibrary.filter(function (movie) { return shelf.match.test(movie.genre); }).sort(function (a, b) { return a.title.localeCompare(b.title); });
  });
  const aisleLabels = shelfGroups.map(function (shelf) { return shelf.label; });
  for (const side of [-1, 1]) {
    addBox(group, [.16, 3.92, SEGMENT_LENGTH], [side * 3.57, 2.12, 0], pegMaterial, false);
    addBox(group, [.11, .13, SEGMENT_LENGTH], [side * 3.12, .48, 0], darkMetal, false);
    for (let row = 0; row < 4; row++) {
      const y = .68 + row * .82;
      addBox(group, [.94, .075, SEGMENT_LENGTH], [side * 3.04, y - .22, 0], shelfMaterial, true);
      addBox(group, [.045, .055, SEGMENT_LENGTH], [side * 2.57, y - .17, 0], trimMaterial, false);
      for (let col = 0; col < 16; col++) {
        const candidates = rowMovies[row].length ? rowMovies[row] : filmLibrary;
        const movie = candidates[(col + Math.abs(index) * 2) % candidates.length];
        const movieIndex = filmLibrary.indexOf(movie);
        const coverTexture = col % 4 === 1 ? posterTextures[movieIndex] : (spineTextures[movieIndex] || makeSpineTexture(movie, movieIndex));
        const materialKey = movieIndex + ":" + (col % 4 === 1 ? "cover" : "spine");
        let front = tapeFrontMaterials.get(materialKey);
        if (!front) {
          front = new THREE.MeshStandardMaterial({ map: coverTexture, color: 0xffffff, roughness: .56, metalness: .06 });
          tapeFrontMaterials.set(materialKey, front);
        }
        const mats = [front, tapeBackMaterial];
        const tape = new THREE.Mesh(side < 0 ? tapeGeometryLeft : tapeGeometryRight, mats);
        tape.position.set(side * 2.86, y + .02, -SEGMENT_LENGTH / 2 + .16 + col * .27);
        tape.rotation.y = 0;
        tape.castShadow = false;
        tape.receiveShadow = false;
        tape.userData = { movie: movie, canvas: posterCanvases[movieIndex], frontIndex: 0, anomaly: false, movieIndex: movieIndex };
        group.add(tape);
        allTapes.push(tape);
        tapeMeshes.push(tape);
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
  const tube = new THREE.Mesh(new THREE.BoxGeometry(.09, .055, SEGMENT_LENGTH * .72), new THREE.MeshBasicMaterial({ color: 0xdedbc9 }));
  tube.position.set(0, 4.18, 0);
  group.add(tube);
  const light = new THREE.PointLight(index % 6 === 0 ? 0xb7d2dc : 0xd5d3c4, 3.0, 10, 2);
  light.position.set(0, 3.95, 0);
  group.add(light);
  group.userData.ceilingLight = light;
  group.userData.baseLightIntensity = light.intensity;
  if (Math.abs(index % 5) === 2) addNeonSign(group, -SEGMENT_LENGTH * .34);
  if (index % 4 === 1) {
    addWorldSign(group, "NEW RELEASES", [-3.42, 3.72, SEGMENT_LENGTH * .32], Math.PI / 2, .82, .3, "#a23b30");
  } else if (index % 7 === 0) {
    addWorldSign(group, "MEMBERSHIP REQUIRED", [0, 4.02, -SEGMENT_LENGTH * .36], 0, 2.8, .54, "#6b8a8e");
  } else if (index % 6 === 3) {
    addWorldSign(group, "BE KIND · REWIND", [3.42, 3.7, -SEGMENT_LENGTH * .3], -Math.PI / 2, .82, .3, "#aa7650");
  }
  group.userData.neonTube = tube;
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
  const detailCover = document.getElementById("detailCover");
  detailCover.src = movie.coverUrl || tape.userData.canvas.toDataURL("image/png");
  detailCover.style.objectPosition = movie.coverUrl ? "right center" : "center";
  detailCover.onerror = function () {
    this.onerror = null;
    this.src = tape.userData.canvas.toDataURL("image/png");
    this.style.objectPosition = "center";
  };
  document.getElementById("coverSticker").hidden = !movie.coverUrl;
  document.getElementById("detailTitle").textContent = movie.title;
  document.getElementById("detailCode").textContent = "TAPE INFO · " + (movie.code || "MV-001");
  document.getElementById("detailRented").textContent = "LAST RENTED " + (movie.lastRented || "—");
  document.getElementById("detailYear").textContent = String(movie.year || "—");
  document.getElementById("detailRuntime").textContent = movie.runtime || "—";
  document.getElementById("detailGenre").textContent = String(movie.genre || "—").toUpperCase().replace(/\s*\/\s*/g, " · ");
  document.getElementById("detailDirector").textContent = String(movie.director || "—").toUpperCase();
  document.getElementById("detailCast").textContent = String(movie.cast || "—").toUpperCase();
  document.getElementById("detailLists").textContent = movie.lists || "PERSONAL ARCHIVE";
  document.getElementById("detailRating").textContent = movie.rating || "ARCHIVE DATA NOT AVAILABLE";
  tapeModal.hidden = false;
  focusPrompt.hidden = true;
  if (document.pointerLockElement) document.exitPointerLock();
  if (tape.userData.anomaly && survivalMode) collectAnomaly(tape.userData.anomalyIndex);
  interactionHint.textContent = "THE TAPE IS IN YOUR HANDS.";
}

function interact() {
  if (tapeFocus) openTape(tapeFocus);
  else showToast("STEP CLOSER TO A TAPE.");
}

function pauseExperience() {
  if (!gameStarted) return;
  if (document.pointerLockElement) document.exitPointerLock();
  pauseLayer.hidden = false;
}

function closeTapePanel() {
  tapeModal.hidden = true;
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
  const hrs = Math.floor(seconds / 3600).toString().padStart(2, "0");
  const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return hrs + ":" + mins + ":" + secs;
}

function updateTimers() {
  const elapsed = gameStarted && sessionStartedAt ? (performance.now() - sessionStartedAt) / 1000 : elapsedSeconds;
  const formatted = formatTime(elapsed);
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
  tapeMeshes.forEach(function (mesh) {
    if (mesh.userData.anomaly) {
      const front = mesh.material[mesh.userData.frontIndex];
      front.map = survivalMode ? mesh.userData.anomalyTexture : mesh.userData.normalMap;
      front.emissive.set(survivalMode ? 0x8a120e : 0x000000);
      front.emissiveIntensity = survivalMode ? .85 : 0;
      front.needsUpdate = true;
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

function buildTitleLogo() {
  titleLogo = new THREE.Group();
  titleLogo.position.set(0, 2.24, -5.8);
  scene.add(titleLogo);
  const glow = new THREE.PointLight(0x5b9eb5, 4.4, 11, 2);
  glow.position.set(0, .3, 1.05);
  titleLogo.add(glow);
  const redGlow = new THREE.PointLight(0xb83a32, 2.2, 8, 2);
  redGlow.position.set(-2.2, -.55, .8);
  titleLogo.add(redGlow);
  const loader = new FontLoader();
  loader.load("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/optimer_bold.typeface.json", function (font) {
    const chrome = new THREE.MeshPhysicalMaterial({ color: 0xdce7e7, metalness: .88, roughness: .24, clearcoat: .75, clearcoatRoughness: .14 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x81d0ed, emissive: 0x25647e, emissiveIntensity: 1.2, metalness: .55, roughness: .3 });
    const title = new TextGeometry("MIDNIGHT", { font: font, size: .98, depth: .24, curveSegments: 10, bevelEnabled: true, bevelThickness: .035, bevelSize: .025, bevelSegments: 3 });
    title.computeBoundingBox();
    title.translate(-(title.boundingBox.max.x - title.boundingBox.min.x) / 2, 0, 0);
    const titleMesh = new THREE.Mesh(title, chrome);
    titleMesh.position.y = .34;
    titleMesh.castShadow = true;
    titleLogo.add(titleMesh);
    const subtitle = new TextGeometry("VIDEO", { font: font, size: 1.07, depth: .22, curveSegments: 10, bevelEnabled: true, bevelThickness: .035, bevelSize: .025, bevelSegments: 3 });
    subtitle.computeBoundingBox();
    subtitle.translate(-(subtitle.boundingBox.max.x - subtitle.boundingBox.min.x) / 2, 0, 0);
    const subtitlePlate = new THREE.Mesh(new THREE.BoxGeometry(3.35, .5, .15), new THREE.MeshStandardMaterial({ color: 0x25101a, emissive: 0x7d263f, emissiveIntensity: 1.1, roughness: .35, metalness: .65 }));
    subtitlePlate.position.set(0, -.77, .12);
    titleLogo.add(subtitlePlate);
    const subtitleMesh = new THREE.Mesh(subtitle, new THREE.MeshPhysicalMaterial({ color: 0xf3b5c3, emissive: 0x9b3b64, emissiveIntensity: .8, metalness: .58, roughness: .26 }));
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
  floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 700), floorMaterial);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -.09, camera.position.z - 200);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 700), new THREE.MeshStandardMaterial({ color: 0x191d1e, roughness: .95 }));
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

  filmLibrary.forEach(function (movie, index) { makePoster(movie, index); });
  filmLibrary.forEach(function (movie, index) { makeSpineTexture(movie, index); });
  const anomalyTextures = Array.from({ length: 38 }, function (_, index) { return makeAnomalyTexture(index); });
  const pegboard = makePegboard();
  for (let i = -10; i < 12; i++) {
    const segment = buildSegment(i, pegboard);
    segmentGroups.push(segment);
    scene.add(segment);
  }
  buildTitleLogo();

  const anomalyIndices = new Set();
  for (let i = 0; i < 38; i++) anomalyIndices.add(Math.floor(i * (allTapes.length - 1) / 37));
  let anomalyNumber = 0;
  allTapes.forEach(function (mesh, index) {
    if (!anomalyIndices.has(index)) return;
    mesh.userData.anomaly = true;
    mesh.userData.anomalyIndex = anomalyNumber++;
    const materials = mesh.material.slice();
    const sharedFront = materials[mesh.userData.frontIndex];
    const front = sharedFront.clone();
    materials[mesh.userData.frontIndex] = front;
    mesh.material = materials;
    mesh.userData.normalMap = front.map;
    mesh.userData.anomalyTexture = anomalyTextures[anomalyNumber - 1];
    front.map = mesh.userData.normalMap;
    front.emissive.set(0x000000);
    front.emissiveIntensity = 0;
    front.needsUpdate = true;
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
  const depthOfField = new BokehPass(scene, camera, { focus: 6.5, aperture: .00008, maxblur: .008 });
  composer.addPass(depthOfField);
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), .45, .55, .82);
  bloom.threshold = .76;
  bloom.strength = .36;
  bloom.radius = .65;
  composer.addPass(bloom);
  vhsPass = new ShaderPass(VHSShader);
  composer.addPass(vhsPass);
  composer.addPass(new OutputPass());

  if (isTouchDevice) touchControls.hidden = false;
  if (navigator.xr && typeof navigator.xr.isSessionSupported === "function") {
    navigator.xr.isSessionSupported("immersive-vr").then(function (supported) {
      document.getElementById("vrButton").hidden = !supported;
    }).catch(function () {});
  }

  document.getElementById("stopButton").addEventListener("click", beginExperience);
  document.getElementById("hudStopBtn").addEventListener("click", pauseExperience);
  resumeBtn.addEventListener("click", function () { if (!isTouchDevice) canvas.requestPointerLock(); pauseLayer.hidden = true; });
  closeTape.addEventListener("click", closeTapePanel);
  tapeModal.addEventListener("click", function (event) { if (event.target === tapeModal) closeTapePanel(); });
  document.getElementById("closeTapeBottom").addEventListener("click", closeTapePanel);
  document.getElementById("infoButton").addEventListener("click", openInformation);
  document.getElementById("hudInfoBtn").addEventListener("click", openInformation);
  document.getElementById("closeInfo").addEventListener("click", closeInformation);
  survivalToggle.addEventListener("click", function () { setSurvivalMode(!survivalMode); });
  document.getElementById("flashlightBtn").addEventListener("click", toggleFlashlight);
  document.getElementById("touchInspect").addEventListener("click", interact);
  document.getElementById("vrButton").addEventListener("click", enterVR);

  document.addEventListener("keydown", function (event) {
    if (event.code === "Escape" && activeInfo) { closeInformation(); return; }
    if (event.code === "Escape" && !tapeModal.hidden) { closeTapePanel(); return; }
    keys[event.code] = true;
    if (event.code === "KeyE" && gameStarted && tapeModal.hidden && !activeInfo) interact();
    if (event.code === "KeyF" && gameStarted && tapeModal.hidden && !activeInfo) toggleFlashlight();
    if (event.code === "KeyV" && gameStarted) setSurvivalMode(!survivalMode);
    if (event.code === "Space" && gameStarted) event.preventDefault();
  });
  document.addEventListener("keyup", function (event) { keys[event.code] = false; });
  document.addEventListener("pointerlockchange", function () {
    pointerLocked = document.pointerLockElement === canvas;
    if (!gameStarted || isTouchDevice || !tapeModal.hidden || activeInfo) return;
    pauseLayer.hidden = pointerLocked;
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
  sessionStartedAt = pageStartTime;
  entryGate.hidden = true;
  hud.hidden = false;
  if (isTouchDevice) touchControls.hidden = false;
  else {
    canvas.requestPointerLock();
    showToast("WASD TO WALK · MOUSE TO LOOK · CLICK TO TAKE A TAPE");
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
        group.userData.baseLightIntensity = sectionIndex % 9 === 0 ? 1.8 : 3.0;
        group.userData.ceilingLight.intensity = group.userData.baseLightIntensity;
      }
    }
  }
  if (floorMesh) floorMesh.position.z = z - 200;
  if (ceilingMesh) ceilingMesh.position.z = z - 200;
  endlessWalls.forEach(function (wall) { wall.position.z = z - 200; });
}

function updatePlayer(delta) {
  if (!gameStarted || !tapeModal.hidden || activeInfo || (!isTouchDevice && !pointerLocked)) return;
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
  const moving = forward !== 0 || strafe !== 0;
  const bob = moving ? Math.sin(performance.now() * (running ? .015 : .010)) * .022 : 0;
  camera.position.y += (targetHeight + jumpHeight + bob - camera.position.y) * Math.min(1, delta * 10);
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