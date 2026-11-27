import * as THREE from "https://unpkg.com/three@0.180.0/build/three.module.js";

/* =====================================================================
   ARENA MULTIPLAYER - game.js (modo solo)
   Ciudad grande, tiendas con interior, asaltos, policía (SWAT y FBI),
   autos que se pueden manejar, radar, mapa y un banco con bóveda.
   ===================================================================== */

// ---------- ELEMENTOS DE LA PÁGINA ----------
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const canvas = document.getElementById("game-canvas");
const oldMoney = document.getElementById("money-display");

// ---------- CONFIGURACIÓN ----------
const CITY_HALF = 440;                                // la ciudad mide 880 x 880
const ROADS = [];                                     // calles en X y en Z (cada 80 m)
for (let r = -400; r <= 400; r += 80) ROADS.push(r);
const BLOCKS = [];                                    // centros de las manzanas (66 x 66)
for (let b = -360; b <= 360; b += 80) BLOCKS.push(b);
const LANE = 8.7;                                     // banqueta por donde caminan los peatones
const BASE_Y = -6;                                    // piso del sótano del banco
const F2_Y = 7;                                       // segundo piso del banco
const PLAYER_START = { x: 12, z: 10 };
const HOSPITAL_SPAWN = { x: -40, z: 70.5 };
const SPECIAL_BLOCKS = {
    "-120,120": "parking", "200,-120": "parking", "-280,-40": "parking",
    "120,120": "park", "-200,-200": "park", "280,-280": "park", "-360,360": "park"
};

const walkSpeed = 6;
const runSpeed = 11;
const jumpSpeed = 9;
const gravity = 25;
const playerRadius = 0.6;
const PLAYER_H = 2.1;

const WEAPONS = {
    pistol: { name: "Pistola",         mag: 12, dmg: 28, rate: 0.28,  auto: false, spread: 0.008, range: 140, reload: 1.1, zoom: 1.2 },
    smg:    { name: "Subfusil",        mag: 30, dmg: 16, rate: 0.085, auto: true,  spread: 0.035, range: 110, reload: 1.5, zoom: 1.2 },
    rifle:  { name: "Rifle de asalto", mag: 30, dmg: 34, rate: 0.13,  auto: true,  spread: 0.012, range: 220, reload: 1.8, zoom: 2.0 },
    shotgun:{ name: "Escopeta",        mag: 6,  dmg: 16, rate: 0.85,  auto: false, spread: 0.06,  range: 55,  reload: 2.4, zoom: 1.15, pellets: 9 },
    sniper: { name: "Rifle de francotirador", mag: 5, dmg: 140, rate: 1.2, auto: false, spread: 0.001, range: 420, reload: 2.6, zoom: 4.5 }
};
const SLOT_KEYS = { "1": "pistol", "2": "smg", "3": "rifle", "4": "grenade", "5": "shotgun", "6": "sniper" };

// Asaltos: dinero de la caja, segundos para vaciarla, segundos que tarda la policía y estrellas
const SHOP_CFG = {
    "24h":   { till: [350, 800],   time: 9,  delay: 45, stars: 1 },
    "super": { till: [900, 1800],  time: 13, delay: 40, stars: 2 },
    "jewel": { till: [500, 1000],  time: 8,  delay: 30, stars: 3 },
    "bank":  { till: [1500, 3000], time: 12, delay: 25, stars: 4 },
    "gas":   { till: [300, 700],   time: 8,  delay: 45, stars: 1 }
};
const CALL_TIME = 5;   // segundos que tarda una llamada a la policía
const LAW = { police: true, swat: true, fbi: true };
const WANTED_UNITS = [
    [],
    ["police"],
    ["police", "police"],
    ["police", "police", "police"],
    ["police", "police", "swat", "swat"],
    ["police", "police", "swat", "swat", "fbi", "fbi"]
];

const CAR_KINDS = {
    car:    { hw: 1.3,  hl: 2.2, top: 2.0, speed: 34, seat: [-0.45, 1.7, 0.2] },
    police: { hw: 1.3,  hl: 2.3, top: 2.0, speed: 37, seat: [-0.45, 1.7, 0.2] },
    fbi:    { hw: 1.35, hl: 2.4, top: 2.4, speed: 39, seat: [-0.45, 2.0, 0.4] },
    swat:   { hw: 1.45, hl: 2.9, top: 3.3, speed: 30, seat: [-0.5, 2.35, -1.6] },
    muscle: { hw: 1.3,  hl: 2.3, top: 1.8, speed: 44, seat: [-0.45, 1.55, 0.35] },
    sport:  { hw: 1.3,  hl: 2.25, top: 1.6, speed: 50, seat: [-0.45, 1.35, 0.3] },
    suv:    { hw: 1.4,  hl: 2.45, top: 2.5, speed: 38, seat: [-0.45, 2.05, 0.35] },
    super:  { hw: 1.35, hl: 2.3, top: 1.45, speed: 58, seat: [-0.45, 1.22, 0.3] },
    armored:{ hw: 1.5,  hl: 3.4, top: 3.4, speed: 22, seat: [-0.5, 2.4, -2.0] }
};

const ICON_STYLE = {
    "24h": ["24", "#3aa655"], "super": ["S", "#3aa655"], "jewel": ["J", "#27b7d8"],
    "bank": ["B", "#d4af37"], "guns": ["A", "#e07b2a"], "police": ["P", "#2f6fdc"],
    "hospital": ["H", "#d94141"], "atm": ["$", "#8e6bd8"], "gas": ["Gs", "#3aa655"],
    "prop": ["★", "#7f8c99"], "mission": ["!", "#ffd23f"]
};
const ICON_NAMES = {
    "24h": "Tienda 24H", "super": "Supermercado", "jewel": "Joyería", "bank": "Banco",
    "guns": "Armería", "police": "Policía", "hospital": "Hospital", "atm": "Cajero automático",
    "gas": "Gasolinera", "prop": "Propiedad (dorada si es tuya)", "mission": "Objetivo del golpe"
};

const SHIRTS = [0xe6ad37, 0xd84e4e, 0x4185d8, 0x42a477, 0x9c69c9, 0xe58b39, 0xf0f0f0, 0xb64b75, 0x2e2e3a];
const PANTS = [0x394c7a, 0x3a3a3a, 0x5b4a3a, 0x2f5f4f];
const SKINS = [0xf2bd91, 0xd9a070, 0xa8714a, 0x7a4b2c, 0xffdcb8];
const CAR_COLORS = [0xd84e4e, 0x4185d8, 0xe5c44d, 0x42a477, 0x9c69c9, 0xe5e5e5, 0xe58b39, 0x555555, 0xb64b75, 0xdddddd];
const BUILDING_COLORS = [0xb99b73, 0x7897a4, 0xb1b7bf, 0xc5a16e, 0x8798a9, 0xb4a2a0, 0x99a7a0, 0xaca9a0, 0x9b9eae, 0xc2a27c, 0xa4a4a4, 0xd6a45f];
const SIGN_COLORS = [0x8c2929, 0x246d9a, 0x5e347d, 0x246c43, 0x304c60, 0x284c82, 0x9a4f22, 0x287d9b, 0x384f73, 0x4d5475];
const LOT_NAMES = ["RESTAURANTE", "HOTEL", "CINE", "CAFETERIA", "APARTAMENTOS", "GARAJE", "CENTRO COMERCIAL",
    "TIENDA DE ROPA", "OFICINAS", "CLINICA", "GIMNASIO", "BIBLIOTECA", "PIZZERIA", "BARBERIA", "FARMACIA",
    "TORRE SOL", "HOTEL LUNA", "MUSEO", "ESCUELA", "BOLERA", "TEATRO", "UNIVERSIDAD", "TACOS", "LAVANDERIA"];

// ---------- ESTADO DEL JUEGO ----------
let scene, camera, renderer, player;
let gameStarted = false;
let elapsed = 0;
const clock = new THREE.Clock();
const keys = {};

const colliders = [];
const npcs = [];
const shops = [];
const interactables = [];
const traffic = [];
const cars = [];
const policeCars = [];
const grenades = [];
const effects = [];
const treeSpots = [];
const platforms = [];      // pisos y rampas
const groundHoles = [];    // huecos en el suelo (escalera al sótano)
const footprints = [];     // huellas de edificios (no crecen árboles dentro)
const interiors = [];      // edificios con interior (para que la policía entre)
const mapIcons = [];
const glassCases = [];
const hud = {};

let yaw = 0, pitch = 0, velocityY = 0, onGround = true, playerMoving = false;
let health = 100, armor = 0, cash = 0, bank = 0, dead = false;
let uiOpen = false, mapOpen = false, mouseDown = false, zooming = false;
let shake = 0, recoil = 0, recoilPitch = 0, flashT = 0, hitT = 0, hitColor = "#fff";
let equipAnim = 1, muzzleT = 0, toastT = 0, pedTimer = 0;
let equipped = null, reloading = null, reloadUntil = 0, nextShotAt = 0;
let currentInteract = null;
const holdUI = { label: "", p: 0, t: -10 };
let vehicle = null, lookYaw = 0, viewYaw = 0, lastMouseT = 0;
let wanted = 0, dispatchAt = -1, copsActive = false, copsSince = 0, lastSeenAt = 0, copSpawnT = 0, copKills = 0, sirenT = 0, sirenHi = false;
let callProgress = 0;
let bankVault = null, bankShop = null;
let mapCanvas = null;
let helpHideAt = 0;
let respawnAt = 0;
const cullables = [];   // objetos lejanos que no se dibujan
let cullT = 0;
const lastKnown = new THREE.Vector3();

const inv = {
    owned: { pistol: true, smg: false, rifle: false, shotgun: false, sniper: false },
    mag: { pistol: 12, smg: 0, rifle: 0, shotgun: 0, sniper: 0 },
    reserve: { pistol: 48, smg: 0, rifle: 0, shotgun: 0, sniper: 0 },
    grenades: 0,
    medkits: 1,
    bombs: 0
};

// ---------- UTILIDADES ----------
const fmt = (n) => "$" + Math.round(n).toLocaleString("es-MX");
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Generador con semilla: la ciudad siempre sale igual (útil para el multijugador)
function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const cityRand = mulberry32(20240607);
const crnd = (a, b) => a + cityRand() * (b - a);
const cpick = (arr) => arr[Math.floor(cityRand() * arr.length)];

function turnTo(obj, target, k) {
    obj.rotation.y += wrapAngle(target - obj.rotation.y) * k;
}

function el(tag, css, parent, text) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
}

function setText(e, s) {
    if (e._t !== s) { e.textContent = s; e._t = s; }
}

function lockPointer() {
    try {
        const p = canvas.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignorar */ }
}

// ---------- AUDIO (sonidos sencillos generados por código) ----------
let actx = null;

function initAudio() {
    try {
        if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === "suspended") actx.resume();
    } catch (e) { actx = null; }
}

function noiseBurst(dur, vol, cutoff) {
    if (!actx || vol <= 0.001) return;
    const n = Math.floor(actx.sampleRate * dur);
    const buf = actx.createBuffer(1, n, actx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = actx.createBufferSource();
    src.buffer = buf;
    const f = actx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    const g = actx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(actx.destination);
    src.start();
}

function tone(freq, dur, vol, type, delay) {
    if (!actx) return;
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t0);
    o.stop(t0 + dur);
}

const cashSound = () => { tone(880, 0.12, 0.08, "square", 0); tone(1320, 0.25, 0.08, "square", 0.1); };
const tickSound = () => tone(1500, 0.04, 0.03, "square");
const alarmSound = () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 880, 0.22, 0.06, "square", i * 0.24); };

// ---------- MATERIALES Y GEOMETRÍAS (compartidos para que vaya rápido) ----------
const matCache = new Map();
function mat(color, extra) {
    const key = color + (extra ? JSON.stringify(extra) : "");
    let m = matCache.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85 }, extra || {}));
        matCache.set(key, m);
    }
    return m;
}

const basicCache = new Map();
function basic(color) {
    let m = basicCache.get(color);
    if (!m) { m = new THREE.MeshBasicMaterial({ color }); basicCache.set(color, m); }
    return m;
}

const geoCache = new Map();
function boxGeo(x, y, z) {
    const key = x + "|" + y + "|" + z;
    let g = geoCache.get(key);
    if (!g) { g = new THREE.BoxGeometry(x, y, z); geoCache.set(key, g); }
    return g;
}

const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ed7e8, roughness: 0.15, transparent: true, opacity: 0.55 });
const gemGeo = new THREE.IcosahedronGeometry(0.12, 0);
const sparkGeo = new THREE.SphereGeometry(0.12, 6, 5);

// Fachada con ventanas (textura repetida): muchos edificios con pocos objetos
let facadeCanvas = null;
const facadeMats = new Map();
function facadeMat(color, rx, ry) {
    const key = color + "|" + rx + "|" + ry;
    let m = facadeMats.get(key);
    if (m) return m;
    const tex = facadeTexture(0).clone();
    tex.needsUpdate = true;
    tex.repeat.set(rx / 4, ry / 4);
    m = new THREE.MeshStandardMaterial({ color: tintOf(color, 0.45), map: tex, roughness: 0.85 });
    facadeMats.set(key, m);
    return m;
}

const signMats = new Map();
function makeSign(name, signColor, width) {
    const key = name + "|" + signColor;
    let m = signMats.get(key);
    if (!m) {
        const c = document.createElement("canvas");
        c.width = 1024;
        c.height = 256;
        const g = c.getContext("2d");
        const base = "#" + signColor.toString(16).padStart(6, "0");
        const gr = g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, base);
        gr.addColorStop(1, "#" + new THREE.Color(signColor).multiplyScalar(0.55).getHexString());
        g.fillStyle = gr;
        g.fillRect(0, 0, 1024, 256);
        g.fillStyle = "rgba(255,255,255,.12)";
        g.fillRect(0, 0, 1024, 60);
        g.strokeStyle = "rgba(255,255,255,.85)";
        g.lineWidth = 10;
        g.strokeRect(14, 14, 996, 228);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = (name.length > 12 ? "900 82px" : "900 112px") + " Arial Black, Arial, sans-serif";
        g.fillStyle = "rgba(0,0,0,.45)";
        g.fillText(name, 518, 136, 940);
        g.fillStyle = "#ffffff";
        g.fillText(name, 512, 130, 940);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.4, side: THREE.DoubleSide });
        signMats.set(key, m);
    }
    return new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), m);
}

// =====================================================================
// COLISIONES, RAYOS Y PISOS
// =====================================================================
// maxY = altura para caminar, shootY = altura para balas, minY = desde dónde empieza
// Rejilla: cada obstáculo se guarda en las casillas de 16 m que toca,
// así solo se revisan los cercanos (la ciudad es enorme)
const GRID = 16;
const gridCells = new Map();
const dynColliders = [];   // los que se mueven (autos)
let gridStamp = 0;
const cellKey = (ix, iz) => (ix + 2000) * 8192 + (iz + 2000);

function gridInsert(c) {
    c.cells = [];
    const x0 = Math.floor(c.minX / GRID), x1 = Math.floor(c.maxX / GRID);
    const z0 = Math.floor(c.minZ / GRID), z1 = Math.floor(c.maxZ / GRID);
    for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
            const k = cellKey(ix, iz);
            let arr = gridCells.get(k);
            if (!arr) { arr = []; gridCells.set(k, arr); }
            arr.push(c);
            c.cells.push(arr);
        }
    }
}

// Recorre los obstáculos que tocan una caja; si fn devuelve true se detiene
function forColliders(minX, maxX, minZ, maxZ, fn) {
    const stamp = ++gridStamp;
    for (const c of dynColliders) {
        if (c.on && c.maxX > minX && c.minX < maxX && c.maxZ > minZ && c.minZ < maxZ && fn(c)) return true;
    }
    const x0 = Math.floor(minX / GRID), x1 = Math.floor(maxX / GRID);
    const z0 = Math.floor(minZ / GRID), z1 = Math.floor(maxZ / GRID);
    for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
            const arr = gridCells.get(cellKey(ix, iz));
            if (!arr) continue;
            for (const c of arr) {
                if (c._s === stamp) continue;
                c._s = stamp;
                if (c.on && c.maxX > minX && c.minX < maxX && c.maxZ > minZ && c.minZ < maxZ && fn(c)) return true;
            }
        }
    }
    return false;
}

// maxY = altura para caminar, shootY = altura para balas, minY = desde dónde empieza
function addCollider(minX, maxX, minZ, maxZ, maxY, opts) {
    const o = opts || {};
    const c = {
        minX, maxX, minZ, maxZ, maxY,
        minY: o.minY !== undefined ? o.minY : 0,
        shootY: o.shootY !== undefined ? o.shootY : maxY,
        move: o.move !== false,
        shoot: o.shoot !== false,
        on: true,
        dynamic: !!o.dynamic
    };
    colliders.push(c);
    if (c.dynamic) dynColliders.push(c); else gridInsert(c);
    return c;
}

function removeCollider(c) {
    let i = colliders.indexOf(c);
    if (i >= 0) colliders.splice(i, 1);
    if (c.dynamic) {
        i = dynColliders.indexOf(c);
        if (i >= 0) dynColliders.splice(i, 1);
    } else if (c.cells) {
        for (const arr of c.cells) {
            const j = arr.indexOf(c);
            if (j >= 0) arr.splice(j, 1);
        }
    }
}

function nearCollider(x, z, r) {
    return forColliders(x - r, x + r, z - r, z + r, (c) => c.move);
}

// Devuelve el obstáculo que choca con un cilindro (x, z, desde y hasta y+h, radio r)
function hitsCollider(x, z, y, r, h, ignore) {
    let hit = null;
    forColliders(x - r, x + r, z - r, z + r, (c) => {
        if (!c.move || c === ignore || y >= c.maxY || y + h <= c.minY) return false;
        hit = c;
        return true;
    });
    return hit;
}

function collides(x, z, y) {
    return hitsCollider(x, z, y, playerRadius, PLAYER_H, null) !== null;
}

function pointBlocked(x, z, y) {
    return forColliders(x - 0.001, x + 0.001, z - 0.001, z + 0.001, (c) => c.move && y < c.maxY && y > c.minY);
}

function rayAABB(ox, oy, oz, dx, dy, dz, c) {
    let tmin = 0, tmax = Infinity, t1, t2, s;
    if (Math.abs(dx) < 1e-9) { if (ox < c.minX || ox > c.maxX) return null; }
    else {
        t1 = (c.minX - ox) / dx; t2 = (c.maxX - ox) / dx;
        if (t1 > t2) { s = t1; t1 = t2; t2 = s; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
    }
    if (Math.abs(dy) < 1e-9) { if (oy < c.minY || oy > c.shootY) return null; }
    else {
        t1 = (c.minY - oy) / dy; t2 = (c.shootY - oy) / dy;
        if (t1 > t2) { s = t1; t1 = t2; t2 = s; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
    }
    if (Math.abs(dz) < 1e-9) { if (oz < c.minZ || oz > c.maxZ) return null; }
    else {
        t1 = (c.minZ - oz) / dz; t2 = (c.maxZ - oz) / dz;
        if (t1 > t2) { s = t1; t1 = t2; t2 = s; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
    }
    return tmin > 1e-4 ? tmin : null;
}

function raySphere(o, d, cx, cy, cz, r) {
    const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz;
    const b = ox * d.x + oy * d.y + oz * d.z;
    const c = ox * ox + oy * oy + oz * oz - r * r;
    const disc = b * b - c;
    if (disc < 0) return null;
    const s = Math.sqrt(disc);
    let t = -b - s;
    if (t < 0) t = -b + s;
    return t >= 0 ? t : null;
}

// Distancia hasta la primera pared, auto o suelo en esa dirección
let lastRayCollider = null;
function wallDistance(o, d, max) {
    let tw = max;
    lastRayCollider = null;
    const ex = o.x + d.x * max, ez = o.z + d.z * max;
    forColliders(Math.min(o.x, ex), Math.max(o.x, ex), Math.min(o.z, ez), Math.max(o.z, ez), (c) => {
        if (!c.shoot) return false;
        const t = rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, c);
        if (t !== null && t < tw) { tw = t; lastRayCollider = c; }
        return false;
    });
    if (d.y < -1e-6) {
        const fy = o.y < -0.5 ? BASE_Y : 0;
        const tg = (fy - o.y) / d.y;
        if (tg > 0 && tg < tw) { tw = tg; lastRayCollider = null; }
    }
    return tw;
}

const _sv = new THREE.Vector3();
function segmentClear(a, b) {
    _sv.subVectors(b, a);
    const len = _sv.length();
    if (len < 0.01) return true;
    _sv.divideScalar(len);
    return wallDistance(a, _sv, len) >= len - 0.3;
}

// Altura del suelo en un punto: la calle, un piso, una rampa o el sótano
function floorHeight(x, z, y) {
    let best = -Infinity;
    let inHole = false;
    for (const h of groundHoles) {
        if (x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ) { inHole = true; break; }
    }
    if (!inHole && 0 <= y + 0.75) best = 0;
    for (const p of platforms) {
        if (x < p.minX || x > p.maxX || z < p.minZ || z > p.maxZ) continue;
        let top = p.y0;
        if (p.axis) {
            const c = p.axis === "x" ? x : z;
            const t = THREE.MathUtils.clamp((c - p.from) / (p.to - p.from), 0, 1);
            top = p.y0 + (p.y1 - p.y0) * t;
        }
        if (top <= y + 0.75 && top > best) best = top;
    }
    return best === -Infinity ? 0 : best;
}

function inFootprint(x, z, r) {
    for (const f of footprints) {
        if (x + r > f.minX && x - r < f.maxX && z + r > f.minZ && z - r < f.maxZ) return true;
    }
    return false;
}

function overlapsFootprint(minX, maxX, minZ, maxZ) {
    for (const f of footprints) {
        if (maxX > f.minX && minX < f.maxX && maxZ > f.minZ && minZ < f.maxZ) return true;
    }
    return false;
}

// Plano con un agujero (para ver la escalera del sótano desde arriba)
function planeWithHole(w, d, cx, cz, hole, material, y) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -d / 2);
    shape.lineTo(w / 2, -d / 2);
    shape.lineTo(w / 2, d / 2);
    shape.lineTo(-w / 2, d / 2);
    shape.lineTo(-w / 2, -d / 2);
    if (hole) {
        const hp = new THREE.Path();
        const x0 = hole.minX - cx, x1 = hole.maxX - cx;
        const y0 = -(hole.maxZ - cz), y1 = -(hole.minZ - cz);
        hp.moveTo(x0, y0);
        hp.lineTo(x0, y1);
        hp.lineTo(x1, y1);
        hp.lineTo(x1, y0);
        hp.lineTo(x0, y0);
        shape.holes.push(hp);
    }
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    scene.add(mesh);
    return mesh;
}

// =====================================================================
// GRÁFICOS: piezas unidas en una sola malla (más rápido) y texturas
// dibujadas con código (no hace falta descargar imágenes)
// =====================================================================
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const UNIT_SPH = new THREE.SphereGeometry(1, 18, 14);
const SMALL_SPH = new THREE.SphereGeometry(1, 8, 6);
const UP = new THREE.Vector3(0, 1, 0);
const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const vcPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45 });

let sun = null, hemi = null, fxLight = null, sky = null;
let vmScene = null, vmCamera = null, vmLight = null;
let quality = 1, fpsTime = 0, fpsFrames = 0, autoQualityDone = false;
const vmSway = { x: 0, y: 0 };
let adsT = 0, crossSpread = 0;
const decals = [];

const tintOf = (color, k) => new THREE.Color(0xffffff).lerp(new THREE.Color(color), k);

// Una pieza: geometría + color + posición + rotación + escala
const _pe = new THREE.Euler(), _pq = new THREE.Quaternion(), _pv = new THREE.Vector3(), _ps = new THREE.Vector3();
function P(geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    _pe.set(rx || 0, ry || 0, rz || 0);
    _pq.setFromEuler(_pe);
    _pv.set(x || 0, y || 0, z || 0);
    const s = sx === undefined ? 1 : sx;
    _ps.set(s, sy === undefined ? s : sy, sz === undefined ? s : sz);
    return { geo, color, m: new THREE.Matrix4().compose(_pv, _pq, _ps) };
}

const nonIndexedCache = new Map();
function nonIndexed(geo) {
    let g = nonIndexedCache.get(geo);
    if (!g) {
        g = geo.index ? geo.toNonIndexed() : geo;
        nonIndexedCache.set(geo, g);
    }
    return g;
}

// Une muchas piezas de colores en una sola geometría con colores por vértice
const _mv = new THREE.Vector3(), _mn = new THREE.Matrix3(), _mc = new THREE.Color();
function mergeParts(parts) {
    let total = 0;
    for (const p of parts) total += nonIndexed(p.geo).attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
    let o = 0;
    for (const p of parts) {
        const g = nonIndexed(p.geo);
        const pa = g.attributes.position, na = g.attributes.normal;
        _mn.getNormalMatrix(p.m);
        _mc.set(p.color);
        for (let i = 0; i < pa.count; i++) {
            const k = (o + i) * 3;
            _mv.fromBufferAttribute(pa, i).applyMatrix4(p.m);
            pos[k] = _mv.x; pos[k + 1] = _mv.y; pos[k + 2] = _mv.z;
            _mv.fromBufferAttribute(na, i).applyMatrix3(_mn).normalize();
            nor[k] = _mv.x; nor[k + 1] = _mv.y; nor[k + 2] = _mv.z;
            col[k] = _mc.r; col[k + 1] = _mc.g; col[k + 2] = _mc.b;
        }
        o += pa.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    out.setAttribute("color", new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
}

// ---------- TEXTURAS ----------
function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
}

function speckle(g, W, H, n, alpha, R) {
    for (let i = 0; i < n; i++) {
        g.fillStyle = (R() < 0.5 ? "rgba(0,0,0," : "rgba(255,255,255,") + (R() * alpha).toFixed(3) + ")";
        g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2);
    }
}

function glassFill(g, x, y, w, h, dark) {
    const gr = g.createLinearGradient(x, y, x + w * 0.5, y + h);
    gr.addColorStop(0, dark ? "#8fb3c7" : "#d6edf8");
    gr.addColorStop(0.5, dark ? "#46708a" : "#86afc6");
    gr.addColorStop(1, dark ? "#223a4a" : "#41657b");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,.16)";
    g.fillRect(x + w * 0.12, y, w * 0.14, h);
    g.fillStyle = "rgba(255,255,255,.08)";
    g.fillRect(x + w * 0.34, y, w * 0.06, h);
}

// Fachadas: 4 x 4 ventanas por textura (12 m de ancho x 14 m de alto)
const FACADE_TEX = [];
// Dibuja una fachada en 3 versiones: color, relieve (alto/bajo) y brillo/metal.
// Así las ventanas se ven hundidas y reflejan el cielo, y las paredes se ven mate.
function drawFacade(g, style, mode, S) {
    const R = mulberry32(100 + style * 17);
    const B = S / 4;                      // tamaño de cada ventana-bahía en píxeles
    const k = B / 256;                    // las medidas de abajo están pensadas para bahías de 256 px
    // tipos de superficie: [color, alto (0-255), rugosidad, metal]
    const WALLS = ["#ece4d6", "#c7d0d6", "#a9553f", "#cfccc4", "#23272e", "#9aa1a6", "#f1f0ec"];
    const paint = (kind, colorStyle) => {
        if (mode === "color") return colorStyle;
        const t = { wall: [205, 225, 0], frame: [232, 150, 0], glass: [95, 18, 170], sill: [255, 175, 0], deep: [70, 235, 0],
            mortar: [170, 245, 0], metal: [225, 90, 200], fin: [255, 120, 160], grill: [150, 200, 120] }[kind];
        if (mode === "height") return "rgb(" + t[0] + "," + t[0] + "," + t[0] + ")";
        return "rgb(0," + t[1] + "," + t[2] + ")";
    };
    const rect = (kind, col, x, y, w, h) => { g.fillStyle = paint(kind, col); g.fillRect(x, y, w, h); };
    const glass = (x, y, w, h, dark, rr) => {
        if (mode === "color") {
            const gr = g.createLinearGradient(x, y, x + w * 0.3, y + h);
            const lit = rr < 0.18, warm = rr < 0.32 && !lit;
            gr.addColorStop(0, dark ? "#506b7c" : "#7f9eb0");
            gr.addColorStop(0.55, dark ? "#2a3c49" : "#4e6b7c");
            gr.addColorStop(1, dark ? "#16222b" : "#2c4250");
            g.fillStyle = gr;
            g.fillRect(x, y, w, h);
            if (lit) { g.fillStyle = "rgba(255,232,170,.35)"; g.fillRect(x, y, w, h); }
            if (warm) {   // se ve algo del interior
                g.fillStyle = "rgba(240,230,210,.28)";
                g.fillRect(x, y, w, h * 0.12);
                g.fillStyle = "rgba(60,40,30,.35)";
                g.fillRect(x + w * 0.1, y + h * 0.62, w * 0.35, h * 0.38);
            }
            g.fillStyle = "rgba(255,255,255,.10)";
            g.beginPath();
            g.moveTo(x + w * 0.15, y); g.lineTo(x + w * 0.38, y); g.lineTo(x + w * 0.12, y + h); g.lineTo(x - w * 0.1 + w * 0.1, y + h);
            g.closePath(); g.fill();
        } else rect("glass", null, x, y, w, h);
    };
    rect("wall", WALLS[style], 0, 0, S, S);
    if (mode === "color") {
        for (let i = 0; i < 5000; i++) {
            g.fillStyle = (R() < 0.5 ? "rgba(0,0,0," : "rgba(255,255,255,") + (R() * 0.05).toFixed(3) + ")";
            g.fillRect(R() * S, R() * S, 1 + R() * 3 * k, 1 + R() * 3 * k);
        }
        // manchas de lluvia bajo las ventanas
        for (let i = 0; i < 30; i++) {
            const gx = R() * S, gy = R() * S;
            const gr = g.createLinearGradient(0, gy, 0, gy + 60 * k);
            gr.addColorStop(0, "rgba(0,0,0,.06)"); gr.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = gr; g.fillRect(gx, gy, 10 * k, 60 * k);
        }
    } else for (let i = 0; i < 2500; i++) { g.fillStyle = paint("wall"); g.globalAlpha = 0.3; g.fillRect(R() * S, R() * S, 2 * k, 2 * k); g.globalAlpha = 1; }
    if (style === 2) {   // ladrillos
        for (let y = 0; y < S; y += 8 * k) {
            rect("mortar", "rgba(225,215,200,.55)", 0, y, S, 1.4 * k);
            for (let x = (Math.round(y / (8 * k)) % 2 ? 0 : 8 * k); x < S; x += 16 * k) rect("mortar", "rgba(225,215,200,.55)", x, y, 1.4 * k, 8 * k);
        }
        if (mode === "color") for (let i = 0; i < 500; i++) {
            g.fillStyle = "rgba(" + (R() < 0.5 ? "80,25,15" : "205,120,90") + "," + (R() * 0.25).toFixed(2) + ")";
            g.fillRect(Math.floor(R() * 64) * 16 * k, Math.floor(R() * 128) * 8 * k + k, 15 * k, 7 * k);
        }
    }
    if (style === 5) {   // lámina corrugada
        for (let x = 0; x < S; x += 10 * k) {
            rect("frame", "rgba(255,255,255,.13)", x, 0, 4 * k, S);
            rect("deep", "rgba(0,0,0,.13)", x + 5 * k, 0, 3 * k, S);
        }
        if (mode === "color") for (let i = 0; i < 50; i++) {
            g.fillStyle = "rgba(120,70,30," + (R() * 0.16).toFixed(2) + ")";
            g.fillRect(R() * S, R() * S, 6 * k + R() * 20 * k, 30 * k + R() * 90 * k);
        }
    }
    for (let fy = 0; fy < 4; fy++) {
        for (let fx = 0; fx < 4; fx++) {
            const x0 = fx * B, y0 = fy * B, rr = R();
            if (style === 1) {          // vidrio de oficinas con antepechos
                rect("metal", "#8f9ba3", x0, y0, B, B);
                glass(x0 + 4 * k, y0 + 26 * k, B - 8 * k, B - 34 * k, true, rr);
                rect("frame", "#b5c0c7", x0, y0 + 20 * k, B, 6 * k);
                rect("frame", "#7e8a92", x0 + B / 2 - 2 * k, y0 + 26 * k, 4 * k, B - 34 * k);
            } else if (style === 4) {   // vidrio oscuro con aletas doradas
                glass(x0, y0 + 8 * k, B, B - 8 * k, true, rr * 1.5);
                rect("fin", "#b89a5e", x0, y0, B, 8 * k);
                rect("fin", "#b89a5e", x0, y0, 7 * k, B);
                rect("fin", "#a68a52", x0 + B / 2 - 3 * k, y0, 6 * k, B);
            } else if (style === 5) {
                if (fy === 0) {
                    rect("frame", "#6f777d", x0 + 14 * k, y0 + 44 * k, B - 28 * k, 40 * k);
                    glass(x0 + 18 * k, y0 + 48 * k, B - 36 * k, 32 * k, true, 1);
                    for (let m = 1; m < 4; m++) rect("frame", "#6f777d", x0 + 18 * k + m * (B - 36 * k) / 4, y0 + 48 * k, 3 * k, 32 * k);
                }
            } else if (style === 6) {   // torre blanca moderna con ventanas verticales
                for (let i = 0; i < 3; i++) {
                    const wx = x0 + B * (0.1 + i * 0.3), ww = B * 0.2;
                    rect("deep", "#c8c8c4", wx - 3 * k, y0 + 10 * k, ww + 6 * k, B - 16 * k);
                    glass(wx, y0 + 12 * k, ww, B - 20 * k, true, R());
                }
            } else if (style === 3) {   // concreto con ventanas corridas
                rect("deep", "#9d9a93", x0, y0 + 70 * k, B, 118 * k);
                glass(x0, y0 + 74 * k, B, 110 * k, false, rr);
                for (let m = 0; m < 4; m++) rect("frame", "#b6b3ab", x0 + m * B / 4, y0 + 74 * k, 5 * k, 110 * k);
                rect("sill", "#dedbd3", x0, y0 + 186 * k, B, 12 * k);
            } else {                     // ventana con marco blanco (departamentos y ladrillo)
                const wx = x0 + 60 * k, wy = y0 + 50 * k, ww = 136 * k, wh = 146 * k;
                rect("deep", "rgba(0,0,0,.25)", wx - 12 * k, wy - 12 * k, ww + 24 * k, wh + 24 * k);
                rect("frame", "#f6f5f0", wx - 10 * k, wy - 10 * k, ww + 20 * k, wh + 20 * k);
                glass(wx, wy, ww, wh, false, rr);
                if (mode === "color") {
                    const r2 = R();
                    if (r2 < 0.32) {
                        g.fillStyle = ["#c94f4f", "#e0c36a", "#6f9bd1", "#7ab07a", "#d98c4a", "#f2efe6"][Math.floor(R() * 6)];
                        g.fillRect(wx, wy, ww * 0.26, wh);
                        g.fillRect(wx + ww * 0.74, wy, ww * 0.26, wh);
                    } else if (r2 < 0.5) {
                        g.fillStyle = "rgba(236,236,230,.78)";
                        for (let b = 0; b < wh * 0.55; b += 8 * k) g.fillRect(wx, wy + b, ww, 5 * k);
                    }
                }
                rect("frame", "#f6f5f0", wx + ww / 2 - 4 * k, wy, 8 * k, wh);
                rect("frame", "#f6f5f0", wx, wy + wh * 0.4, ww, 6 * k);
                rect("sill", "#dedbd2", wx - 18 * k, wy + wh + 10 * k, ww + 36 * k, 12 * k);
                if (style === 2) rect("sill", "#d9d3c5", wx - 14 * k, wy - 24 * k, ww + 28 * k, 12 * k);
                if (style === 0 && R() < 0.3) {   // barandal de balcón
                    for (let b = 0; b <= ww + 44 * k; b += 14 * k) rect("grill", "#3a3d42", wx - 22 * k + b, wy + wh - 40 * k, 3 * k, 52 * k);
                    rect("grill", "#3a3d42", wx - 22 * k, wy + wh - 40 * k, ww + 44 * k, 5 * k);
                    rect("grill", "#3a3d42", wx - 22 * k, wy + wh + 8 * k, ww + 44 * k, 5 * k);
                }
            }
        }
    }
}

// Convierte un mapa de alturas en un mapa de normales (relieve)
function heightToNormal(src, S, strength) {
    const sg = src.getContext("2d");
    const d = sg.getImageData(0, 0, S, S).data;
    const out = document.createElement("canvas");
    out.width = out.height = S;
    const og = out.getContext("2d");
    const img = og.createImageData(S, S);
    const o = img.data;
    const h = (x, y) => d[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
    for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
            const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
            const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
            const l = Math.sqrt(dx * dx + dy * dy + 1);
            const i = (y * S + x) * 4;
            o[i] = (-dx / l * 0.5 + 0.5) * 255;
            o[i + 1] = (dy / l * 0.5 + 0.5) * 255;
            o[i + 2] = (1 / l * 0.5 + 0.5) * 255;
            o[i + 3] = 255;
        }
    }
    og.putImageData(img, 0, 0);
    return out;
}

function facadeMaps(style) {
    if (FACADE_TEX[style]) return FACADE_TEX[style];
    const S = 512;
    const mk = (mode) => {
        const c = document.createElement("canvas");
        c.width = c.height = S;
        drawFacade(c.getContext("2d"), style, mode, S);
        return c;
    };
    const wrap = (c, srgb) => {
        const t = new THREE.CanvasTexture(c);
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        return t;
    };
    let normal = null;
    try { normal = wrap(heightToNormal(mk("height"), S, 3.5), false); } catch (e) { normal = null; }
    FACADE_TEX[style] = { map: wrap(mk("color"), true), normal, rm: wrap(mk("rm"), false) };
    return FACADE_TEX[style];
}
function facadeTexture(style) { return facadeMaps(style).map; }

// Anuncios espectaculares en las azoteas
const ADS = [
    ["COLA FRESCA", "¡Destapa la felicidad!", "#c62828", "#ffffff"],
    ["MOVIL X", "El teléfono más rápido", "#1a237e", "#80d8ff"],
    ["TACOS DON PEPE", "Abierto 24 horas", "#f9a825", "#3e2723"],
    ["AEROLINEAS SOL", "Vuela a la playa", "#00838f", "#ffffff"],
    ["CASINO ROYAL", "La suerte te espera", "#212121", "#ffd54f"],
    ["BANCO CENTRAL", "Tu dinero, seguro", "#2e7d32", "#ffffff"],
    ["RAYO MOTORS", "Deportivos desde $32,000", "#d84315", "#ffffff"]
];
const adMats = new Map();
function adMaterial(i) {
    let m = adMats.get(i);
    if (!m) {
        const a = ADS[i % ADS.length];
        const tex = canvasTex(512, 192, (g) => {
            g.fillStyle = a[2];
            g.fillRect(0, 0, 512, 192);
            g.fillStyle = "rgba(255,255,255,.08)";
            g.beginPath(); g.arc(430, 40, 140, 0, Math.PI * 2); g.fill();
            g.fillStyle = a[3];
            g.textAlign = "center";
            g.font = "bold 64px Arial";
            g.fillText(a[0], 256, 92, 480);
            g.font = "28px Arial";
            g.fillText(a[1], 256, 148, 480);
            g.strokeStyle = "#ffffff";
            g.lineWidth = 8;
            g.strokeRect(4, 4, 504, 184);
        });
        tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
        m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 });
        adMats.set(i, m);
    }
    return m;
}

let storefrontTex = null;
function storefrontTexture() {
    if (storefrontTex) return storefrontTex;
    const R = mulberry32(77);
    storefrontTex = canvasTex(256, 180, (g) => {
        g.fillStyle = "#3a3e44";
        g.fillRect(0, 0, 256, 180);
        glassFill(g, 8, 34, 240, 122, true);
        for (let i = 0; i < 14; i++) {
            g.fillStyle = ["#d84e4e", "#e5c44d", "#4185d8", "#42a477", "#f0f0f0", "#9c69c9"][Math.floor(R() * 6)];
            g.globalAlpha = 0.55;
            g.fillRect(14 + R() * 220, 100 + R() * 40, 8 + R() * 18, 10 + R() * 18);
        }
        g.globalAlpha = 1;
        g.fillStyle = "#2a2d31";
        g.fillRect(0, 156, 256, 24);
        g.fillStyle = "#8b9096";
        g.fillRect(0, 28, 256, 6);
        g.fillRect(0, 34, 8, 122);
        g.fillRect(124, 34, 8, 122);
        g.fillRect(248, 34, 8, 122);
        speckle(g, 256, 30, 200, 0.12, R);
    });
    return storefrontTex;
}

function roadTexture(vertical) {
    const R = mulberry32(vertical ? 5 : 6);
    return canvasTex(vertical ? 64 : 256, vertical ? 256 : 64, (g, W, H) => {
        g.fillStyle = "#56595e";
        g.fillRect(0, 0, W, H);
        speckle(g, W, H, 2600, 0.12, R);
        for (let i = 0; i < 6; i++) {
            g.fillStyle = "rgba(20,20,22,.25)";
            if (vertical) g.fillRect(R() * W, R() * H, 6 + R() * 14, 10 + R() * 30);
            else g.fillRect(R() * W, R() * H, 10 + R() * 30, 6 + R() * 14);
        }
        g.fillStyle = "rgba(235,235,230,.85)";
        if (vertical) { g.fillRect(4, 0, 2, H); g.fillRect(W - 6, 0, 2, H); }
        else { g.fillRect(0, 4, W, 2); g.fillRect(0, H - 6, W, 2); }
    });
}

let asphaltTex = null;
function asphaltTexture() {
    if (!asphaltTex) {
        const R = mulberry32(9);
        asphaltTex = canvasTex(128, 128, (g) => {
            g.fillStyle = "#56595e";
            g.fillRect(0, 0, 128, 128);
            speckle(g, 128, 128, 1500, 0.12, R);
        });
    }
    return asphaltTex;
}

let sidewalkTex = null;
function sidewalkTexture() {
    if (!sidewalkTex) {
        const R = mulberry32(11);
        sidewalkTex = canvasTex(128, 128, (g) => {
            g.fillStyle = "#bdbcb5";
            g.fillRect(0, 0, 128, 128);
            speckle(g, 128, 128, 1400, 0.1, R);
            g.fillStyle = "rgba(0,0,0,.22)";
            g.fillRect(0, 0, 128, 2);
            g.fillRect(0, 0, 2, 128);
            g.fillStyle = "rgba(0,0,0,.08)";
            g.fillRect(0, 64, 128, 1);
            g.fillRect(64, 0, 1, 128);
        });
    }
    return sidewalkTex;
}

let grassTex = null;
function grassTexture() {
    if (!grassTex) {
        const R = mulberry32(13);
        grassTex = canvasTex(128, 128, (g) => {
            g.fillStyle = "#5e8a4a";
            g.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 2500; i++) {
                const v = Math.floor(R() * 40);
                g.fillStyle = "rgb(" + (70 + v) + "," + (110 + v) + "," + (50 + v / 2) + ")";
                g.fillRect(R() * 128, R() * 128, 1, 2 + R() * 3);
            }
        });
    }
    return grassTex;
}

function texMat(tex, rx, ry, extra) {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.92 }, extra || {}));
}

function radialTexture(stops, size) {
    return canvasTex(size || 64, size || 64, (g, W) => {
        const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
        for (const s of stops) gr.addColorStop(s[0], s[1]);
        g.fillStyle = gr;
        g.fillRect(0, 0, W, W);
    });
}

let holeTex = null, flashTex = null, smokeTex = null;
const holeTexture = () => holeTex || (holeTex = radialTexture([[0, "rgba(10,10,10,1)"], [0.35, "rgba(25,25,25,.95)"], [0.55, "rgba(60,60,60,.5)"], [1, "rgba(60,60,60,0)"]]));
const smokeTexture = () => smokeTex || (smokeTex = radialTexture([[0, "rgba(255,255,255,.9)"], [0.5, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]));
function flashTexture() {
    if (!flashTex) {
        flashTex = canvasTex(128, 128, (g) => {
            const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
            gr.addColorStop(0, "rgba(255,255,230,1)");
            gr.addColorStop(0.25, "rgba(255,210,90,.95)");
            gr.addColorStop(0.6, "rgba(255,120,20,.35)");
            gr.addColorStop(1, "rgba(255,80,0,0)");
            g.fillStyle = gr;
            g.beginPath();
            for (let i = 0; i < 16; i++) {
                const a = i / 16 * Math.PI * 2, r = i % 2 ? 22 : 64;
                g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
            }
            g.closePath();
            g.fill();
        });
    }
    return flashTex;
}

// ---------- CIELO, SOL Y NUBES ----------
const SUN_DIR = new THREE.Vector3(75, 72, 30).normalize();

function makeSkyMesh() {
    const m = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
            top: { value: new THREE.Color(0x3f7fbf) },
            mid: { value: new THREE.Color(0xe2d4ad) },
            bottom: { value: new THREE.Color(0xcdb98f) },
            sunDir: { value: SUN_DIR }
        },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: [
            "uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunDir; varying vec3 vDir;",
            "void main(){",
            "  vec3 d = normalize(vDir); float h = d.y;",
            "  vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.42)) : mix(mid, bottom, min(1.0, -h * 4.0));",
            "  float s = max(dot(d, sunDir), 0.0);",
            "  c += vec3(1.0, 0.82, 0.55) * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.08);",
            "  c = mix(c, vec3(0.86, 0.78, 0.6), (1.0 - smoothstep(0.0, 0.22, abs(h))) * 0.35);",
            "  gl_FragColor = vec4(c, 1.0);",
            "  #include <tonemapping_fragment>",
            "  #include <colorspace_fragment>",
            "}"
        ].join("\n")
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 16), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return mesh;
}

function createSkyAndLights() {
    sky = makeSkyMesh();
    scene.add(sky);

    // nubes
    const cloudMat = new THREE.SpriteMaterial({ map: smokeTexture(), color: 0xfff1dc, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
    const R = mulberry32(31);
    for (let i = 0; i < 26; i++) {
        const a = R() * Math.PI * 2, r = 220 + R() * 230;
        for (let j = 0; j < 4; j++) {
            const s = new THREE.Sprite(cloudMat);
            const sz = 50 + R() * 50;
            s.scale.set(sz * 1.8, sz * 0.7, 1);
            s.position.set(Math.cos(a) * r + (R() - 0.5) * 60, 150 + R() * 60 + j * 4, Math.sin(a) * r + (R() - 0.5) * 60);
            s.userData.cloud = true;
            scene.add(s);
        }
    }

    hemi = new THREE.HemisphereLight(0xc9d7e6, 0x8a7350, 1.0);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffd8a3, 3.1);
    sun.position.copy(SUN_DIR).multiplyScalar(150);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95; sc.near = 10; sc.far = 400;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.06;
    scene.add(sun);
    scene.add(sun.target);
    fxLight = new THREE.PointLight(0xffb060, 0, 30, 2);
    scene.add(fxLight);

    // reflejos del cielo en metales y vidrios
    try {
        const pm = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.add(makeSkyMesh());
        scene.environment = pm.fromScene(envScene, 0.04, 0.1, 1000).texture;
        scene.environmentIntensity = 0.5;
        pm.dispose();
    } catch (e) { /* sin reflejos */ }
}

// Sombras: activarlas en todo lo que se creó
function applyShadows(root) {
    root.traverse((o) => {
        if (!o.isMesh || o.userData.cloud) return;
        const flat = o.geometry && (o.geometry.type === "PlaneGeometry" || o.geometry.type === "ShapeGeometry");
        const transparent = o.material && o.material.transparent;
        o.receiveShadow = true;
        o.castShadow = !flat && !transparent;
    });
}

const QUALITY_NAMES = ["BAJOS (rápido, sin sombras ni efectos)", "MEDIOS (sombras + luz dorada)", "ALTOS (todo: sombras de contacto y más detalle)"];
function setQuality(q, silent) {
    quality = q;
    if (sun) {
        sun.castShadow = q >= 1;
        const size = q >= 2 ? 2048 : 1024;
        if (sun.shadow.mapSize.x !== size) {
            sun.shadow.mapSize.set(size, size);
            if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        }
    }
    renderer.setPixelRatio(q >= 2 ? Math.min(window.devicePixelRatio, 1.5) : 1);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (!silent) toast("Gráficos: " + QUALITY_NAMES[q] + " · G para cambiar", 3);
}

// ---------- EFECTOS DE DISPARO ----------
const decalGeo = new THREE.PlaneGeometry(0.16, 0.16);
let decalMat = null;
function addDecal(p, n) {
    if (!decalMat) decalMat = new THREE.MeshBasicMaterial({ map: holeTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const m = new THREE.Mesh(decalGeo, decalMat);
    m.position.set(p.x + n[0] * 0.012, p.y + n[1] * 0.012, p.z + n[2] * 0.012);
    m.lookAt(m.position.x + n[0], m.position.y + n[1], m.position.z + n[2]);
    m.rotateZ(Math.random() * 6.28);
    scene.add(m);
    decals.push(m);
    if (decals.length > 60) scene.remove(decals.shift());
}

function hitNormal(c, p) {
    if (!c) return [0, 1, 0];
    const cand = [
        [Math.abs(p.x - c.minX), -1, 0, 0], [Math.abs(p.x - c.maxX), 1, 0, 0],
        [Math.abs(p.z - c.minZ), 0, 0, -1], [Math.abs(p.z - c.maxZ), 0, 0, 1],
        [Math.abs(p.y - c.shootY), 0, 1, 0], [Math.abs(p.y - c.minY), 0, -1, 0]
    ];
    cand.sort((a, b) => a[0] - b[0]);
    return cand[0].slice(1);
}

const particleGeo = new THREE.SphereGeometry(1, 5, 4);
function burst(p, color, count, speed, size, life, gravityK) {
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(particleGeo, basic(color));
        m.position.copy(p);
        m.scale.setScalar(size * rnd(0.6, 1.2));
        const vel = v3(rnd(-1, 1), rnd(0.2, 1.2), rnd(-1, 1)).multiplyScalar(speed);
        scene.add(m);
        effects.push({
            obj: m, t: 0, life: life * rnd(0.7, 1.2),
            update: (e, dt) => {
                vel.y -= 9.8 * gravityK * dt;
                e.obj.position.addScaledVector(vel, dt);
                e.obj.scale.multiplyScalar(Math.max(0, 1 - dt * 2.5));
            }
        });
    }
}

function smokePuff(p, color, size, life, rise) {
    const mt = new THREE.SpriteMaterial({ map: smokeTexture(), color, transparent: true, opacity: 0.7, depthWrite: false });
    const s = new THREE.Sprite(mt);
    s.position.copy(p);
    s.scale.setScalar(size);
    scene.add(s);
    effects.push({
        obj: s, t: 0, life,
        update: (e, dt) => {
            const k = e.t / e.life;
            e.obj.position.y += rise * dt;
            e.obj.scale.setScalar(size * (1 + k * 2.2));
            mt.opacity = 0.7 * (1 - k);
        },
        dispose: () => mt.dispose()
    });
}

// ---------- TEXTURAS DE INTERIORES ----------
const interiorMats = new Map();
function interiorMat(name) {
    let m = interiorMats.get(name);
    if (m) return m;
    const R = mulberry32(name.length * 131 + name.charCodeAt(0));
    let tile = 1, opts = { roughness: 0.8 }, draw;
    if (name === "wood" || name === "woodLight" || name === "woodDark") {
        const base = { wood: [118, 74, 44], woodLight: [176, 128, 82], woodDark: [74, 44, 28] }[name];
        tile = 1.2; opts = { roughness: 0.55 };
        draw = (g, S) => {
            for (let y = 0; y < S; y++) {
                const v = Math.sin(y * 0.09 + Math.sin(y * 0.013) * 6) * 12 + (R() - 0.5) * 6;
                g.fillStyle = "rgb(" + (base[0] + v | 0) + "," + (base[1] + v * 0.7 | 0) + "," + (base[2] + v * 0.5 | 0) + ")";
                g.fillRect(0, y, S, 1);
            }
            for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, i * S / 4, S, 2); }
            for (let i = 0; i < 6; i++) {
                g.strokeStyle = "rgba(40,20,10,.35)";
                g.beginPath(); g.ellipse(R() * S, R() * S, 4 + R() * 6, 2 + R() * 3, 0, 0, Math.PI * 2); g.stroke();
            }
        };
    } else if (name === "marble" || name === "marbleDark") {
        const dark = name === "marbleDark";
        tile = 1.6; opts = { roughness: 0.12, metalness: 0.05 };
        draw = (g, S) => {
            g.fillStyle = dark ? "#1f2a26" : "#ece9e3";
            g.fillRect(0, 0, S, S);
            for (let i = 0; i < 14; i++) {
                g.strokeStyle = dark ? "rgba(210,200,170," + (0.15 + R() * 0.25) + ")" : "rgba(120,115,110," + (0.1 + R() * 0.25) + ")";
                g.lineWidth = 0.5 + R() * 2;
                g.beginPath();
                let x = R() * S, y = R() * S;
                g.moveTo(x, y);
                for (let s = 0; s < 8; s++) { x += (R() - 0.3) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); }
                g.stroke();
            }
            g.strokeStyle = dark ? "rgba(0,0,0,.6)" : "rgba(160,150,140,.6)";
            g.lineWidth = 2;
            g.strokeRect(0, 0, S, S);
        };
    } else if (name === "carpet") {
        tile = 1;
        draw = (g, S) => {
            g.fillStyle = "#5a1f24"; g.fillRect(0, 0, S, S);
            for (let i = 0; i < 6000; i++) { g.fillStyle = "rgba(" + (R() < 0.5 ? "0,0,0" : "160,80,70") + ",.15)"; g.fillRect(R() * S, R() * S, 1, 1); }
            g.strokeStyle = "rgba(214,175,90,.45)"; g.lineWidth = 3;
            g.strokeRect(S * 0.15, S * 0.15, S * 0.7, S * 0.7);
            g.beginPath(); g.arc(S / 2, S / 2, S * 0.18, 0, Math.PI * 2); g.stroke();
        };
    } else if (name === "tiles") {
        tile = 1.2; opts = { roughness: 0.3 };
        draw = (g, S) => {
            for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
                g.fillStyle = (x + y) % 2 ? "#d9dcdf" : "#c3c8cd";
                g.fillRect(x * S / 2, y * S / 2, S / 2, S / 2);
            }
            g.fillStyle = "rgba(0,0,0,.2)";
            g.fillRect(0, 0, S, 2); g.fillRect(0, S / 2, S, 2); g.fillRect(0, 0, 2, S); g.fillRect(S / 2, 0, 2, S);
            for (let i = 0; i < 800; i++) { g.fillStyle = "rgba(0,0,0,.04)"; g.fillRect(R() * S, R() * S, 2, 2); }
        };
    } else if (name === "concrete") {
        tile = 2;
        draw = (g, S) => {
            g.fillStyle = "#8e8d88"; g.fillRect(0, 0, S, S);
            for (let i = 0; i < 5000; i++) { g.fillStyle = "rgba(" + (R() < 0.5 ? "0,0,0" : "255,255,255") + "," + (R() * 0.08).toFixed(2) + ")"; g.fillRect(R() * S, R() * S, 2, 2); }
            g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, 0, S, 2); g.fillRect(0, 0, 2, S);
        };
    } else if (name === "deposit") {
        tile = 1; opts = { roughness: 0.35, metalness: 0.75 };
        draw = (g, S) => {
            g.fillStyle = "#8f9398"; g.fillRect(0, 0, S, S);
            for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) {
                const bx = x * S / 3 + 4, by = y * S / 4 + 4, bw = S / 3 - 8, bh = S / 4 - 8;
                g.fillStyle = "#a9adb2"; g.fillRect(bx, by, bw, bh);
                g.strokeStyle = "#5d6166"; g.lineWidth = 2; g.strokeRect(bx, by, bw, bh);
                g.fillStyle = "#d4af37"; g.fillRect(bx + bw / 2 - 6, by + bh / 2 - 3, 12, 6);
                g.fillStyle = "#222"; g.fillRect(bx + bw - 14, by + bh / 2 - 4, 6, 8);
            }
        };
    } else if (name === "products") {
        tile = 1; opts = { roughness: 0.6 };
        draw = (g, S) => {
            g.fillStyle = "#e8e8e6"; g.fillRect(0, 0, S, S);
            const cols = ["#d84e4e", "#e5c44d", "#4185d8", "#42a477", "#f0f0f0", "#e58b39", "#9c69c9", "#2e2e3a"];
            for (let row = 0; row < 3; row++) {
                const y0 = row * S / 3;
                g.fillStyle = "#6b6f75"; g.fillRect(0, y0 + S / 3 - 10, S, 10);
                let x = 2;
                while (x < S - 6) {
                    const w = 10 + R() * 18, h = S / 3 - 18 - R() * 30;
                    g.fillStyle = cols[Math.floor(R() * cols.length)];
                    g.fillRect(x, y0 + S / 3 - 10 - h, w, h);
                    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x + 2, y0 + S / 3 - 10 - h + h * 0.3, w - 4, h * 0.2);
                    x += w + 2;
                }
            }
        };
    } else if (name === "fridge") {
        tile = 1.2; opts = { roughness: 0.15, metalness: 0.3, emissive: 0x334455, emissiveIntensity: 0.4 };
        draw = (g, S) => {
            g.fillStyle = "#1e2a33"; g.fillRect(0, 0, S, S);
            for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
                const x = 8 + i * (S - 16) / 9, y = 10 + row * (S - 20) / 4;
                g.fillStyle = ["#d84e4e", "#4185d8", "#42a477", "#e5c44d", "#f0f0f0"][(i + row) % 5];
                g.fillRect(x + 3, y + 8, (S - 16) / 9 - 6, (S - 20) / 4 - 14);
            }
            g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(S * 0.1, 0, S * 0.12, S);
            g.strokeStyle = "#c9ccd1"; g.lineWidth = 8; g.strokeRect(0, 0, S, S);
        };
    } else if (name === "cash") {
        tile = 0.6; opts = { roughness: 0.75 };
        draw = (g, S) => {
            for (let y = 0; y < S; y += 6) { g.fillStyle = y % 12 ? "#6f9a5e" : "#5d8a4e"; g.fillRect(0, y, S, 6); }
            g.fillStyle = "#e9e2c8"; g.fillRect(S * 0.42, 0, S * 0.16, S);
            g.fillStyle = "#3b5a30"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("$", S / 2, S / 2 + 14);
        };
    } else if (name === "panel") {
        tile = 1.5; opts = { roughness: 0.6 };
        draw = (g, S) => {
            g.fillStyle = "#6b4426"; g.fillRect(0, 0, S, S);
            g.fillStyle = "#7d5230"; g.fillRect(12, 12, S / 2 - 24, S - 24); g.fillRect(S / 2 + 12, 12, S / 2 - 24, S - 24);
            g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3;
            g.strokeRect(12, 12, S / 2 - 24, S - 24); g.strokeRect(S / 2 + 12, 12, S / 2 - 24, S - 24);
        };
    }
    const tex = canvasTex(256, 256, (g) => draw(g, 256));
    m = new THREE.MeshStandardMaterial(Object.assign({ map: tex }, opts));
    m.userData.tile = tile;
    interiorMats.set(name, m);
    return m;
}

// Caja con textura repetida según su tamaño real (para muebles, pisos y muros)
function texBox(sx, sy, sz, material) {
    const t = (material && material.userData && material.userData.tile) || 0;
    return t ? facadeGeo(sx, sy, sz, t, t) : boxGeo(sx, sy, sz);
}

// ---------- MUEBLES (piezas unidas) ----------
function furnitureChair(px, py, pz, ry, color) {
    const c = color || 0x1f2024;
    const parts = [
        P(UNIT_BOX, c, 0, 0.5, 0, 0, 0, 0, 0.55, 0.1, 0.55),
        P(UNIT_BOX, c, 0, 0.9, 0.24, -0.12, 0, 0, 0.52, 0.65, 0.08),
        P(UNIT_CYL, 0x6d7075, 0, 0.27, 0, 0, 0, 0, 0.04, 0.45, 0.04),
        P(UNIT_BOX, 0x2a2b2f, 0, 0.05, 0, 0, 0, 0, 0.6, 0.05, 0.08),
        P(UNIT_BOX, 0x2a2b2f, 0, 0.05, 0, 0, Math.PI / 2, 0, 0.6, 0.05, 0.08),
        P(UNIT_BOX, c, -0.3, 0.68, 0, 0, 0, 0, 0.06, 0.06, 0.4),
        P(UNIT_BOX, c, 0.3, 0.68, 0, 0, 0, 0, 0.06, 0.06, 0.4)
    ];
    return placeMerged(parts, px, py, pz, ry);
}
function furnitureMonitor(px, py, pz, ry) {
    const parts = [
        P(UNIT_BOX, 0x111214, 0, 0.3, 0, 0, 0, 0, 0.62, 0.38, 0.04),
        P(UNIT_BOX, 0x4fa3d8, 0, 0.31, -0.022, 0, 0, 0, 0.56, 0.32, 0.005),
        P(UNIT_BOX, 0x1b1c1f, 0, 0.08, 0.04, 0, 0, 0, 0.06, 0.16, 0.04),
        P(UNIT_BOX, 0x1b1c1f, 0, 0.01, 0.04, 0, 0, 0, 0.24, 0.02, 0.16),
        P(UNIT_BOX, 0x2b2d31, 0, 0.01, -0.28, 0, 0, 0, 0.45, 0.02, 0.15)
    ];
    return placeMerged(parts, px, py, pz, ry);
}
function furniturePlant(px, py, pz, s) {
    s = s || 1;
    const parts = [
        P(UNIT_CYL, 0xd9d4c8, 0, 0.3 * s, 0, 0, 0, 0, 0.28 * s, 0.6 * s, 0.28 * s),
        P(UNIT_CYL, 0x3b2a1a, 0, 0.6 * s, 0, 0, 0, 0, 0.26 * s, 0.03, 0.26 * s)
    ];
    for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2;
        parts.push(P(SMALL_SPH, i % 2 ? 0x3d7a3a : 0x4f9a46, Math.cos(a) * 0.22 * s, (1.0 + (i % 3) * 0.25) * s, Math.sin(a) * 0.22 * s, 0, a, 0.6, 0.08 * s, 0.38 * s, 0.03 * s));
    }
    parts.push(P(SMALL_SPH, 0x4f9a46, 0, 1.45 * s, 0, 0, 0, 0, 0.18 * s, 0.4 * s, 0.18 * s));
    return placeMerged(parts, px, py, pz, 0);
}
function furnitureSofa(px, py, pz, ry, color) {
    const c = color || 0x3a2a22;
    const parts = [
        P(UNIT_BOX, c, 0, 0.3, 0, 0, 0, 0, 2.2, 0.4, 0.9),
        P(UNIT_BOX, c, 0, 0.75, 0.37, -0.1, 0, 0, 2.2, 0.6, 0.2),
        P(UNIT_BOX, c, -1.05, 0.55, 0, 0, 0, 0, 0.2, 0.4, 0.9),
        P(UNIT_BOX, c, 1.05, 0.55, 0, 0, 0, 0, 0.2, 0.4, 0.9),
        P(UNIT_BOX, shade(c, 1.2), -0.5, 0.55, -0.05, 0, 0, 0, 0.95, 0.12, 0.75),
        P(UNIT_BOX, shade(c, 1.2), 0.5, 0.55, -0.05, 0, 0, 0, 0.95, 0.12, 0.75)
    ];
    return placeMerged(parts, px, py, pz, ry);
}
function furnitureStanchion(px, py, pz, len, ry) {
    const parts = [];
    for (const s of [-1, 1]) {
        parts.push(P(UNIT_CYL, 0xd4af37, s * len / 2, 0.5, 0, 0, 0, 0, 0.04, 1.0, 0.04));
        parts.push(P(UNIT_CYL, 0xd4af37, s * len / 2, 0.02, 0, 0, 0, 0, 0.16, 0.04, 0.16));
        parts.push(P(SMALL_SPH, 0xd4af37, s * len / 2, 1.02, 0, 0, 0, 0, 0.06));
    }
    parts.push(P(UNIT_CYL, 0x8c1d1d, 0, 0.85, 0, 0, 0, Math.PI / 2, 0.025, len, 0.025));
    return placeMerged(parts, px, py, pz, ry);
}
function furnitureLamp(px, py, pz) {
    const parts = [
        P(UNIT_CYL, 0x2a2b2f, 0, -0.4, 0, 0, 0, 0, 0.02, 0.8, 0.02),
        P(UNIT_CYL, 0xd4af37, 0, -0.85, 0, 0, 0, 0, 0.45, 0.12, 0.45),
        P(UNIT_CYL, 0xfff4d6, 0, -0.92, 0, 0, 0, 0, 0.38, 0.03, 0.38)
    ];
    for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        parts.push(P(SMALL_SPH, 0xfff6e0, Math.cos(a) * 0.35, -0.98, Math.sin(a) * 0.35, 0, 0, 0, 0.06));
    }
    const m = placeMerged(parts, px, py, pz, 0);
    m.material = vcGlowMat;
    return m;
}
function furnitureShelfUnit(px, py, pz, len, ry) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(boxGeo(len, 1.7, 0.6), mat(0x6b6f75, { roughness: 0.5, metalness: 0.5 }));
    frame.position.y = 0.85;
    g.add(frame);
    for (const s of [-1, 1]) {
        const face = new THREE.Mesh(texBox(len - 0.1, 1.55, 0.02, interiorMat("products")), interiorMat("products"));
        face.position.set(0, 0.85, s * 0.31);
        g.add(face);
    }
    g.position.set(px, py, pz);
    g.rotation.y = ry || 0;
    return g;
}
const vcGlowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0xfff2d0, emissiveIntensity: 0.25 });
function placeMerged(parts, px, py, pz, ry) {
    const m = new THREE.Mesh(mergeParts(parts), vcMat);
    m.position.set(px, py, pz);
    m.rotation.y = ry || 0;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}

// =====================================================================
// POSTPROCESO estilo "Los Santos": luz dorada, brillo (bloom),
// sombras de contacto (AO), corrección de color, viñeta y grano
// Calidad: 0 = Baja (sin efectos) · 1 = Media · 2 = Alta (con AO)
// =====================================================================
let post = null;
const POST_VS = "varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";

function postRT(w, h, opts) {
    return new THREE.WebGLRenderTarget(w, h, Object.assign({
        type: THREE.HalfFloatType, depthBuffer: false,
        minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter
    }, opts || {}));
}

function postPass(fs, uniforms) {
    const mat = new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    const sc = new THREE.Scene();
    sc.add(mesh);
    return { mat, scene: sc, u: uniforms };
}

const BLUR_FS = [
    "uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;",
    "void main(){",
    "  vec3 c = texture2D(tex, vUv).rgb * 0.227027;",
    "  c += (texture2D(tex, vUv + dir * 1.3846153846).rgb + texture2D(tex, vUv - dir * 1.3846153846).rgb) * 0.3162162162;",
    "  c += (texture2D(tex, vUv + dir * 3.2307692308).rgb + texture2D(tex, vUv - dir * 3.2307692308).rgb) * 0.0702702703;",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"
].join("\n");

const BRIGHT_FS = [
    "uniform sampler2D tex; uniform float thr; uniform vec2 px; varying vec2 vUv;",
    "void main(){",
    // 4 muestras para que no parpadee al reducir
    "  vec3 c = texture2D(tex, vUv + px * vec2(-0.5, -0.5)).rgb + texture2D(tex, vUv + px * vec2(0.5, -0.5)).rgb",
    "         + texture2D(tex, vUv + px * vec2(-0.5, 0.5)).rgb + texture2D(tex, vUv + px * vec2(0.5, 0.5)).rgb;",
    "  c = min(c * 0.25, vec3(16.0));",
    "  float l = max(c.r, max(c.g, c.b));",
    "  float k = max(l - thr, 0.0); k = k * k / (k + 0.35);",
    "  gl_FragColor = vec4(c * (k / max(l, 1e-4)), 1.0);",
    "}"
].join("\n");

const COMPOSITE_FS = [
    "uniform sampler2D tMain; uniform sampler2D tBloomA; uniform sampler2D tBloomB; uniform sampler2D tDepth;",
    "uniform vec2 res; uniform float near; uniform float far; uniform float aoOn; uniform float bloomK; uniform float time; uniform float projScale;",
    "uniform vec3 warm; uniform float sat; uniform float contrast; uniform float vig;",
    "varying vec2 vUv;",
    "float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
    "void main(){",
    "  vec3 c = texture2D(tMain, vUv).rgb;",
    "  if (aoOn > 0.5) {",
    "    float d0 = lin(texture2D(tDepth, vUv).r);",
    "    if (d0 > 0.9 && d0 < 150.0) {",
    "      vec2 px = 1.0 / res;",
    // gradiente de 1/profundidad (es lineal en pantalla para superficies planas)
    "      float i0 = 1.0 / d0;",
    "      float il = 1.0 / lin(texture2D(tDepth, vUv - vec2(px.x, 0.0)).r), ir = 1.0 / lin(texture2D(tDepth, vUv + vec2(px.x, 0.0)).r);",
    "      float idn = 1.0 / lin(texture2D(tDepth, vUv - vec2(0.0, px.y)).r), iup = 1.0 / lin(texture2D(tDepth, vUv + vec2(0.0, px.y)).r);",
    "      float gx = abs(ir - i0) < abs(i0 - il) ? ir - i0 : i0 - il;",
    "      float gy = abs(iup - i0) < abs(i0 - idn) ? iup - i0 : i0 - idn;",
    "      float rad = clamp(0.75 * projScale / d0, 3.0, 56.0);",
    "      float a0 = hash(gl_FragCoord.xy) * 6.2831;",
    "      float occ = 0.0;",
    "      for (int i = 0; i < 12; i++) {",
    "        float fi = float(i);",
    "        float r = rad * (fi + 0.6) / 12.0;",
    "        float a = a0 + fi * 2.39996;",
    "        vec2 o = vec2(cos(a), sin(a)) * r;",
    "        float ds = lin(texture2D(tDepth, vUv + o * px).r);",
    "        float ie = max(i0 + gx * o.x + gy * o.y, 1e-4);",
    "        float diff = 1.0 / ie - ds;",
    "        occ += step(0.03 + d0 * 0.004, diff) * (1.0 - smoothstep(0.45, 1.5, diff));",
    "      }",
    "      float ao = 1.0 - occ / 12.0 * 0.9;",
    "      ao = mix(ao, 1.0, smoothstep(70.0, 150.0, d0));",
    "      c *= ao;",
    "    }",
    "  }",
    "  c += (texture2D(tBloomA, vUv).rgb * 0.55 + texture2D(tBloomB, vUv).rgb * 0.75) * bloomK;",
    "  c *= warm;",
    "  gl_FragColor = vec4(c, 1.0);",
    "  #include <tonemapping_fragment>",
    "  vec3 g = sqrt(max(gl_FragColor.rgb, 0.0));",
    "  float l = dot(g, vec3(0.299, 0.587, 0.114));",
    "  g = mix(vec3(l), g, sat);",
    "  g = (g - 0.5) * contrast + 0.5;",
    "  g += vec3(0.014, 0.006, -0.012) * (1.0 - l);",
    "  float v = length((vUv - 0.5) * vec2(1.0, 0.8));",
    "  g *= mix(1.0, 1.0 - vig, smoothstep(0.35, 0.85, v));",
    "  g += (hash(vUv * res + fract(time) * 97.0) - 0.5) * 0.022;",
    "  gl_FragColor.rgb = clamp(g, 0.0, 1.0) * clamp(g, 0.0, 1.0);",
    "  #include <colorspace_fragment>",
    "}"
].join("\n");

function initPost() {
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    blank.needsUpdate = true;
    post = {
        w: 0, h: 0, samples: -1,
        main: null, b1: null, b2: null, q1: null, q2: null,
        bright: postPass(BRIGHT_FS, { tex: { value: null }, thr: { value: 1.15 }, px: { value: new THREE.Vector2() } }),
        blur: postPass(BLUR_FS, { tex: { value: null }, dir: { value: new THREE.Vector2() } }),
        comp: postPass(COMPOSITE_FS, {
            tMain: { value: null }, tBloomA: { value: null }, tBloomB: { value: null }, tDepth: { value: blank },
            res: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 600 },
            aoOn: { value: 0 }, bloomK: { value: 0.32 }, time: { value: 0 }, projScale: { value: 500 },
            warm: { value: new THREE.Vector3(1.08, 1.0, 0.85) }, sat: { value: 0.97 }, contrast: { value: 1.12 }, vig: { value: 0.32 }
        }),
        cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    };
}

const _postSize = new THREE.Vector2();
function ensurePostSize() {
    renderer.getDrawingBufferSize(_postSize);
    const w = Math.max(2, _postSize.x | 0), h = Math.max(2, _postSize.y | 0);
    const samples = 4;
    if (post.w === w && post.h === h && post.samples === samples) return;
    for (const k of ["main", "b1", "b2", "q1", "q2"]) if (post[k]) post[k].dispose();
    post.w = w; post.h = h; post.samples = samples;
    const dt = new THREE.DepthTexture(w, h);
    dt.type = THREE.UnsignedIntType;
    post.main = postRT(w, h, { depthBuffer: true, depthTexture: dt, samples });
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    post.b1 = postRT(hw, hh); post.b2 = postRT(hw, hh);
    post.q1 = postRT(qw, qh); post.q2 = postRT(qw, qh);
}

function postDraw(pass, target) {
    renderer.setRenderTarget(target);
    renderer.render(pass.scene, post.cam);
}

function renderWithPost(withViewModel) {
    ensurePostSize();
    renderer.setRenderTarget(post.main);
    renderer.clear();
    renderer.render(scene, camera);
    if (withViewModel) {
        renderer.clearDepth();
        renderer.render(vmScene, vmCamera);
    }
    // brillo: recorte de lo más luminoso y dos niveles de desenfoque
    const br = post.bright, bl = post.blur;
    br.u.tex.value = post.main.texture;
    br.u.px.value.set(1 / post.w, 1 / post.h);
    postDraw(br, post.b1);
    bl.u.tex.value = post.b1.texture; bl.u.dir.value.set(1 / post.b1.width, 0); postDraw(bl, post.b2);
    bl.u.tex.value = post.b2.texture; bl.u.dir.value.set(0, 1 / post.b1.height); postDraw(bl, post.b1);
    bl.u.tex.value = post.b1.texture; bl.u.dir.value.set(2 / post.b1.width, 0); postDraw(bl, post.q1);
    bl.u.tex.value = post.q1.texture; bl.u.dir.value.set(0, 1.5 / post.q1.height); postDraw(bl, post.q2);
    // imagen final
    const u = post.comp.u;
    u.tMain.value = post.main.texture;
    u.tBloomA.value = post.b1.texture;
    u.tBloomB.value = post.q2.texture;
    u.tDepth.value = post.main.depthTexture;
    u.res.value.set(post.w, post.h);
    u.near.value = camera.near; u.far.value = camera.far;
    u.projScale.value = post.h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    u.aoOn.value = quality >= 2 ? 1 : 0;
    u.time.value = (u.time.value + 0.618) % 1000;
    postDraw(post.comp, null);
}
// =====================================================================
// PERSONAS: cuerpo humano con esqueleto (se anima moviendo huesos)
// Estilo urbano: ropa holgada, gorras, camisetas sin mangas, jeans anchos.
// Cada pieza lleva un "material" (piel, tela, mezclilla, pelo, cuero,
// brillo, cuadros, tejido) que el shader convierte en textura detallada.
// =====================================================================
const HUMAN_BONES = ["hips", "spine", "chest", "neck", "head",
    "shL", "upL", "foL", "haL", "shR", "upR", "foR", "haR",
    "thL", "shinL", "footL", "thR", "shinR", "footR"];
const BONE_DEF = {
    hips: [null, 0, 1.02, 0], spine: ["hips", 0, 0.16, 0], chest: ["spine", 0, 0.2, 0],
    neck: ["chest", 0, 0.32, 0], head: ["neck", 0, 0.1, 0],
    shL: ["chest", -0.17, 0.26, 0], upL: ["shL", -0.1, 0, 0], foL: ["upL", 0, -0.3, 0], haL: ["foL", 0, -0.27, 0],
    shR: ["chest", 0.17, 0.26, 0], upR: ["shR", 0.1, 0, 0], foR: ["upR", 0, -0.3, 0], haR: ["foR", 0, -0.27, 0],
    thL: ["hips", -0.105, -0.05, 0], shinL: ["thL", 0, -0.45, 0], footL: ["shinL", 0, -0.44, 0],
    thR: ["hips", 0.105, -0.05, 0], shinR: ["thR", 0, -0.45, 0], footR: ["shinR", 0, -0.44, 0]
};
const BONE_INDEX = {};
HUMAN_BONES.forEach((b, i) => { BONE_INDEX[b] = i; });

// tipos de material de cada pieza
const HM = { skin: 0, cloth: 1, denim: 2, hair: 3, leather: 4, gloss: 5, plaid: 6, knit: 7 };

// ---------- FORMAS DEL TORSO (torneadas) ----------
const TORSO_Y = [0.93, 0.96, 1.02, 1.1, 1.2, 1.32, 1.44, 1.54, 1.62, 1.68, 1.715, 1.725];
const TORSO_M = [0.0, 0.14, 0.165, 0.155, 0.15, 0.165, 0.178, 0.185, 0.172, 0.13, 0.06, 0.0];
const TORSO_F = [0.0, 0.15, 0.178, 0.152, 0.128, 0.138, 0.152, 0.158, 0.152, 0.118, 0.055, 0.0];
function torsoR(y, female) {
    const R = female ? TORSO_F : TORSO_M;
    if (y <= TORSO_Y[0]) return R[0];
    for (let i = 1; i < TORSO_Y.length; i++) {
        if (y <= TORSO_Y[i]) {
            const t = (y - TORSO_Y[i - 1]) / (TORSO_Y[i] - TORSO_Y[i - 1]);
            return R[i - 1] + (R[i] - R[i - 1]) * t;
        }
    }
    return 0;
}
function lathe(pts, seg) {
    return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg || 18);
}

const HG_CACHE = new Map();
function hgeo(key, make) {
    let g = HG_CACHE.get(key);
    if (!g) { g = make(); HG_CACHE.set(key, g); }
    return g;
}
// cuerpo (piel)
function bodyGeo(female) {
    return hgeo("body" + female, () => lathe(TORSO_Y.map((y, i) => [(female ? TORSO_F : TORSO_M)[i], y])));
}
// ropa del torso: holgada (por fuera del pantalón), ajustada o sin mangas
function shellGeo(kind, female) {
    return hgeo("shell" + kind + female, () => {
        const pts = [];
        if (kind === "baggy") {
            for (const y of [0.88, 0.92, 1.0, 1.1, 1.2, 1.32, 1.44, 1.54, 1.62, 1.67, 1.7]) {
                let r = torsoR(y, female) + 0.032;
                if (y < 1.32) r = Math.max(r, female ? 0.18 : 0.198);
                pts.push([r, y]);
            }
            pts.push([0.088, 1.718]);
        } else if (kind === "tank") {
            for (const y of [0.99, 1.04, 1.12, 1.2, 1.32, 1.44, 1.52, 1.565]) pts.push([torsoR(y, female) + 0.01, y]);
        } else {
            for (const y of [0.97, 1.02, 1.1, 1.2, 1.32, 1.44, 1.54, 1.62, 1.67, 1.7]) pts.push([torsoR(y, female) + 0.014, y]);
            pts.push([0.075, 1.716]);
        }
        return lathe(pts);
    });
}
// radio de la ropa del torso a una altura (para poner botones encima)
function shellR(kind, female, y) {
    let r = torsoR(y, female);
    if (kind === "baggy") { r += 0.032; if (y < 1.32) r = Math.max(r, female ? 0.18 : 0.198); }
    else r += kind === "tank" ? 0.01 : 0.014;
    return r;
}
// cadera del pantalón
function pelvisGeo(baggy) {
    return hgeo("pelvis" + baggy, () => {
        const k = baggy ? 0.016 : 0;
        return lathe([[0, 0.81], [0.12 + k, 0.845], [0.168 + k, 0.91], [0.176 + k, 0.97], [0.172 + k, 1.03], [0.168 + k, 1.075]]);
    });
}
let HG = null;
function humanGeos() {
    if (!HG) {
        HG = {
            upper: new THREE.CapsuleGeometry(0.05, 0.2, 3, 10),
            armU: new THREE.CylinderGeometry(0.052, 0.044, 0.3, 12),
            armF: new THREE.CylinderGeometry(0.043, 0.033, 0.27, 12),
            fore: new THREE.CapsuleGeometry(0.042, 0.18, 3, 10),
            thigh: new THREE.CapsuleGeometry(0.074, 0.3, 3, 10),
            shin: new THREE.CapsuleGeometry(0.055, 0.33, 3, 10),
            cap: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
            skirt: new THREE.CylinderGeometry(0.17, 0.28, 0.46, 16, 1, true),
            hood: new THREE.TorusGeometry(0.1, 0.035, 8, 16, Math.PI * 1.3),
            ring: new THREE.TorusGeometry(1, 0.15, 6, 18),
            chain: new THREE.TorusGeometry(0.095, 0.006, 5, 24),
            row: new THREE.TorusGeometry(0.125, 0.011, 5, 14, 2.0),
            tube: new THREE.CylinderGeometry(1, 1, 1, 14, 1, true),
            bagThigh: new THREE.CylinderGeometry(0.104, 0.09, 0.5, 14),
            bagShin: new THREE.CylinderGeometry(0.086, 0.097, 0.44, 14),
            fitThigh: new THREE.CylinderGeometry(0.086, 0.066, 0.5, 14),
            fitShin: new THREE.CylinderGeometry(0.064, 0.058, 0.44, 14),
            shorts: new THREE.CylinderGeometry(0.108, 0.104, 0.56, 14),
            sleeveS: new THREE.CylinderGeometry(0.066, 0.076, 0.24, 14, 1, true),
            sleeveL: new THREE.CylinderGeometry(0.064, 0.068, 0.3, 14),
            sleeveF: new THREE.CylinderGeometry(0.06, 0.056, 0.27, 14),
            sleeveFT: new THREE.CylinderGeometry(0.056, 0.052, 0.26, 14),
            sleeveUT: new THREE.CylinderGeometry(0.058, 0.062, 0.3, 14)
        };
    }
    return HG;
}

// pieza unida a un hueso con su tipo de material
function S(bone, geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    const p = P(geo, color, x, y, z, rx, ry, rz, sx, sy, sz);
    p.bone = BONE_INDEX[bone];
    p.hm = HM.skin;
    return p;
}
function SM(hm, bone, geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    const p = S(bone, geo, color, x, y, z, rx, ry, rz, sx, sy, sz);
    p.hm = hm;
    return p;
}

function mergeSkinned(parts) {
    const geo = mergeParts(parts);
    const n = geo.attributes.position.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), hm = new Float32Array(n);
    let o = 0;
    for (const p of parts) {
        const c = nonIndexed(p.geo).attributes.position.count;
        for (let i = 0; i < c; i++) {
            si[(o + i) * 4] = p.bone;
            sw[(o + i) * 4] = 1;
            hm[o + i] = p.hm || 0;
        }
        o += c;
    }
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    geo.setAttribute("hm", new THREE.Float32BufferAttribute(hm, 1));
    return geo;
}

// ---------- MATERIAL CON DETALLE (tela, mezclilla, piel, pelo...) ----------
let humanMatCache = null;
function humanMaterial() {
    if (humanMatCache) return humanMatCache;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
    m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
            .replace("#include <common>", "#include <common>\nattribute float hm;\nvarying float vHm;\nvarying vec3 vRest;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vHm = hm;");
        sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", [
                "#include <common>",
                "varying float vHm; varying vec3 vRest;",
                "float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }",
                "float vn(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);",
                "  return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y),",
                "             mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }",
                "vec3 hmPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir){",
                "  vec3 vSigmaX = normalize(dFdx(surf_pos)); vec3 vSigmaY = normalize(dFdy(surf_pos));",
                "  vec3 R1 = cross(vSigmaY, surf_norm); vec3 R2 = cross(surf_norm, vSigmaX);",
                "  float fDet = dot(vSigmaX, R1) * faceDir;",
                "  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);",
                "  return normalize(abs(fDet) * surf_norm - vGrad); }"
            ].join("\n"))
            .replace("#include <color_fragment>", [
                "#include <color_fragment>",
                "float hmR = 0.8, hmMet = 0.0, hmH = 0.0, hmB = 0.0;",
                "{",
                "  vec3 p = vRest; float t = floor(vHm + 0.5);",
                "  float fw = length(fwidth(p));",
                "  float fine = clamp(1.0 - fw * 220.0, 0.0, 1.0);",   // quita el detalle fino de lejos (sin parpadeo)
                "  float mid = clamp(1.0 - fw * 45.0, 0.0, 1.0);",
                "  float folds = vn(vec3(p.x * 9.0, p.y * 3.2, p.z * 9.0)) + 0.5 * vn(vec3(p.x * 20.0, p.y * 7.0, p.z * 20.0));",
                "  if (t < 0.5) {",                       // piel
                "    float m = vn(p * 38.0);",
                "    diffuseColor.rgb *= 0.95 + 0.08 * m;",
                "    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 0.93, 0.9), smoothstep(0.55, 0.9, vn(p * 9.0)) * 0.5);",
                "    hmR = 0.52 + 0.12 * m; hmH = vn(p * 420.0) * 0.18 * fine; hmB = 0.6;",
                "  } else if (t < 1.5) {",                // tela de algodón
                "    float w = vn(p * 520.0);",
                "    diffuseColor.rgb *= 0.9 + 0.12 * folds * mid + 0.05 * w * fine;",
                "    hmR = 0.93; hmH = folds * 0.9 * mid + w * 0.18 * fine; hmB = 1.0;",
                "  } else if (t < 2.5) {",                // mezclilla
                "    float tw = sin(dot(p, vec3(1.0, 1.35, 1.0)) * 900.0) * 0.5 + 0.5;",
                "    float sp = vn(vec3(p.x * 240.0, p.y * 60.0, p.z * 240.0));",
                "    float fade = smoothstep(0.35, 0.95, vn(vec3(p.x * 6.0, p.y * 2.5, p.z * 6.0)));",
                "    vec3 base = diffuseColor.rgb;",
                "    diffuseColor.rgb = mix(base, base * 1.75 + 0.05, (sp * 0.35 + tw * 0.22) * fine + fade * 0.35);",
                "    float stack = p.y < 0.36 ? (sin(p.y * 70.0 + vn(p * 12.0) * 6.0) * 0.5 + 0.5) * smoothstep(0.36, 0.12, p.y) : 0.0;",
                "    diffuseColor.rgb *= 0.88 + 0.16 * folds * mid - stack * 0.12;",
                "    hmR = 0.9; hmH = folds * 0.9 * mid + stack * 1.3 * mid + tw * 0.12 * fine; hmB = 1.0;",
                "  } else if (t < 3.5) {",                // pelo
                "    float s = vn(vec3(p.x * 520.0, p.y * 60.0, p.z * 520.0));",
                "    diffuseColor.rgb *= 0.78 + 0.4 * s * mid;",
                "    hmR = 0.55; hmH = s * 0.5 * fine; hmB = 0.8;",
                "  } else if (t < 4.5) {",                // cuero / tenis
                "    diffuseColor.rgb *= 0.95 + 0.07 * vn(p * 90.0);",
                "    hmR = 0.42; hmH = vn(p * 300.0) * 0.12 * fine; hmB = 0.5;",
                "  } else if (t < 5.5) {",                // brillo: lentes, metal
                "    hmR = 0.12; hmMet = 0.6;",
                "  } else if (t < 6.5) {",                // cuadros (franela)
                "    float u = p.x + p.z * 0.6, v = p.y;",
                "    float a = step(0.62, fract(u * 13.0)), b = step(0.62, fract(v * 13.0));",
                "    float l1 = step(0.93, fract(u * 26.0 + 0.25)), l2 = step(0.93, fract(v * 26.0 + 0.25));",
                "    float pl = (a * 0.3 + b * 0.3 + a * b * 0.15) * mid;",
                "    diffuseColor.rgb = diffuseColor.rgb * (1.0 - pl) + vec3(0.9, 0.88, 0.8) * (l1 + l2) * 0.22 * mid;",
                "    diffuseColor.rgb *= 0.9 + 0.12 * folds * mid;",
                "    hmR = 0.95; hmH = folds * 0.9 * mid + vn(p * 400.0) * 0.2 * fine; hmB = 1.0;",
                "  } else {",                             // tejido acanalado (camiseta sin mangas, sudadera)
                "    float rib = sin(atan(p.z, p.x) * 90.0) * 0.5 + 0.5;",
                "    diffuseColor.rgb *= 0.92 + 0.1 * folds * mid + 0.04 * rib * fine;",
                "    hmR = 0.95; hmH = folds * 0.7 * mid + rib * 0.25 * fine; hmB = 1.0;",
                "  }",
                "}"
            ].join("\n"))
            .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = hmR;")
            .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = hmMet;")
            .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = hmPerturb(-vViewPosition, normal, vec2(dFdx(hmH), dFdy(hmH)) * hmB * 0.9, faceDirection);");
    };
    m.customProgramCacheKey = () => "human-v5";
    humanMatCache = m;
    return m;
}

// ---------- ROPA AL AZAR ----------
const HAIR_STYLES_M = ["short", "short", "buzz", "fade", "fade", "bald", "curly", "cornrows", "short"];
const HAIR_STYLES_F = ["long", "pony", "long", "curly", "bob"];
const EYES = [0x3b2a1a, 0x5a3b22, 0x2e5a8a, 0x3f6b3a, 0x222222];
const DENIM = [0x2f4a78, 0x3a5a8c, 0x26344f, 0x4a6a98, 0x1e2433, 0x5d6f8a];
const STREET_TOPS = [0xf2f2f2, 0x2f6b3a, 0x2c2c34, 0x7a2430, 0x3a4f8a, 0xd8cfae, 0x5b3a7a, 0x1d5e63, 0x8a6a2a, 0xb8b8b8];
const SKINS_ALL = [0xf2bd91, 0xd9a070, 0xa8714a, 0x7a4b2c, 0xffdcb8, 0x5a3520, 0x8d5a36];

function randomOutfit() {
    const female = Math.random() < 0.42;
    const street = !female && Math.random() < 0.55;
    const r = Math.random();
    let top, fit;
    if (female) top = r < 0.4 ? "tshirt" : (r < 0.6 ? "tank" : (r < 0.8 ? "long" : (r < 0.9 ? "jacket" : "hoodie")));
    else if (street) top = r < 0.25 ? "tank" : (r < 0.5 ? "shirt" : (r < 0.68 ? "tshirt" : (r < 0.84 ? "flannel" : "hoodie")));
    else top = r < 0.4 ? "tshirt" : (r < 0.6 ? "long" : (r < 0.72 ? "shirt" : (r < 0.86 ? "jacket" : "hoodie")));
    fit = street || (!female && Math.random() < 0.3) ? "baggy" : "normal";
    const jeans = Math.random() < 0.65;
    const facialR = Math.random();
    const facial = female ? "none" : (facialR < 0.5 ? "none" : (facialR < 0.65 ? "mustache" : (facialR < 0.8 ? "goatee" : (facialR < 0.9 ? "stubble" : "full"))));
    const hatR = Math.random();
    let hat = null;
    if (street) hat = hatR < 0.3 ? { type: "cap", color: pick(STREET_TOPS) } : (hatR < 0.45 ? { type: "capBack", color: pick(STREET_TOPS) } : (hatR < 0.6 ? { type: "bandana", color: pick([0x2f6b3a, 0x7a2430, 0x2a3f8a, 0x111111, 0x5b3a7a]) } : null));
    else if (hatR < 0.12) hat = { type: "cap", color: pick(SHIRTS) };
    return {
        female,
        skin: pick(SKINS_ALL), hair: pick(HAIR), eyes: pick(EYES),
        hairStyle: pick(female ? HAIR_STYLES_F : HAIR_STYLES_M),
        beard: facial !== "none", facial,
        top, fit,
        topColor: street ? pick(STREET_TOPS) : pick(SHIRTS), inner: pick([0xf2f2f2, 0xf2f2f2, 0xf2f2f2, 0x222222, 0xd84e4e]),
        bottom: female && Math.random() < 0.3 ? "skirt" : (Math.random() < (street ? 0.25 : 0.12) ? "shorts" : "pants"),
        bottomColor: jeans ? pick(DENIM) : pick(PANTS.concat([0x8a7a60, 0x1f1f1f, 0x6b6250])),
        denim: jeans,
        shoe: pick(SHOES.concat([0xf0f0f0, 0xf0f0f0, 0x111111])), sole: Math.random() < 0.7 ? 0xf2f2f2 : 0x1a1a1a,
        glasses: Math.random() < (street ? 0.22 : 0.12),
        chain: street && Math.random() < 0.3,
        hat,
        build: 0.92 + Math.random() * 0.26, height: 0.95 + Math.random() * 0.09
    };
}

// ---------- CONSTRUCCIÓN DEL CUERPO ----------
function humanParts(o) {
    const G = humanGeos();
    const W = o.build || 1;
    const F = !!o.female;
    const skin = o.skin, hair = o.hair;
    const top = o.topColor, bot = o.bottomColor;
    const T = o.top || "tshirt";
    const baggy = (o.fit || (["shirt", "flannel", "hoodie"].includes(T) ? "baggy" : "normal")) === "baggy" && !o.badge && !o.vest;
    const denim = o.denim !== undefined ? o.denim : DENIM.includes(bot);
    const botHm = denim ? HM.denim : HM.cloth;
    const topHm = T === "flannel" ? HM.plaid : (T === "tank" || T === "hoodie" ? HM.knit : HM.cloth);
    const lip = new THREE.Color(skin).lerp(new THREE.Color(0x9a4040), 0.4).getHex();
    const skinD = shade(skin, 0.82), skinL = shade(skin, 1.05);
    const ZS = (baggy ? 0.73 : 0.68) * W;
    const p = [];

    // ---- cadera, pantalón, piernas ----
    if (o.bottom === "skirt") {
        p.push(SM(HM.cloth, "hips", pelvisGeo(false), bot, 0, 0, 0, 0, 0, 0, W, 1, 0.7 * W));
        p.push(SM(HM.cloth, "hips", G.skirt, bot, 0, 0.86, 0, 0, 0, 0, W, 1, 0.85));
    } else {
        p.push(SM(botHm, "hips", pelvisGeo(baggy), bot, 0, 0, 0, 0, 0, 0, W, 1, 0.7 * W));
    }
    if (o.bottom !== "skirt") {
        // cinturón y hebilla
        p.push(SM(HM.leather, "hips", G.tube, 0x1e1a17, 0, 1.03, 0, 0, 0, 0, (baggy ? 0.188 : 0.175) * W, 0.04, (baggy ? 0.133 : 0.124) * W));
        p.push(SM(HM.gloss, "hips", UNIT_BOX, 0xc9a24a, 0, 1.03, -(baggy ? 0.134 : 0.125) * W, 0, 0, 0, 0.05, 0.034, 0.008));
    }
    for (const sx of [-1, 1]) {
        const th = sx < 0 ? "thL" : "thR", sh = sx < 0 ? "shinL" : "shinR", ft = sx < 0 ? "footL" : "footR";
        const x = sx * 0.105;
        if (o.bottom === "pants") {
            if (baggy) {
                p.push(SM(botHm, th, G.bagThigh, bot, x, 0.74, 0, 0, 0, 0, W, 1, W));
                p.push(SM(botHm, sh, SMALL_SPH, bot, x, 0.52, 0, 0, 0, 0, 0.088, 0.07, 0.088));
                p.push(SM(botHm, sh, G.bagShin, bot, x, 0.31, 0, 0, 0, 0, 1, 1, 1));
                // tela amontonada sobre el tenis
                p.push(SM(botHm, sh, G.ring, bot, x, 0.12, 0.004, Math.PI / 2 + 0.12, 0, 0, 0.097, 0.097, 0.1));
                p.push(SM(botHm, sh, G.ring, bot, x, 0.165, -0.003, Math.PI / 2 - 0.1, 0, 0, 0.093, 0.093, 0.09));
            } else {
                p.push(SM(botHm, th, G.fitThigh, bot, x, 0.74, 0, 0, 0, 0, W, 1, W));
                p.push(SM(botHm, sh, SMALL_SPH, bot, x, 0.52, 0, 0, 0, 0, 0.068, 0.06, 0.068));
                p.push(SM(botHm, sh, G.fitShin, bot, x, 0.31, 0, 0, 0, 0, 1, 1, 1));
            }
        } else {
            // piernas con piel
            p.push(S(th, G.thigh, skin, x, 0.75, 0, 0, 0, 0, W, 1, W));
            p.push(S(sh, G.shin, skin, x, 0.3, 0));
            p.push(S(sh, SMALL_SPH, skin, x, 0.36, 0.025, 0, 0, 0, 0.058, 0.1, 0.055));
            if (o.bottom === "shorts") {
                p.push(SM(botHm, th, G.shorts, bot, x, 0.71, 0, 0, 0, 0, W, 1, W));
                // calcetas largas
                p.push(SM(HM.knit, sh, G.tube, 0xf2f2f2, x, 0.2, 0, 0, 0, 0, 0.058, 0.2, 0.058));
            }
        }
        // tenis
        const shoe = o.shoe, sole = o.sole !== undefined ? o.sole : 0xf2f2f2;
        p.push(SM(HM.leather, ft, UNIT_BOX, shoe, x, 0.065, -0.035, 0, 0, 0, 0.1, 0.08, 0.22));
        p.push(SM(HM.leather, ft, SMALL_SPH, shoe, x, 0.055, -0.14, 0, 0, 0, 0.05, 0.045, 0.06));
        p.push(SM(HM.leather, ft, UNIT_BOX, sole, x, 0.018, -0.045, 0, 0, 0, 0.108, 0.034, 0.265));
        p.push(SM(HM.cloth, ft, UNIT_BOX, shade(shoe, 1.15), x, 0.104, -0.085, 0.25, 0, 0, 0.05, 0.012, 0.09));
        p.push(SM(HM.leather, ft, UNIT_BOX, shade(shoe, 0.85), x, 0.11, 0.05, 0, 0, 0, 0.098, 0.03, 0.06));
    }

    // ---- torso ----
    const bodySkin = T === "tank" && !o.vest;
    if (bodySkin) p.push(S("spine", bodyGeo(F), skin, 0, 0, 0, 0, 0, 0, W, 1, ZS));
    if (T === "tank") {
        p.push(SM(HM.knit, "spine", shellGeo("tank", F), top, 0, 0, 0, 0, 0, 0, W, 1, ZS));
        for (const sx of [-1, 1]) {
            p.push(SM(HM.knit, "chest", UNIT_BOX, top, sx * 0.088 * W, 1.625, -0.086 * W, 0.5, 0, 0, 0.042, 0.165, 0.008));
            p.push(SM(HM.knit, "chest", UNIT_BOX, top, sx * 0.088 * W, 1.625, 0.086 * W, -0.5, 0, 0, 0.042, 0.165, 0.008));
        }
    } else {
        const kind = baggy ? "baggy" : "fit";
        const frontZ = (y) => -shellR(kind, F, y) * ZS - 0.002;
        p.push(SM(topHm, "spine", shellGeo(kind, F), top, 0, 0, 0, 0, 0, 0, W, 1, ZS));
        // cuello de la prenda
        if (T === "tshirt") p.push(SM(HM.knit, "chest", G.ring, shade(top, 0.9), 0, 1.713, 0.008, Math.PI / 2, 0, 0, 0.082, 0.085, 0.07));
        if (T === "shirt" || T === "flannel" || T === "long") {
            // camisa con botones y cuello, camiseta blanca debajo
            p.push(SM(HM.knit, "chest", UNIT_BOX, o.inner || 0xf2f2f2, 0, 1.672, -0.118 * W, 0.3, 0, 0, 0.055, 0.05, 0.01));
            for (const sx of [-1, 1]) p.push(SM(topHm, "chest", UNIT_BOX, shade(top, 0.95), sx * 0.05, 1.705, -0.09 * W, -0.5, sx * 0.4, sx * 0.5, 0.065, 0.012, 0.06));
            p.push(SM(topHm, "chest", G.ring, top, 0, 1.712, 0.012, Math.PI / 2, 0, 0, 0.088, 0.09, 0.1));
            const lowY = baggy ? 0.92 : 1.0;
            for (let y = lowY + 0.04; y < 1.66; y += 0.06) p.push(SM(topHm, "spine", UNIT_BOX, shade(top, 0.82), 0, y, frontZ(y), 0, 0, 0, 0.024, 0.065, 0.006));
            for (let i = 0; i < 5; i++) {
                const by = 1.6 - i * ((1.6 - lowY - 0.06) / 4);
                p.push(SM(HM.gloss, "spine", SMALL_SPH, 0xeeeae0, 0, by, frontZ(by) - 0.004, 0, 0, 0, 0.009, 0.009, 0.004));
            }
            // bolsillo de pecho
            p.push(SM(topHm, "chest", UNIT_BOX, shade(top, 0.9), -0.085 * W, 1.5, frontZ(1.5) * Math.sqrt(1 - Math.pow(0.085 / (shellR(kind, F, 1.5) + 0.02), 2)) - 0.002, 0, 0, 0, 0.06, 0.065, 0.006));
        }
        if (T === "jacket") {
            p.push(SM(HM.cloth, "chest", UNIT_BOX, o.inner, 0, 1.47, -0.13 * W, 0, 0, 0, 0.1, 0.42, 0.02));
            p.push(SM(HM.cloth, "chest", UNIT_BOX, shade(top, 0.75), -0.06, 1.54, -0.137 * W, 0, 0, 0.35, 0.026, 0.24, 0.02));
            p.push(SM(HM.cloth, "chest", UNIT_BOX, shade(top, 0.75), 0.06, 1.54, -0.137 * W, 0, 0, -0.35, 0.026, 0.24, 0.02));
            for (let i = 0; i < 2; i++) p.push(SM(HM.gloss, "spine", SMALL_SPH, 0x111111, 0.02, 1.24 - i * 0.1, -0.146 * W, 0, 0, 0, 0.01, 0.01, 0.005));
        }
        if (T === "hoodie") {
            p.push(SM(HM.knit, "chest", G.hood, shade(top, 0.88), 0, 1.705, 0.03, Math.PI / 2 + 0.25, 0, -0.15 * Math.PI, 1.05, 1.05, 1.2));
            p.push(SM(HM.knit, "spine", UNIT_BOX, shade(top, 0.86), 0, 1.13, -0.145 * W, 0, 0, 0, 0.22 * W, 0.12, 0.02));
            for (const sx of [-1, 1]) p.push(SM(HM.cloth, "chest", UNIT_BOX, 0xe8e8e8, sx * 0.035, 1.6, -0.128 * W, 0, 0, 0, 0.008, 0.13, 0.008));
        }
    }
    if (F && !o.vest) {
        const bz = -(shellR(T === "tank" ? "tank" : (baggy ? "baggy" : "fit"), true, 1.48) * ZS) + 0.045;
        p.push(SM(T === "tank" ? HM.knit : topHm, "chest", UNIT_SPH, top, 0, 1.47, bz, 0.25, 0, 0, 0.125, 0.07, 0.07));
    }
    if (o.tie) {
        p.push(SM(HM.cloth, "chest", UNIT_BOX, o.tie, 0, 1.52, -0.142 * W, 0, 0, 0, 0.036, 0.26, 0.01));
        p.push(SM(HM.cloth, "chest", UNIT_BOX, o.tie, 0, 1.655, -0.138 * W, 0, 0, 0, 0.03, 0.03, 0.02));
    }
    // cadena de oro
    if (o.chain) p.push(SM(HM.gloss, "chest", G.chain, 0xe0b040, 0, 1.655, -0.035, 1.2, 0, 0, W, 1, 1));

    // ---- hombros, trapecio, cuello ----
    const shoulderC = bodySkin ? skin : top;
    const shoulderHm = bodySkin ? HM.skin : topHm;
    for (const sx of [-1, 1]) p.push(SM(shoulderHm, "chest", UNIT_SPH, shoulderC, sx * (F ? 0.205 : 0.218) * W, 1.62, 0.004, 0, 0, sx * -0.25, (F ? 0.075 : 0.088) * (baggy && !bodySkin ? 1.06 : 1), F ? 0.05 : 0.058, 0.066 * (baggy && !bodySkin ? 1.08 : 1)));
    p.push(S("chest", UNIT_SPH, skin, 0, 1.69, 0.015, 0, 0, 0, 0.105 * W, 0.045, 0.07));
    p.push(S("neck", UNIT_CYL, skin, 0, 1.765, 0.008, 0.08, 0, 0, 0.056, 0.16, 0.058));

    // ---- cabeza y cara ----
    p.push(S("head", UNIT_SPH, skin, 0, 1.966, 0.014, 0, 0, 0, 0.112, 0.128, 0.128));             // cráneo
    p.push(S("head", UNIT_SPH, skin, 0, 1.9, -0.014, 0, 0, 0, 0.1, 0.098, 0.112));                 // cara
    p.push(S("head", UNIT_SPH, skin, 0, 1.845, -0.02, 0, 0, 0, F ? 0.078 : 0.088, 0.06, 0.096));    // mandíbula
    p.push(S("head", SMALL_SPH, skin, 0, 1.828, -0.094, 0, 0, 0, 0.034, 0.03, 0.03));              // barbilla
    p.push(S("head", UNIT_SPH, skin, 0, 1.992, -0.096, 0, 0, 0, 0.086, 0.024, 0.032));             // ceja (hueso)
    for (const sx of [-1, 1]) {
        p.push(S("head", SMALL_SPH, skin, sx * 0.062, 1.925, -0.085, 0, 0, 0, 0.036, 0.028, 0.03));  // pómulos
        p.push(S("head", SMALL_SPH, skinD, sx * 0.043, 1.966, -0.094, 0, 0, 0, 0.03, 0.02, 0.012));   // cuenca
        p.push(S("head", SMALL_SPH, 0xe8e2d6, sx * 0.043, 1.965, -0.104, 0, 0, 0, 0.016, 0.0085, 0.006));
        p.push(SM(HM.gloss, "head", SMALL_SPH, o.eyes || 0x3b2a1a, sx * 0.043, 1.965, -0.1092, 0, 0, 0, 0.0075, 0.008, 0.003));
        p.push(SM(HM.gloss, "head", SMALL_SPH, 0x050505, sx * 0.043, 1.965, -0.1114, 0, 0, 0, 0.0036, 0.0038, 0.0015));
        p.push(S("head", UNIT_BOX, skinD, sx * 0.043, 1.9735, -0.106, -0.2, 0, 0, 0.036, 0.006, 0.01));   // párpado
        p.push(SM(HM.hair, "head", UNIT_BOX, shade(hair, 0.9), sx * 0.046, 1.993, -0.112, 0, -sx * 0.15, -sx * 0.1, 0.044, F ? 0.006 : 0.01, 0.014));  // cejas
        p.push(S("head", SMALL_SPH, skin, sx * 0.112, 1.94, 0.008, 0, 0, sx * 0.15, 0.015, 0.034, 0.026));  // orejas
        p.push(S("head", SMALL_SPH, skinD, sx * 0.12, 1.94, 0.004, 0, 0, 0, 0.007, 0.022, 0.013));
        p.push(S("head", SMALL_SPH, skinD, sx * 0.017, 1.905, -0.117, 0, 0, 0, 0.014, 0.011, 0.013));  // fosas nasales
    }
    p.push(S("head", UNIT_BOX, skin, 0, 1.944, -0.114, 0.28, 0, 0, 0.022, 0.052, 0.024));            // tabique
    p.push(S("head", SMALL_SPH, skinL, 0, 1.911, -0.126, 0, 0, 0, 0.022, 0.02, 0.022));               // punta de la nariz
    p.push(S("head", SMALL_SPH, lip, 0, 1.873, -0.116, 0, 0, 0, 0.032, 0.009, 0.012));                // labio de arriba
    p.push(S("head", SMALL_SPH, lip, 0, 1.861, -0.115, 0, 0, 0, 0.029, 0.011, 0.012));                // labio de abajo
    p.push(S("head", UNIT_BOX, shade(lip, 0.45), 0, 1.867, -0.1255, 0, 0, 0, 0.044, 0.003, 0.003));

    // vello facial
    const facial = o.beard === false ? "none" : (o.facial || (o.beard ? "full" : "none"));
    if (facial !== "none" && !F) {
        const hc = hair;
        if (facial === "stubble") p.push(S("head", UNIT_SPH, new THREE.Color(skin).lerp(new THREE.Color(hc), 0.32).getHex(), 0, 1.846, -0.022, 0, 0, 0, 0.09, 0.062, 0.098));
        if (facial === "full") {
            p.push(SM(HM.hair, "head", UNIT_SPH, hc, 0, 1.842, -0.024, 0, 0, 0, 0.095, 0.068, 0.102));
            for (const sx of [-1, 1]) p.push(SM(HM.hair, "head", SMALL_SPH, hc, sx * 0.085, 1.9, -0.02, 0, 0, 0, 0.02, 0.05, 0.05));
        }
        if (facial === "goatee") p.push(SM(HM.hair, "head", SMALL_SPH, hc, 0, 1.834, -0.1, 0, 0, 0, 0.03, 0.034, 0.026));
        if (facial === "mustache" || facial === "goatee" || facial === "full") {
            p.push(SM(HM.hair, "head", SMALL_SPH, hc, 0, 1.884, -0.12, 0, 0, 0, 0.038, 0.011, 0.012));
            for (const sx of [-1, 1]) p.push(SM(HM.hair, "head", SMALL_SPH, hc, sx * 0.032, 1.872, -0.113, 0, 0, sx * 0.5, 0.008, 0.016, 0.008));
        }
    }

    // peinados
    const hs = o.hairStyle;
    const hatCovers = o.hat && ["cap", "capBack", "beanie", "bandana", "helmet", "police"].includes(o.hat.type);
    if (hs !== "bald" && hs !== "none") {
        const shaved = new THREE.Color(hair).lerp(new THREE.Color(skin), 0.45).getHex();
        if (hs === "buzz" || hs === "fade" || hs === "cornrows") {
            p.push(SM(HM.hair, "head", G.cap, hs === "buzz" ? shaved : hair, 0, 1.966, 0.016, 0.3, 0, 0, 0.117, 0.137, 0.135));
            if (hs === "fade") p.push(SM(HM.hair, "head", UNIT_SPH, shaved, 0, 1.95, 0.03, 0, 0, 0, 0.115, 0.08, 0.11));
            if (hs === "cornrows" && !hatCovers) for (let i = -2; i <= 2; i++) {
                const k = 1 - Math.abs(i) * 0.06;
                p.push(SM(HM.hair, "head", G.row, hair, i * 0.03, 1.955, 0.016, 0, Math.PI / 2, (Math.PI - 2.0) / 2, k, k, 1));
            }
        } else {
            p.push(SM(HM.hair, "head", G.cap, hair, 0, 1.966, 0.014, 0.32, 0, 0, 0.123, 0.143, 0.142));
            p.push(SM(HM.hair, "head", UNIT_SPH, hair, 0, 1.945, 0.042, 0, 0, 0, 0.118, 0.1, 0.1));
        }
        if (hs === "long") {
            p.push(SM(HM.hair, "head", UNIT_SPH, hair, 0, 1.82, 0.07, 0, 0, 0, 0.125, 0.19, 0.075));
            for (const sx of [-1, 1]) p.push(SM(HM.hair, "head", UNIT_SPH, hair, sx * 0.11, 1.87, 0.02, 0, 0, 0, 0.04, 0.13, 0.07));
        } else if (hs === "bob") {
            p.push(SM(HM.hair, "head", UNIT_SPH, hair, 0, 1.9, 0.03, 0, 0, 0, 0.135, 0.1, 0.13));
        } else if (hs === "pony") {
            p.push(SM(HM.hair, "head", SMALL_SPH, hair, 0, 1.92, 0.16, 0.5, 0, 0, 0.045, 0.11, 0.045));
        } else if (hs === "curly" && !hatCovers) {
            for (let i = 0; i < 11; i++) {
                const a = i / 11 * Math.PI * 2;
                p.push(SM(HM.hair, "head", SMALL_SPH, hair, Math.cos(a) * 0.085, 2.035 + Math.sin(i * 1.7) * 0.012, Math.sin(a) * 0.085 + 0.025, 0, 0, 0, 0.05));
            }
            p.push(SM(HM.hair, "head", SMALL_SPH, hair, 0, 2.06, 0.02, 0, 0, 0, 0.07));
        }
    }
    // lentes oscuros
    if (o.glasses) {
        for (const sx of [-1, 1]) {
            p.push(SM(HM.gloss, "head", SMALL_SPH, 0x0c0c0e, sx * 0.042, 1.966, -0.121, 0, 0, 0, 0.031, 0.019, 0.008));
            p.push(SM(HM.gloss, "head", UNIT_BOX, 0x151515, sx * 0.108, 1.972, -0.07, 0, sx * 0.08, 0, 0.006, 0.007, 0.11));
        }
        p.push(SM(HM.gloss, "head", UNIT_BOX, 0x151515, 0, 1.978, -0.123, 0, 0, 0, 0.13, 0.008, 0.01));
    }
    // gorras y sombreros
    const hat = o.hat;
    if (hat) {
        const hc = hat.color;
        if (hat.type === "police") {
            p.push(SM(HM.cloth, "head", UNIT_CYL, hc, 0, 2.06, 0.005, 0, 0, 0, 0.13, 0.07, 0.14));
            p.push(SM(HM.cloth, "head", UNIT_CYL, hc, 0, 2.105, 0.005, 0, 0, 0, 0.145, 0.025, 0.155));
            p.push(SM(HM.gloss, "head", UNIT_BOX, 0x0d0d0d, 0, 2.03, -0.13, 0.25, 0, 0, 0.13, 0.012, 0.08));
            p.push(SM(HM.gloss, "head", UNIT_BOX, 0xd4af37, 0, 2.07, -0.14, 0, 0, 0, 0.035, 0.035, 0.008));
        } else if (hat.type === "helmet") {
            p.push(SM(HM.leather, "head", G.cap, hc, 0, 1.96, 0.01, 0.1, 0, 0, 0.152, 0.16, 0.165));
            p.push(SM(HM.gloss, "head", UNIT_BOX, 0x2a3d4f, 0, 1.965, -0.143, 0, 0, 0, 0.15, 0.045, 0.02));
            p.push(SM(HM.leather, "head", UNIT_BOX, 0x111111, 0, 1.86, -0.08, 0.4, 0, 0, 0.012, 0.09, 0.012));
        } else if (hat.type === "beanie") {
            p.push(SM(HM.knit, "head", G.cap, hc, 0, 1.97, 0.01, 0.15, 0, 0, 0.135, 0.15, 0.148));
            p.push(SM(HM.knit, "head", UNIT_CYL, shade(hc, 0.8), 0, 1.985, 0.01, 0.15, 0, 0, 0.138, 0.035, 0.15));
        } else if (hat.type === "bandana") {
            p.push(SM(HM.cloth, "head", G.cap, hc, 0, 1.968, 0.016, 0.28, 0, 0, 0.122, 0.13, 0.138));
            p.push(SM(HM.cloth, "head", SMALL_SPH, hc, 0, 1.96, 0.135, 0, 0, 0, 0.03, 0.024, 0.024));
            for (const sx of [-1, 1]) p.push(SM(HM.cloth, "head", UNIT_BOX, hc, sx * 0.02, 1.9, 0.15, 0.2, 0, sx * 0.2, 0.03, 0.11, 0.008));
        } else {
            // gorra de béisbol (hacia adelante o hacia atrás)
            const back = hat.type === "capBack";
            const dz = back ? 1 : -1;
            p.push(SM(HM.cloth, "head", G.cap, hc, 0, 1.975, 0.012, 0.2, 0, 0, 0.13, 0.128, 0.143));
            const by = back ? 1.96 : 2.006;
            p.push(SM(HM.cloth, "head", UNIT_BOX, hc, 0, by, dz * 0.158 + 0.012, dz * -0.14, 0, 0, 0.124, 0.01, 0.1));
            p.push(SM(HM.cloth, "head", UNIT_BOX, shade(hc, 0.65), 0, by - 0.006, dz * 0.158 + 0.012, dz * -0.14, 0, 0, 0.112, 0.004, 0.09));
            p.push(SM(HM.cloth, "head", SMALL_SPH, shade(hc, 0.85), 0, 2.1, 0.03, 0, 0, 0, 0.012, 0.008, 0.012));
            if (!back) p.push(SM(HM.cloth, "head", UNIT_BOX, 0xf2f2f2, 0, 2.055, -0.112, -0.5, 0, 0, 0.05, 0.03, 0.006));
        }
    }
    // uniformes
    if (o.badge) {
        p.push(SM(HM.gloss, "chest", UNIT_BOX, 0xd4af37, -0.09, 1.56, -0.137 * W, 0, 0, 0, 0.04, 0.045, 0.01));
        p.push(SM(HM.leather, "chest", UNIT_BOX, 0x111111, 0.1, 1.57, -0.134 * W, 0, 0, 0, 0.03, 0.06, 0.02));
        p.push(SM(HM.leather, "hips", UNIT_BOX, 0x111111, 0.19 * W, 1.0, 0.02, 0, 0, 0, 0.04, 0.1, 0.07));
        for (const sx of [-1, 1]) p.push(SM(HM.cloth, "chest", UNIT_BOX, shade(top, 0.8), sx * 0.2 * W, 1.69, 0, 0, 0, 0, 0.07, 0.012, 0.06));
    }
    if (o.vest) {
        p.push(SM(HM.leather, "chest", UNIT_BOX, 0x1f2226, 0, 1.45, 0, 0, 0, 0, 0.44 * W, 0.4, 0.3 * W));
        for (const px of [-0.12, 0, 0.12]) p.push(SM(HM.leather, "chest", UNIT_BOX, 0x2f3338, px, 1.32, -0.16 * W, 0, 0, 0, 0.1, 0.11, 0.04));
        p.push(SM(HM.cloth, "chest", UNIT_BOX, 0xf2f2f2, 0, 1.53, -0.151 * W, 0, 0, 0, 0.2, 0.04, 0.005));
    }

    // ---- brazos ----
    const longSleeve = ["long", "jacket", "hoodie", "flannel"].includes(T) || o.vest;
    const shortSleeve = T === "tshirt" || T === "shirt";
    for (const sx of [-1, 1]) {
        const up = sx < 0 ? "upL" : "upR", fo = sx < 0 ? "foL" : "foR", ha = sx < 0 ? "haL" : "haR";
        const x = sx * 0.27;
        // brazo (piel)
        p.push(S(up, G.armU, skin, x, 1.49, 0, 0, 0, 0, W, 1, W));
        p.push(S(up, SMALL_SPH, skin, x, 1.345, 0, 0, 0, 0, 0.045, 0.045, 0.045));                                // codo
        if (!longSleeve) p.push(S(up, SMALL_SPH, skin, x, 1.5, -0.01, 0, 0, 0, 0.054 * W, 0.08, 0.054 * W));      // bíceps
        p.push(S(fo, G.armF, skin, x, 1.205, 0));
        p.push(S(fo, SMALL_SPH, skin, x, 1.075, 0, 0, 0, 0, 0.033, 0.03, 0.03));                                  // muñeca
        // mangas
        if (shortSleeve) p.push(SM(topHm, up, G.sleeveS, top, x, baggy ? 1.48 : 1.53, 0, 0, 0, 0, W, baggy ? 1 : 0.75, W));
        if (longSleeve) {
            const bagS = baggy || T === "hoodie";
            p.push(SM(topHm, up, bagS ? G.sleeveL : G.sleeveUT, top, x, 1.48, 0, 0, 0, 0, W, 1, W));
            p.push(SM(topHm, fo, bagS ? G.sleeveF : G.sleeveFT, top, x, 1.2, 0, 0, 0, 0, 1, 1, 1));
            p.push(SM(topHm, fo, UNIT_CYL, shade(top, 0.88), x, 1.075, 0, 0, 0, 0, bagS ? 0.06 : 0.052, 0.03, bagS ? 0.06 : 0.052));
        }
        // mano: palma, dedos y pulgar
        const hc = o.gloves ? 0x151515 : skin;
        const hhm = o.gloves ? HM.leather : HM.skin;
        p.push(SM(hhm, ha, UNIT_SPH, hc, x, 1.015, -0.004, 0, 0, 0, 0.019, 0.05, 0.038));
        p.push(SM(hhm, ha, UNIT_SPH, hc, x + sx * 0.002, 0.955, -0.008, 0.12, 0, 0, 0.016, 0.042, 0.034));
        p.push(SM(hhm, ha, UNIT_SPH, hc, x - sx * 0.01, 1.0, -0.036, 0.5, 0, sx * 0.3, 0.012, 0.034, 0.012));
        if (o.watch && sx > 0) p.push(SM(HM.gloss, fo, UNIT_CYL, 0xd8d8d8, x, 1.08, 0, 0, 0, 0, 0.046, 0.022, 0.046));
    }
    return p;
}

// Crea la persona: devuelve la raíz, la malla y los huesos
function buildHuman(o) {
    const geo = mergeSkinned(humanParts(o));
    const bones = {}, list = [];
    for (const name of HUMAN_BONES) {
        const d = BONE_DEF[name];
        const b = new THREE.Bone();
        b.position.set(d[1], d[2], d[3]);
        bones[name] = b;
        list.push(b);
        if (d[0]) bones[d[0]].add(b);
    }
    const mesh = new THREE.SkinnedMesh(geo, humanMaterial());
    mesh.add(bones.hips);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(list));
    mesh.castShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
    const root = new THREE.Group();
    root.add(mesh);
    const s = o.height || 1;
    root.scale.set(s, s, s);
    return { root, mesh, bones, geo, scale: s };
}

const lerpN = (a, b, t) => a + (b - a) * t;

// Postura: caminar, correr, manos arriba, apuntar, teléfono, agacharse
function poseHuman(h, s) {
    const B = h.bones;
    const ph = s.phase || 0, m = s.move || 0, run = s.run ? 1 : 0;
    const sw = Math.sin(ph), cw = Math.cos(ph);
    const cr = s.crouch || 0, up = s.up || 0, aim = s.aim || 0, call = s.call || 0;
    const legA = (0.5 + run * 0.3) * m;
    const breath = Math.sin((s.t || 0) * 2.2) * 0.012;

    B.hips.position.y = 1.02 - cr * 0.4 + Math.abs(sw) * 0.03 * m;
    B.hips.rotation.set(0, sw * 0.1 * m, -sw * 0.035 * m * (1 - run));
    B.spine.rotation.set(cr * 0.3 + run * 0.18 * m + breath, -sw * 0.12 * m, sw * 0.03 * m * (1 - run));
    B.chest.rotation.set(breath, -sw * 0.07 * m, 0);
    B.neck.rotation.set(-cr * 0.2 - run * 0.1 * m, 0, 0);
    B.head.rotation.set(s.lookX || 0, s.look || 0, 0);

    const legs = [[B.thL, B.shinL, B.footL, 1], [B.thR, B.shinR, B.footR, -1]];
    for (const [th, sh, ft, sg] of legs) {
        const a = sw * sg;
        th.rotation.set(a * legA + cr * 1.25, 0, 0);
        sh.rotation.set(-(Math.max(0, cw * sg) * (0.85 + run * 0.6) * m + 0.04) - cr * 2.0, 0, 0);
        ft.rotation.set(cr * 0.75 - a * legA * 0.3, 0, 0);
    }

    if (s.sit) {
        B.hips.position.y = 0.62;
        for (const [th, sh, ft] of [[B.thL, B.shinL, B.footL], [B.thR, B.shinR, B.footR]]) {
            th.rotation.set(1.45, 0, 0);
            sh.rotation.set(-1.4, 0, 0);
            ft.rotation.set(0, 0, 0);
        }
        B.spine.rotation.set(-0.08, 0, 0);
    }
    const armA = (0.42 + run * 0.4) * m;
    let uLx = -sw * armA, uLz = 0.1, fLx = 0.22 + run * 0.9 * m + Math.max(0, sw) * 0.25 * m, fLz = 0, uLy = 0;
    let uRx = sw * armA, uRz = -0.1, fRx = 0.22 + run * 0.9 * m + Math.max(0, -sw) * 0.25 * m, fRz = 0, uRy = 0;
    const two = s.twoHand ? 1 : 0;
    uRx = lerpN(uRx, 1.45, aim); uRz = lerpN(uRz, 0.05, aim); fRx = lerpN(fRx, 0.06, aim);
    uLx = lerpN(uLx, 1.32, aim * two); uLz = lerpN(uLz, 0.55, aim * two); fLx = lerpN(fLx, 0.38, aim * two);
    uLx = lerpN(uLx, 0.25, call); uLz = lerpN(uLz, -0.5, call); fLx = lerpN(fLx, 2.55, call);
    uLx = lerpN(uLx, 0, up); uLz = lerpN(uLz, -1.45, up); fLx = lerpN(fLx, 0.05, up); fLz = lerpN(fLz, -1.55, up);
    uRx = lerpN(uRx, 0, up); uRz = lerpN(uRz, 1.45, up); fRx = lerpN(fRx, 0.05, up); fRz = lerpN(fRz, 1.55, up);
    if (s.reload) { fLx += 0.9; uLx += 0.4; }
    B.upL.rotation.set(uLx, uLy, uLz);
    B.foL.rotation.set(fLx, 0, fLz);
    B.upR.rotation.set(uRx, uRy, uRz);
    B.foR.rotation.set(fRx, 0, fRz);
    B.haL.rotation.set(0, 0, 0);
    B.haR.rotation.set(0, 0, 0);
}

// Letrero con nombre sobre la cabeza (multijugador)
function nameSprite(text, color) {
    const tex = canvasTex(256, 64, (g) => {
        g.fillStyle = "rgba(0,0,0,.55)";
        g.fillRect(0, 8, 256, 48);
        g.fillStyle = color || "#ffffff";
        g.font = "bold 30px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(text, 128, 33, 240);
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.scale.set(1.6, 0.4, 1);
    s.renderOrder = 998;
    return s;
}

// =====================================================================
// EDIFICIOS
// =====================================================================

// Edificio macizo (no se puede entrar)
// Geometría de caja cuya textura se repite según el tamaño real de cada cara
const bGeoCache = new Map();
function facadeGeo(w, h, d, tw, th) {
    const key = [w, h, d, tw, th].join("|");
    let g = bGeoCache.get(key);
    if (g) return g;
    g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        const f = Math.floor(i / 4);
        const fw = f < 2 ? d : w;
        const fh = (f === 2 || f === 3) ? d : h;
        uv.setXY(i, uv.getX(i) * fw / tw, uv.getY(i) * fh / th);
    }
    bGeoCache.set(key, g);
    return g;
}

const styleMats = new Map();
function styleMat(style, color) {
    const key = style + "|" + color;
    let m = styleMats.get(key);
    if (!m) {
        const fm = facadeMaps(style);
        m = new THREE.MeshStandardMaterial({
            map: fm.map, color: tintOf(color, style === 2 ? 0.1 : (style === 1 || style === 4 ? 0.15 : 0.35)),
            roughnessMap: fm.rm, metalnessMap: fm.rm, roughness: 1, metalness: 1,
            normalMap: fm.normal, normalScale: new THREE.Vector2(1.4, 1.4)
        });
        styleMats.set(key, m);
    }
    return m;
}
let storefrontMat = null;

// Edificio macizo (no se puede entrar): locales abajo, pisos con ventanas y azotea con detalles
function createSolidBuilding(o) {
    const { x, z, w, d, h, color, signColor, name } = o;
    const rot = o.rot || 0;
    const hash = Math.abs(Math.round(x * 7 + z * 13));
    const style = o.style !== undefined ? o.style : (h > 28 ? 1 : hash % 4);
    const industrial = style === 5;
    const SF = industrial ? 0 : 4.2;
    const g = new THREE.Group();
    if (!storefrontMat) storefrontMat = new THREE.MeshStandardMaterial({ map: storefrontTexture(), roughness: 0.4, metalness: 0.2 });
    const det = [];
    const trim = style === 1 || style === 4 ? 0x8f9aa2 : (industrial ? 0x6f777d : 0xd9d6ce);

    if (!industrial) {
        const front = new THREE.Mesh(facadeGeo(w + 0.3, SF, d + 0.3, 6, SF), storefrontMat);
        front.position.y = SF / 2;
        g.add(front);
        det.push(P(UNIT_BOX, trim, 0, SF, 0, 0, 0, 0, w + 0.7, 0.35, d + 0.7));
    }
    const roof = (rw, rd, ry) => {
        det.push(P(UNIT_BOX, 0x5d6066, 0, ry + 0.1, 0, 0, 0, 0, rw - 0.1, 0.2, rd - 0.1));
        det.push(P(UNIT_BOX, trim, 0, ry + 0.5, rd / 2 - 0.15, 0, 0, 0, rw + 0.2, 1.0, 0.3));
        det.push(P(UNIT_BOX, trim, 0, ry + 0.5, -rd / 2 + 0.15, 0, 0, 0, rw + 0.2, 1.0, 0.3));
        det.push(P(UNIT_BOX, trim, rw / 2 - 0.15, ry + 0.5, 0, 0, 0, 0, 0.3, 1.0, rd));
        det.push(P(UNIT_BOX, trim, -rw / 2 + 0.15, ry + 0.5, 0, 0, 0, 0, 0.3, 1.0, rd));
    };

    // niveles: los edificios altos se hacen más angostos hacia arriba
    const tiers = [];
    if (h > 60) tiers.push([1, 0.45], [0.8, 0.8], [0.6, 1]);
    else if (h > 24 && hash % 3 === 0) tiers.push([1, 0.62], [0.7, 1]);
    else tiers.push([1, 1]);
    let y0 = SF, topW = w, topD = d;
    const mat1 = styleMat(style, color);
    tiers.forEach(([k, frac], i) => {
        const tw = Math.round(w * k), td = Math.round(d * k);
        const y1 = Math.round(h * frac);
        if (y1 - y0 < 2) return;
        const m = new THREE.Mesh(facadeGeo(tw, y1 - y0, td, 12, 14), i === 0 && h > 60 && style !== 4 ? styleMat(3, color) : mat1);
        m.position.y = y0 + (y1 - y0) / 2;
        g.add(m);
        roof(tw, td, y1);
        // relieve real en la fachada
        const tierH = y1 - y0, midY = y0 + tierH / 2;
        if (style === 0 || style === 2 || style === 3) {
            for (let yy = y0 + 7; yy < y1 - 1.5; yy += 7) det.push(P(UNIT_BOX, trim, 0, yy, 0, 0, 0, 0, tw + 0.4, 0.24, td + 0.4));
            for (const cx of [-1, 1]) for (const cz of [-1, 1]) det.push(P(UNIT_BOX, trim, cx * tw / 2, midY, cz * td / 2, 0, 0, 0, 0.8, tierH, 0.8));
            if (style !== 3) for (const cx of [-1, 1]) det.push(P(UNIT_BOX, trim, cx * tw / 6, midY, td / 2 + 0.12, 0, 0, 0, 0.5, tierH, 0.3));
        } else if (style === 1 || style === 4 || style === 6 || style === 5) {
            const finC = style === 4 ? 0xb89a5e : (style === 5 ? 0x5f676d : (style === 6 ? 0xe2e2de : 0x9aa6ae));
            const step = style === 5 ? 6 : 3;
            const nW = Math.max(2, Math.round(tw / step)), nD = Math.max(2, Math.round(td / step));
            const fin = style === 6 ? 0.45 : 0.18;
            for (let i = 0; i <= nW; i++) {
                const fx = -tw / 2 + i * tw / nW;
                for (const sz of [-1, 1]) det.push(P(UNIT_BOX, finC, fx, midY, sz * (td / 2 + 0.12), 0, 0, 0, fin, tierH, 0.3));
            }
            for (let i = 0; i <= nD; i++) {
                const fz = -td / 2 + i * td / nD;
                for (const sx of [-1, 1]) det.push(P(UNIT_BOX, finC, sx * (tw / 2 + 0.12), midY, fz, 0, 0, 0, 0.3, tierH, fin));
            }
            if (style !== 5) for (let yy = y0 + 14; yy < y1 - 1.5; yy += 14) det.push(P(UNIT_BOX, finC, 0, yy, 0, 0, 0, 0, tw + 0.5, 0.35, td + 0.5));
        }
        if (i > 0) det.push(P(UNIT_BOX, trim, 0, y0 + 0.2, 0, 0, 0, 0, tw + 0.4, 0.4, td + 0.4));
        y0 = y1; topW = tw; topD = td;
    });
    const topY = y0;

    // remate de la azotea
    if (h > 60) {
        if (hash % 3 === 0) {   // helipuerto
            det.push(P(UNIT_CYL, 0x3c4046, 0, topY + 1.3, 0, 0, 0, 0, Math.min(topW, topD) * 0.42, 0.3, Math.min(topW, topD) * 0.42));
            det.push(P(UNIT_BOX, 0xf2f2f2, -1.2, topY + 1.47, 0, 0, 0, 0, 0.5, 0.05, 4));
            det.push(P(UNIT_BOX, 0xf2f2f2, 1.2, topY + 1.47, 0, 0, 0, 0, 0.5, 0.05, 4));
            det.push(P(UNIT_BOX, 0xf2f2f2, 0, topY + 1.47, 0, 0, 0, 0, 2.4, 0.05, 0.5));
            for (let i = 0; i < 8; i++) {
                const a = i / 8 * Math.PI * 2, r = Math.min(topW, topD) * 0.4;
                det.push(P(SMALL_SPH, 0xffd23f, Math.cos(a) * r, topY + 1.5, Math.sin(a) * r, 0, 0, 0, 0.15));
            }
        } else if (hash % 3 === 1) {   // aguja
            det.push(P(UNIT_BOX, trim, 0, topY + 3, 0, 0, 0, 0, topW * 0.5, 6, topD * 0.5));
            det.push(P(UNIT_CYL, 0xc8ccd0, 0, topY + 16, 0, 0, 0, 0, 0.35, 20, 0.35));
            det.push(P(SMALL_SPH, 0xff2020, 0, topY + 26.3, 0, 0, 0, 0, 0.4));
        } else {   // corona piramidal
            det.push(P(new THREE.ConeGeometry(1, 1, 4), style === 4 ? 0xb8975a : trim, 0, topY + 6, 0, 0, Math.PI / 4, 0, topW * 0.72, 12, topD * 0.72));
        }
    } else if (industrial) {
        det.push(P(UNIT_CYL, 0x8a8f94, topW * 0.3, topY + 5, topD * 0.25, 0, 0, 0, 0.8, 10, 0.8));
        det.push(P(UNIT_CYL, 0x5f6368, -topW * 0.25, topY + 1.2, -topD * 0.2, 0, 0, 0, 2.2, 2.4, 2.2));
        for (let i = -1; i <= 1; i++) det.push(P(UNIT_BOX, 0x4a4f55, i * topW * 0.3, topY + 0.6, 0, 0, 0, 0, 2.5, 1.2, topD * 0.6));
    } else {
        det.push(P(UNIT_BOX, 0xb8bcc0, topW * 0.22, topY + 0.7, -topD * 0.2, 0, 0, 0, 1.8, 1.2, 1.4));
        det.push(P(UNIT_BOX, 0x8d9196, topW * 0.22, topY + 1.35, -topD * 0.2, 0, 0, 0, 1.2, 0.1, 1.0));
        if (hash % 2) det.push(P(UNIT_BOX, 0xb8bcc0, -topW * 0.25, topY + 0.6, topD * 0.15, 0, 0, 0, 1.4, 1.0, 1.2));
        if (style === 0 || style === 2) {
            det.push(P(UNIT_CYL, 0x7a5a3a, -topW * 0.2, topY + 2.2, -topD * 0.18, 0, 0, 0, 1.1, 1.8, 1.1));
            det.push(P(UNIT_CYL, 0x5a4028, -topW * 0.2, topY + 3.2, -topD * 0.18, 0, 0, 0, 1.15, 0.2, 1.15));
            for (const lx of [-0.7, 0.7]) for (const lz of [-0.7, 0.7]) det.push(P(UNIT_BOX, 0x333333, -topW * 0.2 + lx, topY + 0.65, -topD * 0.18 + lz, 0, 0, 0, 0.12, 1.1, 0.12));
        }
        if (style === 1) {
            det.push(P(UNIT_CYL, 0xa0a4a8, 0, topY + 4.5, 0, 0, 0, 0, 0.08, 9, 0.08));
            det.push(P(SMALL_SPH, 0xff3030, 0, topY + 9.1, 0, 0, 0, 0, 0.25));
        }
    }

    // anuncio espectacular en algunas azoteas medianas
    if (!industrial && h >= 14 && h <= 45 && hash % 4 === 0) {
        const bw = Math.min(topW * 0.8, 14);
        const bill = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw * 0.375), adMaterial(hash));
        bill.position.set(0, topY + 2 + bw * 0.19, topD * 0.25 + 0.06);
        g.add(bill);
        det.push(P(UNIT_BOX, 0x3a3d42, 0, topY + 2 + bw * 0.19, topD * 0.25 - 0.06, 0, 0, 0, bw + 0.3, bw * 0.375 + 0.3, 0.12));
        for (const lx of [-bw * 0.35, bw * 0.35]) det.push(P(UNIT_BOX, 0x3a3d42, lx, topY + 1, topD * 0.25 - 0.2, 0, 0, 0, 0.2, 2.2, 0.2));
    }

    // entrada
    if (industrial) {
        det.push(P(UNIT_BOX, 0x8d9399, -w * 0.2, 2.6, d / 2 + 0.06, 0, 0, 0, 5, 5.2, 0.1));
        for (let i = 0; i < 9; i++) det.push(P(UNIT_BOX, 0x7a8086, -w * 0.2, 0.3 + i * 0.6, d / 2 + 0.12, 0, 0, 0, 5, 0.05, 0.04));
        det.push(P(UNIT_BOX, 0x2b2624, w * 0.25, 1.4, d / 2 + 0.08, 0, 0, 0, 1.6, 2.8, 0.08));
        det.push(P(UNIT_BOX, 0x3a3d42, -w * 0.2, 0.6, d / 2 + 1.5, 0, 0, 0, 6, 1.2, 3));
    } else {
        det.push(P(UNIT_BOX, 0xe9e9e9, 0, 1.55, d / 2 + 0.17, 0, 0, 0, 2.5, 3.1, 0.08));
        det.push(P(UNIT_BOX, 0x2b2624, 0, 1.45, d / 2 + 0.2, 0, 0, 0, 2.0, 2.9, 0.06));
        det.push(P(UNIT_BOX, 0xc9a24a, 0.7, 1.4, d / 2 + 0.25, 0, 0, 0, 0.08, 0.3, 0.05));
        det.push(P(UNIT_BOX, signColor, 0, 3.3, d / 2 + 0.95, 0.28, 0, 0, Math.min(w * 0.8, 9), 0.12, 1.7));
    }
    g.add(new THREE.Mesh(mergeParts(det), vcMat));

    // solo los lugares importantes llevan letrero (con caja iluminada)
    if (o.sign) {
        const sw = Math.min(w * 0.6, 9);
        const sign = makeSign(name, signColor, sw);
        sign.position.set(0, SF + 1.35, d / 2 + 0.3);
        g.add(sign);
        const back = new THREE.Mesh(UNIT_BOX, mat(0x1c1d20));
        back.scale.set(sw + 0.3, sw / 4 + 0.3, 0.25);
        back.position.set(0, SF + 1.35, d / 2 + 0.15);
        g.add(back);
    }

    g.position.set(x, 0, z);
    g.rotation.y = rot * Math.PI / 2;
    scene.add(g);
    cullables.push(g);

    const odd = rot % 2 === 1;
    const hw = (odd ? d : w) / 2;
    const hd = (odd ? w : d) / 2;
    addCollider(x - hw, x + hw, z - hd, z + hd, h);
    footprints.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, color: o.mapColor || (h > 60 ? "#aab3ba" : (industrial ? "#b0a99a" : "#c9c4b8")) });
    if (o.icon) mapIcons.push({ x, z, type: o.icon });
}

// Posición de un edificio dentro de una manzana, mirando hacia una calle
// side: "S" (+z), "N" (-z), "E" (+x), "W" (-x)
function blockSlot(bx, bz, side, off, d, setback) {
    const sb = setback === undefined ? 3.5 : setback;
    if (side === "S") return { x: bx + off, z: bz + 33 - sb - d / 2, rot: 0 };
    if (side === "N") return { x: bx + off, z: bz - 33 + sb + d / 2, rot: 2 };
    if (side === "E") return { x: bx + 33 - sb - d / 2, z: bz + off, rot: 1 };
    return { x: bx - 33 + sb + d / 2, z: bz + off, rot: 3 };
}

// Punto frente a la puerta de un edificio
function doorPoint(x, z, rot, d, dist) {
    const th = rot * Math.PI / 2;
    const k = d / 2 + (dist || 2.5);
    return v3(x + Math.sin(th) * k, 0, z + Math.cos(th) * k);
}

// Tienda hueca con interior, personal y caja registradora
function createShop(spec) {
    const { type, name, x, z, w, d, h, color, signColor } = spec;
    const rot = spec.rot || 0;
    const hi = spec.hi || 5;          // altura interior
    const t = 0.6;                    // grosor de pared
    const DW = 5.6;                   // ancho de la puerta
    const th = rot * Math.PI / 2;
    const cs = Math.cos(th), sn = Math.sin(th);
    const odd = rot % 2 === 1;
    const cfg = SHOP_CFG[type] || null;

    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = th;
    scene.add(g);

    // coordenadas locales (lx, lz) -> mundo
    const L2W = (lx, lz) => new THREE.Vector3(x + lx * cs + lz * sn, 0, z - lx * sn + lz * cs);

    function box(lx, ly, lz, sx, sy, sz, material, solid, moveH) {
        const m = new THREE.Mesh(texBox(sx, sy, sz, material), material);
        m.position.set(lx, ly, lz);
        g.add(m);
        if (solid) {
            const p = L2W(lx, lz);
            const hx = (odd ? sz : sx) / 2;
            const hz = (odd ? sx : sz) / 2;
            const top = ly + sy / 2;
            m.userData.col = addCollider(p.x - hx, p.x + hx, p.z - hz, p.z + hz, moveH || top, { shootY: top });
        }
        return m;
    }

    const hw = (odd ? d : w) / 2, hd = (odd ? w : d) / 2;
    const bounds = { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, minY: -1, maxY: 3.5 };
    footprints.push({ minX: bounds.minX, maxX: bounds.maxX, minZ: bounds.minZ, maxZ: bounds.maxZ,
        color: type === "guns" ? "#d9a46b" : "#e3c58f" });
    interiors.push({ minX: bounds.minX, maxX: bounds.maxX, minZ: bounds.minZ, maxZ: bounds.maxZ,
        doorOut: L2W(0, d / 2 + 3.5), doorIn: L2W(0, d / 2 - 2.5) });

    const shop = {
        type, name, x, z, cfg, bounds, cashiers: [], guards: [], staff: [], regPos: null,
        tillTotal: 0, left: 0, pending: 0, resetAt: 0, alarmed: false, called: false, threatT: 0, grabbing: -10
    };
    if (cfg) shop.tillTotal = shop.left = Math.round(rnd(cfg.till[0], cfg.till[1]) / 10) * 10;
    mapIcons.push({ x, z, type, shop });

    const wallMat = mat(color);
    const darkMat = mat(0x2d2f34);
    const counterMat = interiorMat(type === "jewel" ? "woodDark" : "wood");
    const topMat = interiorMat(type === "jewel" ? "marbleDark" : "marble");
    const floorColors = { "24h": 0xcfd3d6, "super": 0xd9d5c7, "jewel": 0x2a2430, "guns": 0x6a6a64 };

    // estructura: paredes con hueco para la puerta
    const ih = w / 2 - t;
    const segW = ih - DW / 2;
    const segC = (ih + DW / 2) / 2;
    box(-(w / 2 - t / 2), h / 2, 0, t, h, d, wallMat, true, h);
    box((w / 2 - t / 2), h / 2, 0, t, h, d, wallMat, true, h);
    box(0, h / 2, -(d / 2 - t / 2), w - 2 * t, h, t, wallMat, true, h);
    box(-segC, h / 2, d / 2 - t / 2, segW, h, t, wallMat, true, h);
    box(segC, h / 2, d / 2 - t / 2, segW, h, t, wallMat, true, h);
    box(0, (4.4 + h) / 2, d / 2 - t / 2, DW, h - 4.4, t, wallMat, false);       // dintel
    box(0, 0.06, 0, w - 2 * t, 0.1, d - 2 * t, interiorMat(type === "jewel" ? "marble" : (type === "guns" ? "woodDark" : "tiles")), false);
    void floorColors;
    box(0, hi, 0, w - 2 * t, 0.2, d - 2 * t, mat(0xe8e8e8), false);            // techo interior
    for (const lz of [-d * 0.22, d * 0.22]) box(0, hi - 0.13, lz, w * 0.55, 0.06, 0.8, basic(0xfff6dc), false);
    box(0, h + 0.4, 0, w + 1, 0.8, d + 1, mat(0x51545a), false);               // azotea
    box(0, 4.7, d / 2 + 1.3, DW + 3, 0.18, 2.6, mat(signColor), false);         // toldo

    if (h - hi >= 5) {
        const sh = h - hi - 1.4;
        const sy = hi + 0.7 + sh / 2;
        const ry = Math.max(1, Math.round(sh / 3.6));
        const mF = facadeMat(color, Math.max(1, Math.round(w / 4)), ry);
        const mS = facadeMat(color, Math.max(1, Math.round(d / 4)), ry);
        box(0, sy, d / 2 + 0.04, w - 0.4, sh, 0.1, mF, false);
        box(0, sy, -d / 2 - 0.04, w - 0.4, sh, 0.1, mF, false);
        box(-w / 2 - 0.04, sy, 0, 0.1, sh, d - 0.4, mS, false);
        box(w / 2 + 0.04, sy, 0, 0.1, sh, d - 0.4, mS, false);
    }

    if (segW > 2.5) {
        box(-segC, 2.4, d / 2 + 0.04, segW - 1.2, 2.2, 0.08, glassMat, false);
        box(segC, 2.4, d / 2 + 0.04, segW - 1.2, 2.2, 0.08, glassMat, false);
    }
    const sign = makeSign(name, signColor, Math.min(w * 0.7, 11));
    sign.position.set(0, Math.min(h - 1.2, 6.4), d / 2 + 0.1);
    g.add(sign);

    // ----- muebles -----
    function counter(lx, lz, len) {
        box(lx, 0.55, lz, len, 1.1, 1.3, counterMat, true, 3);
        box(lx, 1.15, lz, len + 0.2, 0.12, 1.5, topMat, false);
    }
    function register(lx, lz) {
        box(lx + 1.5, 1.45, lz, 0.7, 0.5, 0.6, mat(0x1c1c1c), false);
        box(lx + 1.5, 1.75, lz - 0.2, 0.5, 0.3, 0.05, basic(0x59e08a), false);
    }
    function shelf(lx, lz, len, alongZ) {
        box(lx, 0.85, lz, alongZ ? 0.9 : len, 1.7, alongZ ? len : 0.9, darkMat, true, 3).visible = false;
        g.add(furnitureShelfUnit(lx, 0, lz, len, alongZ ? Math.PI / 2 : 0));
    }
    function fridges(lz, len) {
        box(-(w / 2 - t) + 0.45, 1.1, lz, 0.8, 2.2, len, interiorMat("fridge"), true, 3);
    }
    function glassCase(lx, lz, sx, sz) {
        const base = box(lx, 0.45, lz, sx, 0.9, sz, mat(0x24272d), true, 3);
        const glass = box(lx, 1.15, lz, sx - 0.1, 0.5, sz - 0.1, glassMat, false);
        const gems = [];
        for (let i = 0; i < 4; i++) {
            const off = (i - 1.5) * (Math.max(sx, sz) / 4.5);
            const gem = new THREE.Mesh(gemGeo, mat(cpick([0x4fd6ff, 0xff4f8b, 0xfff06a, 0x7dff9a]), { emissive: 0x333333 }));
            gem.position.set(sx > sz ? lx + off : lx, 1.02, sx > sz ? lz : lz + off);
            g.add(gem);
            gems.push(gem);
        }
        const gc = { shop, glass, gems, col: base.userData.col, pos: L2W(lx, lz), broken: false, looted: false,
            progress: 0, value: Math.round(crnd(800, 1400) / 10) * 10 };
        gc.col.shootY = 1.4;
        gc.col.glassCase = gc;
        glassCases.push(gc);
        interactables.push({
            pos: gc.pos, r: Math.max(sx, sz) / 2 + 1.6,
            prompt: () => gc.looted ? null : (gc.broken ? "Mantén E: tomar las joyas" : "E: Romper la vitrina (también puedes dispararle)"),
            use: () => { if (!gc.broken) breakGlass(gc); },
            hold: (dt) => { if (gc.broken && !gc.looted) lootCase(gc, dt); }
        });
    }
    function npcAt(kind, lx, lz, opts) {
        const p = L2W(lx, lz);
        const n = createNpc(Object.assign({ kind, x: p.x, z: p.z, yaw: th + Math.PI, shop }, opts || {}));
        if (kind === "shop") shop.staff.push(n);
        if (kind === "guard") shop.guards.push(n);
        return n;
    }

    if (type === "gas") {
        // techo con bombas de gasolina enfrente
        const cz = d / 2 + 6.5;
        box(0, 5.2, cz, 15, 0.5, 8.5, mat(0xf2f2f2), false);
        box(0, 4.85, cz, 15.2, 0.25, 8.7, mat(0x2e7d32), false);
        for (const px of [-6, 6]) for (const pz of [cz - 3.2, cz + 3.2]) box(px, 2.5, pz, 0.45, 5, 0.45, mat(0xdcdcdc), true, 5);
        for (const px of [-2.6, 2.6]) {
            box(px, 0.15, cz, 1.6, 0.3, 4, mat(0x9a9a94), false);
            box(px, 1.0, cz, 0.7, 1.6, 0.9, mat(0xd84e4e), true, 2);
            box(px, 1.45, cz - 0.46, 0.4, 0.3, 0.02, basic(0x111111), false);
        }
        const gsign = makeSign("GASOLINERA", 0x2e7d32, 4);
        gsign.position.set(-w / 2 + 1, 7.5, d / 2 + 11.5);
        g.add(gsign);
        box(-w / 2 + 1, 3.6, d / 2 + 11.4, 0.3, 7.2, 0.3, mat(0x555555), true);
    }
    if (type === "24h" || type === "gas") {
        counter(5, -3.5, 7);
        register(5, -3.5);
        shelf(-7, -1, 10, true);
        shelf(-3, -1, 8, true);
        shelf(8.6, 3, 6, true);
        fridges(-1, 8);
        g.add(furniturePlant(w / 2 - t - 0.7, 0, d / 2 - t - 0.7, 0.8));
        shop.cashiers.push(npcAt("shop", 5, -5.3, { shirt: 0xd84e4e }));
        npcAt("shop", -5, 0);
        npcAt("shop", 2, 4);
        shop.regPos = L2W(5, -1.6);
    } else if (type === "super") {
        counter(10, -6.5, 10);
        register(10, -6.5);
        for (const sx of [-12, -8, -4, 0]) shelf(sx, -1, 14, true);
        fridges(-1, 14);
        shop.cashiers.push(npcAt("shop", 10, -8.6, { shirt: 0x246c43 }));
        npcAt("shop", -10.5, -1);
        npcAt("shop", -5.5, 1);
        npcAt("shop", 8, 3);
        shop.regPos = L2W(10, -4.2);
    } else if (type === "jewel") {
        counter(0, -3.4, w - 2 * t);
        register(-2, -3.4);
        for (const c of [[-7.5, 3, 1.6, 4.5], [7.5, 3, 1.6, 4.5], [-3.4, 5.2, 2.6, 1.4],
            [3.4, 5.2, 2.6, 1.4], [-10.3, -0.4, 1.3, 3.6], [10.3, -0.4, 1.3, 3.6]]) {
            glassCase(c[0], c[1], c[2], c[3]);
        }
        shop.cashiers.push(npcAt("shop", 0, -5.4, { shirt: 0x5e347d }));
        npcAt("guard", -6, -5.4);
        for (const px of [-w / 2 + 1.2, w / 2 - 1.2]) g.add(furniturePlant(px, 0, -d / 2 + 1.2, 0.9));
        for (const lx of [-6, 0, 6]) { const l = furnitureLamp(lx, hi - 0.1, 2); g.add(l); }
        npcAt("shop", 0, 1.8);
        shop.regPos = L2W(0, -1.7);
    } else if (type === "guns") {
        counter(0, -3.2, w - 2 * t);
        shop.staff.push(npcAt("shop", 0, -5.6, { shirt: 0x6e7b66, hat: 0x3a4a2f }));
        const rz = -(d / 2 - t) + 0.3;
        for (let i = -2; i <= 2; i++) {
            for (const y of [2.4, 3.3]) {
                box(i * 3.6, y, rz, 2.6, 0.14, 0.14, darkMat, false);
                box(i * 3.6 + 1.0, y - 0.12, rz, 0.5, 0.3, 0.12, mat(0x6b4a2b), false);
            }
        }
        box(-8.5, 0.6, 5.5, 2, 1.2, 2, mat(0x5a6b3f), true, 3);
        box(8.5, 0.6, 5.5, 2, 1.2, 2, mat(0x5a6b3f), true, 3);
        box(-8.5, 0.5, 3, 1.4, 1.0, 1.4, mat(0x6b7d4a), true, 3);
        interactables.push({ pos: L2W(0, -1.3), r: 4, prompt: () => "E: Comprar en la Armería", use: () => openShop() });
    }

    if (cfg && shop.regPos) {
        interactables.push({ pos: shop.regPos, r: 6.5, prompt: () => robPrompt(shop), hold: () => { shop.grabbing = elapsed; } });
    }
    shops.push(shop);
    return shop;
}

// Cajero automático (depositar y retirar dinero)
function createAtm(x, z, ry) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(boxGeo(1.2, 2.2, 0.8), mat(0x30343b));
    body.position.y = 1.1;
    g.add(body);
    const screen = new THREE.Mesh(boxGeo(0.8, 0.5, 0.05), basic(0x55d6ff));
    screen.position.set(0, 1.55, -0.43);
    g.add(screen);
    const top = new THREE.Mesh(boxGeo(1.3, 0.3, 0.9), mat(0x2f6fdc));
    top.position.y = 2.35;
    g.add(top);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
    const turned = Math.abs(Math.sin(ry)) > 0.5;
    addCollider(x - (turned ? 0.4 : 0.6), x + (turned ? 0.4 : 0.6), z - (turned ? 0.6 : 0.4), z + (turned ? 0.6 : 0.4), 2.5);
    const fx = -Math.sin(ry), fz = -Math.cos(ry);
    interactables.push({ pos: v3(x + fx * 1.5, 0, z + fz * 1.5), r: 2.2, prompt: () => "E: Usar el cajero automático", use: () => openAtm() });
    mapIcons.push({ x, z, type: "atm" });
    footprints.push({ minX: x - 1.5, maxX: x + 1.5, minZ: z - 1.5, maxZ: z + 1.5, color: null });
}

// =====================================================================
// EL BANCO: blanco, de dos pisos y con sótano para la bóveda
// =====================================================================
const BANK_HOLE = { minX: -59.4, maxX: -55, minZ: -46, maxZ: -28 };   // escalera al sótano

function createBank() {
    const TOP = 13.5;
    const H = TOP - BASE_Y, CY = (TOP + BASE_Y) / 2;
    const white = mat(0xf4f3ee);
    const marble = interiorMat("marble");
    const concrete = interiorMat("concrete");
    const wood = interiorMat("wood");
    const steel = mat(0x8d9096, { metalness: 0.6, roughness: 0.4 });
    const dark = mat(0x2d2f34);
    const goldM = mat(0xd4af37, { metalness: 0.7, roughness: 0.3, emissive: 0x3a2a00 });
    const cashM = interiorMat("cash");
    const railMat = new THREE.MeshStandardMaterial({ color: 0xbfe3ef, transparent: true, opacity: 0.45 });

    function wb(cx, cy, cz, sx, sy, sz, material, collide) {
        const m = new THREE.Mesh(texBox(sx, sy, sz, material), material);
        m.position.set(cx, cy, cz);
        scene.add(m);
        if (collide) {
            const o = collide === true ? {} : collide;
            m.userData.col = addCollider(cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2,
                o.maxY !== undefined ? o.maxY : cy + sy / 2,
                { minY: o.minY !== undefined ? o.minY : cy - sy / 2, shootY: o.shootY, move: o.move, shoot: o.shoot });
        }
        return m;
    }

    // ----- paredes exteriores (del sótano a la azotea) -----
    wb(-59.7, CY, -40, 0.6, H, 32, white, true);
    wb(-20.3, CY, -40, 0.6, H, 32, white, true);
    wb(-40, CY, -55.7, 38.8, H, 0.6, white, true);
    wb(-51.2, CY, -24.3, 16.4, H, 0.6, white, true);
    wb(-28.8, CY, -24.3, 16.4, H, 0.6, white, true);
    wb(-40, (4.6 + TOP) / 2, -24.3, 6, TOP - 4.6, 0.6, white, true);    // encima de la puerta
    wb(-40, BASE_Y / 2, -24.3, 6, -BASE_Y, 0.6, white, true);            // debajo de la puerta (sótano)

    // ----- pisos -----
    wb(-37.8, -0.165, -40, 34.4, 0.47, 30.8, marble, { move: false });    // planta baja
    wb(-57.2, -0.165, -50.7, 4.4, 0.47, 9.4, marble, { move: false });
    wb(-57.2, -0.165, -26.3, 4.4, 0.47, 3.4, marble, { move: false });
    wb(-40, BASE_Y - 0.2, -40, 38.8, 0.4, 30.8, concrete, false);         // sótano
    platforms.push({ minX: -59.4, maxX: -20.6, minZ: -55.4, maxZ: -24.6, y0: BASE_Y });
    wb(-42.4, F2_Y - 0.2, -40, 34, 0.4, 30.8, marble, { move: false });   // segundo piso
    wb(-23, F2_Y - 0.2, -51.7, 4.8, 0.4, 7.4, marble, { move: false });
    wb(-23, F2_Y - 0.2, -26.3, 4.8, 0.4, 3.4, marble, { move: false });
    platforms.push(
        { minX: -59.4, maxX: -25.4, minZ: -55.4, maxZ: -24.6, y0: F2_Y },
        { minX: -25.4, maxX: -20.6, minZ: -55.4, maxZ: -48, y0: F2_Y },
        { minX: -25.4, maxX: -20.6, minZ: -28, maxZ: -24.6, y0: F2_Y }
    );
    wb(-40, TOP - 0.3, -40, 38.8, 0.4, 30.8, mat(0xf0f0f0), false);       // techo interior
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(33.8, 30.6), texMat(interiorMat("carpet").map, 34, 30));
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(-42.4, F2_Y + 0.02, -40);
    scene.add(carpet);
    wb(-40, TOP + 0.3, -40, 41, 0.6, 33, mat(0xdcdcd6), false);           // azotea

    // ----- rampa al sótano (lado izquierdo) -----
    const rampDown = wb(-57.2, -3.15, -37, 4.4, 0.3, Math.hypot(18, 6), concrete, false);
    rampDown.rotation.x = -Math.atan2(6, 18);
    platforms.push({ minX: -59.4, maxX: -55, minZ: -46, maxZ: -28, axis: "z", from: -28, to: -46, y0: 0, y1: BASE_Y });
    groundHoles.push(BANK_HOLE);
    wb(-54.85, 0.55, -37, 0.3, 1.1, 18, railMat, true);
    wb(-57.2, 0.55, -46.15, 4.4, 1.1, 0.3, railMat, true);
    wb(-54.85, -3, -32, 0.3, 6, 8, concrete, true);

    // ----- rampa al segundo piso (lado derecho) -----
    const rampUp = wb(-23, 3.35, -38, 4.8, 0.3, Math.hypot(20, 7), marble, false);
    rampUp.rotation.x = Math.atan2(7, 20);
    platforms.push({ minX: -25.4, maxX: -20.6, minZ: -48, maxZ: -28, axis: "z", from: -28, to: -48, y0: 0, y1: F2_Y });
    wb(-25.55, 3.3, -38, 0.3, 6.6, 20, white, true);
    wb(-25.55, F2_Y + 0.55, -38, 0.3, 1.1, 20, railMat, true);
    wb(-23, F2_Y + 0.55, -28.15, 4.8, 1.1, 0.3, railMat, true);

    // ----- fachada: columnas, pórtico, ventanas y letrero -----
    const colGeo = new THREE.CylinderGeometry(0.7, 0.8, 12.4, 14);
    for (const cx of [-57, -50, -44, -36, -30, -23]) {
        const c = new THREE.Mesh(colGeo, white);
        c.position.set(cx, 6.2, -21.2);
        scene.add(c);
        addCollider(cx - 0.7, cx + 0.7, -21.9, -20.5, 12.4);
    }
    wb(-40, 12.9, -21.5, 41, 1.2, 4.6, white, false);
    wb(-40, F2_Y, -23.9, 40.4, 0.35, 0.3, mat(0xd9d6cc), false);
    wb(-40, 0.03, -16.5, 44, 0.08, 15, marble, false);    // plaza
    const sign = makeSign("BANCO CENTRAL", 0xb08d2a, 16);
    sign.position.set(-40, 12.9, -19.15);
    scene.add(sign);
    for (const wx of [-55.5, -50, -30, -24.5]) {
        wb(wx, 2.7, -23.95, 3, 3.2, 0.1, glassMat, false);
        wb(wx, 10, -23.95, 3, 3.2, 0.1, glassMat, false);
    }
    wb(-40, 10, -23.95, 4, 3.2, 0.1, glassMat, false);
    for (const wz of [-50, -44, -36, -30]) {
        for (const sx of [-60.05, -19.95]) {
            wb(sx, 2.7, wz, 0.1, 3.2, 3, glassMat, false);
            wb(sx, 10, wz, 0.1, 3.2, 3, glassMat, false);
        }
    }

    // ----- vestíbulo (planta baja) -----
    wb(-40, 0.55, -44, 24, 1.1, 1.3, wood, { maxY: 3, shootY: 1.1 });
    wb(-40, 1.15, -44, 24.2, 0.12, 1.5, marble, false);
    for (const px of [-48, -32]) wb(px, F2_Y / 2, -33, 1.2, F2_Y, 1.2, mat(0xcfc7b8), true);
    for (const rx of [-46, -40, -34]) {
        wb(rx, 1.45, -44, 0.7, 0.5, 0.6, mat(0x1c1c1c), false);
        wb(rx, 1.75, -44.2, 0.5, 0.3, 0.05, basic(0x59e08a), false);
    }
    wb(-40, 0.6, -44.66, 24, 1.0, 0.04, interiorMat("panel"), false);
    for (let i = 0; i <= 6; i++) wb(-52 + i * 4, 1.9, -44.3, 0.06, 1.4, 0.06, mat(0xd4af37, { metalness: 0.8, roughness: 0.3 }), false);
    wb(-40, 1.9, -44.3, 24, 1.4, 0.03, glassMat, false);
    wb(-40, 2.62, -44.3, 24.2, 0.06, 0.12, mat(0xd4af37, { metalness: 0.8, roughness: 0.3 }), false);
    for (const rx of [-46, -40, -34]) {
        scene.add(furnitureMonitor(rx - 0.8, 1.21, -44.1, Math.PI));
        scene.add(furnitureChair(rx, 0, -46.9, Math.PI));
    }
    scene.add(furnitureSofa(-51.5, 0, -29.5, 0, 0x5a1f24));
    scene.add(furnitureSofa(-28.5, 0, -29.5, 0, 0x5a1f24));
    for (const [px, pz] of [[-54, -26], [-26.5, -26], [-54, -43], [-26.5, -43]]) scene.add(furniturePlant(px, 0, pz, 1.1));
    for (const sx of [-42.2, -37.8]) scene.add(furnitureStanchion(sx, 0, -38.5, 5, Math.PI / 2));
    for (const lx of [-46, -34]) for (const lz of [-30, -38]) scene.add(furnitureLamp(lx, F2_Y - 0.4, lz));
    const logo = makeSign("BANCO CENTRAL", 0x1b3a2a, 8);
    logo.position.set(-40, 4.6, -55.35);
    scene.add(logo);
    for (const wx of [-59.35, -20.65]) {
        const pnl = new THREE.Mesh(texBox(0.04, 1.3, 30.8, interiorMat("panel")), interiorMat("panel"));
        pnl.position.set(wx, 0.65, -40);
        scene.add(pnl);
    }
    createAtm(-48, -25.1, 0);

    const shop = {
        type: "bank", name: "BANCO", x: -40, z: -40, cfg: SHOP_CFG.bank,
        bounds: { minX: -60, maxX: -20, minZ: -56, maxZ: -24, minY: -1, maxY: 3.5 },
        cashiers: [], guards: [], staff: [], regPos: v3(-40, 0, -41.5),
        tillTotal: 0, left: 0, pending: 0, resetAt: 0, alarmed: false, called: false, threatT: 0, grabbing: -10
    };
    shop.tillTotal = shop.left = Math.round(rnd(shop.cfg.till[0], shop.cfg.till[1]) / 10) * 10;
    bankShop = shop;
    shops.push(shop);
    mapIcons.push({ x: -40, z: -40, type: "bank", shop });
    footprints.push({ minX: -62, maxX: -18, minZ: -56, maxZ: -9, color: "#ffffff" });
    interiors.push({
        minX: -60, maxX: -20, minZ: -56, maxZ: -24,
        doorOut: v3(-40, 0, -18), doorIn: v3(-40, 0, -28),
        downTop: v3(-57.2, 0, -26.8), downBot: v3(-57.2, 0, -45.2), downOff: v3(-50, 0, -42),
        upBot: v3(-23, 0, -26.8), upTop: v3(-23, 0, -50)
    });

    const staffAt = (x, z, yawV, opts) => {
        const n = createNpc(Object.assign({ kind: "shop", x, z, yaw: yawV, shop }, opts || {}));
        shop.staff.push(n);
        return n;
    };
    const guardAt = (x, y, z, yawV) => {
        const n = createNpc({ kind: "guard", x, y, z, yaw: yawV, shop });
        shop.guards.push(n);
        return n;
    };
    for (const cx of [-46, -40, -34]) shop.cashiers.push(staffAt(cx, -46, Math.PI, { shirt: 0xffffff }));
    staffAt(-44, -36, 0);
    staffAt(-37, -38, 0.5);
    staffAt(-31, -40, -0.4);
    interactables.push({ pos: shop.regPos, r: 7, prompt: () => robPrompt(shop), hold: () => { shop.grabbing = elapsed; } });
    guardAt(-52, 0, -30, Math.PI);
    guardAt(-28.5, 0, -30.5, Math.PI);

    // ----- segundo piso: oficinas y caja fuerte del gerente -----
    for (const [dx, dz] of [[-50, -36], [-40, -36], [-50, -46], [-36, -46]]) {
        wb(dx, F2_Y + 0.74, dz, 2.6, 0.06, 1.3, wood, { maxY: F2_Y + 3, shootY: F2_Y + 0.8, minY: F2_Y });
        wb(dx - 1.2, F2_Y + 0.37, dz, 0.06, 0.72, 1.2, wood, false);
        wb(dx + 1.2, F2_Y + 0.37, dz, 0.06, 0.72, 1.2, wood, false);
        wb(dx, F2_Y + 0.4, dz - 0.6, 2.4, 0.6, 0.04, wood, false);
        scene.add(furnitureMonitor(dx, F2_Y + 0.77, dz - 0.25, Math.PI));
        scene.add(furnitureChair(dx, F2_Y, dz + 0.95, 0));
    }
    for (const [px, pz] of [[-58.5, -26], [-58.5, -54.5], [-27, -54.5]]) scene.add(furniturePlant(px, F2_Y, pz, 1.1));
    wb(-45, F2_Y + 1.1, -55.1, 6, 2.2, 0.5, interiorMat("woodDark"), false);
    scene.add(furnitureSofa(-30, F2_Y, -30, Math.PI, 0x2f3a4a));
    wb(-55.5, F2_Y + 0.9, -53.6, 2, 1.8, 1.4, steel, { minY: F2_Y, maxY: F2_Y + 3, shootY: F2_Y + 1.8 });
    wb(-55.5, F2_Y + 1, -52.85, 0.3, 0.3, 0.1, goldM, false);
    const safe = { taken: false, progress: 0, value: Math.round(rnd(2500, 5000) / 10) * 10 };
    interactables.push({
        pos: v3(-55.5, 0, -51.6), y: F2_Y, r: 2.5,
        prompt: () => safe.taken ? null : "Mantén E: abrir la caja fuerte del gerente",
        hold: (dt) => {
            if (safe.taken) return;
            safe.progress += dt / 5;
            showHold("Abriendo la caja fuerte…", safe.progress);
            if (!shop.alarmed) { shop.alarmed = true; shop.resetAt = elapsed + 400; triggerAlarm(4, 25, "🚨 ¡Alarma del banco!"); }
            if (safe.progress >= 1) {
                safe.taken = true;
                addLoot(safe.value, "de la caja fuerte");
            }
        }
    });
    guardAt(-45, F2_Y, -40, 0);
    guardAt(-34, F2_Y, -51, Math.PI / 2);

    // ----- sótano: pasillo y bóveda -----
    for (const lx of [-50, -40, -30]) wb(lx, -0.5, -36, 3, 0.15, 0.6, basic(0xfff2c0), false);
    wb(-50.7, -3, -46.7, 17.4, 6, 0.6, concrete, true);
    wb(-29.3, -3, -46.7, 17.4, 6, 0.6, concrete, true);
    wb(-40, -0.6, -46.7, 4, 1.2, 0.6, concrete, false);
    for (const [cx, cz] of [[-30, -30], [-26, -42]]) wb(cx, BASE_Y + 0.6, cz, 1.6, 1.2, 1.6, wood, { minY: BASE_Y, maxY: BASE_Y + 3, shootY: BASE_Y + 1.2 });
    guardAt(-32, BASE_Y, -36, Math.PI / 2);

    const doorCol = addCollider(-42, -38, -47, -46.4, 0, { minY: BASE_Y });
    const hinge = new THREE.Group();
    hinge.position.set(-42, BASE_Y + 2.7, -46.05);
    scene.add(hinge);
    const doorBox = new THREE.Mesh(boxGeo(4.1, 5.4, 0.5), steel);
    doorBox.position.set(2.05, 0, 0);
    hinge.add(doorBox);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 28), mat(0xa9acb2, { metalness: 0.7, roughness: 0.3 }));
    disk.rotation.x = Math.PI / 2;
    disk.position.set(2.05, 0, 0.32);
    hinge.add(disk);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.1, 8, 24), dark);
    wheel.position.set(2.05, 0, 0.5);
    hinge.add(wheel);

    // botín dentro de la bóveda
    const piles = [];
    for (const [px, pz] of [[-53, -52], [-46, -53], [-34, -53], [-27, -52]]) {
        const meshes = [];
        meshes.push(wb(px, BASE_Y + 0.08, pz, 2.6, 0.16, 1.4, interiorMat("woodLight"), false));
        for (let i = 0; i < 3; i++) {
            meshes.push(wb(px - 0.8 + i * 0.8, BASE_Y + 0.5, pz, 0.7, 0.68, 1.2, cashM, false));
            for (let j = 0; j < 3; j++) meshes.push(wb(px - 0.95 + i * 0.8 + j * 0.15, BASE_Y + 0.92, pz - 0.2, 0.13, 0.1, 0.55, goldM, false));
            meshes.push(wb(px - 0.88 + i * 0.8, BASE_Y + 1.02, pz - 0.2, 0.13, 0.1, 0.55, goldM, false));
        }
        const pile = { meshes, taken: false, progress: 0, value: Math.round(rnd(3500, 6500) / 10) * 10 };
        piles.push(pile);
        interactables.push({
            pos: v3(px, 0, pz + 1.6), y: BASE_Y, r: 2.6,
            prompt: () => (!bankVault.open || pile.taken) ? null : "Mantén E: llenar la bolsa con el botín",
            hold: (dt) => {
                if (!bankVault.open || pile.taken) return;
                pile.progress += dt / 3.5;
                showHold("Llenando la bolsa…", pile.progress);
                if (pile.progress >= 1) {
                    pile.taken = true;
                    pile.meshes.forEach((m) => { m.visible = false; });
                    addLoot(pile.value * (heist && heist.id === "bank" ? 2 : 1), "de la bóveda");
                    netEmit("pile", { i: piles.indexOf(pile) });
                }
            }
        });
    }
    wb(-59.15, BASE_Y + 1.8, -51.2, 0.4, 3.6, 8, interiorMat("deposit"), false);
    wb(-20.85, BASE_Y + 1.8, -51.2, 0.4, 3.6, 8, interiorMat("deposit"), false);
    wb(-40, BASE_Y + 1.8, -55.15, 38, 3.6, 0.4, interiorMat("deposit"), false);
    for (const dx of [-50, -30]) wb(dx, BASE_Y + 1.8, -24.85, 14, 3.6, 0.4, interiorMat("deposit"), false);

    bankVault = { open: false, doorCol, hinge, bomb: null, piles };
    interactables.push({
        pos: v3(-40, 0, -45.2), y: BASE_Y, r: 3,
        prompt: () => {
            if (bankVault.open) return null;
            if (bankVault.bomb) return "¡Aléjate! La carga va a explotar";
            if (inv.bombs <= 0) return "Bóveda cerrada: necesitas una carga explosiva (cómprala en la Armería)";
            return "E: Colocar la carga explosiva en la bóveda";
        },
        use: () => plantBomb()
    });
}

// =====================================================================
// AUTOS (estacionados, tráfico, patrullas y el que tú manejas)
// =====================================================================
let carParts = null;

// Forma de cada modelo: largo, alto de carrocería, altura del piso, cabina...
const CAR_SHAPE = {
    car:    { L: 4.3, bh: 0.72, base: 0.45, cl: 2.2, ch: 0.72, cz: 0.15, W: 2.4, wr: 0.45 },
    police: { L: 4.3, bh: 0.72, base: 0.45, cl: 2.2, ch: 0.72, cz: 0.15, W: 2.4, wr: 0.45 },
    fbi:    { L: 4.6, bh: 0.9, base: 0.5, cl: 2.7, ch: 0.8, cz: 0.3, W: 2.45, wr: 0.5 },
    muscle: { L: 4.5, bh: 0.68, base: 0.42, cl: 1.95, ch: 0.6, cz: 0.4, W: 2.45, wr: 0.47, scoop: true, stripes: true },
    sport:  { L: 4.4, bh: 0.55, base: 0.36, cl: 1.9, ch: 0.56, cz: 0.3, W: 2.45, wr: 0.43, spoiler: 0.4 },
    suv:    { L: 4.8, bh: 1.0, base: 0.58, cl: 3.0, ch: 0.85, cz: 0.4, W: 2.6, wr: 0.55, rack: true },
    super:  { L: 4.5, bh: 0.46, base: 0.3, cl: 1.7, ch: 0.5, cz: 0.3, W: 2.5, wr: 0.42, spoiler: 0.55, wedge: true }
};
const carGeoCache = new Map();
function carGeometry(color, kind) {
    const key = kind + "|" + color;
    let cg = carGeoCache.get(key);
    if (cg) return cg;
    const paint = [], rest = [];
    const glass = 0x1c2a34, black = 0x151515, chrome = 0xc9ccd1, rubber = 0x1b1b1b;
    const k = CAR_KINDS[kind];
    let wheelX = 1.2, wheelZ = 1.35, wr = 0.45;
    if (kind === "swat" || kind === "armored") {
        const arm = kind === "armored";
        const Lz = arm ? 6.8 : 5.6;
        paint.push(P(UNIT_BOX, color, 0, 0.95, 0, 0, 0, 0, 2.8, 0.9, Lz));
        paint.push(P(UNIT_BOX, color, 0, 2.4, arm ? 1.0 : 0.8, 0, 0, 0, 2.85, arm ? 2.2 : 1.95, arm ? 4.6 : 3.8));
        paint.push(P(UNIT_BOX, color, 0, 1.95, arm ? -2.4 : -1.85, 0, 0, 0, 2.7, 1.1, 1.8));
        rest.push(P(UNIT_BOX, glass, 0, 2.05, arm ? -3.31 : -2.76, -0.12, 0, 0, 2.45, 0.75, 0.06));
        for (const sx of [-1, 1]) rest.push(P(UNIT_BOX, glass, sx * 1.36, 2.1, arm ? -2.4 : -1.85, 0, 0, 0, 0.05, 0.6, 1.25));
        rest.push(P(UNIT_BOX, black, 0, 0.55, -Lz / 2 - 0.07, 0, 0, 0, 2.9, 0.35, 0.3));
        rest.push(P(UNIT_BOX, black, 0, 0.55, Lz / 2 + 0.07, 0, 0, 0, 2.9, 0.35, 0.3));
        rest.push(P(UNIT_BOX, 0x111111, 0, 2.3, Lz / 2 - 0.09, 0, 0, 0, 0.04, 1.7, 0.02));
        for (const sx of [-0.8, 0.8]) rest.push(P(UNIT_BOX, 0xfff6cc, sx, 1.1, -Lz / 2 - 0.03, 0, 0, 0, 0.5, 0.22, 0.06));
        for (const sx of [-1.1, 1.1]) rest.push(P(UNIT_BOX, 0xc81d1d, sx, 1.2, Lz / 2 + 0.03, 0, 0, 0, 0.35, 0.25, 0.06));
        if (arm) {
            for (const sx of [-1, 1]) rest.push(P(UNIT_BOX, 0x2e7d32, sx * 1.43, 2.6, 1.0, 0, 0, 0, 0.02, 0.5, 3.6));
            rest.push(P(UNIT_BOX, 0x9aa0a6, 0, 2.4, Lz / 2 - 0.05, 0, 0, 0, 2.6, 2.0, 0.08));
        }
        wheelX = 1.3; wheelZ = arm ? 2.4 : 1.9; wr = 0.55;
    } else {
        const sh = CAR_SHAPE[kind] || CAR_SHAPE.car;
        const { L, bh, base, cl, ch, cz, W } = sh;
        const top = base + bh;
        wr = sh.wr;
        paint.push(P(UNIT_BOX, color, 0, base + bh / 2, 0, 0, 0, 0, W, bh, L));
        paint.push(P(UNIT_BOX, color, 0, top + 0.04, -L * 0.33, sh.wedge ? -0.12 : -0.06, 0, 0, W - 0.1, 0.1, L * 0.3));
        rest.push(P(UNIT_BOX, glass, 0, top + ch / 2, cz, 0, 0, 0, W - 0.35, ch, cl));
        paint.push(P(UNIT_BOX, color, 0, top + ch + 0.04, cz, 0, 0, 0, W - 0.4, 0.09, cl - 0.25));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            paint.push(P(UNIT_BOX, color, sx * (W / 2 - 0.22), top + ch / 2, cz + sz * (cl / 2 - 0.06), 0, 0, 0, 0.1, ch, 0.12));
        }
        rest.push(P(UNIT_BOX, black, 0, base + 0.08, -L / 2 - 0.05, 0, 0, 0, W + 0.05, 0.28, 0.2));
        rest.push(P(UNIT_BOX, black, 0, base + 0.08, L / 2 + 0.05, 0, 0, 0, W + 0.05, 0.28, 0.2));
        rest.push(P(UNIT_BOX, 0x0f0f0f, 0, base + bh * 0.45, -L / 2 - 0.01, 0, 0, 0, 1.0, 0.22, 0.04));
        for (const sx of [-0.78, 0.78]) {
            rest.push(P(UNIT_BOX, 0xfff6cc, sx, base + bh * 0.62, -L / 2 - 0.02, 0, 0, 0, 0.5, 0.18, 0.05));
            rest.push(P(UNIT_BOX, 0xc81d1d, sx, base + bh * 0.62, L / 2 + 0.02, 0, 0, 0, 0.5, 0.18, 0.05));
        }
        for (const sx of [-1, 1]) {
            rest.push(P(UNIT_BOX, black, sx * (W / 2 + 0.05), top + 0.1, -0.85 + cz, 0, 0, 0, 0.18, 0.14, 0.08));
            rest.push(P(UNIT_BOX, 0x222222, sx * (W / 2 + 0.005), base + bh * 0.6, 0.15, 0, 0, 0, 0.02, 0.06, 0.25));
        }
        if (sh.scoop) paint.push(P(UNIT_BOX, color, 0, top + 0.16, -L * 0.3, 0, 0, 0, 0.7, 0.16, 0.9));
        if (sh.stripes) for (const sx of [-0.25, 0.25]) rest.push(P(UNIT_BOX, 0xf2f2f2, sx, top + 0.1, -L * 0.05, 0, 0, 0, 0.22, 0.02, L * 0.95));
        if (sh.spoiler) {
            rest.push(P(UNIT_BOX, black, 0, top + sh.spoiler, L / 2 - 0.3, 0, 0, 0, W - 0.2, 0.06, 0.45));
            for (const sx of [-0.8, 0.8]) rest.push(P(UNIT_BOX, black, sx, top + sh.spoiler / 2, L / 2 - 0.3, 0, 0, 0, 0.08, sh.spoiler, 0.1));
        }
        if (sh.rack) for (const sx of [-0.8, 0.8]) rest.push(P(UNIT_BOX, 0x333333, sx, top + ch + 0.14, cz, 0, 0, 0, 0.06, 0.06, cl - 0.4));
        if (kind === "police") {
            rest.push(P(UNIT_BOX, 0xffffff, 0, base + bh * 0.5, 0.15, 0, 0, 0, W + 0.03, bh * 0.62, 2.0));
            rest.push(P(UNIT_BOX, 0xd4af37, W / 2 + 0.02, base + bh * 0.55, 0.15, 0, 0, 0, 0.02, 0.28, 0.28));
            rest.push(P(UNIT_BOX, 0xd4af37, -W / 2 - 0.02, base + bh * 0.55, 0.15, 0, 0, 0, 0.02, 0.28, 0.28));
        }
        wheelX = W / 2; wheelZ = L * 0.31;
    }
    for (const sx of [-1, 1]) {
        for (const fz of [-1, 1]) {
            rest.push(P(UNIT_CYL, rubber, sx * wheelX, wr, fz * wheelZ, 0, 0, Math.PI / 2, wr, 0.34, wr));
            rest.push(P(UNIT_CYL, chrome, sx * (wheelX + 0.17), wr, fz * wheelZ, 0, 0, Math.PI / 2, wr * 0.6, 0.04, wr * 0.6));
            for (let i = 0; i < 5; i++) {
                const a = i / 5 * Math.PI * 2;
                rest.push(P(UNIT_BOX, 0x8a8e93, sx * (wheelX + 0.19), wr + Math.cos(a) * wr * 0.3, fz * wheelZ + Math.sin(a) * wr * 0.3, a, 0, 0, 0.03, wr * 0.5, 0.06));
            }
        }
    }
    cg = { paint: mergeParts(paint), rest: mergeParts(rest) };
    carGeoCache.set(key, cg);
    return cg;
}

function buildCar(color, kind) {
    kind = kind || "car";
    const cg = carGeometry(color, kind);
    const car = new THREE.Group();
    const m1 = new THREE.Mesh(cg.paint, vcPaint);
    const m2 = new THREE.Mesh(cg.rest, vcMat);
    m1.castShadow = m2.castShadow = true;
    m1.receiveShadow = m2.receiveShadow = true;
    car.add(m1);
    car.add(m2);
    if (kind === "swat") {
        for (const sx of [-1, 1]) {
            const sg = makeSign("SWAT", 0x15171a, 2.6);
            sg.position.set(sx * 1.39, 2.4, 0.8);
            sg.rotation.y = sx * Math.PI / 2;
            car.add(sg);
        }
    }
    if (kind !== "car") {
        const red = new THREE.MeshBasicMaterial({ color: 0x440000 });
        const blue = new THREE.MeshBasicMaterial({ color: 0x000044 });
        const add = (m, x, y, z, sx, sy, sz) => {
            const me = new THREE.Mesh(UNIT_BOX, m);
            me.scale.set(sx, sy, sz);
            me.position.set(x, y, z);
            car.add(me);
        };
        if (kind === "fbi") {
            add(red, -0.5, 1.05, -2.36, 0.5, 0.15, 0.08);
            add(blue, 0.5, 1.05, -2.36, 0.5, 0.15, 0.08);
            add(red, -0.3, 1.95, -0.95, 0.35, 0.1, 0.1);
            add(blue, 0.3, 1.95, -0.95, 0.35, 0.1, 0.1);
        } else {
            const roofY = kind === "swat" ? 3.4 : 2.0;
            const rz = kind === "swat" ? -0.9 : 0.15;
            add(mat(0x222222), 0, roofY - 0.08, rz, 1.6, 0.06, 0.4);
            add(red, -0.42, roofY + 0.04, rz, 0.7, 0.18, 0.38);
            add(blue, 0.42, roofY + 0.04, rz, 0.7, 0.18, 0.38);
        }
        car.userData.siren = [red, blue];
    }
    return car;
}

// ---------- INTERIOR DEL AUTO (solo el que manejas) ----------
let interior = null;
function buildInterior(c) {
    removeInterior();
    const k = CAR_KINDS[c.kind];
    const s = k.seat;
    const sx = s[0], sy = s[1], sz = s[2];
    const g = new THREE.Group();
    const parts = [];
    const dash = 0x24262a, soft = 0x3a3c40, seatC = c.kind === "police" ? 0x1e2430 : (c.kind === "super" || c.kind === "sport" ? 0x7a1d1d : 0x2f2a26);
    const liner = 0xb8b2a6;
    const shape = CAR_SHAPE[c.kind] || {};
    const halfW = (shape.W || 2.6) / 2 - 0.22;
    // tablero
    parts.push(P(UNIT_BOX, dash, 0, sy - 0.42, sz - 1.25, 0, 0, 0, halfW * 2, 0.32, 0.5));
    parts.push(P(UNIT_BOX, soft, 0, sy - 0.24, sz - 1.12, -0.35, 0, 0, halfW * 2, 0.06, 0.36));
    parts.push(P(UNIT_BOX, dash, sx, sy - 0.17, sz - 1.12, -0.5, 0, 0, 0.5, 0.18, 0.12));
    parts.push(P(UNIT_BOX, 0x16181b, 0.1, sy - 0.55, sz - 0.65, 0, 0, 0, 0.34, 0.3, 0.9));
    parts.push(P(UNIT_BOX, 0x111111, 0.1, sy - 0.36, sz - 0.5, 0, 0, 0, 0.06, 0.12, 0.06));
    parts.push(P(SMALL_SPH, 0x222222, 0.1, sy - 0.28, sz - 0.5, 0, 0, 0, 0.045));
    for (const vx of [-halfW + 0.15, halfW - 0.15]) parts.push(P(UNIT_BOX, 0x0d0d0d, vx, sy - 0.3, sz - 1.05, 0, 0, 0, 0.14, 0.08, 0.04));
    // asientos
    for (const ax of [sx, -sx]) {
        parts.push(P(UNIT_BOX, seatC, ax, sy - 0.85, sz + 0.05, 0, 0, 0, 0.55, 0.18, 0.6));
        parts.push(P(UNIT_BOX, seatC, ax, sy - 0.35, sz + 0.38, -0.15, 0, 0, 0.55, 0.85, 0.16));
        parts.push(P(UNIT_BOX, seatC, ax, sy + 0.18, sz + 0.42, -0.1, 0, 0, 0.28, 0.2, 0.12));
    }
    parts.push(P(UNIT_BOX, seatC, 0, sy - 0.4, sz + 1.25, -0.1, 0, 0, halfW * 2 - 0.1, 0.7, 0.2));
    // puertas, techo y espejo
    for (const side of [-1, 1]) {
        parts.push(P(UNIT_BOX, soft, side * halfW, sy - 0.55, sz + 0.1, 0, 0, 0, 0.08, 0.5, 1.9));
        parts.push(P(UNIT_BOX, dash, side * (halfW - 0.06), sy - 0.38, sz + 0.1, 0, 0, 0, 0.1, 0.06, 0.6));
        parts.push(P(UNIT_BOX, 0x9a9a9a, side * (halfW - 0.05), sy - 0.25, sz - 0.25, 0, 0, 0, 0.03, 0.04, 0.12));
    }
    parts.push(P(UNIT_BOX, liner, 0, sy + 0.35, sz + 0.3, 0, 0, 0, halfW * 2, 0.04, 2.0));
    parts.push(P(UNIT_BOX, 0x111111, 0, sy + 0.24, sz - 0.9, 0, 0, 0, 0.26, 0.07, 0.03));
    parts.push(P(UNIT_BOX, 0x6f8ca0, 0, sy + 0.24, sz - 0.885, 0, 0, 0, 0.24, 0.055, 0.005));
    for (const vx of [-0.35, 0.35]) parts.push(P(UNIT_BOX, liner, sx + vx + 0.45, sy + 0.3, sz - 0.75, 0.2, 0, 0, 0.4, 0.03, 0.22));
    const base = new THREE.Mesh(mergeParts(parts), vcMat);
    g.add(base);

    // velocímetro (se redibuja mientras manejas)
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 128;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshBasicMaterial({ map: tex }));
    gauge.position.set(sx, sy - 0.15, sz - 1.17);
    gauge.rotation.x = -0.5;
    g.add(gauge);
    // pantalla central con el radar
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.17), new THREE.MeshBasicMaterial({ color: 0x0a1a24 }));
    scr.position.set(0.1, sy - 0.28, sz - 1.0);
    scr.rotation.x = -0.35;
    g.add(scr);

    // volante con tus manos
    const wheel = new THREE.Group();
    wheel.position.set(sx, sy - 0.25, sz - 0.82);
    wheel.rotation.x = -0.42;
    const wm = mat(0x111111, { roughness: 0.5 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 28), wm);
    wheel.add(rim);
    for (const a of [0, Math.PI * 0.85, Math.PI * 1.15 + Math.PI * 0.85]) {
        const sp = new THREE.Mesh(UNIT_BOX, wm);
        sp.scale.set(0.17, 0.025, 0.02);
        sp.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0);
        sp.rotation.z = a;
        wheel.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), wm);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), mat(0xc9ccd1, { metalness: 0.8, roughness: 0.3 }));
    logo.position.z = 0.025;
    wheel.add(logo);
    const skinM = mat(0xf2bd91, { roughness: 0.7 });
    const sleeveM = mat(profileShirt(), { roughness: 0.9 });
    for (const side of [-1, 1]) {
        const hnd = new THREE.Group();
        hnd.position.set(side * 0.18, 0.04, 0.02);
        const palm = new THREE.Mesh(UNIT_SPH, skinM);
        palm.scale.set(0.04, 0.055, 0.035);
        hnd.add(palm);
        const arm = new THREE.Mesh(UNIT_CYL, sleeveM);
        arm.scale.set(0.05, 0.55, 0.05);
        arm.position.set(side * 0.12, -0.2, 0.25);
        arm.rotation.set(-0.9, 0, side * 0.5);
        hnd.add(arm);
        wheel.add(hnd);
    }
    g.add(wheel);

    // vidrio del parabrisas (se ve el reflejo)
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, 0.75), new THREE.MeshStandardMaterial({ color: 0x9fc3d6, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.9, side: THREE.DoubleSide }));
    ws.position.set(0, sy + 0.02, sz - 1.32);
    ws.rotation.x = 0.55;
    g.add(ws);

    c.mesh.add(g);
    interior = { g, wheel, tex, cv, t: 0, car: c };
}

function removeInterior() {
    if (!interior) return;
    interior.car.mesh.remove(interior.g);
    interior = null;
}

function updateInterior(dt) {
    if (!interior || !vehicle) return;
    interior.wheel.rotation.z = vehicle.steer * 1.4;
    interior.t -= dt;
    if (interior.t > 0) return;
    interior.t = 0.1;
    const g = interior.cv.getContext("2d");
    const kmh = Math.abs(vehicle.speed) * 3.6;
    g.fillStyle = "#0b0c0e";
    g.fillRect(0, 0, 256, 128);
    const dial = (cx, val, max, label, col) => {
        g.strokeStyle = "#444";
        g.lineWidth = 6;
        g.beginPath(); g.arc(cx, 72, 48, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
        g.strokeStyle = col;
        g.beginPath(); g.arc(cx, 72, 48, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * Math.min(1, val / max)); g.stroke();
        const a = Math.PI * 0.8 + Math.PI * 1.4 * Math.min(1, val / max);
        g.strokeStyle = "#ff3030";
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(cx, 72); g.lineTo(cx + Math.cos(a) * 40, 72 + Math.sin(a) * 40); g.stroke();
        g.fillStyle = "#ddd";
        g.font = "bold 18px Arial";
        g.textAlign = "center";
        g.fillText(label, cx, 110);
    };
    dial(64, kmh, 240, Math.round(kmh) + " km/h", "#4fc3f7");
    dial(192, 800 + (Math.abs(vehicle.speed) % 12) * 500, 7000, "RPM", "#ffb74d");
    interior.tex.needsUpdate = true;
}

function makeCar(x, z, heading, color, kind) {
    kind = kind || "car";
    const k = CAR_KINDS[kind];
    const mesh = buildCar(color, kind);
    scene.add(mesh);
    const c = {
        mesh, kind, color, x, z, heading, speed: 0, steer: 0, hw: k.hw, hl: k.hl, mode: "parked",
        col: addCollider(0, 0, 0, 0, k.top, { dynamic: true }), siren: mesh.userData.siren || null,
        maxSpeed: k.speed, armor: 0
    };
    c.col.car = true;
    c.col.carRef = c;
    c.hp = CAR_HP[kind] || 260;
    placeCar(c);
    cars.push(c);
    setCarMoving(c, false);
    return c;
}

function placeCar(c) {
    c.mesh.position.set(c.x, 0, c.z);
    c.mesh.rotation.y = c.heading;
    const s = Math.abs(Math.sin(c.heading)), co = Math.abs(Math.cos(c.heading));
    const ex = co * c.hw + s * c.hl, ez = s * c.hw + co * c.hl;
    c.col.minX = c.x - ex; c.col.maxX = c.x + ex;
    c.col.minZ = c.z - ez; c.col.maxZ = c.z + ez;
}

// Un auto quieto se guarda en la rejilla (más rápido); uno que se mueve, no
function setCarMoving(c, moving) {
    const col = c.col;
    if (moving === col.dynamic) return;
    removeCollider(col);
    col.dynamic = moving;
    colliders.push(col);
    if (moving) dynColliders.push(col);
    else { placeCar(c); gridInsert(col); }
}

function removeCar(c) {
    scene.remove(c.mesh);
    removeCollider(c.col);
    for (const list of [cars, traffic, policeCars]) {
        const i = list.indexOf(c);
        if (i >= 0) list.splice(i, 1);
    }
    if (vehicle === c) vehicle = null;
}

function headingFor(axis, dir) {
    return axis === "x" ? (dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? Math.PI : 0);
}

// ¿Choca el auto con algo si se mueve a (nx, nz)? Se prueban 3 círculos a lo largo del auto
let lastCarHit = null;
function carBlocked(c, nx, nz) {
    const fx = -Math.sin(c.heading), fz = -Math.cos(c.heading);
    const off = c.hl - c.hw;
    for (const s of [off, 0, -off]) {
        const h = hitsCollider(nx + fx * s, nz + fz * s, 0.2, c.hw + 0.05, 1.5, c.col);
        if (h) { lastCarHit = h; return true; }
    }
    return false;
}

// ---------- TRÁFICO ----------
// ---------- SEMÁFOROS ----------
const TL_CYCLE = 16;
function lightFor(ix, iz, axis) {
    const t = (elapsed + ((ix * 3 + iz * 5) % 4) * 4) % TL_CYCLE;
    if (axis === "x") return t < 6.5 ? "g" : (t < 8 ? "y" : "r");
    return t >= 8 && t < 14.5 ? "g" : (t >= 14.5 ? "y" : "r");
}
let tlLamps = null, tlTimer = 0;
function createTrafficLights() {
    const heads = [];
    ROADS.forEach((rx, ix) => ROADS.forEach((rz, iz) => {
        heads.push([rx - 8.2, rz + 8.2, "x", 1, ix, iz]);
        heads.push([rx + 8.2, rz - 8.2, "x", -1, ix, iz]);
        heads.push([rx + 8.2, rz + 8.2, "z", -1, ix, iz]);
        heads.push([rx - 8.2, rz - 8.2, "z", 1, ix, iz]);
    }));
    const n = heads.length;
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 6), mat(0x2f3236), n);
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 1.2, 0.42), mat(0x1f2124), n);
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n * 3);
    const o = new THREE.Object3D();
    heads.forEach((hd, i) => {
        o.position.set(hd[0], 2.3, hd[1]); o.updateMatrix(); poles.setMatrixAt(i, o.matrix);
        o.position.set(hd[0], 4.9, hd[1]); o.updateMatrix(); boxes.setMatrixAt(i, o.matrix);
        // la luz mira hacia los autos que llegan
        const fx = hd[2] === "x" ? -hd[3] * 0.22 : 0, fz = hd[2] === "z" ? -hd[3] * 0.22 : 0;
        for (let j = 0; j < 3; j++) {
            o.position.set(hd[0] + fx, 5.3 - j * 0.38, hd[1] + fz);
            o.updateMatrix();
            lamps.setMatrixAt(i * 3 + j, o.matrix);
        }
    });
    for (const m of [poles, boxes, lamps]) { m.frustumCulled = false; scene.add(m); }
    tlLamps = { mesh: lamps, heads };
    updateTrafficLights(1);
}
const _tc = new THREE.Color();
function updateTrafficLights(dt) {
    if (!tlLamps) return;
    tlTimer -= dt;
    if (tlTimer > 0) return;
    tlTimer = 0.5;
    tlLamps.heads.forEach((hd, i) => {
        const st = lightFor(hd[4], hd[5], hd[2]);
        tlLamps.mesh.setColorAt(i * 3, _tc.set(st === "r" ? 0xff2a1a : 0x3a0a08));
        tlLamps.mesh.setColorAt(i * 3 + 1, _tc.set(st === "y" ? 0xffc21a : 0x3a2c08));
        tlLamps.mesh.setColorAt(i * 3 + 2, _tc.set(st === "g" ? 0x2aff5a : 0x083a12));
    });
    if (tlLamps.mesh.instanceColor) tlLamps.mesh.instanceColor.needsUpdate = true;
}

// ---------- TRÁFICO (respeta los semáforos) ----------
function createTraffic() {
    for (const axis of ["x", "z"]) {
        ROADS.forEach((r) => {
            for (const lane of [-1, 1]) {
                for (let i = 0; i < 2; i++) {
                    const s = -CITY_HALF + 30 + i * CITY_HALF + rnd(0, CITY_HALF * 0.7);
                    const dir = axis === "x" ? lane : -lane;
                    const off = r + lane * 2.2;
                    const x = axis === "x" ? s : off, z = axis === "x" ? off : s;
                    const c = makeCar(x, z, headingFor(axis, dir), pick(CAR_COLORS), Math.random() < 0.12 ? "suv" : "car");
                    c.mode = "traffic";
                    c.axis = axis;
                    c.dir = dir;
                    c.max = rnd(8, 12);
                    setCarMoving(c, true);
                    traffic.push(c);
                }
            }
        });
    }
}

function trafficBlocked(c) {
    const ax = c.axis;
    const ahead = (px, pz, range, half) => {
        const rel = (ax === "x" ? px - c.x : pz - c.z) * c.dir;
        const lat = ax === "x" ? pz - c.z : px - c.x;
        return rel > 1.5 && rel < range && Math.abs(lat) < half;
    };
    const pp = player.position;
    if (ahead(pp.x, pp.z, 11, 2.6)) return 0;
    if (vehicle && ahead(vehicle.x, vehicle.z, 10, 2.6)) return 0;
    for (const n of npcs) {
        if (!n.alive) continue;
        const p = n.group.position;
        if (ahead(p.x, p.z, 9, 2.0)) return 0;
    }
    for (const o of traffic) {
        if (o !== c && ahead(o.x, o.z, 9, 1.4)) return 0;
    }
    for (const o of policeCars) if (ahead(o.x, o.z, 9, 2)) return 0;
    // semáforo de la siguiente esquina
    const m = ax === "x" ? c.x : c.z;
    let next = null, ni = -1;
    ROADS.forEach((r, i) => {
        const dd = (r - m) * c.dir;
        if (dd > 0 && (next === null || dd < (next - m) * c.dir)) { next = r; ni = i; }
    });
    if (next !== null) {
        const stop = (next - m) * c.dir - 10;
        const cross = ax === "x" ? c.z : c.x;
        let ci = 0, best = 1e9;
        ROADS.forEach((r, i) => { if (Math.abs(r - cross) < best) { best = Math.abs(r - cross); ci = i; } });
        const st = ax === "x" ? lightFor(ni, ci, "x") : lightFor(ci, ni, "z");
        if (st !== "g" && stop > -0.5 && stop < 18 && !(st === "y" && stop < 4)) return Math.max(0, stop - 0.5);
    }
    return -1;
}

function updateTraffic(dt) {
    updateTrafficLights(dt);
    for (const c of traffic) {
        const lim = trafficBlocked(c);
        let want = c.max;
        if (lim === 0) want = 0;
        else if (lim > 0) want = Math.min(c.max, lim * 1.1);
        c.speed += (want - c.speed) * Math.min(1, dt * (want < c.speed ? 4 : 1.2));
        if (c.axis === "x") {
            c.x += c.dir * c.speed * dt;
            if (c.x > CITY_HALF - 5) c.x = -CITY_HALF + 5; else if (c.x < -CITY_HALF + 5) c.x = CITY_HALF - 5;
        } else {
            c.z += c.dir * c.speed * dt;
            if (c.z > CITY_HALF - 5) c.z = -CITY_HALF + 5; else if (c.z < -CITY_HALF + 5) c.z = CITY_HALF - 5;
        }
        placeCar(c);
    }
}

// ---------- MANEJAR ----------
function nearestCar() {
    let best = null, bd = 1e9;
    for (const c of cars) {
        if (c === vehicle || c.wreck) continue;
        if (policeCars.includes(c) && !c.deployed) continue;
        const d = Math.hypot(c.x - player.position.x, c.z - player.position.z);
        if (d < c.hl + 1.8 && d < bd) { best = c; bd = d; }
    }
    return best;
}

function enterCar(c) {
    if (dead || !c) return;
    if (c.mode === "traffic") {
        traffic.splice(traffic.indexOf(c), 1);
        const lx = -(c.hw + 1.3);
        const n = createNpc({ kind: "civilian", x: c.x + lx * Math.cos(c.heading), z: c.z - lx * Math.sin(c.heading) });
        n.axis = "x";
        n.dir = Math.random() < 0.5 ? 1 : -1;
        n.fleeT = 10;
        toast("¡Le quitaste el auto al conductor!", 2);
    }
    const pi = policeCars.indexOf(c);
    if (pi >= 0) {
        policeCars.splice(pi, 1);
        if (wanted > 0) wanted = Math.min(5, wanted + 1);
        toast("¡Te robaste una patrulla!", 2);
    }
    c.mode = "player";
    setCarMoving(c, true);
    c.col.on = false;
    c.speed = 0;
    vehicle = c;
    if (!camThird) buildInterior(c);
    equipped = null;
    reloading = null;
    zooming = false;
    mouseDown = false;
    velocityY = 0;
    lookYaw = THREE.MathUtils.clamp(wrapAngle(yaw - c.heading), -2.5, 2.5);
    tone(140, 0.25, 0.07, "sawtooth");
    tone(220, 0.3, 0.05, "sawtooth", 0.15);
    toast("W acelerar · S frenar · A/D girar · Espacio freno de mano · V cámara · 1/2/3/5 disparar · F bajarte", 4.5);
}

function exitCar() {
    const c = vehicle;
    if (!c) return false;
    const spots = [[-(c.hw + 1.1), 0], [c.hw + 1.1, 0], [0, -(c.hl + 1.2)], [0, c.hl + 1.2]];
    for (const [lx, lz] of spots) {
        const x = c.x + lx * Math.cos(c.heading) + lz * Math.sin(c.heading);
        const z = c.z - lx * Math.sin(c.heading) + lz * Math.cos(c.heading);
        if (!collides(x, z, 0)) {
            removeInterior();
            c.col.on = true;
            c.mode = "parked";
            c.speed = 0;
            c.steer = 0;
            setCarMoving(c, false);
            placeCar(c);
            player.position.set(x, 0, z);
            yaw = c.heading + lookYaw;
            lookYaw = 0;
            vehicle = null;
            return true;
        }
    }
    toast("No hay espacio para bajarte");
    return false;
}

function updatePlayerCar(dt) {
    const c = vehicle;
    const k = CAR_KINDS[c.kind];
    const fwd = keys["w"] || keys["arrowup"];
    const back = keys["s"] || keys["arrowdown"];
    const left = keys["a"] || keys["arrowleft"];
    const right = keys["d"] || keys["arrowright"];

    if (!dead && !uiOpen) {
        if (fwd) c.speed += (c.speed < -0.5 ? 28 : 15) * dt;
        if (back) c.speed -= (c.speed > 0.5 ? 28 : 9) * dt;
    }
    if (!fwd && !back) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 4 * dt);
    if (keys[" "]) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 30 * dt);
    c.speed = THREE.MathUtils.clamp(c.speed, -11, c.maxSpeed || k.speed);

    const steerIn = (left ? 1 : 0) - (right ? 1 : 0);
    c.steer += (steerIn - c.steer) * Math.min(1, dt * 7);
    const sp = Math.abs(c.speed);
    const grip = Math.min(1, sp / 6) * (1 - Math.min(0.5, sp / 70));
    c.heading += c.steer * 2.0 * grip * Math.sign(c.speed) * dt * (keys[" "] ? 1.6 : 1);

    const nx = c.x - Math.sin(c.heading) * c.speed * dt;
    const nz = c.z - Math.cos(c.heading) * c.speed * dt;
    if (carBlocked(c, nx, nz)) {
        if (sp > 12) {
            damageCar(c, (sp - 12) * 5);
            if (lastCarHit && lastCarHit.carRef) damageCar(lastCarHit.carRef, (sp - 12) * 6);
        }
        if (sp > 10) {
            shake = Math.max(shake, Math.min(0.6, sp / 50));
            noiseBurst(0.25, Math.min(0.5, sp / 60), 600);
            if (sp > 24) damagePlayer(Math.round((sp - 24) * 0.7 * (1 - (c.armor || 0))));
            if (heist && heist.truck && heist.truck.car && Math.hypot(heist.truck.car.x - nx, heist.truck.car.z - nz) < 6) damageTruck(sp * 3);
        }
        c.speed *= -0.25;
    } else {
        c.x = nx;
        c.z = nz;
    }
    c.x = THREE.MathUtils.clamp(c.x, -CITY_HALF + 4, CITY_HALF - 4);
    c.z = THREE.MathUtils.clamp(c.z, -CITY_HALF + 4, CITY_HALF - 4);

    // atropellos
    if (sp > 5) {
        const sgn = Math.sign(c.speed);
        const fx = c.x - Math.sin(c.heading) * (c.hl - 0.6) * sgn;
        const fz = c.z - Math.cos(c.heading) * (c.hl - 0.6) * sgn;
        for (const n of npcs) {
            if (!n.alive) continue;
            const p = n.group.position;
            if (Math.abs(p.y) > 1.5) continue;
            if (Math.hypot(p.x - fx, p.z - fz) < c.hw + 0.9) {
                killNpc(n, true);
                noiseBurst(0.15, 0.4, 900);
                c.speed *= 0.85;
            }
        }
    }

    placeCar(c);
    player.position.set(c.x, 0, c.z);
    playerMoving = sp > 1;
    if (elapsed - lastMouseT > 1.2 && sp > 3) lookYaw = wrapAngle(lookYaw) * Math.exp(-2.5 * dt);
    updateInterior(dt);
}

// =====================================================================
// CIUDAD
// =====================================================================
function addTree(x, z) {
    if (inFootprint(x, z, 3) || nearCollider(x, z, 2.5)) return false;
    treeSpots.push({ x, z, s: crnd(0.85, 1.3) });
    addCollider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 6);
    return true;
}

function buildTrees() {
    const n = treeSpots.length;
    if (!n) return;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.45, 4, 7), mat(0x6e4b2e), n);
    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const blobs = [[0, 5.3, 0, 2.5], [1.1, 4.4, 0.5, 1.7], [-0.9, 4.8, -0.6, 1.9]];
    const leaves = blobs.map(() => new THREE.InstancedMesh(leafGeo, leafMat, n));
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    treeSpots.forEach((tr, i) => {
        const rot = cityRand() * Math.PI * 2;
        o.rotation.set(0, rot, 0);
        o.scale.set(tr.s, tr.s, tr.s);
        o.position.set(tr.x, 2 * tr.s, tr.z);
        o.updateMatrix();
        trunk.setMatrixAt(i, o.matrix);
        const hue = 0.24 + cityRand() * 0.08, light = 0.24 + cityRand() * 0.1;
        blobs.forEach((b, j) => {
            const cs = Math.cos(rot), sn = Math.sin(rot);
            o.position.set(tr.x + (b[0] * cs + b[2] * sn) * tr.s, b[1] * tr.s, tr.z + (-b[0] * sn + b[2] * cs) * tr.s);
            o.scale.setScalar(b[3] * tr.s);
            o.rotation.set(cityRand(), cityRand() * 3, 0);
            o.updateMatrix();
            leaves[j].setMatrixAt(i, o.matrix);
            col.setHSL(hue, 0.5, light + (j === 0 ? 0.03 : -0.02 + cityRand() * 0.04));
            leaves[j].setColorAt(i, col);
        });
    });
    for (const m of [trunk, ...leaves]) {
        m.frustumCulled = false;
        m.castShadow = true;
        m.receiveShadow = true;
        scene.add(m);
    }
}

function createRoadsAndMarks() {
    const L = CITY_HALF * 2;
    const mh = texMat(roadTexture(false), L / 14, 1);
    const mv = texMat(roadTexture(true), 1, L / 14);
    const mi = texMat(asphaltTexture(), 2, 2);
    for (const r of ROADS) {
        const rh = new THREE.Mesh(new THREE.PlaneGeometry(L, 14), mh);
        rh.rotation.x = -Math.PI / 2;
        rh.position.set(0, 0.02, r);
        scene.add(rh);
        const rv = new THREE.Mesh(new THREE.PlaneGeometry(14, L), mv);
        rv.rotation.x = -Math.PI / 2;
        rv.position.set(r, 0.026, 0);
        scene.add(rv);
        for (const r2 of ROADS) {
            const it = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mi);
            it.rotation.x = -Math.PI / 2;
            it.position.set(r, 0.032, r2);
            scene.add(it);
        }
    }
    const dashH = [], dashV = [], zebH = [], zebV = [];
    for (const r of ROADS) {
        for (let s = -CITY_HALF + 10; s <= CITY_HALF - 10; s += 12) {
            if (ROADS.some((c) => Math.abs(s - c) < 12)) continue;
            dashH.push([s, r]);
            dashV.push([r, s]);
        }
        for (const r2 of ROADS) {
            for (const side of [-1, 1]) {
                for (let i = 0; i < 7; i++) {
                    const off = -5.4 + i * 1.8;
                    zebH.push([r + side * 9.2, r2 + off]);
                    zebV.push([r2 + off, r + side * 9.2]);
                }
            }
        }
    }
    const o = new THREE.Object3D();
    const mk = (list, geo, color, y) => {
        const mesh = new THREE.InstancedMesh(geo, mat(color, { roughness: 0.7 }), list.length);
        list.forEach((p, i) => { o.position.set(p[0], y, p[1]); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        scene.add(mesh);
    };
    mk(dashH, new THREE.BoxGeometry(5, 0.04, 0.2), 0xf3d65b, 0.05);
    mk(dashV, new THREE.BoxGeometry(0.2, 0.04, 5), 0xf3d65b, 0.05);
    mk(zebH, new THREE.BoxGeometry(2.6, 0.03, 0.9), 0xf2f2ee, 0.045);
    mk(zebV, new THREE.BoxGeometry(0.9, 0.03, 2.6), 0xf2f2ee, 0.045);
    // banquetas con borde
    const curbH = [], curbV = [];
    for (const bx of BLOCKS) for (const bz of BLOCKS) {
        curbH.push([bx, bz - 32.85], [bx, bz + 32.85]);
        curbV.push([bx - 32.85, bz], [bx + 32.85, bz]);
    }
    mk(curbH, new THREE.BoxGeometry(66, 0.14, 0.3), 0x9c9a94, 0.07);
    mk(curbV, new THREE.BoxGeometry(0.3, 0.14, 66), 0x9c9a94, 0.07);
}

function createLamps() {
    const spots = [];
    for (const r of ROADS) {
        for (let s = -CITY_HALF + 20; s <= CITY_HALF - 20; s += 30) {
            if (ROADS.some((c) => Math.abs(s - c) < 11)) continue;
            for (const side of [-1, 1]) {
                spots.push([s, r + side * 7.6]);
                spots.push([r + side * 7.6, s]);
            }
        }
    }
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.13, 6, 6), mat(0x3a3d42), spots.length);
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 8, 6), basic(0xfff2b0), spots.length);
    const o = new THREE.Object3D();
    spots.forEach((p, i) => {
        o.position.set(p[0], 3, p[1]); o.updateMatrix(); poles.setMatrixAt(i, o.matrix);
        o.position.set(p[0], 6.2, p[1]); o.updateMatrix(); heads.setMatrixAt(i, o.matrix);
    });
    poles.frustumCulled = false;
    heads.frustumCulled = false;
    scene.add(poles);
    scene.add(heads);
}

const CORP_NAMES = ["TORRE SOL", "GRUPO AZTECA", "BANCO NORTE", "TORRE CRISTAL", "CORPORATIVO OMEGA", "SEGUROS ATLAS", "TORRE MAYA", "PLAZA REFORMA", "TELECOM MX", "TORRE DIAMANTE"];
const IND_NAMES = ["BODEGA", "FABRICA", "ALMACEN", "TRANSPORTES", "RECICLADORA", "ACERERA", "EMPACADORA"];
const RES_NAMES = ["APARTAMENTOS", "RESIDENCIAL", "CONDOMINIOS", "LOFTS", "TACOS", "LAVANDERIA", "FARMACIA", "PANADERIA", "PAPELERIA", "ESTETICA"];

function district(bx, bz) {
    if (bx > 200 && bz > 200) return "industrial";
    const d = Math.max(Math.abs(bx), Math.abs(bz));
    if (d < 170) return "downtown";
    if (d < 300) return "midtown";
    return "residential";
}

function createLots(bx, bz) {
    const dist = Math.hypot(bx, bz);
    const zone = district(bx, bz);
    // en el centro, algunas manzanas tienen una sola torre gigante con plaza
    if (zone === "downtown" && cityRand() < 0.35 && !overlapsFootprint(bx - 31, bx + 31, bz - 31, bz + 31)) {
        const w = Math.round(crnd(36, 44)), d = Math.round(crnd(36, 44));
        const h = Math.round(crnd(95, 150) * Math.max(0.7, 1 - dist / 500));
        const rot = Math.floor(cityRand() * 4);
        createSolidBuilding({ x: bx, z: bz, w, d, h, rot, style: cityRand() < 0.6 ? 4 : 1,
            color: cpick([0xb8c4cc, 0xd8d2c4, 0x9fb0bd]), signColor: cpick([0x15171a, 0x8c6d2f, 0x1a3a5c]), name: cpick(CORP_NAMES) });
        for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2;
            addTree(bx + Math.cos(a) * 29, bz + Math.sin(a) * 29);
        }
        return;
    }
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            const cx = bx + sx * 17, cz = bz + sz * 17;
            const faceX = cityRand() < 0.5;
            const rot = faceX ? (sx > 0 ? 1 : 3) : (sz > 0 ? 0 : 2);
            let w = Math.round(crnd(18, 26)), d = Math.round(crnd(16, 22)), h, style, name;
            const r1 = cityRand(), r2 = cityRand();
            if (zone === "downtown") {
                h = Math.round(crnd(45, 115) * Math.max(0.55, 1 - dist / 400));
                style = r1 < 0.4 ? 4 : (r1 < 0.75 ? 1 : 6);
                name = cpick(CORP_NAMES);
            } else if (zone === "midtown") {
                h = Math.round(crnd(16, 48));
                style = r1 < 0.25 ? 1 : (r1 < 0.45 ? 6 : Math.floor(r2 * 4));
                name = cpick(LOT_NAMES);
            } else if (zone === "industrial") {
                w = Math.round(crnd(24, 28)); d = Math.round(crnd(20, 24));
                h = Math.round(crnd(9, 14));
                style = 5;
                name = cpick(IND_NAMES);
            } else {
                h = Math.round(crnd(10, 22));
                style = r1 < 0.5 ? 0 : (r1 < 0.8 ? 2 : 3);
                name = cpick(RES_NAMES);
            }
            const color = cpick(BUILDING_COLORS), signColor = cpick(SIGN_COLORS);
            const odd = rot % 2 === 1;
            const hw = (odd ? d : w) / 2, hd = (odd ? w : d) / 2;
            if (overlapsFootprint(cx - hw - 1.5, cx + hw + 1.5, cz - hd - 1.5, cz + hd + 1.5)) continue;
            createSolidBuilding({ x: cx, z: cz, w, d, h, rot, color, signColor, name, style });
        }
    }
}

function createParkingLot(bx, bz) {
    footprints.push({ minX: bx - 33, maxX: bx + 33, minZ: bz - 33, maxZ: bz + 33, color: null });
    for (const rz of [bz - 22, bz - 15.5, bz + 15.5, bz + 22]) {
        for (let i = 0; i < 9; i++) {
            if (cityRand() < 0.5) continue;
            makeCar(bx - 28 + i * 7, rz, 0, cpick(CAR_COLORS), "car");
        }
    }
    for (const rz of [bz - 18.75, bz + 18.75]) {
        for (let i = 0; i <= 9; i++) {
            const line = new THREE.Mesh(boxGeo(0.15, 0.03, 11), basic(0xe8e8e8));
            line.position.set(bx - 31.5 + i * 7, 0.06, rz);
            scene.add(line);
        }
    }
    const sign = makeSign("ESTACIONAMIENTO", 0x284c82, 9);
    sign.position.set(bx, 5, bz - 31);
    scene.add(sign);
    const post = new THREE.Mesh(boxGeo(0.3, 5, 0.3), mat(0x444444));
    post.position.set(bx, 2.5, bz - 31.2);
    scene.add(post);
}

function createPark(bx, bz) {
    const stone = mat(0x9a9a94);
    const pathA = new THREE.Mesh(new THREE.PlaneGeometry(66, 6), stone);
    pathA.rotation.x = -Math.PI / 2; pathA.position.set(bx, 0.06, bz); scene.add(pathA);
    const pathB = new THREE.Mesh(new THREE.PlaneGeometry(6, 66), stone);
    pathB.rotation.x = -Math.PI / 2; pathB.position.set(bx, 0.07, bz); scene.add(pathB);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.9, 20), stone);
    base.position.set(bx, 0.45, bz); scene.add(base);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.2, 20), mat(0x4aa3d8, { roughness: 0.2 }));
    water.position.set(bx, 0.85, bz); scene.add(water);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.2, 8), stone);
    spout.position.set(bx, 1.5, bz); scene.add(spout);
    addCollider(bx - 5, bx + 5, bz - 5, bz + 5, 1.2);
    for (const [ox, oz, ry] of [[-9, 3.6, 0], [9, 3.6, 0], [-9, -3.6, 0], [9, -3.6, 0], [3.6, 9, 1], [-3.6, -9, 1]]) {
        const seat = new THREE.Mesh(boxGeo(ry ? 0.7 : 2.4, 0.4, ry ? 2.4 : 0.7), mat(0x8a6a48));
        seat.position.set(bx + ox, 0.5, bz + oz);
        scene.add(seat);
    }
    for (let i = 0; i < 70; i++) {
        const x = bx + crnd(-30, 30), z = bz + crnd(-30, 30);
        if (Math.abs(x - bx) < 5 || Math.abs(z - bz) < 5) continue;
        addTree(x, z);
    }
}

// Bancas, botes de basura, hidrantes y paradas de autobús
function createStreetProps() {
    const benches = [], bins = [], hydrants = [];
    const R = mulberry32(777);
    for (const bx of BLOCKS) for (const bz of BLOCKS) {
        if (SPECIAL_BLOCKS[bx + "," + bz] === "parking") continue;
        for (const [ex, ez, ax] of [[0, -32.2, "x"], [0, 32.2, "x"], [-32.2, 0, "z"], [32.2, 0, "z"]]) {
            const along = (R() - 0.5) * 40;
            const x = bx + ex + (ax === "x" ? along : 0), z = bz + ez + (ax === "z" ? along : 0);
            if (inFootprint(x, z, 1.2)) continue;
            const r = R();
            if (r < 0.4) benches.push([x, z, ax]);
            else if (r < 0.75) bins.push([x, z]);
            else hydrants.push([x, z]);
        }
    }
    const o = new THREE.Object3D();
    const inst = (geo, material, list, y, rotFn) => {
        const m = new THREE.InstancedMesh(geo, material, list.length);
        list.forEach((p, i) => {
            o.position.set(p[0], y, p[1]);
            o.rotation.set(0, rotFn ? rotFn(p) : 0, 0);
            o.updateMatrix();
            m.setMatrixAt(i, o.matrix);
        });
        m.frustumCulled = false;
        m.castShadow = true;
        m.receiveShadow = true;
        scene.add(m);
    };
    inst(new THREE.BoxGeometry(2.2, 0.12, 0.6), mat(0x7a5634), benches, 0.55, (p) => p[2] === "x" ? 0 : Math.PI / 2);
    inst(new THREE.BoxGeometry(2.2, 0.6, 0.1), mat(0x7a5634), benches, 0.95, (p) => p[2] === "x" ? 0 : Math.PI / 2);
    inst(new THREE.BoxGeometry(2.0, 0.5, 0.5), mat(0x2f3236), benches, 0.25, (p) => p[2] === "x" ? 0 : Math.PI / 2);
    inst(new THREE.CylinderGeometry(0.32, 0.28, 1.0, 10), mat(0x2e5e3a), bins, 0.5);
    inst(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10), mat(0x1f3f27), bins, 1.02);
    inst(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 8), mat(0xc62828), hydrants, 0.4);
    inst(new THREE.SphereGeometry(0.17, 8, 6), mat(0xc62828), hydrants, 0.82);
    // paradas de autobús
    for (let i = 0; i < 26; i++) {
        const bx = cpick(BLOCKS), bz = cpick(BLOCKS);
        const side = cpick(["N", "S"]);
        const x = bx + crnd(-20, 20), z = bz + (side === "S" ? 30.8 : -30.8);
        if (inFootprint(x, z, 2.5) || SPECIAL_BLOCKS[bx + "," + bz]) continue;
        const parts = [
            P(UNIT_BOX, 0x9aa0a6, 0, 2.6, 0, 0, 0, 0, 4.2, 0.12, 1.6),
            P(UNIT_BOX, 0x2f3236, -2, 1.3, 0.6, 0, 0, 0, 0.1, 2.6, 0.1),
            P(UNIT_BOX, 0x2f3236, 2, 1.3, 0.6, 0, 0, 0, 0.1, 2.6, 0.1),
            P(UNIT_BOX, 0xbfe3ef, 0, 1.4, side === "S" ? -0.7 : 0.7, 0, 0, 0, 4.0, 2.0, 0.05),
            P(UNIT_BOX, 0x7a5634, 0, 0.55, side === "S" ? -0.45 : 0.45, 0, 0, 0, 3, 0.1, 0.45),
            P(UNIT_BOX, 0x1565c0, 2.3, 1.9, 0, 0, 0, 0, 0.06, 1.0, 0.8)
        ];
        const m = new THREE.Mesh(mergeParts(parts), vcMat);
        m.position.set(x, 0, z);
        scene.add(m);
        cullables.push(m);
    }
}

function createCity() {
    planeWithHole(CITY_HALF * 2, CITY_HALF * 2, 0, 0, BANK_HOLE, texMat(grassTexture(), 0.25, 0.25), -0.05);
    const walkMat = texMat(sidewalkTexture(), 33, 33);
    const walkMatHole = texMat(sidewalkTexture(), 0.5, 0.5);
    const parkMat = texMat(grassTexture(), 16, 16);
    const lotMat = texMat(asphaltTexture(), 8, 8);
    for (const bx of BLOCKS) {
        for (const bz of BLOCKS) {
            const kind = SPECIAL_BLOCKS[bx + "," + bz];
            const bm = kind === "parking" ? lotMat : (kind === "park" ? parkMat : walkMat);
            if (bx === -40 && bz === -40) planeWithHole(66, 66, bx, bz, BANK_HOLE, walkMatHole, 0.04);
            else {
                const block = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), bm);
                block.rotation.x = -Math.PI / 2;
                block.position.set(bx, 0.04, bz);
                scene.add(block);
            }
        }
    }
    createRoadsAndMarks();
    createTrafficLights();

    // ----- lugares importantes, repartidos por toda la ciudad -----
    createBank();
    const shopAt = (type, name, bx, bz, side, off, w, d, h, color, signColor, setback) => {
        const s = blockSlot(bx, bz, side, off, d, setback);
        return createShop({ type, name, x: s.x, z: s.z, rot: s.rot, w, d, h, hi: 5, color, signColor });
    };
    shopAt("jewel", "JOYERIA DIAMANTE", 200, -200, "S", 0, 24, 18, 16, 0x9d83b8, 0x5e347d);
    shopAt("guns", "ARMERIA", 280, 200, "N", 0, 22, 18, 9, 0x6e7b66, 0x3a4a2f);
    shopAt("super", "SUPERMERCADO", -280, 120, "S", 0, 34, 24, 18, 0x8798a9, 0x246c43);
    shopAt("super", "SUPERMERCADO", 120, 280, "N", 0, 34, 24, 14, 0x8798a9, 0x246c43);
    const s24 = [[120, 40, "W"], [-120, -280, "S"], [360, -120, "N"], [-360, 280, "E"], [40, 360, "N"], [-200, -40, "E"]];
    s24.forEach(([bx, bz, sd], i) => shopAt("24h", "TIENDA 24H", bx, bz, sd, 0, 20, 16, i % 2 ? 20 : 8, 0xd6a45f, 0x246d9a));
    for (const [bx, bz, sd] of [[-360, -120, "E"], [280, -360, "S"], [-120, 360, "N"]]) {
        shopAt("gas", "GASOLINERA", bx, bz, sd, 0, 16, 12, 6, 0xe8e8e8, 0x2e7d32, 13);
    }
    createSolidBuilding({ x: -40, z: 57, w: 30, d: 20, h: 22, rot: 0, color: 0x99a7a0, signColor: 0x9d3434, name: "HOSPITAL", icon: "hospital", mapColor: "#f2b8b8", style: 6, sign: true });
    createSolidBuilding({ x: 40, z: 57, w: 28, d: 20, h: 14, rot: 0, color: 0xb1b7bf, signColor: 0x284c82, name: "POLICIA", icon: "police", mapColor: "#9fb6e8", style: 3, sign: true });
    createAtm(-20, 69.4, Math.PI);
    createAtm(60, 69.4, Math.PI);
    createProperties();

    // ----- estacionamientos, parques y el resto de los edificios -----
    for (const key in SPECIAL_BLOCKS) {
        const [bx, bz] = key.split(",").map(Number);
        if (SPECIAL_BLOCKS[key] === "parking") createParkingLot(bx, bz);
    }
    for (const bx of BLOCKS) {
        for (const bz of BLOCKS) {
            if (SPECIAL_BLOCKS[bx + "," + bz]) continue;
            createLots(bx, bz);
        }
    }
    for (const key in SPECIAL_BLOCKS) {
        const [bx, bz] = key.split(",").map(Number);
        if (SPECIAL_BLOCKS[key] === "park") createPark(bx, bz);
    }

    // ----- árboles (nunca dentro de los edificios) -----
    for (const bx of BLOCKS) {
        for (const bz of BLOCKS) {
            if (SPECIAL_BLOCKS[bx + "," + bz]) continue;
            for (let k = -2; k <= 2; k++) {
                addTree(bx + k * 12, bz + crnd(-1.5, 1.5));
                addTree(bx + crnd(-1.5, 1.5), bz + k * 12);
            }
            // árboles en la banqueta
            for (const s of [-1, 1]) {
                addTree(bx + crnd(-25, 25), bz + s * 32.3);
                addTree(bx + s * 32.3, bz + crnd(-25, 25));
            }
        }
    }
    for (let i = 0; i < 420; i++) {
        const side = Math.floor(cityRand() * 4);
        const a = crnd(411, CITY_HALF - 3), b = crnd(-CITY_HALF + 3, CITY_HALF - 3);
        if (ROADS.some((r) => Math.abs(b - r) < 10)) continue;
        if (side === 0) addTree(-a, b); else if (side === 1) addTree(a, b);
        else if (side === 2) addTree(b, a); else addTree(b, -a);
    }
    buildTrees();
    createLamps();
    createStreetProps();

    // ----- autos estacionados a la orilla de las calles (todos se pueden manejar) -----
    for (const axis of ["x", "z"]) {
        for (const r of ROADS) {
            for (const side of [-1, 1]) {
                let s = -CITY_HALF + 15 + cityRand() * 10;
                while (s < CITY_HALF - 15) {
                    if (!ROADS.some((c) => Math.abs(s - c) < 13) && cityRand() < 0.09) {
                        const off = r + side * 5.4;
                        const kind = cityRand() < 0.15 ? cpick(["suv", "muscle", "sport"]) : "car";
                        if (axis === "x") makeCar(s, off, Math.PI / 2, cpick(CAR_COLORS), kind);
                        else makeCar(off, s, 0, cpick(CAR_COLORS), kind);
                    }
                    s += 14 + cityRand() * 20;
                }
            }
        }
    }
    createTraffic();
}

// =====================================================================
// PERSONAJES (NPC)
// =====================================================================
let npcG = null;
function npcGeos() {
    if (!npcG) {
        const dark = 0x1d1e21;
        npcG = {
            phone: new THREE.BoxGeometry(0.06, 0.12, 0.015),
            pistol: mergeParts([
                P(UNIT_BOX, dark, 0, -0.13, -0.01, 0, 0, 0, 0.03, 0.2, 0.04),
                P(UNIT_BOX, dark, 0, -0.05, 0.035, 0, 0, 0, 0.026, 0.05, 0.08)
            ]),
            rifle: mergeParts([
                P(UNIT_BOX, dark, 0, -0.25, -0.01, 0, 0, 0, 0.04, 0.6, 0.06),
                P(UNIT_BOX, dark, 0, -0.06, 0.05, 0, 0, 0, 0.03, 0.06, 0.1),
                P(UNIT_BOX, 0x2b2d31, 0, -0.18, 0.06, 0, 0, 0, 0.03, 0.06, 0.12),
                P(UNIT_BOX, dark, 0, 0.12, 0.0, 0, 0, 0, 0.035, 0.2, 0.07)
            ]),
            shield: mergeParts([
                P(UNIT_BOX, 0x1d2630, 0, 0, 0, 0, 0, 0, 0.62, 1.05, 0.04),
                P(UNIT_BOX, 0x4a6a80, 0, 0.32, -0.025, 0, 0, 0, 0.32, 0.12, 0.02),
                P(UNIT_BOX, 0xf2f2f2, 0, -0.05, -0.025, 0, 0, 0, 0.5, 0.1, 0.01)
            ])
        };
    }
    return npcG;
}

const NPC_HP = { guard: 100, police: 100, swat: 170, fbi: 130, thug: 110 };
const NPC_STYLE = NPC_HP;

// Ropa de cada tipo de personaje
function outfitFor(kind, o) {
    const out = randomOutfit();
    if (kind === "shop") {
        out.top = "tshirt";
        if (o.shirt !== undefined) out.topColor = o.shirt;
        if (o.hat !== undefined) out.hat = { type: "cap", color: o.hat };
        out.bottom = out.bottom === "shorts" ? "pants" : out.bottom;
    } else if (kind === "guard" || kind === "police") {
        out.female = Math.random() < 0.2;
        out.hairStyle = out.female ? "pony" : pick(["short", "buzz"]);
        out.top = "long"; out.topColor = kind === "guard" ? 0x4a5568 : 0x2a4f9a;
        out.bottom = "pants"; out.bottomColor = kind === "guard" ? 0x1f2533 : 0x1b2a4a;
        out.shoe = 0x111111; out.badge = true; out.glasses = false;
        out.hat = { type: "police", color: kind === "guard" ? 0x1f2533 : 0x13234a };
    } else if (kind === "swat") {
        out.female = false; out.beard = false; out.hairStyle = "buzz";
        out.top = "long"; out.topColor = 0x2b2e33; out.bottom = "pants"; out.bottomColor = 0x22252a;
        out.shoe = 0x111111; out.vest = true; out.gloves = true; out.glasses = false;
        out.hat = { type: "helmet", color: 0x1a1c20 };
    } else if (kind === "fbi") {
        out.female = Math.random() < 0.25;
        out.hairStyle = out.female ? "bob" : "short";
        out.top = "jacket"; out.topColor = 0x1b2a4a; out.inner = 0xf2f2f2; out.tie = 0x8c1d1d;
        out.bottom = "pants"; out.bottomColor = 0x15161a; out.shoe = 0x111111; out.glasses = true; out.hat = null;
    } else if (kind === "thug") {
        // pandilleros: ropa holgada con el color de su banda
        const gang = pick([0x5b2a7a, 0x7a1f26, 0x1d4f73, 0x2a2a2e]);
        out.female = false; out.fit = "baggy";
        out.top = pick(["tank", "shirt", "hoodie", "flannel", "tshirt"]);
        out.topColor = out.top === "tank" ? 0xf2f2f2 : gang;
        out.bottom = Math.random() < 0.25 ? "shorts" : "pants";
        out.denim = Math.random() < 0.6; out.bottomColor = out.denim ? pick(DENIM) : 0x1e1e22;
        out.hat = Math.random() < 0.5 ? { type: pick(["bandana", "cap", "capBack"]), color: gang } : null;
        out.glasses = Math.random() < 0.35; out.chain = Math.random() < 0.3;
        out.hairStyle = pick(["buzz", "fade", "cornrows", "bald", "short"]);
    }
    return out;
}
const HAIR = [0x2b1d14, 0x5a3b22, 0xc79a4a, 0x1a1a1a, 0x8a4b2a, 0x9a9a9a];
const SHOES = [0x222222, 0x5a3b22, 0xf0f0f0, 0x8c2929, 0x2f5f9a];
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

function createNpc(o) {
    const G = npcGeos();
    const kind = o.kind;
    const armed = kind === "guard" || kind === "thug" || LAW[kind];
    const outfit = o.outfit || outfitFor(kind, o);
    const h = buildHuman(outfit);
    const g = h.root;
    if (kind === "swat" || kind === "fbi") {
        const s = makeSign(kind === "swat" ? "SWAT" : "FBI", kind === "swat" ? 0x15171a : 0x1b2a4a, 0.34);
        s.position.set(0, 0.06, 0.16);
        s.rotation.y = Math.PI;
        h.bones.chest.add(s);
    }
    let gun = null;
    if (armed) {
        gun = new THREE.Mesh(kind === "swat" || kind === "fbi" || kind === "thug" ? G.rifle : G.pistol, vcMat);
        gun.position.set(0, -0.06, 0);
        gun.visible = !!LAW[kind] || kind === "thug";
        h.bones.haR.add(gun);
    }
    const phone = new THREE.Mesh(G.phone, mat(0x1a1a1a));
    phone.position.set(0, -0.07, -0.03);
    phone.visible = false;
    h.bones.haL.add(phone);

    g.position.set(o.x, o.y || 0, o.z);
    g.rotation.y = o.yaw || 0;
    scene.add(g);

    const n = {
        kind, group: g, h, gun, phone, shop: o.shop || null, scale: h.scale,
        alive: true, removed: false, hp: NPC_HP[kind] || 100, handsT: 0, fleeT: 0, deadT: 0, deadBase: 0,
        armUp: 0, armFwd: 0, callAmt: 0, moveAmt: 0, crouch: 0, crouchTarget: 0, phase: Math.random() * 6.28,
        homeYaw: o.yaw || 0, fireT: rnd(0.4, 1), axis: "x", dir: 1, speed: 2, run: false,
        callT: 0, noCallUntil: 0, aimedAt: -10, icon: null, alerted: false, phoneDropped: false,
        vy: 0, path: [], planKey: "", planT: 0, losT: 0, sees: false, car: null, leaving: false,
        walking: false, side: 1, sideT: 0, look: 0,
        // táctica policial
        state: "search", thinkT: 0, cover: null, peekT: 0, peek: false, peekSide: 1, suppressT: 0,
        ammo: kind === "swat" ? 30 : (kind === "fbi" ? 20 : 12), reloadT: 0, burst: 0, strafeT: 0, strafeDir: 1,
        role: "assault", shield: null, flankSide: Math.random() < 0.5 ? 1 : -1
    };
    n.magSize = n.ammo;
    npcs.push(n);
    return n;
}

function removeNpc(n) {
    if (n.removed) return;
    n.removed = true;
    scene.remove(n.group);
    if (n.icon) { scene.remove(n.icon); n.icon = null; }
    if (n.h) n.h.geo.dispose();
    const i = npcs.indexOf(n);
    if (i >= 0) npcs.splice(i, 1);
}

// Peatones: aparecen cerca de ti para que la ciudad no se vea vacía
function spawnPedestrian(initial) {
    const pp = player.position;
    for (let tries = 0; tries < 10; tries++) {
        const axis = Math.random() < 0.5 ? "x" : "z";
        const lane = pick(ROADS) + pick([-1, 1]) * LANE;
        const base = axis === "x" ? pp.x : pp.z;
        const s = THREE.MathUtils.clamp(base + rnd(-150, 150), -CITY_HALF + 8, CITY_HALF - 8);
        const x = axis === "x" ? s : lane;
        const z = axis === "x" ? lane : s;
        const d = Math.hypot(x - pp.x, z - pp.z);
        if (d > 160 || d < (initial ? 8 : 55)) continue;
        const n = createNpc({ kind: "civilian", x, z });
        n.axis = axis;
        n.dir = Math.random() < 0.5 ? 1 : -1;
        n.speed = rnd(1.6, 2.8);
        n.group.rotation.y = axis === "x" ? yawTo(n.dir, 0) : yawTo(0, n.dir);
        return n;
    }
    return null;
}

function maintainPedestrians(dt) {
    pedTimer -= dt;
    if (pedTimer > 0) return;
    pedTimer = 0.8;
    let count = 0;
    for (const n of npcs) if (n.kind === "civilian" && n.alive) count++;
    if (count < 60) spawnPedestrian(false);
}

// Levanta las manos (cuando le apuntas). Si estaba llamando a la policía, suelta el teléfono.
function scareNpc(n, sec) {
    if (!n.alive || n.kind === "guard" || n.kind === "thug" || LAW[n.kind]) return;
    n.fleeT = 0;
    n.handsT = Math.max(n.handsT, sec);
    n.aimedAt = elapsed;
    if (n.callT > 0 || (!n.phoneDropped && n.kind === "shop" && n.shop && n.shop.threatT > 0)) {
        if (n.callT > 0) toast("¡Le hiciste soltar el teléfono! Ya no podrá llamar", 2);
        n.callT = 0;
        n.noCallUntil = Infinity;
        if (!n.phoneDropped) {
            n.phoneDropped = true;
            const p = n.group.position;
            const dropped = new THREE.Mesh(npcGeos().phone, mat(0x1a1a1a));
            dropped.position.set(p.x + rnd(-0.4, 0.4), p.y + 0.02, p.z + rnd(-0.4, 0.4));
            dropped.rotation.set(Math.PI / 2, 0, rnd(0, 6));
            scene.add(dropped);
        }
    }
}

// Sale corriendo (cuando oye disparos)
function panicNpc(n, sec) {
    if (!n.alive || n.kind !== "civilian" || n.handsT > 0) return;
    if (n.fleeT <= 0) n.dir = Math.sign(n.group.position[n.axis] - player.position[n.axis]) || n.dir;
    n.fleeT = Math.max(n.fleeT, sec);
}

function killNpc(n, byPlayer) {
    if (!n.alive) return;
    n.alive = false;
    n.hp = 0;
    n.deadT = 0;
    n.callT = 0;
    n.deadBase = n.group.position.y;
    n.group.visible = true;
    if (n.gun) n.gun.visible = false;
    if (n.shield) n.shield.visible = false;
    n.phone.visible = false;
    if (n.icon) { scene.remove(n.icon); n.icon = null; }
    poseHuman(n.h, { t: 0 });
    n.h.bones.upL.rotation.z = -0.6;
    n.h.bones.upR.rotation.z = 0.5;
    n.h.bones.thL.rotation.x = 0.2;
    if (!byPlayer) return;
    if (LAW[n.kind]) {
        copKills++;
        if (copKills % 3 === 0 && wanted > 0 && wanted < 5) { wanted++; toast("¡Mataste policías! Más refuerzos en camino", 2); }
    } else if (wanted === 0 && n.kind !== "thug") {
        triggerAlarm(1, 35, "Alguien vio el crimen y llamó a la policía");
    }
    if (n.shop) n.shop.threatT = 10;
}

let callTex = null;
function makeCallIcon() {
    if (!callTex) {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g = c.getContext("2d");
        g.fillStyle = "#e02424";
        g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
        g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke();
        g.fillStyle = "#ffffff";
        g.font = "bold 86px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("!", 64, 68);
        callTex = new THREE.CanvasTexture(c);
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: callTex, depthTest: false }));
    s.scale.set(1.3, 1.3, 1);
    s.renderOrder = 999;
    return s;
}

// ---------- MOVIMIENTO Y NAVEGACIÓN ----------
function npcGravity(n, dt) {
    const p = n.group.position;
    const fh = floorHeight(p.x, p.z, p.y);
    if (p.y > fh + 0.05) {
        n.vy -= gravity * dt;
        p.y += n.vy * dt;
        if (p.y <= fh) { p.y = fh; n.vy = 0; }
    } else {
        p.y = fh;
        n.vy = 0;
    }
}

function moveNpcToward(n, tx, tz, dt, speed) {
    const p = n.group.position;
    let dx = tx - p.x, dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    n.walking = false;
    if (d < 0.3) return;
    dx /= d; dz /= d;
    const step = Math.min(d, speed * dt);
    const tryMove = (mx, mz) => {
        const nx = p.x + mx * step, nz = p.z + mz * step;
        if (hitsCollider(nx, nz, p.y + 0.05, 0.35, 1.9, null)) return false;
        p.x = nx; p.z = nz;
        return true;
    };
    let moved = false;
    if (n.sideT > 0) {
        n.sideT -= dt;
        moved = tryMove(-dz * n.side, dx * n.side);
    }
    if (!moved) moved = tryMove(dx, dz);
    if (!moved && Math.abs(dx) > 0.2) moved = tryMove(Math.sign(dx), 0);
    if (!moved && Math.abs(dz) > 0.2) moved = tryMove(0, Math.sign(dz));
    if (!moved) { n.side = Math.random() < 0.5 ? 1 : -1; n.sideT = 0.8; }
    n.walking = moved;
    if (moved) turnTo(n.group, yawTo(dx, dz), Math.min(1, dt * 8));
}

// ¿En qué edificio y en qué piso está un punto?
function zoneOf(x, z, y) {
    for (const it of interiors) {
        if (x > it.minX && x < it.maxX && z > it.minZ && z < it.maxZ) {
            return { it, lv: y < -3 ? -1 : (y > 3.5 ? 1 : 0) };
        }
    }
    return { it: null, lv: 0 };
}

// Camino por puertas y rampas para llegar a donde estás
function planPath(from, fy, to, ty) {
    const a = zoneOf(from.x, from.z, fy), b = zoneOf(to.x, to.z, ty);
    const path = [];
    if (a.it === b.it && a.lv === b.lv) return path;
    if (a.it) {
        if (a.it !== b.it || a.lv !== b.lv) {
            if (a.lv === -1) path.push(a.it.downOff, a.it.downBot, a.it.downTop);
            if (a.lv === 1) path.push(a.it.upTop, a.it.upBot);
        }
        if (a.it !== b.it) path.push(a.it.doorIn, a.it.doorOut);
    }
    if (b.it) {
        if (a.it !== b.it) path.push(b.it.doorOut, b.it.doorIn);
        if (b.lv === -1) path.push(b.it.downTop, b.it.downBot, b.it.downOff);
        if (b.lv === 1) path.push(b.it.upBot, b.it.upTop);
    }
    return path.filter(Boolean);
}

function navigate(n, goal, dt, speed) {
    const p = n.group.position;
    n.planT -= dt;
    const gz = zoneOf(goal.x, goal.z, goal.y);
    const key = interiors.indexOf(gz.it) + ":" + gz.lv;
    if (key !== n.planKey || (n.planT <= 0 && n.path.length === 0)) {
        n.planKey = key;
        n.planT = 2;
        n.path = planPath(p, p.y, goal, goal.y);
    }
    let tx = goal.x, tz = goal.z;
    if (n.path.length) {
        const w = n.path[0];
        if (Math.hypot(w.x - p.x, w.z - p.z) < 1.6) n.path.shift();
        if (n.path.length) { tx = n.path[0].x; tz = n.path[0].z; }
    }
    moveNpcToward(n, tx, tz, dt, speed);
}

const _pt = { x: 0, y: 0, z: 0, eyeY: 0 };
function playerTarget() {
    const c = inCar();
    if (c) { _pt.x = c.x; _pt.z = c.z; _pt.y = 0; _pt.eyeY = 1.5; }
    else { _pt.x = player.position.x; _pt.z = player.position.z; _pt.y = player.position.y; _pt.eyeY = player.position.y + 1.6; }
    return _pt;
}

const _ce = new THREE.Vector3(), _ct = new THREE.Vector3();

const COP_MEGAPHONE = ["¡POLICÍA! ¡Suelta el arma y ponte en el suelo!", "¡Unidad 4, sospechoso a la vista!", "¡Estás rodeado, ríndete!",
    "¡Cúbranme, voy a flanquear!", "¡Tiene un arma! ¡A cubierto!", "¡Central, solicito refuerzos!"];
let megaphoneT = 0;
function copShout() {
    if (elapsed < megaphoneT) return;
    megaphoneT = elapsed + rnd(9, 15);
    toast("🚔 " + pick(COP_MEGAPHONE), 2.2);
}

function lawShoot(n, dist, fromPos) {
    const p = fromPos || n.group.position;
    const acc = { guard: 0.6, police: 0.52, swat: 0.64, fbi: 0.7, thug: 0.45, heli: 0.38 }[n.kind] || 0.5;
    const dmg = { guard: 8, police: 7, swat: 9, fbi: 9, thug: 8, heli: 12 }[n.kind] || 7;
    const from = v3(p.x, p.y + (fromPos ? 0 : 1.5), p.z);
    const to = camera.position.clone();
    let chance = THREE.MathUtils.clamp(acc - dist * 0.011, 0.08, 0.7);
    const cc = inCar();
    if (cc) chance *= Math.abs(cc.speed || 0) > 8 ? 0.45 : 0.7;
    else if (playerMoving) chance *= keys["shift"] ? 0.6 : 0.78;
    if (n.walking) chance *= 0.7;
    if (n.suppressT > 0) chance *= 0.4;
    const hit = Math.random() < chance;
    if (!hit) {
        to.x += rnd(-1.6, 1.6);
        to.y += rnd(-1, 1);
        to.z += rnd(-1.6, 1.6);
        if (Math.random() < 0.3) {   // la bala pega cerca de ti
            const d = to.clone().sub(from).normalize();
            const t = wallDistance(from, d, 200);
            if (t < 199) addDecal(from.clone().addScaledVector(d, t), hitNormal(lastRayCollider, from.clone().addScaledVector(d, t)));
        }
    }
    addTracer(from, to, 0xff8a6a);
    noiseBurst(0.12, 0.22 * Math.max(0, 1 - dist / 90), 2200);
    if (hit) {
        if (vehicle) { damageCar(vehicle, dmg * 1.6); damagePlayer(dmg * 0.35 * (1 - (vehicle.armor || 0))); }
        else damagePlayer(dmg * (ride ? 0.5 : 1));
    }
    if (Math.random() < 0.15) copShout();
}

function updateGuard(n, dt, dx, dz, dist) {
    const p = n.group.position;
    const hostile = !dead && (n.alerted || (n.kind === "thug" ? dist < 16 || (armedGun() && dist < 30) : (armedGun() || (n.shop && n.shop.alarmed))));
    if (n.kind === "thug" && hostile && !n.alerted) { n.alerted = true; toast("¡Te descubrieron los guardias!", 2); }
    let alert = false;
    if (hostile && dist < 45) {
        n.losT -= dt;
        if (n.losT <= 0) {
            n.losT = 0.25;
            const T = playerTarget();
            _ce.set(p.x, p.y + 1.75 * n.scale, p.z);
            _ct.set(T.x, T.eyeY, T.z);
            n.sees = segmentClear(_ce, _ct);
        }
        alert = n.sees;
    }
    if (n.gun) n.gun.visible = hostile || n.kind === "thug";
    if (n.reloadT > 0) { n.reloadT -= dt; if (n.reloadT <= 0) n.ammo = n.magSize; }
    if (alert) {
        turnTo(n.group, yawTo(dx, dz), Math.min(1, dt * 10));
        n.fireT -= dt;
        if (n.fireT <= 0 && n.reloadT <= 0) {
            n.fireT = rnd(0.6, 1.1);
            lawShoot(n, dist);
            if (--n.ammo <= 0) n.reloadT = 2;
        }
    } else {
        turnTo(n.group, dist < 18 ? yawTo(dx, dz) : n.homeYaw, Math.min(1, dt * 5));
    }
    return alert;
}

// Busca un lugar para cubrirse cerca: detrás de autos, esquinas o muros
function findCover(n, T) {
    const p = n.group.position;
    let best = null, bestScore = 1e9;
    const ideal = n.kind === "fbi" ? 20 : 15;
    forColliders(p.x - 16, p.x + 16, p.z - 16, p.z + 16, (c) => {
        if (!c.move || c.maxY < 1.1 || c.minY > p.y + 0.5 || c.maxY - c.minY > 200) return false;
        const pts = [
            [c.minX - 0.9, c.minZ - 0.9], [c.maxX + 0.9, c.minZ - 0.9], [c.minX - 0.9, c.maxZ + 0.9], [c.maxX + 0.9, c.maxZ + 0.9],
            [THREE.MathUtils.clamp(p.x, c.minX, c.maxX), c.minZ - 0.9], [THREE.MathUtils.clamp(p.x, c.minX, c.maxX), c.maxZ + 0.9],
            [c.minX - 0.9, THREE.MathUtils.clamp(p.z, c.minZ, c.maxZ)], [c.maxX + 0.9, THREE.MathUtils.clamp(p.z, c.minZ, c.maxZ)]
        ];
        for (const [x, z] of pts) {
            const dSelf = Math.hypot(x - p.x, z - p.z);
            const dT = Math.hypot(x - T.x, z - T.z);
            if (dSelf > 16 || dT < 7 || dT > ideal + 14) continue;
            if (hitsCollider(x, z, p.y + 0.05, 0.35, 1.9, null)) continue;
            _ct.set(T.x, T.eyeY, T.z);
            _ce.set(x, p.y + 1.0, z);
            if (segmentClear(_ct, _ce)) continue;   // desde ahí te verían agachado: no sirve
            const score = dSelf + Math.abs(dT - ideal) * 0.6;
            if (score < bestScore) { bestScore = score; best = { x, z, cx: (c.minX + c.maxX) / 2, cz: (c.minZ + c.maxZ) / 2 }; }
        }
        return false;
    });
    return best;
}

function copFire(n, dt, dist) {
    if (n.reloadT > 0) return;
    n.fireT -= dt;
    if (n.fireT > 0) return;
    if (n.ammo <= 0) { n.reloadT = n.kind === "swat" ? 2.4 : 2; n.ammo = n.magSize; return; }
    lawShoot(n, dist);
    n.ammo--;
    if (n.kind === "swat") {
        n.burst++;
        n.fireT = n.burst % 3 === 0 ? rnd(0.7, 1.1) : 0.12;
    } else if (n.kind === "fbi") n.fireT = rnd(0.45, 0.8);
    else n.fireT = rnd(0.75, 1.25);
}

function updateCop(n, dt, dx, dz, dist) {
    const p = n.group.position;
    npcGravity(n, dt);
    const T = playerTarget();
    const speed = n.kind === "fbi" ? 6.2 : (n.kind === "swat" ? (n.shield ? 3.2 : 5) : 5.6);
    const c = n.car;
    const carOk = c && policeCars.includes(c) && c.deployed;
    n.crouchTarget = 0;
    n.run = true;

    // volver a la patrulla (para irse o para seguirte si escapas en auto)
    if (carOk && (n.leaving || (inCar() && dist > 32))) {
        if (Math.hypot(c.x - p.x, c.z - p.z) < 3.4) { c.crewBack++; removeNpc(n); return false; }
        moveNpcToward(n, c.x, c.z, dt, speed);
        return false;
    }
    if (n.leaving) {
        if (dist > 55) { removeNpc(n); return false; }
        moveNpcToward(n, p.x - dx, p.z - dz, dt, 3);
        return false;
    }

    // ¿te ve?
    n.losT -= dt;
    if (n.losT <= 0) {
        n.losT = 0.2 + Math.random() * 0.1;
        _ce.set(p.x, p.y + 1.75, p.z);
        _ct.set(T.x, T.eyeY, T.z);
        const was = n.sees;
        n.sees = !dead && dist < 80 && segmentClear(_ce, _ct);
        if (n.sees && !was) { n.thinkT = 0; if (Math.random() < 0.5) copShout(); }
    }
    if (n.sees) { lastSeenAt = elapsed; lastKnown.set(T.x, T.y, T.z); }
    if (n.reloadT > 0) { n.reloadT -= dt; n.crouchTarget = 1; }
    if (n.suppressT > 0) n.suppressT -= dt;

    const range = n.kind === "fbi" ? 34 : (n.kind === "swat" ? 28 : 24);
    n.thinkT -= dt;
    if (n.thinkT <= 0) {
        n.thinkT = rnd(1.4, 2.8);
        if (!n.sees) { n.state = "search"; n.cover = null; }
        else if (n.role === "flank" && dist > 10 && dist < 60) n.state = "flank";
        else if (dist > range) n.state = "advance";
        else if (n.shield) n.state = "push";
        else {
            const keep = n.cover && n.state === "cover" && Math.random() < 0.7;
            if (!keep) {
                const cv = findCover(n, T);
                if (cv && Math.random() < 0.85) { n.cover = cv; n.state = "cover"; n.peek = false; n.peekT = rnd(0.6, 1.4); }
                else n.state = "fight";
            }
        }
    }

    let aim = false;
    switch (n.state) {
        case "search":
            navigate(n, lastKnown, dt, speed * 0.8);
            break;
        case "advance":
            navigate(n, T, dt, speed);
            if (n.sees && dist < range * 1.4 && (n.kind === "swat" || n.kind === "fbi")) { aim = true; copFire(n, dt, dist); }
            break;
        case "flank": {
            // rodearte por un lado
            const a = Math.atan2(p.z - T.z, p.x - T.x) + n.flankSide * 1.3;
            const fx = T.x + Math.cos(a) * 13, fz = T.z + Math.sin(a) * 13;
            moveNpcToward(n, fx, fz, dt, speed * 1.05);
            if (Math.hypot(fx - p.x, fz - p.z) < 2.5) { n.state = "fight"; n.role = "assault"; }
            if (n.sees && dist < range) { aim = true; copFire(n, dt, dist); }
            break;
        }
        case "push":   // SWAT con escudo: avanza disparando
            aim = n.sees;
            if (dist > 8) moveNpcToward(n, T.x, T.z, dt, speed);
            else n.walking = false;
            n.run = false;
            if (n.sees) copFire(n, dt, dist);
            break;
        case "cover": {
            const cv = n.cover;
            const dc = Math.hypot(cv.x - p.x, cv.z - p.z);
            if (dc > 0.8 && !n.peek) {
                moveNpcToward(n, cv.x, cv.z, dt, speed);
                if (n.sees && dist < range && n.kind !== "police") { aim = true; copFire(n, dt, dist); }
                break;
            }
            // agacharse y asomarse para disparar
            n.peekT -= dt;
            if (n.suppressT > 0 || n.reloadT > 0) { n.peek = false; n.peekT = Math.max(n.peekT, 0.6); }
            else if (n.peekT <= 0) { n.peek = !n.peek; n.peekT = n.peek ? rnd(1.2, 2.4) : rnd(0.8, 1.6); }
            if (n.peek) {
                // si no ves al jugador de pie, da un paso al lado
                const px = T.x - cv.cx, pz = T.z - cv.cz;
                const l = Math.hypot(px, pz) || 1;
                const sx = cv.x - pz / l * 1.4 * n.peekSide, sz = cv.z + px / l * 1.4 * n.peekSide;
                if (!n.sees) moveNpcToward(n, sx, sz, dt, 2.5);
                else n.walking = false;
                aim = true;
                if (n.sees) copFire(n, dt, dist);
            } else {
                if (dc > 0.4) moveNpcToward(n, cv.x, cv.z, dt, 3); else n.walking = false;
                n.crouchTarget = 1;
            }
            break;
        }
        default: {   // "fight": en campo abierto se mueve de lado mientras dispara
            n.strafeT -= dt;
            if (n.strafeT <= 0) { n.strafeT = rnd(1, 2); n.strafeDir = -n.strafeDir; }
            const l = dist || 1;
            const sx = p.x - dz / l * 3 * n.strafeDir, sz = p.z + dx / l * 3 * n.strafeDir;
            if (dist > range * 0.8) moveNpcToward(n, T.x, T.z, dt, speed * 0.6);
            else moveNpcToward(n, sx, sz, dt, 2.6);
            n.run = false;
            aim = n.sees;
            if (n.sees) copFire(n, dt, dist);
            if (n.suppressT > 0) n.crouchTarget = 0.6;
        }
    }
    if (aim) turnTo(n.group, yawTo(dx, dz), Math.min(1, dt * 10));
    return aim;
}

function updateNpcs(dt) {
    const pp = player.position;
    const k = Math.min(1, dt * 8);
    for (let i = npcs.length - 1; i >= 0; i--) {
        const n = npcs[i];
        if (!n || n.removed) continue;
        const g = n.group, p = g.position;
        const dx = pp.x - p.x, dz = pp.z - p.z;
        const dist = Math.hypot(dx, dz);

        if (!n.alive) {
            n.deadT += dt;
            g.rotation.x += (Math.PI / 2 - g.rotation.x) * Math.min(1, dt * 6);
            p.y += (n.deadBase + 0.14 - p.y) * Math.min(1, dt * 6);
            if (n.deadT > (LAW[n.kind] ? 20 : 30)) removeNpc(n);
            continue;
        }

        g.visible = dist < 170;
        let up = 0, fwd = 0, moving = false, call = 0;
        n.run = false;

        if (n.kind === "civilian") {
            if (dist > 220) { removeNpc(n); continue; }
            if (n.handsT > 0) {
                n.handsT -= dt;
                up = 1;
                turnTo(g, yawTo(dx, dz), k);
            } else {
                let sp = n.speed;
                if (n.fleeT > 0) { n.fleeT -= dt; sp = 6.5; n.run = true; }
                p[n.axis] += n.dir * sp * dt;
                if (p[n.axis] > CITY_HALF - 10) n.dir = -1;
                else if (p[n.axis] < -CITY_HALF + 10) n.dir = 1;
                moving = true;
                turnTo(g, n.axis === "x" ? yawTo(n.dir, 0) : yawTo(0, n.dir), k);
            }
        } else if (n.kind === "shop") {
            if (n.handsT > 0) {
                n.handsT -= dt;
                up = 1;
                turnTo(g, yawTo(dx, dz), k);
            } else {
                turnTo(g, dist < 18 ? yawTo(dx, dz) : n.homeYaw, k * 0.6);
            }
            if (n.callT > 0) {
                call = 1;
                if (!n.icon) { n.icon = makeCallIcon(); scene.add(n.icon); }
                n.icon.position.set(p.x, p.y + 2.55, p.z);
                n.icon.scale.setScalar(0.9 + Math.sin(elapsed * 8) * 0.12);
                n.phone.visible = true;
            } else {
                if (n.icon) { scene.remove(n.icon); n.icon = null; }
                n.phone.visible = false;
            }
        } else if (n.kind === "guard" || n.kind === "thug") {
            fwd = updateGuard(n, dt, dx, dz, dist) ? 1 : 0;
            if (n.reloadT > 0) fwd = 0;
        } else {
            fwd = updateCop(n, dt, dx, dz, dist) ? 1 : 0;
            if (n.removed) continue;
            moving = n.walking;
        }

        // postura y animación con huesos
        n.armUp += (up - n.armUp) * Math.min(1, dt * 10);
        n.armFwd += (fwd - n.armFwd) * Math.min(1, dt * 10);
        n.callAmt += (call - n.callAmt) * Math.min(1, dt * 8);
        n.moveAmt += ((moving ? 1 : 0) - n.moveAmt) * Math.min(1, dt * 8);
        n.crouch += (n.crouchTarget - n.crouch) * Math.min(1, dt * 8);
        if (n.kind !== "civilian" && !LAW[n.kind]) n.crouchTarget = 0;
        const runK = n.run || n.fleeT > 0;
        n.phase += dt * (moving ? (runK ? 11 : 6.5) : 0);
        if (dist < 90) {
            const lookY = (n.kind === "shop" && dist < 12 && n.handsT <= 0) ? THREE.MathUtils.clamp(wrapAngle(yawTo(dx, dz) - g.rotation.y), -0.9, 0.9) : 0;
            n.look += (lookY - n.look) * Math.min(1, dt * 4);
            poseHuman(n.h, {
                phase: n.phase, move: n.moveAmt, run: runK, up: n.armUp, aim: n.armFwd,
                twoHand: n.kind !== "guard" && !n.shield, call: n.callAmt, crouch: n.crouch, look: n.look,
                t: elapsed + i, reload: n.reloadT > 0
            });
        }
    }
}

// =====================================================================
// POLICÍA: alarma, nivel de búsqueda, patrullas, SWAT y FBI
// =====================================================================
function triggerAlarm(stars, delay, msg, fromNet) {
    if (dead) return;
    if (heist && heist.active && heist.hack) { delay *= 2; stars = Math.min(stars, 4); }
    wanted = Math.min(5, Math.max(wanted, stars));
    if (!copsActive) {
        const at = elapsed + delay;
        dispatchAt = dispatchAt < 0 ? at : Math.min(dispatchAt, at);
    }
    lastSeenAt = elapsed;
    lastKnown.copy(player.position);
    if (msg) toast(msg, 3.5);
    alarmSound();
    if (!fromNet) netEmit("alarm", { x: player.position.x, z: player.position.z, stars, delay });
}

function policeCalled(shop) {
    triggerAlarm(Math.min(5, shop.cfg.stars + 1), 10, "📞 ¡Llamaron a la policía! Llegarán muy pronto");
}

function clearWanted(hard) {
    wanted = 0;
    copsActive = false;
    dispatchAt = -1;
    if (hard) {
        for (const c of policeCars.slice()) removeCar(c);
        for (const n of npcs.slice()) if (LAW[n.kind]) removeNpc(n);
        if (heli) { scene.remove(heli.g); heli = null; }
        return;
    }
    for (const c of policeCars) { c.leaving = true; c.pursue = false; c.leaveT = 0; }
    for (const n of npcs) if (LAW[n.kind]) n.leaving = true;
}

function updateWanted(dt) {
    if (wanted <= 0) return;
    if (!copsActive) {
        if (dispatchAt >= 0 && elapsed >= dispatchAt) {
            copsActive = true;
            dispatchAt = -1;
            copSpawnT = 0;
            copsSince = elapsed;
            toast("🚨 ¡Llegó la policía! Escapa o escóndete", 3);
        } else return;
    }
    // al llegar, la central les dice dónde estás durante un rato
    if (elapsed - copsSince < 20) {
        lastSeenAt = elapsed;
        if (vehicle) lastKnown.set(vehicle.x, 0, vehicle.z); else lastKnown.copy(player.position);
    }

    copSpawnT -= dt;
    if (copSpawnT <= 0) {
        copSpawnT = 4;
        const have = { police: 0, swat: 0, fbi: 0 }, need = { police: 0, swat: 0, fbi: 0 };
        for (const c of policeCars) if (!c.leaving) have[c.kind]++;
        for (const kk of WANTED_UNITS[wanted]) need[kk]++;
        let foot = 0;
        for (const n of npcs) if (LAW[n.kind] && n.alive && !n.leaving) foot++;
        if (foot < 18) {
            for (const kk of ["police", "swat", "fbi"]) {
                if (have[kk] < need[kk]) { spawnPoliceCar(kk); break; }
            }
        }
    }

    roadblockT -= dt;
    if (wanted >= 3 && vehicle && roadblockT <= 0) roadblockT = trySpawnRoadblock() ? 35 : 2;

    // sirena
    sirenT -= dt;
    if (sirenT <= 0) {
        sirenT = 0.55;
        sirenHi = !sirenHi;
        let best = 1e9;
        for (const c of policeCars) best = Math.min(best, Math.hypot(c.x - player.position.x, c.z - player.position.z));
        if (best < 100) tone(sirenHi ? 960 : 720, 0.5, 0.03 * (1 - best / 100), "sine");
    }

    if (elapsed - lastSeenAt > 12 + wanted * 5) {
        clearWanted(false);
        toast("😎 ¡Perdiste a la policía!", 3.5);
    }
}

// ---------- HELICÓPTERO DE LA POLICÍA (4 y 5 estrellas) ----------
let heli = null, heliCooldown = 0, roadblockT = 0;
function spawnHeli() {
    const T = playerTarget();
    const g = new THREE.Group();
    const parts = [
        P(UNIT_SPH, 0x1d2b4a, 0, 0, 0, 0, 0, 0, 1.5, 1.25, 2.6),
        P(UNIT_BOX, 0xf2f2f2, 0, -0.2, 0, 0, 0, 0, 3.02, 0.35, 3.2),
        P(UNIT_SPH, 0x1c2a34, 0, 0.2, -1.7, 0, 0, 0, 1.15, 0.9, 1.2),
        P(UNIT_CYL, 0x1d2b4a, 0, 0.2, 4.2, Math.PI / 2, 0, 0, 0.35, 4.2, 0.35),
        P(UNIT_BOX, 0x1d2b4a, 0, 0.9, 6.1, 0, 0, 0, 0.12, 1.6, 1.0),
        P(UNIT_BOX, 0x2a2d31, -1.0, -1.5, 0, 0, 0, 0, 0.12, 0.12, 3.6),
        P(UNIT_BOX, 0x2a2d31, 1.0, -1.5, 0, 0, 0, 0, 0.12, 0.12, 3.6),
        P(UNIT_BOX, 0x2a2d31, -0.8, -1.1, -0.8, 0, 0, 0.3, 0.1, 0.8, 0.1),
        P(UNIT_BOX, 0x2a2d31, 0.8, -1.1, -0.8, 0, 0, -0.3, 0.1, 0.8, 0.1),
        P(UNIT_BOX, 0x2a2d31, -0.8, -1.1, 0.8, 0, 0, 0.3, 0.1, 0.8, 0.1),
        P(UNIT_BOX, 0x2a2d31, 0.8, -1.1, 0.8, 0, 0, -0.3, 0.1, 0.8, 0.1),
        P(UNIT_CYL, 0x333333, 0, 1.35, 0, 0, 0, 0, 0.2, 0.5, 0.2)
    ];
    const body = new THREE.Mesh(mergeParts(parts), vcPaint);
    body.castShadow = true;
    g.add(body);
    for (const sx of [-1, 1]) {
        const s = makeSign("POLICIA", 0x1d2b4a, 2.4);
        s.position.set(sx * 1.52, 0.15, 0.3);
        s.rotation.y = sx * Math.PI / 2;
        g.add(s);
    }
    const rotor = new THREE.Group();
    rotor.position.y = 1.65;
    for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(UNIT_BOX, mat(0x222222));
        b.scale.set(0.3, 0.05, 11);
        b.rotation.y = i * Math.PI / 4 * 2;
        rotor.add(b);
    }
    g.add(rotor);
    const tail = new THREE.Mesh(UNIT_BOX, mat(0x222222));
    tail.scale.set(0.05, 2.2, 0.25);
    tail.position.set(0.25, 0.9, 6.3);
    g.add(tail);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 40, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff6cc, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.geometry.translate(0, -20, 0);
    g.add(cone);
    const a = Math.random() * Math.PI * 2;
    const x = T.x + Math.cos(a) * 220, z = T.z + Math.sin(a) * 220;
    g.position.set(x, 70, z);
    scene.add(g);
    heli = { g, rotor, tail, cone, x, z, y: 70, hp: 700, orbit: a, fireT: 3, losT: 0, sees: false, falling: false, vy: 0, leaving: false, soundT: 0 };
    toast("🚁 ¡Llegó el helicóptero de la policía!", 3);
}

function updateHeli(dt) {
    if (!heli) {
        heliCooldown -= dt;
        if (copsActive && wanted >= 4 && heliCooldown <= 0) spawnHeli();
        return;
    }
    const h = heli, T = playerTarget();
    h.rotor.rotation.y += dt * 28;
    h.tail.rotation.x += dt * 40;
    h.soundT -= dt;
    const dist = Math.hypot(h.x - T.x, h.z - T.z);
    if (h.soundT <= 0) { h.soundT = 0.11; noiseBurst(0.08, 0.12 * Math.max(0, 1 - dist / 160), 180); }
    if (h.falling) {
        h.vy -= 18 * dt;
        h.y += h.vy * dt;
        h.g.rotation.y += dt * 4;
        h.g.position.set(h.x, h.y, h.z);
        if (h.y < floorHeight(h.x, h.z, h.y) + 1) {
            explode(v3(h.x, h.y, h.z), 14, true);
            scene.remove(h.g);
            heli = null;
            heliCooldown = 60;
        }
        return;
    }
    if (h.leaving || wanted < 4 || !copsActive) {
        h.leaving = true;
        h.y += dt * 8;
        h.x += Math.cos(h.orbit) * 30 * dt;
        h.z += Math.sin(h.orbit) * 30 * dt;
        h.g.position.set(h.x, h.y, h.z);
        if (h.y > 140) { scene.remove(h.g); heli = null; }
        return;
    }
    h.orbit += dt * 0.22;
    const tx = lastKnown.x + Math.cos(h.orbit) * 30, tz = lastKnown.z + Math.sin(h.orbit) * 30;
    const k = Math.min(1, dt * 0.7);
    const vx = (tx - h.x) * k, vz = (tz - h.z) * k;
    h.x += vx; h.z += vz;
    h.y += (42 - h.y) * Math.min(1, dt * 0.5);
    h.g.position.set(h.x, h.y, h.z);
    h.g.rotation.set(THREE.MathUtils.clamp(vz * 0.6, -0.3, 0.3), Math.atan2(T.x - h.x, T.z - h.z) + Math.PI, THREE.MathUtils.clamp(-vx * 0.6, -0.3, 0.3));
    // reflector apuntando hacia ti
    h.cone.lookAt(T.x, T.y, T.z);
    h.cone.rotateX(-Math.PI / 2);
    h.losT -= dt;
    if (h.losT <= 0) {
        h.losT = 0.4;
        _ce.set(h.x, h.y - 2, h.z);
        _ct.set(T.x, T.eyeY, T.z);
        h.sees = !dead && segmentClear(_ce, _ct);
    }
    h.cone.material.opacity = h.sees ? 0.16 : 0.06;
    if (h.sees) {
        lastSeenAt = elapsed;
        lastKnown.set(T.x, T.y, T.z);
        h.fireT -= dt;
        if (h.fireT <= 0) {
            h.fireT = rnd(1.6, 2.6);
            lawShoot({ kind: "heli", walking: false, suppressT: 0 }, Math.hypot(dist, h.y), v3(h.x, h.y - 1.5, h.z));
        }
    }
}

function damageHeli(amount) {
    if (!heli || heli.falling) return;
    heli.hp -= amount;
    hitT = 0.15; hitColor = "#ffd23f";
    if (heli.hp <= 0) {
        heli.falling = true;
        toast("¡Derribaste el helicóptero!", 3);
        smokePuff(v3(heli.x, heli.y, heli.z), 0x333333, 4, 2, 2);
    }
}

// ---------- RETENES EN LA CALLE ----------
function trySpawnRoadblock() {
    if (!vehicle || Math.abs(vehicle.speed) < 10) return false;
    const c = vehicle;
    const fx = -Math.sin(c.heading), fz = -Math.cos(c.heading);
    const alongX = Math.abs(fx) > 0.8, alongZ = Math.abs(fz) > 0.8;
    if (!alongX && !alongZ) return false;
    let road = null, best = 1e9;
    for (const r of ROADS) {
        const d = Math.abs((alongX ? c.z : c.x) - r);
        if (d < best) { best = d; road = r; }
    }
    if (best > 8) return false;
    let s = (alongX ? c.x + Math.sign(fx) * 120 : c.z + Math.sign(fz) * 120);
    if (Math.abs(s) > CITY_HALF - 20) return false;
    if (ROADS.some((r) => Math.abs(s - r) < 12)) s += Math.sign(alongX ? fx : fz) * 14;
    for (const off of [-3.2, 3.2]) {
        const x = alongX ? s : road + off, z = alongX ? road + off : s;
        const pc = makeCar(x, z, alongX ? 0 : Math.PI / 2, 0x1d1f24, "police");
        Object.assign(pc, { mode: "police", axis: alongX ? "x" : "z", road, dir: 1, lastInter: null, crewN: 2, crew: [], crewBack: 0,
            deployed: false, losT: 0, sees: false, blockedT: 0, revT: 0, pursue: false, leaving: false, leaveT: 0, life: 0, roadblock: true });
        policeCars.push(pc);
        deployCrew(pc);
        setCarMoving(pc, false);
    }
    toast("🚧 ¡Retén de la policía más adelante!", 2.5);
    return true;
}

function laneOf(c) {
    return c.road + (c.axis === "x" ? c.dir : -c.dir) * 2.6;
}

function spawnPoliceCar(kind) {
    const T = playerTarget();
    for (let tries = 0; tries < 40; tries++) {
        const axis = Math.random() < 0.5 ? "x" : "z";
        const road = pick(ROADS);
        const s = THREE.MathUtils.clamp((axis === "x" ? T.x : T.z) + rnd(-180, 180), -CITY_HALF + 15, CITY_HALF - 15);
        const x = axis === "x" ? s : road, z = axis === "x" ? road : s;
        const d = Math.hypot(x - T.x, z - T.z);
        if (d < (tries < 25 ? 100 : 60) || d > 210) continue;
        const along = axis === "x" ? T.x - x : T.z - z;
        const dir = along >= 0 ? 1 : -1;
        const colors = { police: 0x1d1f24, swat: 0x2a2d33, fbi: 0x0e0f12 };
        const c = makeCar(x, z, headingFor(axis, dir), colors[kind], kind);
        setCarMoving(c, true);
        Object.assign(c, {
            mode: "police", axis, road, dir, lastInter: null, crewN: kind === "swat" ? 4 : 2, crew: [], crewBack: 0,
            deployed: false, losT: 0, sees: false, blockedT: 0, revT: 0, pursue: false, leaving: false, leaveT: 0, life: 0
        });
        if (axis === "x") c.z = laneOf(c); else c.x = laneOf(c);
        placeCar(c);
        policeCars.push(c);
        return c;
    }
    return null;
}

// Vuelve a poner la patrulla en la calle más cercana
function resnapCar(c) {
    let best = 1e9;
    for (const r of ROADS) {
        if (Math.abs(c.z - r) < best) { best = Math.abs(c.z - r); c.axis = "x"; c.road = r; }
        if (Math.abs(c.x - r) < best) { best = Math.abs(c.x - r); c.axis = "z"; c.road = r; }
    }
    const along = c.axis === "x" ? lastKnown.x - c.x : lastKnown.z - c.z;
    c.dir = along >= 0 ? 1 : -1;
    c.lastInter = null;
}

function abandonCar(c) {
    const i = policeCars.indexOf(c);
    if (i >= 0) policeCars.splice(i, 1);
    setCarMoving(c, false);
    c.mode = "parked";
    c.speed = 0;
    c.deployed = false;
    if (c.siren) { c.siren[0].color.setHex(0x440000); c.siren[1].color.setHex(0x000044); }
}

// Manejar por la cuadrícula de calles, girando en los cruces hacia el objetivo
function routeDrive(c, dt, goal) {
    const k = CAR_KINDS[c.kind];
    const m = c.axis === "x" ? c.x : c.z;
    let next = null;
    for (const r of ROADS) {
        if (Math.abs(r - m) < 1.5 && (next === null || Math.abs(r - m) < Math.abs(next - m))) next = r;
    }
    if (next !== null && c.lastInter !== next + c.axis) {
        c.lastInter = next + c.axis;
        const along = (c.axis === "x" ? goal.x : goal.z) - next;
        const cross = (c.axis === "x" ? goal.z : goal.x) - c.road;
        if (Math.abs(cross) > 12 && (Math.abs(cross) >= Math.abs(along) || Math.abs(along) < 40)) {
            const oldRoad = c.road;
            c.axis = c.axis === "x" ? "z" : "x";
            c.road = next;
            c.dir = Math.sign(cross) || 1;
            c.lastInter = oldRoad + c.axis;
        } else if (Math.abs(along) > 6) {
            c.dir = Math.sign(along) || c.dir;
        }
    }
    const want = headingFor(c.axis, c.dir);
    c.heading += THREE.MathUtils.clamp(wrapAngle(want - c.heading), -6 * dt, 6 * dt);
    let sp = k.speed * 0.8;
    if (Math.hypot(goal.x - c.x, goal.z - c.z) < 35) sp *= 0.6;
    c.speed += (sp - c.speed) * Math.min(1, dt * 1.5);
    const lane = laneOf(c);
    if (c.axis === "x") {
        c.x += c.dir * c.speed * dt;
        c.z += (lane - c.z) * Math.min(1, dt * 4);
        if (Math.abs(c.x) > CITY_HALF - 8) { c.dir = -Math.sign(c.x); c.x = Math.sign(c.x) * (CITY_HALF - 8.5); }
    } else {
        c.z += c.dir * c.speed * dt;
        c.x += (lane - c.x) * Math.min(1, dt * 4);
        if (Math.abs(c.z) > CITY_HALF - 8) { c.dir = -Math.sign(c.z); c.z = Math.sign(c.z) * (CITY_HALF - 8.5); }
    }
}

// Persecución directa cuando te tienen a la vista
function pursueDrive(c, dt, goal) {
    const k = CAR_KINDS[c.kind];
    if (c.revT > 0) {
        c.revT -= dt;
        c.speed = -6;
        c.heading += 1.2 * dt;
    } else {
        const want = yawTo(goal.x - c.x, goal.z - c.z);
        const diff = wrapAngle(want - c.heading);
        c.heading += THREE.MathUtils.clamp(diff, -2.4 * dt, 2.4 * dt);
        const dist = Math.hypot(goal.x - c.x, goal.z - c.z);
        let sp = k.speed * (1 - Math.min(0.6, Math.abs(diff) / 2));
        if (dist < 10) sp = Math.min(sp, inCar() ? Math.abs(inCar().speed || 0) + 6 : 4);
        c.speed += (sp - c.speed) * Math.min(1, dt * 2);
    }
    const nx = c.x - Math.sin(c.heading) * c.speed * dt;
    const nz = c.z - Math.cos(c.heading) * c.speed * dt;
    if (carBlocked(c, nx, nz)) {
        c.blockedT += dt;
        if (c.revT <= 0 && c.blockedT > 0.6) { c.revT = 0.9; c.blockedT = 0; }
        if (c.revT <= 0) c.speed = 0;
    } else {
        c.x = nx;
        c.z = nz;
        c.blockedT = Math.max(0, c.blockedT - dt);
    }
}

function deployCrew(c) {
    c.deployed = true;
    c.speed = 0;
    c.pursue = false;
    c.crew = [];
    c.crewBack = 0;
    const kind = c.kind === "car" ? "police" : c.kind;
    for (let i = 0; i < c.crewN; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const lz = c.kind === "swat" ? (i < 2 ? -1 : 1.5) : 0;
        let lx = side * (c.hw + 1.0);
        let x = c.x + lx * Math.cos(c.heading) + lz * Math.sin(c.heading);
        let z = c.z - lx * Math.sin(c.heading) + lz * Math.cos(c.heading);
        if (hitsCollider(x, z, 0.05, 0.5, 2, c.col)) {
            lx = -lx;
            x = c.x + lx * Math.cos(c.heading) + lz * Math.sin(c.heading);
            z = c.z - lx * Math.sin(c.heading) + lz * Math.cos(c.heading);
        }
        const n = createNpc({ kind, x, z, yaw: c.heading });
        n.car = c;
        n.fireT = rnd(0.6, 1.4);
        if (kind === "swat" && i === 0) {
            n.shield = new THREE.Mesh(npcGeos().shield, vcMat);
            n.shield.position.set(-0.05, 1.25, -0.42);
            n.group.add(n.shield);
            n.role = "shield";
        } else if ((kind === "fbi" && i % 2 === 1) || (kind === "police" && i === 1 && Math.random() < 0.45) || (kind === "swat" && i === 3)) {
            n.role = "flank";
        }
        c.crew.push(n);
    }
    c.crewN = 0;
    placeCar(c);
}

function updatePoliceCar(c, dt) {
    c.life += dt;
    if (c.siren) {
        const on = Math.floor(elapsed * 6) % 2 === 0;
        c.siren[0].color.setHex(on ? 0xff2020 : 0x440000);
        c.siren[1].color.setHex(on ? 0x000044 : 0x2060ff);
    }
    const T = playerTarget();
    const dist = Math.hypot(T.x - c.x, T.z - c.z);
    if (dist > 300) { removeCar(c); return; }

    if (c.leaving) {
        c.leaveT += dt;
        if (c.deployed) {
            const alive = c.crew.filter((n) => n.alive && !n.removed);
            if (alive.length) {
                if (c.leaveT > 40) { alive.forEach(removeNpc); removeCar(c); }
                return;
            }
            if (c.crewBack === 0) { abandonCar(c); return; }
            c.deployed = false;
            resnapCar(c);
        }
        routeDrive(c, dt, { x: c.x + (c.x - T.x) * 4, z: c.z + (c.z - T.z) * 4 });
        placeCar(c);
        if (dist > 150 || c.leaveT > 60) removeCar(c);
        return;
    }

    if (c.deployed) {
        const alive = c.crew.filter((n) => n.alive && !n.removed);
        if (alive.length === 0) {
            if (c.crewBack > 0) {
                c.crewN = c.crewBack;
                c.crewBack = 0;
                c.crew = [];
                c.deployed = false;
                resnapCar(c);
            } else {
                abandonCar(c);
            }
        }
        return;
    }

    c.losT -= dt;
    if (c.losT <= 0) {
        c.losT = 0.3;
        _ce.set(c.x, 1.8, c.z);
        _ct.set(T.x, T.eyeY, T.z);
        c.sees = !dead && dist < 60 && segmentClear(_ce, _ct);
    }
    if (c.sees) { lastSeenAt = elapsed; lastKnown.set(T.x, T.y, T.z); }
    const goal = c.sees ? T : lastKnown;
    const gd = Math.hypot(goal.x - c.x, goal.z - c.z);

    // bajarse a pie si estás caminando cerca
    if (!inCar() && ((c.sees && dist < 22) || gd < 15 || (c.pursue && c.blockedT > 2.5))) {
        deployCrew(c);
        return;
    }
    const alongGoal = c.axis === "x" ? goal.x - c.x : goal.z - c.z;
    if (!inCar() && !c.pursue && Math.abs(alongGoal) < 8 && gd < 55) {
        deployCrew(c);
        return;
    }
    if (c.sees && dist < 45) c.pursue = true;
    else if (c.pursue && (!c.sees || dist > 60)) { c.pursue = false; resnapCar(c); }

    if (c.pursue) pursueDrive(c, dt, goal); else routeDrive(c, dt, goal);
    placeCar(c);
    if (c.pursue && c.sees && dist < 40 && !dead) {
        c.fireT = (c.fireT || rnd(1, 2)) - dt;
        if (c.fireT <= 0) {
            c.fireT = rnd(0.9, 1.6);
            lawShoot({ kind: c.kind === "swat" ? "swat" : (c.kind === "fbi" ? "fbi" : "police"), walking: true, suppressT: 0 }, dist, v3(c.x, 1.7, c.z));
        }
    }

    // choque con tu auto
    if (vehicle) {
        const ddx = c.x - vehicle.x, ddz = c.z - vehicle.z;
        const dd = Math.hypot(ddx, ddz);
        const minD = c.hw + vehicle.hw + 1.2;
        if (dd < minD && dd > 0.01) {
            const push = minD - dd;
            c.x += ddx / dd * push;
            c.z += ddz / dd * push;
            c.speed *= 0.5;
            vehicle.speed *= 0.85;
            // embestida: te hacen girar
            const fx = -Math.sin(vehicle.heading), fz = -Math.cos(vehicle.heading);
            const side = Math.sign(fx * ddz - fz * ddx) || 1;
            vehicle.heading += side * Math.min(0.5, Math.abs(c.speed) * 0.03 + 0.15);
            shake = Math.max(shake, 0.3);
            noiseBurst(0.2, 0.35, 700);
            placeCar(c);
        }
    }
}

// =====================================================================
// ARMAS
// =====================================================================
const viewModels = {};
let vmRoot = null;

function armedGun() {
    return !!equipped && equipped !== "grenade" && !dead && (!inCar() || !!DRIVEBY[equipped]);
}

function buildViewModels() {
    // las armas se dibujan en su propia escena para que nunca atraviesen paredes
    vmScene = new THREE.Scene();
    vmCamera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.01, 10);
    vmScene.add(vmCamera);
    vmScene.add(new THREE.HemisphereLight(0xdcecff, 0x5a5245, 1.3));
    const key = new THREE.DirectionalLight(0xfff0d8, 2.2);
    key.position.set(0.6, 1, 0.4);
    vmScene.add(key);
    vmLight = new THREE.PointLight(0xffb050, 0, 3, 2);
    vmLight.position.set(0.1, -0.05, -0.8);
    vmScene.add(vmLight);
    vmScene.environment = scene.environment;
    vmRoot = new THREE.Group();
    vmCamera.add(vmRoot);

    const metal = new THREE.MeshStandardMaterial({ color: 0x2c2e32, metalness: 0.85, roughness: 0.32 });
    const poly = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: 0.1, roughness: 0.62 });
    const tan = new THREE.MeshStandardMaterial({ color: 0x6f5d45, metalness: 0.05, roughness: 0.7 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
    const skinM = new THREE.MeshStandardMaterial({ color: profile.outfit.skin || 0xf2bd91, roughness: 0.7 });
    const sleeveM = new THREE.MeshStandardMaterial({ color: profileShirt(), roughness: 0.9 });
    sleeveM.userData.sleeve = true;
    const lensM = new THREE.MeshStandardMaterial({ color: 0x4fa3ff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.35 });
    const dotM = new THREE.MeshBasicMaterial({ color: 0xff2020 });
    const flashMat = new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const greenM = new THREE.MeshStandardMaterial({ color: 0x3d5a3a, roughness: 0.6 });

    const vb = (gr, m, x, y, z, sx, sy, sz, rx) => {
        const me = new THREE.Mesh(UNIT_BOX, m);
        me.scale.set(sx, sy, sz);
        me.position.set(x, y, z);
        if (rx) me.rotation.x = rx;
        gr.add(me);
        return me;
    };
    const vc = (gr, m, x, y, z, r, len) => {
        const me = new THREE.Mesh(UNIT_CYL, m);
        me.scale.set(r, len, r);
        me.position.set(x, y, z);
        me.rotation.x = Math.PI / 2;
        gr.add(me);
        return me;
    };
    // mano con dedos, muñeca y antebrazo con manga
    const hand = (gr, x, y, z, elbow) => {
        vb(gr, skinM, x, y, z, 0.08, 0.095, 0.1);
        for (let i = 0; i < 4; i++) vb(gr, skinM, x + (elbow[0] > 0 ? -0.04 : 0.04), y + 0.03 - i * 0.022, z - 0.015, 0.025, 0.02, 0.07);
        const a = v3(x, y, z), e = v3(elbow[0], elbow[1], elbow[2]);
        const dir = e.clone().sub(a);
        const len = dir.length();
        dir.normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
        const wrist = new THREE.Mesh(UNIT_CYL, skinM);
        wrist.scale.set(0.038, 0.1, 0.034);
        wrist.position.copy(a).addScaledVector(dir, 0.1);
        wrist.quaternion.copy(q);
        gr.add(wrist);
        const cuff = new THREE.Mesh(UNIT_CYL, sleeveM);
        cuff.scale.set(0.058, 0.05, 0.058);
        cuff.position.copy(a).addScaledVector(dir, 0.17);
        cuff.quaternion.copy(q);
        gr.add(cuff);
        const sl = new THREE.Mesh(UNIT_CYL, sleeveM);
        sl.scale.set(0.052, len, 0.056);
        sl.position.copy(a).addScaledVector(dir, 0.15 + len / 2);
        sl.quaternion.copy(q);
        gr.add(sl);
    };
    const make = (name, base, ads, muzzle, eject, build) => {
        const gr = new THREE.Group();
        build(gr);
        const flash = new THREE.Group();
        for (let i = 0; i < 3; i++) {
            const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), flashMat);
            if (i === 1) pl.rotation.y = Math.PI / 2;
            if (i === 2) { pl.rotation.x = Math.PI / 2; pl.scale.setScalar(0.7); }
            flash.add(pl);
        }
        flash.position.set(muzzle[0], muzzle[1], muzzle[2] - 0.08);
        flash.visible = false;
        gr.add(flash);
        Object.assign(gr.userData, { base, ads, flash, muzzle: v3(muzzle[0], muzzle[1], muzzle[2]), eject: v3(eject[0], eject[1], eject[2]) });
        gr.visible = false;
        vmRoot.add(gr);
        viewModels[name] = gr;
    };

    make("pistol", { x: 0.19, y: -0.2, z: -0.42 }, { x: 0, y: -0.071, z: -0.34 }, [0, 0.036, -0.17], [0.02, 0.06, -0.04], (gr) => {
        const slide = new THREE.Group();
        vb(slide, metal, 0, 0, 0, 0.04, 0.045, 0.2);
        for (let i = 0; i < 5; i++) vb(slide, poly, 0, 0, 0.065 + i * 0.008, 0.042, 0.034, 0.003);
        vb(slide, poly, 0.021, 0.005, -0.02, 0.002, 0.015, 0.05);
        vb(slide, metal, 0, 0.029, -0.09, 0.005, 0.012, 0.006);
        vb(slide, metal, -0.011, 0.029, 0.085, 0.008, 0.012, 0.008);
        vb(slide, metal, 0.011, 0.029, 0.085, 0.008, 0.012, 0.008);
        slide.position.set(0, 0.035, -0.055);
        gr.add(slide);
        vb(gr, poly, 0, 0.0, -0.05, 0.036, 0.03, 0.17);
        vc(gr, poly, 0, 0.037, -0.157, 0.01, 0.012);
        vb(gr, poly, 0, -0.065, 0.02, 0.034, 0.11, 0.055, 0.22);
        vb(gr, poly, 0, -0.028, -0.045, 0.03, 0.006, 0.05);
        vb(gr, metal, 0, -0.022, -0.035, 0.006, 0.022, 0.006, 0.3);
        vb(gr, metal, 0, -0.118, 0.035, 0.03, 0.01, 0.05, 0.22);
        hand(gr, 0.005, -0.055, 0.035, [0.16, -0.4, 0.55]);
        hand(gr, -0.035, -0.07, 0.005, [-0.24, -0.42, 0.45]);
        gr.userData.slide = slide;
        gr.userData.slideZ = -0.055;
    });
    make("smg", { x: 0.21, y: -0.22, z: -0.5 }, { x: 0, y: -0.068, z: -0.38 }, [0, 0.02, -0.34], [0.03, 0.04, -0.05], (gr) => {
        vb(gr, metal, 0, 0.01, -0.08, 0.05, 0.075, 0.32);
        vb(gr, poly, 0, 0.012, -0.2, 0.054, 0.05, 0.1);
        vc(gr, metal, 0, 0.02, -0.29, 0.012, 0.1);
        vb(gr, poly, 0, -0.1, -0.12, 0.034, 0.16, 0.045, -0.1);
        vb(gr, poly, 0, -0.07, 0.03, 0.034, 0.1, 0.05, 0.3);
        vb(gr, metal, 0, -0.005, 0.15, 0.02, 0.02, 0.18);
        vb(gr, poly, 0, -0.03, 0.25, 0.035, 0.09, 0.025);
        vb(gr, poly, 0, -0.07, -0.19, 0.03, 0.08, 0.035);
        vb(gr, metal, 0, 0.055, 0.03, 0.03, 0.022, 0.02);
        vb(gr, metal, 0, 0.055, -0.21, 0.007, 0.022, 0.008);
        vb(gr, metal, 0.026, 0.02, -0.06, 0.004, 0.025, 0.06);
        hand(gr, 0.005, -0.065, 0.045, [0.17, -0.42, 0.55]);
        hand(gr, -0.005, -0.1, -0.19, [-0.3, -0.42, 0.25]);
    });
    make("rifle", { x: 0.2, y: -0.23, z: -0.52 }, { x: 0, y: -0.092, z: -0.32 }, [0, 0.01, -0.75], [0.035, 0.03, -0.02], (gr) => {
        vb(gr, metal, 0, 0, -0.02, 0.055, 0.08, 0.36);
        vb(gr, tan, 0, 0.005, -0.35, 0.062, 0.068, 0.3);
        for (let i = 0; i < 6; i++) vb(gr, poly, 0, 0.042, -0.24 - i * 0.045, 0.03, 0.008, 0.02);
        vb(gr, poly, 0.033, 0.005, -0.35, 0.006, 0.02, 0.28);
        vc(gr, metal, 0, 0.01, -0.6, 0.011, 0.22);
        vc(gr, poly, 0, 0.01, -0.72, 0.017, 0.06);
        vb(gr, tan, 0, -0.085, -0.1, 0.038, 0.075, 0.07);
        vb(gr, tan, 0, -0.145, -0.088, 0.038, 0.06, 0.07, 0.2);
        vb(gr, tan, 0, -0.195, -0.065, 0.038, 0.055, 0.07, 0.38);
        vb(gr, poly, 0, -0.075, 0.09, 0.035, 0.1, 0.05, 0.3);
        vb(gr, metal, 0, -0.035, 0.03, 0.03, 0.006, 0.06);
        vb(gr, tan, 0, -0.02, 0.3, 0.045, 0.09, 0.25);
        vb(gr, poly, 0, -0.03, 0.43, 0.05, 0.12, 0.02);
        vb(gr, metal, 0, 0.047, -0.05, 0.026, 0.012, 0.26);
        vb(gr, metal, 0, 0.062, -0.05, 0.03, 0.02, 0.05);
        const ring = new THREE.TorusGeometry(0.022, 0.005, 6, 18);
        for (const rz of [-0.08, -0.02]) {
            const t = new THREE.Mesh(ring, metal);
            t.position.set(0, 0.092, rz);
            gr.add(t);
        }
        vb(gr, metal, 0, 0.072, -0.05, 0.008, 0.012, 0.06);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), lensM);
        lens.position.set(0, 0.092, -0.08);
        gr.add(lens);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 6, 4), dotM);
        dot.position.set(0, 0.092, -0.081);
        gr.add(dot);
        vb(gr, metal, 0.031, 0.01, 0.02, 0.006, 0.02, 0.06);
        hand(gr, 0.005, -0.07, 0.1, [0.17, -0.42, 0.55]);
        hand(gr, -0.01, -0.04, -0.38, [-0.32, -0.4, 0.05]);
    });
    make("shotgun", { x: 0.2, y: -0.22, z: -0.5 }, { x: 0, y: -0.075, z: -0.34 }, [0, 0.025, -0.72], [0.035, 0.03, -0.05], (gr) => {
        vb(gr, metal, 0, 0.0, -0.02, 0.055, 0.075, 0.32);
        vc(gr, metal, 0, 0.025, -0.42, 0.018, 0.6);
        vc(gr, metal, 0, -0.012, -0.36, 0.016, 0.48);
        vb(gr, tan, 0, -0.012, -0.36, 0.06, 0.055, 0.2);
        for (let i = 0; i < 6; i++) vb(gr, poly, 0, -0.012, -0.29 - i * 0.025, 0.064, 0.058, 0.006);
        vb(gr, poly, 0, -0.07, 0.1, 0.035, 0.1, 0.05, 0.3);
        vb(gr, tan, 0, -0.03, 0.3, 0.048, 0.1, 0.26);
        vb(gr, poly, 0, -0.04, 0.44, 0.05, 0.13, 0.02);
        vb(gr, metal, 0, 0.05, -0.7, 0.008, 0.016, 0.008);
        vb(gr, metal, 0, 0.045, 0.05, 0.02, 0.01, 0.02);
        hand(gr, 0.005, -0.07, 0.11, [0.17, -0.42, 0.55]);
        hand(gr, -0.005, -0.055, -0.36, [-0.32, -0.42, 0.05]);
    });
    make("sniper", { x: 0.2, y: -0.23, z: -0.55 }, { x: 0, y: -0.105, z: -0.3 }, [0, 0.01, -0.95], [0.035, 0.03, -0.02], (gr) => {
        vb(gr, metal, 0, 0, -0.05, 0.055, 0.08, 0.4);
        vc(gr, metal, 0, 0.01, -0.62, 0.013, 0.65);
        vc(gr, poly, 0, 0.01, -0.94, 0.02, 0.06);
        vb(gr, poly, 0, -0.02, -0.4, 0.06, 0.06, 0.4);
        vb(gr, poly, 0, -0.08, -0.05, 0.035, 0.08, 0.07);
        vb(gr, poly, 0, -0.075, 0.12, 0.035, 0.1, 0.05, 0.3);
        vb(gr, poly, 0, -0.02, 0.32, 0.05, 0.12, 0.28);
        vb(gr, poly, 0, 0.04, 0.32, 0.03, 0.03, 0.18);
        vc(gr, metal, 0, 0.105, -0.06, 0.028, 0.34);
        vc(gr, metal, 0, 0.105, -0.24, 0.036, 0.06);
        vc(gr, metal, 0, 0.105, 0.11, 0.033, 0.05);
        vb(gr, metal, 0, 0.07, -0.06, 0.02, 0.04, 0.03);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), lensM);
        lens.position.set(0, 0.105, -0.271);
        lens.rotation.y = Math.PI;
        gr.add(lens);
        for (const lx of [-0.06, 0.06]) vb(gr, metal, lx, -0.1, -0.55, 0.01, 0.14, 0.01, lx > 0 ? -0.4 : 0.4);
        hand(gr, 0.005, -0.075, 0.13, [0.17, -0.42, 0.55]);
        hand(gr, -0.01, -0.06, -0.33, [-0.32, -0.42, 0.05]);
    });
    make("grenade", { x: 0.2, y: -0.2, z: -0.45 }, { x: 0.2, y: -0.2, z: -0.45 }, [0, 0, 0], [0, 0, 0], (gr) => {
        const b = new THREE.Mesh(UNIT_SPH, greenM);
        b.scale.set(0.055, 0.07, 0.055);
        gr.add(b);
        for (const y of [-0.025, 0.02]) {
            const t = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.004, 6, 18), poly);
            t.rotation.x = Math.PI / 2;
            t.position.y = y;
            gr.add(t);
        }
        vb(gr, metal, 0, 0.08, 0, 0.025, 0.03, 0.025);
        vb(gr, metal, 0.03, 0.05, 0, 0.012, 0.09, 0.02, 0);
        const pin = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 6, 14), brass);
        pin.position.set(-0.03, 0.085, 0);
        pin.rotation.y = Math.PI / 2;
        gr.add(pin);
        hand(gr, 0.01, -0.04, 0.03, [0.16, -0.4, 0.5]);
    });
}

function updateViewModel(dt) {
    for (const k in viewModels) viewModels[k].visible = (k === equipped) && !dead && !inCar() && !(k === "sniper" && adsT > 0.85);
    const gr = equipped ? viewModels[equipped] : null;
    vmLight.intensity = 0;
    if (!gr) { adsT = 0; return; }
    equipAnim = Math.min(1, equipAnim + dt * 6);
    recoil = Math.max(0, recoil - dt * 9);
    muzzleT = Math.max(0, muzzleT - dt);
    const ads = zooming && armedGun() && !reloading && equipped !== "grenade";
    adsT += ((ads ? 1 : 0) - adsT) * Math.min(1, dt * 12);
    vmSway.x *= Math.exp(-dt * 9);
    vmSway.y *= Math.exp(-dt * 9);
    const fl = gr.userData.flash;
    fl.visible = muzzleT > 0;
    if (fl.visible) {
        fl.rotation.z = Math.random() * 6.28;
        fl.scale.setScalar(rnd(0.7, 1.25));
        vmLight.intensity = 4;
    }
    const b = gr.userData.base, a = gr.userData.ads;
    const bobAmp = (1 - adsT * 0.85) * (playerMoving ? 1 : 0.15);
    const bobT = elapsed * (keys["shift"] ? 13 : 9);
    const bobX = Math.cos(bobT * 0.5) * 0.012 * bobAmp;
    const bobY = (playerMoving ? Math.abs(Math.sin(bobT * 0.5)) * 0.014 : Math.sin(elapsed * 1.6) * 0.0025) * bobAmp;
    const k = adsT;
    gr.position.set(
        b.x + (a.x - b.x) * k + bobX - vmSway.x * (1 - k * 0.7),
        b.y + (a.y - b.y) * k + bobY + vmSway.y * (1 - k * 0.7) - (1 - equipAnim) * 0.35 - (reloading ? 0.12 : 0),
        b.z + (a.z - b.z) * k + recoil * (0.06 - k * 0.03)
    );
    gr.rotation.set(recoil * (0.12 - k * 0.07) + (reloading ? -0.5 : 0), vmSway.x * 1.5, -vmSway.x * 2 + (reloading ? 0.4 : 0) + bobX * 2);
    if (gr.userData.slide) gr.userData.slide.position.z = gr.userData.slideZ + Math.min(1, recoil * 1.6) * 0.035;
}

function equipSlot(slot) {
    if (dead || uiOpen) return;
    if (inCar() && !DRIVEBY[slot]) { toast("Desde el auto solo puedes usar pistola, subfusil, rifle o escopeta"); return; }
    if (slot === "grenade") {
        if (inv.grenades <= 0) { toast("No tienes granadas (cómpralas en la Armería)"); return; }
    } else if (!inv.owned[slot]) {
        toast("No tienes esa arma (cómprala en la Armería)");
        return;
    }
    equipped = (equipped === slot) ? null : slot;
    reloading = null;
    reloadUntil = 0;
    equipAnim = 0;
    tone(300, 0.06, 0.05, "square");
}

function holster() {
    equipped = null;
    reloading = null;
}

function startReload() {
    if (!armedGun() || reloading) return;
    const w = WEAPONS[equipped];
    if (inv.mag[equipped] >= w.mag || inv.reserve[equipped] <= 0) return;
    reloading = equipped;
    reloadUntil = elapsed + w.reload;
    tone(220, 0.08, 0.06, "square");
}

function healPlayer() {
    if (dead || uiOpen) return;
    if (inv.medkits <= 0) { toast("No tienes botiquines"); return; }
    if (health >= 100) { toast("Ya tienes la salud completa"); return; }
    inv.medkits--;
    health = Math.min(100, health + 50);
    tone(660, 0.12, 0.07, "sine", 0);
    tone(880, 0.2, 0.07, "sine", 0.1);
    toast("+50 de salud");
}

function updateWeapons(dt) {
    if (reloading && elapsed >= reloadUntil) {
        const w = WEAPONS[reloading];
        const take = Math.min(w.mag - inv.mag[reloading], inv.reserve[reloading]);
        inv.mag[reloading] += take;
        inv.reserve[reloading] -= take;
        reloading = null;
    }
    if (mouseDown && armedGun() && WEAPONS[equipped].auto && !uiOpen) tryShoot();

    const w = armedGun() ? WEAPONS[equipped] : null;
    const targetFov = (zooming && w) ? 75 / w.zoom : 75;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
        camera.updateProjectionMatrix();
    }
}

// ---------- DISPARO ----------
const _o = new THREE.Vector3();
const _d = new THREE.Vector3();
const _m = new THREE.Vector3();
const _p = new THREE.Vector3();

function tryShoot() {
    if (!armedGun() || uiOpen) return;
    const w = WEAPONS[equipped];
    if (elapsed < nextShotAt || reloading) return;
    if (inv.mag[equipped] <= 0) {
        if (inv.reserve[equipped] > 0) startReload();
        else { toast("Sin munición"); nextShotAt = elapsed + 0.5; tone(150, 0.05, 0.05, "square"); }
        return;
    }
    inv.mag[equipped]--;
    nextShotAt = elapsed + w.rate;

    recoil = 1;
    recoilPitch += (equipped === "rifle" ? 0.012 : 0.02) * (zooming ? 0.6 : 1);
    muzzleT = 0.05;
    crossSpread = Math.min(1, crossSpread + 0.35);
    spawnCasing();
    if (equipped === "pistol") noiseBurst(0.14, 0.45, 2500);
    else if (equipped === "smg") noiseBurst(0.1, 0.35, 3200);
    else if (equipped === "shotgun") noiseBurst(0.35, 0.7, 1200);
    else if (equipped === "sniper") noiseBurst(0.5, 0.8, 1400);
    else noiseBurst(0.2, 0.55, 1800);
    netEmit("shot", { a: [camera.position.x, camera.position.y, camera.position.z] });

    fireHitscan(w);
    gunfire();
}

// Punto del arma (en coordenadas del mundo)
function gunPointWorld(local, out) {
    const cc = inCar();
    if (cc) {   // desde la ventana del auto
        camera.getWorldDirection(_aim);
        return out.set(cc.x + _aim.x * 1.5, 1.55, cc.z + _aim.z * 1.5);
    }
    const gr = viewModels[equipped];
    out.copy(local).applyEuler(gr.rotation).add(gr.position);
    out.multiplyScalar(0.95);
    camera.updateMatrixWorld();
    return camera.localToWorld(out);
}

const casingGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.035, 6);
let casingMat = null;
function spawnCasing() {
    if (!casingMat) casingMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
    const m = new THREE.Mesh(casingGeo, casingMat);
    gunPointWorld(viewModels[equipped].userData.eject, m.position);
    const right = v3(Math.cos(viewYaw), 0, -Math.sin(viewYaw));
    const vel = right.multiplyScalar(rnd(1.6, 2.6)).add(v3(rnd(-0.3, 0.3), rnd(1.6, 2.6), rnd(-0.3, 0.3)));
    const spin = v3(rnd(-20, 20), rnd(-20, 20), rnd(-20, 20));
    scene.add(m);
    effects.push({
        obj: m, t: 0, life: 1.4,
        update: (e, dt) => {
            vel.y -= 9.8 * dt;
            e.obj.position.addScaledVector(vel, dt);
            e.obj.rotation.x += spin.x * dt;
            e.obj.rotation.y += spin.y * dt;
            const fh = floorHeight(e.obj.position.x, e.obj.position.z, e.obj.position.y + 0.3);
            if (e.obj.position.y < fh + 0.02) {
                e.obj.position.y = fh + 0.02;
                vel.y = Math.abs(vel.y) * 0.3;
                vel.x *= 0.5; vel.z *= 0.5;
                spin.multiplyScalar(0.5);
            }
        }
    });
}

function fireHitscan(w) {
    camera.updateMatrixWorld();
    const pellets = w.pellets || 1;
    gunPointWorld(viewModels[equipped].userData.muzzle, _m);
    fxLight.position.copy(_m);
    fxLight.intensity = 6;
    let anyHit = false;
    for (let pi = 0; pi < pellets; pi++) {
        camera.getWorldDirection(_d);
        _o.copy(camera.position);
        const spread = w.spread * (zooming ? (equipped === "shotgun" ? 0.8 : 0.35) : 1) * (playerMoving ? 1.6 : 1);
        _d.x += (Math.random() - 0.5) * spread * 2;
        _d.y += (Math.random() - 0.5) * spread * 2;
        _d.z += (Math.random() - 0.5) * spread * 2;
        _d.normalize();

        const tWall = wallDistance(_o, _d, w.range);
        const wallHit = lastRayCollider;
        let best = null, bestT = tWall, part = 0, heliT = null;
        for (const n of npcs) {
            if (!n.alive) continue;
            const p = n.group.position, s = n.scale || 1;
            const dx = p.x - _o.x, dz = p.z - _o.z;
            if (dx * dx + dz * dz > (w.range + 3) * (w.range + 3)) continue;
            const th = raySphere(_o, _d, p.x, p.y + 1.93 * s - n.crouch * 0.4, p.z, 0.19);
            const tb = raySphere(_o, _d, p.x, p.y + 1.38 * s - n.crouch * 0.4, p.z, 0.33);
            const tl = raySphere(_o, _d, p.x, p.y + 0.6 * s, p.z, 0.3);
            let t = null, pt = 0;
            if (th !== null) { t = th; pt = 2; } else if (tb !== null) { t = tb; pt = 1; } else if (tl !== null) { t = tl; pt = 1; }
            if (t !== null && t < bestT) { bestT = t; best = n; part = pt; }
            // balas que pasan cerca asustan a los policías
            if (LAW[n.kind] && t === null) {
                const ex = p.x - _o.x, ey = p.y + 1.3 - _o.y, ez = p.z - _o.z;
                const along = ex * _d.x + ey * _d.y + ez * _d.z;
                if (along > 0 && along < bestT) {
                    const px = ex - _d.x * along, py = ey - _d.y * along, pz = ez - _d.z * along;
                    if (px * px + py * py + pz * pz < 5) { n.suppressT = rnd(1.2, 2.2); n.thinkT = Math.min(n.thinkT, 0.3); }
                }
            }
        }
        if (heli && !heli.falling) {
            const t = raySphere(_o, _d, heli.x, heli.y, heli.z, 2.8);
            if (t !== null && t < bestT) { heliT = t; bestT = t; best = null; }
        }
        _p.copy(_o).addScaledVector(_d, bestT);
        if (pi < 3) addTracer(_m.clone(), _p.clone(), 0xfff2a0);

        if (heliT !== null) {
            damageHeli(w.dmg);
            burst(_p.clone(), 0xffd070, 4, 3, 0.04, 0.2, 0.5);
            anyHit = true;
        } else if (best) {
            // escudo antibalas de la SWAT (solo bloquea de frente y abajo de la cabeza)
            if (best.shield && part !== 2) {
                const fy = best.group.rotation.y;
                if (-Math.sin(fy) * _d.x + -Math.cos(fy) * _d.z < -0.45) {
                    burst(_p.clone(), 0xffe08a, 5, 3, 0.03, 0.2, 0.5);
                    tone(2400, 0.05, 0.04, "triangle");
                    continue;
                }
            }
            burst(_p.clone(), 0xa01010, part === 2 ? 10 : 5, 2.5, 0.04, 0.5, 1);
            if (best.kind === "guard" || best.kind === "thug") best.alerted = true;
            if (LAW[best.kind]) { best.suppressT = 1.5; best.thinkT = 0; }
            if (part === 2) {
                killNpc(best, true);
                toast("¡Disparo a la cabeza!", 1.5);
                hitT = 0.25; hitColor = "#ff3030";
            } else {
                best.hp -= w.dmg;
                hitT = 0.15; hitColor = "#ffffff";
                if (best.hp <= 0) killNpc(best, true);
                else if (best.kind === "civilian") panicNpc(best, 6);
                else if (best.kind === "shop") scareNpc(best, 6);
            }
            anyHit = true;
        } else if (bestT < w.range - 0.01) {
            const n = hitNormal(wallHit, _p);
            if (wallHit && wallHit.glassCase) breakGlass(wallHit.glassCase);
            else if (wallHit && wallHit.truck) damageTruck(w.dmg);
            else if (wallHit && wallHit.carRef) { damageCar(wallHit.carRef, w.dmg); burst(_p.clone(), 0xffe08a, 3, 3, 0.025, 0.15, 0.5); }
            else if (!(wallHit && wallHit.car)) addDecal(_p, n);
            const pp = v3(_p.x + n[0] * 0.05, _p.y + n[1] * 0.05, _p.z + n[2] * 0.05);
            if (pi < 3) {
                burst(pp, 0xffc46b, 4, 3, 0.025, 0.18, 0.5);
                smokePuff(pp, 0xb9b2a6, 0.35, 0.7, 0.4);
            }
        }
    }
    if (anyHit) tone(900, 0.05, 0.06, "square");
    if (equipped === "sniper") { recoilPitch += 0.05; shake = Math.max(shake, 0.15); }
    if (equipped === "shotgun") { recoilPitch += 0.04; shake = Math.max(shake, 0.12); }
}

// Todos los que escuchan un disparo reaccionan
function gunfire() {
    const pp = player.position;
    for (const n of npcs) {
        if (!n.alive) continue;
        const d = Math.hypot(n.group.position.x - pp.x, n.group.position.z - pp.z);
        if (n.kind === "civilian" && d < 45) panicNpc(n, 8);
        else if (n.kind === "guard" && d < 30) n.alerted = true;
    }
    for (const s of shops) {
        const b = s.bounds;
        if (pp.x > b.minX - 10 && pp.x < b.maxX + 10 && pp.z > b.minZ - 10 && pp.z < b.maxZ + 10) s.threatT = 10;
    }
}

// Cualquiera al que apuntes levanta las manos (y suelta el teléfono)
const _aim = new THREE.Vector3();
const _v = new THREE.Vector3();
function updateAiming() {
    if (!armedGun() || uiOpen) return;
    camera.getWorldDirection(_aim);
    const o = camera.position;
    for (const n of npcs) {
        if (!n.alive || n.kind === "guard" || LAW[n.kind]) continue;
        const p = n.group.position;
        for (const hy of [1.4, 2.25]) {
            _v.set(p.x - o.x, p.y + hy - o.y, p.z - o.z);
            const d = _v.length();
            if (d > 45 || d < 0.5) break;
            const dot = _v.dot(_aim) / d;
            if (dot < 0.9) continue;
            const perp = d * Math.sqrt(Math.max(0, 1 - dot * dot));
            if (perp > 1.0) continue;
            _v.divideScalar(d);
            if (wallDistance(o, _v, d) < d - 0.4) continue;
            scareNpc(n, 3.5);
            break;
        }
    }
}

// ---------- GRANADAS ----------
const grenadeGeo = new THREE.SphereGeometry(0.15, 8, 6);

function throwGrenade() {
    if (equipped !== "grenade" || inv.grenades <= 0 || dead || uiOpen || vehicle) return;
    if (elapsed < nextShotAt) return;
    nextShotAt = elapsed + 0.8;
    inv.grenades--;
    camera.updateMatrixWorld();
    camera.getWorldDirection(_d);
    const mesh = new THREE.Mesh(grenadeGeo, mat(0x3d5a3a));
    mesh.position.copy(camera.position).addScaledVector(_d, 0.8);
    scene.add(mesh);
    grenades.push({ mesh, v: _d.clone().multiplyScalar(17).add(v3(0, 5, 0)), fuse: 2.3 });
    tone(200, 0.1, 0.05, "square");
    if (inv.grenades <= 0) equipped = null;
}

function updateGrenades(dt) {
    for (let i = grenades.length - 1; i >= 0; i--) {
        const g = grenades[i], p = g.mesh.position;
        g.v.y -= 22 * dt;
        const nx = p.x + g.v.x * dt;
        if (pointBlocked(nx, p.z, p.y)) g.v.x *= -0.45; else p.x = nx;
        const nz = p.z + g.v.z * dt;
        if (pointBlocked(p.x, nz, p.y)) g.v.z *= -0.45; else p.z = nz;
        p.y += g.v.y * dt;
        const fh = floorHeight(p.x, p.z, p.y + 0.5);
        if (p.y < fh + 0.15) {
            p.y = fh + 0.15;
            g.v.y = Math.abs(g.v.y) > 1.5 ? -g.v.y * 0.35 : 0;
            const f = Math.max(0, 1 - 4 * dt);
            g.v.x *= f;
            g.v.z *= f;
        }
        g.fuse -= dt;
        if (g.fuse <= 0) {
            explode(p.clone(), 11, false);
            scene.remove(g.mesh);
            grenades.splice(i, 1);
        }
    }
}

function explode(pos, R, big, fromNet) {
    if (!fromNet) netEmit("boom", { p: [pos.x, pos.y, pos.z] });
    noiseBurst(big ? 1.4 : 0.9, 0.9, big ? 380 : 500);
    shake = Math.max(shake, big ? 1.1 : 0.8);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9 }));
    ball.position.copy(pos);
    scene.add(ball);
    effects.push({
        obj: ball, t: 0, life: 0.45,
        update: (e) => { e.obj.scale.setScalar(1 + (e.t / 0.45) * R * 0.7); e.obj.material.opacity = 0.9 * (1 - e.t / 0.45); },
        dispose: () => { ball.geometry.dispose(); ball.material.dispose(); }
    });

    fxLight.position.set(pos.x, pos.y + 1.5, pos.z);
    fxLight.intensity = big ? 120 : 80;
    for (let i = 0; i < (big ? 10 : 7); i++) {
        smokePuff(v3(pos.x + rnd(-1.5, 1.5), pos.y + rnd(0.3, 2), pos.z + rnd(-1.5, 1.5)), i < 3 ? 0x3a3530 : 0x6d665e, rnd(2, 3.5), rnd(1.8, 3), rnd(1, 2.5));
    }
    burst(v3(pos.x, pos.y + 0.5, pos.z), 0xffa030, 14, 9, 0.12, 0.6, 1);
    const centre = v3(pos.x, pos.y + 0.5, pos.z);
    const target = new THREE.Vector3();
    for (const n of npcs) {
        if (!n.alive) continue;
        const np = n.group.position;
        const d = Math.hypot(np.x - pos.x, np.z - pos.z);
        if (n.kind === "civilian" && d < 70) panicNpc(n, 10);
        if (n.kind === "guard" && d < 50) n.alerted = true;
        if (d < R && Math.abs(np.y - pos.y) < 4) {
            target.set(np.x, np.y + 1.2, np.z);
            if (!segmentClear(centre, target)) continue;
            n.hp -= 140 * (1 - d / R);
            if (n.hp <= 0) killNpc(n, true); else scareNpc(n, 5);
        }
    }
    for (const gc of glassCases) {
        if (!gc.broken && Math.abs(pos.y) < 3 && Math.hypot(gc.pos.x - pos.x, gc.pos.z - pos.z) < R * 0.8) breakGlass(gc);
    }
    if (pos.y > -2) for (const c of cars) {
        const d = Math.hypot(c.x - pos.x, c.z - pos.z);
        if (d < R && !c.wreck) damageCar(c, 520 * (1 - d / R));
    }
    const pp = player.position;
    const dp = Math.hypot(pp.x - pos.x, pp.z - pos.z);
    if (dp < R && !dead && Math.abs(pp.y - pos.y) < 4) {
        target.set(pp.x, pp.y + 1.2, pp.z);
        if (segmentClear(centre, target)) damagePlayer(Math.round((big ? 110 : 90) * (1 - dp / R)));
    }
    gunfire();
}

// ---------- EFECTOS ----------
function addTracer(a, b, color) {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(geo, m);
    scene.add(line);
    effects.push({ obj: line, t: 0, life: 0.06, update: (e) => { m.opacity = 0.75 * (1 - e.t / 0.06); }, dispose: () => { geo.dispose(); m.dispose(); } });
}

function addSpark(p, color) {
    const m = new THREE.Mesh(sparkGeo, basic(color));
    m.position.copy(p);
    scene.add(m);
    effects.push({ obj: m, t: 0, life: 0.18, update: (e) => e.obj.scale.setScalar(Math.max(0.01, 1 - e.t / 0.18)) });
}

function updateEffects(dt) {
    if (fxLight && fxLight.intensity > 0) fxLight.intensity = Math.max(0, fxLight.intensity - dt * (fxLight.intensity > 10 ? 160 : 90));
    crossSpread = Math.max(0, crossSpread - dt * 2.5);
    for (let i = effects.length - 1; i >= 0; i--) {
        const e = effects[i];
        e.t += dt;
        if (e.update) e.update(e, dt);
        if (e.t >= e.life) {
            scene.remove(e.obj);
            if (e.dispose) e.dispose();
            effects.splice(i, 1);
        }
    }
}

// =====================================================================
// ASALTOS: caja registradora, llamadas a la policía y vitrinas
// =====================================================================
function showHold(label, p) {
    holdUI.label = label;
    holdUI.p = Math.min(1, Math.max(0, p));
    holdUI.t = elapsed;
}

function cashierAimed(s) {
    return s.cashiers.some((c) => c.alive && elapsed - c.aimedAt < 0.25);
}

function robPrompt(s) {
    if (s.left <= 0) return "La caja está vacía. Vuelve más tarde";
    if (cashierAimed(s) && armedGun()) return null;
    if (s.cashiers.some((c) => c.alive)) {
        return armedGun()
            ? "Apunta al cajero para que te dé el dinero · o mantén E para tomarlo tú"
            : "Mantén E para robar la caja · o saca tu arma (1) y apunta al cajero";
    }
    return "Mantén E para tomar el dinero de la caja";
}

function startShopAlarm(s, msg) {
    if (s.alarmed) return;
    s.alarmed = true;
    s.resetAt = elapsed + 300;
    triggerAlarm(s.cfg.stars, s.cfg.delay, msg);
}

function updateShops(dt) {
    const pp = player.position;
    callProgress = 0;
    for (const s of shops) {
        const b = s.bounds;
        const inside = !vehicle && pp.x > b.minX && pp.x < b.maxX && pp.z > b.minZ && pp.z < b.maxZ && pp.y > b.minY && pp.y < b.maxY;
        if (inside && armedGun()) s.threatT = 10;
        if (s.threatT > 0) s.threatT -= dt;

        // la tienda se recupera un rato después del robo
        if (s.resetAt && elapsed > s.resetAt && !inside && Math.hypot(pp.x - s.x, pp.z - s.z) > 50) {
            s.resetAt = 0;
            s.alarmed = false;
            s.called = false;
            if (s.cfg) s.tillTotal = s.left = Math.round(rnd(s.cfg.till[0], s.cfg.till[1]) / 10) * 10;
            for (const gc of glassCases) {
                if (gc.shop !== s) continue;
                gc.broken = gc.looted = false;
                gc.progress = 0;
                gc.glass.visible = true;
                gc.gems.forEach((m) => { m.visible = true; });
                gc.col.shootY = 1.4;
            }
        }

        // el cajero te da el dinero poco a poco (o lo tomas tú)
        if (s.cfg && s.regPos && s.left > 0 && !dead && !vehicle) {
            const d = Math.hypot(pp.x - s.regPos.x, pp.z - s.regPos.z);
            const near = d < 7.5 && Math.abs(pp.y) < 2;
            const aimed = cashierAimed(s) && armedGun();
            const grabbing = elapsed - s.grabbing < 0.12;
            let rate = 0;
            if (near && aimed) rate = 1;
            else if (near && grabbing) rate = s.cashiers.some((c) => c.alive) ? 0.45 : 0.6;
            if (rate > 0) {
                const amount = Math.min(s.left, s.tillTotal / s.cfg.time * rate * dt);
                s.left -= amount;
                s.pending += amount;
                if (s.pending >= 10 || s.left <= 0.01) {
                    const give = Math.round(s.pending);
                    cash += give;
                    s.pending = 0;
                    tickSound();
                }
                s.threatT = 10;
                startShopAlarm(s, s.type === "bank" ? "🚨 ¡Asalto al banco! Sonó la alarma" : "⚠ ¡Robo en curso! Sonó la alarma silenciosa");
                showHold(aimed ? "El cajero te está dando el dinero… ¡no dejes de apuntarle!" : "Tomando el dinero de la caja…", 1 - s.left / s.tillTotal);
                if (s.left <= 0.01) {
                    s.left = 0;
                    toast("¡Vaciaste la caja! Ahora escapa", 3.5);
                    cashSound();
                }
            }
        }

        // llamadas a la policía
        for (const n of s.staff) {
            if (!n.alive || n.callT <= 0) continue;
            n.callT += dt;
            callProgress = Math.max(callProgress, n.callT / CALL_TIME);
            if (n.callT >= CALL_TIME) {
                n.callT = 0;
                n.noCallUntil = elapsed + 9999;
                if (!s.called) {
                    s.called = true;
                    if (!s.alarmed) { s.alarmed = true; s.resetAt = elapsed + 300; }
                    policeCalled(s);
                }
            }
        }
        if (s.threatT > 0 && !s.called && !s.staff.some((n) => n.alive && n.callT > 0)) {
            for (const n of s.staff) {
                if (!n.alive || n.handsT > 0 || elapsed < n.noCallUntil) continue;
                if (Math.random() < 0.3 * dt) {
                    n.callT = 0.01;
                    toast("📞 ¡Alguien está llamando a la policía! ¡Apúntale!", 2.5);
                    tone(1200, 0.1, 0.06, "square");
                    tone(1200, 0.1, 0.06, "square", 0.18);
                    break;
                }
            }
        }
    }
}

function breakGlass(gc, fromNet) {
    if (gc.broken) return;
    gc.broken = true;
    if (!fromNet) netEmit("case", { i: glassCases.indexOf(gc) });
    gc.glass.visible = false;
    gc.col.shootY = 0.9;
    for (let i = 0; i < 6; i++) addSpark(v3(gc.pos.x + rnd(-0.8, 0.8), 1.2 + rnd(0, 0.3), gc.pos.z + rnd(-0.8, 0.8)), 0xbfe9ff);
    noiseBurst(0.35, 0.5, 6000);
    tone(2400, 0.15, 0.04, "triangle");
    gc.shop.threatT = 10;
    if (fromNet) return;
    if (heist && heist.id === "jewel" && heist.jammer && elapsed < heist.jamUntil) return;
    startShopAlarm(gc.shop, "🚨 ¡Rompiste una vitrina! Sonó la alarma de la joyería");
}

function lootCase(gc, dt) {
    gc.progress += dt / 2.2;
    showHold("Tomando las joyas…", gc.progress);
    if (gc.progress >= 1) {
        gc.looted = true;
        gc.gems.forEach((m) => { m.visible = false; });
        addLoot(gc.value * (heist && heist.id === "jewel" ? 3 : 1), "en joyas");
        netEmit("case", { i: glassCases.indexOf(gc), looted: true });
    }
}

// ---------- BÓVEDA DEL BANCO ----------
function plantBomb() {
    const v = bankVault;
    if (!v || v.open || v.bomb || inv.bombs <= 0 || dead) return;
    inv.bombs--;
    const g = new THREE.Group();
    const body = new THREE.Mesh(boxGeo(0.8, 0.5, 0.25), mat(0x8a2b1c));
    g.add(body);
    const light = new THREE.Mesh(boxGeo(0.15, 0.15, 0.1), basic(0xff2020));
    light.position.set(0, 0.32, 0.1);
    g.add(light);
    g.position.set(-40, BASE_Y + 2.2, -45.7);
    scene.add(g);
    v.bomb = { mesh: g, light, t: 6, beep: 0 };
    toast("💣 ¡Carga colocada! Aléjate: explota en 6 segundos", 3);
    if (bankShop) bankShop.threatT = 10;
}

function updateBomb(dt) {
    const v = bankVault;
    if (!v) return;
    if (v.open) v.hinge.rotation.y += (-1.75 - v.hinge.rotation.y) * Math.min(1, dt * 1.5);
    if (!v.bomb) return;
    const b = v.bomb;
    b.t -= dt;
    b.beep -= dt;
    if (b.beep <= 0) {
        b.beep = b.t < 2 ? 0.25 : 1;
        tone(1800, 0.08, 0.05, "square");
    }
    b.light.visible = Math.floor(b.t * (b.t < 2 ? 8 : 3)) % 2 === 0;
    if (b.t <= 0) {
        const pos = b.mesh.position.clone();
        scene.remove(b.mesh);
        v.bomb = null;
        explode(pos, 9, true);
        v.open = true;
        v.doorCol.on = false;
        netEmit("vault", {});
        if (bankShop) { bankShop.alarmed = true; bankShop.resetAt = elapsed + 400; }
        triggerAlarm(5, 15, "🚨 ¡Abriste la bóveda! Vienen la SWAT y el FBI");
    }
}

// =====================================================================
// DAÑO, MUERTE Y HOSPITAL
// =====================================================================
function damagePlayer(amount) {
    if (dead || amount <= 0 || godMode) return;
    if (armor > 0) {
        const a = Math.min(armor, amount);
        armor -= a;
        amount -= a;
    }
    health -= amount;
    flashT = 0.7;
    shake = Math.max(shake, 0.25);
    if (health <= 0) die();
}

function die() {
    dead = true;
    health = 0;
    mouseDown = false;
    zooming = false;
    if (vehicle) {
        const c = vehicle;
        c.mode = "parked";
        c.speed = 0;
        c.col.on = true;
        placeCar(c);
        vehicle = null;
    }
    const lost = cash;
    cash = 0;
    clearWanted(true);
    if (mission) failMission("Te derrotaron");
    if (ride) leaveRide();
    for (const s of shops) s.threatT = 0;
    for (const n of npcs) n.callT = 0;
    hud.deathText.textContent = lost > 0
        ? "Perdiste " + fmt(lost) + " que llevabas encima. El dinero del banco está a salvo."
        : "No llevabas dinero encima.";
    hud.death.style.display = "flex";
    respawnAt = elapsed + 4;
}

function respawn() {
    dead = false;
    health = 100;
    armor = 0;
    equipped = null;
    reloading = null;
    player.position.set(HOSPITAL_SPAWN.x, 0, HOSPITAL_SPAWN.z);
    velocityY = 0;
    yaw = Math.PI;
    pitch = 0;
    hud.death.style.display = "none";
    toast("Despertaste afuera del hospital", 3);
}

// =====================================================================
// IMPERIO: propiedades, negocios, autos, ropa, teléfono y guardado
// =====================================================================
const PROPERTIES = [
    { id: "hq", name: "Guarida de la banda", short: "G", price: 8000, income: 0, cap: 0, b: [360, 280, "W"], w: 26, d: 22, h: 12, style: 5, color: 0x6f6a60, sign: 0x8c2929,
      desc: "Tu base de operaciones. Desbloquea la mesa de planeación de golpes." },
    { id: "bar", name: "Cantina El Tecolote", short: "Ba", price: 12000, income: 120, cap: 6000, b: [-120, 200, "N"], w: 20, d: 16, h: 12, style: 2, color: 0xb35f48, sign: 0x9a4f22,
      desc: "Negocio. Genera $120 por minuto (máx. $6,000 guardados)." },
    { id: "garage", name: "Garaje privado", short: "Ga", price: 15000, income: 0, cap: 0, b: [280, -40, "N"], w: 24, d: 20, h: 10, style: 3, color: 0x7897a4, sign: 0x304c60,
      desc: "Guarda los autos que compres y pídelos desde el teléfono." },
    { id: "taller", name: "Taller Turbo", short: "T", price: 20000, income: 0, cap: 0, b: [-200, 280, "S"], w: 24, d: 20, h: 9, style: 5, color: 0x8a8f94, sign: 0xd84315,
      desc: "Mejora el motor y el blindaje de tus autos y cámbiales el color." },
    { id: "bodega", name: "Bodega de mercancía", short: "Bo", price: 30000, income: 250, cap: 12000, b: [200, 360, "N"], w: 28, d: 22, h: 12, style: 5, color: 0x9ea4a8, sign: 0x5a5a5a,
      desc: "Negocio. Genera $250 por minuto (máx. $12,000)." },
    { id: "club", name: "Club Nocturno Neón", short: "N", price: 45000, income: 420, cap: 20000, b: [120, -120, "S"], w: 26, d: 20, h: 16, style: 6, color: 0x2b2f36, sign: 0x9c27b0,
      desc: "Negocio. Genera $420 por minuto (máx. $20,000)." },
    { id: "dealer", name: "Concesionaria Autos de Lujo", short: "Au", price: 60000, income: 300, cap: 15000, b: [360, 40, "W"], w: 28, d: 22, h: 10, style: 1, color: 0xcdd6dc, sign: 0x1a237e,
      desc: "Negocio. $300 por minuto y 15% de descuento en autos." },
    { id: "penthouse", name: "Penthouse Torre Cielo", short: "Pe", price: 120000, income: 0, cap: 0, b: [40, -120, "S"], w: 30, d: 26, h: 125, style: 4, color: 0xb8c4cc, sign: 0x8c6d2f,
      desc: "Prestigio. Al visitarlo recuperas salud y armadura al 100%." },
    { id: "casino", name: "Acciones del Casino Royal", short: "Ca", price: 200000, income: 900, cap: 40000, b: [-120, -200, "S"], w: 44, d: 36, h: 34, style: 4, color: 0x2b2f36, sign: 0xb8975a,
      desc: "Negocio. Genera $900 por minuto (máx. $40,000)." }
];
const PROP_BY_ID = {};
PROPERTIES.forEach((p) => { PROP_BY_ID[p.id] = p; });

const VEHICLES = [
    { id: "sedan", name: "Sedán Ejecutivo", kind: "car", price: 12000, color: 0x2f3a4a },
    { id: "muscle", name: "Muscle Toro", kind: "muscle", price: 18000, color: 0xd84315 },
    { id: "sport", name: "Deportivo Rayo", kind: "sport", price: 32000, color: 0xf9a825 },
    { id: "suv", name: "Camioneta Blindada", kind: "suv", price: 45000, color: 0x1a1c20, armor: 0.35 },
    { id: "super", name: "Superauto Cometa", kind: "super", price: 95000, color: 0x00bcd4 }
];
const PAINTS = [0xd84e4e, 0x4185d8, 0xe5c44d, 0x42a477, 0x9c69c9, 0xf2f2f2, 0x1a1c20, 0xe58b39, 0x00bcd4, 0xb8975a];
const LEVELS = [[0, "Ratero"], [8000, "Asaltante"], [40000, "Jefe de banda"], [120000, "Capo"], [300000, "Magnate"], [550000, "Rey de la ciudad"]];

let godMode = false;
let profile = {
    name: "Jugador",
    outfit: { female: false, skin: 0xf2bd91, hair: 0x2b1d14, eyes: 0x3b2a1a, hairStyle: "short", beard: false, glasses: false,
        top: "tank", fit: "baggy", topColor: 0xf2f2f2, inner: 0xf2f2f2, bottom: "pants", bottomColor: 0x3a5a8c, denim: true, shoe: 0xf0f0f0, hat: null, build: 1, height: 1 },
    cars: []
};
function newCrew() { return { name: "Mi banda", props: {}, fund: 0, preps: { bank: {}, jewel: {} }, heists: 0, earned: 0, members: [] }; }
let crew = newCrew();
let personalCar = null, waypoint = null, phoneTab = "imperio", incomeT = 0, saveT = 0;
const propMarkers = {};

const profileShirt = () => profile.outfit.topColor;
const owns = (id) => !!(crew.props && crew.props[id]);

// Misma lógica que usa el servidor en multijugador
function crewApply(cr, a, who) {
    cr.props = cr.props || {};
    cr.preps = cr.preps || {};
    if (a.t === "buy") {
        if (cr.props[a.id]) return { ok: false, msg: "La banda ya es dueña de esto" };
        cr.props[a.id] = { owner: who, till: 0 };
        return { ok: true };
    }
    if (a.t === "collect") {
        const p = cr.props[a.id];
        if (!p) return { ok: false, msg: "No es de la banda" };
        const amount = Math.floor(p.till || 0);
        p.till = 0;
        return { ok: true, amount };
    }
    if (a.t === "prep") {
        cr.preps[a.h] = cr.preps[a.h] || {};
        cr.preps[a.h][a.p] = true;
        return { ok: true };
    }
    if (a.t === "heistDone") {
        cr.preps[a.h] = {};
        cr.heists = (cr.heists || 0) + 1;
        cr.earned = (cr.earned || 0) + (a.amount || 0);
        return { ok: true };
    }
    if (a.t === "fund") {
        if (a.amount < 0 && (cr.fund || 0) + a.amount < 0) return { ok: false, msg: "No hay suficiente en el fondo de la banda" };
        cr.fund = (cr.fund || 0) + a.amount;
        return { ok: true };
    }
    if (a.t === "rename") { cr.name = String(a.name || "Mi banda").slice(0, 24); return { ok: true }; }
    return { ok: false, msg: "Acción desconocida" };
}

function crewAction(a, cb) {
    if (netOn && socket) {
        socket.emit("crew", a, (res) => { if (cb) cb(res || { ok: false, msg: "Sin respuesta del servidor" }); saveGame(); });
        return;
    }
    const res = crewApply(crew, a, profile.name);
    saveGame();
    if (cb) cb(res);
}

function incomeTick(dt) {
    if (netOn) return;   // en multijugador el servidor reparte las ganancias
    incomeT -= dt;
    if (incomeT > 0) return;
    incomeT = 5;
    for (const id in crew.props) {
        const def = PROP_BY_ID[id];
        if (!def || !def.income) continue;
        const p = crew.props[id];
        p.till = Math.min(def.cap, (p.till || 0) + def.income * 5 / 60);
    }
}

function empireValue() {
    let v = 0;
    for (const id in crew.props) if (PROP_BY_ID[id]) v += PROP_BY_ID[id].price;
    for (const c of profile.cars) { const def = VEHICLES.find((x) => x.id === c.id); if (def) v += def.price; }
    return v + (crew.earned || 0) * 0.25;
}
function empireLevel() {
    const v = empireValue();
    let t = LEVELS[0][1];
    for (const [min, name] of LEVELS) if (v >= min) t = name;
    return t;
}

// ---------- GUARDAR Y CARGAR ----------
const SAVE_KEY = "arena_multiplayer_save_v1";
function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
            cash: Math.round(cash), bank: Math.round(bank), armor, inv, profile,
            crew: netOn ? null : crew, t: Date.now()
        }));
    } catch (e) { /* sin guardado */ }
}
function loadProfile() {
    try {
        const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
        if (s && s.profile) {
            profile.name = s.profile.name || profile.name;
            Object.assign(profile.outfit, s.profile.outfit || {});
            profile.cars = s.profile.cars || [];
        }
        return s;
    } catch (e) { return null; }
}
function loadGame() {
    const s = loadProfile();
    if (!s) return;
    cash = s.cash || 0;
    bank = s.bank || 0;
    armor = s.armor || 0;
    if (s.inv) {
        for (const k of ["owned", "mag", "reserve"]) Object.assign(inv[k], s.inv[k] || {});
        inv.grenades = s.inv.grenades || 0;
        inv.medkits = s.inv.medkits || 0;
        inv.bombs = s.inv.bombs || 0;
    }
    if (s.crew) {
        crew = Object.assign(newCrew(), s.crew);
        // lo que ganaron tus negocios mientras no jugabas (máx. 2 horas)
        const mins = Math.min(120, (Date.now() - (s.t || Date.now())) / 60000);
        let earned = 0;
        for (const id in crew.props) {
            const def = PROP_BY_ID[id];
            if (!def || !def.income) continue;
            const before = crew.props[id].till || 0;
            crew.props[id].till = Math.min(def.cap, before + def.income * mins);
            earned += crew.props[id].till - before;
        }
        if (earned > 50) setTimeout(() => toast("Mientras no estabas, tus negocios ganaron " + fmt(earned) + ". Ve a recogerlo.", 5), 3000);
    }
}

// ---------- PROPIEDADES EN LA CIUDAD ----------
function createProperties() {
    const ringGeo = new THREE.TorusGeometry(1.1, 0.08, 8, 28);
    for (const def of PROPERTIES) {
        const s = blockSlot(def.b[0], def.b[1], def.b[2], 0, def.d);
        createSolidBuilding({ x: s.x, z: s.z, w: def.w, d: def.d, h: def.h, rot: s.rot, style: def.style,
            color: def.color, signColor: def.sign, name: def.name.toUpperCase().slice(0, 22), mapColor: "#d8c27a", sign: true });
        const door = doorPoint(s.x, s.z, s.rot, def.d, 2.2);
        def.door = door;
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(door.x, 0.12, door.z);
        scene.add(ring);
        propMarkers[def.id] = ring;
        mapIcons.push({ x: s.x, z: s.z, type: "prop", prop: def });
        interactables.push({
            pos: door, r: 2.4,
            prompt: () => propPrompt(def),
            use: () => propUse(def)
        });
    }
}

function propPrompt(def) {
    if (!owns(def.id)) return "E: Comprar " + def.name + " por " + fmt(def.price);
    const p = crew.props[def.id];
    if (def.id === "hq") return "E: Entrar a la guarida (mesa de planeación de golpes)";
    if (def.id === "taller") return "E: Taller Turbo (mejorar tus autos)";
    if (def.id === "garage") return "E: Garaje (pedir un auto)";
    if (def.id === "penthouse") return "E: Descansar en tu penthouse";
    if (def.id === "dealer") return "E: Concesionaria · Recoger " + fmt(p.till || 0) + " y ver autos";
    return "E: " + def.name + " · Recoger " + fmt(p.till || 0);
}

function propUse(def) {
    if (!owns(def.id)) { buyProperty(def); return; }
    if (def.id === "hq") { openPanel(renderPlanning); return; }
    if (def.id === "taller") { phoneTab = "autos"; openPanel(renderTaller); return; }
    if (def.id === "garage") { phoneTab = "autos"; openPanel(renderPhone); return; }
    if (def.id === "penthouse") { health = 100; armor = 100; toast("Descansaste: salud y armadura al 100%", 3); return; }
    crewAction({ t: "collect", id: def.id }, (res) => {
        if (res.ok && res.amount > 0) { cash += res.amount; cashSound(); toast("Recogiste " + fmt(res.amount) + " de " + def.name, 3); }
        else toast("Todavía no hay ganancias que recoger");
        if (def.id === "dealer") { phoneTab = "autos"; openPanel(renderPhone); }
    });
}

function buyProperty(def) {
    if (owns(def.id)) return;
    if (cash < def.price) { toast("Necesitas " + fmt(def.price) + " en efectivo (retira del banco en un cajero)", 3); return; }
    cash -= def.price;
    crewAction({ t: "buy", id: def.id }, (res) => {
        if (!res.ok) { cash += def.price; toast(res.msg || "No se pudo comprar", 3); return; }
        cashSound();
        toast("🏢 ¡" + def.name + " ahora es de tu banda!", 4);
        if (hud.panel && hud.panel.style.display === "block") renderPhone();
    });
}

// ---------- AUTOS PROPIOS ----------
function carPrice(def) { return Math.round(def.price * (owns("dealer") ? 0.85 : 1)); }

function buyVehicle(def) {
    if (!owns("garage")) { toast("Primero compra el Garaje privado para guardar autos", 3); return; }
    const price = carPrice(def);
    if (cash < price) { toast("Necesitas " + fmt(price) + " en efectivo", 3); return; }
    cash -= price;
    profile.cars.push({ id: def.id, kind: def.kind, color: def.color, engine: 0, armor: 0 });
    cashSound();
    toast("🚗 Compraste " + def.name + ". Pídelo desde el teléfono (P)", 4);
    saveGame();
}

function applyCarUpgrades(c, entry) {
    const def = VEHICLES.find((v) => v.id === entry.id) || {};
    c.maxSpeed = CAR_KINDS[entry.kind].speed * (1 + 0.08 * (entry.engine || 0));
    c.armor = Math.min(0.8, (def.armor || 0) + 0.15 * (entry.armor || 0));
}

function callVehicle(i) {
    const entry = profile.cars[i];
    if (!entry) return;
    if (!owns("garage")) { toast("Necesitas el Garaje privado", 3); return; }
    if (personalCar && personalCar !== vehicle && cars.includes(personalCar)) removeCar(personalCar);
    const pp = player.position;
    let best = null, bd = 1e9;
    for (const r of ROADS) {
        for (const axis of ["x", "z"]) {
            const lateral = axis === "x" ? Math.abs(pp.z - r) : Math.abs(pp.x - r);
            if (lateral < bd) { bd = lateral; best = { r, axis }; }
        }
    }
    for (const dAlong of [14, -14, 24, -24, 34, -34]) {
        for (const side of [-1, 1]) {
            const x = best.axis === "x" ? pp.x + dAlong : best.r + side * 5.4;
            const z = best.axis === "x" ? best.r + side * 5.4 : pp.z + dAlong;
            if (Math.abs(x) > CITY_HALF - 10 || Math.abs(z) > CITY_HALF - 10) continue;
            if (hitsCollider(x, z, 0.2, 2.4, 1.5, null)) continue;
            const c = makeCar(x, z, best.axis === "x" ? Math.PI / 2 : 0, entry.color, entry.kind);
            c.personal = entry;
            applyCarUpgrades(c, entry);
            personalCar = c;
            closePanel();
            toast("🚗 Tu " + (VEHICLES.find((v) => v.id === entry.id) || {}).name + " llegó (marcado en el radar)", 4);
            return;
        }
    }
    toast("No encontré lugar para traer tu auto. Acércate a una calle.", 3);
}

// ---------- PANELES ----------
function panelTitle(p, text, color) { el("div", "font-size:26px;font-weight:bold;color:" + (color || "#e5c44d") + ";", p, text); }
function panelClose(p) {
    const close = el("button", "margin-top:14px;width:100%;padding:10px;border-radius:8px;border:none;font-weight:bold;font-size:16px;cursor:pointer;background:#555;color:#fff;", p, "Cerrar (Esc)");
    close.addEventListener("click", closePanel);
}
function row(p) { return el("div", "display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid rgba(255,255,255,.15);", p); }

const PHONE_TABS = [["imperio", "Imperio"], ["props", "Propiedades"], ["autos", "Autos"], ["golpes", "Golpes"], ["ropa", "Ropa"], ["banda", "Banda"]];

function renderPhone() {
    const p = hud.panel;
    p.innerHTML = "";
    panelTitle(p, "📱 TELÉFONO", "#8ecbff");
    const tabs = el("div", "display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;", p);
    for (const [id, label] of PHONE_TABS) {
        const b = el("button", "padding:7px 12px;border-radius:16px;border:none;cursor:pointer;font-weight:bold;" +
            (phoneTab === id ? "background:#8ecbff;color:#111;" : "background:#333;color:#ddd;"), tabs, label);
        b.addEventListener("click", () => { phoneTab = id; renderPhone(); });
    }
    const body = el("div", "", p);
    ({ imperio: phoneEmpire, props: phoneProps, autos: phoneCars, golpes: phoneHeists, ropa: phoneClothes, banda: phoneCrew })[phoneTab](body);
    panelClose(p);
}

function phoneEmpire(p) {
    el("div", "font-size:22px;font-weight:bold;margin-top:4px;", p, "👑 " + empireLevel());
    el("div", "opacity:.8;margin:4px 0 10px;", p, "Valor de tu imperio: " + fmt(empireValue()) + " · Golpes completados: " + (crew.heists || 0));
    let next = LEVELS.find(([min]) => min > empireValue());
    if (next) el("div", "font-size:13px;opacity:.7;margin-bottom:8px;", p, "Siguiente rango: " + next[1] + " (" + fmt(next[0]) + ")");
    const owned = PROPERTIES.filter((d) => owns(d.id));
    if (!owned.length) el("div", "opacity:.8;", p, "Todavía no tienes propiedades. Roba, junta dinero y compra tu Guarida en la pestaña Propiedades.");
    for (const d of owned) {
        const r = row(p);
        el("div", "flex:1;font-weight:bold;", r, d.name);
        el("div", "", r, d.income ? "Caja: " + fmt(crew.props[d.id].till || 0) + " / " + fmt(d.cap) : "—");
        panelButton(r, "Marcar", true, () => setWaypoint(d.door, d.name), "#8ecbff");
    }
    el("div", "font-size:13px;opacity:.7;margin-top:10px;", p, "Las ganancias se recogen yendo a cada negocio (círculo amarillo en la puerta).");
}

function phoneProps(p) {
    el("div", "margin:4px 0 8px;", p, "Efectivo: " + fmt(cash) + (netOn ? " · Lo que compres será de toda la banda" : ""));
    for (const d of PROPERTIES) {
        const r = row(p);
        const info = el("div", "flex:1;", r);
        el("div", "font-weight:bold;", info, d.name + (owns(d.id) ? "  ✔" : ""));
        el("div", "font-size:12px;opacity:.75;", info, d.desc);
        el("div", "font-weight:bold;min-width:80px;text-align:right;", r, fmt(d.price));
        if (owns(d.id)) panelButton(r, "Marcar", true, () => setWaypoint(d.door, d.name), "#8ecbff");
        else panelButton(r, cash >= d.price ? "Comprar" : "Sin dinero", cash >= d.price, () => { buyProperty(d); renderPhone(); });
    }
}

function phoneCars(p) {
    if (!owns("garage")) el("div", "color:#ffb74d;margin:6px 0;", p, "Necesitas el Garaje privado para comprar y pedir autos.");
    el("div", "font-weight:bold;margin-top:6px;", p, "Tus autos");
    if (!profile.cars.length) el("div", "opacity:.7;font-size:13px;", p, "Aún no tienes autos.");
    profile.cars.forEach((c, i) => {
        const def = VEHICLES.find((v) => v.id === c.id) || {};
        const r = row(p);
        el("div", "flex:1;", r, def.name + " · Motor " + c.engine + "/3 · Blindaje " + c.armor + "/3");
        el("span", "display:inline-block;width:18px;height:18px;border-radius:4px;background:#" + c.color.toString(16).padStart(6, "0") + ";", r);
        panelButton(r, "Pedir", owns("garage"), () => callVehicle(i), "#8ecbff");
    });
    el("div", "font-weight:bold;margin-top:12px;", p, "Comprar" + (owns("dealer") ? " (15% de descuento por tu concesionaria)" : ""));
    for (const d of VEHICLES) {
        const r = row(p);
        el("div", "flex:1;", r, d.name + " · " + Math.round(CAR_KINDS[d.kind].speed * 3.6) + " km/h" + (d.armor ? " · blindada" : ""));
        el("div", "font-weight:bold;", r, fmt(carPrice(d)));
        panelButton(r, "Comprar", owns("garage") && cash >= carPrice(d), () => { buyVehicle(d); renderPhone(); });
    }
}

function renderTaller() {
    const p = hud.panel;
    p.innerHTML = "";
    panelTitle(p, "🔧 TALLER TURBO", "#ffb74d");
    el("div", "margin:4px 0 8px;", p, "Efectivo: " + fmt(cash));
    if (!profile.cars.length) el("div", "opacity:.8;", p, "No tienes autos propios. Cómpralos con el teléfono (necesitas el Garaje).");
    const COST_E = [5000, 10000, 20000], COST_A = [6000, 12000, 25000];
    profile.cars.forEach((c) => {
        const def = VEHICLES.find((v) => v.id === c.id) || {};
        el("div", "font-weight:bold;margin-top:10px;", p, def.name);
        const r = el("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;", p);
        const ce = COST_E[c.engine], ca = COST_A[c.armor];
        panelButton(r, c.engine >= 3 ? "Motor al máximo" : "Motor " + (c.engine + 1) + " · " + fmt(ce), c.engine < 3 && cash >= ce, () => {
            cash -= ce; c.engine++; cashSound(); refreshCar(c); saveGame(); renderTaller();
        });
        panelButton(r, c.armor >= 3 ? "Blindaje al máximo" : "Blindaje " + (c.armor + 1) + " · " + fmt(ca), c.armor < 3 && cash >= ca, () => {
            cash -= ca; c.armor++; cashSound(); refreshCar(c); saveGame(); renderTaller();
        });
        const pr = el("div", "display:flex;gap:6px;margin-top:6px;align-items:center;", p);
        el("span", "font-size:13px;opacity:.8;", pr, "Pintura $1,500:");
        for (const col of PAINTS) {
            const sw = el("button", "width:24px;height:24px;border-radius:50%;cursor:pointer;border:2px solid " + (c.color === col ? "#fff" : "transparent") + ";background:#" + col.toString(16).padStart(6, "0") + ";", pr);
            sw.addEventListener("click", () => {
                if (cash < 1500 || c.color === col) return;
                cash -= 1500; c.color = col; cashSound(); saveGame();
                toast("Pintura aplicada. Pide el auto de nuevo para verla.", 3);
                renderTaller();
            });
        }
    });
    panelClose(p);
}
function refreshCar(entry) {
    for (const c of cars) if (c.personal === entry) applyCarUpgrades(c, entry);
}

function phoneHeists(p) {
    if (!owns("hq")) {
        el("div", "margin:6px 0;", p, "Para planear golpes necesitas la Guarida de la banda (" + fmt(PROP_BY_ID.hq.price) + ").");
        panelButton(p, "Marcar la guarida en el mapa", true, () => setWaypoint(PROP_BY_ID.hq.door, "Guarida"), "#8ecbff");
        return;
    }
    planningBody(p);
}

const CLOTH_PRICE = 300;
function phoneClothes(p) {
    el("div", "margin:4px 0 8px;opacity:.85;", p, "Cada cambio cuesta " + fmt(CLOTH_PRICE) + ". Gratis desde el menú principal antes de jugar.");
    outfitEditor(p, true, () => renderPhone());
}

function phoneCrew(p) {
    if (netOn) {
        el("div", "font-size:18px;margin:6px 0;", p, "Sala: " + roomCode + " · Comparte este código con tus amigos");
        el("div", "margin-bottom:8px;", p, "Fondo de la banda: " + fmt(crew.fund || 0));
        const r = el("div", "display:flex;gap:8px;flex-wrap:wrap;", p);
        panelButton(r, "Depositar $1,000", cash >= 1000, () => { cash -= 1000; crewAction({ t: "fund", amount: 1000 }, (res) => { if (!res.ok) cash += 1000; renderPhone(); }); }, "#8ecbff");
        panelButton(r, "Retirar $1,000", (crew.fund || 0) >= 1000, () => crewAction({ t: "fund", amount: -1000 }, (res) => { if (res.ok) cash += 1000; else toast(res.msg); renderPhone(); }), "#8ecbff");
        el("div", "font-weight:bold;margin-top:12px;", p, "Miembros");
        const me = row(p);
        el("div", "flex:1;", me, "⭐ " + profile.name + " (tú)");
        el("div", "", me, fmt(cash + bank));
        for (const r2 of remotes.values()) {
            const rr = row(p);
            el("div", "flex:1;", rr, r2.name);
            el("div", "", rr, r2.s ? fmt(r2.s.money || 0) : "");
        }
    } else {
        el("div", "margin:6px 0;", p, "Estás jugando solo. En los golpes te acompaña un equipo contratado que se queda con el 15% del botín.");
        el("div", "opacity:.8;font-size:14px;", p, "Para jugar con amigos: vuelve al menú, pulsa «Crear sala» y compárteles el código. Tus propiedades de la sala son de toda la banda.");
    }
}

function setWaypoint(pos, label) {
    if (!pos) return;
    waypoint = { x: pos.x, z: pos.z, label };
    toast("📍 Marcado en el mapa: " + label, 2.5);
}

// ---------- EDITOR DE APARIENCIA ----------
const SKIN_SW = [0xffdcb8, 0xf2bd91, 0xd9a070, 0xa8714a, 0x8d5a36, 0x7a4b2c, 0x5a3520];
const CLOTH_SW = [0xe6ad37, 0xd84e4e, 0x4185d8, 0x42a477, 0x9c69c9, 0xf0f0f0, 0x2e2e3a, 0x111111, 0xb64b75, 0x2e3a52, 0x8a7a60];
function outfitEditor(p, paid, onChange) {
    const o = profile.outfit;
    const apply = (fn) => {
        if (paid) {
            if (cash < CLOTH_PRICE) { toast("Necesitas " + fmt(CLOTH_PRICE)); return; }
            cash -= CLOTH_PRICE;
        }
        fn();
        saveGame();
        if (paid) { refreshPlayerLook(); cashSound(); }
        onChange();
    };
    const swatches = (label, list, key) => {
        const r = el("div", "display:flex;align-items:center;gap:6px;margin:6px 0;flex-wrap:wrap;", p);
        el("span", "min-width:110px;", r, label);
        for (const col of list) {
            const b = el("button", "width:26px;height:26px;border-radius:50%;cursor:pointer;border:3px solid " + (o[key] === col ? "#fff" : "transparent") + ";background:#" + col.toString(16).padStart(6, "0") + ";", r);
            b.addEventListener("click", () => { if (o[key] !== col) apply(() => { o[key] = col; }); });
        }
    };
    const options = (label, list, get, set) => {
        const r = el("div", "display:flex;align-items:center;gap:6px;margin:6px 0;flex-wrap:wrap;", p);
        el("span", "min-width:110px;", r, label);
        for (const [val, name] of list) {
            const b = el("button", "padding:5px 10px;border-radius:12px;border:none;cursor:pointer;" + (get() === val ? "background:#e5c44d;color:#111;" : "background:#333;color:#ddd;"), r, name);
            b.addEventListener("click", () => { if (get() !== val) apply(() => set(val)); });
        }
    };
    options("Cuerpo", [[false, "Hombre"], [true, "Mujer"]], () => o.female, (v) => { o.female = v; o.hairStyle = v ? "long" : "short"; if (v) o.beard = false; });
    swatches("Piel", SKIN_SW, "skin");
    options("Peinado", (o.female ? [["long", "Largo"], ["pony", "Cola"], ["bob", "Corto"], ["curly", "Rizado"]] : [["short", "Corto"], ["buzz", "Rapado"], ["curly", "Rizado"], ["bald", "Calvo"], ["long", "Largo"]]),
        () => o.hairStyle, (v) => { o.hairStyle = v; });
    if (!o.female) options("Más peinados", [["fade", "Desvanecido"], ["cornrows", "Trenzas"]], () => o.hairStyle, (v) => { o.hairStyle = v; });
    swatches("Color de pelo", HAIR, "hair");
    if (!o.female) options("Barba", [["none", "Sin barba"], ["stubble", "Sombra"], ["mustache", "Bigote"], ["goatee", "Candado"], ["full", "Completa"]],
        () => o.beard ? (o.facial || "full") : "none", (v) => { o.facial = v; o.beard = v !== "none"; });
    options("Parte de arriba", [["tshirt", "Playera"], ["tank", "Sin mangas"], ["shirt", "Camisa"], ["flannel", "Franela de cuadros"], ["long", "Manga larga"], ["jacket", "Saco"], ["hoodie", "Sudadera"]], () => o.top, (v) => { o.top = v; });
    options("Talla", [["baggy", "Holgada"], ["normal", "Normal"]], () => o.fit || "normal", (v) => { o.fit = v; });
    swatches("Color de arriba", CLOTH_SW, "topColor");
    options("Parte de abajo", [["pants", "Pantalón"], ["shorts", "Shorts"]].concat(o.female ? [["skirt", "Falda"]] : []), () => o.bottom, (v) => { o.bottom = v; });
    options("Tela", [[true, "Mezclilla"], [false, "Tela lisa"]], () => o.denim !== undefined ? o.denim : DENIM.includes(o.bottomColor), (v) => { o.denim = v; });
    swatches("Color de abajo", DENIM.slice(0, 4).concat(CLOTH_SW), "bottomColor");
    options("Gorra", [["none", "Sin gorra"], ["cap", "Gorra"], ["capBack", "Gorra al revés"], ["bandana", "Paliacate"], ["beanie", "Gorro"]], () => o.hat ? o.hat.type : "none",
        (v) => { o.hat = v === "none" ? null : { type: v, color: o.topColor }; });
    options("Lentes", [[false, "No"], [true, "Oscuros"]], () => o.glasses, (v) => { o.glasses = v; });
    options("Cadena", [[false, "No"], [true, "De oro"]], () => !!o.chain, (v) => { o.chain = v; });
    swatches("Tenis", [0xf0f0f0, 0x111111, 0x8c2929, 0x2f5f9a, 0x5a3b22, 0xd8c060], "shoe");
}

function refreshPlayerLook() {
    // cambia el color de las mangas en primera persona y avisa a tu banda
    for (const k in viewModels) {
        viewModels[k].traverse((m) => {
            if (m.isMesh && m.material && m.material.userData && m.material.userData.sleeve) m.material.color.set(profileShirt());
        });
    }
    if (netOn && socket) socket.emit("outfit", profile.outfit);
}

// Menú principal: nombre y apariencia (gratis)
function openCustomizeMenu() {
    loadProfile();
    let box = document.getElementById("custom-panel");
    if (!box) {
        box = el("div", "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,94vw);max-height:88vh;overflow:auto;background:rgba(18,20,26,.97);border:2px solid #e5c44d;border-radius:14px;padding:18px;z-index:2000;color:#fff;font-family:Arial,Helvetica,sans-serif;", document.body);
        box.id = "custom-panel";
    }
    const render = () => {
        box.innerHTML = "";
        el("div", "font-size:26px;font-weight:bold;color:#e5c44d;", box, "PERSONALIZAR PERSONAJE");
        const r = el("div", "display:flex;align-items:center;gap:10px;margin:10px 0;", box);
        el("span", "min-width:110px;", r, "Tu nombre");
        const inp = el("input", "flex:1;padding:8px;border-radius:8px;border:none;font-size:16px;", r);
        inp.value = profile.name;
        inp.maxLength = 16;
        inp.addEventListener("input", () => { profile.name = inp.value.trim() || "Jugador"; saveGame(); });
        outfitEditor(box, false, render);
        const close = el("button", "margin-top:14px;width:100%;padding:12px;border-radius:8px;border:none;font-weight:bold;font-size:16px;cursor:pointer;background:#e5c44d;", box, "Listo");
        close.addEventListener("click", () => { box.remove(); });
    };
    render();
}

// =====================================================================
// GOLPES PLANEADOS: preparaciones, golpe final, huida y reparto
// =====================================================================
const HEISTS = {
    bank: {
        name: "El Gran Golpe al Banco Central", cost: 5000, payout: "$40,000 – $70,000",
        desc: "Entra al banco, baja a la bóveda, vuélala y llévate el botín (vale el doble en el golpe).",
        preps: [
            { id: "recon", name: "Reconocimiento", desc: "Toma fotos del banco. En el golpe verás a los guardias en el radar." },
            { id: "car", name: "Vehículo de escape", desc: "Roba un auto vigilado. Estará esperándote afuera del banco." },
            { id: "hack", name: "Hackear la seguridad", desc: "La policía tardará el doble y nunca llegará el FBI." }
        ]
    },
    jewel: {
        name: "Golpe a la Joyería Diamante", cost: 3000, payout: "$20,000 – $35,000",
        desc: "Rompe todas las vitrinas en 60 segundos. Las joyas valen el triple.",
        preps: [
            { id: "recon", name: "Reconocimiento", desc: "Fotografía la joyería." },
            { id: "jammer", name: "Inhibidor de alarmas", desc: "Roba el aparato de una camioneta vigilada: la alarma no sonará por 60 s." },
            { id: "car", name: "Vehículo de escape", desc: "Un auto rápido te esperará afuera." }
        ]
    },
    truck: {
        name: "Asalto al camión blindado", cost: 2000, payout: "$15,000 – $25,000",
        desc: "Detén el camión de valores (dispárale o chócalo), abre las puertas y llévate las bolsas.",
        preps: []
    }
};

let mission = null, heist = null, hackGame = null, beacon = null;

function prepsDone(id) {
    const st = (crew.preps && crew.preps[id]) || {};
    return HEISTS[id].preps.every((p) => st[p.id]);
}

function addLoot(amount, label) {
    amount = Math.round(amount);
    if (heist && heist.active) {
        heist.take += amount;
        toast("+" + fmt(amount) + " " + label + " · Botín del golpe: " + fmt(heist.take), 2.5);
    } else {
        cash += amount;
        toast("+" + fmt(amount) + " " + label, 2.5);
    }
    cashSound();
}

function hqDoor() { return PROP_BY_ID.hq.door; }
function jewelShop() { return shops.find((s) => s.type === "jewel"); }

// ---------- MOTOR DE MISIONES ----------
function startMission(def) {
    if (mission) { toast("Ya estás en una misión: " + mission.def.title, 2.5); return false; }
    mission = { def, step: 0, t: 0, data: {}, text: "", target: null, eHit: false, spawned: [] };
    const st = def.steps[0];
    if (st.start) st.start(mission);
    closePanel();
    toast("🎯 " + def.title, 3);
    return true;
}

function setObj(m, text, target, y) {
    m.text = text;
    m.target = target ? { x: target.x, z: target.z, y: y || 0 } : null;
}

function cleanupMission(m) {
    for (const o of m.spawned) {
        if (o.isCar) { if (cars.includes(o.c) && o.c !== vehicle) removeCar(o.c); }
        else if (o.isNpc) { if (!o.n.removed) removeNpc(o.n); }
        else scene.remove(o);
    }
}

function updateMission(dt) {
    if (!mission) return;
    const m = mission;
    const st = m.def.steps[m.step];
    m.t += dt;
    const r = st.update(m, dt);
    m.eHit = false;
    if (r === "fail") { failMission(m.failMsg || "La misión falló"); return; }
    if (r) {
        m.step++;
        m.t = 0;
        if (m.step >= m.def.steps.length) { completeMission(); return; }
        const nx = m.def.steps[m.step];
        if (nx.start) nx.start(m);
        tone(660, 0.1, 0.06, "sine"); tone(990, 0.15, 0.06, "sine", 0.1);
    }
}

function completeMission() {
    const m = mission;
    mission = null;
    cleanupMission(m);
    if (m.def.onDone) m.def.onDone(m);
}

function failMission(msg) {
    const m = mission;
    if (!m) return;
    mission = null;
    cleanupMission(m);
    if (heist) heist = null;
    toast("❌ Misión fallida: " + msg, 4);
}

function cancelMission() {
    if (!mission) return;
    failMission("la cancelaste");
}

const near = (pos, r, y) => {
    if (!pos) return false;
    const pp = player.position;
    return Math.hypot(pp.x - pos.x, pp.z - pos.z) < r && (y === undefined || Math.abs(pp.y - y) < 3);
};

// pasos reutilizables
const stepGo = (text, posFn, r, y) => ({
    start: (m) => setObj(m, text, typeof posFn === "function" ? posFn(m) : posFn, y),
    update: (m) => near(m.target, r || 6, y)
});
const stepPhoto = (text, pos, y) => ({
    start: (m) => setObj(m, text + " (acércate y pulsa E)", pos, y),
    update: (m) => {
        if (!near(pos, 3.5, y)) return false;
        showHold("Pulsa E para tomar la foto", 1);
        if (m.eHit) {
            flashT = 0.15;
            tone(1800, 0.05, 0.05, "square");
            toast("📸 Foto tomada", 1.5);
            return true;
        }
        return false;
    }
});
const stepEscape = () => ({
    start: (m) => setObj(m, "Escapa: pierde a la policía", null),
    update: () => wanted === 0
});
const stepDeliver = (text) => ({
    start: (m) => setObj(m, text || "Lleva el botín a la guarida", hqDoor()),
    update: (m) => near(m.target, 8) && wanted === 0
});

// ---------- ENEMIGOS DE LAS MISIONES ----------
function spawnThugs(m, x, z, count) {
    for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2 + 0.3;
        let px = x + Math.cos(a) * 4.5, pz = z + Math.sin(a) * 4.5;
        if (hitsCollider(px, pz, 0.05, 0.4, 1.9, null)) { px = x + Math.cos(a) * 2.5; pz = z + Math.sin(a) * 2.5; }
        const n = createNpc({ kind: "thug", x: px, z: pz, yaw: a + Math.PI });
        n.marked = true;
        m.spawned.push({ isNpc: true, n });
    }
}

const STASH_SPOTS = [[-120, 120], [200, -120], [-280, -40], [-360, -280], [360, 360], [-200, 360], [120, -360]];
function stashSpot() {
    const pp = player.position;
    const list = STASH_SPOTS.map(([bx, bz]) => [bx + 10, bz + 2]).filter(([x, z]) => Math.hypot(x - pp.x, z - pp.z) > 150);
    return pick(list.length ? list : STASH_SPOTS);
}

// ---------- PREPARACIONES ----------
function prepMission(hid, pid) {
    const H = HEISTS[hid];
    const done = { onDone: () => crewAction({ t: "prep", h: hid, p: pid }, () => { toast("✅ Preparación lista: " + H.preps.find((p) => p.id === pid).name, 4); cashSound(); }) };
    if (pid === "recon") {
        let pts;
        if (hid === "bank") pts = [[v3(-40, 0, -13), 0, "la entrada del banco"], [v3(-50, 0, -31), 0, "la cámara del vestíbulo"],
            [v3(-56.5, 0, -27), 0, "la escalera al sótano"], [v3(-40, 0, -71), 0, "la parte trasera del banco"]];
        else {
            const s = jewelShop();
            pts = [[doorPoint(s.x, s.z, 0, 18, 6), 0, "la entrada de la joyería"], [v3(s.x, 0, s.z + 2), 0, "las vitrinas"], [s.regPos, 0, "la caja registradora"]];
        }
        return Object.assign({ title: "Preparación: Reconocimiento", steps: pts.map(([p, y, t]) => stepPhoto("Toma una foto de " + t, p, y)) }, done);
    }
    if (pid === "car") {
        return Object.assign({
            title: "Preparación: Vehículo de escape",
            steps: [{
                start: (m) => {
                    const [x, z] = stashSpot();
                    const c = makeCar(x, z, 0, 0xd4af37, "muscle");
                    c.maxSpeed = 48;
                    m.data.car = c;
                    m.spawned.push({ isCar: true, c });
                    spawnThugs(m, x, z, 3);
                    setObj(m, "Roba el Muscle dorado (lo vigilan)", c);
                },
                update: (m) => {
                    if (!cars.includes(m.data.car)) { m.failMsg = "el auto desapareció"; return "fail"; }
                    m.target = { x: m.data.car.x, z: m.data.car.z, y: 0 };
                    return vehicle === m.data.car;
                }
            }, {
                start: (m) => setObj(m, "Llévalo a la guarida sin policía detrás", hqDoor()),
                update: (m) => {
                    if (vehicle !== m.data.car) { m.text = "Vuelve a subirte al Muscle dorado"; m.target = { x: m.data.car.x, z: m.data.car.z }; return false; }
                    m.text = wanted > 0 ? "Pierde a la policía antes de llegar a la guarida" : "Llévalo a la guarida";
                    m.target = { x: hqDoor().x, z: hqDoor().z };
                    return wanted === 0 && near(hqDoor(), 10);
                }
            }]
        }, done);
    }
    if (pid === "hack") {
        const pos = v3(-40, 0, -70.2);
        return Object.assign({
            title: "Preparación: Hackear la seguridad",
            steps: [{
                start: (m) => {
                    const box = new THREE.Mesh(mergeParts([
                        P(UNIT_BOX, 0x6d7378, 0, 1.0, 0, 0, 0, 0, 1.4, 2.0, 0.7),
                        P(UNIT_BOX, 0xffd23f, 0, 1.6, -0.36, 0, 0, 0, 0.3, 0.3, 0.02),
                        P(UNIT_BOX, 0x2a2d31, 0, 1.0, -0.36, 0, 0, 0, 1.2, 0.02, 0.02)
                    ]), vcMat);
                    box.position.set(pos.x, 0, pos.z - 0.8);
                    scene.add(box);
                    m.spawned.push(box);
                    setObj(m, "Ve a la caja de telecomunicaciones detrás del banco y pulsa E", pos);
                },
                update: (m) => {
                    if (!near(pos, 3)) return false;
                    showHold("Pulsa E para hackear", 1);
                    if (m.eHit && !hackGame) {
                        startHack((ok) => {
                            if (ok) m.data.hacked = true;
                            else { triggerAlarm(2, 15, "¡El hackeo falló y sonó una alarma!"); }
                        });
                    }
                    return !!m.data.hacked;
                }
            }]
        }, done);
    }
    if (pid === "jammer") {
        return Object.assign({
            title: "Preparación: Inhibidor de alarmas",
            steps: [{
                start: (m) => {
                    const [x, z] = stashSpot();
                    const c = makeCar(x, z, 0, 0xf2f2f2, "suv");
                    m.spawned.push({ isCar: true, c });
                    const crate = new THREE.Mesh(mergeParts([
                        P(UNIT_BOX, 0x4a5a3a, 0, 0.4, 0, 0, 0, 0, 1.0, 0.8, 0.7),
                        P(UNIT_BOX, 0xffd23f, 0, 0.82, 0, 0, 0, 0, 0.3, 0.05, 0.3)
                    ]), vcMat);
                    crate.position.set(x + 2.8, 0, z);
                    scene.add(crate);
                    m.spawned.push(crate);
                    m.data.crate = crate;
                    m.data.prog = 0;
                    spawnThugs(m, x, z, 3);
                    setObj(m, "Roba el inhibidor que está junto a la camioneta (lo vigilan)", crate.position);
                },
                update: (m, dt) => {
                    if (!near(m.data.crate.position, 2.5)) return false;
                    if (keys["e"]) {
                        m.data.prog += dt / 3;
                        showHold("Tomando el inhibidor…", m.data.prog);
                    } else showHold("Mantén E para tomar el inhibidor", m.data.prog);
                    if (m.data.prog >= 1) { m.data.crate.visible = false; return true; }
                    return false;
                }
            }, stepDeliver("Lleva el inhibidor a la guarida")]
        }, done);
    }
    return null;
}

function startPrep(hid, pid) {
    const def = prepMission(hid, pid);
    if (def) startMission(def);
}

// ---------- GOLPES FINALES ----------
function startHeistFinale(hid, fromCrew) {
    if (mission) { toast("Termina tu misión actual primero", 2.5); return; }
    const H = HEISTS[hid];
    if (!fromCrew) {
        if (!prepsDone(hid)) { toast("Faltan preparaciones", 2.5); return; }
        if (cash < H.cost) { toast("Necesitas " + fmt(H.cost) + " para organizar el golpe", 3); return; }
        cash -= H.cost;
        netEmit("heist", { id: hid });
    }
    const preps = (crew.preps && crew.preps[hid]) || {};
    heist = { id: hid, active: true, take: 0, cut: netOn ? 0 : 0.15, hack: !!preps.hack, recon: !!preps.recon, car: !!preps.car, jammer: !!preps.jammer, jamUntil: 0 };
    let def;
    if (hid === "bank") def = bankFinale();
    else if (hid === "jewel") def = jewelFinale();
    else def = truckFinale();
    def.onDone = finishHeist;
    startMission(def);
    toast("💰 ¡Empieza " + H.name + "!", 4);
}

function finishHeist() {
    const h = heist;
    heist = null;
    if (!h) return;
    const total = h.take;
    const cutAmount = Math.round(total * h.cut);
    const mine = total - cutAmount;
    cash += mine;
    crewAction({ t: "heistDone", h: h.id, amount: total });
    saveGame();
    cashSound();
    openPanel(() => {
        const p = hud.panel;
        p.innerHTML = "";
        panelTitle(p, "¡GOLPE COMPLETADO!", "#7dff9a");
        el("div", "font-size:20px;margin:10px 0;", p, HEISTS[h.id].name);
        el("div", "font-size:17px;line-height:1.8;white-space:pre-line;", p,
            "Botín total: " + fmt(total) + "\n" +
            (cutAmount ? "Equipo contratado (15%): −" + fmt(cutAmount) + "\n" : "") +
            "Tu parte: " + fmt(mine) + "\n\nRango del imperio: " + empireLevel());
        el("div", "opacity:.75;font-size:13px;margin-top:8px;", p, "Deposita tu dinero en un cajero para que no lo pierdas si te derrotan.");
        panelClose(p);
    });
}

function resetVault() {
    const v = bankVault;
    if (!v) return;
    v.open = false;
    v.doorCol.on = true;
    v.hinge.rotation.y = 0;
    for (const pile of v.piles) {
        pile.taken = false;
        pile.progress = 0;
        pile.meshes.forEach((m) => { m.visible = true; });
    }
}

function spawnGetaway(m, x, z, heading) {
    const c = makeCar(x, z, heading, 0xd4af37, "muscle");
    c.maxSpeed = 50;
    m.data.getaway = c;
    toast("🚗 Tu auto de escape te espera cerca (marcado en el radar)", 4);
}

function bankFinale() {
    return {
        title: HEISTS.bank.name,
        steps: [
            {
                start: (m) => {
                    resetVault();
                    if (inv.bombs <= 0) { inv.bombs = 1; toast("💣 La banda te dio una carga explosiva para la bóveda", 4); }
                    if (heist.recon) for (const g of bankShop.guards) g.marked = true;
                    if (heist.car) spawnGetaway(m, -25, -5.4, Math.PI / 2);
                    setObj(m, "Ve al Banco Central", v3(-40, 0, -14));
                },
                update: (m) => near(m.target, 10)
            },
            stepGo("Entra y baja por la rampa izquierda hasta la bóveda", v3(-40, 0, -44.5), 5, BASE_Y),
            {
                start: (m) => setObj(m, "Coloca la carga en la puerta de la bóveda (E) y aléjate", v3(-40, 0, -45.2), BASE_Y),
                update: () => bankVault.open
            },
            {
                start: (m) => setObj(m, "Toma el botín: llena la bolsa con al menos 2 montones", v3(-40, 0, -51), BASE_Y),
                update: () => bankVault.piles.filter((p) => p.taken).length >= 2
            },
            {
                start: (m) => setObj(m, m.data.getaway ? "Escapa en tu auto y pierde a la policía" : "Escapa: pierde a la policía", m.data.getaway || null),
                update: (m) => {
                    if (m.data.getaway && vehicle !== m.data.getaway && cars.includes(m.data.getaway)) m.target = { x: m.data.getaway.x, z: m.data.getaway.z };
                    else m.target = null;
                    return wanted === 0;
                }
            },
            stepDeliver()
        ]
    };
}

function jewelFinale() {
    const s = jewelShop();
    return {
        title: HEISTS.jewel.name,
        steps: [
            {
                start: (m) => {
                    for (const gc of glassCases) {
                        if (gc.shop !== s) continue;
                        gc.broken = gc.looted = false;
                        gc.progress = 0;
                        gc.glass.visible = true;
                        gc.gems.forEach((g) => { g.visible = true; });
                    }
                    s.alarmed = false; s.resetAt = 0;
                    if (heist.car) spawnGetaway(m, s.x - 12, s.z + 25.1, Math.PI / 2);
                    setObj(m, "Ve a la Joyería Diamante", doorPoint(s.x, s.z, 0, 18, 4));
                },
                update: (m) => near(m.target, 5)
            },
            {
                start: (m) => {
                    heist.jamUntil = elapsed + (heist.jammer ? 60 : 0);
                    if (heist.jammer) toast("📡 Inhibidor activado: la alarma no sonará durante 60 segundos", 4);
                    setObj(m, "", v3(s.x, 0, s.z));
                },
                update: (m) => {
                    const mine = glassCases.filter((g) => g.shop === s);
                    const looted = mine.filter((g) => g.looted).length;
                    const left = Math.max(0, 60 - m.t);
                    m.text = "Rompe las vitrinas y toma las joyas: " + looted + "/" + mine.length + " · " + Math.ceil(left) + " s";
                    if (heist.jammer && elapsed > heist.jamUntil && !s.alarmed) startShopAlarm(s, "🚨 ¡Se acabó el inhibidor y sonó la alarma!");
                    if (looted === mine.length) return true;
                    if (left <= 0) {
                        if (looted >= 3) return true;
                        m.failMsg = "no conseguiste suficientes joyas";
                        return "fail";
                    }
                    return false;
                }
            },
            {
                start: (m) => { if (!s.alarmed) startShopAlarm(s, "🚨 ¡Sonó la alarma de la joyería!"); setObj(m, "Escapa: pierde a la policía", m.data.getaway || null); },
                update: () => wanted === 0
            },
            stepDeliver()
        ]
    };
}

// ---------- CAMIÓN BLINDADO ----------
function damageTruck(amount) {
    const t = heist && heist.truck;
    if (!t || t.stopped) return;
    t.hp -= amount;
    hitT = 0.12; hitColor = "#ffd23f";
    if (t.hp <= 0) {
        t.stopped = true;
        const c = t.car;
        c.speed = 0;
        setCarMoving(c, false);
        smokePuff(v3(c.x, 2, c.z), 0x333333, 2, 3, 1.5);
        triggerAlarm(3, 25, "🚨 ¡Detuviste el camión blindado!");
        for (let i = 0; i < 2; i++) {
            const n = createNpc({ kind: "guard", x: c.x + (i ? 2.4 : -2.4) * Math.cos(c.heading), z: c.z - (i ? 2.4 : -2.4) * Math.sin(c.heading), yaw: c.heading });
            n.alerted = true;
            n.marked = true;
            mission && mission.spawned.push({ isNpc: true, n });
        }
        if (t.escort && cars.includes(t.escort)) {
            t.escort.speed = 0;
            setCarMoving(t.escort, false);
            for (let i = 0; i < 2; i++) {
                const n = createNpc({ kind: "guard", x: t.escort.x + (i ? 2.4 : -2.4), z: t.escort.z, yaw: 0 });
                n.alerted = true;
                n.marked = true;
                mission && mission.spawned.push({ isNpc: true, n });
            }
        }
    }
}

function truckFinale() {
    return {
        title: HEISTS.truck.name,
        steps: [
            {
                start: (m) => {
                    if (inv.bombs <= 0) { inv.bombs = 1; toast("💣 La banda te dio una carga para abrir el camión", 4); }
                    const pp = player.position;
                    let axis = "x", road = ROADS[0], s = 0;
                    for (let tries = 0; tries < 30; tries++) {
                        axis = Math.random() < 0.5 ? "x" : "z";
                        road = pick(ROADS);
                        s = rnd(-CITY_HALF + 40, CITY_HALF - 40);
                        const x = axis === "x" ? s : road, z = axis === "x" ? road : s;
                        if (Math.hypot(x - pp.x, z - pp.z) > 180) break;
                    }
                    const mk = (kind, color, back) => {
                        const x = axis === "x" ? s - back : road, z = axis === "x" ? road : s - back;
                        const c = makeCar(x, z, headingFor(axis, 1), color, kind);
                        setCarMoving(c, true);
                        Object.assign(c, { axis, road, dir: 1, lastInter: null });
                        c.x = axis === "x" ? c.x : laneOf(c);
                        c.z = axis === "x" ? laneOf(c) : c.z;
                        placeCar(c);
                        m.spawned.push({ isCar: true, c });
                        return c;
                    };
                    const truck = mk("armored", 0xe6e6e6, 0);
                    truck.col.truck = true;
                    const escort = mk("suv", 0x111111, 14);
                    heist.truck = { car: truck, escort, hp: 450, stopped: false, open: false, goal: null };
                    setObj(m, "Intercepta el camión blindado: dispárale o chócalo hasta detenerlo", truck);
                },
                update: (m, dt) => {
                    const t = heist.truck, c = t.car;
                    if (!t.stopped) {
                        if (!t.goal || Math.hypot(t.goal.x - c.x, t.goal.z - c.z) < 30) t.goal = { x: rnd(-380, 380), z: rnd(-380, 380) };
                        c.kind = "armored";
                        routeDrive(c, dt, t.goal);
                        c.speed = Math.min(c.speed, 15);
                        placeCar(c);
                        if (t.escort && cars.includes(t.escort)) {
                            const e = t.escort;
                            const back = 12;
                            const fx = -Math.sin(c.heading), fz = -Math.cos(c.heading);
                            const tx = c.x - fx * back, tz = c.z - fz * back;
                            e.heading += wrapAngle(yawTo(tx - e.x, tz - e.z) - e.heading) * Math.min(1, dt * 3);
                            const dd = Math.hypot(tx - e.x, tz - e.z);
                            const sp = Math.min(20, dd * 1.5);
                            e.x += (tx - e.x) / (dd || 1) * sp * dt;
                            e.z += (tz - e.z) / (dd || 1) * sp * dt;
                            placeCar(e);
                        }
                    }
                    m.target = { x: c.x, z: c.z };
                    return t.stopped;
                }
            },
            {
                start: (m) => setObj(m, "Coloca la carga en las puertas traseras del camión (E) y aléjate", heist.truck.car),
                update: (m, dt) => {
                    const t = heist.truck, c = t.car;
                    const rx = c.x + Math.sin(c.heading) * (c.hl + 1), rz = c.z + Math.cos(c.heading) * (c.hl + 1);
                    m.target = { x: rx, z: rz };
                    if (!t.charge) {
                        if (near(m.target, 2.5)) {
                            showHold("Pulsa E para colocar la carga", 1);
                            if (m.eHit) {
                                t.charge = 5;
                                if (inv.bombs > 0) inv.bombs--;
                                toast("💣 ¡Carga puesta! Aléjate: 5 segundos", 3);
                            }
                        }
                        return false;
                    }
                    t.charge -= dt;
                    if (Math.floor(t.charge * 2) !== Math.floor((t.charge + dt) * 2)) tone(1800, 0.06, 0.05, "square");
                    if (t.charge <= 0) {
                        explode(v3(rx, 1, rz), 8, true);
                        t.open = true;
                        return true;
                    }
                    return false;
                }
            },
            {
                start: (m) => { m.data.prog = 0; setObj(m, "Toma las bolsas de dinero (mantén E en la parte trasera)", heist.truck.car); },
                update: (m, dt) => {
                    const c = heist.truck.car;
                    const rx = c.x + Math.sin(c.heading) * (c.hl + 1), rz = c.z + Math.cos(c.heading) * (c.hl + 1);
                    m.target = { x: rx, z: rz };
                    if (!near(m.target, 2.8)) return false;
                    if (keys["e"]) m.data.prog += dt / 4;
                    showHold(keys["e"] ? "Llenando las bolsas…" : "Mantén E para tomar las bolsas", m.data.prog);
                    if (m.data.prog >= 1) { addLoot(rnd(15000, 25000), "del camión blindado"); return true; }
                    return false;
                }
            },
            stepEscape(),
            stepDeliver()
        ]
    };
}

// ---------- MESA DE PLANEACIÓN ----------
function renderPlanning() {
    const p = hud.panel;
    p.innerHTML = "";
    panelTitle(p, "🗺️ MESA DE PLANEACIÓN");
    el("div", "opacity:.8;margin:4px 0;", p, netOn ? "Golpes de la banda (sala " + roomCode + "). Cualquiera puede hacer las preparaciones." : "Jugando solo: un equipo contratado te ayuda y se queda con el 15%.");
    planningBody(p);
    panelClose(p);
}

function planningBody(p) {
    if (mission) {
        const r = row(p);
        el("div", "flex:1;color:#ffd23f;", r, "En curso: " + mission.def.title);
        panelButton(r, "Cancelar misión", true, () => { cancelMission(); closePanel(); }, "#ff8080");
    }
    for (const hid in HEISTS) {
        const H = HEISTS[hid];
        const box = el("div", "margin-top:12px;padding:12px;border-radius:10px;background:rgba(255,255,255,.06);", p);
        el("div", "font-size:18px;font-weight:bold;color:#e5c44d;", box, H.name);
        el("div", "font-size:13px;opacity:.8;margin:3px 0 6px;", box, H.desc + " · Ganancia: " + H.payout);
        const st = (crew.preps && crew.preps[hid]) || {};
        for (const pr of H.preps) {
            const r = el("div", "display:flex;align-items:center;gap:10px;padding:5px 0;", box);
            el("div", "flex:1;", r, (st[pr.id] ? "✅ " : "⬜ ") + pr.name + " — " + pr.desc);
            if (!st[pr.id]) panelButton(r, "Hacer", !mission, () => startPrep(hid, pr.id), "#8ecbff");
        }
        const r = el("div", "display:flex;align-items:center;gap:10px;margin-top:6px;", box);
        const ready = prepsDone(hid);
        el("div", "flex:1;font-weight:bold;", r, ready ? "Todo listo" : "Termina las preparaciones");
        panelButton(r, "Iniciar golpe (" + fmt(H.cost) + ")", ready && !mission && cash >= H.cost, () => startHeistFinale(hid));
    }
}

// ---------- MINIJUEGO DE HACKEO ----------
function startHack(onDone) {
    uiOpen = true;
    mouseDown = false;
    document.exitPointerLock();
    hackGame = { pos: 0, dir: 1, speed: 0.8, zone: rnd(0.2, 0.7), w: 0.16, hits: 0, fails: 0, onDone };
    hud.hack.style.display = "block";
}

function hackPress() {
    const h = hackGame;
    if (!h) return;
    if (h.pos >= h.zone && h.pos <= h.zone + h.w) {
        h.hits++;
        tone(1200, 0.08, 0.06, "square");
        h.zone = rnd(0.1, 0.75);
        h.w *= 0.8;
        h.speed *= 1.25;
    } else {
        h.fails++;
        tone(200, 0.2, 0.08, "sawtooth");
    }
    if (h.hits >= 3 || h.fails >= 2) {
        const ok = h.hits >= 3;
        hackGame = null;
        hud.hack.style.display = "none";
        uiOpen = false;
        lockPointer();
        toast(ok ? "💻 ¡Hackeo completado!" : "💻 El hackeo falló. Inténtalo de nuevo.", 3);
        h.onDone(ok);
    }
}

function updateHack(dt) {
    const h = hackGame;
    if (!h) return;
    h.pos += h.dir * h.speed * dt;
    if (h.pos > 1) { h.pos = 1; h.dir = -1; }
    if (h.pos < 0) { h.pos = 0; h.dir = 1; }
    hud.hackZone.style.left = (h.zone * 100) + "%";
    hud.hackZone.style.width = (h.w * 100) + "%";
    hud.hackCursor.style.left = (h.pos * 100) + "%";
    setText(hud.hackInfo, "Aciertos: " + h.hits + "/3 · Errores: " + h.fails + "/2");
}

// ---------- BALIZA DEL OBJETIVO ----------
function updateBeacon() {
    if (!beacon) {
        beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 70, 16, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        beacon.userData.cloud = true;
        scene.add(beacon);
    }
    const t = (mission && mission.target) || waypoint;
    if (!t) { beacon.visible = false; return; }
    const d = Math.hypot(t.x - player.position.x, t.z - player.position.z);
    if (waypoint && !mission && d < 8) waypoint = null;
    beacon.visible = d > 5;
    beacon.position.set(t.x, (t.y || 0) + 35, t.z);
    beacon.material.opacity = 0.16 + Math.sin(elapsed * 4) * 0.06;
}

// =====================================================================
// MULTIJUGADOR: salas con código, ver a tus amigos y la banda compartida
// =====================================================================
let socket = null, netOn = false, roomCode = "", myId = "";
let netSendT = 0;
const remotes = new Map();

function netEmit(type, data) {
    if (netOn && socket) socket.emit("event", Object.assign({ type }, data || {}));
}

function netStart(mode, code) {
    return new Promise((resolve) => {
        if (typeof window.io !== "function") { resolve({ ok: false, msg: "No se pudo cargar Socket.IO" }); return; }
        let done = false;
        const finish = (res) => { if (!done) { done = true; resolve(res); } };
        socket = window.io();
        const timer = setTimeout(() => finish({ ok: false, msg: "El servidor no respondió (si está en Render, espera un minuto a que despierte)" }), 12000);
        socket.on("connect", () => {
            const payload = { name: profile.name, outfit: profile.outfit, code: roomCode || code };
            const ev = (roomCode || mode === "join") ? "joinRoom" : "createRoom";
            socket.emit(ev, payload, (res) => {
                clearTimeout(timer);
                if (!res || !res.ok) {
                    if (!netOn) { socket.disconnect(); socket = null; }
                    finish(res || { ok: false, msg: "No se pudo entrar" });
                    return;
                }
                netOn = true;
                roomCode = res.code;
                myId = res.id;
                if (res.crew) crew = res.crew;
                finish(res);
            });
        });
        socket.on("players", (list) => {
            for (const it of list) {
                if (it.id === myId) continue;
                let r = remotes.get(it.id);
                if (!r) r = addRemote(it);
                r.s = it.s;
                r.name = it.name;
            }
        });
        socket.on("crew", (c) => { crew = c; });
        socket.on("event", (e) => handleNetEvent(e));
        socket.on("joined", (p) => toast("👋 " + p.name + " se unió a la banda", 3));
        socket.on("left", (p) => { toast(p.name + " salió de la sala", 3); removeRemote(p.id); });
        socket.on("outfit", (p) => { const r = remotes.get(p.id); if (r) { removeRemote(p.id); } });
        socket.on("chat", (m) => toast("💬 " + m.name + ": " + m.text, 4));
        socket.on("disconnect", () => { if (netOn) toast("Se perdió la conexión. Reintentando…", 3); });
    });
}

function addRemote(it) {
    const outfit = Object.assign(randomOutfit(), it.outfit || {});
    const h = buildHuman(outfit);
    scene.add(h.root);
    const tag = nameSprite(it.name || "Amigo", "#ffd23f");
    tag.position.set(0, 2.45, 0);
    h.root.add(tag);
    const gun = new THREE.Mesh(npcGeos().rifle, vcMat);
    gun.position.set(0, -0.06, 0);
    gun.visible = false;
    h.bones.haR.add(gun);
    const r = { id: it.id, name: it.name, h, tag, gun, car: null, carKey: "", x: 0, y: 0, z: 0, yaw: 0, phase: 0, move: 0, aim: 0, init: false, s: null };
    remotes.set(it.id, r);
    return r;
}

function removeRemote(id) {
    const r = remotes.get(id);
    if (!r) return;
    scene.remove(r.h.root);
    r.h.geo.dispose();
    if (r.car) scene.remove(r.car);
    remotes.delete(id);
}

function updateRemote(r, dt) {
    const s = r.s;
    if (!s) return;
    if (!r.init || Math.hypot(s.x - r.x, s.z - r.z) > 40) { r.x = s.x; r.y = s.y; r.z = s.z; r.yaw = s.yaw; r.init = true; }
    const k = Math.min(1, dt * 10);
    const ox = r.x, oz = r.z;
    r.x += (s.x - r.x) * k;
    r.y += (s.y - r.y) * k;
    r.z += (s.z - r.z) * k;
    r.yaw += wrapAngle(s.yaw - r.yaw) * k;
    const speed = Math.hypot(r.x - ox, r.z - oz) / Math.max(dt, 0.001);
    r.gun.visible = !!(s.eq && s.eq !== "grenade");
    // va de pasajero: sentarlo en el auto del conductor (puede ser el tuyo)
    if (s.ride) {
        if (r.car) { scene.remove(r.car); r.car = null; r.carKey = ""; }
        if (s.ride.id === myId && vehicle) { seatRemote(r, vehicle.x, vehicle.z, vehicle.heading, s.ride.seat); return; }
        const d = remotes.get(s.ride.id);
        if (d && d.car) { seatRemote(r, d.car.position.x, d.car.position.z, d.car.rotation.y, s.ride.seat); return; }
        r.h.root.visible = false;
        return;
    }
    if (s.veh) {
        const key = s.veh.k + "|" + s.veh.c;
        if (r.carKey !== key) {
            if (r.car) scene.remove(r.car);
            r.car = buildCar(s.veh.c, s.veh.k);
            scene.add(r.car);
            r.carKey = key;
        }
        r.car.position.set(r.x, 0, r.z);
        r.car.rotation.y += wrapAngle(s.veh.h - r.car.rotation.y) * k;
        // el conductor va sentado al volante
        const [lx, lz] = SEATS[0];
        const hh = r.car.rotation.y;
        r.h.root.visible = true;
        r.h.root.position.set(r.x + lx * Math.cos(hh) + lz * Math.sin(hh), 0.12, r.z - lx * Math.sin(hh) + lz * Math.cos(hh));
        r.h.root.rotation.set(0, hh, 0);
        poseHuman(r.h, { sit: 1, aim: r.gun.visible ? 1 : 0, twoHand: true, t: elapsed });
        r.tag.visible = true;
        return;
    }
    if (r.car) { scene.remove(r.car); r.car = null; r.carKey = ""; }
    r.h.root.visible = true;
    r.tag.visible = true;
    r.h.root.position.set(r.x, r.y, r.z);
    r.h.root.rotation.set(s.dead ? Math.PI / 2 : 0, r.yaw, 0);
    r.move += ((speed > 0.6 ? 1 : 0) - r.move) * Math.min(1, dt * 8);
    r.aim += ((s.eq && s.eq !== "grenade" ? 1 : 0) - r.aim) * Math.min(1, dt * 8);
    r.phase += dt * (speed > 0.6 ? (speed > 8 ? 11 : 6.5) : 0);
    r.gun.visible = !!(s.eq && s.eq !== "grenade");
    poseHuman(r.h, { phase: r.phase, move: r.move, run: speed > 8, aim: r.aim, twoHand: true, t: elapsed });
}

function netUpdate(dt) {
    if (!netOn || !socket) return;
    netSendT -= dt;
    if (netSendT <= 0) {
        netSendT = 1 / 15;
        const pp = player.position;
        socket.volatile.emit("state", {
            x: +pp.x.toFixed(2), y: +pp.y.toFixed(2), z: +pp.z.toFixed(2), yaw: +viewYaw.toFixed(3),
            eq: equipped, dead,
            veh: vehicle ? { k: vehicle.kind, c: vehicle.color, h: +vehicle.heading.toFixed(3) } : null,
            ride: ride ? { id: ride.id, seat: ride.seat } : null,
            money: Math.round(cash + bank), w: wanted, emp: Math.round(empireValue())
        });
    }
    for (const r of remotes.values()) updateRemote(r, dt);
}

function handleNetEvent(e) {
    const pp = player.position;
    if (e.type === "shot" && e.a) {
        const d = Math.hypot(e.a[0] - pp.x, e.a[2] - pp.z);
        noiseBurst(0.14, 0.35 * Math.max(0, 1 - d / 120), 2400);
        if (d < 150) burst(v3(e.a[0], e.a[1] - 0.2, e.a[2]), 0xffd070, 3, 1, 0.05, 0.08, 0);
    } else if (e.type === "vault" && bankVault && !bankVault.open) {
        bankVault.open = true;
        bankVault.doorCol.on = false;
        toast("Tu banda voló la bóveda del banco", 3);
    } else if (e.type === "pile" && bankVault) {
        const pile = bankVault.piles[e.i];
        if (pile && !pile.taken) { pile.taken = true; pile.meshes.forEach((m) => { m.visible = false; }); }
    } else if (e.type === "case") {
        const gc = glassCases[e.i];
        if (gc) {
            breakGlass(gc, true);
            if (e.looted) { gc.looted = true; gc.gems.forEach((m) => { m.visible = false; }); }
        }
    } else if (e.type === "alarm") {
        if (Math.hypot(e.x - pp.x, e.z - pp.z) < 160) triggerAlarm(e.stars, e.delay, "🚨 Tu banda activó una alarma cerca de ti", true);
    } else if (e.type === "heist") {
        if (!mission) {
            toast("💰 " + (e.fromName || "Tu banda") + " empezó: " + HEISTS[e.id].name + ". ¡Únete!", 5);
            startHeistFinale(e.id, true);
        }
    } else if (e.type === "boom" && e.p) {
        const d = Math.hypot(e.p[0] - pp.x, e.p[2] - pp.z);
        noiseBurst(0.9, 0.8 * Math.max(0, 1 - d / 200), 500);
        if (d < 200) smokePuff(v3(e.p[0], e.p[1] + 1, e.p[2]), 0x3a3530, 3, 2.5, 2);
    }
}

// =====================================================================
// AUTOS 2: cámara en tercera persona, disparar desde el auto,
// autos que se destruyen y viajar de pasajero con tus amigos
// =====================================================================
let camThird = true;        // V cambia entre tercera y primera persona al manejar
let ride = null;            // si vas de pasajero en el auto de un amigo
const CAR_HP = { car: 260, police: 320, fbi: 340, suv: 420, muscle: 280, sport: 240, super: 230, swat: 800, armored: 1200 };
const DRIVEBY = { pistol: true, smg: true, rifle: true, shotgun: true };
const SEATS = [[-0.45, 0.2], [0.45, 0.2], [-0.45, 1.25], [0.45, 1.25]];
const damagedCars = new Set();
let burntMat = null;

// El auto en el que vas (manejando o de pasajero)
function inCar() { return vehicle || (ride && ride.car) || null; }

function carMaxHp(c) { return CAR_HP[c.kind] || 260; }

function damageCar(c, amount) {
    if (!c || c.wreck || c.col.truck) return;
    if (c.hp === undefined) c.hp = carMaxHp(c);
    c.hp -= amount * (1 - Math.min(0.8, (c.armor || 0)));
    damagedCars.add(c);
    if (c.hp <= 0 && !c.burnT) {
        c.hp = 0;
        c.burnT = 4.5;
        if (c === vehicle) toast("🔥 ¡Tu auto se está incendiando! ¡Bájate rápido (F)!", 3);
    }
}

function carExplode(c) {
    if (c.wreck) return;
    c.wreck = true;
    c.burnT = 0;
    c.speed = 0;
    c.mode = "wreck";
    const pos = v3(c.x, 0.9, c.z);
    if (!burntMat) burntMat = new THREE.MeshStandardMaterial({ color: 0x1d1b1a, roughness: 0.95, metalness: 0.2 });
    c.mesh.traverse((m) => { if (m.isMesh && m.material !== burntMat) m.material = burntMat; });
    c.siren = null;
    for (const list of [traffic, policeCars]) {
        const i = list.indexOf(c);
        if (i >= 0) list.splice(i, 1);
    }
    if (c.crew) for (const n of c.crew) if (n.alive && !c.deployed) killNpc(n, false);
    if (personalCar === c) personalCar = null;
    if (vehicle === c) {
        removeInterior();
        c.col.on = true;
        vehicle = null;
        player.position.set(c.x + Math.cos(c.heading) * -(c.hw + 1.2), 0, c.z + Math.sin(c.heading) * (c.hw + 1.2));
    }
    setCarMoving(c, false);
    c.wreckT = 0;
    explode(pos, 9, true);
    for (let i = 0; i < 4; i++) smokePuff(v3(c.x + rnd(-1, 1), 1.5, c.z + rnd(-1, 1)), 0x222222, 3, 3, 2);
}

let carFxT = 0;
let flameTexC = null;
function flamePuff(p) {
    if (!flameTexC) {
        const cv = document.createElement("canvas"); cv.width = cv.height = 64;
        const g = cv.getContext("2d");
        const gr = g.createRadialGradient(32, 36, 2, 32, 32, 30);
        gr.addColorStop(0, "rgba(255,250,200,1)"); gr.addColorStop(0.35, "rgba(255,170,40,0.9)");
        gr.addColorStop(0.7, "rgba(230,70,10,0.5)"); gr.addColorStop(1, "rgba(120,20,0,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        flameTexC = new THREE.CanvasTexture(cv);
    }
    const mt = new THREE.SpriteMaterial({ map: flameTexC, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(mt);
    s.position.copy(p);
    const size = 0.9 + Math.random() * 0.7;
    s.scale.setScalar(size);
    scene.add(s);
    effects.push({
        obj: s, t: 0, life: 0.45 + Math.random() * 0.3,
        update: (e, dt) => {
            const k = e.t / e.life;
            e.obj.position.y += 2.4 * dt;
            e.obj.scale.set(size * (1 - k * 0.5), size * (1 + k * 0.6), 1);
            mt.opacity = 1 - k;
        },
        dispose: () => mt.dispose()
    });
}

function updateCarDamage(dt) {
    carFxT -= dt;
    const fx = carFxT <= 0;
    if (fx) carFxT = 0.12;
    for (const c of damagedCars) {
        if (!cars.includes(c)) { damagedCars.delete(c); continue; }
        if (c.wreck) {
            c.wreckT += dt;
            if (fx && c.wreckT < 40 && Math.random() < 0.6) smokePuff(v3(c.x + rnd(-1, 1), 1.4, c.z + rnd(-1, 1)), 0x222222, 2.2, 3.5, 2);
            if (fx && c.wreckT < 12 && Math.random() < 0.7) flamePuff(v3(c.x + rnd(-1.2, 1.2), 0.9, c.z + rnd(-1.5, 1.5)));
            if (c.wreckT > 90 && Math.hypot(c.x - player.position.x, c.z - player.position.z) > 80) { removeCar(c); damagedCars.delete(c); }
            continue;
        }
        const k = 1 - c.hp / carMaxHp(c);
        const ex = c.x - Math.sin(c.heading) * (c.hl - 0.6), ez = c.z - Math.cos(c.heading) * (c.hl - 0.6);
        if (fx && k > 0.4 && Math.random() < k + 0.2) smokePuff(v3(ex + rnd(-0.3, 0.3), 1.4, ez + rnd(-0.3, 0.3)), k > 0.75 ? 0x2b2b2b : 0x8a8a8a, 1.4 + k, 2.4, 2.2);
        if (c.burnT > 0) {
            c.burnT -= dt;
            if (fx) {
                burst(v3(ex + rnd(-0.4, 0.4), 1.3, ez + rnd(-0.4, 0.4)), Math.random() < 0.5 ? 0xff7a1a : 0xffc23a, 6, 2.5, 0.16, 0.4, -0.3);
                for (let i = 0; i < 2; i++) flamePuff(v3(ex + rnd(-0.6, 0.6), 1.2, ez + rnd(-0.6, 0.6)));
                smokePuff(v3(ex, 2, ez), 0x1e1e1e, 2, 3, 2.6);
                fxLight.position.set(ex, 2, ez);
                fxLight.intensity = Math.max(fxLight.intensity, 10 + Math.random() * 10);
            }
            if (c.burnT <= 0) carExplode(c);
        }
    }
}

// ---------- CÁMARA AL MANEJAR ----------
const _cv1 = new THREE.Vector3(), _cv2 = new THREE.Vector3();
function updateCarCamera(c, dt) {
    if (!camThird && vehicle === c) {
        const s = CAR_KINDS[c.kind].seat;
        const cs = Math.cos(c.heading), sn = Math.sin(c.heading);
        camera.position.set(c.x + s[0] * cs + s[2] * sn, s[1], c.z - s[0] * sn + s[2] * cs);
        viewYaw = c.heading + lookYaw;
        return pitch;
    }
    viewYaw = c.heading + lookYaw;
    const big = c.kind === "swat" || c.kind === "armored" ? 1.4 : 1;
    const dist = (6.8 + Math.min(3, Math.abs(c.speed || 0) * 0.06)) * big;
    const tY = 1.5 * big;
    const camPitch = THREE.MathUtils.clamp(pitch, -0.9, 0.45);
    const elev = 0.22 - camPitch;
    const hd = Math.cos(elev) * dist, hy = Math.sin(elev) * dist;
    const fx = -Math.sin(viewYaw), fz = -Math.cos(viewYaw);
    _cv1.set(c.x, tY, c.z);
    _cv2.set(c.x - fx * hd, tY + hy, c.z - fz * hd);
    // que la cámara no atraviese paredes
    const dx = _cv2.x - _cv1.x, dy = _cv2.y - _cv1.y, dz = _cv2.z - _cv1.z;
    const len = Math.hypot(dx, dy, dz);
    _sv.set(dx / len, dy / len, dz / len);
    const t = wallDistance(_cv1, _sv, len);
    const use = Math.max(1.5, Math.min(len, t - 0.4));
    camera.position.set(_cv1.x + _sv.x * use, Math.max(0.6, _cv1.y + _sv.y * use), _cv1.z + _sv.z * use);
    return camPitch - 0.1;
}

function toggleCarCamera() {
    if (!vehicle) return;
    camThird = !camThird;
    if (camThird) removeInterior(); else buildInterior(vehicle);
    toast(camThird ? "Cámara en tercera persona (V para cambiar)" : "Cámara dentro del auto (V para cambiar)", 2);
}

// ---------- PASAJERO EN EL AUTO DE UN AMIGO ----------
function nearestRemoteCar() {
    let best = null, bd = 4.5;
    for (const r of remotes.values()) {
        if (!r.car || !r.s || !r.s.veh) continue;
        const d = Math.hypot(r.x - player.position.x, r.z - player.position.z);
        if (d < bd) { bd = d; best = r; }
    }
    return best;
}

function joinRide(r) {
    const taken = new Set([0]);
    for (const q of remotes.values()) if (q.s && q.s.ride && q.s.ride.id === r.id) taken.add(q.s.ride.seat);
    const seat = [1, 2, 3].find((s) => !taken.has(s));
    if (seat === undefined) { toast("El auto de " + r.name + " está lleno", 2.5); return; }
    const k = r.s.veh.k;
    ride = { id: r.id, seat, name: r.name, car: { x: r.x, z: r.z, heading: r.car.rotation.y, speed: 0, kind: k, hw: CAR_KINDS[k].hw, hl: CAR_KINDS[k].hl, armor: 0 } };
    equipped = null;
    reloading = null;
    lookYaw = wrapAngle(yaw - ride.car.heading);
    toast("🚗 Vas de pasajero con " + r.name + " · Saca tu arma (1, 2, 3 o 5) para disparar · F para bajarte", 4.5);
}

function leaveRide(msg) {
    if (!ride) return;
    const c = ride.car;
    const side = SEATS[ride.seat][0] < 0 ? -1 : 1;
    const lx = side * (c.hw + 1.2);
    let x = c.x + lx * Math.cos(c.heading), z = c.z - lx * Math.sin(c.heading);
    if (collides(x, z, 0)) { x = c.x - lx * Math.cos(c.heading); z = c.z + lx * Math.sin(c.heading); }
    player.position.set(x, 0, z);
    yaw = c.heading + lookYaw;
    ride = null;
    if (msg) toast(msg, 2.5);
}

function updateRide(dt) {
    if (!ride) return;
    const r = remotes.get(ride.id);
    if (!r || !r.s || !r.s.veh || !r.car) { leaveRide("El conductor se bajó del auto"); return; }
    const c = ride.car;
    const ox = c.x, oz = c.z;
    c.x = r.x; c.z = r.z;
    c.heading = r.car.rotation.y;
    c.speed += (Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, 0.001) - c.speed) * Math.min(1, dt * 4);
    const [lx, lz] = SEATS[ride.seat];
    player.position.set(c.x + lx * Math.cos(c.heading) + lz * Math.sin(c.heading), 0, c.z - lx * Math.sin(c.heading) + lz * Math.cos(c.heading));
    velocityY = 0;
    playerMoving = false;
    if (elapsed - lastMouseT > 1.5 && c.speed > 4) lookYaw = wrapAngle(lookYaw) * Math.exp(-2 * dt);
}

// Pone a un jugador sentado en un asiento de un auto
function seatRemote(r, carX, carZ, heading, seat) {
    const [lx, lz] = SEATS[seat] || SEATS[1];
    const x = carX + lx * Math.cos(heading) + lz * Math.sin(heading);
    const z = carZ - lx * Math.sin(heading) + lz * Math.cos(heading);
    r.h.root.visible = true;
    r.h.root.position.set(x, 0.12, z);
    r.h.root.rotation.set(0, heading, 0);
    r.tag.visible = true;
    r.x = x; r.z = z;
    poseHuman(r.h, { sit: 1, aim: r.s.eq && r.s.eq !== "grenade" ? 1 : 0, twoHand: true, t: elapsed });
}

// =====================================================================
// INTERFAZ (HUD), RADAR Y MAPA
// =====================================================================
function makeBar(parent, label, color) {
    const wrap = el("div", "margin-top:6px;", parent);
    const lab = el("div", "font-size:12px;font-weight:bold;text-shadow:0 1px 2px #000;", wrap, label);
    const back = el("div", "height:12px;background:rgba(0,0,0,.55);border-radius:6px;overflow:hidden;border:1px solid rgba(255,255,255,.3);", wrap);
    const fill = el("div", "height:100%;width:100%;background:" + color + ";", back);
    return { lab, fill };
}

function createHud() {
    const root = el("div", "position:fixed;inset:0;pointer-events:none;z-index:1000;font-family:Arial,Helvetica,sans-serif;color:#fff;user-select:none;", document.body);
    hud.root = root;
    hud.flash = el("div", "position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 45%,rgba(200,0,0,.85) 100%);opacity:0;", root);
    hud.cross = el("div", "position:absolute;left:50%;top:50%;width:0;height:0;", root);
    hud.crossBars = [];
    for (let i = 0; i < 4; i++) {
        const v = i < 2;
        hud.crossBars.push(el("div", "position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.6);" + (v ? "width:2px;height:8px;" : "width:8px;height:2px;"), hud.cross));
    }
    hud.crossDot = el("div", "position:absolute;left:-1.5px;top:-1.5px;width:3px;height:3px;border-radius:50%;background:#fff;", hud.cross);

    const tr = el("div", "position:absolute;right:18px;top:14px;text-align:right;text-shadow:0 2px 4px #000;", root);
    hud.money = el("div", "font-weight:bold;font-size:22px;", tr);
    hud.stars = el("div", "font-size:30px;letter-spacing:2px;margin-top:2px;", tr);
    hud.alarm = el("div", "font-size:16px;font-weight:bold;color:#ffd23f;margin-top:2px;", tr);

    hud.empire = el("div", "font-size:14px;font-weight:bold;color:#ffd23f;margin-top:2px;", tr);
    hud.room = el("div", "font-size:14px;color:#8ecbff;margin-top:2px;", tr);
    hud.obj = el("div", "position:absolute;left:14px;top:64px;max-width:min(460px,60vw);background:rgba(0,0,0,.6);border-left:4px solid #ffd23f;padding:8px 12px;border-radius:6px;font-size:16px;font-weight:bold;display:none;text-shadow:0 1px 2px #000;", root);
    hud.scope = el("div", "position:absolute;inset:0;display:none;background:radial-gradient(circle at center,rgba(0,0,0,0) 0,rgba(0,0,0,0) 32vh,rgba(0,0,0,1) 33vh);", root);
    el("div", "position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:rgba(0,0,0,.85);", hud.scope);
    el("div", "position:absolute;top:50%;left:0;right:0;height:2px;margin-top:-1px;background:rgba(0,0,0,.85);", hud.scope);
    el("div", "position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#ff2020;", hud.scope);
    hud.hack = el("div", "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,90vw);background:rgba(10,20,14,.96);border:2px solid #39ff88;border-radius:12px;padding:18px;display:none;color:#39ff88;font-family:monospace;", root);
    el("div", "font-size:22px;font-weight:bold;", hud.hack, "> HACKEANDO SEGURIDAD_");
    el("div", "margin:6px 0 12px;", hud.hack, "Pulsa ESPACIO cuando la línea esté en la zona verde (3 aciertos)");
    const hackBar = el("div", "position:relative;height:34px;background:#0b1a10;border:1px solid #39ff88;", hud.hack);
    hud.hackZone = el("div", "position:absolute;top:0;bottom:0;background:rgba(57,255,136,.45);", hackBar);
    hud.hackCursor = el("div", "position:absolute;top:-4px;bottom:-4px;width:4px;margin-left:-2px;background:#fff;", hackBar);
    hud.hackInfo = el("div", "margin-top:10px;", hud.hack);
    hud.board = el("div", "position:absolute;left:50%;top:12%;transform:translateX(-50%);width:min(520px,92vw);background:rgba(15,17,22,.92);border:2px solid #8ecbff;border-radius:12px;padding:14px;display:none;", root);
    hud.help = el("div", "position:absolute;left:14px;top:12px;font-size:12px;line-height:1.6;opacity:.85;text-shadow:0 1px 3px #000;white-space:pre-line;transition:opacity 1s;", root,
        "WASD mover · Shift correr · Espacio saltar · Clic disparar · Clic der. apuntar · 1-6 armas · Q guardar · R recargar\nH curar · E usar · F auto · V cámara del auto · M mapa · P teléfono · Tab banda · G gráficos");

    // radar
    hud.radar = el("canvas", "position:absolute;left:18px;bottom:62px;width:200px;height:200px;border-radius:50%;box-shadow:0 0 0 3px rgba(0,0,0,.7),0 4px 12px rgba(0,0,0,.5);", root);
    hud.radar.width = 200;
    hud.radar.height = 200;
    hud.radarCtx = hud.radar.getContext("2d");

    const stats = el("div", "position:absolute;left:18px;bottom:12px;width:200px;", root);
    hud.hp = makeBar(stats, "SALUD", "#d94141");
    hud.ar = makeBar(stats, "ARMADURA", "#4a90e2");

    const wbox = el("div", "position:absolute;right:20px;bottom:18px;text-align:right;text-shadow:0 2px 4px #000;", root);
    hud.weapon = el("div", "font-size:26px;font-weight:bold;", wbox);
    hud.items = el("div", "font-size:13px;margin-top:4px;opacity:.9;", wbox);

    // aviso de llamada a la policía
    hud.call = el("div", "position:absolute;left:50%;top:9%;transform:translateX(-50%);background:rgba(170,0,0,.85);border:2px solid #fff;padding:10px 18px;border-radius:12px;text-align:center;display:none;", root);
    el("div", "font-size:20px;font-weight:bold;", hud.call, "📞 ¡ESTÁN LLAMANDO A LA POLICÍA!");
    el("div", "font-size:13px;margin:4px 0 6px;", hud.call, "Apunta a la persona marcada con ! para que cuelgue");
    const cb = el("div", "height:10px;background:rgba(0,0,0,.5);border-radius:5px;overflow:hidden;", hud.call);
    hud.callFill = el("div", "height:100%;width:0%;background:#fff;", cb);

    hud.prompt = el("div", "position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:rgba(0,0,0,.65);padding:10px 18px;border-radius:10px;font-size:18px;font-weight:bold;opacity:0;transition:opacity .15s;text-align:center;max-width:80vw;", root);
    hud.toast = el("div", "position:absolute;left:50%;top:22%;transform:translateX(-50%);background:rgba(0,0,0,.7);padding:10px 20px;border-radius:10px;font-size:20px;font-weight:bold;opacity:0;transition:opacity .25s;text-align:center;max-width:80vw;", root);

    hud.hold = el("div", "position:absolute;left:50%;bottom:30%;transform:translateX(-50%);width:360px;display:none;text-align:center;", root);
    hud.holdLabel = el("div", "font-weight:bold;margin-bottom:4px;text-shadow:0 1px 3px #000;", hud.hold);
    const hb = el("div", "height:16px;background:rgba(0,0,0,.6);border:2px solid #fff;border-radius:8px;overflow:hidden;", hud.hold);
    hud.holdFill = el("div", "height:100%;width:0%;background:#e5c44d;", hb);

    hud.hint = el("div", "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.75);padding:16px 26px;border-radius:12px;font-size:20px;display:none;", root, "Haz clic para volver al juego");

    hud.death = el("div", "position:absolute;inset:0;background:rgba(120,0,0,.6);display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;", root);
    el("div", "font-size:56px;font-weight:bold;text-shadow:0 3px 8px #000;", hud.death, "TE DERROTARON");
    hud.deathText = el("div", "font-size:20px;margin-top:12px;max-width:80vw;", hud.death);

    hud.panel = el("div", "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(600px,94vw);max-height:84vh;overflow:auto;background:rgba(18,20,26,.97);border:2px solid #e5c44d;border-radius:14px;padding:18px;display:none;pointer-events:auto;", root);

    // mapa grande (tecla M)
    hud.mapWrap = el("div", "position:absolute;inset:0;background:rgba(0,0,0,.82);display:none;align-items:center;justify-content:center;gap:24px;", root);
    hud.map = el("canvas", "border:3px solid #fff;border-radius:8px;", hud.mapWrap);
    const legend = el("div", "background:rgba(20,22,28,.95);padding:16px 18px;border-radius:10px;font-size:15px;line-height:2;min-width:190px;", hud.mapWrap);
    el("div", "font-size:20px;font-weight:bold;margin-bottom:6px;", legend, "MAPA (M para cerrar)");
    for (const type in ICON_STYLE) {
        const row = el("div", "display:flex;align-items:center;gap:10px;", legend);
        el("span", "display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;font-size:11px;font-weight:bold;border:2px solid #fff;background:" + ICON_STYLE[type][1] + ";", row, ICON_STYLE[type][0]);
        el("span", "", row, ICON_NAMES[type]);
    }
    const row = el("div", "display:flex;align-items:center;gap:10px;", legend);
    el("span", "display:inline-block;width:14px;height:14px;border-radius:50%;background:#3b7bff;margin:0 5px;", row);
    el("span", "", row, "Policía");
    el("div", "font-size:12px;opacity:.7;margin-top:8px;line-height:1.4;", legend, "Grises: lugares robados hace poco.\nDorados: propiedades de tu banda.\nAzul claro: tus amigos.");
}

function toast(msg, sec) {
    if (!hud.toast) return;
    hud.toast.textContent = msg;
    hud.toast.style.opacity = 1;
    toastT = sec || 2.5;
}

function updateHud(dt) {
    setText(hud.money, "Efectivo " + fmt(cash) + "   ·   Banco " + fmt(bank));
    hud.hp.fill.style.width = Math.max(0, health) + "%";
    setText(hud.hp.lab, "SALUD " + Math.max(0, Math.ceil(health)));
    hud.ar.fill.style.width = armor + "%";
    setText(hud.ar.lab, "ARMADURA " + Math.ceil(armor));

    // estrellas de búsqueda
    if (wanted > 0) {
        const hidden = copsActive && elapsed - lastSeenAt > 2.5;
        const blink = hidden && Math.floor(elapsed * 3) % 2 === 0;
        setText(hud.stars, "★".repeat(wanted) + "☆".repeat(5 - wanted));
        hud.stars.style.color = blink ? "rgba(255,255,255,.35)" : "#ffd23f";
        if (!copsActive && dispatchAt >= 0) {
            const s = Math.max(0, Math.ceil(dispatchAt - elapsed));
            setText(hud.alarm, "🚨 La policía llegará en 0:" + String(s).padStart(2, "0"));
        } else if (hidden) {
            setText(hud.alarm, "La policía te está buscando… ¡escóndete!");
        } else {
            setText(hud.alarm, "¡Te persiguen!");
        }
    } else {
        setText(hud.stars, "");
        setText(hud.alarm, "");
    }

    setText(hud.empire, "👑 " + empireLevel());
    setText(hud.room, netOn ? "Sala " + roomCode + " · " + (remotes.size + 1) + " en la banda" : "");
    if (mission && mission.text) {
        const t = mission.target;
        const dd = t ? Math.round(Math.hypot(t.x - player.position.x, t.z - player.position.z)) : 0;
        hud.obj.style.display = "block";
        setText(hud.obj, "🎯 " + mission.text + (t && dd > 6 ? "  (" + dd + " m)" : ""));
    } else if (waypoint) {
        hud.obj.style.display = "block";
        setText(hud.obj, "📍 " + waypoint.label + "  (" + Math.round(Math.hypot(waypoint.x - player.position.x, waypoint.z - player.position.z)) + " m)");
    } else hud.obj.style.display = "none";
    hud.scope.style.display = equipped === "sniper" && adsT > 0.85 && !vehicle ? "block" : "none";
    let line = "Arma guardada";
    if (vehicle) {
        const hp = Math.max(0, Math.round((vehicle.hp === undefined ? 1 : vehicle.hp / carMaxHp(vehicle)) * 100));
        line = "🚗 " + Math.round(Math.abs(vehicle.speed) * 3.6) + " km/h · Auto " + hp + "%" + (equipped ? " · " + WEAPONS[equipped].name + " " + inv.mag[equipped] + "/" + inv.reserve[equipped] : "");
    } else if (ride) line = "🚗 Pasajero de " + ride.name + (equipped ? " · " + WEAPONS[equipped].name + " " + inv.mag[equipped] + "/" + inv.reserve[equipped] : "");
    else if (equipped === "grenade") line = "Granada x" + inv.grenades;
    else if (equipped) {
        const w = WEAPONS[equipped];
        line = reloading ? w.name + " · recargando…" : w.name + "  " + inv.mag[equipped] + " / " + inv.reserve[equipped];
    }
    setText(hud.weapon, line);
    setText(hud.items, "Granadas (4): " + inv.grenades + "   ·   Botiquines (H): " + inv.medkits + "   ·   Cargas explosivas: " + inv.bombs);

    hud.call.style.display = callProgress > 0 ? "block" : "none";
    if (callProgress > 0) hud.callFill.style.width = Math.min(100, callProgress * 100) + "%";

    if (elapsed - holdUI.t < 0.15) {
        hud.hold.style.display = "block";
        setText(hud.holdLabel, holdUI.label);
        hud.holdFill.style.width = (holdUI.p * 100) + "%";
    } else {
        hud.hold.style.display = "none";
    }

    if (toastT > 0) {
        toastT -= dt;
        if (toastT <= 0) hud.toast.style.opacity = 0;
    }
    if (helpHideAt && elapsed > helpHideAt) { hud.help.style.opacity = 0.35; helpHideAt = 0; }
    flashT = Math.max(0, flashT - dt * 1.2);
    hud.flash.style.opacity = flashT;
    hud.cross.style.display = ((inCar() && !equipped) || adsT > 0.6) ? "none" : "block";
    const gap = 5 + crossSpread * 14 + (playerMoving ? 6 : 0) + (equipped ? 0 : 3);
    const ccol = hitT > 0 ? hitColor : "#fff";
    if (hitT > 0) hitT -= dt;
    const pos = [[-1, -gap - 8], [-1, gap], [-gap - 8, -1], [gap, -1]];
    hud.crossBars.forEach((bar, i) => {
        bar.style.left = pos[i][0] + "px";
        bar.style.top = pos[i][1] + "px";
        bar.style.background = ccol;
        bar.style.opacity = equipped && equipped !== "grenade" ? 1 : 0.35;
    });
    hud.crossDot.style.background = ccol;
}

// ---------- RADAR Y MAPA ----------
const MAP_S = 2;   // píxeles por metro en la imagen del mapa

function buildMapCanvas() {
    const N = CITY_HALF * 2 * MAP_S;
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d");
    const X = (v) => (v + CITY_HALF) * MAP_S;
    g.fillStyle = "#3f6b39";
    g.fillRect(0, 0, N, N);
    for (const bx of BLOCKS) {
        for (const bz of BLOCKS) {
            const kind = SPECIAL_BLOCKS[bx + "," + bz];
            g.fillStyle = kind === "parking" ? "#55585d" : (kind === "park" ? "#5f9a4a" : "#9a9a93");
            g.fillRect(X(bx - 33), X(bz - 33), 66 * MAP_S, 66 * MAP_S);
        }
    }
    g.fillStyle = "#2c2f33";
    for (const r of ROADS) {
        g.fillRect(0, X(r - 7), N, 14 * MAP_S);
        g.fillRect(X(r - 7), 0, 14 * MAP_S, N);
    }
    for (const f of footprints) {
        if (!f.color) continue;
        g.fillStyle = f.color;
        g.fillRect(X(f.minX), X(f.minZ), (f.maxX - f.minX) * MAP_S, (f.maxZ - f.minZ) * MAP_S);
        g.strokeStyle = "rgba(0,0,0,.35)";
        g.lineWidth = 1;
        g.strokeRect(X(f.minX), X(f.minZ), (f.maxX - f.minX) * MAP_S, (f.maxZ - f.minZ) * MAP_S);
    }
    return c;
}

function iconDim(ic) {
    return !!(ic.shop && (ic.shop.left <= 0 || (ic.shop.resetAt && ic.shop.alarmed)));
}

function drawIcon(g, x, y, type, size, dim, label, color) {
    const st = ICON_STYLE[type];
    const txt = label || st[0];
    g.beginPath();
    g.arc(x, y, size, 0, Math.PI * 2);
    g.fillStyle = dim ? "#777" : (color || st[1]);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "#fff";
    g.stroke();
    g.fillStyle = "#fff";
    g.font = "bold " + Math.round(size * (txt.length > 1 ? 0.85 : 1.1)) + "px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(txt, x, y + 1);
}
function iconLook(ic) {
    if (ic.prop) return [ic.prop.short, owns(ic.prop.id) ? "#d4af37" : "#5f7384"];
    return [undefined, undefined];
}

function drawRadar() {
    const g = hud.radarCtx;
    if (!g || !mapCanvas) return;
    const R = 100;
    const scale = vehicle ? 0.9 : 1.5;   // píxeles por metro
    const px = player.position.x, pz = player.position.z;
    const cs = Math.cos(viewYaw), sn = Math.sin(viewYaw);
    g.save();
    g.clearRect(0, 0, 200, 200);
    g.beginPath();
    g.arc(R, R, R, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = "#2e4f2a";
    g.fillRect(0, 0, 200, 200);
    g.save();
    g.translate(R, R);
    g.rotate(viewYaw);
    g.scale(scale / MAP_S, scale / MAP_S);
    g.translate(-(px + CITY_HALF) * MAP_S, -(pz + CITY_HALF) * MAP_S);
    g.drawImage(mapCanvas, 0, 0);
    g.restore();

    const toRadar = (x, z) => {
        const rx = (x - px) * scale, rz = (z - pz) * scale;
        return [R + rx * cs - rz * sn, R + rx * sn + rz * cs];
    };
    // búsqueda: círculo donde la policía cree que estás
    if (wanted > 0 && copsActive && elapsed - lastSeenAt > 2.5) {
        const [lx, ly] = toRadar(lastKnown.x, lastKnown.z);
        g.beginPath();
        g.arc(lx, ly, 40 * scale, 0, Math.PI * 2);
        g.fillStyle = "rgba(60,120,255,.18)";
        g.fill();
    }
    // lugares importantes (se quedan en el borde si están lejos)
    // los lugares solo aparecen cuando te acercas (los de tu banda, un poco antes)
    for (const ic of mapIcons) {
        const [ix, iy] = toRadar(ic.x, ic.z);
        const dd = Math.hypot(ix - R, iy - R);
        if (dd > R - 9) continue;
        const fade = Math.min(1, (R - 9 - dd) / 14);
        g.globalAlpha = fade;
        const [lb, cl] = iconLook(ic);
        drawIcon(g, ix, iy, ic.type, 8, iconDim(ic), lb, cl);
        g.globalAlpha = 1;
    }
    // amigos, tu auto, objetivo y enemigos marcados
    for (const r of remotes.values()) {
        const [ix, iy] = toRadar(r.x, r.z);
        if (Math.hypot(ix - R, iy - R) > R - 6) continue;
        g.fillStyle = "#3bd5ff";
        g.beginPath(); g.moveTo(ix, iy - 6); g.lineTo(ix + 5, iy); g.lineTo(ix, iy + 6); g.lineTo(ix - 5, iy); g.fill();
    }
    if (personalCar && cars.includes(personalCar) && personalCar !== vehicle) {
        let [ix, iy] = toRadar(personalCar.x, personalCar.z);
        const dd = Math.hypot(ix - R, iy - R);
        if (dd > R - 10) { ix = R + (ix - R) / dd * (R - 10); iy = R + (iy - R) / dd * (R - 10); }
        drawIcon(g, ix, iy, "prop", 7, false, "🚗", "#2e7d32");
    }
    const tgt = (mission && mission.target) || waypoint;
    if (tgt) {
        let [ix, iy] = toRadar(tgt.x, tgt.z);
        const dd = Math.hypot(ix - R, iy - R);
        if (dd > R - 10) { ix = R + (ix - R) / dd * (R - 10); iy = R + (iy - R) / dd * (R - 10); }
        drawIcon(g, ix, iy, "mission", 9, false);
    }
    for (const n of npcs) {
        if (!n.alive || !n.marked) continue;
        const [ix, iy] = toRadar(n.group.position.x, n.group.position.z);
        if (Math.hypot(ix - R, iy - R) > R - 6) continue;
        g.fillStyle = "#ff3030";
        g.beginPath(); g.moveTo(ix, iy - 5); g.lineTo(ix + 4, iy + 4); g.lineTo(ix - 4, iy + 4); g.fill();
    }
    if (heli) {
        const [ix, iy] = toRadar(heli.x, heli.z);
        if (Math.hypot(ix - R, iy - R) < R - 6) { g.fillStyle = "#ff3b3b"; g.font = "bold 14px Arial"; g.fillText("✚", ix, iy); }
    }
    // policías y patrullas
    const flash = Math.floor(elapsed * 5) % 2 === 0;
    for (const n of npcs) {
        if (!n.alive || !(LAW[n.kind] || (n.kind === "guard" && armedGun()))) continue;
        const [ix, iy] = toRadar(n.group.position.x, n.group.position.z);
        g.beginPath();
        g.arc(ix, iy, 3.5, 0, Math.PI * 2);
        g.fillStyle = n.kind === "guard" ? "#ff5050" : (flash ? "#3b7bff" : "#ff3b3b");
        g.fill();
    }
    for (const c of policeCars) {
        const [ix, iy] = toRadar(c.x, c.z);
        g.fillStyle = flash ? "#ff3b3b" : "#3b7bff";
        g.fillRect(ix - 4, iy - 4, 8, 8);
    }
    for (const n of npcs) {
        if (n.callT > 0 && n.alive) {
            const [ix, iy] = toRadar(n.group.position.x, n.group.position.z);
            g.fillStyle = "#ff2020";
            g.font = "bold 16px Arial";
            g.textAlign = "center";
            g.fillText("!", ix, iy);
        }
    }
    // jugador (siempre apuntando hacia arriba)
    g.beginPath();
    g.moveTo(R, R - 9);
    g.lineTo(R + 6, R + 6);
    g.lineTo(R, R + 3);
    g.lineTo(R - 6, R + 6);
    g.closePath();
    g.fillStyle = "#fff";
    g.fill();
    g.strokeStyle = "#000";
    g.lineWidth = 1.5;
    g.stroke();
    // norte
    g.fillStyle = "#fff";
    g.font = "bold 14px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("N", R + sn * (R - 12), R - cs * (R - 12));
    g.restore();
}

function drawBigMap() {
    const c = hud.map;
    const S = Math.floor(Math.min(window.innerWidth - 300, window.innerHeight) * 0.9);
    if (c.width !== S) { c.width = S; c.height = S; c.style.width = S + "px"; c.style.height = S + "px"; }
    const g = c.getContext("2d");
    const k = S / (CITY_HALF * 2);
    const X = (v) => (v + CITY_HALF) * k;
    g.drawImage(mapCanvas, 0, 0, S, S);
    for (const ic of mapIcons) { const [lb, cl] = iconLook(ic); drawIcon(g, X(ic.x), X(ic.z), ic.type, Math.max(9, S / 90), iconDim(ic), lb, cl); }
    for (const r of remotes.values()) { g.fillStyle = "#3bd5ff"; g.beginPath(); g.arc(X(r.x), X(r.z), 5, 0, Math.PI * 2); g.fill(); g.fillStyle = "#fff"; g.font = "bold 12px Arial"; g.fillText(r.name || "", X(r.x), X(r.z) - 10); }
    const tgt = (mission && mission.target) || waypoint;
    if (tgt) drawIcon(g, X(tgt.x), X(tgt.z), "mission", 11, false);
    if (personalCar && cars.includes(personalCar)) drawIcon(g, X(personalCar.x), X(personalCar.z), "prop", 9, false, "🚗", "#2e7d32");
    for (const n of npcs) {
        if (!n.alive || !LAW[n.kind]) continue;
        g.beginPath();
        g.arc(X(n.group.position.x), X(n.group.position.z), 3, 0, Math.PI * 2);
        g.fillStyle = "#3b7bff";
        g.fill();
    }
    for (const pc of policeCars) {
        g.fillStyle = "#3b7bff";
        g.fillRect(X(pc.x) - 4, X(pc.z) - 4, 8, 8);
    }
    // tú
    const px = X(player.position.x), pz = X(player.position.z);
    g.save();
    g.translate(px, pz);
    g.rotate(-viewYaw);
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(8, 8);
    g.lineTo(0, 4);
    g.lineTo(-8, 8);
    g.closePath();
    g.fillStyle = "#ffeb3b";
    g.fill();
    g.strokeStyle = "#000";
    g.lineWidth = 2;
    g.stroke();
    g.restore();
}

function toggleMap() {
    mapOpen = !mapOpen;
    hud.mapWrap.style.display = mapOpen ? "flex" : "none";
    if (mapOpen) {
        mouseDown = false;
        zooming = false;
        for (const key in keys) keys[key] = false;
        drawBigMap();
    }
}

// ---------- ARMERÍA ----------
const SHOP_ITEMS = [
    { name: "Subfusil", desc: "Automático, dispara muy rápido. Incluye 30 + 90 balas.", price: 1500,
      state: () => inv.owned.smg ? "Ya lo tienes" : null,
      buy: () => { inv.owned.smg = true; inv.mag.smg = 30; inv.reserve.smg = 90; } },
    { name: "Rifle de asalto", desc: "Potente y de largo alcance, con mira (clic derecho). 30 + 90 balas.", price: 3500,
      state: () => inv.owned.rifle ? "Ya lo tienes" : null,
      buy: () => { inv.owned.rifle = true; inv.mag.rifle = 30; inv.reserve.rifle = 90; } },
    { name: "Escopeta", desc: "Devastadora de cerca. 6 + 24 cartuchos. (tecla 5)", price: 4000,
      state: () => inv.owned.shotgun ? "Ya la tienes" : null,
      buy: () => { inv.owned.shotgun = true; inv.mag.shotgun = 6; inv.reserve.shotgun = 24; } },
    { name: "Rifle de francotirador", desc: "Mira telescópica 4.5x, mata de un tiro. 5 + 15 balas. (tecla 6)", price: 9000,
      state: () => inv.owned.sniper ? "Ya lo tienes" : null,
      buy: () => { inv.owned.sniper = true; inv.mag.sniper = 5; inv.reserve.sniper = 15; } },
    { name: "Cartuchos de escopeta (+24)", desc: "Necesitas la escopeta.", price: 300,
      state: () => !inv.owned.shotgun ? "Necesitas la escopeta" : (inv.reserve.shotgun >= 96 ? "Lleno" : null),
      buy: () => { inv.reserve.shotgun = Math.min(96, inv.reserve.shotgun + 24); } },
    { name: "Balas de francotirador (+10)", desc: "Necesitas el rifle de francotirador.", price: 500,
      state: () => !inv.owned.sniper ? "Necesitas el francotirador" : (inv.reserve.sniper >= 50 ? "Lleno" : null),
      buy: () => { inv.reserve.sniper = Math.min(50, inv.reserve.sniper + 10); } },
    { name: "Munición de pistola (+36)", desc: "Para tu pistola inicial.", price: 150,
      state: () => inv.reserve.pistol >= 200 ? "Lleno" : null,
      buy: () => { inv.reserve.pistol = Math.min(200, inv.reserve.pistol + 36); } },
    { name: "Munición de subfusil (+60)", desc: "Necesitas tener el subfusil.", price: 250,
      state: () => !inv.owned.smg ? "Necesitas el subfusil" : (inv.reserve.smg >= 300 ? "Lleno" : null),
      buy: () => { inv.reserve.smg = Math.min(300, inv.reserve.smg + 60); } },
    { name: "Munición de rifle (+60)", desc: "Necesitas tener el rifle.", price: 350,
      state: () => !inv.owned.rifle ? "Necesitas el rifle" : (inv.reserve.rifle >= 300 ? "Lleno" : null),
      buy: () => { inv.reserve.rifle = Math.min(300, inv.reserve.rifle + 60); } },
    { name: "Granada", desc: "Explota a los 2 segundos. Cuidado con tu propia explosión. (tecla 4)", price: 400,
      state: () => inv.grenades >= 8 ? "Máximo 8" : null,
      buy: () => { inv.grenades++; } },
    { name: "Carga explosiva", desc: "Abre la puerta de la bóveda que está en el sótano del banco. Máximo 2.", price: 2500,
      state: () => inv.bombs >= 2 ? "Máximo 2" : null,
      buy: () => { inv.bombs++; } },
    { name: "Chaleco ligero", desc: "+50 de armadura.", price: 600,
      state: () => armor >= 100 ? "Armadura llena" : null,
      buy: () => { armor = Math.min(100, armor + 50); } },
    { name: "Armadura pesada", desc: "Armadura al 100%.", price: 1200,
      state: () => armor >= 100 ? "Armadura llena" : null,
      buy: () => { armor = 100; } },
    { name: "Botiquín", desc: "Recupera 50 de salud (tecla H).", price: 250,
      state: () => inv.medkits >= 6 ? "Máximo 6" : null,
      buy: () => { inv.medkits++; } }
];

function panelButton(parent, label, enabled, onClick, color) {
    const btn = el("button", "padding:8px 14px;border-radius:8px;border:none;font-weight:bold;cursor:pointer;min-width:110px;", parent, label);
    if (!enabled) {
        btn.disabled = true;
        btn.style.opacity = 0.45;
        btn.style.cursor = "not-allowed";
    } else {
        btn.style.background = color || "#e5c44d";
        btn.addEventListener("click", onClick);
    }
    return btn;
}

function renderShop() {
    const p = hud.panel;
    p.innerHTML = "";
    el("div", "font-size:26px;font-weight:bold;color:#e5c44d;", p, "ARMERÍA");
    el("div", "margin:4px 0 12px;font-size:16px;", p, "Efectivo: " + fmt(cash) + "   (el dinero del banco se retira en un cajero)");
    for (const item of SHOP_ITEMS) {
        const row = el("div", "display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid rgba(255,255,255,.15);", p);
        const info = el("div", "flex:1;", row);
        el("div", "font-weight:bold;font-size:16px;", info, item.name);
        el("div", "font-size:13px;opacity:.75;margin-top:2px;", info, item.desc);
        el("div", "font-weight:bold;min-width:70px;text-align:right;", row, fmt(item.price));
        const blocked = item.state();
        const can = !blocked && cash >= item.price;
        panelButton(row, blocked || (cash < item.price ? "Sin dinero" : "Comprar"), can, () => {
            if (cash < item.price || item.state()) return;
            cash -= item.price;
            item.buy();
            cashSound();
            saveGame();
            renderShop();
        });
    }
    const close = el("button", "margin-top:14px;width:100%;padding:10px;border-radius:8px;border:none;font-weight:bold;font-size:16px;cursor:pointer;background:#555;color:#fff;", p, "Cerrar (Esc)");
    close.addEventListener("click", closePanel);
}

function renderAtm() {
    const p = hud.panel;
    p.innerHTML = "";
    el("div", "font-size:26px;font-weight:bold;color:#8ecbff;", p, "CAJERO AUTOMÁTICO");
    el("div", "margin:8px 0;font-size:17px;line-height:1.7;", p, "Efectivo contigo: " + fmt(cash) + "\nEn el banco (protegido): " + fmt(bank)).style.whiteSpace = "pre-line";
    const busy = wanted > 0;
    if (busy) el("div", "color:#ff8080;font-weight:bold;margin:6px 0;", p, "No puedes usar el cajero mientras la policía te busca. ¡Escapa primero!");
    const row = el("div", "display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;", p);
    panelButton(row, "Depositar todo", !busy && cash > 0, () => { bank += cash; toast("Depositaste " + fmt(cash), 2.5); cash = 0; cashSound(); renderAtm(); }, "#8ecbff");
    panelButton(row, "Retirar $1,000", !busy && bank >= 1000, () => { bank -= 1000; cash += 1000; cashSound(); renderAtm(); }, "#8ecbff");
    panelButton(row, "Retirar todo", !busy && bank > 0, () => { cash += bank; toast("Retiraste " + fmt(bank), 2.5); bank = 0; cashSound(); renderAtm(); }, "#8ecbff");
    const close = el("button", "margin-top:14px;width:100%;padding:10px;border-radius:8px;border:none;font-weight:bold;font-size:16px;cursor:pointer;background:#555;color:#fff;", p, "Cerrar (Esc)");
    close.addEventListener("click", closePanel);
}

function openPanel(render) {
    if (dead) return;
    uiOpen = true;
    mouseDown = false;
    zooming = false;
    document.exitPointerLock();
    hud.prompt.style.opacity = 0;
    hud.panel.style.display = "block";
    render();
}

const openShop = () => openPanel(renderShop);
const openAtm = () => openPanel(renderAtm);

function closePanel() {
    uiOpen = false;
    hud.panel.style.display = "none";
    lockPointer();
}

function updateInteraction() {
    currentInteract = null;
    if (uiOpen || dead) { hud.prompt.style.opacity = 0; return; }
    if (vehicle) {
        setText(hud.prompt, "F: Bajarte del auto");
        hud.prompt.style.opacity = Math.abs(vehicle.speed) < 2 ? 0.8 : 0;
        return;
    }
    if (ride) { hud.prompt.style.opacity = 0; return; }
    if (netOn && nearestRemoteCar()) {
        setText(hud.prompt, "F: Subirte de pasajero con " + nearestRemoteCar().name);
        hud.prompt.style.opacity = 1;
        return;
    }
    let best = null, bd = 1e9, msg = null;
    const pp = player.position;
    for (const it of interactables) {
        if (Math.abs(pp.y - (it.y || 0)) > 2.5) continue;
        const d = Math.hypot(it.pos.x - pp.x, it.pos.z - pp.z);
        if (d < it.r && d < bd) {
            const m = it.prompt();
            if (m) { best = it; bd = d; msg = m; }
        }
    }
    if (best) {
        setText(hud.prompt, msg);
        hud.prompt.style.opacity = 1;
        currentInteract = best;
        return;
    }
    if (Math.abs(pp.y) < 1 && nearestCar()) {
        setText(hud.prompt, "F: Subirte al auto");
        hud.prompt.style.opacity = 1;
        return;
    }
    hud.prompt.style.opacity = 0;
}

// =====================================================================
// JUGADOR
// =====================================================================
function createPlayer() {
    player = new THREE.Group();
    player.position.set(PLAYER_START.x, 0, PLAYER_START.z);
    player.visible = false;   // en primera persona no se ve tu cuerpo
    scene.add(player);
}

function resolveInside() {
    const pos = player.position;
    for (let pass = 0; pass < 2; pass++) {
        forColliders(pos.x - playerRadius, pos.x + playerRadius, pos.z - playerRadius, pos.z + playerRadius, (c) => {
            if (!c.move || pos.y >= c.maxY || pos.y + PLAYER_H <= c.minY) return false;
            const l = pos.x + playerRadius - c.minX;
            const r = c.maxX - (pos.x - playerRadius);
            const u = pos.z + playerRadius - c.minZ;
            const dn = c.maxZ - (pos.z - playerRadius);
            const m = Math.min(l, r, u, dn);
            if (m <= 0) return false;
            if (m === l) pos.x -= l;
            else if (m === r) pos.x += r;
            else if (m === u) pos.z -= u;
            else pos.z += dn;
            return false;
        });
    }
}

function movePlayer(delta) {
    const forward = v3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = v3(Math.cos(yaw), 0, -Math.sin(yaw));
    const direction = new THREE.Vector3();

    if (keys["w"] || keys["arrowup"]) direction.add(forward);
    if (keys["s"] || keys["arrowdown"]) direction.sub(forward);
    if (keys["d"] || keys["arrowright"]) direction.add(right);
    if (keys["a"] || keys["arrowleft"]) direction.sub(right);

    const pos = player.position;
    playerMoving = direction.lengthSq() > 0;
    if (playerMoving) {
        direction.normalize();
        const speed = keys["shift"] ? runSpeed : walkSpeed;
        const newX = pos.x + direction.x * speed * delta;
        const newZ = pos.z + direction.z * speed * delta;
        if (!collides(newX, pos.z, pos.y)) pos.x = newX;
        if (!collides(pos.x, newZ, pos.y)) pos.z = newZ;
    }

    if (keys[" "] && onGround) {
        velocityY = jumpSpeed;
        onGround = false;
    }
    velocityY -= gravity * delta;
    let ny = pos.y + velocityY * delta;
    const fh = floorHeight(pos.x, pos.z, pos.y);
    if (ny <= fh) {
        ny = fh;
        velocityY = 0;
        onGround = true;
    } else if (onGround && velocityY <= 0 && ny - fh < 0.45) {
        ny = fh;   // pegado al piso al bajar una rampa
        velocityY = 0;
    } else {
        onGround = false;
    }
    pos.y = ny;

    resolveInside();
    pos.x = THREE.MathUtils.clamp(pos.x, -CITY_HALF + 3, CITY_HALF - 3);
    pos.z = THREE.MathUtils.clamp(pos.z, -CITY_HALF + 3, CITY_HALF - 3);
    if (pos.y < BASE_Y - 3) { pos.set(PLAYER_START.x, 0, PLAYER_START.z); velocityY = 0; }
}

function updateCamera(dt) {
    let camPitch = pitch;
    const cc = inCar();
    if (cc) camPitch = updateCarCamera(cc, dt);
    else {
        camera.position.set(player.position.x, player.position.y + 1.95, player.position.z);
        viewYaw = yaw;
    }
    if (shake > 0) {
        camera.position.x += (Math.random() - 0.5) * shake * 0.4;
        camera.position.y += (Math.random() - 0.5) * shake * 0.4;
        shake = Math.max(0, shake - dt * 2);
    }
    recoilPitch *= Math.exp(-dt * 8);
    camera.rotation.order = "YXZ";
    camera.rotation.set(camPitch + recoilPitch, viewYaw, 0);
    if (sun) {
        const cx = Math.round(camera.position.x / 4) * 4, cz = Math.round(camera.position.z / 4) * 4;
        sun.target.position.set(cx, 0, cz);
        sun.position.set(cx + SUN_DIR.x * 150, SUN_DIR.y * 150, cz + SUN_DIR.z * 150);
        sky.position.copy(camera.position);
    }
}

// =====================================================================
// INICIO Y BUCLE PRINCIPAL
// =====================================================================
async function startGame(mode, code) {
    if (gameStarted) return;
    gameStarted = true;
    loadGame();

    menuScreen.hidden = true;
    gameScreen.hidden = false;
    if (oldMoney) oldMoney.style.display = "none";
    initAudio();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd9cba4);
    scene.fog = new THREE.Fog(0xd6c7a0, 70, 360);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 600);
    scene.add(camera);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.autoClear = false;

    initPost();
    createSkyAndLights();
    setQuality(1, true);
    createHud();
    createPlayer();
    createCity();
    applyShadows(scene);
    mapCanvas = buildMapCanvas();
    buildViewModels();
    for (let i = 0; i < 45; i++) spawnPedestrian(true);

    lockPointer();
    updateCamera(0);
    clock.getDelta();
    helpHideAt = 30;
    toast("Pulsa 1 para sacar tu pistola · M mapa · P teléfono (tu imperio) · F para subirte a un auto", 6);
    animate();
    // modo de pruebas (solo si la dirección termina en ?debug)
    if (location.search.includes("debug")) {
        window.__dbg = {
            tp: (x, y, z, yw, pt) => { if (vehicle) exitCar(); player.position.set(x, y, z); velocityY = 0; if (yw !== undefined) yaw = yw; if (pt !== undefined) pitch = pt; },
            car: () => { const c = nearestCar() || cars.find((k) => k.mode === "parked" && !k.wreck); if (c) { player.position.set(c.x + 2.8, 0, c.z); enterCar(c); } return !!vehicle; },
            look: (yw, pt, ly) => { yaw = yw; pitch = pt || 0; if (ly !== undefined) lookYaw = ly; },
            give: () => { cash += 100000; for (const k of ["smg", "rifle", "shotgun", "sniper"]) { inv.owned[k] = true; inv.mag[k] = WEAPONS[k].mag; inv.reserve[k] = 200; } },
            eq: (s) => equipSlot(s),
            alarm: (n) => triggerAlarm(n, 1, "prueba"),
            god: (v) => { godMode = v; },
            hud: (v) => { hud.root.style.display = v ? "block" : "none"; },
            info: () => ({ x: player.position.x, y: player.position.y, z: player.position.z, cars: cars.length, npcs: npcs.length, veh: !!vehicle, wanted }),
            hurtCar: (n) => { if (vehicle) damageCar(vehicle, n); },
            run: (code) => { const r = eval(code); return r === undefined ? null : String(r).slice(0, 2000); },
            lineup: (seed) => {
                if (window.__line) for (const h of window.__line) scene.remove(h.root);
                window.__line = [];
                const styles = [
                    { top: "tank", topColor: 0xf2f2f2, bottomColor: 0x3a5a8c, denim: true, fit: "baggy", skin: 0x7a4b2c, hairStyle: "buzz", facial: "goatee", beard: true },
                    { top: "shirt", topColor: 0x2f6b3a, bottomColor: 0x26344f, denim: true, fit: "baggy", skin: 0x5a3520, hairStyle: "short", hat: { type: "cap", color: 0x222222 }, glasses: true, facial: "mustache", beard: true, chain: true },
                    { top: "flannel", topColor: 0x3a4f8a, bottomColor: 0x8a7a60, denim: false, fit: "baggy", skin: 0xa8714a, hairStyle: "fade", hat: { type: "bandana", color: 0x2a3f8a }, facial: "none", beard: false },
                    { top: "hoodie", topColor: 0x5b3a7a, bottomColor: 0x1e2433, denim: true, fit: "baggy", bottom: "shorts", skin: 0xd9a070, hairStyle: "cornrows", facial: "stubble", beard: true },
                    { top: "tshirt", topColor: 0xd84e4e, bottomColor: 0x4a6a98, denim: true, fit: "normal", female: true, skin: 0xf2bd91, hairStyle: "long", hair: 0x2b1d14 },
                    { top: "jacket", topColor: 0x1b2a4a, inner: 0xf2f2f2, tie: 0x8c1d1d, bottomColor: 0x15161a, denim: false, fit: "normal", skin: 0xffdcb8, hairStyle: "short", glasses: true, facial: "none", beard: false }
                ];
                const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
                styles.forEach((st, i) => {
                    const o = Object.assign(randomOutfit(), { hat: null, glasses: false, chain: false, bottom: "pants", female: false, build: 1, height: 1, hair: 0x1a1a1a, shoe: 0xf0f0f0, sole: 0xf2f2f2 }, st);
                    const h = buildHuman(o);
                    const k = i - (styles.length - 1) / 2;
                    h.root.position.set(player.position.x + fx * 3.2 + rx * k * 0.85, 0, player.position.z + fz * 3.2 + rz * k * 0.85);
                    h.root.rotation.y = yaw;
                    poseHuman(h, { t: 0 });
                    h.mesh.castShadow = true; h.mesh.receiveShadow = true;
                    scene.add(h.root);
                    window.__line.push(h);
                });
                return window.__line.length;
            }
        };
        window.addEventListener("dbgcmd", (e) => {
            let r = null;
            try { const d = JSON.parse(e.detail); r = window.__dbg[d.fn](...(d.args || [])); } catch (err) { r = "error: " + err.message; }
            document.body.dataset.dbg = JSON.stringify(r === undefined ? null : r);
        });
    }
    if (mode === "create" || mode === "join") {
        toast("Conectando con el servidor…", 10);
        const res = await netStart(mode, code);
        if (res.ok) {
            toast(mode === "create" ? "🎉 Sala creada: " + roomCode + " · Pásales este código a tus amigos" : "🎉 Entraste a la sala " + roomCode, 8);
            for (const id in crew.props) if (propMarkers[id]) propMarkers[id].material.color.set(0xd4af37);
        } else {
            toast("No se pudo conectar: " + (res.msg || "error") + ". Sigues jugando solo.", 6);
        }
    }
}

function animate() {
    if (!gameStarted) return;
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    updateHack(dt);
    if (mapOpen && !netOn) {   // el juego se pausa mientras ves el mapa (solo en modo individual)
        drawBigMap();
        renderFrame();
        return;
    }
    // si el juego va lento, bajar los gráficos automáticamente una vez
    if (!autoQualityDone && elapsed > 3) {
        fpsTime += dt;
        fpsFrames++;
        if (fpsTime > 6) {
            autoQualityDone = true;
            if (fpsFrames / fpsTime < 28 && quality > 0) {
                setQuality(quality - 1, true);
                toast("Bajé los gráficos a " + (quality === 1 ? "MEDIOS" : "BAJOS") + " para que corra más fluido (G para cambiar)", 4);
                if (quality > 0) { autoQualityDone = false; fpsTime = 0; fpsFrames = 0; }
            }
        }
    }
    elapsed += dt;
    if (dead && respawnAt && elapsed >= respawnAt) { respawnAt = 0; respawn(); }

    if (vehicle) updatePlayerCar(dt);
    else if (ride) updateRide(dt);
    else if (!uiOpen && !dead) movePlayer(dt);
    else playerMoving = false;

    if (!uiOpen && !dead && !vehicle && keys["e"] && currentInteract && currentInteract.hold) currentInteract.hold(dt);

    updateWeapons(dt);
    updateAiming();
    updateShops(dt);
    updateBomb(dt);
    updateNpcs(dt);
    updateTraffic(dt);
    for (const c of policeCars.slice()) updatePoliceCar(c, dt);
    updateWanted(dt);
    updateGrenades(dt);
    updateEffects(dt);
    maintainPedestrians(dt);
    updateHeli(dt);
    updateCarDamage(dt);
    updateMission(dt);
    updateBeacon();
    netUpdate(dt);
    incomeTick(dt);
    saveT -= dt;
    if (saveT <= 0) { saveT = 15; saveGame(); }
    if (mapOpen) drawBigMap();
    updateInteraction();
    updateCamera(dt);
    updateViewModel(dt);
    updateHud(dt);
    drawRadar();
    cullT -= dt;
    if (cullT <= 0) {
        cullT = 0.4;
        const px = camera.position.x, pz = camera.position.z;
        for (const o of cullables) o.visible = Math.hypot(o.position.x - px, o.position.z - pz) < 300;
        for (const c of cars) c.mesh.visible = c === vehicle || Math.hypot(c.x - px, c.z - pz) < 230;
    }

    renderFrame();
}

function renderFrame() {
    const vm = !!(vmScene && equipped && !vehicle && !dead);
    if (post && quality >= 1) { renderWithPost(vm); return; }
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, camera);
    if (vm) {
        renderer.clearDepth();
        renderer.render(vmScene, vmCamera);
    }
}

// =====================================================================
// CONTROLES
// =====================================================================
function onKeyPress(k) {
    if (!gameStarted) return;
    if (hackGame) { if (k === " ") hackPress(); return; }
    if (k === "p" && !mapOpen && !dead) {
        if (uiOpen) closePanel(); else openPanel(renderPhone);
        return;
    }
    if (k === "tab") { showBoard(true); return; }
    if (k === "m" && !uiOpen && !dead) { toggleMap(); return; }
    if (k === "g") { setQuality((quality + 2) % 3); return; }
    if (mapOpen) { if (k === "escape") toggleMap(); return; }
    if (uiOpen) { if (k === "escape") closePanel(); return; }
    if (dead) return;
    if (k === "f") {
        if (ride) leaveRide();
        else if (vehicle) exitCar();
        else {
            const own = nearestCar(), rc = netOn ? nearestRemoteCar() : null;
            const dOwn = own ? Math.hypot(own.x - player.position.x, own.z - player.position.z) : 1e9;
            const dRem = rc ? Math.hypot(rc.x - player.position.x, rc.z - player.position.z) : 1e9;
            if (rc && dRem < dOwn) joinRide(rc); else enterCar(own);
        }
        return;
    }
    if (k === "v") { toggleCarCamera(); return; }
    if (inCar()) {
        if (SLOT_KEYS[k]) equipSlot(SLOT_KEYS[k]);
        else if (k === "q") holster();
        else if (k === "r") startReload();
        return;
    }
    if (SLOT_KEYS[k]) equipSlot(SLOT_KEYS[k]);
    else if (k === "q") holster();
    else if (k === "r") startReload();
    else if (k === "h") healPlayer();
    else if (k === "e") {
        if (mission) mission.eHit = true;
        if (currentInteract && currentInteract.use) currentInteract.use();
    }
}

window.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Tab") event.preventDefault();
    const k = event.key.toLowerCase();
    if (!event.repeat) onKeyPress(k);
    if (!mapOpen) keys[k] = true;
});

window.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
    if (event.key === "Tab") showBoard(false);
});

window.addEventListener("blur", () => {
    for (const key in keys) keys[key] = false;
    mouseDown = false;
    zooming = false;
});

window.addEventListener("resize", () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    if (vmCamera) { vmCamera.aspect = camera.aspect; vmCamera.updateProjectionMatrix(); }
    renderer.setSize(window.innerWidth, window.innerHeight);
});

canvas.addEventListener("click", () => {
    if (gameStarted && !uiOpen && !dead && !mapOpen) lockPointer();
});

document.addEventListener("pointerlockchange", () => {
    if (!hud.hint) return;
    const locked = document.pointerLockElement === canvas;
    hud.hint.style.display = (gameStarted && !locked && !uiOpen && !dead && !mapOpen) ? "block" : "none";
    if (!locked) { mouseDown = false; zooming = false; }
});

window.addEventListener("mousemove", (event) => {
    if (document.pointerLockElement !== canvas || uiOpen || dead || mapOpen) return;
    const sens = 0.0025 * (camera.fov / 75);
    vmSway.x = THREE.MathUtils.clamp(vmSway.x + event.movementX * 0.00012, -0.04, 0.04);
    vmSway.y = THREE.MathUtils.clamp(vmSway.y + event.movementY * 0.00012, -0.04, 0.04);
    if (inCar()) {
        lookYaw -= event.movementX * sens;
        lastMouseT = elapsed;
        pitch = THREE.MathUtils.clamp(pitch - event.movementY * sens, -0.9, 0.45);
        return;
    }
    yaw -= event.movementX * sens;
    pitch -= event.movementY * sens;
    pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05);
});

window.addEventListener("mousedown", (event) => {
    if (!gameStarted || uiOpen || dead || mapOpen || document.pointerLockElement !== canvas) return;
    if (event.button === 0) {
        if (inCar() && !equipped) return;
        mouseDown = true;
        if (equipped === "grenade") throwGrenade(); else tryShoot();
    } else if (event.button === 2) {
        zooming = true;
    }
});

window.addEventListener("mouseup", (event) => {
    if (event.button === 0) mouseDown = false;
    if (event.button === 2) zooming = false;
});

window.addEventListener("contextmenu", (event) => {
    if (gameStarted) event.preventDefault();
});

function showBoard(on) {
    if (!hud.board) return;
    hud.board.style.display = on ? "block" : "none";
    if (!on) return;
    const b = hud.board;
    b.innerHTML = "";
    el("div", "font-size:20px;font-weight:bold;color:#8ecbff;margin-bottom:8px;", b, netOn ? "BANDA · Sala " + roomCode : "TU IMPERIO");
    const list = [{ name: profile.name + " (tú)", money: cash + bank, emp: empireValue(), w: wanted }];
    for (const r of remotes.values()) if (r.s) list.push({ name: r.name, money: r.s.money || 0, emp: r.s.emp || 0, w: r.s.w || 0 });
    list.sort((a, b2) => b2.money - a.money);
    list.forEach((it, i) => {
        const r = el("div", "display:flex;gap:10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.12);", b);
        el("div", "width:24px;font-weight:bold;", r, (i + 1) + ".");
        el("div", "flex:1;", r, it.name + (it.w ? "  " + "★".repeat(it.w) : ""));
        el("div", "width:120px;text-align:right;", r, fmt(it.money));
    });
    el("div", "margin-top:8px;opacity:.8;font-size:13px;", b, "Banda: " + (crew.name || "Mi banda") + " · Propiedades: " + Object.keys(crew.props || {}).length +
        " · Golpes: " + (crew.heists || 0) + " · Ganado en golpes: " + fmt(crew.earned || 0));
}

// ---------- BOTONES DEL MENÚ ----------
loadGame();
document.getElementById("solo-btn").addEventListener("click", () => startGame("solo"));

document.getElementById("create-room-btn").addEventListener("click", () => startGame("create"));

document.getElementById("join-room-btn").addEventListener("click", () => {
    document.getElementById("room-panel").hidden = false;
});

document.getElementById("join-room-confirm").addEventListener("click", () => {
    const code = (document.getElementById("room-code").value || "").trim().toUpperCase();
    if (code.length < 4) { alert("Escribe el código de la sala que te pasó tu amigo"); return; }
    startGame("join", code);
});

document.getElementById("back-menu-btn").addEventListener("click", () => {
    document.getElementById("room-panel").hidden = true;
});

document.getElementById("customize-btn").addEventListener("click", () => openCustomizeMenu());