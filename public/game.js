import * as THREE from "https://unpkg.com/three@0.180.0/build/three.module.js";

/* =====================================================================
   COSTA NEÓN - game.js (antes Arena Multiplayer)
   Ciudad grande, tiendas con interior, asaltos, policía (SWAT y FBI),
   autos que se pueden manejar, radar, mapa y un banco con bóveda.
   ===================================================================== */

// ---------- ELEMENTOS DE LA PÁGINA ----------
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const canvas = document.getElementById("game-canvas");
const oldMoney = document.getElementById("money-display");

// ---------- CONFIGURACIÓN ----------
const CITY_HALF = 600;                                // la ciudad mide 1200 x 1200 (el barrio está en las orillas)
const ROADS = [];                                     // calles en X y en Z (cada 80 m)
for (let r = -560; r <= 560; r += 80) ROADS.push(r);
const BLOCKS = [];                                    // centros de las manzanas (66 x 66)
for (let b = -520; b <= 520; b += 80) BLOCKS.push(b);
const LANE = 8.7;                                     // banqueta por donde caminan los peatones
const BASE_Y = -6;                                    // piso del sótano del banco
const F2_Y = 7;                                       // segundo piso del banco
const PLAYER_START = { x: 12, z: 10 };
const HOSPITAL_SPAWN = { x: -40, z: 70.5 };
const SPECIAL_BLOCKS = {
    "-120,120": "parking", "200,-120": "parking", "-280,-40": "parking",
    "120,120": "park", "-200,-200": "park", "280,-280": "park", "-360,360": "park",
    "200,120": "cabaret"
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
    "prop": ["★", "#7f8c99"], "mission": ["!", "#ffd23f"], "club18": ["18", "#e91e63"],
    "buyer": ["$$", "#2e7d32"], "trap": ["☠", "#4a3a30"], "house": ["⌂", "#b0784a"], "amigo": ["?", "#9c69c9"], "nest": ["⌖", "#5a7a3a"]
};
const ICON_NAMES = {
    "24h": "Tienda 24H", "super": "Supermercado", "jewel": "Joyería", "bank": "Banco",
    "guns": "Armería", "police": "Policía", "hospital": "Hospital", "atm": "Cajero automático",
    "gas": "Gasolinera", "prop": "Propiedad (dorada si es tuya)", "mission": "Objetivo del golpe", "club18": "Cabaret Flamingo Rosa (+18)", "buyer": "Comprador (vende joyas y mercancía)", "trap": "Casa de la pandilla (mercancía)", "house": "Casa que se puede robar", "amigo": "¿Quién será? (alguien dormido en la calle)", "nest": "Mirador de francotirador"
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
const spinners = [];   // cosas que giran (diamante de la joyería)
const nightMats = [];   // materiales que brillan más de noche: { m, day, night }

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
const nearCullables = [];   // detalles chicos: solo se dibujan de cerca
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

// ---------- AUDIO (todo generado por código: sin archivos de sonido) ----------
// Bus principal con compresor (para que los disparos peguen fuerte sin saturar)
// y una reverberación de calle que da eco a los disparos y explosiones.
let actx = null, audioOut = null, reverbIn = null, noiseBuf = null;

function initAudio() {
    try {
        if (!actx) {
            actx = new (window.AudioContext || window.webkitAudioContext)();
            const comp = actx.createDynamicsCompressor();
            comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5;
            comp.attack.value = 0.002; comp.release.value = 0.22;
            audioOut = actx.createGain();
            audioOut.gain.value = (typeof profile !== "undefined" && profile.vol !== undefined) ? profile.vol : 0.95;
            audioOut.connect(comp); comp.connect(actx.destination);
            // eco de ciudad: respuesta al impulso generada (2.6 s, con rebotes tempranos)
            const len = Math.floor(actx.sampleRate * 2.6);
            const ir = actx.createBuffer(2, len, actx.sampleRate);
            for (let ch = 0; ch < 2; ch++) {
                const d = ir.getChannelData(ch);
                for (let i = 0; i < len; i++) {
                    const t = i / actx.sampleRate;
                    d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 2.4) * (t < 0.012 ? t / 0.012 : 1);
                }
                for (const [et, ea] of [[0.045, 0.5], [0.09, 0.35], [0.16, 0.28], [0.27, 0.2]]) {
                    const i0 = Math.floor((et + ch * 0.007) * actx.sampleRate);
                    for (let k = 0; k < 300; k++) d[i0 + k] += (Math.random() * 2 - 1) * ea * (1 - k / 300);
                }
            }
            const conv = actx.createConvolver();
            conv.buffer = ir;
            reverbIn = actx.createGain();
            reverbIn.gain.value = 0.32;
            reverbIn.connect(conv); conv.connect(audioOut);
            noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
            const nd = noiseBuf.getChannelData(0);
            for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
        }
        if (actx.state === "suspended") actx.resume();
    } catch (e) { actx = null; }
}
const aOut = () => audioOut || actx.destination;

// Ruido con caída rápida, pasando por un filtro (dest: nodo de salida opcional)
function noiseHit(t0, dur, vol, type, freq, q, dest, sweepTo) {
    const src = actx.createBufferSource();
    src.buffer = noiseBuf;
    const f = actx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    if (q) f.Q.value = q;
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.002);
    g.gain.setTargetAtTime(0.0001, t0 + 0.002, dur / 4);
    src.connect(f); f.connect(g); g.connect(dest || aOut());
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + dur * 1.6 + 0.05);
    return g;
}

function noiseBurst(dur, vol, cutoff) {
    if (!actx || !noiseBuf || vol <= 0.001) return;
    noiseHit(actx.currentTime, dur, vol, "lowpass", cutoff);
}

function tone(freq, dur, vol, type, delay, dest) {
    if (!actx) return;
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || aOut());
    o.start(t0);
    o.stop(t0 + dur);
}

// Tono que baja de frecuencia (el "golpe" grave de un disparo o una explosión)
function thump(t0, f0, f1, dur, vol, dest) {
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || aOut());
    o.start(t0); o.stop(t0 + dur + 0.02);
}

// Sonido en un punto del mundo: volumen por distancia, a la izquierda o derecha,
// más apagado de lejos y con el retraso del sonido (343 m/s).
const _sp = new THREE.Vector3();
function spatialBus(pos, maxD, extraVol) {
    if (!actx) return null;
    const cp = camera.position;
    const dx = pos.x - cp.x, dy = pos.y - cp.y, dz = pos.z - cp.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > maxD) return null;
    const vol = Math.pow(1 - d / maxD, 1.6) / (1 + d * 0.025) * (extraVol || 1);
    if (vol < 0.004) return null;
    const t0 = actx.currentTime + Math.min(0.6, d / 343);
    const g = actx.createGain();
    g.gain.value = vol;
    const lp = actx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = Math.max(500, 16000 * Math.exp(-d / 90));
    let last = lp;
    if (actx.createStereoPanner && d > 1.5) {
        _sp.set(dx, 0, dz).normalize();
        const rx = Math.cos(viewYaw), rz = -Math.sin(viewYaw);
        const pan = actx.createStereoPanner();
        pan.pan.value = THREE.MathUtils.clamp((_sp.x * rx + _sp.z * rz) * 0.85, -0.9, 0.9);
        lp.connect(pan);
        last = pan;
    }
    g.connect(lp);
    last.connect(aOut());
    const wet = actx.createGain();
    wet.gain.value = 0.6 + Math.min(1.2, d / 60);
    last.connect(wet); wet.connect(reverbIn);
    return { in: g, t0, d, vol };
}

// Disparos: capa de chasquido + cuerpo + golpe grave + eco
const GUN_SND = {
    pistol:  { crack: [0.05, 0.55, 2200], body: [0.15, 0.6, 950, 0.9], thump: [160, 48, 0.11, 0.55], tail: 0.45 },
    smg:     { crack: [0.04, 0.45, 2600], body: [0.11, 0.5, 1150, 0.9], thump: [140, 55, 0.08, 0.4], tail: 0.32 },
    rifle:   { crack: [0.06, 0.65, 2400], body: [0.2, 0.65, 750, 0.8], thump: [120, 40, 0.14, 0.65], tail: 0.6 },
    shotgun: { crack: [0.07, 0.55, 1500], body: [0.34, 0.85, 420, 0.7], thump: [85, 32, 0.26, 0.95], tail: 0.85 },
    sniper:  { crack: [0.09, 0.85, 2800], body: [0.42, 0.75, 520, 0.7], thump: [72, 28, 0.32, 1.0], tail: 1.1 },
    silenced:{ crack: [0.03, 0.12, 3800], body: [0.06, 0.3, 2400, 1.4], thump: [320, 110, 0.04, 0.16], tail: 0.04 },
    cop:     { crack: [0.05, 0.5, 2300], body: [0.15, 0.55, 900, 0.9], thump: [150, 50, 0.1, 0.5], tail: 0.5 }
};
function gunSound(kind, pos, vol) {
    if (!actx || !noiseBuf) return;
    const S = GUN_SND[kind] || GUN_SND.pistol;
    let dest, t0 = actx.currentTime, wet = reverbIn, far = 0;
    if (pos) {
        const b = spatialBus(pos, kind === "silenced" ? 40 : 420, vol);
        if (!b) return;
        dest = b.in; t0 = b.t0; far = b.d;
    } else {
        dest = actx.createGain();
        dest.gain.value = vol || 1;
        dest.connect(aOut());
    }
    const v = (k) => k * (1 + rnd(-0.08, 0.08));
    if (far < 120) noiseHit(t0, S.crack[0], v(S.crack[1]), "highpass", S.crack[2], 0.7, dest);
    noiseHit(t0, S.body[0], v(S.body[1]), "bandpass", S.body[2] * rnd(0.9, 1.1), S.body[3], dest);
    thump(t0, S.thump[0] * rnd(0.92, 1.08), S.thump[1], S.thump[2], v(S.thump[3]), dest);
    // la cola larga va al eco
    if (S.tail > 0.05 && wet) {
        const tg = actx.createGain();
        tg.gain.value = S.tail;
        tg.connect(wet);
        noiseHit(t0, 0.09, 0.9, "lowpass", 1800, 0, tg);
        if (!pos) dest.connect(tg);
    }
}

// Clics mecánicos del arma (cargador, corredera, cerrojo…)
function mechClick(freq, vol, delay, dur) {
    if (!actx || !noiseBuf) return;
    const t0 = actx.currentTime + (delay || 0);
    noiseHit(t0, dur || 0.018, vol || 0.18, "bandpass", freq || 3200, 2.2);
    tone((freq || 3200) * 0.5, 0.02, (vol || 0.18) * 0.12, "square", delay);
}
function dryFire() { mechClick(4200, 0.22, 0, 0.012); mechClick(2400, 0.1, 0.02, 0.01); }
function casingTink(pos) {
    const b = spatialBus(pos, 18, 0.8);
    if (!b) return;
    const f = rnd(3800, 5600);
    for (let i = 0; i < 2; i++) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = "triangle";
        o.frequency.value = f * (i ? 1.47 : 1);
        g.gain.setValueAtTime(0.05, b.t0 + i * 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, b.t0 + 0.09);
        o.connect(g); g.connect(b.in);
        o.start(b.t0); o.stop(b.t0 + 0.1);
    }
}
// Impactos de bala: concreto, metal o carne
function impactSound(kind, pos) {
    const b = spatialBus(pos, 70, 0.9);
    if (!b) return;
    if (kind === "metal") {
        for (const f of [1900, 2700, 3550]) {
            const o = actx.createOscillator(), g = actx.createGain();
            o.frequency.value = f * rnd(0.95, 1.05);
            g.gain.setValueAtTime(0.06, b.t0);
            g.gain.exponentialRampToValueAtTime(0.0001, b.t0 + rnd(0.15, 0.3));
            o.connect(g); g.connect(b.in);
            o.start(b.t0); o.stop(b.t0 + 0.32);
        }
        noiseHit(b.t0, 0.03, 0.25, "highpass", 3000, 0, b.in);
    } else if (kind === "flesh") {
        noiseHit(b.t0, 0.08, 0.4, "lowpass", 600, 0, b.in);
        thump(b.t0, 140, 60, 0.07, 0.25, b.in);
    } else if (kind === "glass") {
        for (let i = 0; i < 6; i++) tone(rnd(2500, 6000), rnd(0.08, 0.25), 0.03, "triangle", (b.t0 - actx.currentTime) + i * 0.02, b.in);
        noiseHit(b.t0, 0.2, 0.3, "highpass", 2500, 0, b.in);
    } else {
        noiseHit(b.t0, 0.05, 0.35, "bandpass", 2200, 0.8, b.in);
        noiseHit(b.t0, 0.12, 0.15, "lowpass", 900, 0, b.in);
        // a veces rebota
        if (Math.random() < 0.18) {
            const o = actx.createOscillator(), g = actx.createGain();
            o.frequency.setValueAtTime(rnd(2400, 3400), b.t0);
            o.frequency.exponentialRampToValueAtTime(rnd(700, 1000), b.t0 + 0.3);
            g.gain.setValueAtTime(0.05, b.t0);
            g.gain.exponentialRampToValueAtTime(0.0001, b.t0 + 0.32);
            o.connect(g); g.connect(b.in);
            o.start(b.t0); o.stop(b.t0 + 0.33);
        }
    }
}
// Bala que pasa zumbando cerca de ti
function whizSound(side) {
    if (!actx || !noiseBuf) return;
    const t0 = actx.currentTime;
    let dest = aOut();
    if (actx.createStereoPanner) { const p = actx.createStereoPanner(); p.pan.value = side; p.connect(aOut()); dest = p; }
    noiseHit(t0, 0.16, 0.3, "bandpass", 4200, 3, dest, 900);
    noiseHit(t0, 0.02, 0.35, "highpass", 3500, 0, dest);
}
// Explosión con eco largo
function boomSound(pos, size) {
    const b = spatialBus(pos, 700, 1.6 * (size || 1));
    if (!b) return;
    thump(b.t0, 70, 22, 1.2, 1.0, b.in);
    noiseHit(b.t0, 1.4, 0.9, "lowpass", 900, 0, b.in, 200);
    noiseHit(b.t0, 0.25, 0.6, "highpass", 1500, 0, b.in);
    const w = actx.createGain(); w.gain.value = 1.4; w.connect(reverbIn);
    noiseHit(b.t0, 0.6, 1, "lowpass", 700, 0, w);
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

const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe4ee, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.26, depthWrite: false });
// vidrio de los aparadores: casi transparente y con reflejos
const shopGlassMat = new THREE.MeshStandardMaterial({ color: 0xd6eef4, roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.6 });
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

// ---------- LETREROS ----------
// Caja de luz con borde de neón, letras con brillo y un reflejo de vidrio.
// De noche se encienden más fuerte. makeSign: letrero plano (chalecos, autos);
// makePlaceSign: letrero de un lugar (caja 3D con letras por los dos lados, nunca al revés).
const signMats = new Map();
function hexCss(c, k) { return "#" + new THREE.Color(c).multiplyScalar(k === undefined ? 1 : k).getHexString(); }
function signNeonColor(signColor) {
    const c = new THREE.Color(signColor), hsl = {};
    c.getHSL(hsl);
    // neón que contrasta: el mismo tono muy claro y saturado
    return new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s + 0.35), 0.72);
}
function drawSignCanvas(name, signColor, vertical) {
    const c = document.createElement("canvas");
    const W = vertical ? 256 : 1024, H = vertical ? 1024 : 256;
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const base = new THREE.Color(signColor);
    const neon = signNeonColor(signColor), neonCss = "#" + neon.getHexString();
    // fondo: degradado del color de la marca, más oscuro abajo
    const gr = g.createLinearGradient(0, 0, vertical ? W : 0, vertical ? 0 : H);
    gr.addColorStop(0, hexCss(base.clone().lerp(new THREE.Color(0xffffff), 0.12)));
    gr.addColorStop(0.55, hexCss(base));
    gr.addColorStop(1, hexCss(base, 0.45));
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    // textura fina (rayitas) y reflejo diagonal de vidrio
    g.globalAlpha = 0.06;
    g.fillStyle = "#000";
    for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
    g.globalAlpha = 1;
    const sh = g.createLinearGradient(0, 0, W, H);
    sh.addColorStop(0, "rgba(255,255,255,0.18)"); sh.addColorStop(0.35, "rgba(255,255,255,0.04)"); sh.addColorStop(0.36, "rgba(255,255,255,0)");
    g.fillStyle = sh;
    g.fillRect(0, 0, W, H);
    // borde de neón (tubo con brillo)
    const pad = vertical ? 18 : 20, r = vertical ? 34 : 44;
    const rr = (x, y, w, h, rad) => {
        g.beginPath();
        g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad);
        g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath();
    };
    g.lineJoin = "round";
    g.shadowColor = neonCss; g.shadowBlur = 22;
    g.strokeStyle = neonCss; g.lineWidth = 9;
    rr(pad, pad, W - pad * 2, H - pad * 2, r); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 3;
    rr(pad, pad, W - pad * 2, H - pad * 2, r); g.stroke();
    // letras
    g.textAlign = "center"; g.textBaseline = "middle";
    const font = (px) => "900 " + px + "px 'Arial Black', Impact, 'Helvetica Neue', Arial, sans-serif";
    const drawText = (txt, x, y, px, maxW) => {
        g.font = font(px);
        g.lineWidth = Math.max(4, px * 0.09); g.strokeStyle = "rgba(0,0,0,0.55)";
        g.strokeText(txt, x + 3, y + 4, maxW);
        g.shadowColor = neonCss; g.shadowBlur = px * 0.35;
        g.fillStyle = "#ffffff";
        g.fillText(txt, x, y, maxW);
        g.shadowBlur = 0;
        g.fillStyle = "rgba(255,255,255,0.35)";
        g.fillText(txt, x, y - px * 0.04, maxW);
    };
    if (vertical) {
        const letters = [...name.replace(/\s+/g, " ")].slice(0, 12);
        const step = Math.min(96, (H - 120) / letters.length);
        const y0 = H / 2 - step * (letters.length - 1) / 2;
        letters.forEach((ch, i) => { if (ch !== " ") drawText(ch, W / 2, y0 + i * step, Math.min(110, step * 1.05), W - 60); });
    } else {
        const words = name.split(" ");
        // nombres largos en dos renglones
        if (name.length > 14 && words.length > 1) {
            let best = 1, bd = 1e9;
            for (let i = 1; i < words.length; i++) {
                const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
                if (d < bd) { bd = d; best = i; }
            }
            drawText(words.slice(0, best).join(" "), W / 2, H * 0.36, 78, W - 110);
            drawText(words.slice(best).join(" "), W / 2, H * 0.7, 66, W - 110);
        } else {
            drawText(name, W / 2, H * 0.53, name.length > 10 ? 104 : 124, W - 110);
            // estrellitas a los lados si sobra espacio
            if (name.length <= 8) {
                g.fillStyle = neonCss; g.shadowColor = neonCss; g.shadowBlur = 14;
                for (const sx of [110, W - 110]) {
                    g.beginPath();
                    for (let k = 0; k < 10; k++) {
                        const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? 10 : 24;
                        g.lineTo(sx + Math.cos(a) * rad, H / 2 + Math.sin(a) * rad);
                    }
                    g.closePath(); g.fill();
                }
                g.shadowBlur = 0;
            }
        }
    }
    return c;
}
function signMaterial(name, signColor, vertical) {
    const key = name + "|" + signColor + (vertical ? "|v" : "");
    let m = signMats.get(key);
    if (!m) {
        const tex = new THREE.CanvasTexture(drawSignCanvas(name, signColor, vertical));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.1 });
        signMats.set(key, m);
        if (typeof nightMats !== "undefined") nightMats.push({ m, day: 0.45, night: 1.7 });
    }
    return m;
}
function makeSign(name, signColor, width) {
    const m = signMaterial(name, signColor);
    if (!m.userData.flat) { m.userData.flat = m.clone(); m.userData.flat.side = THREE.DoubleSide; nightMats.push({ m: m.userData.flat, day: 0.45, night: 1.7 }); }
    return new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), m.userData.flat);
}
// ---------- LETRAS 3D DE LOS LOCALES ----------
// Letras sueltas pegadas a la fachada (con volumen), como los letreros de verdad.
// glow: letras de neón con halo. font: tipo de letra (Anton viene con el juego).
const LETTER_FONTS = {
    anton: "400 160px Anton, Impact, 'Arial Narrow', sans-serif",
    black: "900 150px 'Arial Black', 'DM Sans', Arial, sans-serif",
    serif: "700 150px Georgia, 'Times New Roman', serif",
    sans: "800 150px 'DM Sans', 'Segoe UI', Arial, sans-serif",
    italic: "italic 900 150px 'Arial Black', 'DM Sans', Arial, sans-serif"
};
const letterTexCache = new Map();
function letterTexture(text, fontKey, outline, haloColor) {
    const key = text + "|" + fontKey + "|" + (outline ? 1 : 0) + "|" + (haloColor || "");
    let t = letterTexCache.get(key);
    if (t) return t;
    const font = LETTER_FONTS[fontKey] || LETTER_FONTS.anton;
    const c = document.createElement("canvas"), g = c.getContext("2d");
    g.font = font;
    const pad = haloColor ? 70 : 24;
    const W = Math.min(4096, Math.ceil(g.measureText(text).width) + pad * 2), H = 220 + (haloColor ? 80 : 0);
    c.width = W; c.height = H;
    g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
    if (haloColor) {
        g.shadowColor = haloColor; g.shadowBlur = 38; g.fillStyle = haloColor;
        for (let i = 0; i < 3; i++) g.fillText(text, W / 2, H / 2 + 10);
    } else {
        if (outline) { g.lineWidth = 10; g.strokeStyle = "#fff"; g.strokeText(text, W / 2, H / 2 + 10); }
        g.fillStyle = "#fff";
        g.fillText(text, W / 2, H / 2 + 10);
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.userData = { aspect: W / H, pad: pad / H };
    letterTexCache.set(key, t);
    return t;
}
function makeLetters(text, o) {
    o = o || {};
    const fontKey = o.font || "anton";
    const tex = letterTexture(text, fontKey, false);
    let H = o.height || 1.3;
    let Wd = H * tex.userData.aspect;
    if (o.maxWidth && Wd > o.maxWidth) { H *= o.maxWidth / Wd; Wd = o.maxWidth; }
    const col = new THREE.Color(o.color !== undefined ? o.color : 0xffffff);
    const grp = new THREE.Group();
    const front = new THREE.MeshStandardMaterial({ map: tex, color: col, alphaTest: 0.5, emissive: col, emissiveMap: tex,
        emissiveIntensity: o.glow ? 1.1 : 0.18, roughness: o.metal ? 0.25 : 0.4, metalness: o.metal ? 0.85 : 0.05 });
    nightMats.push({ m: front, day: front.emissiveIntensity, night: o.glow ? 2.6 : 1.1 });
    const plane = new THREE.PlaneGeometry(Wd, H);
    const fm = new THREE.Mesh(plane, front);
    fm.position.z = 0.002;
    grp.add(fm);
    // costados: varias copias hacia atrás, más oscuras (parece letra gruesa)
    const depth = o.depth !== undefined ? o.depth : Math.min(0.22, H * 0.12);
    const N = 6, geos = [];
    for (let i = 1; i <= N; i++) { const gg = plane.clone(); gg.translate(0, 0, -depth * i / N); geos.push(gg); }
    const sideCol = o.sideColor !== undefined ? new THREE.Color(o.sideColor) : col.clone().multiplyScalar(0.32);
    const sideM = new THREE.MeshStandardMaterial({ map: tex, color: sideCol, alphaTest: 0.5, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide });
    grp.add(new THREE.Mesh(mergeGeoList(geos), sideM));
    if (o.glow) {
        const ht = letterTexture(text, fontKey, false, "#" + col.getHexString());
        const hw = H * ht.userData.aspect * (Wd / (H * tex.userData.aspect)) , hh = H * (300 / 220);
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh), new THREE.MeshBasicMaterial({ map: ht, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
        halo.position.z = -depth - 0.03;
        grp.add(halo);
    }
    grp.userData.width = Wd;
    grp.userData.height = H;
    grp.userData.depth = depth;
    return grp;
}
function mergeGeoList(list) {
    let n = 0;
    for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    let o = 0;
    for (const g of list) {
        pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2);
        for (const i of g.index.array) idx.push(i + o);
        o += g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    out.setIndex(idx);
    return out;
}
// letrero de neón dibujado (iconos: carrito, taza, "abierto", tarro de cerveza)
function neonIcon(kind, color, w, h) {
    const tex = canvasTex(512, 512, (g) => {
        g.clearRect(0, 0, 512, 512);
        g.lineCap = "round"; g.lineJoin = "round";
        const draw = () => {
            g.beginPath();
            if (kind === "cart") {
                g.moveTo(40, 120); g.lineTo(110, 120); g.lineTo(170, 340); g.lineTo(420, 340); g.lineTo(460, 170); g.lineTo(130, 170);
                g.moveTo(180, 230); g.lineTo(440, 230); g.moveTo(250, 170); g.lineTo(260, 340); g.moveTo(350, 170); g.lineTo(340, 340);
                g.moveTo(230, 420); g.arc(205, 420, 25, 0, Math.PI * 2); g.moveTo(400, 420); g.arc(375, 420, 25, 0, Math.PI * 2);
            } else if (kind === "cup") {
                g.moveTo(120, 180); g.lineTo(150, 420); g.lineTo(330, 420); g.lineTo(360, 180); g.closePath();
                g.moveTo(360, 230); g.bezierCurveTo(450, 230, 450, 350, 345, 340);
                g.moveTo(200, 140); g.bezierCurveTo(180, 100, 230, 80, 210, 40); g.moveTo(280, 140); g.bezierCurveTo(260, 100, 310, 80, 290, 40);
            } else if (kind === "beer") {
                g.moveTo(130, 140); g.lineTo(150, 440); g.lineTo(330, 440); g.lineTo(350, 140); g.closePath();
                g.moveTo(350, 200); g.bezierCurveTo(450, 200, 450, 360, 340, 360);
                g.moveTo(120, 140); g.bezierCurveTo(140, 80, 200, 110, 230, 85); g.bezierCurveTo(270, 60, 330, 100, 360, 140);
            } else if (kind === "wrench") {
                g.moveTo(140, 400); g.lineTo(330, 190);
                g.moveTo(330, 190); g.arc(370, 150, 60, Math.PI * 0.75, Math.PI * 2.25 - 0.4);
                g.moveTo(140, 400); g.arc(115, 425, 35, 0, Math.PI * 2);
            } else if (kind === "star") {
                for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 90 : 210; g.lineTo(256 + Math.cos(a) * r, 270 + Math.sin(a) * r); }
            }
            g.stroke();
        };
        g.strokeStyle = color; g.shadowColor = color; g.shadowBlur = 40; g.lineWidth = 26; g.globalAlpha = 0.5; draw();
        g.globalAlpha = 1; g.shadowBlur = 16; g.lineWidth = 12; draw();
        g.shadowBlur = 0; g.strokeStyle = "#fff"; g.lineWidth = 4; draw();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    return m;
}
function neonTextPlane(text, color, w) {
    const tex = canvasTex(1024, 256, (g) => {
        g.clearRect(0, 0, 1024, 256);
        g.font = "italic 800 120px 'DM Sans', 'Segoe UI', Arial, sans-serif";
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 36;
        g.fillText(text, 512, 136, 980); g.fillText(text, 512, 136, 980);
        g.shadowBlur = 0; g.fillStyle = "#fff"; g.globalAlpha = 0.85; g.fillText(text, 512, 136, 980);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
}
// figuras con volumen (estrella de policía, cruz del hospital, pistola de la armería)
function extrudedShape(points, depth, material) {
    const sh = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: depth * 0.2, bevelSegments: 2 });
    geo.center();
    return new THREE.Mesh(geo, material);
}
function starPoints(R, r) { const p = []; for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r : R; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return p; }
const PISTOL_PTS = [[0, 0], [3.2, 0], [3.2, 0.55], [1.2, 0.55], [1.15, 0.35], [0.95, 0.35], [0.85, 0.1], [0.6, 0.1], [0.75, -1.2], [0.15, -1.2], [0, -0.2]];

const signCabMats = new Map();
function signCabinet(signColor) {
    let m = signCabMats.get(signColor);
    if (!m) {
        m = new THREE.MeshStandardMaterial({ color: new THREE.Color(signColor).multiplyScalar(0.35).lerp(new THREE.Color(0x24262b), 0.5), roughness: 0.35, metalness: 0.7 });
        signCabMats.set(signColor, m);
    }
    return m;
}
// Letrero de lugar: caja de luz de 3D, letras por delante y por detrás, borde de neón
function makePlaceSign(name, signColor, width, vertical) {
    const w = vertical ? width : width, h = vertical ? width * 4 : width / 4;
    const mt = signMaterial(name, signColor, vertical);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt);
    const depth = Math.min(0.4, Math.max(0.16, Math.min(w, h) * 0.12));
    const cab = new THREE.Mesh(boxGeo(w + 0.16, h + 0.16, depth), signCabinet(signColor));
    cab.position.z = -depth / 2 - 0.01;
    face.add(cab);
    const back = new THREE.Mesh(face.geometry, mt);
    back.rotation.y = Math.PI;
    back.position.z = -depth - 0.02;
    face.add(back);
    // tubo de neón alrededor de la caja
    const neon = basic(signNeonColor(signColor).multiplyScalar(1.4).getHex());
    for (const [x, y, sx, sy] of [[0, h / 2 + 0.1, w + 0.32, 0.05], [0, -h / 2 - 0.1, w + 0.32, 0.05], [w / 2 + 0.13, 0, 0.05, h + 0.2], [-w / 2 - 0.13, 0, 0.05, h + 0.2]]) {
        const t = new THREE.Mesh(UNIT_BOX, neon);
        t.scale.set(sx, sy, depth * 0.6);
        t.position.set(x, y, -depth / 2);
        face.add(t);
    }
    face.userData.depth = depth;
    return face;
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

// Bala contra un auto: caja girada con la forma real (carrocería + cabina), no la caja grande
const _carBox = { minX: 0, maxX: 0, minY: 0, shootY: 0, minZ: 0, maxZ: 0 };
function rayCar(o, d, car) {
    const h = car.heading, co = Math.cos(h), si = Math.sin(h);
    const wx = o.x - car.x, wz = o.z - car.z;
    const lx = wx * co - wz * si, lz = wx * si + wz * co;
    const ldx = d.x * co - d.z * si, ldz = d.x * si + d.z * co;
    const k = CAR_KINDS[car.kind] || CAR_KINDS.car;
    const B = _carBox;
    let best = null;
    B.minX = -k.hw * 0.92; B.maxX = k.hw * 0.92; B.minZ = -k.hl * 0.97; B.maxZ = k.hl * 0.97; B.minY = 0.25; B.shootY = k.top * 0.62;
    let t = rayAABB(lx, o.y, lz, ldx, d.y, ldz, B);
    if (t !== null) best = t;
    B.minX = -k.hw * 0.78; B.maxX = k.hw * 0.78; B.minZ = -k.hl * 0.5; B.maxZ = k.hl * 0.42; B.minY = k.top * 0.6; B.shootY = k.top * 0.92;
    t = rayAABB(lx, o.y, lz, ldx, d.y, ldz, B);
    if (t !== null && (best === null || t < best)) best = t;
    return best;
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
        const t = c.carRef ? rayCar(o, d, c.carRef) : rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, c);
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

let sun = null, hemi = null, fxLight = null, sky = null, headLight = null;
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

// Texturas reales del piso (Poly Haven, CC0): asfalto, banqueta, pasto y plaza, con relieve (normal map)
const PBR_TEX = {};
const pbrLoader = new THREE.TextureLoader();
function pbrTex(name, kind) {
    const key = name + "_" + kind;
    if (!PBR_TEX[key]) {
        const t = pbrLoader.load("tex/" + key + ".jpg");
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
        if (kind === "color") t.colorSpace = THREE.SRGBColorSpace;
        PBR_TEX[key] = t;
    }
    return PBR_TEX[key];
}
function pbrMat(name, rx, ry, extra) {
    const map = pbrTex(name, "color").clone(), nor = pbrTex(name, "normal").clone();
    for (const t of [map, nor]) t.repeat.set(rx, ry);   // las copias comparten la imagen: se ven en cuanto carga
    return new THREE.MeshStandardMaterial(Object.assign({ map, normalMap: nor, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.93 }, extra || {}));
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
            top: { value: new THREE.Color(0x2a78d4) },      // cielo estilo Vice: azul intenso arriba,
            mid: { value: new THREE.Color(0xf4c7ad) },      // horizonte durazno/rosado
            bottom: { value: new THREE.Color(0xe6b897) },
            sunDir: { value: SUN_DIR },
            sunTint: { value: new THREE.Color(1.0, 0.82, 0.55) },
            night: { value: 0 }
        },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: [
            "uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunTint; uniform float night; varying vec3 vDir;",
            "float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }",
            "void main(){",
            "  vec3 d = normalize(vDir); float h = d.y;",
            "  vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.42)) : mix(mid, bottom, min(1.0, -h * 4.0));",
            "  float s = max(dot(d, sunDir), 0.0);",
            "  c += sunTint * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.08);",
            "  c = mix(c, mid * 1.05 + vec3(0.04, 0.0, 0.02), (1.0 - smoothstep(0.0, 0.22, abs(h))) * 0.35);",
            "  if (night > 0.01 && h > 0.0) {",
            "    vec3 cell = floor(d * 260.0);",
            "    float st = step(0.9965, hs(cell)) * (0.5 + 0.5 * hs(cell + 3.1));",
            "    c += vec3(0.9, 0.93, 1.0) * st * smoothstep(0.35, 0.9, night) * smoothstep(0.02, 0.25, h) * 1.6;",
            "  }",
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

    hemi = new THREE.HemisphereLight(0xbfd8f2, 0x9a7458, 1.05);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffcf9c, 3.2);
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
    headLight = new THREE.SpotLight(0xfff1d6, 0, 60, 0.5, 0.55, 1.4);
    scene.add(headLight);
    scene.add(headLight.target);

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
// ---------- MATERIALES REALES PARA INTERIORES (Poly Haven, CC0) ----------
const PBR_INT = {
    wood: ["madera", 1.7, 0xffffff, 0.42], woodLight: ["madera", 1.7, 0xffe6c8, 0.42], woodDark: ["madera", 1.7, 0x8e6a4e, 0.38],
    marble: ["marmol", 4, 0xffffff, 0.12, 1.45], marbleDark: ["marmol", 4, 0x3b3f3d, 0.1],
    tiles: ["loseta", 1.9, 0xffffff, 0.3], concrete: ["concreto", 2, 0xc9c7c2, 0.85]
};
const pbrBoxMats = new Map();
// material con textura real para cajas (texBox repite la textura cada "tile" metros)
function pbrBoxMat(name, tile, color, rough, metal) {
    const key = [name, tile, color, rough, metal || 0].join("|");
    let m = pbrBoxMats.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial({ map: pbrTex(name, "color"), normalMap: pbrTex(name, "normal"), color, roughness: rough, metalness: metal || 0,
            normalScale: new THREE.Vector2(0.7, 0.7) });
        m.userData.tile = tile;
        pbrBoxMats.set(key, m);
    }
    return m;
}
const vcGlow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

// Pizarrón de precios detrás del mostrador
const boardMats = new Map();
function priceBoardMat(brand, color) {
    const key = brand + "|" + color;
    if (boardMats.has(key)) return boardMats.get(key);
    const c = new THREE.Color(color);
    const tex = canvasTex(512, 160, (g, W, H) => {
        g.fillStyle = "#14161a"; g.fillRect(0, 0, W, H);
        g.fillStyle = "#" + c.getHexString(); g.fillRect(0, 0, W, 34);
        g.fillStyle = "#fff"; g.font = "bold 24px Arial"; g.textAlign = "center"; g.fillText(brand, W / 2, 25);
        const items = [["CAFÉ", "$18"], ["REFRESCO", "$22"], ["HOT DOG", "$35"], ["NACHOS", "$45"], ["CERVEZA", "$30"], ["CIGARROS", "$80"]];
        g.font = "bold 19px Arial";
        items.forEach(([n, p], i) => {
            const x = i < 3 ? 22 : W / 2 + 14, y = 64 + (i % 3) * 32;
            g.textAlign = "left"; g.fillStyle = "#f2f2f2"; g.fillText(n, x, y);
            g.textAlign = "right"; g.fillStyle = "#ffd23f"; g.fillText(p, x + W / 2 - 40, y);
        });
    });
    const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    boardMats.set(key, m);
    return m;
}

// Carteles de promociones en las paredes
const posterMats = [];
function posterMat(i) {
    if (!posterMats.length) {
        const P2 = [["REFRESCO", "HELADO", "#e0457b", "#ffe14d"], ["PAPAS", "PICANTES", "#f28c28", "#fff3d6"], ["LOTERÍA", "¡GANA HOY!", "#2f6fb3", "#ffd23f"],
            ["2 X 1", "EN BOTANAS", "#2a9d6f", "#ffffff"], ["MÓVIL", "RECARGAS", "#7a4fb3", "#9ff0ff"]];
        for (const [a, b, bg, fg] of P2) {
            const tex = canvasTex(160, 240, (g, W, H) => {
                g.fillStyle = bg; g.fillRect(0, 0, W, H);
                g.fillStyle = "rgba(255,255,255,.18)";
                g.beginPath(); g.arc(W * 0.7, H * 0.3, 60, 0, Math.PI * 2); g.fill();
                g.fillStyle = fg; g.textAlign = "center";
                g.font = "bold 34px Arial"; g.fillText(a, W / 2, H * 0.55);
                g.font = "bold 20px Arial"; g.fillText(b, W / 2, H * 0.68);
                g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12);
            });
            posterMats.push(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
        }
    }
    return posterMats[i % posterMats.length];
}

// Pantalla de información (banco)
let bankScreenMat = null;
function bankScreen() {
    if (!bankScreenMat) {
        const tex = canvasTex(512, 288, (g, W, H) => {
            const gr = g.createLinearGradient(0, 0, W, H);
            gr.addColorStop(0, "#0b2a4a"); gr.addColorStop(1, "#0f5d7a");
            g.fillStyle = gr; g.fillRect(0, 0, W, H);
            g.fillStyle = "#5ff2ff"; g.font = "bold 30px Arial"; g.fillText("BANCO CENTRAL", 26, 50);
            g.fillStyle = "#ffffff"; g.font = "20px Arial";
            [["Dólar", "17.25"], ["Euro", "18.90"], ["CETES 28d", "9.8 %"], ["Inversión", "11.2 %"]].forEach(([a, b], i) => {
                g.fillText(a, 30, 100 + i * 40); g.textAlign = "right"; g.fillText(b, W - 30, 100 + i * 40); g.textAlign = "left";
                g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(28, 110 + i * 40, W - 56, 1); g.fillStyle = "#ffffff";
            });
            g.fillStyle = "#ffd23f"; g.font = "bold 22px Arial"; g.fillText("Turno: A-047", 30, H - 18);
        });
        bankScreenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    }
    return bankScreenMat;
}

function interiorMat(name) {
    let m = interiorMats.get(name);
    if (m) return m;
    if (PBR_INT[name]) {
        const [f, tile, col, r, bright] = PBR_INT[name];
        m = new THREE.MeshStandardMaterial({ map: pbrTex(f, "color"), normalMap: pbrTex(f, "normal"), color: new THREE.Color(col).multiplyScalar(bright || 1), roughness: r,
            normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: name.startsWith("marble") ? 1.4 : 1 });
        m.userData.tile = tile;
        interiorMats.set(name, m);
        return m;
    }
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
    "  g += vec3(-0.012, 0.004, 0.018) * (1.0 - l) + vec3(0.018, 0.0, 0.008) * l;",   // sombras turquesa y luces rosadas (Vice)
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
            aoOn: { value: 0 }, bloomK: { value: 0.4 }, time: { value: 0 }, projScale: { value: 500 },
            warm: { value: new THREE.Vector3(1.06, 0.99, 0.95) }, sat: { value: 1.14 }, contrast: { value: 1.1 }, vig: { value: 0.3 }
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

// =====================================================================
// PERSONAJES 3D DESDE personajes.glb (modelos low-poly estilo años 90)
// Hechos en Blender (herramientas/personajes.blend). El archivo trae el mismo esqueleto de 19 huesos, piezas de ropa/pelo
// intercambiables y las animaciones: idle, walk, run, aim_pistol,
// aim_rifle, hands_up, phone, crouch y sit. Si el archivo no carga,
// el juego usa los personajes hechos por código (buildHuman de abajo).
// =====================================================================
let KIT = null;
const kitReady = (async () => {
    try {
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const gltf = await new GLTFLoader().loadAsync("personajes.glb");
        gltf.scene.updateMatrixWorld(true);
        // huesos en reposo tal como vienen de Blender (Blender gira cada hueso a lo largo del brazo,
        // la pierna, etc.; aquí se convierten a huesos "derechos" como los del juego)
        const rest = {};
        let hipsParent = new THREE.Matrix4();
        for (const name of HUMAN_BONES) {
            const b = gltf.scene.getObjectByName(name);
            if (!b) continue;
            const pw = new THREE.Quaternion();
            if (b.parent) b.parent.getWorldQuaternion(pw);
            rest[name] = { inv: b.quaternion.clone().invert(), pw, pwInv: pw.clone().invert() };
            if (name === "hips" && b.parent) hipsParent = b.parent.matrixWorld.clone();
        }
        const pieces = {};
        gltf.scene.traverse((o) => {
            if (!o.isSkinnedMesh) return;
            const g = o.geometry, n = g.attributes.position.count;
            const map = o.skeleton.bones.map((b) => (BONE_INDEX[b.name] !== undefined ? BONE_INDEX[b.name] : 0));
            const sa = g.attributes.skinIndex, wa = g.attributes.skinWeight;
            const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
            for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
                si[i * 4 + k] = map[sa.getComponent(i, k)];
                sw[i * 4 + k] = wa.getComponent(i, k);
            }
            const tx = g.attributes._tx, tz = g.attributes._tz;
            let th = null;
            if (tx && tz) {
                th = new Float32Array(n * 3);
                for (let i = 0; i < n; i++) { th[i * 3] = tx.getX(i); th[i * 3 + 2] = tz.getX(i); }
            }
            let idx = g.index ? g.index.array : null;
            if (!idx) { idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; }
            pieces[o.name] = {
                pos: g.attributes.position.array, nor: g.attributes.normal.array, si, sw, th,
                ao: g.attributes._ao ? g.attributes._ao.array : null, idx, n
            };
        });
        const clips = {};
        const q = new THREE.Quaternion(), v = new THREE.Vector3();
        for (const clip of gltf.animations) {
            const c = { dur: clip.duration || 1, q: {}, p: null, sq: {}, sp: null };
            for (const tr of clip.tracks) {
                const dot = tr.name.lastIndexOf(".");
                const bone = tr.name.slice(0, dot), prop = tr.name.slice(dot + 1);
                const R = rest[bone];
                if (!R) continue;
                if (prop === "quaternion") {
                    const val = tr.values = tr.values.slice();   // copia: Blender comparte datos entre animaciones
                    for (let k = 0; k < val.length; k += 4) {
                        q.fromArray(val, k);
                        q.premultiply(R.pw).multiply(R.inv).multiply(R.pwInv);
                        q.toArray(val, k);
                    }
                    const it = tr.createInterpolant();
                    c.q[bone] = it;
                    const s = new THREE.Quaternion().fromArray(it.evaluate(0));
                    if (Math.abs(s.w) < 0.99995) c.sq[bone] = s;   // solo los huesos que se mueven
                } else if (prop === "position" && bone === "hips") {
                    const val = tr.values = tr.values.slice();
                    for (let k = 0; k < val.length; k += 3) v.fromArray(val, k).applyMatrix4(hipsParent).toArray(val, k);
                    c.p = tr.createInterpolant();
                    c.sp = new THREE.Vector3().fromArray(c.p.evaluate(0));
                }
            }
            clips[clip.name] = c;
        }
        if (!pieces.head_m || !clips.walk || !clips.walk.p) throw new Error("personajes.glb incompleto");
        KIT = { pieces, clips };
    } catch (err) {
        console.warn("No se pudo cargar personajes.glb; se usan los personajes hechos por código.", err);
    }
})();

// Qué piezas lleva cada atuendo: [pieza, color, material]
function kitRecipe(o) {
    const F = !!o.female, g = F ? "f" : "m";
    const skin = o.skin, hair = o.hair;
    const top = o.topColor, bot = o.bottomColor;
    const T = o.top || "tshirt";
    const baggy = (o.fit || (["shirt", "flannel", "hoodie"].includes(T) ? "baggy" : "normal")) === "baggy" && !o.badge && !o.vest;
    const denim = o.denim !== undefined ? o.denim : DENIM.includes(bot);
    const botHm = denim ? HM.denim : HM.cloth;
    const topHm = T === "flannel" ? HM.plaid : (T === "tank" || T === "hoodie" ? HM.knit : HM.cloth);
    const lip = new THREE.Color(skin).lerp(new THREE.Color(0x9a4040), 0.4).getHex();
    const L = [];
    const add = (name, color, hm) => L.push([name, color, hm === undefined ? HM.skin : hm]);

    // cabeza y cara
    add("head_" + g, skin);
    add("eyes_" + g, 0xe8e2d6);
    add("iris_" + g, o.eyes || 0x3b2a1a, HM.gloss);
    add("brows_" + g, shade(hair, 0.9), HM.hair);
    add("lips_" + g, lip);
    add("hands", o.gloves ? 0x151515 : skin, o.gloves ? HM.leather : HM.skin);

    // torso y brazos
    const tank = T === "tank" && !o.vest;
    const longSleeve = ["long", "jacket", "hoodie", "flannel"].includes(T) || o.vest;
    const shortSleeve = T === "tshirt" || T === "shirt";
    if (tank) {
        add("torso_" + g, skin);
        add("top_tank_" + g, top, HM.knit);
        add("tank_straps", top, HM.knit);
    } else {
        add((baggy ? "top_baggy_" : "top_fit_") + g, top, topHm);
    }
    if (!longSleeve) add("arms", skin);
    if (shortSleeve) add(baggy ? "sleeve_short_baggy" : "sleeve_short", top, topHm);
    if (longSleeve) add(baggy || T === "hoodie" ? "sleeve_long_baggy" : "sleeve_long", top, topHm);
    if (T === "tshirt" || (F && (T === "shirt" || T === "flannel" || T === "long"))) add("collar_tee", shade(top, 0.9), HM.knit);
    if (!F && (T === "shirt" || T === "flannel" || T === "long") && !o.vest) {
        add(baggy ? "shirt_front" : "shirt_front_fit", shade(top, 0.86), topHm);
        add(baggy ? "buttons" : "buttons_fit", 0xeeeae0, HM.gloss);
        add("undershirt", o.inner || 0xf2f2f2, HM.knit);
    }
    if (T === "jacket") {
        add("jacket_shirt", o.inner || 0xf2f2f2, HM.cloth);
        add("jacket_front", shade(top, 0.75), HM.cloth);
    }
    if (T === "hoodie") {
        add("hood", shade(top, 0.88), HM.knit);
        add(baggy ? "hoodie_pocket" : "hoodie_pocket_fit", shade(top, 0.86), HM.knit);
        add("drawstrings", 0xe8e8e8, HM.cloth);
    }
    if (o.tie && !o.vest) add("tie", o.tie, HM.cloth);
    if (o.vest) {
        add("vest_" + g, 0x1f2226, HM.leather);
        add("vest_detail", 0x2f3338, HM.leather);
        add("vest_strip", 0xf2f2f2, HM.cloth);
    }
    if (o.badge) {
        add("badge", 0xd4af37, HM.gloss);
        add("police_gear", 0x111111, HM.leather);
        add("epaulets", shade(top, 0.8), HM.cloth);
    }
    if (o.chain) add("chain", 0xe0b040, HM.gloss);
    if (o.watch) add("watch", 0xd8d8d8, HM.gloss);

    // cadera y piernas
    if (o.bottom === "skirt") {
        add("legs_f", skin);
        add("skirt", bot, HM.cloth);
    } else if (o.bottom === "shorts") {
        add(F ? "legs_f" : "legs", skin);
        add("shorts", bot, botHm);
        add("socks", 0xf2f2f2, HM.knit);
    } else {
        add(baggy ? "pants_baggy" : (F ? "pants_fit_f" : "pants_fit"), bot, botHm);
    }
    if (o.bottom !== "skirt") {
        add("belt", 0x1e1a17, HM.leather);
        add("buckle", 0xc9a24a, HM.gloss);
    }
    const shoe = o.shoe, sole = o.sole !== undefined ? o.sole : 0xf2f2f2;
    add("shoes", shoe, HM.leather);
    add("soles", sole, HM.leather);
    add("shoe_detail", new THREE.Color(shoe).getHSL({ h: 0, s: 0, l: 0 }).l > 0.8 ? 0xb02a2a : shade(shoe, 1.35), HM.leather);

    // pelo y vello facial
    const hs = o.hairStyle;
    const hatCovers = o.hat && ["cap", "capBack", "beanie", "bandana", "helmet", "police"].includes(o.hat.type);
    const shaved = new THREE.Color(hair).lerp(new THREE.Color(skin), 0.45).getHex();
    if (hs === "buzz") add("hair_buzz_" + g, shaved, HM.hair);
    else if (hs === "fade") { add("hair_buzz_" + g, shaved, HM.hair); add("hair_fadetop_" + g, hair, HM.hair); }
    else if (hs === "cornrows") { add("hair_buzz_" + g, shade(hair, 0.8), HM.hair); if (!hatCovers) add("cornrows", hair, HM.hair); }
    else if (hs === "curly") add((hatCovers ? "hair_short_" : "hair_curly_") + g, hair, HM.hair);
    else if (hs === "long") add("hair_long_" + g, hair, HM.hair);
    else if (hs === "bob") add("hair_bob_" + g, hair, HM.hair);
    else if (hs === "pony") add("hair_pony_" + g, hair, HM.hair);
    else if (hs !== "bald" && hs !== "none") add("hair_short_" + g, hair, HM.hair);
    const facial = o.beard === false ? "none" : (o.facial || (o.beard ? "full" : "none"));
    if (!F && facial !== "none") {
        if (facial === "stubble") add("stubble", new THREE.Color(skin).lerp(new THREE.Color(hair), 0.35).getHex());
        if (facial === "full") add("beard_full", hair, HM.hair);
        if (facial === "goatee") add("goatee", hair, HM.hair);
        if (facial === "mustache" || facial === "goatee" || facial === "full") add("mustache", hair, HM.hair);
    }
    if (o.glasses) add("glasses", 0x0c0c0e, HM.gloss);

    // gorras y sombreros
    const hat = o.hat;
    if (hat) {
        const hc = hat.color;
        if (hat.type === "police") { add("police_hat", hc, HM.cloth); add("police_hat_brim", 0x0d0d0d, HM.gloss); }
        else if (hat.type === "helmet") { add("helmet", hc, HM.leather); add("helmet_visor", 0x2a3d4f, HM.gloss); }
        else if (hat.type === "beanie") { add("beanie", hc, HM.knit); add("beanie_fold", shade(hc, 0.8), HM.knit); }
        else if (hat.type === "bandana") { add("bandana", hc, HM.cloth); add("bandana_knot", hc, HM.cloth); }
        else {
            add("cap", hc, HM.cloth);
            add(hat.type === "capBack" ? "cap_brim_back" : "cap_brim", shade(hc, 0.85), HM.cloth);
            add("cap_button", shade(hc, 0.85), HM.cloth);
        }
    }
    return L;
}

// Arma el personaje con las piezas del atuendo (una sola malla = rápido)
const _kc = new THREE.Color();
function buildHumanKit(o) {
    const list = kitRecipe(o).filter((it) => KIT.pieces[it[0]]);
    const W = o.build || 1, grow = W - 1;
    let nv = 0, ni = 0;
    for (const [name] of list) { nv += KIT.pieces[name].n; ni += KIT.pieces[name].idx.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), hm = new Float32Array(nv);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const [name, color, mat] of list) {
        const p = KIT.pieces[name];
        _kc.set(color);
        for (let i = 0; i < p.n; i++) {
            const k = (vo + i) * 3, s = i * 3;
            const tx = p.th ? p.th[s] * grow : 0, tz = p.th ? p.th[s + 2] * grow : 0;
            pos[k] = p.pos[s] + tx; pos[k + 1] = p.pos[s + 1]; pos[k + 2] = p.pos[s + 2] + tz;
            nor[k] = p.nor[s]; nor[k + 1] = p.nor[s + 1]; nor[k + 2] = p.nor[s + 2];
            const ao = p.ao ? 0.45 + 0.55 * p.ao[i] : 1;   // sombra horneada en Blender
            col[k] = _kc.r * ao; col[k + 1] = _kc.g * ao; col[k + 2] = _kc.b * ao;
            hm[vo + i] = mat;
        }
        for (let i = 0; i < p.n * 4; i++) { si[vo * 4 + i] = p.si[i]; sw[vo * 4 + i] = p.sw[i]; }
        for (let i = 0; i < p.idx.length; i++) idx[io + i] = p.idx[i] + vo;
        vo += p.n; io += p.idx.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    geo.setAttribute("hm", new THREE.Float32BufferAttribute(hm, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));

    const bones = {}, blist = [];
    for (const name of HUMAN_BONES) {
        const d = BONE_DEF[name];
        const b = new THREE.Bone();
        b.name = name;
        b.position.set(d[1], d[2], d[3]);
        bones[name] = b;
        blist.push(b);
        if (d[0]) bones[d[0]].add(b);
    }
    const mesh = new THREE.SkinnedMesh(geo, humanMaterial());
    mesh.add(bones.hips);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(blist));
    mesh.castShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
    mesh.frustumCulled = true;
    const root = new THREE.Group();
    root.add(mesh);
    const s = o.height || 1;
    root.scale.set(s, s, s);
    return { root, mesh, bones, geo, scale: s, kit: true, runW: 0 };
}

// Anima con los clips del .glb (mismos parámetros que poseHuman)
const _ka = new THREE.Quaternion(), _kb = new THREE.Quaternion(), _kId = new THREE.Quaternion();
const _kE = new THREE.Euler(), _kv = new THREE.Vector3(), _kv2 = new THREE.Vector3(), _kv3 = new THREE.Vector3();
function kitQ(clip, name, t, out) {
    const it = clip.q[name];
    if (!it) return false;
    out.fromArray(it.evaluate(t));
    return true;
}
function kitOverride(clip, B, w) {
    if (w <= 0.001) return;
    for (const name in clip.sq) B[name].quaternion.slerp(clip.sq[name], Math.min(1, w));
}
function poseKit(h, s) {
    const C = KIT.clips, B = h.bones;
    const m = Math.min(1, Math.max(0, s.move || 0));
    h.runW += ((s.run ? 1 : 0) - h.runW) * 0.2;
    const rw = h.runW;
    const ti = (((s.t || 0) % C.idle.dur) + C.idle.dur) % C.idle.dur;
    let ph = (s.phase || 0) / (Math.PI * 2);
    ph -= Math.floor(ph);
    for (const name of HUMAN_BONES) {
        const q = B[name].quaternion;
        if (!kitQ(C.idle, name, ti, q)) q.identity();
        if (m > 0.001) {
            kitQ(C.walk, name, ph * C.walk.dur, _ka) || _ka.identity();
            if (rw > 0.001) { kitQ(C.run, name, ph * C.run.dur, _kb) || _kb.identity(); _ka.slerp(_kb, rw); }
            q.slerp(_ka, m);
        }
    }
    // altura de la cadera
    _kv.fromArray(C.idle.p.evaluate(ti));
    if (m > 0.001) {
        _kv2.fromArray(C.walk.p.evaluate(ph * C.walk.dur));
        if (rw > 0.001) _kv2.lerp(_kv3.fromArray(C.run.p.evaluate(ph * C.run.dur)), rw);
        _kv.lerp(_kv2, m);
    }
    // agacharse (se suma al caminar)
    const cr = s.crouch || 0;
    if (cr > 0.001) {
        for (const name in C.crouch.sq) {
            _ka.identity().slerp(C.crouch.sq[name], cr);
            B[name].quaternion.multiply(_ka);
        }
        _kv.y -= 0.4 * cr;
    }
    // sentado (en autos)
    if (s.sit) {
        kitOverride(C.sit, B, s.sit);
        _kv.lerp(C.sit.sp, Math.min(1, s.sit));
    }
    B.hips.position.copy(_kv);
    if (h.hipOff) B.hips.position.add(h.hipOff);
    // brazos: apuntar, teléfono, manos arriba
    kitOverride(s.twoHand ? C.aim_rifle : C.aim_pistol, B, s.aim || 0);
    kitOverride(C.phone, B, s.call || 0);
    kitOverride(C.hands_up, B, s.up || 0);
    if (s.reload) {
        B.foL.quaternion.multiply(_ka.setFromEuler(_kE.set(0.9, 0, 0)));
        B.upL.quaternion.multiply(_ka.setFromEuler(_kE.set(0.4, 0, 0)));
    }
    if (s.look || s.lookX) B.head.quaternion.multiply(_ka.setFromEuler(_kE.set(s.lookX || 0, s.look || 0, 0)));
    if (s.give >= 0) poseGive(B, s.give);
}

// Cajero: se agacha a la caja, toma un fajo, lo levanta y te lo extiende
const GIVE_KEYS = [
    // t,   spine, chest, upR [x,y,z],        foR,  haR,  upL [x,y,z],         foL
    [0.00, 0.06, 0.00, [0.25, 0, 0.12], 0.45, 0.0, [0.2, 0, -0.12], 0.45],
    [0.32, 0.42, 0.12, [0.8, 0.1, 0.18], 0.35, 0.45, [0.55, -0.1, -0.2], 0.55],
    [0.46, 0.44, 0.12, [0.82, 0.1, 0.18], 0.3, 0.6, [0.55, -0.1, -0.2], 0.6],
    [0.68, 0.10, 0.02, [0.45, 0.0, 0.12], 1.7, 0.1, [0.4, 0.0, -0.15], 1.5],
    [0.86, 0.14, 0.04, [1.35, 0.0, 0.05], 0.18, -0.25, [1.05, 0.0, -0.3], 0.4],
    [1.00, 0.06, 0.00, [0.25, 0, 0.12], 0.45, 0.0, [0.2, 0, -0.12], 0.45]
];
const _gv = [0, 0, [0, 0, 0], 0, 0, [0, 0, 0], 0];
function poseGive(B, t) {
    let i = 0;
    while (i < GIVE_KEYS.length - 2 && t > GIVE_KEYS[i + 1][0]) i++;
    const a = GIVE_KEYS[i], b = GIVE_KEYS[i + 1];
    let u = THREE.MathUtils.clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    u = u * u * (3 - 2 * u);
    const L = (x, y) => x + (y - x) * u;
    B.spine.quaternion.setFromEuler(_kE.set(L(a[1], b[1]), 0, 0));
    B.chest.quaternion.setFromEuler(_kE.set(L(a[2], b[2]), 0, 0));
    B.upR.quaternion.setFromEuler(_kE.set(L(a[3][0], b[3][0]), L(a[3][1], b[3][1]), L(a[3][2], b[3][2])));
    B.foR.quaternion.setFromEuler(_kE.set(L(a[4], b[4]), 0, 0));
    B.haR.quaternion.setFromEuler(_kE.set(L(a[5], b[5]), 0, 0));
    B.upL.quaternion.setFromEuler(_kE.set(L(a[6][0], b[6][0]), L(a[6][1], b[6][1]), L(a[6][2], b[6][2])));
    B.foL.quaternion.setFromEuler(_kE.set(L(a[7], b[7]), 0, 0));
    B.shR.quaternion.identity(); B.shL.quaternion.identity();
}

// =====================================================================
// GENTE REALISTA (gente.glb): personas hechas en Blender con MPFB/MakeHuman
// (cuerpo, cara, piel, ropa, zapatos y pelo con texturas). Usan los mismos
// 19 huesos y las mismas animaciones que personajes.glb.
// =====================================================================
let GENTE = null;
const GENTE_INFO = {   // tono de piel (0 claro .. 1 oscuro) y para qué sirve cada persona
    m_casual1: { tone: 0.35, tags: "law" }, m_casual2: { tone: 0.85, tags: "civil thug" },
    m_casual3: { tone: 0.8, tags: "civil thug" }, m_casual4: { tone: 0.3, tags: "civil" },
    m_casual5: { tone: 0.15, tags: "civil" }, m_casual6: { tone: 0.25, tags: "civil thug" },
    m_work: { tone: 0.3, tags: "civil" }, m_suit: { tone: 0.15, tags: "fbi" }, m_old: { tone: 0.2, tags: "civil" },
    f_casual1: { tone: 0.15, tags: "civil" }, f_casual2: { tone: 0.85, tags: "civil" }, f_sport: { tone: 0.3, tags: "civil" },
    f_suit: { tone: 0.15, tags: "fbi" }, f_casual3: { tone: 0.75, tags: "civil" },
    f_baile1: { tone: 0.3, tags: "dancer" }, f_baile2: { tone: 0.85, tags: "dancer" }, f_baile3: { tone: 0.2, tags: "dancer" }
};
const genteReady = (async () => {
    try {
        await kitReady;
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync("gente.glb");
        // las bailarinas del cabaret vienen en otro archivo (si no está, el club usa gente normal)
        const extra = await loader.loadAsync("bailarinas.glb").catch(() => null);
        const people = {};
        const mats = new Map();
        for (const sc of [gltf.scene, extra && extra.scene]) {
        if (!sc) continue;
        sc.updateMatrixWorld(true);
        sc.traverse((o) => {
            if (!o.isSkinnedMesh) return;
            let node = o;
            while (node && !(node.name || "").startsWith("H_")) node = node.parent;
            if (node && node.parent && (node.parent.name || "").startsWith("H_")) node = node.parent;
            const key = (node ? node.name : o.name).replace(/^H_/, "").replace(/_\d+$/, "");
            const P = people[key] || (people[key] = { parts: [], joints: {}, top: 0 });
            // posiciones de las articulaciones en reposo
            const bn = (b) => b.name.replace(/_\d+$/, "");   // el cargador les agrega _1, _2... a los nombres repetidos
            for (const b of o.skeleton.bones) {
                if (BONE_INDEX[bn(b)] !== undefined && !P.joints[bn(b)]) P.joints[bn(b)] = b.getWorldPosition(new THREE.Vector3());
            }
            const geo = o.geometry.clone();
            geo.applyMatrix4(o.matrixWorld);
            const map = o.skeleton.bones.map((b) => (BONE_INDEX[bn(b)] !== undefined ? BONE_INDEX[bn(b)] : 0));
            const si = geo.attributes.skinIndex, n = si.count;
            const arr = new Uint16Array(n * 4);
            for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) arr[i * 4 + k] = map[si.getComponent(i, k)];
            geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(arr, 4));
            geo.computeBoundingBox();
            P.top = Math.max(P.top, geo.boundingBox.max.y);
            let m = mats.get(o.material);
            if (!m) {
                m = o.material.clone();
                const nm = (m.name || "").toLowerCase();
                const hairy = /eyebrow|short0|long0|bob0|afro|ponytail|braid/.test(nm);
                if (hairy || m.transparent || m.alphaTest > 0) {
                    m.transparent = false; m.alphaTest = 0.5; m.side = THREE.DoubleSide; m.depthWrite = true;
                }
                m.roughness = Math.max(m.roughness, 0.6);
                m.metalness = 0;
                mats.set(o.material, m);
            }
            P.parts.push({ geo, mat: m, name: (m.name || "") });
        });
        }
        for (const k in people) if (Object.keys(people[k].joints).length < HUMAN_BONES.length) delete people[k];
        if (Object.keys(people).length) GENTE = people;
    } catch (err) {
        console.warn("No se pudo cargar gente.glb; se usan los personajes sencillos.", err);
    }
})();

// Qué persona usar para un atuendo (siempre la misma para el mismo atuendo)
function pickPerson(o) {
    if (o.person && GENTE[o.person]) return o.person;
    const keys = Object.keys(GENTE).filter((k) => !/dancer/.test((GENTE_INFO[k] || {}).tags || ""));
    const F = !!o.female;
    if (o.vest || o.badge) return GENTE[F ? "f_suit" : "m_casual1"] ? (F ? "f_suit" : "m_casual1") : keys[0];
    if (o.tie) return F ? "f_suit" : "m_suit";
    const tone = 1 - new THREE.Color(o.skin || 0xd9a070).getHSL({ h: 0, s: 0, l: 0 }).l * 1.25;
    const pool = keys.filter((k) => (k[0] === "f") === F && /civil|thug/.test(GENTE_INFO[k] ? GENTE_INFO[k].tags : "civil"));
    const list = (pool.length ? pool : keys).map((k) => [k, Math.abs(((GENTE_INFO[k] || {}).tone || 0.5) - tone)]);
    list.sort((a, b) => a[1] - b[1]);
    const near = list.filter((e) => e[1] < list[0][1] + 0.3);
    const hsh = Math.abs(((o.topColor || 0) * 7 + (o.bottomColor || 0) * 3 + (o.hair || 0)) | 0);
    return near[hsh % near.length][0];
}

// accesorios del kit sencillo (gorras, casco, chaleco, lentes) movidos a esta persona
const _acc = new THREE.Color();
function genteAccessories(o, P) {
    const list = [];
    const add = (name, color, hm) => list.push([name, color, hm]);
    const hat = o.hat;
    if (hat) {
        if (hat.type === "police") { add("police_hat", hat.color, HM.cloth); add("police_hat_brim", 0x0d0d0d, HM.gloss); }
        else if (hat.type === "helmet") { add("helmet", hat.color, HM.leather); add("helmet_visor", 0x2a3d4f, HM.gloss); }
        else if (hat.type === "beanie") { add("beanie", hat.color, HM.knit); add("beanie_fold", shade(hat.color, 0.8), HM.knit); }
        else if (hat.type === "bandana") { add("bandana", hat.color, HM.cloth); add("bandana_knot", hat.color, HM.cloth); }
        else { add("cap", hat.color, HM.cloth); add(hat.type === "capBack" ? "cap_brim_back" : "cap_brim", shade(hat.color, 0.85), HM.cloth); add("cap_button", shade(hat.color, 0.85), HM.cloth); }
    }
    if (o.glasses) add("glasses", 0x0c0c0e, HM.gloss);
    if (o.vest) { add("vest_m", 0x1f2226, HM.leather); add("vest_detail", 0x2f3338, HM.leather); add("vest_strip", 0xf2f2f2, HM.cloth); }
    if (o.badge) add("badge", 0xd4af37, HM.gloss);
    if (o.chain) add("chain", 0xe0b040, HM.gloss);
    if (!list.length || !KIT) return null;
    // de la cabeza/pecho del modelo sencillo a la de esta persona
    const J = P.joints;
    if (!P.headBox) {
        // tamaño real de la cabeza (sin contar el pelo): vértices que mueve el hueso de la cabeza
        const bb = new THREE.Box3(), v = new THREE.Vector3();
        for (const part of P.parts) {
            if (/short|long|bob|afro|pony|braid|brow/i.test(part.name)) continue;
            const pa = part.geo.attributes.position, si = part.geo.attributes.skinIndex, sw = part.geo.attributes.skinWeight;
            for (let i = 0; i < pa.count; i++) {
                if (si.getX(i) === BONE_INDEX.head && sw.getX(i) > 0.6) bb.expandByPoint(v.fromBufferAttribute(pa, i));
            }
        }
        P.headBox = bb;
    }
    const hb = P.headBox, hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
    // la cabeza del modelo sencillo: centro (0, 1.935) y ancho 0.206
    const oldHead = new THREE.Vector3(0, 1.935, 0.008), oldChest = new THREE.Vector3(0, 1.38, 0);
    const kHead = THREE.MathUtils.clamp(hs.x / 0.206 * 1.08, 0.6, 1.3);
    const kBody = THREE.MathUtils.clamp((J.upR.x - J.upL.x) / 0.54, 0.6, 1.3);
    const parts = [];
    for (const [name, color, hm] of list) {
        const p = KIT.pieces[name];
        if (!p) continue;
        const head = !/vest|badge|chain/.test(name);
        const bi = head ? BONE_INDEX.head : BONE_INDEX.chest;
        const o0 = head ? oldHead : oldChest, n0 = head ? hc : J.chest, k = head ? kHead : kBody;
        const pos = new Float32Array(p.n * 3), col = new Float32Array(p.n * 3);
        _acc.set(color);
        for (let i = 0; i < p.n; i++) {
            pos[i * 3] = n0.x + (p.pos[i * 3] - o0.x) * k;
            pos[i * 3 + 1] = n0.y + (p.pos[i * 3 + 1] - o0.y) * (head ? k : 1);
            pos[i * 3 + 2] = n0.z + (p.pos[i * 3 + 2] - o0.z) * k;
            col[i * 3] = _acc.r; col[i * 3 + 1] = _acc.g; col[i * 3 + 2] = _acc.b;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(p.nor, 3));
        g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        const si = new Uint16Array(p.n * 4), sw = new Float32Array(p.n * 4), hmA = new Float32Array(p.n).fill(hm);
        for (let i = 0; i < p.n; i++) { si[i * 4] = bi; sw[i * 4] = 1; }
        g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
        g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
        g.setAttribute("hm", new THREE.Float32BufferAttribute(hmA, 1));
        g.setIndex(new THREE.BufferAttribute(p.idx, 1));
        parts.push(g);
    }
    return parts;
}

function buildHumanGente(o) {
    const key = pickPerson(o);
    const P = GENTE[key];
    const bones = {}, blist = [];
    for (const name of HUMAN_BONES) {
        const b = new THREE.Bone();
        b.name = name;
        const par = BONE_DEF[name][0];
        const wp = P.joints[name];
        if (par) b.position.copy(wp).sub(P.joints[par]); else b.position.copy(wp);
        bones[name] = b;
        blist.push(b);
        if (par) bones[par].add(b);
    }
    const root = new THREE.Group();
    const skel = new THREE.Skeleton(blist);
    const meshes = [];
    const holder = new THREE.Group();
    holder.add(bones.hips);
    root.add(holder);
    const dark = o.vest;   // SWAT: ropa más oscura
    for (const part of P.parts) {
        let mt = part.mat;
        if (dark && !/body|skin|eye|brow|short|long|bob|afro|pony|braid/i.test(part.name)) {
            mt = part.mat.userData.dark || (part.mat.userData.dark = Object.assign(part.mat.clone(), {}));
            mt.color.setHex(0x3a3d44);
        } else if (o.clubTint && !/body|skin|eye|brow|short|long|bob|afro|pony|braid|hair|teeth|tongue/i.test(part.name)) {
            const key = "club" + o.clubTint;
            mt = part.mat.userData[key] || (part.mat.userData[key] = part.mat.clone());
            mt.color.setHex(o.clubTint);
            mt.roughness = 0.3; mt.metalness = 0.35;
            if (mt.map) mt.color.multiplyScalar(1.6);
        }
        const m = new THREE.SkinnedMesh(part.geo, mt);
        m.castShadow = true;
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
        holder.add(m);
        meshes.push(m);
    }
    const acc = genteAccessories(o, P);
    if (acc) for (const g of acc) {
        const m = new THREE.SkinnedMesh(g, humanMaterial());
        m.castShadow = true;
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
        holder.add(m);
        meshes.push(m);
        m.userData.own = g;
    }
    root.updateMatrixWorld(true);
    for (const m of meshes) m.bind(skel);
    const s = o.height || 1;
    root.scale.set(s, s, s);
    const own = meshes.filter((m) => m.userData.own).map((m) => m.userData.own);
    return {
        root, mesh: meshes[0], meshes, bones, scale: s, kit: true, gente: key, runW: 0,
        hipOff: P.joints.hips.clone().sub(new THREE.Vector3(0, 1.02, 0)),
        geo: { dispose: () => { for (const g of own) g.dispose(); } }
    };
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
    if (GENTE) return buildHumanGente(o);   // personas realistas de gente.glb
    if (KIT) return buildHumanKit(o);   // modelos de personajes.glb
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
    if (h.kit) return poseKit(h, s);     // animaciones de personajes.glb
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
// Edificios importantes (hospital, policía, propiedades...) con los modelos de Blender,
// estirados al tamaño que necesitan, y con su letrero encima
function createModelBuilding(o) {
    const { x, z, w, d, h, signColor, name } = o;
    const rot = o.rot || 0;
    const style = o.style !== undefined ? o.style : 0;
    const k = Math.abs(Math.round(x * 3 + z * 7));
    let type;
    if (style === 5) type = "bodega";
    else if (h > 28) type = h > 40 ? "condo" : "apartamentos";
    else {
        const opts = ["deco_hotel", "deco_low", "apartamentos", "tienda", "motel"];
        opts.sort((a, b) => Math.abs(EDIF_DIMS[a][2] - h) - Math.abs(EDIF_DIMS[b][2] - h));
        type = opts[k % 2];
    }
    const [mw, md, mh] = EDIF_DIMS[type];
    const color = new THREE.Color(o.color || 0xd9d2c4).lerp(new THREE.Color(0xffffff), 0.35).getHex();
    EDIF.placed.push({ type, x, z, rot, color, acc: signColor || MIAMI_ACCENTS[k % MIAMI_ACCENTS.length], sx: w / mw, sy: h / mh, sz: d / md });
    const g = new THREE.Group();
    if (o.sign) {
        const sy = Math.min(h - 1.2, 6.2);
        const isH = o.icon === "hospital", isP = o.icon === "police";
        const lt = makeLetters(isH ? "HOSPITAL" : (isP ? "POLICÍA" : name), { height: 2.0, maxWidth: Math.min(w * 0.75, 12), color: isH ? 0xd62c2c : (isP ? 0x1f4f9a : signColor), font: isP ? "black" : "anton", sideColor: 0xe8e8e8 });
        // barra metálica donde se atornillan las letras
        const rail = new THREE.Mesh(UNIT_BOX, mat(0xd8dadc, { metalness: 0.6, roughness: 0.4 }));
        rail.scale.set(lt.userData.width + 0.6, 0.35, 0.25);
        rail.position.set(0, sy - lt.userData.height * 0.42, d / 2 + 1.25);
        g.add(rail);
        lt.position.set(0, sy, d / 2 + 1.45);
        g.add(lt);
        for (const bx of [-lt.userData.width * 0.3, lt.userData.width * 0.3]) {   // soportes a la pared
            const arm = new THREE.Mesh(UNIT_BOX, mat(0x2a2c30));
            arm.scale.set(0.12, 0.12, 1.4);
            arm.position.set(bx, sy - lt.userData.height * 0.42, d / 2 + 0.6);
            g.add(arm);
        }
        // algo especial: cruz roja en la azotea del hospital, placa de estrella en la policía
        if (isH) {
            const cm = new THREE.MeshStandardMaterial({ color: 0xe02424, emissive: 0xe02424, emissiveIntensity: 0.6, roughness: 0.4 });
            nightMats.push({ m: cm, day: 0.6, night: 2.2 });
            const cross = extrudedShape([[-1, -3], [1, -3], [1, -1], [3, -1], [3, 1], [1, 1], [1, 3], [-1, 3], [-1, 1], [-3, 1], [-3, -1], [-1, -1]], 0.6, cm);
            cross.scale.setScalar(0.9);
            cross.position.set(0, h + 3.4, d / 2 - 2);
            g.add(cross);
            const ws = new THREE.Mesh(UNIT_BOX, mat(0xf2f2f2)); ws.scale.set(6.2, 6.2, 0.4); ws.position.set(0, h + 3.4, d / 2 - 2.5); g.add(ws);
            const leg = new THREE.Mesh(UNIT_BOX, mat(0x8a8e94)); leg.scale.set(0.3, 1, 0.3);
            for (const lx of [-2.4, 2.4]) { const l2 = leg.clone(); l2.position.set(lx, h + 0.4, d / 2 - 2.5); g.add(l2); }
            const er = makeLetters("EMERGENCIAS", { height: 0.9, color: 0xd62c2c, font: "black", glow: true });
            er.position.set(-w * 0.3, 3.6, d / 2 + 0.08);
            g.add(er);
        } else if (isP) {
            const gm = mat(0xd9b356, { metalness: 0.9, roughness: 0.25 });
            const star = extrudedShape(starPoints(1.6, 0.68), 0.3, gm);
            star.position.set(0, sy + 2.4, d / 2 + 0.5);
            g.add(star);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.12, 8, 40), gm);
            ring.position.copy(star.position);
            g.add(ring);
        }
        g.position.set(x, 0, z);
        g.rotation.y = rot * Math.PI / 2;
        scene.add(g);
        cullables.push(g);
    }
    const odd = rot % 2 === 1;
    const hw = (odd ? d : w) / 2, hd = (odd ? w : d) / 2;
    addCollider(x - hw, x + hw, z - hd, z + hd, h);
    footprints.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, color: o.mapColor || (style === 5 ? "#b0a99a" : "#d9c9bd") });
    if (o.icon) mapIcons.push({ x, z, type: o.icon });
}

function createSolidBuilding(o) {
    if (EDIF && !EDIF.built && !o.forceOld) { createModelBuilding(o); return; }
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
        const lt = makeLetters(name, { height: 1.4, maxWidth: Math.min(w * 0.7, 10), color: signColor, sideColor: 0xdddddd });
        lt.position.set(0, SF + 1.35, d / 2 + 0.3);
        g.add(lt);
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

// =====================================================================
// EDIFICIOS HECHOS EN BLENDER (edificios.glb): estilo Miami / Vice
// herramientas/edificios.py los crea en Blender con texturas de Poly Haven.
// Se dibujan "instanciados" (muchos edificios iguales en una sola llamada)
// y cada uno lleva su propio color pastel y color de acento.
// =====================================================================
const EDIF_DIMS = {     // ancho, fondo, alto (iguales a los de Blender)
    deco_hotel: [22, 18, 15.8], deco_low: [24, 16, 9.2], apartamentos: [22, 18, 19.4], motel: [26, 15, 7.4],
    tienda: [18, 14, 6.4], casa: [13, 10, 6.0], condo: [24, 20, 41.9], bodega: [26, 22, 9.6]
};
const MIAMI_COLORS = [0xf2c4ce, 0xa8dadc, 0xf6e3a1, 0xc9b8e8, 0xf4b89a, 0xb8e0c2, 0xf3efe6, 0x9fd3e6, 0xe9c9a5, 0xf7d6b5];
const MIAMI_ACCENTS = [0x1f8a8a, 0xe0457b, 0xf28c28, 0x2f6fb3, 0x7a4fb3, 0x2a9d6f, 0xd9473a];
const BODEGA_COLORS = [0x8a9aa5, 0x7f8f7a, 0xa58a6a, 0x8a7f95, 0x9aa0a6];
const CONDO_COLORS = [0xf3efe6, 0xe8e4dc, 0xdfe7ea, 0xf2e6d6];

// Ventanas: se agrupan los vértices que se tocan (cada ventana es una pieza) y se les da un número al azar
function tagWindows(geo) {
    const pos = geo.attributes.position, n = pos.count;
    const parent = new Int32Array(n);
    for (let i = 0; i < n; i++) parent[i] = i;
    const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
    const seen = new Map();
    for (let i = 0; i < n; i++) {
        const k = Math.round(pos.getX(i) * 50) + "," + Math.round(pos.getY(i) * 50) + "," + Math.round(pos.getZ(i) * 50);
        const j = seen.get(k);
        if (j === undefined) seen.set(k, i); else join(i, j);
    }
    const idx = geo.index;
    if (idx) for (let t = 0; t < idx.count; t += 3) { join(idx.getX(t), idx.getX(t + 1)); join(idx.getX(t), idx.getX(t + 2)); }
    // tamaño de cada pieza: los vidrios grandes (fachadas de vidrio) se prenden por "oficinas"
    const lo = new Map(), hi = new Map();
    for (let i = 0; i < n; i++) {
        const r = find(i), x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const a = lo.get(r), b = hi.get(r);
        if (!a) { lo.set(r, [x, y, z]); hi.set(r, [x, y, z]); continue; }
        a[0] = Math.min(a[0], x); a[1] = Math.min(a[1], y); a[2] = Math.min(a[2], z);
        b[0] = Math.max(b[0], x); b[1] = Math.max(b[1], y); b[2] = Math.max(b[2], z);
    }
    const val = new Map(), win = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const r = find(i);
        let v = val.get(r);
        if (v === undefined) {
            const a = lo.get(r), b = hi.get(r);
            const big = Math.max(b[0] - a[0], b[2] - a[2]) > 4.5 || b[1] - a[1] > 4.5;
            v = big ? -1 : Math.random();
            val.set(r, v);
        }
        win[i] = v;
    }
    geo.setAttribute("aWin", new THREE.BufferAttribute(win, 1));
    // lista de ventanas chicas (centro y tamaño) para ponerles detalles
    const list = [];
    for (const [r, v] of val) {
        const a = lo.get(r), b = hi.get(r);
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
        if (dy < 0.5 || Math.max(dx, dz) < 0.4 || Math.min(dx, dz) > 0.6) continue;
        if (v < 0 && a[1] > 1.5) continue;     // vidrios grandes: solo los aparadores de la planta baja
        list.push({ cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, cz: (a[2] + b[2]) / 2, w: Math.max(dx, dz), h: Math.min(dy, 4), axis: dx < dz ? "x" : "z", y0: a[1], y1: Math.min(b[1], a[1] + 4), rnd: v < 0 ? Math.random() : v, big: v < 0 });
    }
    return list;
}
function roofHeights(parts) {
    const g = new THREE.Group();
    for (const p of parts) g.add(new THREE.Mesh(p.geo, p.mat));
    g.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(), out = {};
    const box = new THREE.Box3().setFromObject(g);
    for (const [k, fx, fz] of [["c", 0, 0], ["a", -0.25, -0.2], ["b", 0.25, 0.2], ["d", 0.25, -0.2], ["e", -0.25, 0.2]]) {
        const x = (box.min.x + box.max.x) / 2 + fx * (box.max.x - box.min.x), z = (box.min.z + box.max.z) / 2 + fz * (box.max.z - box.min.z);
        ray.set(new THREE.Vector3(x, box.max.y + 5, z), new THREE.Vector3(0, -1, 0));
        const hit = ray.intersectObject(g, true)[0];
        out[k] = hit ? { x, z, y: hit.point.y, flat: hit.face && Math.abs(hit.face.normal.y) > 0.95 } : null;
    }
    out.box = box;
    return out;
}
// de noche se prenden las luces de las ventanas (cálidas y algunas frías, como oficinas)
const WIN_NIGHT = { value: 0 };
function windowLights(m) {
    nightMats.push({ u: WIN_NIGHT, day: 0, night: 1 });
    m.onBeforeCompile = (sh) => {
        sh.uniforms.uNight = WIN_NIGHT;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aWin; varying float vWin; varying float vSeed; varying vec3 vWP;")
            .replace("#include <project_vertex>", "#include <project_vertex>\n vWin = aWin;\n vec4 wpS = vec4(0.0, 0.0, 0.0, 1.0);\n vec4 wpV = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wpS = instanceMatrix * wpS;\n wpV = instanceMatrix * wpV;\n#endif\n wpS = modelMatrix * wpS;\n vWP = (modelMatrix * wpV).xyz;\n vSeed = fract(sin(dot(wpS.xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight; varying float vWin; varying float vSeed; varying vec3 vWP;")
            .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n if (uNight > 0.01) {\n  float hw = fract(vWin * 7.13 + vSeed * 3.71);\n  float big = step(vWin, -0.5);\n  vec3 cellP = floor(vec3(vWP.x / 3.0, vWP.y / 3.5, vWP.z / 3.0));\n  float hb = fract(sin(dot(cellP, vec3(12.9898, 78.233, 37.719))) * 43758.5453);\n  hw = mix(hw, hb, big);\n  float lit = step(mix(0.42, 0.55, big), hw) * uNight * mix(1.0, 0.6, big);\n  vec3 lc = mix(vec3(1.0, 0.7, 0.38), vec3(0.72, 0.84, 1.0), step(0.86, hw));\n  lc *= 0.75 + 0.5 * fract(hw * 13.7);\n  totalEmissiveRadiance += lc * lit * 1.5;\n }");
    };
    m.customProgramCacheKey = () => "ventanas";
}
// paredes: más oscuras abajo (tierra y lluvia) y una franja clara arriba
function wallGrime(m) {
    m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWY;")
            .replace("#include <project_vertex>", "#include <project_vertex>\n vec4 wpG = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wpG = instanceMatrix * wpG;\n#endif\n vWY = (modelMatrix * wpG).y;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vWY;")
            .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.05, 2.4, vWY));");
    };
    m.customProgramCacheKey = () => "pared";
}

let EDIF = null;
const edifReady = (async () => {
    try {
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const gltf = await new GLTFLoader().loadAsync("edificios.glb");
        gltf.scene.updateMatrixWorld(true);
        const mats = new Map();
        const matFor = (src) => {
            let m = mats.get(src.name);
            if (m) return m;
            m = src.clone();
            if (m.map) m.map.anisotropy = 8;
            if (src.name.startsWith("neon")) {
                m.emissive.copy(m.color);
                m.emissiveIntensity = 2.4;
                nightMats.push({ m, day: 2.4, night: 4.5 });
            } else if (src.name === "lamina") {
                m.metalness = 0.1; m.roughness = 0.6; m.color.setScalar(3.4);   // la lámina de Poly Haven es muy oscura
            } else if (src.name === "vidrio") {
                m.roughness = 0.05; m.metalness = 0.75; m.envMapIntensity = 1.6;
                windowLights(m);
            } else if (src.name === "pared" || src.name === "concreto" || src.name === "moldura") {
                wallGrime(m);
            }
            mats.set(src.name, m);
            return m;
        };
        const types = {};
        for (const node of gltf.scene.children) {
            if (!node.name.startsWith("E_") && !node.name.startsWith("T_")) continue;
            const inv = node.matrixWorld.clone().invert();
            const parts = [];
            node.traverse((m) => {
                if (!m.isMesh) return;
                const g = m.geometry.clone();
                g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
                parts.push({ geo: g, mat: matFor(m.material), role: m.material.name });
            });
            types[node.name.slice(2)] = { parts };
        }
        if (!types.casa || !types.deco_hotel) throw new Error("edificios.glb incompleto");
        // cada ventana lleva un número al azar (para que de noche unas estén prendidas y otras no)
        for (const t in types) { types[t].windows = []; for (const part of types[t].parts) if (part.role === "vidrio") types[t].windows.push(...tagWindows(part.geo)); }
        // altura de la azotea de cada edificio (para poner tinacos, aires y espectaculares)
        for (const t in types) types[t].roof = roofHeights(types[t].parts);
        EDIF = { types, placed: [] };
    } catch (err) {
        console.warn("No se pudo cargar edificios.glb; se usan los edificios hechos por código.", err);
    }
})();

// Qué edificio va en cada zona (r: número al azar 0-1 de la ciudad)
function pickEdif(zone, r) {
    if (zone === "industrial") return r < 0.85 ? "bodega" : "tienda";
    if (zone === "midtown") return r < 0.3 ? "condo" : (r < 0.55 ? "deco_hotel" : (r < 0.8 ? "apartamentos" : (r < 0.9 ? "deco_low" : "motel")));
    return r < 0.24 ? "casa" : (r < 0.42 ? "tienda" : (r < 0.6 ? "deco_low" : (r < 0.74 ? "motel" : (r < 0.88 ? "apartamentos" : "deco_hotel"))));
}

function placeEdif(type, x, z, rot) {
    const [w, d, h] = EDIF_DIMS[type];
    const k = Math.abs(Math.round(x * 3 + z * 7));
    const color = type === "bodega" ? BODEGA_COLORS[k % BODEGA_COLORS.length]
        : (type === "condo" ? CONDO_COLORS[k % CONDO_COLORS.length] : MIAMI_COLORS[k % MIAMI_COLORS.length]);
    const acc = MIAMI_ACCENTS[(k >> 2) % MIAMI_ACCENTS.length];
    if (!EDIF) {
        // sin el archivo: edificio hecho por código del mismo tamaño (la ciudad queda igual para todos)
        createSolidBuilding({ x, z, w, d, h, rot, color, signColor: acc, name: "", style: type === "bodega" ? 5 : (type === "condo" ? 6 : 0) });
        return;
    }
    EDIF.placed.push({ type, x, z, rot, color, acc });
    const odd = rot % 2 === 1;
    const hw = (odd ? d : w) / 2, hd = (odd ? w : d) / 2;
    addCollider(x - hw, x + hw, z - hd, z + hd, h);
    footprints.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, color: type === "bodega" ? "#b0a99a" : "#d9c9bd" });
}

// Rascacielos por partes: base + tramos de 5 pisos (17.5 m) + corona
const TOWER_DIMS = { curva: [24, 18, 8.0, 16.2], deco: [22, 22, 10.3, 36.3], vidrio: [24, 20, 7.25, 14] };
const TOWER_SEG = 17.5;
const TOWER_COLORS = [0xf3efe6, 0xe9dfcf, 0xdfe7ea, 0xf2e1d0, 0xe6e2ef];
function pickTower(r) { return r < 0.4 ? "curva" : (r < 0.7 ? "deco" : "vidrio"); }
function towerHeight(kind, h) {
    const [, , bh, th] = TOWER_DIMS[kind];
    const n = Math.max(1, Math.round((h - bh - th * 0.4) / TOWER_SEG));
    return { n, h: bh + n * TOWER_SEG + th };
}
function placeTower(kind, x, z, rot, hTarget, sc) {
    sc = sc || 1;
    const [tw, td, bh] = TOWER_DIMS[kind];
    const w = tw * sc, d = td * sc;
    const { n, h } = towerHeight(kind, hTarget);
    const k = Math.abs(Math.round(x * 3 + z * 7));
    const color = TOWER_COLORS[k % TOWER_COLORS.length], acc = MIAMI_ACCENTS[(k >> 2) % MIAMI_ACCENTS.length];
    if (!EDIF) {
        createSolidBuilding({ x, z, w, d, h, rot, color, signColor: acc, name: "", style: kind === "deco" ? 4 : 1 });
        return;
    }
    const add = (part, y) => EDIF.placed.push({ type: kind + "_" + part, x, z, rot, color, acc, y, sc });
    add("base", 0);
    for (let i = 0; i < n; i++) add("seg", bh + i * TOWER_SEG);
    add("top", bh + n * TOWER_SEG);
    const odd = rot % 2 === 1;
    const hw = (odd ? d : w) / 2, hd = (odd ? w : d) / 2;
    addCollider(x - hw, x + hw, z - hd, z + hd, h);
    footprints.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, color: "#aab3ba" });
}

// Junta todos los edificios iguales de cada sector de la ciudad en una sola malla instanciada
function buildEdifInstances() {
    if (!EDIF || !EDIF.placed.length) return;
    EDIF.built = true;
    const SECTOR = 160;
    const groups = new Map();
    for (const p of EDIF.placed) {
        const sx = Math.floor(p.x / SECTOR), sz = Math.floor(p.z / SECTOR);
        const key = p.type + "|" + sx + "|" + sz;
        let g = groups.get(key);
        if (!g) { g = { type: p.type, cx: (sx + 0.5) * SECTOR, cz: (sz + 0.5) * SECTOR, list: [] }; groups.set(key, g); }
        g.list.push(p);
    }
    const m4 = new THREE.Matrix4(), _edifS = new THREE.Matrix4(), col = new THREE.Color(), white = new THREE.Color(1, 1, 1);
    for (const g of groups.values()) {
        for (const part of EDIF.types[g.type].parts) {
            const im = new THREE.InstancedMesh(part.geo, part.mat, g.list.length);
            im.position.set(g.cx, 0, g.cz);
            g.list.forEach((p, i) => {
                m4.makeRotationY(p.rot * Math.PI / 2);
                if (p.sx) m4.multiply(_edifS.makeScale(p.sx, p.sy, p.sz));
                else if (p.sc && p.sc !== 1) m4.multiply(_edifS.makeScale(p.sc, 1, p.sc));
                m4.setPosition(p.x - g.cx, p.y || 0, p.z - g.cz);
                im.setMatrixAt(i, m4);
                if (part.role === "pared" || part.role === "lamina") col.set(p.color);
                else if (part.role === "acento") col.set(p.acc);
                else col.copy(white);
                im.setColorAt(i, col);
            });
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
            im.computeBoundingSphere();
            im.updateMatrixWorld(true);
            scene.add(im);
            cullables.push(im);
        }
    }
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
// Cada tienda con su propia marca, colores, toldo y acomodo (para que no se vean todas iguales)
const SHOP_BRANDS = {
    "24h": [
        { name: "RÁPIDO MART", wall: 0xf4b89a, sign: 0xd9473a, awn: "rayas", floor: "tiles" },
        { name: "LA ESQUINITA", wall: 0xa8dadc, sign: 0x1f8a8a, awn: "inclinado", floor: "wood" },
        { name: "KWIK STOP", wall: 0xf6e3a1, sign: 0x2f6fb3, awn: "plano", floor: "tiles" },
        { name: "MINI SÚPER LUPITA", wall: 0xf2c4ce, sign: 0xe0457b, awn: "rayas", floor: "marble" },
        { name: "PALMAS 24/7", wall: 0xb8e0c2, sign: 0x2a9d6f, awn: "neon", floor: "tiles" },
        { name: "NEÓN MARKET", wall: 0xc9b8e8, sign: 0x7a4fb3, awn: "neon", floor: "wood" }
    ],
    "super": [
        { name: "SUPER BAHÍA", wall: 0x9fd3e6, sign: 0x2f6fb3, awn: "plano", floor: "tiles" },
        { name: "MERCADO TROPICAL", wall: 0xf7d6b5, sign: 0xf28c28, awn: "rayas", floor: "marble" }
    ],
    "gas": [
        { name: "GAS COSTA", wall: 0xf3efe6, sign: 0x1f8a8a, awn: "plano", floor: "tiles", canopy: 0x1f8a8a },
        { name: "PETRO SOL", wall: 0xf6e3a1, sign: 0xd9473a, awn: "plano", floor: "tiles", canopy: 0xf28c28 },
        { name: "GASOLINERA NEÓN", wall: 0xe8e4f2, sign: 0x7a4fb3, awn: "neon", floor: "wood", canopy: 0xe0457b }
    ]
};
const shopVariantN = {};

function createShop(spec) {
    const { type, x, z, w, d, h } = spec;
    let { name, color, signColor } = spec;
    const vi = shopVariantN[type] = (shopVariantN[type] || 0) + 1;
    const brand = SHOP_BRANDS[type] ? SHOP_BRANDS[type][(vi - 1) % SHOP_BRANDS[type].length] : null;
    if (brand) { name = brand.name; color = brand.wall; signColor = brand.sign; }
    const mir = vi % 2 === 0 ? -1 : 1;     // la mitad de las tiendas tienen el acomodo al revés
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
    shop.door = L2W(0, d / 2 + 3.5);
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
    // frente: con ventanas de verdad (se ve el interior de la tienda) si hay espacio
    const hasWin = segW > 2.5;
    for (const sx of [-segC, segC]) {
        if (!hasWin) { box(sx, h / 2, d / 2 - t / 2, segW, h, t, wallMat, true, h); continue; }
        box(sx, 0.65, d / 2 - t / 2, segW, 1.3, t, wallMat, true, h);                 // abajo (el choque cubre toda la altura)
        box(sx, (3.5 + h) / 2, d / 2 - t / 2, segW, h - 3.5, t, wallMat, false);     // arriba
        for (const k of [-1, 1]) box(sx + k * (segW / 2 - 0.3), 2.4, d / 2 - t / 2, 0.6, 2.2, t, wallMat, false);   // a los lados
        box(sx, 1.33, d / 2 + 0.02, segW - 1.1, 0.07, t + 0.12, mat(0xe9e6df), false); // repisa
    }
    box(0, (4.4 + h) / 2, d / 2 - t / 2, DW, h - 4.4, t, wallMat, false);       // dintel
    box(0, 0.06, 0, w - 2 * t, 0.1, d - 2 * t, interiorMat(type === "jewel" ? "marble" : (type === "guns" ? "woodDark" : (brand ? brand.floor : "tiles"))), false);
    void floorColors;
    box(0, hi, 0, w - 2 * t, 0.2, d - 2 * t, mat(0xe8e8e8), false);            // techo interior
    box(0, h + 0.4, 0, w + 1, 0.8, d + 1, mat(0x51545a), false);               // azotea
    const awn = brand ? brand.awn : "plano";
    if (awn === "plano") box(0, 4.7, d / 2 + 1.3, DW + 3, 0.18, 2.6, mat(signColor), false);          // toldo plano
    else if (awn === "rayas" || awn === "inclinado") {
        // toldo inclinado (a rayas o liso) a todo lo ancho de la fachada
        const aw = w - 1.2, stripes = awn === "rayas" ? Math.max(4, Math.round(aw / 1.1)) : 1;
        for (let i = 0; i < stripes; i++) {
            const sw = aw / stripes, sx = -aw / 2 + sw * (i + 0.5);
            const m = box(sx, 4.35, d / 2 + 1.05, sw + 0.01, 0.08, 2.3, mat(i % 2 && awn === "rayas" ? 0xf5f1e6 : signColor), false);
            m.rotation.x = 0.38;
            const f = box(sx, 3.72, d / 2 + 2.12, sw + 0.01, 0.38, 0.05, mat(i % 2 && awn === "rayas" ? 0xf5f1e6 : signColor), false);
            void f;
        }
    } else if (awn === "neon") {
        // marco de neón alrededor de la fachada
        const nm = basic(signColor === 0x7a4fb3 ? 0xff4fa3 : 0x5ff2ff);
        box(0, h - 0.35, d / 2 + 0.12, w - 0.6, 0.12, 0.08, nm, false);
        box(-(w / 2 - 0.35), h / 2, d / 2 + 0.12, 0.12, h - 0.8, 0.08, nm, false);
        box(w / 2 - 0.35, h / 2, d / 2 + 0.12, 0.12, h - 0.8, 0.08, nm, false);
        box(0, 4.7, d / 2 + 0.9, DW + 2, 0.14, 1.8, mat(0x1c1c22), false);
        box(0, 4.6, d / 2 + 1.8, DW + 2, 0.08, 0.06, nm, false);
    }
    // macetas con palmitas junto a la puerta (algunas tiendas)
    if (brand && vi % 3 !== 0) for (const px of [-(DW / 2 + 1.1), DW / 2 + 1.1]) {
        box(px, 0.4, d / 2 + 0.7, 0.9, 0.8, 0.9, mat(0xc9a27c), false);
        g.add(furniturePlant(px, 0.8, d / 2 + 0.7, 0.7));
    }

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

    if (hasWin) {
        for (const sx of [-segC, segC]) {
            box(sx, 2.4, d / 2 - t / 2, segW - 1.2, 2.2, 0.05, shopGlassMat, false);
            box(sx, 2.4, d / 2 - t / 2 + 0.06, 0.06, 2.2, 0.08, mat(0x9aa0a6, { metalness: 0.7, roughness: 0.3 }), false);   // parteluz
        }
    }
    // ----- fachada distinta en cada tienda y letras 3D del local -----
    const fv = (vi + (type === "super" ? 1 : type === "gas" ? 2 : type === "jewel" ? 3 : 0)) % 4;
    const trimM = mat(0xf7f3ea, { roughness: 0.6 });
    const signY = Math.min(h - 1.2, 6.4);
    if (type !== "gas") {
        if (fv === 0) {        // art déco: remate escalonado y aletas
            box(0, h + 1.0, d / 2 - 0.3, w * 0.42, 2.0, 0.6, wallMat, false);
            box(0, h + 2.3, d / 2 - 0.3, w * 0.24, 0.8, 0.6, wallMat, false);
            box(0, h + 2.75, d / 2 - 0.3, w * 0.1, 0.4, 0.6, wallMat, false);
            for (const sx of [-1, 1]) for (const k of [0.36, 0.44]) box(sx * w * k, h / 2 + 1.2, d / 2 + 0.12, 0.35, h - 2.4, 0.25, trimM, false);
            for (const y of [5.2, h - 0.5]) box(0, y, d / 2 + 0.1, w + 0.2, 0.16, 0.35, trimM, false);
        } else if (fv === 1) { // colonial: frontón con teja
            const ped = extrudedShape([[-w / 2, 0], [w / 2, 0], [0, Math.min(3.2, w * 0.16)]], 0.5, wallMat);
            ped.position.set(0, h + Math.min(3.2, w * 0.16) / 2, d / 2 - 0.25);
            g.add(ped);
            const tile = mat(0xb5562f, { roughness: 0.8 });
            const ph = Math.min(3.2, w * 0.16), ang = Math.atan2(ph, w / 2), sl = Math.hypot(ph, w / 2);
            for (const sx of [-1, 1]) { const tl = box(sx * w / 4, h + ph / 2 + 0.15, d / 2 - 0.15, sl + 0.4, 0.22, 0.9, tile, false); tl.rotation.z = -sx * ang; }
            for (const sx of [-1, 1]) box(sx * (w / 2 - 0.4), h / 2, d / 2 + 0.15, 0.8, h, 0.3, trimM, false);
        } else if (fv === 2) { // moderno: banda de metal oscuro para las letras
            box(0, signY, d / 2 + 0.12, w + 0.1, 2.2, 0.25, mat(0x2b2d31, { metalness: 0.6, roughness: 0.35 }), false);
            box(0, h + 0.15, d / 2 + 0.1, w + 0.3, 0.3, 0.4, mat(0x2b2d31, { metalness: 0.6, roughness: 0.35 }), false);
        } else {               // piedra abajo, pilastras y cornisa
            box(0, 0.6, d / 2 + 0.08, w + 0.1, 1.2, 0.2, pbrBoxMat("concreto", 1.2, 0xd9cbb5, 0.9), false);
            for (const sx of [-1, 1]) box(sx * (w / 2 - 0.3), h / 2, d / 2 + 0.12, 0.6, h, 0.3, trimM, false);
            box(0, h - 0.2, d / 2 + 0.35, w + 0.8, 0.45, 0.8, trimM, false);
        }
    }
    const fonts = ["anton", "black", "italic", "sans"];
    const neonShop = awn === "neon";
    const letterCol = type === "jewel" ? 0xd9b356 : (fv === 2 || neonShop ? 0xffffff : signColor);
    const lt = makeLetters(name, {
        height: type === "super" ? 2.6 : 2.0, maxWidth: Math.min(w * 0.8, 15), color: neonShop ? (signColor === 0x7a4fb3 ? 0xff4fa3 : 0x5ff2ff) : letterCol,
        font: type === "jewel" ? "serif" : (type === "guns" ? "black" : fonts[(vi + fv) % fonts.length]), glow: neonShop, metal: type === "jewel",
        sideColor: fv === 2 ? 0x8a8e94 : 0xf2f2f2
    });
    lt.position.set(0, signY, d / 2 + (fv === 2 ? 0.27 : 0.2));
    if (type !== "gas") g.add(lt);
    // algo especial de cada lugar
    if (type === "jewel") {          // diamante gigante que gira en la azotea
        const dm = new THREE.MeshStandardMaterial({ color: 0xbff4ff, metalness: 0.9, roughness: 0.05, emissive: 0x3fb8ff, emissiveIntensity: 0.25, flatShading: true, envMapIntensity: 2.5 });
        nightMats.push({ m: dm, day: 0.25, night: 1.4 });
        const dia = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 0), dm);
        dia.scale.set(1, 1.3, 1);
        dia.position.set(0, h + 4.2, 0);
        g.add(dia);
        spinners.push(dia);
        box(0, h + 1.2, 0, 0.3, 2.4, 0.3, mat(0x8a8e94), false);
    } else if (type === "guns") {    // pistola gigante y tiro al blanco
        const gun = extrudedShape(PISTOL_PTS, 0.35, mat(0x23262b, { metalness: 0.7, roughness: 0.35 }));
        gun.scale.setScalar(1.5);
        gun.position.set(0, h + 1.9, d / 2 - 0.6);
        g.add(gun);
        const tgt = canvasTex(256, 256, (cg) => { for (let i = 0; i < 6; i++) { cg.fillStyle = i % 2 ? "#ffffff" : "#d62c2c"; cg.beginPath(); cg.arc(128, 128, 128 - i * 21, 0, Math.PI * 2); cg.fill(); } });
        const tg = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshStandardMaterial({ map: tgt }));
        tg.position.set(-w / 2 + 2.2, signY, d / 2 + 0.16);
        g.add(tg);
    } else if (type === "super") {   // carrito de neón
        const cart = neonIcon("cart", "#" + new THREE.Color(signColor).lerp(new THREE.Color(0xffffff), 0.3).getHexString(), 4, 4);
        cart.position.set(w / 2 - 3.2, signY + 0.2, d / 2 + 0.2);
        g.add(cart);
    } else if (type === "24h") {     // letreros de neón en las ventanas
        if (segW > 2.5) {
            const ab = neonTextPlane(vi % 2 ? "Abierto 24 h" : "Abierto", vi % 2 ? "#ff3d6e" : "#3dffb0", Math.min(segW - 1.4, 3.4));
            ab.position.set(-segC, 2.7, d / 2 - t / 2 - 0.08);
            g.add(ab);
            const cup = neonIcon(vi % 3 ? "cup" : "beer", "#ffb547", 1.6, 1.6);
            cup.position.set(segC, 2.6, d / 2 - t / 2 - 0.08);
            g.add(cup);
        }
    } else if (type === "gas") {     // poste con los precios
        const px = -w / 2 + 1, pz = d / 2 + 11.5;
        box(px, 3.6, pz - 0.1, 0.4, 7.2, 0.4, mat(0x555a60), true);
        box(px, 6.4, pz, 3.2, 3.6, 0.5, mat(brand && brand.canopy ? brand.canopy : 0x2e7d32), false);
        const prices = canvasTex(256, 256, (cg) => {
            cg.fillStyle = "#111"; cg.fillRect(0, 0, 256, 256);
            cg.font = "bold 30px Arial"; cg.textBaseline = "middle";
            [["MAGNA", "#2ee66b", "23.49"], ["PREMIUM", "#ff4d4d", "25.19"], ["DIÉSEL", "#e8e8e8", "24.80"]].forEach(([n, c, v], i) => {
                cg.fillStyle = "#fff"; cg.fillText(n, 14, 50 + i * 78); cg.fillStyle = c; cg.font = "bold 44px monospace"; cg.fillText(v, 120, 50 + i * 78); cg.font = "bold 30px Arial";
            });
        });
        const pm = new THREE.MeshBasicMaterial({ map: prices });
        const pb = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.6), pm);
        pb.position.set(px, 5.95, pz + 0.26);
        g.add(pb);
        const gl = makeLetters(name, { height: 0.85, maxWidth: 3.0, color: 0xffffff, font: "black", depth: 0.08 });
        gl.position.set(px, 7.75, pz + 0.27);
        g.add(gl);
    }

    // ----- acabados interiores: paredes de yeso, lambrín, zoclo, plafón con luces LED y detalles -----
    {
        const iw = w - 2 * t, idd = d - 2 * t, ix = w / 2 - t - 0.03, iz = d / 2 - t - 0.03;
        const fseg = (iw - DW) / 2;
        const lin = pbrBoxMat("yeso", 2, new THREE.Color(0xffffff).lerp(new THREE.Color(color), 0.16).getHex(), 0.9);
        const wain = type === "guns" ? interiorMat("woodDark") : (type === "jewel" ? interiorMat("marbleDark") : interiorMat("woodLight"));
        // paredes por dentro
        box(-ix, hi / 2, 0, 0.04, hi, idd, lin, false);
        box(ix, hi / 2, 0, 0.04, hi, idd, lin, false);
        box(0, hi / 2, -iz, iw, hi, 0.04, lin, false);
        if (fseg > 0.3) for (const s of [-1, 1]) {
            const cx = s * (DW / 2 + fseg / 2);
            if (!hasWin) { box(cx, hi / 2, iz, fseg, hi, 0.04, lin, false); continue; }
            // por dentro también se deja el hueco de la ventana
            box(cx, 0.65, iz, fseg, 1.3, 0.04, lin, false);
            box(cx, (3.5 + hi) / 2, iz, fseg, hi - 3.5, 0.04, lin, false);
            for (const k of [-1, 1]) box(cx + k * (fseg / 2 - 0.3), 2.4, iz, 0.6, 2.2, 0.04, lin, false);
        }
        // lambrín (parte baja de la pared)
        const wh = type === "jewel" ? 1.0 : 1.15;
        box(-ix + 0.04, wh / 2, 0, 0.05, wh, idd - 0.1, wain, false);
        box(ix - 0.04, wh / 2, 0, 0.05, wh, idd - 0.1, wain, false);
        box(0, wh / 2, -iz + 0.04, iw - 0.1, wh, 0.05, wain, false);
        const dp = [], ep = [];
        const trim = type === "jewel" ? 0xc9a24a : 0x2a2b2f;
        // remate del lambrín y zoclo
        for (const s of [-1, 1]) {
            dp.push(P(UNIT_BOX, trim, s * (ix - 0.07), wh + 0.03, 0, 0, 0, 0, 0.06, 0.06, idd - 0.1));
            dp.push(P(UNIT_BOX, 0x1d1e21, s * (ix - 0.07), 0.07, 0, 0, 0, 0, 0.07, 0.14, idd - 0.1));
        }
        dp.push(P(UNIT_BOX, trim, 0, wh + 0.03, -iz + 0.07, 0, 0, 0, iw - 0.1, 0.06, 0.06));
        dp.push(P(UNIT_BOX, 0x1d1e21, 0, 0.07, -iz + 0.07, 0, 0, 0, iw - 0.1, 0.14, 0.07));
        // plafón: rejilla y paneles LED
        for (let xx = -iw / 2 + 1.2; xx < iw / 2; xx += 1.2) dp.push(P(UNIT_BOX, 0xbfc2c6, xx, hi - 0.11, 0, 0, 0, 0, 0.04, 0.02, idd));
        for (let zz = -idd / 2 + 1.2; zz < idd / 2; zz += 1.2) dp.push(P(UNIT_BOX, 0xbfc2c6, 0, hi - 0.11, zz, 0, 0, 0, iw, 0.02, 0.04));
        const led = type === "jewel" ? 0xfff0d0 : 0xf4f8ff;
        for (let xx = -iw / 2 + 2.4; xx < iw / 2 - 1; xx += 3.6) {
            for (let zz = -idd / 2 + 2.4; zz < idd / 2 - 1; zz += 3.6) ep.push(P(UNIT_BOX, led, xx, hi - 0.125, zz, 0, 0, 0, 1.1, 0.02, 1.1));
        }
        // cámaras de seguridad en las esquinas del fondo
        for (const s of [-1, 1]) {
            dp.push(P(UNIT_CYL, 0xe8e8e8, s * (ix - 0.5), hi - 0.2, -iz + 0.5, 0, 0, 0, 0.06, 0.2, 0.06));
            dp.push(P(SMALL_SPH, 0x111216, s * (ix - 0.5), hi - 0.32, -iz + 0.5, 0, 0, 0, 0.13));
            ep.push(P(SMALL_SPH, 0xff2020, s * (ix - 0.5) + 0.08, hi - 0.3, -iz + 0.42, 0, 0, 0, 0.025));
        }
        // tapete en la entrada
        dp.push(P(UNIT_BOX, 0x2a2c30, 0, 0.12, iz - 1.0, 0, 0, 0, DW - 1, 0.02, 1.6));
        dp.push(P(UNIT_BOX, shade(signColor, 0.8), 0, 0.131, iz - 1.0, 0, 0, 0, DW - 1.6, 0.005, 1.1));
        // letrero de salida
        ep.push(P(UNIT_BOX, 0x22c55e, 0, 4.75, iz - 0.06, 0, 0, 0, 1.2, 0.35, 0.04));
        const store = type === "24h" || type === "gas" || type === "super";
        if (store) {
            // pizarrón de precios detrás de la caja
            const cx = (type === "super" ? 10 : 5) * mir;
            const bm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), priceBoardMat(name, signColor));
            bm.position.set(cx, 3.35, -iz + 0.07);
            g.add(bm);
            dp.push(P(UNIT_BOX, 0x1a1b1e, cx, 3.35, -iz + 0.04, 0, 0, 0, 4.4, 1.5, 0.05));
            // carteles de promociones
            let pi = vi;
            for (const s of [-1, 1]) for (const zz of [-idd * 0.25, idd * 0.15]) {
                const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.65), posterMat(pi++));
                pm.position.set(s * (ix - 0.06), 2.35, zz);
                pm.rotation.y = -s * Math.PI / 2;
                g.add(pm);
            }
            // máquina de café y de granizados
            const kx = -2 * mir, kz = -iz + 0.45;
            dp.push(P(UNIT_BOX, 0x3a3d42, kx, 0.5, kz, 0, 0, 0, 2.2, 1.0, 0.7));
            dp.push(P(UNIT_BOX, 0xd9d6cf, kx, 1.03, kz, 0, 0, 0, 2.3, 0.06, 0.8));
            dp.push(P(UNIT_BOX, 0x1c1c1f, kx - 0.6, 1.45, kz, 0, 0, 0, 0.6, 0.8, 0.5));
            ep.push(P(UNIT_BOX, 0x5ff2ff, kx - 0.6, 1.7, kz + 0.26, 0, 0, 0, 0.35, 0.12, 0.01));
            for (const [ox, c] of [[0.25, 0xe0303a], [0.7, 0x2f8cff]]) {
                dp.push(P(UNIT_BOX, 0x9fa3a8, kx + ox, 1.3, kz, 0, 0, 0, 0.42, 0.5, 0.5));
                dp.push(P(UNIT_CYL, c, kx + ox, 1.75, kz, 0, 0, 0, 0.18, 0.4, 0.18));
            }
            // revistero junto a la entrada
            const rx = -mir * (DW / 2 + 1.3);
            dp.push(P(UNIT_BOX, 0x3a3d42, rx, 0.6, iz - 0.9, 0, 0, 0, 1.4, 1.2, 0.4));
            for (let i = 0; i < 4; i++) dp.push(P(UNIT_BOX, [0xe0457b, 0x2f6fb3, 0xffd23f, 0x2a9d6f][i], rx - 0.5 + i * 0.33, 1.0, iz - 1.12, -0.3, 0, 0, 0.28, 0.38, 0.02));
        } else if (type === "jewel") {
            // pared de terciopelo con luz cálida detrás del mostrador
            box(0, 2.3, -iz + 0.06, 9, 2.4, 0.06, interiorMat("carpet"), false);
            for (const yy of [1.05, 3.55]) ep.push(P(UNIT_BOX, 0xffd78a, 0, yy, -iz + 0.1, 0, 0, 0, 9.2, 0.04, 0.04));
            for (const s of [-1, 1]) {
                dp.push(P(UNIT_BOX, 0xc9a24a, s * 4.65, 2.3, -iz + 0.1, 0, 0, 0, 0.12, 2.6, 0.12));
                // espejos en las paredes
                dp.push(P(UNIT_BOX, 0xdfe8ee, s * (ix - 0.08), 2.4, 0, 0, 0, 0, 0.02, 2.2, 3));
            }
        } else if (type === "guns") {
            // blancos de tiro en las paredes y bandera de rango
            for (const s of [-1, 1]) for (const zz of [-2, 2.5]) {
                dp.push(P(UNIT_BOX, 0xf2efe6, s * (ix - 0.07), 2.3, zz, 0, 0, 0, 0.02, 1.6, 1.0));
                dp.push(P(UNIT_BOX, 0x111111, s * (ix - 0.085), 2.45, zz, 0, 0, 0, 0.02, 0.9, 0.4));
                dp.push(P(SMALL_SPH, 0x111111, s * (ix - 0.085), 3.0, zz, 0, 0, 0, 0.17, 0.2, 0.17));
                ep.push(P(UNIT_BOX, 0xd9473a, s * (ix - 0.09), 2.55, zz, 0, 0, 0, 0.01, 0.12, 0.12));
            }
        }
        const dm = new THREE.Mesh(mergeParts(dp), vcMat);
        dm.receiveShadow = true;
        g.add(dm);
        if (ep.length) g.add(new THREE.Mesh(mergeParts(ep), vcGlow));
    }

    // ----- muebles -----
    function counter(lx, lz, len) {
        box(lx, 0.55, lz, len, 1.1, 1.3, counterMat, true, 3);
        box(lx, 1.15, lz, len + 0.2, 0.12, 1.5, topMat, false);
    }
    function register(lx, lz) {
        box(lx + 1.5, 1.45, lz, 0.7, 0.5, 0.6, mat(0x1c1c1c), false);
        box(lx + 1.5, 1.75, lz - 0.2, 0.5, 0.3, 0.05, basic(0x59e08a), false);
        // cajón de la caja registradora (se abre cuando la robas tú)
        const dr = box(lx + 1.5, 1.26, lz, 0.62, 0.12, 0.5, mat(0x2a2a2a), false);
        dr.userData.z0 = lz;
        shop.drawer = dr;
        shop.cashSpot = { x: lx + 0.2, z: lz + 0.25 };
    }
    function shelf(lx, lz, len, alongZ) {
        box(lx, 0.85, lz, alongZ ? 0.9 : len, 1.7, alongZ ? len : 0.9, darkMat, true, 3).visible = false;
        g.add(furnitureShelfUnit(lx, 0, lz, len, alongZ ? Math.PI / 2 : 0));
    }
    function fridges(lz, len, side) {
        const sd = side || 1;
        box(sd * (-(w / 2 - t) + 0.45), 1.1, lz, 0.8, 2.2, len, interiorMat("fridge"), true, 3);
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
        box(0, 4.85, cz, 15.2, 0.25, 8.7, mat(brand && brand.canopy ? brand.canopy : 0x2e7d32), false);
        for (const px of [-6, 6]) for (const pz of [cz - 3.2, cz + 3.2]) box(px, 2.5, pz, 0.45, 5, 0.45, mat(0xdcdcdc), true, 5);
        for (const px of [-2.6, 2.6]) {
            box(px, 0.15, cz, 1.6, 0.3, 4, mat(0x9a9a94), false);
            box(px, 1.0, cz, 0.7, 1.6, 0.9, mat(0xd84e4e), true, 2);
            box(px, 1.45, cz - 0.46, 0.4, 0.3, 0.02, basic(0x111111), false);
        }
        // nombre en el techo de las bombas
        const cl2 = makeLetters(brand ? brand.name : "GASOLINERA", { height: 0.75, maxWidth: 12, color: 0xffffff, font: "black", depth: 0.05 });
        cl2.position.set(0, 4.85, cz + 4.37);
        g.add(cl2);
    }
    const M = mir;   // 1 o -1: de qué lado queda el mostrador
    if (type === "24h" || type === "gas") {
        counter(5 * M, -3.5, 7);
        register(5 * M - (M < 0 ? 3 : 0), -3.5);
        const gasS = type === "gas";
        shelf(-7 * M, gasS ? 1.8 : 2.2, gasS ? 4.2 : 4.6, true);
        shelf((gasS ? -1.4 : -2.4) * M, gasS ? 0.8 : 0.6, gasS ? 5.4 : 7, true);
        if (!gasS) shelf(8.6 * M, 3, 6, true);
        fridges(gasS ? 1.6 : 1.4, gasS ? 4.6 : 5.6, M);
        g.add(furniturePlant(M * (w / 2 - t - 0.7), 0, d / 2 - t - 0.7, 0.8));
        shop.cashiers.push(npcAt("shop", 5 * M, -5.3, { shirt: brand ? brand.sign : 0xd84e4e }));
        npcAt("shop", -5 * M, 0);
        npcAt("shop", 2 * M, 4);
        shop.regPos = L2W(5 * M, -1.6);
    } else if (type === "super") {
        counter(10 * M, -6.5, 10);
        register(10 * M - (M < 0 ? 3 : 0), -6.5);
        for (const sx of [-12, -8, -4, 0]) shelf(sx * M, 0.5, 11, true);
        fridges(1.3, 12, M);
        shop.cashiers.push(npcAt("shop", 10 * M, -8.6, { shirt: brand ? brand.sign : 0x246c43 }));
        npcAt("shop", -10.5 * M, -1);
        npcAt("shop", -5.5 * M, 1);
        npcAt("shop", 8 * M, 3);
        shop.regPos = L2W(10 * M, -4.2);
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

    shop.g = g;
    if (!shop.cashSpot && shop.regPos) shop.cashSpot = { x: 0, z: -3.2 };
    if (type !== "gas" || true) addShopDoorAndBackRoom({ g, box, L2W, w, d, t, hi, M, type, shop, odd, DW });
    if (cfg && shop.regPos) {
        interactables.push({ pos: shop.regPos, r: 6.5, prompt: () => robPrompt(shop), hold: () => { shop.grabbing = elapsed; } });
    }
    cullables.push(g);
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
    // banco moderno: piedra clara, vidrio templado, aluminio y madera
    const stone = pbrBoxMat("yeso", 2.2, 0xf7f6f2, 0.75);
    const curtain = new THREE.MeshStandardMaterial({ color: 0x6f99ad, roughness: 0.04, metalness: 0.65, transparent: true, opacity: 0.42, envMapIntensity: 1.6 });
    const oak = pbrBoxMat("madera", 1.7, 0xf0d6b8, 0.4);
    const quartz = mat(0xf4f4f1, { roughness: 0.22 });
    const alu = 0xc4c9ce;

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
    wb(-59.7, CY, -40, 0.6, H, 32, stone, true);
    wb(-20.3, CY, -40, 0.6, H, 32, stone, true);
    wb(-40, CY, -55.7, 38.8, H, 0.6, stone, true);
    // fachada principal: muro cortina de vidrio (abajo del piso, concreto)
    wb(-51.2, BASE_Y / 2, -24.3, 16.4, -BASE_Y, 0.6, concrete, true);
    wb(-28.8, BASE_Y / 2, -24.3, 16.4, -BASE_Y, 0.6, concrete, true);
    wb(-51.2, TOP / 2, -24.3, 16.4, TOP, 0.2, curtain, true);
    wb(-28.8, TOP / 2, -24.3, 16.4, TOP, 0.2, curtain, true);
    wb(-40, (4.6 + TOP) / 2, -24.3, 6, TOP - 4.6, 0.2, curtain, true);   // encima de la puerta
    wb(-40, BASE_Y / 2, -24.3, 6, -BASE_Y, 0.6, concrete, true);         // debajo de la puerta (sótano)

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
    wb(-40, TOP - 0.3, -40, 38.8, 0.4, 30.8, mat(0xf6f6f4), false);       // techo interior
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(33.8, 30.6), pbrMat("madera", 33.8 / 1.7, 30.6 / 1.7, { roughness: 0.45 }));
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(-42.4, F2_Y + 0.02, -40);
    scene.add(carpet);
    wb(-40, TOP + 0.3, -40, 41, 0.6, 33, mat(0xe2e2de), false);           // azotea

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
    wb(-25.55, 3.3, -38, 0.3, 6.6, 20, oak, true);
    wb(-25.55, F2_Y + 0.55, -38, 0.3, 1.1, 20, railMat, true);
    wb(-23, F2_Y + 0.55, -28.15, 4.8, 1.1, 0.3, railMat, true);

    // ----- fachada moderna: muro cortina, losas blancas, marquesina volada y letrero LED -----
    {
        const fp = [], fe = [];
        // parteluces verticales de aluminio (sin tapar la puerta)
        for (let x = -59.4; x <= -20.6; x += 1.6) {
            if (Math.abs(x + 40) < 3.1) { fp.push(P(UNIT_BOX, alu, x, (4.6 + TOP) / 2, -24.12, 0, 0, 0, 0.1, TOP - 4.6, 0.22)); continue; }
            fp.push(P(UNIT_BOX, alu, x, TOP / 2, -24.12, 0, 0, 0, 0.1, TOP, 0.22));
        }
        // losas blancas que sobresalen en cada piso
        for (const y of [0.15, F2_Y - 0.1, TOP]) fp.push(P(UNIT_BOX, 0xf7f7f4, -40, y, -23.85, 0, 0, 0, 40.6, y > 1 ? 0.7 : 0.3, 1.1));
        fp.push(P(UNIT_BOX, 0xf7f7f4, -40, TOP + 0.9, -40, 0, 0, 0, 40.8, 1.2, 32.4));
        // marcos de la puerta automática
        for (const x of [-43, -37]) fp.push(P(UNIT_BOX, 0x2b2d31, x, 2.3, -24.15, 0, 0, 0, 0.18, 4.6, 0.3));
        fp.push(P(UNIT_BOX, 0x2b2d31, -40, 4.55, -24.15, 0, 0, 0, 6.2, 0.3, 0.3));
        // marquesina volada con luz por debajo
        fp.push(P(UNIT_BOX, 0xf7f7f4, -40, 5.3, -20.4, 0, 0, 0, 22, 0.5, 7.6));
        fe.push(P(UNIT_BOX, 0xeaf8ff, -40, 5.03, -17.2, 0, 0, 0, 21, 0.04, 0.2));
        for (let x = -49; x <= -31; x += 3) fe.push(P(UNIT_CYL, 0xfff6e0, x, 5.04, -20.6, 0, 0, 0, 0.18, 0.02, 0.18));
        for (const x of [-49.5, -30.5]) {
            fp.push(P(UNIT_CYL, 0x3a3d42, x, 2.55, -17.6, 0, 0, 0, 0.18, 5.1, 0.18));
            addCollider(x - 0.25, x + 0.25, -17.85, -17.35, 5.1);
        }
        // fachadas laterales: franjas de vidrio con aletas blancas
        for (const sx of [-60.05, -19.95]) {
            for (const [y0, y1] of [[0.6, 5.6], [8, 12.6]]) {
                const glass = new THREE.Mesh(boxGeo(0.06, y1 - y0, 29), curtain);
                glass.position.set(sx, (y0 + y1) / 2, -40);
                scene.add(glass);
            }
            for (let z = -55; z <= -25; z += 2.5) fp.push(P(UNIT_BOX, 0xf3f2ee, sx + Math.sign(sx + 40) * 0.25, TOP / 2, z, 0, 0, 0, 0.5, TOP, 0.18));
        }
        const fm = new THREE.Mesh(mergeParts(fp), vcMat);
        fm.castShadow = true; fm.receiveShadow = true;
        scene.add(fm);
        scene.add(new THREE.Mesh(mergeParts(fe), vcGlow));
        // letrero sobre la marquesina y logotipo en lo alto de la fachada
        const sign = makeLetters("BANCO CENTRAL", { height: 1.0, maxWidth: 11, color: 0xffffff, font: "sans", sideColor: 0xb8bcc2, metal: true });
        sign.position.set(-40, 6.55, -16.3);
        scene.add(sign);
        const top = makeLetters("BANCO CENTRAL", { height: 2.4, maxWidth: 17, color: 0x0d2b45, font: "sans", sideColor: 0xc9ccd0, glow: false });
        top.position.set(-40, 11.2, -23.15);
        scene.add(top);
        // plaza: piso de piedra, jardineras con palmas y bolardos
        wb(-40, 0.03, -16.5, 44, 0.08, 15, pbrBoxMat("banqueta", 1.8, 0xffffff, 0.85), false);
        for (const x of [-57, -23]) {
            wb(x, 0.4, -17, 4, 0.8, 4, stone, true);
            wb(x, 0.82, -17, 3.6, 0.05, 3.6, mat(0x4a3b2c), false);
            const palm = furniturePlant(x, 0.8, -17, 2.2);
            scene.add(palm);
        }
        for (let x = -52; x <= -28; x += 3) {
            if (Math.abs(x + 40) < 4) continue;
            const bol = new THREE.Mesh(UNIT_CYL, mat(0x2b2d31, { metalness: 0.6, roughness: 0.3 }));
            bol.scale.set(0.18, 0.9, 0.18); bol.position.set(x, 0.45, -9.6);
            scene.add(bol);
            addCollider(x - 0.2, x + 0.2, -9.8, -9.4, 0.9);
        }
    }

    // ----- vestíbulo moderno (planta baja) -----
    wb(-40, 0.55, -44, 24, 1.1, 1.3, oak, { maxY: 3, shootY: 1.1 });          // mostrador de cajas
    wb(-40, 1.15, -44, 24.2, 0.08, 1.5, quartz, false);
    wb(-40, 1.08, -43.27, 24, 0.03, 0.03, basic(0x9fe8ff), false);
    wb(-40, 1.9, -44.3, 24, 1.4, 0.03, glassMat, false);                       // cristal templado sin marcos
    wb(-40, 2.62, -44.3, 24.2, 0.04, 0.06, mat(0x2b2d31, { metalness: 0.6 }), false);
    for (const px of [-48, -32]) {
        wb(px, F2_Y / 2, -33, 1.2, F2_Y, 1.2, oak, true);                    // columnas forradas de madera
        wb(px, F2_Y - 0.5, -32.38, 0.8, 0.06, 0.04, basic(0xfff3d6), false);
    }
    for (const rx of [-46, -40, -34]) {
        wb(rx, 1.45, -44, 0.7, 0.5, 0.6, mat(0x1c1c1c), false);
        wb(rx, 1.75, -44.2, 0.5, 0.3, 0.05, basic(0x59e08a), false);
        scene.add(furnitureMonitor(rx - 0.8, 1.21, -44.1, Math.PI));
        scene.add(furnitureChair(rx, 0, -46.9, Math.PI));
    }
    {
        // pared de duelas de madera al fondo, con el logo iluminado
        const sp = [];
        for (let x = -58.9; x <= -21.1; x += 0.28) sp.push(P(UNIT_BOX, 0x8a5a36, x, F2_Y / 2 - 0.2, -55.2, 0, 0, 0, 0.12, F2_Y - 0.6, 0.12));
        // tiras LED del techo
        const lp = [];
        for (let z = -52; z <= -27; z += 4) lp.push(P(UNIT_BOX, 0xf4f8ff, -41.6, F2_Y - 0.43, z, 0, 0, 0, 31, 0.03, 0.12));
        for (let z = -52; z <= -27; z += 4) lp.push(P(UNIT_BOX, 0xf4f8ff, -40, TOP - 0.53, z, 0, 0, 0, 34, 0.03, 0.12));
        lp.push(P(UNIT_BOX, 0x5ff2ff, -40, 0.03, -44.95, 0, 0, 0, 24, 0.02, 0.04));
        // techo de la planta baja (con hueco arriba de la rampa al segundo piso)
        const ceilM = mat(0xf7f7f5, { roughness: 0.9 });
        for (const [cx, cz, w, d] of [[-42.35, -40, 33.9, 30.6], [-23.05, -51.65, 4.7, 7.3], [-23.05, -26.35, 4.7, 3.3]]) {
            const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM);
            ceil.rotation.x = Math.PI / 2;
            ceil.position.set(cx, F2_Y - 0.41, cz);
            scene.add(ceil);
        }
        scene.add(new THREE.Mesh(mergeParts(sp), vcMat));
        scene.add(new THREE.Mesh(mergeParts(lp), vcGlow));
        wb(-40, F2_Y / 2 - 0.2, -55.32, 38, F2_Y - 0.6, 0.06, oak, false);
    }
    // sala de espera: sillones grises, mesas redondas y pantallas
    scene.add(furnitureSofa(-51.5, 0, -29.5, 0, 0x8a8f96));
    scene.add(furnitureSofa(-28.5, 0, -29.5, 0, 0x8a8f96));
    for (const tx of [-51.5, -28.5]) {
        wb(tx, 0.22, -31.2, 1.6, 0.44, 1.0, quartz, false);
    }
    for (const [px, pz] of [[-54, -26], [-26.5, -26], [-54, -43], [-26.5, -43]]) scene.add(furniturePlant(px, 0, pz, 1.3));
    for (const sx of [-42.2, -37.8]) scene.add(furnitureStanchion(sx, 0, -38.5, 5, Math.PI / 2));
    for (const lx of [-46, -34]) for (const lz of [-30, -38]) scene.add(furnitureLamp(lx, F2_Y - 0.4, lz));
    const logo = makeSign("BANCO CENTRAL", 0x0d2b45, 8);
    logo.position.set(-40, 4.6, -55.05);
    scene.add(logo);
    wb(-40, 4.6, -55.12, 8.6, 2.4, 0.05, basic(0xbfe9ff), false);
    for (const [sx, ry] of [[-59.3, Math.PI / 2], [-20.7, -Math.PI / 2]]) {
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), bankScreen());
        scr.position.set(sx, 2.6, -31);
        scr.rotation.y = ry;
        scene.add(scr);
        wb(sx, 2.6, -31, 0.08, 1.95, 3.35, mat(0x111214), false);
    }
    createAtm(-48, -25.1, 0);

    const shop = {
        type: "bank", name: "BANCO", x: -40, z: -40, cfg: SHOP_CFG.bank,
        bounds: { minX: -60, maxX: -20, minZ: -56, maxZ: -24, minY: -1, maxY: 3.5 },
        cashiers: [], guards: [], staff: [], regPos: v3(-40, 0, -41.5),
        tillTotal: 0, left: 0, pending: 0, resetAt: 0, alarmed: false, called: false, threatT: 0, grabbing: -10
    };
    shop.tillTotal = shop.left = Math.round(rnd(shop.cfg.till[0], shop.cfg.till[1]) / 10) * 10;
    shop.door = v3(-40, 0, -18);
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

    bankVault = { open: false, doorCol, hinge, bomb: null, piles, gateOpen: false, drill: null };
    interactables.push({
        pos: v3(-40, 0, -45.2), y: BASE_Y, r: 3,
        prompt: () => {
            const v = bankVault;
            if (v.open) return null;
            if (v.bomb) return "¡Aléjate! La carga va a explotar";
            if (v.drill) return v.drill.jam ? "E: arreglar el taladro" : "Taladrando… " + Math.floor(v.drill.p * 100) + "% (vigila a los guardias)";
            if (inv.drill > 0) return "E: poner el taladro en la bóveda (silencioso)" + (inv.bombs > 0 ? " · B: carga explosiva (avisa a la policía)" : "");
            if (inv.bombs > 0) return "E: colocar la carga explosiva (avisa a la policía)";
            return "Bóveda cerrada: necesitas un taladro (en el golpe) o una carga explosiva (Armería)";
        },
        use: () => {
            const v = bankVault;
            if (v.open || v.bomb) return;
            if (v.drill) { if (v.drill.jam) { v.drill.jam = false; mechClick(1400, 0.3); mechClick(900, 0.3, 0.2, 0.05); toast("🔧 Taladro arreglado", 1.5); } return; }
            if (inv.drill > 0) placeDrill(); else plantBomb();
        }
    });
    createBankExtras(shop, staffAt, wb, steel, dark, goldM, cashM, concrete);
}

// ---------- extras del banco: clientes, tarjeta del gerente, reja, taladro y un sótano con más vida ----------
function createBankExtras(shop, staffAt, wb, steel, dark, goldM, cashM, concrete) {
    // clientes en la fila y en la sala de espera (también son rehenes)
    const shirts = [0x2f6fdc, 0xd84e4e, 0x42a477, 0xe6ad37];
    [[-40, -36.6, Math.PI], [-40, -35.4, Math.PI], [-51.5, -31.4, 0.3], [-29, -32.2, -0.4]].forEach(([x, z, ry], i) => staffAt(x, z, ry, { shirt: shirts[i] }));
    // tarjeta del gerente en su escritorio (segundo piso)
    const card = new THREE.Mesh(boxGeo(0.09, 0.01, 0.055), mat(0x1d6fd6, { metalness: 0.3 }));
    card.position.set(-49.6, F2_Y + 0.79, -45.9);
    card.rotation.y = 0.4;
    scene.add(card);
    const cardGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture(), color: 0x4aa8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    cardGlow.scale.setScalar(0.35);
    card.add(cardGlow);
    bankVault.card = card;
    interactables.push({
        pos: v3(-49.8, 0, -44.9), y: F2_Y, r: 2.2,
        prompt: () => card.visible ? "E: tomar la tarjeta del gerente" : null,
        use: () => { if (!card.visible) return; card.visible = false; inv.bankCard = 1; toast("💳 Tienes la tarjeta del gerente: abre la reja del sótano", 3); tone(1200, 0.08, 0.05, "sine"); }
    });
    // reja con lector de tarjeta frente a la bóveda
    const bars = [];
    const barC = 0x3a3d42;
    const runBars = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.16);
        for (let i = 0; i <= n; i++) { const t = i / n; bars.push(P(UNIT_CYL, barC, x0 + (x1 - x0) * t, BASE_Y + 1.7, z0 + (z1 - z0) * t, 0, 0, 0, 0.025, 3.4, 0.025)); }
        for (const y of [0.1, 1.7, 3.3]) bars.push(P(UNIT_BOX, barC, (x0 + x1) / 2, BASE_Y + y, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2, 0, len, 0.08, 0.08));
    };
    runBars(-45, -43.6, -42, -43.6);
    runBars(-38, -43.6, -35, -43.6);
    runBars(-45, -43.6, -45, -46.4);
    runBars(-35, -43.6, -35, -46.4);
    const bm = new THREE.Mesh(mergeParts(bars), vcMat);
    scene.add(bm);
    const gate = new THREE.Group();
    const gp = [];
    for (let i = 0; i <= 24; i++) gp.push(P(UNIT_CYL, barC, -42 + i * (4 / 24), BASE_Y + 1.7, -43.6, 0, 0, 0, 0.025, 3.4, 0.025));
    for (const y of [0.1, 1.7, 3.3]) gp.push(P(UNIT_BOX, barC, -40, BASE_Y + y, -43.6, 0, 0, 0, 4, 0.08, 0.08));
    gate.add(new THREE.Mesh(mergeParts(gp), vcMat));
    scene.add(gate);
    const cols = [
        addCollider(-45, -42, -43.7, -43.5, BASE_Y + 3.4, { minY: BASE_Y, shoot: false }),
        addCollider(-38, -35, -43.7, -43.5, BASE_Y + 3.4, { minY: BASE_Y, shoot: false }),
        addCollider(-45.1, -44.9, -46.4, -43.6, BASE_Y + 3.4, { minY: BASE_Y, shoot: false }),
        addCollider(-35.1, -34.9, -46.4, -43.6, BASE_Y + 3.4, { minY: BASE_Y, shoot: false })
    ];
    const gateCol = addCollider(-42, -38, -43.7, -43.5, BASE_Y + 3.4, { minY: BASE_Y, shoot: false });
    const reader = new THREE.Group();
    reader.add(new THREE.Mesh(boxGeo(0.18, 0.28, 0.06), mat(0x1c1c1c)));
    const led = new THREE.Mesh(boxGeo(0.06, 0.03, 0.02), basic(0xff2020));
    led.position.set(0, 0.09, 0.035);
    reader.add(led);
    reader.position.set(-37.5, BASE_Y + 1.35, -43.45);
    scene.add(reader);
    Object.assign(bankVault, { gate, gateCol: [gateCol], gateLed: led });
    interactables.push({
        pos: v3(-37.6, 0, -42.6), y: BASE_Y, r: 2.2,
        prompt: () => bankVault.gateOpen ? null : inv.bankCard ? "E: pasar la tarjeta del gerente" : "Reja cerrada: necesitas la tarjeta del gerente (está en el segundo piso)",
        use: () => {
            if (bankVault.gateOpen || !inv.bankCard) return;
            bankVault.gateOpen = true;
            gateCol.on = false;
            led.material = basic(0x20ff60);
            tone(1500, 0.08, 0.05, "sine"); tone(1900, 0.1, 0.05, "sine", 0.1);
            mechClick(700, 0.3, 0.2, 0.08);
            netEmit("bankGate", {});
        }
    });
    // ----- sótano con más detalle -----
    const B = BASE_Y, dp = [], gl = [];
    // franjas amarillas en el piso y cinta de seguridad alrededor de la bóveda
    for (const x of [-46, -34]) dp.push(P(UNIT_BOX, 0xf2c200, x, B + 0.012, -35, 0, 0, 0, 0.15, 0.02, 20));
    for (let i = 0; i < 12; i++) dp.push(P(UNIT_BOX, i % 2 ? 0x161616 : 0xf2c200, -42.6 + i * 0.47, B + 0.013, -43.3, 0, 0, 0, 0.47, 0.02, 0.3));
    // zoclo oscuro en las paredes
    dp.push(P(UNIT_BOX, 0x3b3e44, -59.35, B + 0.6, -36, 0, 0, 0, 0.1, 1.2, 21));
    dp.push(P(UNIT_BOX, 0x3b3e44, -20.65, B + 0.6, -36, 0, 0, 0, 0.1, 1.2, 21));
    // tubos y charolas de cables en el techo
    for (const [z, c, r] of [[-28.5, 0x9aa0a6, 0.12], [-29.1, 0xb8322e, 0.08], [-41.5, 0x9aa0a6, 0.14], [-42.2, 0x2e7d32, 0.07]]) dp.push(P(UNIT_CYL, c, -40, -0.9, z, 0, 0, Math.PI / 2, r, 38, r));
    dp.push(P(UNIT_BOX, 0x6b7077, -40, -0.75, -35, 0, 0, 0, 38, 0.05, 0.5));
    for (let x = -56; x <= -24; x += 4) dp.push(P(UNIT_BOX, 0x6b7077, x, -0.62, -35, 0, 0, 0, 0.05, 0.25, 0.05));
    // lámparas de pared
    for (const x of [-52, -44, -36, -28]) { dp.push(P(UNIT_BOX, 0x2b2d31, x, B + 3.6, -46.32, 0, 0, 0, 0.6, 0.18, 0.12)); gl.push(P(UNIT_BOX, 0xfff0c8, x, B + 3.55, -46.25, 0, 0, 0, 0.5, 0.06, 0.04)); }
    // mesa de seguridad con monitores
    dp.push(P(UNIT_BOX, 0x4a4d52, -27, B + 0.75, -29.5, 0, 0, 0, 2.8, 0.06, 1.1));
    dp.push(P(UNIT_BOX, 0x3a3d42, -27, B + 0.38, -29.9, 0, 0, 0, 2.6, 0.74, 0.08));
    for (const x of [-28, -27, -26]) { dp.push(P(UNIT_BOX, 0x151515, x, B + 1.15, -29.85, 0, 0, 0, 0.8, 0.5, 0.05)); gl.push(P(UNIT_BOX, x === -27 ? 0x5ad1ff : 0x7dffb0, x, B + 1.15, -29.82, 0, 0, 0, 0.72, 0.42, 0.01)); }
    scene.add(furnitureChair(-27, B, -28.6, 0));
    // carritos de dinero
    for (const [x, z] of [[-50.5, -29.5], [-48.6, -29.2], [-31, -45]]) {
        dp.push(P(UNIT_BOX, 0x9aa0a6, x, B + 0.75, z, 0, 0, 0, 1.2, 0.05, 0.7));
        dp.push(P(UNIT_BOX, 0x9aa0a6, x, B + 0.25, z, 0, 0, 0, 1.2, 0.05, 0.7));
        for (const [ox, oz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) { dp.push(P(UNIT_CYL, 0x9aa0a6, x + ox, B + 0.5, z + oz, 0, 0, 0, 0.02, 0.55, 0.02)); dp.push(P(UNIT_SPH, 0x1a1a1a, x + ox, B + 0.07, z + oz, 0, 0, 0, 0.07, 0.07, 0.07)); }
        for (let i = 0; i < 6; i++) dp.push(P(UNIT_BOX, 0x7ea36a, x - 0.4 + (i % 3) * 0.4, B + 0.86 + Math.floor(i / 3) * 0.13, z - 0.12 + (i % 2) * 0.24, 0, 0, 0, 0.32, 0.12, 0.16));
    }
    // estantes con bolsas de valores
    for (const z of [-30, -34, -38]) {
        for (const y of [0.4, 1.3, 2.2]) dp.push(P(UNIT_BOX, 0x6b7077, -58.6, B + y, z, 0, 0, 0, 0.9, 0.05, 2.6));
        for (const dz of [-1.25, 1.25]) dp.push(P(UNIT_BOX, 0x4a4d52, -58.6, B + 1.3, z + dz, 0, 0, 0, 0.9, 2.6, 0.05));
        for (const y of [0.4, 1.3, 2.2]) for (let k = 0; k < 4; k++) dp.push(P(UNIT_SPH, k % 2 ? 0x4b5a3a : 0x5a5045, -58.6, B + y + 0.28, z - 0.9 + k * 0.6, 0, 0, 0, 0.28, 0.25, 0.24));
    }
    // mesa de conteo con máquina contadora de billetes
    dp.push(P(UNIT_BOX, 0xd8d4c8, -33, B + 0.8, -38, 0, 0, 0, 2.2, 0.06, 1.0));
    for (const [ox, oz] of [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]]) dp.push(P(UNIT_BOX, 0x6b7077, -33 + ox, B + 0.4, -38 + oz, 0, 0, 0, 0.06, 0.8, 0.06));
    dp.push(P(UNIT_BOX, 0x2b2d31, -33.5, B + 1.0, -38, 0, 0, 0, 0.45, 0.32, 0.4));
    for (let i = 0; i < 5; i++) dp.push(P(UNIT_BOX, 0x7ea36a, -32.6 + (i % 3) * 0.3, B + 0.9 + Math.floor(i / 3) * 0.1, -38.2 + (i % 2) * 0.3, 0, (i % 3) * 0.3, 0, 0.26, 0.09, 0.13));
    // marco con franjas de peligro alrededor de la puerta de la bóveda
    for (let i = 0; i < 14; i++) {
        const c = i % 2 ? 0x161616 : 0xf2c200;
        dp.push(P(UNIT_BOX, c, -42.35, B + 0.2 + i * 0.4, -46.35, 0, 0, 0, 0.3, 0.4, 0.1));
        dp.push(P(UNIT_BOX, c, -37.65, B + 0.2 + i * 0.4, -46.35, 0, 0, 0, 0.3, 0.4, 0.1));
    }
    // cámaras de seguridad en las esquinas
    for (const [x, z, ry] of [[-58.8, -25.5, -0.7], [-21.2, -25.5, 0.7], [-21.2, -45.8, 2.4]]) {
        dp.push(P(UNIT_BOX, 0xe8e8e8, x, -1.0, z, 0, ry, 0, 0.18, 0.18, 0.45));
        gl.push(P(UNIT_BOX, 0xff2020, x + Math.sin(ry) * -0.25, -1.0, z + Math.cos(ry) * -0.25, 0, ry, 0, 0.04, 0.04, 0.02));
    }
    // dentro de la bóveda: lingotes en anaqueles, bolsas con dinero y luces
    for (const x of [-57.5, -22.5]) for (const y of [0.9, 1.8, 2.7]) {
        dp.push(P(UNIT_BOX, 0x8d9096, x, B + y, -51.2, 0, 0, 0, 1.4, 0.06, 6));
        for (let k = 0; k < 10; k++) dp.push(P(UNIT_BOX, 0xd4af37, x - 0.3 + (k % 2) * 0.6, B + y + 0.09, -53.8 + k * 0.55, 0, 0, 0, 0.45, 0.12, 0.22));
    }
    for (const [x, z] of [[-40, -51], [-44, -50], [-36, -50.4]]) {
        dp.push(P(UNIT_SPH, 0x5a5045, x, B + 0.4, z, 0, 0, 0, 0.45, 0.4, 0.4));
        dp.push(P(UNIT_CYL, 0x3b342c, x, B + 0.82, z, 0, 0, 0, 0.1, 0.12, 0.1));
        gl.push(P(UNIT_BOX, 0x7ea36a, x + 0.2, B + 0.75, z - 0.35, 0, 0.3, 0, 0.3, 0.06, 0.14));
    }
    for (const x of [-52, -40, -28]) gl.push(P(UNIT_BOX, 0xfff3d0, x, -0.62, -51, 0, 0, 0, 5, 0.04, 0.25));
    const dm = new THREE.Mesh(mergeParts(dp), vcMat);
    dm.castShadow = true; dm.receiveShadow = true;
    scene.add(dm);
    scene.add(new THREE.Mesh(mergeParts(gl), vcGlow));
    // colisiones de lo nuevo
    addCollider(-28.4, -25.6, -30.1, -28.9, B + 1.0, { minY: B });
    addCollider(-34.1, -31.9, -38.5, -37.5, B + 1.2, { minY: B });
    addCollider(-59.1, -58.1, -39.4, -28.6, B + 2.6, { minY: B });
    const vs = makeSign("BÓVEDA", 0x1d1f24, 3.4);
    vs.position.set(-40, B + 5.0, -46.38);
    scene.add(vs);
    // techo del sótano: concreto (antes se veía la madera del piso de arriba)
    const ceilM = mat(0x8e9196, { roughness: 0.95 });
    for (const [cx, cz, w, d] of [[-37.8, -40, 34.4, 30.8], [-57.2, -50.7, 4.4, 9.4], [-57.2, -26.3, 4.4, 3.4]]) {
        const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM);
        c.rotation.x = Math.PI / 2;
        c.position.set(cx, -0.42, cz);
        scene.add(c);
    }
    const lightV = new THREE.PointLight(0xffe2a8, 18, 16, 1.6);
    lightV.position.set(-40, B + 4.5, -51);
    scene.add(lightV);
}

// ---------- miradores para francotiradores cerca del banco ----------
// Andamios de 11 m con costales de arena: desde arriba cuidas la entrada mientras tu banda roba.
function createSniperNests() {
    const H = 11;
    for (const [x, z, ry] of [[-70, -5, -0.6], [-10, -5, 0.6]]) {
        const parts = [], pole = 0x8a8f96, wood = 0x9a7650;
        for (const [ox, oz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) parts.push(P(UNIT_CYL, pole, x + ox, H / 2, z + oz, 0, 0, 0, 0.06, H, 0.06));
        for (let y = 2; y < H; y += 2.2) {
            for (const [ox, oz, w, d] of [[0, -1.5, 3, 0.06], [0, 1.5, 3, 0.06], [-1.5, 0, 0.06, 3], [1.5, 0, 0.06, 3]]) parts.push(P(UNIT_BOX, pole, x + ox, y, z + oz, 0, 0, 0, w, 0.06, d));
            parts.push(P(UNIT_BOX, pole, x, y + 1.1, z - 1.5, 0, 0, 0.62, 3.6, 0.05, 0.05));
            parts.push(P(UNIT_BOX, pole, x - 1.5, y + 1.1, z, 0.62, 0, 0, 0.05, 0.05, 3.6));
        }
        parts.push(P(UNIT_BOX, wood, x, H - 0.08, z, 0, 0, 0, 3.4, 0.16, 3.4));
        // escalera (lado de la calle)
        for (const sx of [-0.3, 0.3]) parts.push(P(UNIT_BOX, 0xd0a020, x + sx, H / 2, z + 1.75, 0, 0, 0, 0.06, H, 0.06));
        for (let y = 0.4; y < H; y += 0.35) parts.push(P(UNIT_BOX, 0xd0a020, x, y, z + 1.75, 0, 0, 0, 0.6, 0.04, 0.04));
        // costales de arena alrededor (con hueco para la escalera)
        for (let i = 0; i < 6; i++) {
            const t = -1.4 + i * 0.56;
            parts.push(P(UNIT_SPH, 0xb9a37a, x + t, H + 0.18, z - 1.45, 0, 0, 0, 0.3, 0.17, 0.2));
            parts.push(P(UNIT_SPH, 0xb9a37a, x + t + 0.28, H + 0.48, z - 1.45, 0, 0, 0, 0.3, 0.17, 0.2));
            parts.push(P(UNIT_SPH, 0xb9a37a, x - 1.45, H + 0.18, z + t, 0, 0, 0, 0.2, 0.17, 0.3));
            parts.push(P(UNIT_SPH, 0xb9a37a, x + 1.45, H + 0.18, z + t, 0, 0, 0, 0.2, 0.17, 0.3));
        }
        // caja del rifle
        parts.push(P(UNIT_BOX, 0x3d4a2f, x + 0.6, H + 0.15, z + 0.4, 0, 0.3, 0, 1.3, 0.25, 0.4));
        parts.push(P(UNIT_BOX, 0xd0a020, x + 0.6, H + 0.28, z + 0.4, 0, 0.3, 0, 0.3, 0.02, 0.1));
        const m = new THREE.Mesh(mergeParts(parts), vcMat);
        m.castShadow = true;
        scene.add(m);
        addCollider(x - 1.6, x + 1.6, z - 1.6, z + 1.6, H, { shoot: false });
        platforms.push({ minX: x - 1.7, maxX: x + 1.7, minZ: z - 1.7, maxZ: z + 1.7, y0: H });
        addCollider(x - 1.7, x + 1.7, z - 1.75, z - 1.25, H + 0.65, { minY: H, shootY: H + 0.65 });
        addCollider(x - 1.75, x - 1.25, z - 1.7, z + 1.7, H + 0.4, { minY: H, shootY: H + 0.4 });
        addCollider(x + 1.25, x + 1.75, z - 1.7, z + 1.7, H + 0.4, { minY: H, shootY: H + 0.4 });
        mapIcons.push({ x, z, type: "nest" });
        const nest = { x, z, H, takenAt: -999 };
        interactables.push({
            pos: v3(x, 0, z + 2.6), r: 1.8,
            prompt: () => "E: subir al mirador de francotirador",
            use: () => { player.position.set(x, H + 0.05, z + 0.6); velocityY = 0; mechClick(900, 0.2); }
        });
        interactables.push({
            pos: v3(x, 0, z + 1.1), y: H, r: 1.0,
            prompt: () => "E: bajar del mirador",
            use: () => { player.position.set(x, 0, z + 2.9); velocityY = 0; }
        });
        interactables.push({
            pos: v3(x + 0.6, 0, z + 0.2), y: H, r: 1.4,
            prompt: () => elapsed - nest.takenAt < 120 ? "Ya tomaste lo de esta caja (vuelve en un rato)" : "E: tomar el rifle de francotirador y balas",
            use: () => {
                if (elapsed - nest.takenAt < 120) return;
                nest.takenAt = elapsed;
                inv.owned.sniper = true;
                inv.reserve.sniper = (inv.reserve.sniper || 0) + 20;
                if (!inv.mag.sniper) inv.mag.sniper = WEAPONS.sniper.mag;
                mechClick(1500, 0.25); mechClick(2300, 0.25, 0.15);
                toast("🎯 Rifle de francotirador listo (tecla del arma). Cuida la entrada del banco", 3.5);
                saveGame();
            }
        });
    }
}

// ---------- el taladro de la bóveda (silencioso, pero se atora) ----------
function placeDrill() {
    const v = bankVault;
    if (!v || v.open || v.drill || inv.drill <= 0) return;
    inv.drill--;
    const g = new THREE.Group();
    const body = new THREE.Mesh(boxGeo(0.5, 0.45, 0.8), mat(0x1f5fb5, { metalness: 0.3, roughness: 0.5 }));
    g.add(body);
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.6, 10), mat(0xc9ccd1, { metalness: 0.9, roughness: 0.25 }));
    bit.rotation.x = Math.PI / 2; bit.position.z = -0.65;
    g.add(bit);
    for (const [x, ry] of [[-0.35, 0.4], [0.35, -0.4]]) {
        const leg = new THREE.Mesh(boxGeo(0.06, 1.9, 0.06), mat(0x3a3d42, { metalness: 0.6 }));
        leg.position.set(x, -1.0, 0.3); leg.rotation.set(-0.25, 0, ry * 0.3); g.add(leg);
    }
    const screen = new THREE.Mesh(boxGeo(0.3, 0.16, 0.02), basic(0x3dffb0));
    screen.position.set(0, 0.1, 0.41);
    g.add(screen);
    g.position.set(-40, BASE_Y + 2.1, -45.1);
    scene.add(g);
    v.drill = { mesh: g, bit, screen, p: 0, jam: false, jams: [0.33 + Math.random() * 0.1, 0.68 + Math.random() * 0.1], snd: 0 };
    toast("🔩 Taladro puesto: tarda un rato y a veces se atora (vigila que no te lleguen los guardias)", 4);
    // los guardias del sótano lo oyen
    for (const n of npcs) if (n.alive && n.kind === "guard" && n.group.position.y < -2) n.alerted = true;
    netEmit("drill", {});
}
function updateDrill(dt) {
    const v = bankVault;
    if (!v || !v.drill) return;
    const d = v.drill;
    if (v.open) { scene.remove(d.mesh); v.drill = null; return; }
    if (!d.jam) {
        d.p = Math.min(1, d.p + dt / 70);
        d.bit.rotation.y += dt * 40;
        d.mesh.position.x = -40 + (Math.random() - 0.5) * 0.008;
        if (d.jams.length && d.p >= d.jams[0]) {
            d.jams.shift(); d.jam = true;
            toast("⚠ ¡El taladro se atoró! Ve a arreglarlo (E)", 3);
            tone(220, 0.4, 0.06, "square");
        }
        d.snd -= dt;
        if (d.snd <= 0 && actx) {
            d.snd = 0.12;
            const b = spatialBus(d.mesh.position, 45, 0.7);
            if (b) { noiseHit(b.t0, 0.14, 0.25, "bandpass", 2600, 3, b.in); thump(b.t0, 180, 150, 0.12, 0.06, b.in); }
        }
        if (Math.random() < dt * 20) burst(v3(-40, BASE_Y + 2.1, -45.75), 0xffc060, 2, 2, 0.02, 0.2, 0.5);
    }
    d.screen.material.color.setHex(d.jam ? (Math.floor(elapsed * 4) % 2 ? 0xff2020 : 0x400000) : 0x3dffb0);
    if (d.p >= 1) {
        v.open = true;
        v.doorCol.on = false;
        netEmit("vault", {});
        mechClick(500, 0.5, 0, 0.1); thump(actx ? actx.currentTime : 0, 120, 60, 0.4, 0.5);
        toast("🔓 ¡La bóveda está abierta! Sin explosiones, sin alarma", 4);
    }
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

// ---------- AUTOS HECHOS EN BLENDER (autos.glb) ----------
// Tres clases: DEPORTIVOS (2 jugadores), NORMALES (4) y GRANDES (6 a 8).
// Cada modelo trae del archivo sus asientos (dónde se sienta cada jugador).
let AUTOS = null;
const CAR_CLASS = {
    deportivo: { name: "Deportivo", icon: "🏎" }, normal: { name: "Normal", icon: "🚗" }, grande: { name: "Grande", icon: "🚐" }
};
// velocidad máxima y clase de cada modelo (respaldo por si el archivo no trae datos)
const MODEL_INFO = {
    sedan: { cls: "normal", speed: 35, name: "Sedán", seats: 4 }, compacto: { cls: "normal", speed: 33, name: "Compacto", seats: 4 },
    taxi: { cls: "normal", speed: 35, name: "Taxi", seats: 4 }, patrulla: { cls: "normal", speed: 37, name: "Patrulla", seats: 4 },
    descapotable: { cls: "normal", speed: 42, name: "Descapotable", seats: 4 },
    deportivo: { cls: "deportivo", speed: 50, name: "Deportivo", seats: 2 }, muscle: { cls: "deportivo", speed: 46, name: "Muscle", seats: 2 },
    super: { cls: "deportivo", speed: 58, name: "Superdeportivo", seats: 2 },
    suv: { cls: "grande", speed: 38, name: "Camioneta", seats: 6 }, van: { cls: "grande", speed: 31, name: "Minibús", seats: 8 },
    pickup: { cls: "grande", speed: 36, name: "Pickup", seats: 6 }
};
// Para dibujar menos: las piezas se juntan en 5 grupos (pintura, vidrio, luces, metal y lo demás)
const CAR_GROUP = { pintura: "pintura", vidrio: "vidrio", faro: "luz", calavera: "luz", naranja: "luz", taxi: "luz", cromo: "metal", rin: "metal", freno: "metal" };
const carGroupMats = {};
function carGroupMat(group, src) {
    if (carGroupMats[group]) return carGroupMats[group];
    let m;
    if (group === "pintura") { m = src.clone(); m.roughness = 0.22; m.metalness = 0.45; m.envMapIntensity = 1.2; }
    else if (group === "vidrio") m = new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: 0.03, metalness: 0.35, envMapIntensity: 1.5, transparent: true, opacity: 0.38, depthWrite: false });
    else if (group === "luz") m = new THREE.MeshBasicMaterial({ vertexColors: true });
    else if (group === "metal") m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.9, envMapIntensity: 1.3 });
    else m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 });
    carGroupMats[group] = m;
    return m;
}
const autosReady = (async () => {
    try {
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const { mergeGeometries } = await import("three/addons/utils/BufferGeometryUtils.js");
        const gltf = await new GLTFLoader().loadAsync("autos.glb");
        gltf.scene.updateMatrixWorld(true);
        const models = {};
        for (const node of gltf.scene.children) {
            if (!node.name.startsWith("C_")) continue;
            const name = node.name.slice(2);
            const inv = node.matrixWorld.clone().invert(), buckets = {};
            node.traverse((m) => {
                if (!m.isMesh) return;
                const role = (m.material.name || "").replace("car_", "");
                const group = CAR_GROUP[role] || "mate";
                const geo = m.geometry.clone();
                geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
                for (const key of Object.keys(geo.attributes)) if (key !== "position" && key !== "normal") geo.deleteAttribute(key);
                if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
                if (group !== "pintura" && group !== "vidrio") {
                    const c = m.material.color.clone();
                    if (role === "faro") c.setRGB(1.6, 1.55, 1.35);
                    else if (role === "calavera") c.setRGB(1.0, 0.06, 0.05);
                    else if (role === "naranja") c.setRGB(1.0, 0.45, 0.05);
                    else if (role === "taxi") c.setRGB(1.0, 0.82, 0.15);
                    const n = geo.attributes.position.count, col = new Float32Array(n * 3);
                    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
                    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
                }
                (buckets[group] = buckets[group] || { geos: [], src: m.material, lights: [] }).geos.push(geo);
            });
            const parts = [];
            for (const group in buckets) {
                const bk = buckets[group];
                const geo = bk.geos.length > 1 ? mergeGeometries(bk.geos) : bk.geos[0];
                geo.computeBoundingSphere();
                parts.push({ geo, mat: carGroupMat(group, bk.src), role: group });
            }
            const ex = node.userData || {};
            const info = Object.assign({}, MODEL_INFO[name] || MODEL_INFO.sedan);
            if (ex.clase) info.cls = ex.clase;
            if (ex.nombre) info.name = ex.nombre;
            // asientos: (x, adelante, altura) de Blender -> (x, atrás, altura) del juego
            if (Array.isArray(ex.asientos) && ex.asientos.length >= 3) {
                info.seatList = [];
                for (let i = 0; i + 2 < ex.asientos.length; i += 3) info.seatList.push([ex.asientos[i], -ex.asientos[i + 1], ex.asientos[i + 2]]);
                info.seats = info.seatList.length;
            }
            if (ex.L) { info.hl = ex.L / 2; info.hw = ex.W / 2 + 0.05; }
            models[name] = { parts, info };
        }
        if (models.sedan) AUTOS = models;
    } catch (err) {
        console.warn("No se pudo cargar autos.glb; se usan los autos de antes.", err);
    }
})();
// modelo de Blender para cada tipo de auto del juego
const CAR_MODEL = { police: "patrulla", fbi: "suv", suv: "suv", muscle: "muscle", sport: "deportivo", super: "super" };
const CIVIL_MODELS = ["sedan", "sedan", "compacto", "compacto", "pickup", "van", "taxi", "descapotable", "sedan", "suv"];
const OLD_SEATS = [[-0.45, 0.2, 0.12], [0.45, 0.2, 0.12], [-0.45, 1.25, 0.12], [0.45, 1.25, 0.12]];
function modelFor(kind, variant, model) {
    if (model && AUTOS && AUTOS[model]) return model;
    return kind === "car" ? CIVIL_MODELS[(variant || 0) % CIVIL_MODELS.length] : CAR_MODEL[kind];
}
// Datos del modelo (clase, asientos, tamaño); sirve aunque no haya archivo
function carInfo(model) {
    const m = AUTOS && model && AUTOS[model];
    if (m) return m.info;
    return MODEL_INFO[model] || { cls: "normal", speed: 34, name: "Auto", seats: 4 };
}
function carSeatList(model) {
    const info = carInfo(model);
    return info.seatList || OLD_SEATS.slice(0, Math.min(4, info.seats || 4));
}
const paintCache = new Map();
function carPaint(src, color) {
    let m = paintCache.get(color);
    if (!m) { m = src.clone(); m.color.set(color); paintCache.set(color, m); }
    return m;
}
function buildCarModel(color, kind, variant, model) {
    const name = modelFor(kind, variant, model);
    const entry = AUTOS && AUTOS[name];
    if (!entry) return null;
    const car = new THREE.Group();
    const paintColor = name === "taxi" ? 0xf2c12e : (kind === "police" ? 0x15181d : color);
    for (const part of entry.parts) {
        const m = new THREE.Mesh(part.geo, part.role === "pintura" ? carPaint(part.mat, paintColor) : part.mat);
        m.castShadow = part.role !== "vidrio" && part.role !== "luz";
        m.receiveShadow = part.role === "pintura";
        if (part.role === "luz") m.userData.carLights = true;
        if (part.role === "mate" || part.role === "metal") (car.userData.detail = car.userData.detail || []).push(m);
        car.add(m);
    }
    car.userData.model = name;
    return car;
}

function buildCar(color, kind, variant, modelName) {
    kind = kind || "car";
    const model = AUTOS ? buildCarModel(color, kind, variant || 0, modelName) : null;
    if (model) return addCarLights(model, kind);
    const cg = carGeometry(color, kind);
    const car = new THREE.Group();
    const m1 = new THREE.Mesh(cg.paint, vcPaint);
    const m2 = new THREE.Mesh(cg.rest, vcMat);
    m1.castShadow = m2.castShadow = true;
    m1.receiveShadow = m2.receiveShadow = true;
    car.add(m1);
    car.add(m2);
    return addCarLights(car, kind);
}

function addCarLights(car, kind) {
    if (kind === "swat") {
        for (const sx of [-1, 1]) {
            const sg = makeSign("SWAT", 0x15171a, 2.6);
            sg.position.set(sx * 1.39, 2.4, 0.8);
            sg.rotation.y = sx * Math.PI / 2;
            car.add(sg);
        }
    }
    if (kind === "police" || kind === "fbi" || kind === "swat") {
        const red = new THREE.MeshBasicMaterial({ color: 0x440000 });
        const blue = new THREE.MeshBasicMaterial({ color: 0x000044 });
        const add = (m, x, y, z, sx, sy, sz) => {
            const me = new THREE.Mesh(UNIT_BOX, m);
            me.scale.set(sx, sy, sz);
            me.position.set(x, y, z);
            car.add(me);
        };
        if (kind === "fbi") {
            const big = car.userData.model === "suv";
            const fz = big ? -2.63 : -2.36, ry = big ? 2.16 : 1.95, rz = big ? -1.0 : -0.95;
            add(red, -0.5, big ? 1.0 : 1.05, fz, 0.5, 0.12, 0.08);
            add(blue, 0.5, big ? 1.0 : 1.05, fz, 0.5, 0.12, 0.08);
            add(red, -0.3, ry, rz, 0.35, 0.1, 0.1);
            add(blue, 0.3, ry, rz, 0.35, 0.1, 0.1);
        } else {
            const kitPolice = car.userData.model === "patrulla";
            const roofY = kind === "swat" ? 3.4 : (kitPolice ? 1.95 : 2.0);
            const rz = kind === "swat" ? -0.9 : (kitPolice ? 0.37 : 0.15);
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
// [x, altura de los ojos, adelante/atrás] del conductor
function driverEye(c) {
    const k = CAR_KINDS[c.kind];
    if (!c.model || !AUTOS || !AUTOS[c.model] || c.kind === "swat" || c.kind === "armored") return k.seat;
    const [lx, lz, y] = carSeatList(c.model)[0];
    return [lx, y + 1.58, lz];
}
function buildInterior(c) {
    removeInterior();
    const s = driverEye(c);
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

function makeCar(x, z, heading, color, kind, model) {
    kind = kind || "car";
    const k = CAR_KINDS[kind];
    const mesh = buildCar(color, kind, Math.abs(Math.round(x * 7 + z * 13 + color)), model);
    scene.add(mesh);
    const mname = mesh.userData.model || null;
    const info = mname ? carInfo(mname) : null;
    const useInfo = info && info.hl && kind !== "swat" && kind !== "armored";
    const c = {
        mesh, kind, color, x, z, heading, speed: 0, steer: 0, hw: useInfo ? info.hw : k.hw, hl: useInfo ? info.hl : k.hl, mode: "parked",
        col: addCollider(0, 0, 0, 0, k.top, { dynamic: true }), siren: mesh.userData.siren || null,
        maxSpeed: kind === "car" && info ? info.speed : k.speed, armor: 0, model: mname
    };
    c.col.car = true;
    c.col.carRef = c;
    c.hp = CAR_HP[kind] || 260;
    placeCar(c);
    if (worldBuilding) c.wid = worldCarSeq++;
    else if (!makingPuppet) c.nid = ++netSeq;
    c.col.carRef = c;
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
    if (c.nid && !c.puppet && netOn && !c.wreckGone) netGoneCars.push(c.nid);
    if (c.puppet) puppets.delete(c.puppet);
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
    const lamps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), n * 3);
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
    const R = mulberry32(4242);     // igual en todos los juegos de la sala
    const rr = (a, b) => a + R() * (b - a);
    let tid = 0;
    for (const axis of ["x", "z"]) {
        ROADS.forEach((r) => {
            for (const lane of [-1, 1]) {
                for (let i = 0; i < 2; i++) {
                    const s = -CITY_HALF + 30 + i * CITY_HALF + rr(0, CITY_HALF * 0.7);
                    const dir = axis === "x" ? lane : -lane;
                    const off = r + lane * 2.2;
                    const x = axis === "x" ? s : off, z = axis === "x" ? off : s;
                    const col = CAR_COLORS[Math.floor(R() * CAR_COLORS.length)];
                    const c = makeCar(x, z, headingFor(axis, dir), col, R() < 0.12 ? "suv" : "car");
                    delete c.wid;
                    c.tid = tid++;
                    trafficById.set(c.tid, c);
                    c.mode = "traffic";
                    c.axis = axis;
                    c.dir = dir;
                    c.max = rr(8, 12);
                    setCarMoving(c, true);
                    addDriver(c, false);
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
    for (const r of remotes.values()) if (ahead(r.x, r.z, 11, 2.6)) return 0;
    if ((Math.abs(c.x - pp.x) < 240 && Math.abs(c.z - pp.z) < 240) || (remotes.size && remoteNear(c.x, c.z, 240))) {
        for (const n of npcs) {
            if (!n.alive) continue;
            const p = n.group.position;
            if (ahead(p.x, p.z, 9, 2.0)) return 0;
        }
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
    if (!isHost()) { updateTrafficClient(dt); return; }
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
    if (c.puppet) {
        // el auto era de otro jugador: se le avisa y ahora es tuyo
        netTo(c.owner, "carTake", { id: c.nid });
        puppets.delete(c.puppet);
        c.puppet = null; c.owner = null; c.nid = ++netSeq;
        c.mode = "parked";
    }
    if (c.wid !== undefined) c.taken = true;
    if (!c.nid) c.nid = ++netSeq;
    removeDriver(c);
    if (c.tid !== undefined) { netEmit("tgone", { tid: c.tid }); trafficById.delete(c.tid); delete c.tid; }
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
    reloading = null; reloadInfo = null;
    zooming = false;
    mouseDown = false;
    velocityY = 0;
    lookYaw = THREE.MathUtils.clamp(wrapAngle(yaw - c.heading), -2.5, 2.5);
    tone(140, 0.25, 0.07, "sawtooth");
    tone(220, 0.3, 0.05, "sawtooth", 0.15);
    toast(carLabel(c) + " · W acelerar · S frenar · A/D girar · Espacio freno de mano · V cámara · F bajarte" + (netOn ? " · Tus amigos se suben con F" : ""), 5);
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
    c.x = THREE.MathUtils.clamp(c.x, -SHORE + 3, SHORE - 3);
    c.z = THREE.MathUtils.clamp(c.z, -SHORE + 3, SHORE - 3);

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
                const sp2 = Math.abs(c.speed), dir = Math.sign(c.speed) || 1;
                const side = (Math.random() - 0.5) * 0.6;
                const rv = [-Math.sin(c.heading + side) * dir * sp2 * 0.85, 2.5 + sp2 * 0.28, -Math.cos(c.heading + side) * dir * sp2 * 0.85, Math.min(1.6, 0.5 + sp2 / 18)];
                if (n.puppet) {
                    if (elapsed - (n.netHitAt || -9) > 1) { netTo(n.owner, "npcRun", { id: n.nid, v: rv }); n.netHitAt = elapsed; noiseBurst(0.15, 0.4, 900); }
                    continue;
                }
                killNpc(n, true);
                startRagdoll(n, rv[0], rv[1], rv[2], rv[3]);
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
// palm = true: palmera (solo en la playa). Si no, árbol de hojas (ciudad y barrio)
function addTree(x, z, palm) {
    if (inFootprint(x, z, 3) || nearCollider(x, z, 2.5)) return false;
    treeSpots.push({ x, z, s: crnd(0.85, 1.3), palm: !!palm });
    addCollider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 6);
    return true;
}

// Palmeras hechas en Blender (palmeras.glb). Si no cargan, se usan los árboles de antes.
let PALMS = null;
const palmReady = (async () => {
    try {
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const gltf = await new GLTFLoader().loadAsync("palmeras.glb");
        gltf.scene.updateMatrixWorld(true);
        const kinds = [];
        for (const node of gltf.scene.children) {
            if (!node.name.startsWith("P_")) continue;
            const inv = node.matrixWorld.clone().invert(), parts = [];
            node.traverse((m) => {
                if (!m.isMesh) return;
                const geo = m.geometry.clone();
                geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
                const mt = m.material.clone();
                if (mt.name === "hojas") { mt.side = THREE.DoubleSide; mt.color.set(0xffffff); }
                parts.push({ geo, mat: mt, leaf: mt.name === "hojas" });
            });
            kinds.push(parts);
        }
        if (kinds.length) PALMS = kinds;
    } catch (err) {
        console.warn("No se pudo cargar palmeras.glb; se usan los árboles de antes.", err);
    }
})();

// ---------- ÁRBOLES DE HOJAS (en la ciudad; las palmeras solo van en la playa) ----------
// Tres formas: frondoso (como un laurel), redondo (como un ficus) y alto. Copas hechas de
// varios racimos redondeados con sombra por abajo; algunos florean (flamboyán y jacaranda).
let leafyGeos = null;
function makeLeafyTree(seed, kind) {
    const R = mulberry32(seed);
    const jit = (g, amt) => {
        // racimo un poco irregular y con normales suaves (se ve esponjoso)
        const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
        for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i);
            const n = Math.sin(v.x * 4.1 + seed) * Math.cos(v.y * 3.7 - seed * 0.3) * Math.sin(v.z * 4.3 + seed * 0.7);
            const k = 1 + n * amt;
            P.setXYZ(i, v.x * k, v.y * k * 0.86, v.z * k);
            v.normalize();
            N.setXYZ(i, v.x, v.y, v.z);
        }
        return g;
    };
    const leaf = [], wood = [];
    const H = kind === 2 ? 4.4 : kind === 1 ? 2.6 : 3.2;
    const bark = 0x5b4636;
    wood.push(P(new THREE.CylinderGeometry(0.17, 0.3, H, 7), bark, 0, H / 2, 0, (R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08, 1, 1, 1));
    const clumps = [];
    if (kind === 0) {          // frondoso y ancho
        clumps.push([0, H + 1.2, 0, 2.1]);
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + R(); clumps.push([Math.cos(a) * 1.9, H + 0.5 + R() * 0.9, Math.sin(a) * 1.9, 1.35 + R() * 0.35]); }
    } else if (kind === 1) {   // redondo
        clumps.push([0, H + 1.5, 0, 2.2]);
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + R(); clumps.push([Math.cos(a) * 1.3, H + 1.1 + R() * 0.9, Math.sin(a) * 1.3, 1.4 + R() * 0.3]); }
        clumps.push([0, H + 2.9, 0, 1.3]);
    } else {                    // alto y angosto
        for (let i = 0; i < 5; i++) clumps.push([(R() - 0.5) * 0.9, H + 0.4 + i * 1.05, (R() - 0.5) * 0.9, 1.35 - i * 0.14]);
    }
    for (const [x, y, z, r] of clumps) {
        // rama hacia cada racimo
        if (Math.hypot(x, z) > 0.5) {
            const len = Math.hypot(x, y - H * 0.75, z);
            const br = new THREE.CylinderGeometry(0.06, 0.12, len, 5);
            br.translate(0, len / 2, 0);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - H * 0.75, z).normalize());
            const e = new THREE.Euler().setFromQuaternion(q);
            wood.push(P(br, bark, 0, H * 0.75, 0, e.x, e.y, e.z, 1, 1, 1));
        }
        leaf.push(P(jit(new THREE.IcosahedronGeometry(1, 1), 0.16), 0xffffff, x, y, z, 0, R() * 6.28, 0, r, r, r));
    }
    const lg = mergeParts(leaf);
    // sombra suave: más oscuro abajo y hacia adentro de la copa
    const Pp = lg.attributes.position, C = lg.attributes.color, N = lg.attributes.normal;
    let ymin = 1e9, ymax = -1e9;
    for (let i = 0; i < Pp.count; i++) { ymin = Math.min(ymin, Pp.getY(i)); ymax = Math.max(ymax, Pp.getY(i)); }
    for (let i = 0; i < Pp.count; i++) {
        const t = (Pp.getY(i) - ymin) / Math.max(0.01, ymax - ymin);
        const up = N.getY(i) * 0.5 + 0.5;
        const k = 0.45 + 0.4 * t + 0.2 * up;
        C.setXYZ(i, k, k, k);
    }
    return { leaf: lg, wood: mergeParts(wood) };
}
function buildLeafyTrees(rnds) {
    if (!leafyGeos) {
        leafyGeos = [makeLeafyTree(11, 0), makeLeafyTree(23, 1), makeLeafyTree(37, 2), makeLeafyTree(51, 0), makeLeafyTree(64, 1)];
        leafyGeos.leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    }
    const groups = new Map();
    treeSpots.forEach((tr, i) => {
        if (tr.palm) return;
        const k = Math.abs(Math.round(tr.x * 7 + tr.z * 13)) % leafyGeos.length;
        const sx = Math.floor(tr.x / 160), sz = Math.floor(tr.z / 160);
        const key = k + "|" + sx + "|" + sz;
        if (!groups.has(key)) groups.set(key, { k, cx: (sx + 0.5) * 160, cz: (sz + 0.5) * 160, list: [] });
        groups.get(key).list.push(i);
    });
    const o = new THREE.Object3D(), col = new THREE.Color();
    for (const gr of groups.values()) {
        const G = leafyGeos[gr.k];
        const leaves = new THREE.InstancedMesh(G.leaf, leafyGeos.leafMat, gr.list.length);
        const wood = new THREE.InstancedMesh(G.wood, vcMat, gr.list.length);
        gr.list.forEach((i, j) => {
            const tr = treeSpots[i], r = rnds[i];
            o.position.set(tr.x - gr.cx, 0, tr.z - gr.cz);
            o.rotation.set(0, r.rot, 0);
            o.scale.setScalar(0.8 + (tr.s - 0.85) * 0.7);
            o.updateMatrix();
            leaves.setMatrixAt(j, o.matrix);
            wood.setMatrixAt(j, o.matrix);
            // la mayoría verdes; algunos con flores naranjas (flamboyán) o moradas (jacaranda)
            const f = (Math.abs(Math.round(tr.x * 3 + tr.z * 5)) % 100) / 100;
            if (f < 0.1) col.setHSL(0.03 + r.b[0][0] * 0.03, 0.78, 0.5);
            else if (f < 0.16) col.setHSL(0.74 + r.b[0][0] * 0.03, 0.5, 0.62);
            else col.setHSL(r.hue - 0.01, 0.48 + r.b[1][2] * 0.12, r.light + 0.06);
            leaves.setColorAt(j, col);
        });
        for (const m of [leaves, wood]) {
            m.position.set(gr.cx, 0, gr.cz);
            m.castShadow = true;
            m.receiveShadow = true;
            m.computeBoundingSphere();
            m.updateMatrixWorld(true);
            scene.add(m);
            cullables.push(m);
        }
    }
}

function buildTrees() {
    const n = treeSpots.length;
    if (!n) return;
    // los mismos números al azar que antes, para que la ciudad salga igual en todas las computadoras
    const rnds = treeSpots.map(() => {
        const r = { rot: cityRand() * Math.PI * 2, hue: 0.24 + cityRand() * 0.08, light: 0.24 + cityRand() * 0.1, b: [] };
        for (let j = 0; j < 3; j++) r.b.push([cityRand(), cityRand() * 3, j === 0 ? 0 : cityRand()]);
        return r;
    });
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    buildLeafyTrees(rnds);
    if (PALMS) {
        // agrupadas por tipo y por sector de 160 m (así solo se dibujan las cercanas)
        const groups = new Map();
        treeSpots.forEach((tr, i) => {
            if (!tr.palm) return;
            const k = Math.abs(Math.round(tr.x * 13 + tr.z * 7)) % PALMS.length;
            const sx = Math.floor(tr.x / 160), sz = Math.floor(tr.z / 160);
            const key = k + "|" + sx + "|" + sz;
            if (!groups.has(key)) groups.set(key, { k, cx: (sx + 0.5) * 160, cz: (sz + 0.5) * 160, list: [] });
            groups.get(key).list.push(i);
        });
        for (const gr of groups.values()) {
            const list = gr.list, parts = PALMS[gr.k];
            for (const part of parts) {
                const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
                im.position.set(gr.cx, 0, gr.cz);
                list.forEach((i, j) => {
                    const tr = treeSpots[i], r = rnds[i];
                    o.position.set(tr.x - gr.cx, 0, tr.z - gr.cz);
                    o.rotation.set(0, r.rot, 0);
                    o.scale.setScalar(0.85 + (tr.s - 0.85) * 0.6);
                    o.updateMatrix();
                    im.setMatrixAt(j, o.matrix);
                    if (part.leaf) { col.setHSL(r.hue - 0.02, 0.55, r.light + 0.02); im.setColorAt(j, col); }
                });
                im.castShadow = true;
                im.receiveShadow = true;
                im.computeBoundingSphere();
                im.updateMatrixWorld(true);
                scene.add(im);
                cullables.push(im);
            }
        }
        return;
    }
    const palmSpots = treeSpots.filter((t) => t.palm);
    if (!palmSpots.length) return;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.45, 4, 7), mat(0x6e4b2e), n);
    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const blobs = [[0, 5.3, 0, 2.5], [1.1, 4.4, 0.5, 1.7], [-0.9, 4.8, -0.6, 1.9]];
    const leaves = blobs.map(() => new THREE.InstancedMesh(leafGeo, leafMat, n));
    treeSpots.forEach((tr, i) => {
        if (!tr.palm) {
            o.position.set(0, -200, 0); o.scale.setScalar(0.0001); o.updateMatrix();
            trunk.setMatrixAt(i, o.matrix); leaves.forEach((l) => l.setMatrixAt(i, o.matrix));
            return;
        }
        const r = rnds[i], rot = r.rot;
        o.rotation.set(0, rot, 0);
        o.scale.set(tr.s, tr.s, tr.s);
        o.position.set(tr.x, 2 * tr.s, tr.z);
        o.updateMatrix();
        trunk.setMatrixAt(i, o.matrix);
        blobs.forEach((b, j) => {
            const cs = Math.cos(rot), sn = Math.sin(rot);
            o.position.set(tr.x + (b[0] * cs + b[2] * sn) * tr.s, b[1] * tr.s, tr.z + (-b[0] * sn + b[2] * cs) * tr.s);
            o.scale.setScalar(b[3] * tr.s);
            o.rotation.set(r.b[j][0], r.b[j][1], 0);
            o.updateMatrix();
            leaves[j].setMatrixAt(i, o.matrix);
            col.setHSL(r.hue, 0.5, r.light + (j === 0 ? 0.03 : -0.02 + r.b[j][2] * 0.04));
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
    const mh = pbrMat("asfalto", L / 3.5, 14 / 3.5, { color: 0xe2e2e6 });
    const mv = pbrMat("asfalto", 14 / 3.5, L / 3.5, { color: 0xe2e2e6 });
    const mi = pbrMat("asfalto", 14 / 3.5, 14 / 3.5, { color: 0xdcdce0 });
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
        // por sectores de 160 m (los lejanos no se dibujan)
        const material = mat(color, { roughness: 0.7 }), secs = new Map();
        for (const p of list) { const key = Math.floor(p[0] / 160) + "," + Math.floor(p[1] / 160); if (!secs.has(key)) secs.set(key, []); secs.get(key).push(p); }
        let mesh = null;
        for (const sl of secs.values()) {
            const cx = sl.reduce((a, p) => a + p[0], 0) / sl.length, cz = sl.reduce((a, p) => a + p[1], 0) / sl.length;
            mesh = new THREE.InstancedMesh(geo, material, sl.length);
            sl.forEach((p, i) => { o.position.set(p[0] - cx, y, p[1] - cz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
            mesh.position.set(cx, 0, cz);
            mesh.computeBoundingSphere();
            mesh.receiveShadow = true;
            scene.add(mesh);
            cullables.push(mesh);
        }
    };
    mk(dashH, new THREE.BoxGeometry(5, 0.04, 0.2), 0xf3d65b, 0.05);
    mk(dashV, new THREE.BoxGeometry(0.2, 0.04, 5), 0xf3d65b, 0.05);
    // líneas blancas a la orilla de cada carril
    const edgeH = [], edgeV = [];
    for (const r of ROADS) for (const b of BLOCKS) for (const sd of [-1, 1]) { edgeH.push([b, r + sd * 6.3]); edgeV.push([r + sd * 6.3, b]); }
    mk(edgeH, new THREE.BoxGeometry(64, 0.03, 0.14), 0xe9e9e4, 0.043);
    mk(edgeV, new THREE.BoxGeometry(0.14, 0.03, 64), 0xe9e9e4, 0.043);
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

// ---------- FAROLES ESTILO MIAMI ----------
// Poste con brazo curvo hacia la calle, lámpara y, de noche, un charco de luz en el piso.
let lampGlow = null;
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
function glowTexture() {
    return canvasTex(128, 128, (g) => {
        const gr = g.createRadialGradient(64, 64, 2, 64, 64, 63);
        gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.55)");
        gr.addColorStop(0.7, "rgba(255,255,255,0.15)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
}
function createLamps() {
    const spots = [];
    for (const r of ROADS) {
        for (let s = -CITY_HALF + 20; s <= CITY_HALF - 20; s += 30) {
            if (ROADS.some((c) => Math.abs(s - c) < 11)) continue;
            for (const side of [-1, 1]) {
                spots.push([s, r + side * 7.6, side > 0 ? Math.PI : 0]);           // brazo hacia la calle
                spots.push([r + side * 7.6, s, -side * Math.PI / 2]);
            }
        }
    }
    const pole = 0x2d3238, trim = 0x9aa3ab;
    const parts = [
        P(UNIT_BOX, pole, 0, 0.3, 0, 0, 0, 0, 0.46, 0.6, 0.46),
        P(UNIT_BOX, trim, 0, 0.64, 0, 0, 0, 0, 0.36, 0.08, 0.36),
        P(CYL8, pole, 0, 3.8, 0, 0, 0, 0, 0.1, 6.4, 0.1),
        P(CYL8, trim, 0, 1.6, 0, 0, 0, 0, 0.13, 0.12, 0.13),
        P(CYL8, pole, 0, 7.0, 0.05, 0.25, 0, 0, 0.075, 0.5, 0.075),
        P(UNIT_BOX, pole, 0, 7.18, 1.15, 0.05, 0, 0, 0.12, 0.12, 2.2),
        P(UNIT_BOX, pole, 0, 6.85, 0.45, -0.75, 0, 0, 0.06, 0.06, 0.9),
        P(UNIT_BOX, 0x22262b, 0, 7.12, 2.35, 0.06, 0, 0, 0.5, 0.2, 0.95),
        P(UNIT_BOX, trim, 0, 7.24, 2.35, 0.06, 0, 0, 0.42, 0.06, 0.85),
        // banderolas de colores (como en Ocean Drive)
        P(UNIT_BOX, 0x2a2c30, 0, 5.2, 0.35, 0, 0, 0, 0.04, 0.04, 0.6)
    ];
    const poleGeo = mergeParts(parts), headGeo = new THREE.BoxGeometry(0.42, 0.04, 0.82), headMat = basic(0xfff0c8);
    const bannerGeo = new THREE.PlaneGeometry(0.55, 1.3), bannerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
    // los postes se juntan por sectores de 160 m (así los lejanos no se dibujan)
    const sectors = new Map();
    for (const p of spots) {
        const key = Math.floor(p[0] / 160) + "," + Math.floor(p[1] / 160);
        if (!sectors.has(key)) sectors.set(key, []);
        sectors.get(key).push(p);
    }
    const o2 = new THREE.Object3D(), col2 = new THREE.Color();
    const BANNER2 = [0xe0457b, 0x1f8a8a, 0xf28c28, 0x7a4fb3, 0x2f6fb3];
    let bi = 0;
    for (const list of sectors.values()) {
        const cx = list.reduce((a, p) => a + p[0], 0) / list.length, cz = list.reduce((a, p) => a + p[1], 0) / list.length;
        const P1 = new THREE.InstancedMesh(poleGeo, vcMat, list.length);
        const H1 = new THREE.InstancedMesh(headGeo, headMat, list.length);
        const B1 = new THREE.InstancedMesh(bannerGeo, bannerMat, list.length);
        list.forEach((p, i) => {
            o2.position.set(p[0] - cx, 0, p[1] - cz); o2.rotation.set(0, p[2], 0); o2.updateMatrix(); P1.setMatrixAt(i, o2.matrix);
            o2.position.set(p[0] - cx + Math.sin(p[2]) * 2.35, 7.0, p[1] - cz + Math.cos(p[2]) * 2.35); o2.rotation.set(0.06, p[2], 0); o2.updateMatrix(); H1.setMatrixAt(i, o2.matrix);
            o2.position.set(p[0] - cx + Math.sin(p[2]) * 0.62, 4.6, p[1] - cz + Math.cos(p[2]) * 0.62); o2.rotation.set(0, p[2] + Math.PI / 2, 0); o2.updateMatrix(); B1.setMatrixAt(i, o2.matrix);
            B1.setColorAt(i, col2.setHex(BANNER2[(bi++ >> 1) % BANNER2.length]));
        });
        for (const m of [P1, H1, B1]) { m.position.set(cx, 0, cz); m.computeBoundingSphere(); scene.add(m); cullables.push(m); }
        P1.castShadow = true;
    }
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffbf73, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11), glowMat, spots.length);
    const o = new THREE.Object3D();
    spots.forEach((p, i) => {
        o.position.set(p[0] + Math.sin(p[2]) * 2.6, 0.09, p[1] + Math.cos(p[2]) * 2.6); o.rotation.set(-Math.PI / 2, 0, 0); o.updateMatrix();
        glows.setMatrixAt(i, o.matrix);
    });
    glows.frustumCulled = false;
    scene.add(glows);
    glows.renderOrder = 2;
    lampGlow = glows;
}

// ---------- DETALLES EN LAS FACHADAS ----------
// Cada ventana puede llevar repisa, aire acondicionado, macetas con flores, toldo o balcón.
// En la planta baja hay negocios con letrero y toldo, y en algunas paredes hay grafiti.
const BIZ_NAMES = [
    ["FARMACIA", "#1f9d55"], ["LAVANDERÍA", "#2f80ed"], ["BARBERÍA", "#c0392b"], ["CAFÉ CUBANO", "#6d4c41"],
    ["TACOS", "#e67e22"], ["PANADERÍA", "#d4a017"], ["TATUAJES", "#222222"], ["ÓPTICA", "#16a3b8"],
    ["CELULARES", "#8e44ad"], ["PIZZA", "#d63031"], ["LICORES", "#7b1f3a"], ["BOUTIQUE", "#e84393"]
];
const TAGS = ["COSTA", "305", "LOCOS", "NEÓN"];
function bizAtlas() {
    return canvasTex(1024, 384, (g) => {
        BIZ_NAMES.forEach(([name, col], i) => {
            const x = (i % 4) * 256, y = Math.floor(i / 4) * 128;
            g.fillStyle = col; g.fillRect(x, y, 256, 128);
            g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x, y, 256, 56);
            g.strokeStyle = "#fff"; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, 240, 112);
            g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
            g.font = "900 " + (name.length > 9 ? 32 : 42) + "px 'Arial Black', Impact, sans-serif";
            g.fillText(name, x + 128, y + 66, 226);
        });
    });
}
function graffitiAtlas() {
    return canvasTex(1024, 512, (g) => {
        g.clearRect(0, 0, 1024, 512);
        const pal = [["#ff3da6", "#33f0ff"], ["#ffd23f", "#7a2bd8"], ["#39e57a", "#ff5d3a"], ["#33f0ff", "#ff3da6"]];
        TAGS.forEach((tag, i) => {
            const x = (i % 2) * 512, y = Math.floor(i / 2) * 256;
            const [c1, c2] = pal[i];
            g.save(); g.translate(x + 256, y + 132); g.rotate(-0.08 + i * 0.05);
            // nube de fondo
            g.fillStyle = c2; g.globalAlpha = 0.85;
            for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(-190 + k * 48, Math.sin(k * 1.7) * 12, 46, 62, 0, 0, Math.PI * 2); g.fill(); }
            g.globalAlpha = 1;
            g.font = "italic 900 " + (tag.length > 4 ? 96 : 120) + "px 'Arial Black', Impact, sans-serif";
            g.textAlign = "center"; g.textBaseline = "middle";
            g.lineWidth = 16; g.strokeStyle = "#111"; g.strokeText(tag, 0, 0, 440);
            g.fillStyle = c1; g.fillText(tag, 0, 0, 440);
            g.fillStyle = "rgba(255,255,255,.55)"; g.fillText(tag, -4, -6, 440);
            // escurridos
            g.fillStyle = c1;
            for (let k = 0; k < 6; k++) g.fillRect(-160 + k * 62, 30, 6, 30 + (k * 37 % 50));
            g.restore();
        });
    });
}
function atlasMaterial(tex, cols, rows, opts) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ map: tex, roughness: 0.7 }, opts || {}));
    const sx = (1 / cols).toFixed(5), sy = (1 / rows).toFixed(5);
    m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aOff;")
            .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vMapUv * vec2(" + sx + ", " + sy + ") + aOff;\n#endif\n#ifdef USE_EMISSIVEMAP\n vEmissiveMapUv = vEmissiveMapUv * vec2(" + sx + ", " + sy + ") + aOff;\n#endif");
    };
    m.customProgramCacheKey = () => "atlas" + cols + "x" + rows + (opts && opts.emissiveMap ? "e" : "");
    return m;
}
function createFacadeDetails() {
    if (!EDIF) return;
    const sectors = new Map();
    const put = (kind, x, z, mtx, color, off) => {
        const key = Math.floor(x / 160) + "," + Math.floor(z / 160);
        let sec = sectors.get(key);
        if (!sec) { sec = { items: {}, sx: 0, sz: 0, n: 0 }; sectors.set(key, sec); }
        sec.sx += x; sec.sz += z; sec.n++;
        (sec.items[kind] = sec.items[kind] || []).push([mtx.clone(), color, off]);
    };
    const AWN = [0x1f8a8a, 0xe0457b, 0xf28c28, 0x2f6fb3, 0x3aa655, 0xc62828, 0xfff1dc, 0x7a4fb3];
    const o = new THREE.Object3D(), v = new THREE.Vector3();
    let nWin = 0;
    for (const p of EDIF.placed) {
        if (/^(curva|deco|vidrio)_(base|seg|top)$/.test(p.type)) continue;
        const T = EDIF.types[p.type];
        if (!T.windows || !T.roof) continue;
        const box = T.roof.box;
        const bcx = (box.min.x + box.max.x) / 2, bcz = (box.min.z + box.max.z) / 2;
        const th = p.rot * Math.PI / 2, cs = Math.cos(th), sn = Math.sin(th);
        const sx = p.sx || p.sc || 1, sy = p.sy || 1, sz = p.sz || p.sc || 1;
        const toW = (lx, ly, lz) => { const x = lx * sx, z = lz * sz; return v.set(p.x + x * cs + z * sn, (p.y || 0) + ly * sy, p.z - x * sn + z * cs); };
        const k0 = Math.abs(Math.round(p.x * 31 + p.z * 17));
        let shopsHere = 0;
        const bizBase = k0 % BIZ_NAMES.length;
        for (const w of T.windows) {
            const nx = w.axis === "x" ? Math.sign(w.cx - bcx) || 1 : 0, nz = w.axis === "z" ? Math.sign(w.cz - bcz) || 1 : 0;
            const yawN = Math.atan2(nx, nz);
            const pos = toW(w.cx + nx * 0.08, w.y0, w.cz + nz * 0.08);
            const yaw = th + yawN;
            const ww = w.w * (w.axis === "x" ? sz : sx);
            const hh = (w.y1 - w.y0) * sy;
            const r = w.rnd;
            nWin++;
            const at = (lx, ly, lz, scx, scy, scz) => {
                o.position.copy(pos);
                o.rotation.set(0, yaw, 0);
                o.updateMatrix();
                o.matrix.multiply(new THREE.Matrix4().compose(new THREE.Vector3(lx, ly, lz), new THREE.Quaternion(), new THREE.Vector3(scx || 1, scy || 1, scz || 1)));
                return o.matrix;
            };
            const ground = w.y0 * sy < 2.6;
            // negocio en la planta baja (hacia la calle)
            if (ground && nz > 0 && shopsHere < 3 && p.type !== "casa" && p.type !== "bodega" && (w.big || ww > 1.2)) {
                const b = (bizBase + shopsHere * 5) % BIZ_NAMES.length;
                const sw = Math.min(Math.max(2.2, ww * 0.7), 5.5);
                const sy2 = hh + (w.big ? 1.05 : 0.55);
                put("bizBack", pos.x, pos.z, at(0, sy2, 0.1, sw + 0.25, sw / 3.2 / 0.78 + 0.1, 1));
                put("biz", pos.x, pos.z, at(0, sy2, 0.19, sw, sw / 3.2, 1), null, [(b % 4) * 0.25, 1 - (Math.floor(b / 4) + 1) / 3]);
                if (!w.big) put("awning", pos.x, pos.z, at(0, hh + 0.08, 0, ww + 0.5, 1, 1.2), AWN[(b + 3) % AWN.length]);
                // café, tacos y pizza sacan mesas con sombrilla a la banqueta
                if (b === 3 || b === 4 || b === 9) for (const tx of [-1.3, 1.3]) {
                    put("terraza", pos.x, pos.z, at(tx, -w.y0 * sy + 0.05, 2.8));
                    put("sombrilla", pos.x, pos.z, at(tx, -w.y0 * sy + 0.05, 2.8), AWN[(b + (tx > 0 ? 1 : 5)) % AWN.length]);
                }
                shopsHere++;
                continue;
            }
            if (w.big) continue;
            put("sill", pos.x, pos.z, at(0, 0, 0, ww + 0.3, 1, 1));
            if (ground) continue;
            if (r < 0.1) put("ac", pos.x, pos.z, at(ww * 0.15, -0.45, 0));
            else if (r < 0.22) put("planter", pos.x, pos.z, at(0, 0, 0, ww * 0.85, 1, 1));
            else if (r < 0.3 && p.type !== "casa") put("balcony", pos.x, pos.z, at(0, 0, 0, ww + 1.0, 1, 1));
            else if (r < 0.37) put("awning", pos.x, pos.z, at(0, hh + 0.12, 0, ww + 0.3, 0.7, 0.8), AWN[Math.floor(r * 1000) % AWN.length]);
        }
        // grafiti en una pared lateral, abajo
        if (k0 % 6 === 0 && p.type !== "casa") {
            const side = k0 % 12 === 0 ? 1 : -1;
            const lx = side > 0 ? box.max.x + 0.04 : box.min.x - 0.04;
            const pos = toW(lx, 1.5, bcz + (box.max.z - box.min.z) * 0.15);
            o.position.copy(pos); o.rotation.set(0, th + side * Math.PI / 2, 0); o.scale.set(1, 1, 1); o.updateMatrix();
            const t = k0 % 4;
            put("graffiti", pos.x, pos.z, o.matrix, null, [(t % 2) * 0.5, t < 2 ? 0.5 : 0]);
        }
    }
    // piezas (medidas para 1 m de ancho; se estiran al ancho de la ventana)
    const G = {
        sill: mergeParts([P(UNIT_BOX, 0xf1ece2, 0, -0.06, 0.12, 0, 0, 0, 1, 0.1, 0.26)]),
        ac: mergeParts([
            P(UNIT_BOX, 0xd9dad6, 0, 0.22, 0.27, 0, 0, 0, 0.72, 0.44, 0.52),
            P(UNIT_BOX, 0x7d8288, 0, 0.22, 0.535, 0, 0, 0, 0.6, 0.32, 0.02),
            P(UNIT_BOX, 0x8a8e94, 0, -0.02, 0.2, 0, 0, 0, 0.6, 0.04, 0.4)
        ]),
        planter: mergeParts([
            P(UNIT_BOX, 0xb5603a, 0, 0.06, 0.22, 0, 0, 0, 1, 0.24, 0.28),
            P(UNIT_BOX, 0x3f8a3a, 0, 0.24, 0.22, 0, 0, 0, 0.94, 0.16, 0.24),
            P(UNIT_BOX, 0x2f6e2e, -0.2, 0.33, 0.2, 0, 0, 0, 0.3, 0.12, 0.2),
            P(UNIT_BOX, 0xff5fa2, -0.3, 0.36, 0.28, 0, 0, 0, 0.1, 0.08, 0.08),
            P(UNIT_BOX, 0xffd23f, 0.05, 0.35, 0.27, 0, 0, 0, 0.1, 0.08, 0.08),
            P(UNIT_BOX, 0xff5fa2, 0.32, 0.35, 0.25, 0, 0, 0, 0.1, 0.08, 0.08),
            P(UNIT_BOX, 0xe8433a, 0.18, 0.37, 0.18, 0, 0, 0, 0.09, 0.08, 0.08)
        ]),
        balcony: mergeParts([
            P(UNIT_BOX, 0xf3efe8, 0, -0.08, 0.55, 0, 0, 0, 1, 0.16, 1.1),
            P(UNIT_BOX, 0xe9e9ec, 0, 1.0, 1.08, 0, 0, 0, 1, 0.05, 0.06),
            P(UNIT_BOX, 0xe9e9ec, -0.49, 0.5, 0.55, 0, 0, 0, 0.03, 1.0, 1.1),
            P(UNIT_BOX, 0xe9e9ec, 0.49, 0.5, 0.55, 0, 0, 0, 0.03, 1.0, 1.1),
            ...[-0.36, -0.18, 0, 0.18, 0.36].map((x) => P(UNIT_BOX, 0xe9e9ec, x, 0.5, 1.08, 0, 0, 0, 0.025, 1.0, 0.025)),
            P(UNIT_BOX, 0x3f8a3a, 0.3, 0.18, 0.85, 0, 0, 0, 0.3, 0.36, 0.3)
        ]),
        bizBack: mergeParts([P(UNIT_BOX, 0x1d1f24, 0, 0, 0, 0, 0, 0, 1, 0.78, 0.16)]),
        terraza: mergeParts([
            P(CYL8, 0xf2f2f2, 0, 0.74, 0, 0, 0, 0, 0.45, 0.04, 0.45),
            P(CYL8, 0x555a60, 0, 0.37, 0, 0, 0, 0, 0.04, 0.74, 0.04),
            P(CYL8, 0x555a60, 0, 1.3, 0, 0, 0, 0, 0.025, 1.2, 0.025),
            P(UNIT_BOX, 0x8a5a3a, -0.6, 0.45, 0, 0, 0, 0, 0.4, 0.05, 0.4), P(UNIT_BOX, 0x8a5a3a, -0.78, 0.72, 0, 0, 0, 0, 0.04, 0.5, 0.4),
            P(UNIT_BOX, 0x8a5a3a, 0.6, 0.45, 0, 0, 0, 0, 0.4, 0.05, 0.4), P(UNIT_BOX, 0x8a5a3a, 0.78, 0.72, 0, 0, 0, 0, 0.04, 0.5, 0.4)
        ])
    };
    const awnGeo = new THREE.BoxGeometry(1, 0.05, 1);
    awnGeo.translate(0, 0, 0.5);
    awnGeo.rotateX(0.42);
    const awnMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const umbGeo = new THREE.ConeGeometry(1.2, 0.45, 8, 1, true); umbGeo.translate(0, 2.05, 0);
    const umbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
    const bizMat = atlasMaterial(bizAtlas(), 4, 3, { emissive: 0xffffff, emissiveIntensity: 0.35 });
    bizMat.emissiveMap = bizMat.map;
    nightMats.push({ m: bizMat, day: 0.35, night: 1.4 });
    const gfMat = atlasMaterial(graffitiAtlas(), 2, 2, { alphaTest: 0.5, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
    const bizGeo = new THREE.PlaneGeometry(1, 1), gfGeo = new THREE.PlaneGeometry(3.6, 1.8);
    const kinds = {
        sill: [G.sill, vcMat], ac: [G.ac, vcMat], planter: [G.planter, vcMat], balcony: [G.balcony, vcMat],
        bizBack: [G.bizBack, vcMat], awning: [awnGeo, awnMat], biz: [bizGeo, bizMat], graffiti: [gfGeo, gfMat],
        terraza: [G.terraza, vcMat], sombrilla: [umbGeo, umbMat]
    };
    const col = new THREE.Color(), inv = new THREE.Matrix4();
    let draws = 0, inst = 0;
    for (const sec of sectors.values()) {
        const cx = sec.sx / sec.n, cz = sec.sz / sec.n;
        inv.makeTranslation(-cx, 0, -cz);
        for (const kind in sec.items) {
            const list = sec.items[kind];
            const [geo, material] = kinds[kind];
            const im = new THREE.InstancedMesh(geo, material, list.length);
            let offs = null;
            if (kind === "biz" || kind === "graffiti") { offs = new Float32Array(list.length * 2); geo.setAttribute && 0; }
            list.forEach(([m4, c, off], i) => {
                im.setMatrixAt(i, m4.clone().premultiply(inv));
                if (c !== null && c !== undefined) im.setColorAt(i, col.setHex(c));
                if (offs) { offs[i * 2] = off[0]; offs[i * 2 + 1] = off[1]; }
            });
            if (offs) {
                const g2 = geo.clone();
                g2.setAttribute("aOff", new THREE.InstancedBufferAttribute(offs, 2));
                im.geometry = g2;
            }
            im.position.set(cx, 0, cz);
            im.castShadow = kind === "balcony" || kind === "awning";
            im.receiveShadow = true;
            im.computeBoundingSphere();
            scene.add(im);
            nearCullables.push(im);
            draws++; inst += list.length;
        }
    }
    window.__fachadas = { ventanas: nWin, piezas: inst, dibujos: draws };
}

// ---------- AZOTEAS: tinacos, aires acondicionados, antenas y espectaculares ----------
const AD_LIST = [
    ["REFRESCO OLA", "¡Bien fría!", "#e0457b", "#ffd23f"],
    ["RADIO NEÓN 99.5", "Puro éxito FM", "#2a1a5e", "#39e5ff"],
    ["TACOS EL GÜERO", "Abierto 24 h", "#f28c28", "#fff4d6"],
    ["BRONCEADOR SOL", "Piel de playa", "#1f8a8a", "#ffe08a"],
    ["AUTOS ROJAS", "Crédito fácil", "#c62828", "#ffffff"],
    ["AMOR EN LA PLAYA", "Telenovela 9 PM", "#7a4fb3", "#ffc2e0"]
];
function roofAdMaterial(i) {
    const [t1, t2, bg, fg] = AD_LIST[i];
    const tex = canvasTex(512, 256, (g) => {
        const gr = g.createLinearGradient(0, 0, 512, 256);
        gr.addColorStop(0, bg); gr.addColorStop(1, "#111");
        g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
        g.globalAlpha = 0.18; g.fillStyle = fg;
        for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(420 - k * 30, 70 + k * 12, 90 - k * 12, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 1;
        g.fillStyle = fg; g.textAlign = "left"; g.textBaseline = "middle";
        g.font = "900 58px 'Arial Black', Impact, sans-serif";
        g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 8; g.shadowOffsetY = 4;
        g.fillText(t1, 26, 104, 460);
        g.font = "bold 34px Arial, sans-serif"; g.fillStyle = "#fff";
        g.fillText(t2, 28, 180, 440);
        g.shadowBlur = 0; g.shadowOffsetY = 0;
        g.fillStyle = fg; g.fillRect(26, 212, 120, 8);
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.15, roughness: 0.6 });
    nightMats.push({ m, day: 0.15, night: 1.1 });
    return m;
}
let towerBeacons = null;
function createRooftops() {
    if (!EDIF) return;
    const kinds = { tinaco: [], aire: [], antena: [], cartel: [] }, ads = AD_LIST.map(() => []), beacons = [];
    const v = new THREE.Vector3();
    for (const p of EDIF.placed) {
        const T = EDIF.types[p.type];
        const th = p.rot * Math.PI / 2, cs = Math.cos(th), sn = Math.sin(th);
        const sx = p.sx || p.sc || 1, sy = p.sy || 1, sz = p.sz || p.sc || 1;
        const toW = (lx, ly, lz) => {
            const x = lx * sx, z = lz * sz;
            return v.set(p.x + x * cs + z * sn, (p.y || 0) + ly * sy, p.z - x * sn + z * cs);
        };
        if (p.type.endsWith("_top")) {   // luces rojas para los aviones en los rascacielos
            const box = T.roof.box;
            const top = (p.y || 0) + box.max.y;
            beacons.push(toW(0, box.max.y + 0.6, 0).clone());
            for (const [fx, fz] of [[-0.4, -0.4], [0.4, 0.4]]) beacons.push(toW((box.min.x + box.max.x) / 2 + fx * (box.max.x - box.min.x), top - (p.y || 0) + 0.3, fz * (box.max.z - box.min.z)).clone());
            continue;
        }
        if (/^(curva|deco|vidrio)_(base|seg)$/.test(p.type)) continue;
        if (p.type === "casa" || !T.roof) continue;
        const R = T.roof, k = Math.abs(Math.round(p.x * 13 + p.z * 7));
        const flat = ["c", "a", "b", "d", "e"].filter((n) => R[n] && R[n].flat);
        if (!flat.length) continue;
        const yaw = th;
        // tinacos (casi todos los edificios tienen uno o dos)
        if (k % 10 < 7) {
            const q = R[flat[k % flat.length]];
            kinds.tinaco.push([toW(q.x, q.y, q.z).clone(), yaw + k]);
            if (k % 3 === 0 && flat.length > 1) { const q2 = R[flat[(k + 1) % flat.length]]; kinds.tinaco.push([toW(q2.x + 1.4, q2.y, q2.z).clone(), yaw]); }
        }
        // aires acondicionados
        for (let i = 0; i < (k % 4); i++) {
            const q = R[flat[(k + i + 2) % flat.length]];
            kinds.aire.push([toW(q.x + (i - 1) * 1.6, q.y, q.z - 1.6).clone(), yaw]);
        }
        if (k % 7 === 2) { const q = R[flat[0]]; kinds.antena.push([toW(q.x - 2, q.y, q.z + 1).clone(), yaw]); }
        // espectacular en la azotea, mirando a la calle
        const box = R.box;
        if (k % 6 === 1 && box.max.y < 30 && p.type !== "bodega") {
            const q = R.c && R.c.flat ? R.c : R[flat[0]];
            const w = Math.min((box.max.x - box.min.x) * sx * 0.62, 9.5);
            kinds.cartel.push([toW(0, q.y, (box.max.z - 2.2)).clone(), yaw, w]);
            ads[k % ads.length].push([toW(0, q.y, (box.max.z - 2.2)).clone(), yaw, w]);
        }
    }
    const merged = {
        tinaco: mergeParts([
            P(CYL8, 0x8a8e94, 0, 0.35, 0, 0, 0, 0, 0.75, 0.7, 0.75),
            P(new THREE.CylinderGeometry(1, 1, 1, 14), 0x1a1b1d, 0, 1.25, 0, 0, 0, 0, 0.62, 1.2, 0.62),
            P(new THREE.CylinderGeometry(0.5, 1, 1, 14), 0x1a1b1d, 0, 1.95, 0, 0, 0, 0, 0.62, 0.22, 0.62),
            P(CYL8, 0x2a2b2e, 0, 2.1, 0, 0, 0, 0, 0.2, 0.1, 0.2)
        ]),
        aire: mergeParts([
            P(UNIT_BOX, 0xc9ccd0, 0, 0.45, 0, 0, 0, 0, 1.2, 0.9, 0.9),
            P(CYL8, 0x3a3d42, 0, 0.91, 0, 0, 0, 0, 0.36, 0.04, 0.36),
            P(UNIT_BOX, 0x8f949a, 0, 0.05, 0, 0, 0, 0, 1.3, 0.1, 1.0)
        ]),
        antena: mergeParts([
            P(CYL8, 0x6a6e74, 0, 2.2, 0, 0, 0, 0, 0.05, 4.4, 0.05),
            P(UNIT_BOX, 0x6a6e74, 0, 3.6, 0, 0, 0, 0, 1.4, 0.04, 0.04),
            P(UNIT_BOX, 0x6a6e74, 0, 3.0, 0, 0, 0, 0, 1.0, 0.04, 0.04),
            P(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8e8e8, 0.6, 1.2, 0, 0, 0, -1.2, 0.55, 0.2, 0.55)
        ]),
        // medidas en "anchos de anuncio" (se estira con el ancho w)
        cartel: mergeParts([
            P(UNIT_BOX, 0x3a3d42, -0.3, 0.16, -0.5, 0, 0, 0, 0.02, 0.32, 0.18),
            P(UNIT_BOX, 0x3a3d42, 0.3, 0.16, -0.5, 0, 0, 0, 0.02, 0.32, 0.18),
            P(UNIT_BOX, 0x3a3d42, -0.3, 0.29, -0.28, 0, 0, 0, 0.015, 0.015, 0.45),
            P(UNIT_BOX, 0x3a3d42, 0.3, 0.29, -0.28, 0, 0, 0, 0.015, 0.015, 0.45),
            P(UNIT_BOX, 0x2b2d31, 0, 0.55, -0.06, 0, 0, 0, 1.04, 0.54, 0.1),
            P(UNIT_BOX, 0x4a4d52, 0, 0.275, 0.12, 0, 0, 0, 1.0, 0.008, 0.3)
        ])
    };
    const o = new THREE.Object3D();
    const place = (geo, material, list, scaleFn) => {
        if (!list.length) return null;
        const im = new THREE.InstancedMesh(geo, material, list.length);
        list.forEach(([pos, yaw, w], i) => {
            o.position.copy(pos); o.rotation.set(0, yaw, 0);
            if (scaleFn) scaleFn(o, w); else o.scale.set(1, 1, 1);
            o.updateMatrix(); im.setMatrixAt(i, o.matrix);
        });
        im.castShadow = true; im.receiveShadow = true;
        im.computeBoundingSphere();
        scene.add(im);
        return im;
    };
    place(merged.tinaco, vcMat, kinds.tinaco);
    place(merged.aire, vcMat, kinds.aire);
    place(merged.antena, vcMat, kinds.antena);
    // el poste del espectacular mide 1 de ancho: se estira al ancho del anuncio
    place(merged.cartel, vcMat, kinds.cartel, (ob, w) => ob.scale.set(w, w, 1));
    const face = new THREE.PlaneGeometry(1, 0.5);
    ads.forEach((list, i) => {
        if (!list.length) return;
        const im = place(face, roofAdMaterial(i), list.map(([pos, yaw, w]) => [pos.clone().add(new THREE.Vector3(Math.sin(yaw) * 0.01, 0.55 * w, Math.cos(yaw) * 0.01)), yaw, w]), (ob, w) => ob.scale.set(w, w, 1));
        if (im) im.castShadow = false;
    });
    if (beacons.length) {
        towerBeacons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), beacons.length);
        beacons.forEach((pos, i) => { o.position.copy(pos); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); towerBeacons.setMatrixAt(i, o.matrix); });
        towerBeacons.frustumCulled = false;
        scene.add(towerBeacons);
    }
}

const CORP_NAMES = ["TORRE SOL", "GRUPO AZTECA", "BANCO NORTE", "TORRE CRISTAL", "CORPORATIVO OMEGA", "SEGUROS ATLAS", "TORRE MAYA", "PLAZA REFORMA", "TELECOM MX", "TORRE DIAMANTE"];
const IND_NAMES = ["BODEGA", "FABRICA", "ALMACEN", "TRANSPORTES", "RECICLADORA", "ACERERA", "EMPACADORA"];
const RES_NAMES = ["APARTAMENTOS", "RESIDENCIAL", "CONDOMINIOS", "LOFTS", "TACOS", "LAVANDERIA", "FARMACIA", "PANADERIA", "PAPELERIA", "ESTETICA"];

function district(bx, bz) {
    if (isBarrio(bx, bz)) return "barrio";
    if (bx > 200 && bz > 200) return "industrial";
    const d = Math.max(Math.abs(bx), Math.abs(bz));
    if (d < 170) return "downtown";
    if (d < 300) return "midtown";
    return "residential";
}

function createLots(bx, bz) {
    const dist = Math.hypot(bx, bz);
    const zone = district(bx, bz);
    if (zone === "barrio") { createBarrioBlock(bx, bz); return; }
    // en el centro, algunas manzanas tienen una sola torre gigante con plaza
    if (zone === "downtown" && cityRand() < 0.35 && !overlapsFootprint(bx - 31, bx + 31, bz - 31, bz + 31)) {
        const w = Math.round(crnd(36, 44)), d = Math.round(crnd(36, 44));
        const h = Math.round(crnd(95, 150) * Math.max(0.7, 1 - dist / 500));
        const rot = Math.floor(cityRand() * 4);
        const style = cityRand() < 0.6 ? 4 : 1;
        const color = cpick([0xb8c4cc, 0xd8d2c4, 0x9fb0bd]), signColor = cpick([0x15171a, 0x8c6d2f, 0x1a3a5c]), name = cpick(CORP_NAMES);
        placeTower(pickTower(cityRand()), bx, bz, rot, h, 1.5);   // torre gigante de Blender con plaza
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
            // edificios de Blender (estilo Miami) fuera del centro
            let model = null, tower = null;
            if (zone !== "downtown") {
                model = pickEdif(zone, cityRand());
                [w, d, h] = EDIF_DIMS[model];
            } else {
                tower = pickTower(cityRand());
                [w, d] = TOWER_DIMS[tower];
            }
            const color = cpick(BUILDING_COLORS), signColor = cpick(SIGN_COLORS);
            const odd = rot % 2 === 1;
            const hw = (odd ? d : w) / 2, hd = (odd ? w : d) / 2;
            if (overlapsFootprint(cx - hw - 1.5, cx + hw + 1.5, cz - hd - 1.5, cz + hd + 1.5)) continue;
            if (model) { placeEdif(model, cx, cz, rot); continue; }
            if (tower) { placeTower(tower, cx, cz, rot, h); continue; }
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
    const panel = new THREE.Mesh(UNIT_BOX, mat(0x284c82, { roughness: 0.5 }));
    panel.scale.set(3.2, 3.2, 0.25);
    panel.position.set(bx, 6.2, bz - 31.2);
    scene.add(panel);
    const pl = makeLetters("P", { height: 3.4, color: 0xffffff, font: "sans", depth: 0.08 });
    pl.position.set(bx, 6.15, bz - 31.05);
    scene.add(pl);
    const sign = makeLetters("ESTACIONAMIENTO", { height: 0.9, maxWidth: 7, color: 0xffffff, font: "black", depth: 0.06 });
    sign.position.set(bx, 4.15, bz - 31.05);
    const back = new THREE.Mesh(UNIT_BOX, mat(0x1d2f52)); back.scale.set(7.4, 0.9, 0.2); back.position.set(bx, 4.1, bz - 31.2); scene.add(back);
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

// =====================================================================
// CABARET "FLAMINGO ROSA" (+18): club para adultos con escenario,
// bailarinas, barra, zona VIP, DJ, bola de disco y música.
// Solo para mayores de edad (aviso en la entrada). Nada explícito.
// =====================================================================
const CAB = { X: 200, Z: 128, W: 36, D: 30, H: 10, IH: 6.2 };
let cabaret = null;
function flamingoTexture() {
    return canvasTex(512, 640, (g) => {
        g.clearRect(0, 0, 512, 640);
        g.lineCap = "round"; g.lineJoin = "round";
        const tube = (w, col, blur) => { g.strokeStyle = col; g.lineWidth = w; g.shadowColor = "#ff3da6"; g.shadowBlur = blur; };
        const draw = () => {
            g.beginPath();
            // cuello y cabeza
            g.moveTo(250, 300); g.bezierCurveTo(150, 250, 170, 130, 250, 110); g.bezierCurveTo(310, 95, 330, 150, 300, 175);
            g.moveTo(300, 120); g.lineTo(360, 150); g.lineTo(330, 175);        // pico
            // cuerpo
            g.moveTo(250, 300); g.bezierCurveTo(330, 270, 430, 300, 420, 360); g.bezierCurveTo(400, 420, 300, 420, 250, 380); g.bezierCurveTo(220, 350, 230, 315, 250, 300);
            // ala
            g.moveTo(300, 330); g.bezierCurveTo(340, 320, 380, 340, 395, 365);
            // patas
            g.moveTo(320, 410); g.lineTo(320, 600); g.moveTo(320, 500); g.lineTo(380, 470); g.lineTo(330, 470);
            g.stroke();
            // ojo
            g.beginPath(); g.arc(275, 135, 6, 0, Math.PI * 2); g.stroke();
        };
        tube(22, "rgba(255,60,166,.55)", 40); draw();
        tube(10, "#ff4fb0", 18); draw();
        tube(4, "#ffd6ee", 4); draw();
    });
}
function curtainTexture() {
    return canvasTex(256, 256, (g) => {
        for (let x = 0; x < 256; x++) {
            const v = 0.55 + 0.45 * Math.sin(x / 256 * Math.PI * 12);
            g.fillStyle = "rgb(" + Math.round(90 + 70 * v) + "," + Math.round(8 + 10 * v) + "," + Math.round(30 + 20 * v) + ")";
            g.fillRect(x, 0, 1, 256);
        }
    });
}
function createCabaret() {
    const { X, Z, W, D, H, IH } = CAB;
    const x0 = X - W / 2, x1 = X + W / 2, z0 = Z - D / 2, z1 = Z + D / 2;   // frente en z0 (mira al sur)
    const g = new THREE.Group();
    scene.add(g);
    const facade = pbrBoxMat("yeso", 2.2, 0xf08cbc, 0.7);
    const velvet = mat(0x6a2470, { roughness: 0.95 });
    const floorM = new THREE.MeshStandardMaterial({ color: 0x2a1530, roughness: 0.12, metalness: 0.3, envMapIntensity: 1.2 });
    const black = mat(0x0b080e, { roughness: 0.8 });
    const chrome = mat(0xe6e8ee, { metalness: 1, roughness: 0.08 });
    const gold = mat(0xd9b356, { metalness: 0.9, roughness: 0.25 });
    const pinkN = basic(0xff3da6), cyanN = basic(0x33f0ff), purpleN = basic(0xb25bff), warmN = basic(0xffc46b);
    const sofa = mat(0x6b0f3a, { roughness: 0.45, metalness: 0.1 });
    const leather = mat(0x1a1a1f, { roughness: 0.35 });
    const box = (cx, cy, cz, sx, sy, sz, m, collide) => {
        const mesh = new THREE.Mesh(m.map ? texBox(sx, sy, sz, m) : UNIT_BOX, m);
        if (!m.map) mesh.scale.set(sx, sy, sz);
        mesh.position.set(cx, cy, cz);
        mesh.castShadow = mesh.receiveShadow = true;
        g.add(mesh);
        if (collide) addCollider(cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2, collide === true ? cy + sy / 2 : collide, { minY: cy - sy / 2 });
        return mesh;
    };
    const cyl = (cx, cy, cz, r, h, m, seg) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 16), m);
        mesh.position.set(cx, cy, cz);
        g.add(mesh);
        return mesh;
    };
    // ---------- exterior ----------
    const T = 0.5, DOOR = 3.2;
    box(x0 + T / 2, H / 2, Z, T, H, D, facade, true);
    box(x1 - T / 2, H / 2, Z, T, H, D, facade, true);
    box(X, H / 2, z1 - T / 2, W, H, T, facade, true);
    box((x0 + X - DOOR / 2) / 2, H / 2, z0 + T / 2, X - DOOR / 2 - x0, H, T, facade, true);
    box((x1 + X + DOOR / 2) / 2, H / 2, z0 + T / 2, x1 - X - DOOR / 2, H, T, facade, true);
    box(X, (H + 3.4) / 2, z0 + T / 2, DOOR, H - 3.4, T, facade, true);
    box(X, H + 0.25, Z, W + 0.4, 0.5, D + 0.4, black, false);                 // azotea
    box(X, IH + 0.05, Z, W - 1, 0.1, D - 1, black, false);                     // techo de adentro
    // cornisa, cejas art déco, torre escalonada sobre la entrada y franjas de neón
    box(X, H - 0.4, z0 - 0.15, W + 0.3, 0.5, 0.4, mat(0x3a1240), false);
    const trim = mat(0xfff1f6, { roughness: 0.5 });
    for (const y of [4.4, 6.0]) box(X, y, z0 - 0.25, W + 0.2, 0.18, 0.6, trim, false);
    box(X, H + 1.4, z0 + 1.2, 13, 2.8, 2.6, facade, false);
    box(X, H + 2.9, z0 + 1.2, 9, 0.6, 2.2, facade, false);
    box(X, H + 3.4, z0 + 1.2, 4.5, 0.5, 1.8, facade, false);
    for (const sx of [-5.2, -3.4, 3.4, 5.2]) box(X + sx, H / 2 + 1.5, z0 - 0.35, 0.5, H - 1, 0.7, trim, false);
    box(X, H + 1.4, z0 - 0.12, 12.6, 0.07, 0.07, cyanN, false);
    for (const [y, n] of [[H - 0.75, pinkN], [0.9, cyanN]]) box(X, y, z0 - 0.06, W - 0.2, 0.08, 0.08, n, false);
    for (const sx of [x0 + 0.1, x1 - 0.1]) box(sx, H / 2, z0 - 0.06, 0.1, H - 1.2, 0.1, pinkN, false);
    // letrero grande y aviso +18
    const sign = makeLetters("Flamingo Rosa", { height: 2.2, maxWidth: 11.5, color: 0xff4fb0, font: "italic", glow: true, depth: 0.12 });
    sign.position.set(X, 8.05, z0 - 0.85);
    sign.rotation.y = Math.PI;
    g.add(sign);
    const adult = makeLetters("+18 SOLO ADULTOS", { height: 0.6, maxWidth: 3.2, color: 0xffffff, font: "black", glow: true, depth: 0.05 });
    adult.position.set(X + 4.6, 2.6, z0 - 0.08);
    adult.rotation.y = Math.PI;
    g.add(adult);
    // flamenco de neón
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 7.5), new THREE.MeshBasicMaterial({ map: flamingoTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    fl.position.set(x0 + 5.5, 5.0, z0 - 0.04);
    fl.rotation.y = Math.PI;
    fl.scale.x = -1;
    g.add(fl);
    nightMats.push({ m: fl.material, day: 0, night: 0 });   // (solo para que exista; el brillo es fijo)
    // marquesina con focos
    box(X, 3.75, z0 - 1.8, 8, 0.35, 3.6, mat(0x1c0c20, { metalness: 0.4, roughness: 0.4 }), false);
    box(X, 3.94, z0 - 1.8, 8.1, 0.05, 3.7, gold, false);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), warmN, 36);
    const o = new THREE.Object3D();
    let bi = 0;
    for (let i = 0; i < 18; i++) {
        o.position.set(X - 3.9 + i * 0.46, 3.55, z0 - 3.6); o.updateMatrix(); bulbs.setMatrixAt(bi++, o.matrix);
        o.position.set(X - 3.9 + i * 0.46, 3.55, z0 - 0.15); o.updateMatrix(); bulbs.setMatrixAt(bi++, o.matrix);
    }
    g.add(bulbs);
    for (const sx of [-3.8, 3.8]) cyl(X + sx, 1.8, z0 - 3.4, 0.08, 3.6, gold);
    // alfombra roja, postes y cordones de terciopelo
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(3, 16), mat(0x9e0f2a, { roughness: 0.95 }));
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(X, 0.07, z0 - 8);
    carpet.receiveShadow = true;
    g.add(carpet);
    const ropeM = mat(0xb0123a, { roughness: 0.6 });
    for (const sx of [-1.9, 1.9]) {
        for (let k = 0; k < 6; k++) {
            const pz = z0 - 1.5 - k * 2.4;
            cyl(X + sx, 0.5, pz, 0.05, 1.0, chrome, 10);
            cyl(X + sx, 1.02, pz, 0.08, 0.08, chrome, 10);
            if (k < 5) {
                const r = cyl(X + sx, 0.88, pz - 1.2, 0.035, 2.4, ropeM, 8);
                r.rotation.x = Math.PI / 2;
            }
        }
    }
    // macetas con palmeras a los lados de la entrada
    for (const sx of [-6, 6]) { cyl(X + sx, 0.45, z0 - 1.5, 0.7, 0.9, mat(0x1a1a1a, { roughness: 0.4 })); addTree(X + sx, z0 - 6); }
    footprints.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, color: "#c46aa0" });
    mapIcons.push({ x: X, z: Z, type: "club18" });
    // ---------- adentro ----------
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, D - 1), floorM);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(X, 0.06, Z);
    floor.receiveShadow = true;
    g.add(floor);
    // forro de terciopelo y tiras de neón alrededor
    box(x0 + T + 0.05, IH / 2, Z, 0.1, IH, D - 1.2, velvet, false);
    box(x1 - T - 0.05, IH / 2, Z, 0.1, IH, D - 1.2, velvet, false);
    for (const [y, n] of [[2.4, pinkN], [5.8, purpleN]]) {
        box(x0 + T + 0.12, y, Z, 0.04, 0.05, D - 1.4, n, false);
        box(x1 - T - 0.12, y, Z, 0.04, 0.05, D - 1.4, n, false);
        box(X, y, z1 - T - 0.12, W - 1.4, 0.05, 0.04, n, false);
    }
    // estrellitas en el techo
    const stars = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), basic(0xfff4fb), 140);
    for (let i = 0; i < 140; i++) { o.position.set(rnd(x0 + 1.2, x1 - 1.2), IH - 0.02, rnd(z0 + 1.2, z1 - 1.2)); o.updateMatrix(); stars.setMatrixAt(i, o.matrix); }
    g.add(stars);
    // escenario al fondo con telón
    const SZ0 = z1 - 9.5;
    box(X, 0.35, SZ0 + 4.25, 20, 0.7, 8.5, black, 0.7);
    box(X, 0.72, SZ0 + 0.02, 20, 0.04, 0.06, pinkN, false);
    const cur = new THREE.Mesh(new THREE.PlaneGeometry(20, IH - 0.7), new THREE.MeshStandardMaterial({ map: curtainTexture(), roughness: 0.85 }));
    cur.position.set(X, 0.7 + (IH - 0.7) / 2, z1 - T - 0.15);
    cur.rotation.y = Math.PI;
    g.add(cur);
    const back = makeLetters("Flamingo", { height: 1.8, maxWidth: 8, color: 0xff4fb0, font: "italic", glow: true, depth: 0.08 });
    back.position.set(X, 4.9, z1 - T - 0.4);
    back.rotation.y = Math.PI;
    g.add(back);
    // pasarela y plataforma redonda
    box(X, 0.35, (SZ0 + z0 + 9.5) / 2, 3, 0.7, SZ0 - (z0 + 9.5), black, 0.7);
    const plat = cyl(X, 0.35, z0 + 8.5, 2.3, 0.7, black, 32);
    addCollider(X - 2.1, X + 2.1, z0 + 6.4, z0 + 10.6, 0.7);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.035, 6, 48), pinkN);
    ring.rotation.x = Math.PI / 2; ring.position.set(X, 0.71, z0 + 8.5);
    g.add(ring);
    for (const sx of [-1.5, 1.5]) box(X + sx, 0.72, (SZ0 + z0 + 9.5) / 2, 0.05, 0.04, SZ0 - (z0 + 9.5), cyanN, false);
    const poles = [[X, z0 + 8.5], [X - 6, z1 - 5], [X + 6, z1 - 5]];
    for (const [px, pz] of poles) { cyl(px, 0.7 + (IH - 0.7) / 2, pz, 0.05, IH - 0.7, chrome, 12); cyl(px, 0.75, pz, 0.3, 0.06, chrome, 20); }
    // bocinas
    for (const sx of [-11, 11]) { box(X + sx, 1.4, SZ0 + 1, 1.2, 2.8, 1, black, true); cyl(X + sx, 1.9, SZ0 + 0.48, 0.38, 0.05, mat(0x333338), 20).rotation.x = Math.PI / 2; cyl(X + sx, 0.9, SZ0 + 0.48, 0.22, 0.05, mat(0x333338), 20).rotation.x = Math.PI / 2; }
    // mesas redondas con sillas alrededor de la pasarela
    const tables = [[X - 5, z0 + 10.5], [X + 5, z0 + 10.5], [X - 5, z0 + 15], [X + 5, z0 + 15], [X - 5.5, z0 + 6], [X + 5.5, z0 + 6]];
    for (const [tx, tz] of tables) {
        cyl(tx, 0.75, tz, 0.55, 0.05, gold, 20); cyl(tx, 0.38, tz, 0.05, 0.74, chrome, 8);
        addCollider(tx - 0.5, tx + 0.5, tz - 0.5, tz + 0.5, 0.8);
        cyl(tx, 0.79, tz, 0.06, 0.06, basic(0xff6ec7), 10);   // velita
    }
    // barra a la izquierda con botellas iluminadas
    const BX = x0 + 4.2;
    box(BX, 0.55, Z - 1, 1.0, 1.1, 14, mat(0x1c1020, { roughness: 0.3, metalness: 0.3 }), true);
    box(BX, 1.13, Z - 1, 1.25, 0.06, 14.2, mat(0xf2e6f0, { roughness: 0.15 }), false);
    box(BX + 0.52, 0.5, Z - 1, 0.03, 0.04, 14, pinkN, false);
    box(x0 + T + 0.4, 2.2, Z - 1, 0.6, 3.6, 12, mat(0x120a14), false);
    for (const y of [1.5, 2.3, 3.1]) box(x0 + T + 0.75, y, Z - 1, 0.25, 0.04, 11.6, mat(0xdfe8ff, { roughness: 0.05, transparent: true, opacity: 0.5 }), false);
    const bottleCols = [0x3fb24a, 0xd4a017, 0x7a1c1c, 0x3a7bd5, 0xe8e8e8, 0xb04ad6];
    const bottles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.08, 0.34, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 3 * 28);
    let bk = 0;
    const bc = new THREE.Color();
    for (const y of [1.5, 2.3, 3.1]) for (let i = 0; i < 28; i++) {
        o.position.set(x0 + T + 0.78, y + 0.19, Z - 6.6 + i * 0.41); o.updateMatrix(); bottles.setMatrixAt(bk, o.matrix);
        bottles.setColorAt(bk++, bc.setHex(bottleCols[(i * 7 + y * 3) % bottleCols.length | 0]).multiplyScalar(1.3));
    }
    g.add(bottles);
    box(x0 + T + 0.32, 2.2, Z - 1, 0.02, 3.4, 11.8, basic(0x5a1a6a), false);   // luz de fondo
    for (let i = 0; i < 6; i++) { const sz = Z - 6.5 + i * 2.2; cyl(BX + 1.1, 0.4, sz, 0.05, 0.8, chrome, 8); cyl(BX + 1.1, 0.82, sz, 0.24, 0.08, leather, 16); }
    // zona VIP a la derecha (más alta, con sillones)
    const VX = x1 - 4.5;
    box(VX, 0.15, Z - 1, 7, 0.3, 16, mat(0x2b0a2e, { roughness: 0.4 }), 0.3);
    box(VX - 3.48, 0.31, Z - 1, 0.04, 0.04, 16, purpleN, false);
    for (let i = 0; i < 3; i++) {
        const sz = Z - 6.5 + i * 5.2;
        box(x1 - T - 0.9, 0.75, sz, 1.0, 0.9, 3.6, sofa, true);
        box(x1 - T - 0.45, 1.35, sz, 0.3, 1.4, 3.6, sofa, false);
        box(x1 - T - 2.2, 0.75, sz - 1.6, 2.4, 0.9, 0.9, sofa, true);
        cyl(x1 - T - 2.5, 0.65, sz + 0.2, 0.6, 0.06, gold, 20);
        cyl(x1 - T - 2.5, 0.48, sz + 0.2, 0.08, 0.36, chrome, 8);
    }
    for (const dz of [-8.6, 6.6]) for (let k = 0; k < 2; k++) cyl(VX - 3.3, 0.8, Z + dz + k * 0, 0.05, 1.0, chrome, 8);
    const vipRope = cyl(VX - 3.3, 1.15, Z - 1, 0.035, 15.2, ropeM, 8);
    vipRope.rotation.x = Math.PI / 2;
    // cabina del DJ
    box(X + 13.5, 0.65, z1 - 3.5, 3.2, 1.3, 1.4, mat(0x111015, { metalness: 0.5, roughness: 0.3 }), true);
    box(X + 13.5, 0.65, z1 - 4.22, 3.0, 1.1, 0.03, cyanN, false);
    for (const sx of [-0.7, 0.7]) cyl(X + 13.5 + sx, 1.33, z1 - 3.5, 0.3, 0.04, mat(0x222228), 20);
    // baños y privado (puertas decoradas)
    box(x0 + 2.5, 1.2, z1 - T - 0.08, 1.4, 2.4, 0.08, mat(0x3a1a40), false);
    const wc = makeSign("BAÑOS", 0x4a1a5a, 1.3); wc.position.set(x0 + 2.5, 2.75, z1 - T - 0.14); wc.rotation.y = Math.PI; g.add(wc);
    // bola de disco y reflectores
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, flatShading: true, envMapIntensity: 2.5 }));
    ball.position.set(X, IH - 1.0, z0 + 12);
    g.add(ball);
    cyl(X, IH - 0.35, z0 + 12, 0.015, 0.7, chrome, 6);
    const beams = [];
    const beamGeo = new THREE.ConeGeometry(0.9, IH - 0.6, 20, 1, true);
    beamGeo.translate(0, -(IH - 0.6) / 2, 0);
    for (const [bx, bz, col] of [[X - 7, z1 - 7, 0xff3da6], [X + 7, z1 - 7, 0x33f0ff], [X - 3, z0 + 6, 0xb25bff], [X + 3, z0 + 6, 0xffc46b]]) {
        const bm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide });
        const b = new THREE.Mesh(beamGeo, bm);
        b.position.set(bx, IH - 0.1, bz);
        g.add(b);
        cyl(bx, IH - 0.15, bz, 0.18, 0.3, black, 12);
        beams.push(b);
    }
    // charcos de luz de colores en el piso que se mueven
    const spots = [];
    const glowT = glowTexture();
    for (const col of [0xff3da6, 0x33f0ff, 0xb25bff, 0xffc46b, 0xff3da6, 0x33f0ff]) {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: glowT, color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
        s.rotation.x = -Math.PI / 2;
        s.position.y = 0.08;
        g.add(s);
        spots.push(s);
    }
    // ---------- gente ----------
    const people = [];
    const addPerson = (outfit, x, y, z, yaw, role, extra) => {
        const h = buildHuman(outfit);
        h.root.position.set(x, y, z);
        h.root.rotation.y = yaw;
        scene.add(h.root);
        const p = Object.assign({ h, role, x, y, z, yaw, t: Math.random() * 10, cheer: 0, wave: 0 }, extra || {});
        people.push(p);
        return p;
    };
    // bailarinas con bikini y liga (bailarinas.glb); si no cargó, se usan mujeres normales
    const dancerOutfit = (person, c1) => GENTE && GENTE[person] ? { female: true, person } :
        { female: true, skin: pick(SKINS_ALL), hair: pick(HAIR), eyes: pick(EYES), hairStyle: "long", top: "tank", fit: "normal", topColor: c1, bottom: "skirt", bottomColor: 0x111111, shoe: 0x111111, clubTint: c1 };
    const dancers = [
        addPerson(dancerOutfit("f_baile1", 0xff2e88), X, 0.7, z0 + 8.5, 0, "pole", { px: X, pz: z0 + 8.5, ang: 0 }),
        addPerson(dancerOutfit("f_baile2", 0x9b30ff), X - 6, 0.7, z1 - 5.6, Math.PI, "stage", { px: X - 6, pz: z1 - 5 }),
        addPerson(dancerOutfit("f_baile3", 0x19d3e6), X + 6, 0.7, z1 - 5.6, Math.PI, "stage", { px: X + 6, pz: z1 - 5 })
    ];
    for (const [tx, tz] of tables.slice(0, 5)) {
        const yaw = Math.atan2(-(X - tx), -((tz < z0 + 8 ? z0 + 8.5 : (tz + 2)) - tz)) + Math.PI;
        const out = randomOutfit();
        const a = Math.atan2(X - tx, 0) ;
        addPerson(out, tx + (tx < X ? -0.9 : 0.9), 0.06, tz + 0.2, tx < X ? -Math.PI / 2 : Math.PI / 2, "seat");
    }
    const bouncerOut = () => Object.assign(randomOutfit(), { female: false, tie: true, top: "jacket", topColor: 0x111114, bottom: "pants", bottomColor: 0x111114, glasses: true, hat: null });
    addPerson(bouncerOut(), X + 2.6, 0.06, z0 - 1.2, Math.PI, "bouncer");
    addPerson(bouncerOut(), X - 2.6, 0.06, z0 + 1.6, -Math.PI / 2 + 0.3, "bouncer");
    addPerson(Object.assign(randomOutfit(), { top: "shirt", topColor: 0x111111 }), x0 + T + 1.6, 0.06, Z - 1, Math.PI / 2, "bartender");
    addPerson(Object.assign(randomOutfit(), { female: false, hat: { type: "capBack", color: 0x111111 } }), X + 13.5, 0.06, z1 - 2.3, Math.PI, "dj");
    // autos de lujo estacionados enfrente
    makeCar(x0 + 4, z0 - 12, Math.PI / 2, 0x00bcd4, "super");
    makeCar(x1 - 4, z0 - 12, -Math.PI / 2, 0xf2f2f2, "car", "descapotable");
    // ---------- cosas que se pueden hacer ----------
    const bounds = { minX: x0 + T, maxX: x1 - T, minZ: z0 + T, maxZ: z1 - T, maxY: IH };
    interiors.push({ minX: bounds.minX, maxX: bounds.maxX, minZ: bounds.minZ, maxZ: bounds.maxZ, doorOut: v3(X, 0, z0 - 3.5), doorIn: v3(X, 0, z0 + 2.5) });
    const tip = () => {
        if (cash < 50) { toast("Necesitas $50 en efectivo para dar propina", 2.5); return; }
        cash -= 50; cashSound();
        cabaret.tips++;
        const d = dancers.reduce((a, b) => (a.h.root.position.distanceTo(player.position) < b.h.root.position.distanceTo(player.position) ? a : b));
        d.wave = 2.5;
        cabaret.bills.push(...[0, 1, 2].map(() => ({ t: 0, x: player.position.x, y: 1.4, z: player.position.z, vx: (d.h.root.position.x - player.position.x) * 0.6 + rnd(-0.5, 0.5), vz: (d.h.root.position.z - player.position.z) * 0.6 + rnd(-0.5, 0.5), vy: rnd(2.5, 3.5) })));
        toast(cabaret.tips % 5 === 0 ? "¡La bailarina te dedica el siguiente baile!" : "Le diste $50 de propina", 2);
    };
    for (const sx of [-2.6, 2.6]) interactables.push({ pos: v3(X + sx, 0, z0 + 8.5), r: 2.2, prompt: () => "E: Dar propina a la bailarina ($50)", use: tip });
    interactables.push({ pos: v3(X - 3.4, 0, z1 - 10.5), r: 3, prompt: () => "E: Dar propina en el escenario ($50)", use: tip });
    interactables.push({ pos: v3(BX + 1.3, 0, Z - 1), r: 3.5, prompt: () => "E: Pedir un trago en la barra ($20)", use: () => {
        if (cash < 20) { toast("Necesitas $20 en efectivo", 2.5); return; }
        cash -= 20; cashSound();
        cabaret.drunk = Math.min(90, cabaret.drunk + 30);
        toast(cabaret.drunk > 60 ? "Ya vas bien mareado… cuidado al manejar" : "¡Salud! 🍸", 2.5);
    } });
    interactables.push({ pos: v3(VX - 3.9, 0, Z - 1), r: 2.5, prompt: () => cabaret.vip ? null : "E: Entrar a la zona VIP ($300)", use: () => {
        if (cash < 300) { toast("La zona VIP cuesta $300 en efectivo", 2.5); return; }
        cash -= 300; cashSound();
        cabaret.vip = true;
        vipRope.visible = false;
        const bottle = cyl(x1 - T - 2.5, 0.86, Z - 6.3, 0.08, 0.36, mat(0x1d4d2a, { metalness: 0.3, roughness: 0.2 }), 10);
        cyl(x1 - T - 2.5, 0.72, Z - 6.3, 0.22, 0.2, chrome, 14);
        toast("Bienvenido a la zona VIP: botella en tu mesa y la mejor vista del escenario", 3.5);
    } });
    cabaret = { bounds, dancers, people, ball, beams, spots, bills: [], tips: 0, drunk: 0, vip: false, warned: false, beatAt: 0, beat: 0, inside: 0, billMesh: null, group: g };
    const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0x8fd18b, side: THREE.DoubleSide }));
    cabaret.billProto = bill;
}

// baile: se parte de la pose quieta y se le suman giros (nada explícito)
const _cq = new THREE.Quaternion(), _cE2 = new THREE.Euler();
function addRot(bone, x, y, z) { bone.quaternion.multiply(_cq.setFromEuler(_cE2.set(x, y, z))); }
function updateCabaret(dt) {
    for (const sp of spinners) sp.rotation.y += dt * 0.7;
    const C = cabaret;
    if (!C) return;
    const pp = player.position, b = C.bounds;
    const inside = pp.x > b.minX && pp.x < b.maxX && pp.z > b.minZ && pp.z < b.maxZ && pp.y < 5;
    C.inside += ((inside ? 1 : 0) - C.inside) * Math.min(1, dt * 3);
    if (inside && !C.warned) { C.warned = true; toast("Flamingo Rosa · Club para adultos (+18). Propinas, barra y zona VIP con E.", 5); }
    const dist = Math.hypot(camera.position.x - CAB.X, camera.position.z - CAB.Z);
    const near = dist < 70;
    const show = dist < 260;      // de lejos no se dibuja (ahorra mucho)
    if (C.group.visible !== show) { C.group.visible = show; for (const p of C.people) p.h.root.visible = show; }
    const t = elapsed;
    if (near) {
        // bailarinas
        for (const d of C.dancers) {
            d.t += dt;
            const h = d.h, s = Math.sin(d.t * 2.2), c2 = Math.cos(d.t * 1.1);
            let up = 0.35 + 0.35 * Math.max(0, Math.sin(d.t * 0.9));
            if (d.role === "pole") {
                d.ang += dt * 0.55;
                const r = 0.42;
                h.root.position.set(d.px + Math.sin(d.ang) * r, 0.7, d.pz + Math.cos(d.ang) * r);
                h.root.rotation.y = d.ang + Math.PI;
                up = 0.55 + 0.25 * Math.sin(d.t * 1.3);
            } else {
                h.root.position.x = d.px + Math.sin(d.t * 0.6) * 0.8;
                h.root.rotation.y = Math.PI + Math.sin(d.t * 0.45) * 0.9;
            }
            if (d.wave > 0) {
                d.wave -= dt;
                const dx = pp.x - h.root.position.x, dz = pp.z - h.root.position.z;
                h.root.rotation.y = Math.atan2(dx, dz);
            }
            poseHuman(h, { t: d.t, move: 0.18, phase: d.t * 4.4, up: d.wave > 0 ? 0 : up, call: d.wave > 0 ? 0.9 : 0 });
            const B = h.bones;
            addRot(B.hips, 0, s * 0.25, s * 0.12);
            addRot(B.spine, 0, -s * 0.15, -s * 0.1);
            addRot(B.chest, 0.05 * c2, -s * 0.1, -s * 0.05);
            addRot(B.head, 0, s * 0.2, s * 0.1);
            h.root.position.y = (d.role === "pole" ? 0.7 : 0.7) + Math.abs(s) * 0.03;
        }
        // público, cadeneros, cantinero y DJ
        for (const p of C.people) {
            if (p.role === "pole" || p.role === "stage") continue;
            p.t += dt;
            if (p.role === "seat") {
                if (p.cheer <= 0 && Math.random() < dt * 0.06) p.cheer = rnd(1.5, 3);
                p.cheer -= dt;
                poseHuman(p.h, { t: p.t, sit: 1, up: p.cheer > 0 ? 0.6 + 0.3 * Math.sin(p.t * 9) : 0 });
                p.h.root.position.y = 0.06 - 0.12;
            } else if (p.role === "dj") {
                poseHuman(p.h, { t: p.t, aim: 0.35 });
                addRot(p.h.bones.head, Math.sin(t * 7.8) * 0.18, 0, 0);
                addRot(p.h.bones.spine, Math.sin(t * 7.8) * 0.05, 0, 0);
            } else {
                poseHuman(p.h, { t: p.t, look: p.role === "bouncer" ? Math.sin(p.t * 0.3) * 0.5 : 0 });
                if (p.role === "bouncer") { addRot(p.h.bones.upL, 0.7, 0, 0); addRot(p.h.bones.upR, 0.7, 0, 0); addRot(p.h.bones.foL, 1.4, 0, 0); addRot(p.h.bones.foR, 1.4, 0, 0); }
            }
        }
        // bola de disco, reflectores y luces en el piso
        C.ball.rotation.y += dt * 0.8;
        C.beams.forEach((bm, i) => {
            bm.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.45;
            bm.rotation.x = Math.cos(t * 0.55 + i) * 0.35;
        });
        C.spots.forEach((s, i) => {
            s.position.x = CAB.X + Math.sin(t * 0.5 + i * 1.3) * 12;
            s.position.z = CAB.Z - 3 + Math.cos(t * 0.37 + i * 2.1) * 9;
            s.material.opacity = 0.35 + 0.25 * Math.sin(t * 2 + i);
        });
        // billetes que vuelan al escenario
        for (let i = C.bills.length - 1; i >= 0; i--) {
            const bl = C.bills[i];
            if (!bl.mesh) { bl.mesh = C.billProto.clone(); scene.add(bl.mesh); }
            bl.t += dt; bl.vy -= 6 * dt;
            bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.z += bl.vz * dt;
            if (bl.y < 0.75) { bl.y = 0.75; bl.vx *= 0.5; bl.vz *= 0.5; bl.vy = 0; }
            bl.mesh.position.set(bl.x, bl.y, bl.z);
            bl.mesh.rotation.set(bl.t * 5, bl.t * 3, 0);
            if (bl.t > 4) { scene.remove(bl.mesh); C.bills.splice(i, 1); }
        }
        // música (bombo, platillo y bajo) cuando estás cerca de la puerta o adentro
        if (actx) {
            const vol = C.inside > 0.05 ? 0.9 * C.inside : Math.max(0, 1 - Math.hypot(pp.x - CAB.X, pp.z - (CAB.Z - CAB.D / 2)) / 22) * 0.25;
            const spb = 60 / 118;
            if (vol > 0.02) {
                const now = actx.currentTime;
                if (C.beatAt < now) C.beatAt = now + 0.05;
                while (C.beatAt < now + 0.25) {
                    const k = C.beat++ % 16, dl = C.beatAt - now;
                    tone(58, 0.22, 0.16 * vol, "sine", dl);
                    tone(115, 0.06, 0.05 * vol, "triangle", dl);
                    noiseBurst2(0.05, 0.035 * vol, 7000, dl + spb / 2);
                    const bass = [55, 55, 65.4, 49][(k >> 2) % 4];
                    tone(bass, spb * 0.45, 0.07 * vol, "sawtooth", dl + spb / 2);
                    if (k % 4 === 2) tone([440, 523, 587, 659][(k >> 2) % 4], 0.18, 0.025 * vol, "square", dl + spb * 0.25);
                    C.beatAt += spb;
                }
            }
        }
    }
    if (C.drunk > 0) C.drunk = Math.max(0, C.drunk - dt);
}
// mareo después de los tragos: la cámara se mece un poco
function applyDrunk() {
    if (!cabaret || cabaret.drunk <= 0) return;
    const k = Math.min(1, cabaret.drunk / 30);
    camera.rotation.z += Math.sin(elapsed * 1.3) * 0.05 * k;
    camera.rotation.x += Math.sin(elapsed * 0.9) * 0.02 * k;
}
function noiseBurst2(dur, vol, cutoff, delay) {
    if (!actx || !noiseBuf || vol <= 0.001) return;
    noiseHit(actx.currentTime + (delay || 0), dur, vol, "highpass", cutoff);
}

// =====================================================================
// BARRIO (las afueras de la ciudad): casas bajas con rejas, pandillas,
// casas de seguridad con mercancía, casas para robar, vendedores en las
// esquinas y dos compradores donde vendes lo que robas.
// =====================================================================
const BARRIO_D = 440;
const BARRIO_COLORS = [0xe8b4a0, 0xa8c8b0, 0xe6d39a, 0xb0c4de, 0xd8a8c8, 0xf0e0c8, 0x9fc4c0, 0xe0a878, 0xc8b8e0];
const houseLoot = [];      // casas con interior
const buyers = [];
let dealerCount = 0;
function isBarrio(bx, bz) { return Math.max(Math.abs(bx), Math.abs(bz)) >= BARRIO_D; }
const fmtLoot = () => {
    const L = inv.loot || { joyas: 0, mercancia: 0 };
    return L.joyas + L.mercancia > 0 ? "   ·   🎒 Bolsa: joyas " + fmt(L.joyas) + " · mercancía " + fmt(L.mercancia) : "";
};
function addBagLoot(kind, v, label) {
    inv.loot = inv.loot || { joyas: 0, mercancia: 0 };
    inv.loot[kind] += Math.round(v);
    toast("🎒 +" + fmt(v) + " " + label + " a tu bolsa · Véndelo con un comprador ($ en el mapa)", 3.5);
    cashSound();
}

// casas de un bloque del barrio: se juntan en una sola malla
function createBarrioBlock(bx, bz) {
    const parts = [];
    const k0 = (Math.imul(bx / 40 + 101, 73856093) ^ Math.imul(bz / 40 + 37, 19349663)) >>> 0;
    // ¿qué casa de este bloque tiene interior? (unas 1 de cada 7 de pandilla y 1 de cada 7 normal)
    const special = (k0 % 7 === 0) ? "trap" : (k0 % 7 === 3 ? "home" : null);
    let specialDone = false;
    for (const side of [0, 1, 2, 3]) {
        for (let i = -1; i <= 1; i++) {
            const along = i * 20 + crnd(-1.5, 1.5);
            // frente hacia la calle
            const rot = side;                       // 0: frente +Z, 1: +X, 2: -Z, 3: -X
            const off = 22.5;
            const lx = side === 1 ? off : side === 3 ? -off : along;
            const lz = side === 0 ? off : side === 2 ? -off : along;
            if ((side === 1 || side === 3) && Math.abs(i) === 1) continue;   // esquinas: no se enciman
            const x = bx + lx, z = bz + lz;
            const w = Math.round(crnd(10, 13)), d = 9, h = crnd(3.4, 4.2);
            if (special && !specialDone && i === 0 && side === (k0 % 4)) {
                specialDone = true;
                createEnterableHouse(x, z, rot, special, k0);
                continue;
            }
            const th = rot * Math.PI / 2, cs = Math.cos(th), sn = Math.sin(th);
            const T = (ax, az) => [x + ax * cs + az * sn, z - ax * sn + az * cs];
            const col = BARRIO_COLORS[(k0 + side * 3 + i + 7) % BARRIO_COLORS.length];
            const add = (geo, color, ax, ay, az, sx, sy, sz, ry) => {
                const [wx, wz] = T(ax, az);
                parts.push(P(geo, color, wx, ay, wz, 0, th + (ry || 0), 0, sx, sy, sz));
            };
            add(UNIT_BOX, col, 0, h / 2, 0, w, h, d);
            add(UNIT_BOX, shade(col, 0.75), 0, h + 0.15, 0, w + 0.5, 0.3, d + 0.5);
            add(UNIT_BOX, 0xdedad2, 0, 0.3, 0, w + 0.1, 0.6, d + 0.1);
            // puerta con reja y ventanas con barrotes
            add(UNIT_BOX, 0x5a3a2a, w * 0.22, 1.1, d / 2 + 0.03, 1.0, 2.2, 0.06);
            add(UNIT_BOX, 0x1c1c1c, w * 0.22, 1.1, d / 2 + 0.08, 1.1, 2.3, 0.03);
            for (const wxp of [-w * 0.22]) {
                add(UNIT_BOX, 0x1d2a33, wxp, 1.7, d / 2 + 0.03, 2.0, 1.2, 0.05);
                for (let b = -2; b <= 2; b++) add(UNIT_BOX, 0x222222, wxp + b * 0.4, 1.7, d / 2 + 0.1, 0.05, 1.3, 0.05);
                add(UNIT_BOX, 0xf0ece4, wxp, 1.05, d / 2 + 0.12, 2.2, 0.08, 0.25);
            }
            // porche con techito
            add(UNIT_BOX, shade(col, 0.6), w * 0.22, 2.6, d / 2 + 0.9, 2.2, 0.12, 1.8);
            add(UNIT_BOX, 0xeeeeee, w * 0.22 + 1.0, 1.3, d / 2 + 1.7, 0.12, 2.6, 0.12);
            add(UNIT_BOX, 0xeeeeee, w * 0.22 - 1.0, 1.3, d / 2 + 1.7, 0.12, 2.6, 0.12);
            // reja de malla al frente
            const fz = d / 2 + 4.5;
            add(UNIT_BOX, 0x9aa0a6, 0, 0.7, fz, w + 2, 1.4, 0.04);
            add(UNIT_BOX, 0x7d8288, 0, 1.4, fz, w + 2, 0.06, 0.08);
            for (let p = -2; p <= 2; p++) add(UNIT_BOX, 0x7d8288, p * (w + 2) / 4, 0.75, fz, 0.08, 1.5, 0.08);
            // aire, antena parabólica y tinaco en el techo
            if ((k0 + i + side) % 3 === 0) add(UNIT_BOX, 0xc9ccd0, w * 0.38, 1.9, d / 2 + 0.3, 0.7, 0.45, 0.5);
            if ((k0 + i) % 2 === 0) add(UNIT_CYL, 0x1a1b1d, -w * 0.3, h + 0.9, -d * 0.2, 0.55, 1.2, 0.55);
            if ((k0 + side) % 3 === 1) add(SMALL_SPH, 0xe8e8e8, w * 0.3, h + 0.55, 0, 0.45, 0.2, 0.45);
            // colisión y huella en el mapa
            const odd = rot % 2 === 1, hw = (odd ? d : w) / 2 + 0.25, hd = (odd ? w : d) / 2 + 0.25;
            addCollider(x - hw, x + hw, z - hd, z + hd, h + 0.3);
            footprints.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, color: "#cdb8a8" });
        }
    }
    if (parts.length) {
        const m = new THREE.Mesh(mergeParts(parts), vcMat);
        m.castShadow = true; m.receiveShadow = true;
        scene.add(m);
        m.position.set(0, 0, 0);
        const holder = new THREE.Group();
        holder.position.set(bx, 0, bz);
        m.position.set(-bx, 0, -bz);
        holder.add(m);
        scene.add(holder);
        cullables.push(holder);
    }
    // un auto viejo estacionado y, en algunas esquinas, vendedores con su vigía
    if (cityRand() < 0.6) makeCar(bx + crnd(-20, 20), bz + 35.4, Math.PI / 2, cpick(CAR_COLORS), "car");
    if ((k0 >>> 5) % 4 === 1 && dealerCount < 12) {
        dealerCount++;
        const cx = bx + 30, cz = bz + 30;
        createDealer(cx, cz, k0);
    }
}

// vendedor de la esquina: si le apuntas, levanta las manos y tira su mochila
function createDealer(x, z, k) {
    const out = randomOutfit();
    out.female = false; out.top = "hoodie"; out.topColor = pick([0x1d1d22, 0x7a2430, 0x2f6b3a, 0x2a3f8a]); out.hat = { type: k % 2 ? "bandana" : "capBack", color: out.topColor };
    const n = createNpc({ kind: "dealer", x, z, yaw: rnd(0, 6.28), outfit: out });
    n.act = { type: "look", t: 0, dur: 1e9 };
    n.dealer = { robbed: false, resetAt: 0 };
    // vigías (se ponen bravos si te metes con el vendedor o si oyen balazos)
    for (let i = 0; i < 2; i++) {
        const lo = randomOutfit();
        lo.female = false; lo.top = pick(["tank", "flannel", "hoodie"]); lo.hat = { type: "bandana", color: out.topColor };
        const t = createNpc({ kind: "thug", x: x + (i ? -3 : 2.5), z: z + (i ? 1.5 : -2.5), yaw: rnd(0, 6.28), outfit: lo });
        t.calm = true;
        t.gang = n;
    }
}
function updateDealer(n, dt, dx, dz, dist) {
    const D = n.dealer;
    if (n.handsT > 0) {
        n.handsT -= dt;
        if (!D.robbed) {
            D.robbed = true;
            D.resetAt = elapsed + 300;
            n.act = null;
            const p = n.group.position;
            dropLootBag(p.x + Math.sin(n.group.rotation.y) * 0.9, p.z + Math.cos(n.group.rotation.y) * 0.9, "mercancia", Math.round(rnd(500, 1100) / 10) * 10, "en mercancía");
            toast("😨 «¡Ya, ya! ¡Llévatela!» · Tiró su mochila", 2.5);
            // los vigías se dan cuenta
            for (const o of npcs) if (o.gang === n && o.alive) setTimeout(() => { o.alerted = true; o.calm = false; }, 1500);
        }
        turnTo(n.group, yawTo(dx, dz), Math.min(1, dt * 8));
        return 1;
    }
    if (D.robbed && elapsed > D.resetAt) { D.robbed = false; n.act = { type: "look", t: 0, dur: 1e9 }; }
    if (n.act) n.act.t += dt;
    if (dist < 10) turnTo(n.group, yawTo(dx, dz), Math.min(1, dt * 3));
    return 0;
}
// mochila / paquete tirado en el piso
function dropLootBag(x, z, kind, value, label) {
    const g = new THREE.Group();
    const bag = new THREE.Mesh(UNIT_BOX, mat(0x2a2d33, { roughness: 0.9 }));
    bag.scale.set(0.5, 0.35, 0.3); bag.position.y = 0.18;
    g.add(bag);
    const strap = new THREE.Mesh(UNIT_BOX, mat(0x111111)); strap.scale.set(0.06, 0.4, 0.32); strap.position.set(0.12, 0.22, 0); g.add(strap);
    g.position.set(x, floorHeight(x, z, 1), z);
    g.rotation.y = rnd(0, 6);
    scene.add(g);
    const it = {
        pos: v3(x, 0, z), r: 1.8, prompt: () => it.done ? null : "E: Recoger la mochila (" + fmt(value) + " en " + (kind === "joyas" ? "joyas" : "mercancía") + ")",
        use: () => { if (it.done) return; it.done = true; scene.remove(g); handAction("grab"); addBagLoot(kind, value, label); }
    };
    interactables.push(it);
}

// ---------- casas con interior: casa de seguridad (pandilla) o casa normal ----------
function createEnterableHouse(x, z, rot, kind, k0) {
    const w = 12, d = 10, h = 3.8, t = 0.3, DW = 1.4;
    const th = rot * Math.PI / 2, cs = Math.cos(th), sn = Math.sin(th);
    const odd = rot % 2 === 1;
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = th;
    scene.add(g);
    cullables.push(g);
    const L2W = (lx, lz) => new THREE.Vector3(x + lx * cs + lz * sn, 0, z - lx * sn + lz * cs);
    const box = (lx, ly, lz, sx, sy, sz, material, solid) => {
        const m = new THREE.Mesh(material.map ? texBox(sx, sy, sz, material) : UNIT_BOX, material);
        if (!material.map) m.scale.set(sx, sy, sz);
        m.position.set(lx, ly, lz);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
        if (solid) {
            const p = L2W(lx, lz), hx = (odd ? sz : sx) / 2, hz = (odd ? sx : sz) / 2;
            addCollider(p.x - hx, p.x + hx, p.z - hz, p.z + hz, ly + sy / 2, { minY: ly - sy / 2 });
        }
        return m;
    };
    const col = kind === "trap" ? 0x9a8f86 : BARRIO_COLORS[k0 % BARRIO_COLORS.length];
    const wallM = mat(col, { roughness: 0.9 }), inM = pbrBoxMat("yeso", 2, kind === "trap" ? 0xb8b0a0 : 0xf2ece0, 0.9);
    const dx0 = w * 0.22;
    // paredes con hueco para la puerta (al frente, +Z)
    box(-w / 2 + t / 2, h / 2, 0, t, h, d, wallM, true);
    box(w / 2 - t / 2, h / 2, 0, t, h, d, wallM, true);
    box(0, h / 2, -d / 2 + t / 2, w, h, t, wallM, true);
    const segL = (dx0 - DW / 2) + w / 2, segR = w / 2 - (dx0 + DW / 2);
    box(-w / 2 + segL / 2, h / 2, d / 2 - t / 2, segL, h, t, wallM, true);
    box(w / 2 - segR / 2, h / 2, d / 2 - t / 2, segR, h, t, wallM, true);
    box(dx0, (2.3 + h) / 2, d / 2 - t / 2, DW, h - 2.3, t, wallM, false);
    box(0, h + 0.15, 0, w + 0.5, 0.3, d + 0.5, mat(shade(col, 0.7)), false);
    box(0, 0.05, 0, w - 2 * t, 0.1, d - 2 * t, interiorMat(kind === "trap" ? "concrete" : "wood"), false);
    box(0, h - 0.05, 0, w - 2 * t, 0.1, d - 2 * t, mat(0xeae6de), false);
    // forro por dentro
    box(-w / 2 + t + 0.02, h / 2, 0, 0.04, h, d - 2 * t, inM, false);
    box(w / 2 - t - 0.02, h / 2, 0, 0.04, h, d - 2 * t, inM, false);
    box(0, h / 2, -d / 2 + t + 0.02, w - 2 * t, h, 0.04, inM, false);
    // ventanas tapadas (trap) o con cortina
    for (const wx of [-w * 0.22]) {
        box(wx, 1.7, d / 2 + 0.02, 2.0, 1.2, 0.05, kind === "trap" ? mat(0x8a6a4a) : mat(0x1d2a33), false);
        if (kind === "trap") for (let b = 0; b < 3; b++) box(wx, 1.3 + b * 0.4, d / 2 + 0.06, 2.2, 0.18, 0.04, mat(0x7a5a3a), false);
    }
    // grafiti y basura afuera de la casa de seguridad
    if (kind === "trap") {
        const tag = makeLetters(pick(["LOS 13", "VATOS", "305", "LOCOS"]), { height: 0.9, color: pick([0x39e57a, 0xff3da6, 0x33f0ff]), font: "italic", depth: 0.01 });
        tag.position.set(-w * 0.2, 2.9, d / 2 + 0.03);
        g.add(tag);
        for (let i = 0; i < 3; i++) box(-w / 2 + 1 + i * 0.9, 0.35, d / 2 + 2.2, 0.6, 0.7, 0.6, mat(0x3a3a3a), false);
    }
    // puerta con cerradura
    const door = makeHingedDoor(g, L2W, odd, dx0 - DW / 2, d / 2 - t / 2, DW, 2.25, interiorMat("woodDark"), 1, { frame: mat(0xb0b4b8, { metalness: 0.7 }), openAng: -Math.PI * 0.55 });
    const H = { kind, x, z, door, locked: true, pick: 0, inside: false, thugs: [], loot: [], resetAt: 0,
        bounds: (() => { const a = L2W(-w / 2, -d / 2), b = L2W(w / 2, d / 2); return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) }; })() };
    houseLoot.push(H);
    interiors.push({ minX: H.bounds.minX, maxX: H.bounds.maxX, minZ: H.bounds.minZ, maxZ: H.bounds.maxZ, doorOut: L2W(dx0, d / 2 + 2.5), doorIn: L2W(dx0, d / 2 - 1.5) });
    footprints.push({ minX: H.bounds.minX, maxX: H.bounds.maxX, minZ: H.bounds.minZ, maxZ: H.bounds.maxZ, color: kind === "trap" ? "#8a7a7a" : "#cdb8a8" });
    mapIcons.push({ x, z, type: kind === "trap" ? "trap" : "house" });
    interactables.push({
        pos: L2W(dx0, d / 2 + 1.1), r: 1.8,
        prompt: () => H.locked ? "Mantén E: forzar la cerradura" + (kind === "trap" ? " (casa de la pandilla, ¡cuidado!)" : " (casa)") : (door.open ? "E: Cerrar la puerta" : "E: Abrir la puerta"),
        use: () => { if (!H.locked) { door.set(!door.open); doorSound(door.open); } },
        hold: (dt) => {
            if (!H.locked) return;
            H.pick += dt / 3.2;
            handAction("dial");
            showHold("Forzando la cerradura…", H.pick);
            if (elapsed % 0.5 < dt) tone(2200 + Math.random() * 500, 0.03, 0.02, "square");
            if (H.pick >= 1) {
                H.locked = false; door.set(true); doorSound(true);
                toast(kind === "trap" ? "Abriste. Adentro está la pandilla… entra con cuidado (el silenciador ayuda)" : "Abriste la casa. Busca cosas de valor", 3);
                // en la casa normal, a veces un vecino te ve (de día)
                if (kind === "home" && DAY.night < 0.5 && Math.random() < 0.35) triggerAlarm(1, 45, "👀 Un vecino te vio forzando la puerta y llamó a la policía");
            }
        }
    });
    interactables.push({ pos: L2W(dx0, d / 2 - 1.2), r: 1.5, prompt: () => H.locked ? null : (door.open ? "E: Cerrar la puerta" : "E: Abrir la puerta"), use: () => { door.set(!door.open); doorSound(door.open); } });
    // muebles
    const sofaM = mat(kind === "trap" ? 0x4a3a30 : 0x6a7f9a, { roughness: 0.9 });
    box(-w / 2 + 1.2, 0.45, -1, 1.2, 0.9, 3.2, sofaM, true);
    box(-w / 2 + 0.75, 0.95, -1, 0.3, 0.9, 3.2, sofaM, false);
    const lootItem = (lx, lz, label, value, kindL, meshFn, holdT) => {
        const ms = meshFn();
        const it = {
            pos: L2W(lx, lz), r: 1.6,
            prompt: () => it.taken ? null : "Mantén E: tomar " + label + " (" + fmt(value) + ")",
            hold: (dt) => {
                if (it.taken) return;
                it.p = (it.p || 0) + dt / holdT;
                handAction(kindL === "joyas" ? "gem" : "grab");
                showHold("Tomando " + label + "…", it.p);
                if (kind === "trap") alertHouse(H, 0.6 * dt);
                if (it.p >= 1) {
                    it.taken = true; ms.forEach((m) => { m.visible = false; });
                    if (kindL === "cash") { cash += value; toast("💵 +" + fmt(value) + " a tu bolsillo", 2.5); cashSound(); }
                    else addBagLoot(kindL, value, label);
                }
            },
            reset() { it.taken = false; it.p = 0; ms.forEach((m) => { m.visible = true; }); },
            hideMeshes() { ms.forEach((m) => { m.visible = false; }); }
        };
        interactables.push(it);
        H.loot.push(it);
    };
    if (kind === "trap") {
        // mesa con paquetes, báscula y billetes
        box(2, 0.75, -1.5, 2.4, 0.08, 1.4, interiorMat("wood"), false);
        for (const lx2 of [1, 3]) for (const lz2 of [-2.1, -0.9]) box(lx2, 0.37, lz2, 0.08, 0.74, 0.08, mat(0x333333), false);
        box(2, 1.2, -4.5 + t + 0.4, 1.6, 0.04, 0.05, basic(0xb05bff), false);   // luz morada
        lootItem(2, -0.3, "los paquetes de la mesa", Math.round(rnd(1800, 3200) / 10) * 10, "mercancia", () => {
            const L = [];
            for (let i = 0; i < 8; i++) { const m = box(1.3 + (i % 4) * 0.45, 0.88, -1.8 + Math.floor(i / 4) * 0.5, 0.36, 0.16, 0.26, mat(0xe8e4d8, { roughness: 0.6 }), false); L.push(m); }
            L.push(box(2.9, 0.86, -1.1, 0.3, 0.1, 0.3, mat(0xc0c4c8, { metalness: 0.6 }), false));
            return L;
        }, 4.5);
        lootItem(-w / 2 + 2.2, -3.2, "el dinero de la pandilla", Math.round(rnd(600, 1400) / 10) * 10, "cash", () => [box(-w / 2 + 1.6, 0.6, -3.6, 0.8, 1.2, 0.6, mat(0x5a606a, { metalness: 0.6 }), true), box(-w / 2 + 1.6, 1.25, -3.6, 0.5, 0.1, 0.3, mat(0x4f9a55), false)], 2.5);
        // pandilleros adentro
        const spots = [[1, 1.2, Math.PI], [-w / 2 + 1.5, -1, Math.PI / 2], [4, -3, -Math.PI / 2]];
        spots.forEach(([lx, lz, yaw], i) => {
            if (i === 2 && k0 % 2) return;
            const p = L2W(lx, lz);
            const o = randomOutfit(); o.female = false; o.top = pick(["tank", "hoodie", "flannel"]); o.hat = { type: "bandana", color: pick([0x7a2430, 0x2a3f8a, 0x111111]) };
            const n = createNpc({ kind: "thug", x: p.x, z: p.z, yaw: th + yaw, outfit: o });
            n.calm = true; n.house = H;
            H.thugs.push(n);
        });
    } else {
        // tele, joyero y cajón con dinero
        box(w / 2 - 0.8, 0.45, -1, 0.6, 0.9, 2.2, interiorMat("woodDark"), true);
        lootItem(w / 2 - 1.8, -1, "la tele", Math.round(rnd(250, 450) / 10) * 10, "mercancia", () => [box(w / 2 - 0.8, 1.35, -1, 0.12, 0.9, 1.6, mat(0x111111, { roughness: 0.2 }), false)], 2.5);
        box(-1, 0.45, -d / 2 + 0.8, 1.8, 0.9, 0.6, interiorMat("wood"), true);
        lootItem(-1, -d / 2 + 1.8, "el joyero", Math.round(rnd(400, 1000) / 10) * 10, "joyas", () => [box(-1.3, 1.0, -d / 2 + 0.8, 0.45, 0.22, 0.3, mat(0x7a2a4a, { roughness: 0.4 }), false)], 2.2);
        lootItem(0.5, -d / 2 + 1.8, "el dinero del cajón", Math.round(rnd(100, 350) / 10) * 10, "cash", () => [box(-0.4, 0.93, -d / 2 + 0.75, 0.3, 0.05, 0.15, mat(0x4f9a55), false)], 1.5);
        // cama
        box(3, 0.3, -d / 2 + 1.6, 2.2, 0.6, 2.8, mat(0xe8e2d8), true);
        box(3, 0.65, -d / 2 + 0.6, 2.2, 0.2, 0.6, mat(0xffffff), false);
    }
}
function alertHouse(H, chance) {
    for (const n of H.thugs) if (n.alive && !n.alerted && Math.random() < chance) { n.alerted = true; n.calm = false; toast("😡 «¡Oye! ¿Quién eres tú?»", 2.5); }
}
function updateHouses(dt) {
    const pp = player.position;
    for (const H of houseLoot) {
        const b = H.bounds;
        const inside = pp.x > b.minX && pp.x < b.maxX && pp.z > b.minZ && pp.z < b.maxZ;
        if (inside && H.kind === "trap") {
            // si entras con el arma en la mano o corriendo, te ven
            const visible = armedGun() && !silenced() ? 1.2 : (keys["shift"] ? 0.8 : 0.25);
            alertHouse(H, visible * dt);
        }
        if (inside && !H.inside) { H.inside = true; H.resetAt = 0; }
        if (!inside && H.inside) { H.inside = false; H.resetAt = elapsed + 360; }
        // la casa se "llena" otra vez después de un rato
        if (H.resetAt && elapsed > H.resetAt && Math.hypot(pp.x - H.x, pp.z - H.z) > 120) {
            H.resetAt = 0;
            H.locked = true; H.pick = 0; H.door.set(false);
            for (const it of H.loot) it.reset();
        }
    }
}

// ---------- compradores: aquí vendes joyas y mercancía ----------
function createBuyer(x, z, yaw, name, rates) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = yaw;
    scene.add(g);
    cullables.push(g);
    // camioneta con las puertas de atrás abiertas y un toldito
    const van = buildCar(0x2a2d33, "car", 0, "van");
    van.position.set(0, 0, -3.2);
    g.add(van);
    for (const sx of [-1, 1]) {
        const dr = new THREE.Mesh(UNIT_BOX, mat(0x2a2d33)); dr.scale.set(1.0, 1.6, 0.06);
        dr.position.set(sx * 1.55, 1.25, -0.45); dr.rotation.y = sx * 1.3; g.add(dr);
    }
    const tarp = new THREE.Mesh(UNIT_BOX, mat(0x2f6b3a)); tarp.scale.set(4, 0.06, 3); tarp.position.set(0, 2.6, 1.3); tarp.rotation.x = -0.15; g.add(tarp);
    for (const sx of [-1.9, 1.9]) { const p = new THREE.Mesh(UNIT_BOX, mat(0x555a60)); p.scale.set(0.08, 2.6, 0.08); p.position.set(sx, 1.3, 2.7); g.add(p); }
    const tbl = new THREE.Mesh(UNIT_BOX, mat(0x8a6a4a)); tbl.scale.set(1.8, 0.08, 0.8); tbl.position.set(0, 0.85, 1.4); g.add(tbl);
    const lt = makeLetters(name, { height: 0.55, maxWidth: 3.6, color: 0xffd23f, font: "black", glow: true, depth: 0.04 });
    lt.position.set(0, 2.95, 2.82); g.add(lt);
    const o = randomOutfit(); o.female = false; o.top = "jacket"; o.topColor = 0x3a2a1f; o.glasses = true; o.chain = true;
    const h = buildHuman(o);
    const wp = new THREE.Vector3(0, 0, 0.6).applyEuler(new THREE.Euler(0, yaw, 0)).add(new THREE.Vector3(x, 0, z));
    h.root.position.copy(wp); h.root.rotation.y = yaw;
    scene.add(h.root);
    const B = { x, z, h, name, rates };
    buyers.push(B);
    addCollider(x - 2.5, x + 2.5, z - 2.5, z + 2.5, 2.5);
    footprints.push({ minX: x - 3, maxX: x + 3, minZ: z - 3, maxZ: z + 3, color: null });
    mapIcons.push({ x, z, type: "buyer" });
    const front = new THREE.Vector3(0, 0, 3.2).applyEuler(new THREE.Euler(0, yaw, 0)).add(new THREE.Vector3(x, 0, z));
    interactables.push({
        pos: front, r: 2.6,
        prompt: () => {
            const L = inv.loot || { joyas: 0, mercancia: 0 };
            const v = Math.round(L.joyas * rates.joyas + L.mercancia * rates.mercancia);
            return v > 0 ? "E: Vender lo que traes en la bolsa a " + name + " por " + fmt(v) + " (paga " + Math.round(rates.joyas * 100) + "% joyas · " + Math.round(rates.mercancia * 100) + "% mercancía)" : name + " compra joyas y mercancía · Tu bolsa está vacía";
        },
        use: () => {
            const L = inv.loot || { joyas: 0, mercancia: 0 };
            const v = Math.round(L.joyas * rates.joyas + L.mercancia * rates.mercancia);
            if (v <= 0) return;
            inv.loot = { joyas: 0, mercancia: 0 };
            cash += v;
            B.happy = 2;
            toast("🤝 Vendiste todo por " + fmt(v) + " en efectivo", 3);
            cashSound();
            saveGame();
        }
    });
}
function updateBuyers(dt) {
    for (const B of buyers) {
        const d = Math.hypot(camera.position.x - B.x, camera.position.z - B.z);
        B.h.root.visible = d < 170;
        if (d > 60) continue;
        B.happy = Math.max(0, (B.happy || 0) - dt);
        poseHuman(B.h, { t: elapsed, call: B.happy > 0 ? 0 : 0 });
        const Bn = B.h.bones;
        addRot(Bn.upL, 0.6, 0, 0.5); addRot(Bn.foL, 1.6, 0, 0); addRot(Bn.upR, 0.6, 0, -0.5); addRot(Bn.foR, 1.6, 0, 0);   // brazos cruzados
        if (B.happy > 0) addRot(Bn.head, Math.sin(elapsed * 8) * 0.15, 0, 0);
    }
}

function createCity() {
    planeWithHole(CITY_HALF * 2, CITY_HALF * 2, 0, 0, BANK_HOLE, pbrMat("pasto", CITY_HALF / 2, CITY_HALF / 2), -0.05);
    const walkMat = pbrMat("banqueta", 66 / 1.8, 66 / 1.8, { color: 0xf4efe6 });
    const plazaMat = pbrMat("banqueta", 66 / 2.2, 66 / 2.2, { color: 0xfff6ea });
    const walkMatHole = pbrMat("banqueta", 66 / 1.8, 66 / 1.8, { color: 0xf4efe6 });
    const parkMat = pbrMat("pasto", 33, 33, { color: 0xd8f0c8 });
    const lotMat = pbrMat("asfalto", 19, 19, { color: 0xdcdce0 });
    for (const bx of BLOCKS) {
        for (const bz of BLOCKS) {
            const kind = SPECIAL_BLOCKS[bx + "," + bz];
            const downtown = Math.abs(bx) <= 120 && Math.abs(bz) <= 120;
            const bm = kind === "parking" ? lotMat : (kind === "park" ? parkMat : (downtown ? plazaMat : walkMat));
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
    createSniperNests();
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
    createCabaret();
    createBuyer(-560 + 9, 200, Math.PI / 2, "EL TUERTO", { joyas: 0.6, mercancia: 1.0 });
    createBuyer(400, 560 - 9, Math.PI, "DON CHUY", { joyas: 1.0, mercancia: 0.65 });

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
    buildEdifInstances();
    createRooftops();
    createFacadeDetails();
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
    createBeach();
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

const NPC_HP = { guard: 100, police: 100, swat: 170, fbi: 130, thug: 110, dealer: 90 };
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
        kind, group: g, h, gun, phone, shop: o.shop || null, scale: h.scale, outfit,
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
    if (worldBuilding) n.wid = worldNpcSeq++;
    else if (!makingPuppet) n.nid = ++netSeq;
    npcs.push(n);
    return n;
}

function removeNpc(n) {
    if (n.removed) return;
    n.removed = true;
    if (n.nid && !n.puppet && netOn) netGone.push(n.nid);
    if (n.puppet) puppets.delete(n.puppet);
    if (n.pool) { scene.remove(n.pool.m); n.pool.m.material.dispose(); n.pool = null; }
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
    pedTimer = 0.3;
    let count = 0;
    for (const n of npcs) if (n.kind === "civilian" && n.alive) count++;
    if (count < [60, 85, 100][quality] ) spawnPedestrian(false);
}

// Levanta las manos (cuando le apuntas). Si estaba llamando a la policía, suelta el teléfono.
function scareNpc(n, sec) {
    if (!n.alive || n.kind === "guard" || n.kind === "thug" || LAW[n.kind]) return;
    if (n.hurtT > 0 || (n.wound && n.fleeT > 0)) return;     // herido: no levanta las manos, huye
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
    if (n.fleeT <= 0) {
        n.dir = Math.sign(n.group.position[n.axis] - player.position[n.axis]) || n.dir;
        // los que están cerca a veces se agachan y se cubren la cabeza antes de correr
        const d = Math.hypot(n.group.position.x - player.position.x, n.group.position.z - player.position.z);
        if (d < 16 && !n.wound && Math.random() < 0.55) n.cowerT = rnd(1.5, 3.5);
        n.act = null;
        if (n.phone) n.phone.visible = false;
    }
    n.fleeT = Math.max(n.fleeT, sec);
}
// ---------- cosas que hace la gente cuando no camina ----------
const NPC_ACTS = ["phone", "look", "talk", "stretch", "phone", "look", "watch"];
function npcExtraPose(n, dist, dx, dz) {
    const B = n.h.bones, t = elapsed + (n.phase0 || 0);
    if (n.cowerT > 0) {                      // agachado, manos en la cabeza
        addRot(B.spine, -(0.5), 0, 0);
        addRot(B.head, -(0.45), 0, 0);
        addRot(B.upL, -(-2.2), 0, 0.5); addRot(B.foL, 2.3, 0, 0);
        addRot(B.upR, -(-2.2), 0, -0.5); addRot(B.foR, 2.3, 0, 0);
        addRot(B.chest, -(Math.sin(t * 22) * 0.02), 0, 0);
        return;
    }
    if (n.armUp > 0.5) {                     // manos arriba: tiembla y voltea a todos lados
        addRot(B.chest, -(Math.sin(t * 19) * 0.025), Math.sin(t * 13) * 0.03, 0);
        addRot(B.head, -(0.12 + Math.sin(t * 2.3) * 0.08), Math.sin(t * 1.7) * 0.35, 0);
        addRot(B.upL, -(Math.sin(t * 23) * 0.04), 0, 0); addRot(B.upR, -(Math.sin(t * 21) * 0.04), 0, 0);
        return;
    }
    if (n.fleeT > 0 && n.moveAmt > 0.5) {    // corriendo asustado: brazos sueltos, voltea hacia atrás
        addRot(B.upL, -(0), 0, -0.5 - Math.sin(t * 11) * 0.3);
        addRot(B.upR, -(0), 0, 0.5 + Math.sin(t * 11) * 0.3);
        addRot(B.head, -(-0.1), Math.sin(t * 1.3) > 0.6 ? 0.9 : 0, 0);
        return;
    }
    const a = n.act;
    if (a) {
        const u = a.t;
        if (a.type === "phone") {            // mira el teléfono y escribe
            addRot(B.head, -(0.45), 0, 0);
            addRot(B.upL, -(-0.25), 0, 0.3); addRot(B.foL, -(-1.4), 0, 0); addRot(B.haL, 0.3, 0, 0);
            addRot(B.upR, -(-0.2), 0, -0.3); addRot(B.foR, -(-1.3 + Math.sin(t * 9) * 0.05), 0, 0);
        } else if (a.type === "look") {      // voltea a un lado y al otro
            addRot(B.head, -(0), Math.sin(u * 0.9) * 0.9, 0);
            addRot(B.chest, -(0), Math.sin(u * 0.9) * 0.25, 0);
        } else if (a.type === "talk") {      // habla moviendo las manos
            addRot(B.upR, -(-0.4 - Math.sin(t * 3.1) * 0.25), 0, -0.2); addRot(B.foR, -(-1.0 - Math.sin(t * 4.3) * 0.3), 0, 0);
            addRot(B.upL, -(-0.2 - Math.sin(t * 2.7 + 1) * 0.2), 0, 0.15); addRot(B.foL, -(-0.7), 0, 0);
            addRot(B.head, -(Math.sin(t * 2) * 0.08), Math.sin(t * 0.8) * 0.2, 0);
        } else if (a.type === "stretch") {   // se estira
            const k = Math.sin(Math.min(1, u / 3) * Math.PI);
            addRot(B.upL, -(-2.6 * k), 0, 0.2 * k); addRot(B.upR, -(-2.6 * k), 0, -0.2 * k);
            addRot(B.spine, -(-0.2 * k), 0, 0); addRot(B.head, -(-0.3 * k), 0, 0);
        } else if (a.type === "watch") {     // ve la hora
            addRot(B.upL, -(-0.5), 0, 0.6); addRot(B.foL, -(-1.6), 0, 0.2); addRot(B.head, -(0.35), 0, 0);
        }
        return;
    }
    // caminando o parado: voltea a verte si pasas cerca (o si traes el arma en la mano)
    if (dist < 9 || (dist < 22 && armedGun())) {
        const want = THREE.MathUtils.clamp(wrapAngle(yawTo(dx, dz) - n.group.rotation.y), -1.0, 1.0);
        n.glance = (n.glance || 0) + (want - (n.glance || 0)) * 0.1;
        addRot(B.head, -(armedGun() ? -0.05 : 0), n.glance, 0);
    } else if (n.glance) n.glance *= 0.9;
}

// =====================================================================
// REACCIONES A LOS DISPAROS Y MUERTES DISTINTAS
//  · Dónde le das: cabeza, pecho/estómago, brazo izquierdo/derecho, pierna izq./der.
//  · Al recibir un tiro: se sacude según el lado del impacto, retrocede, se queja,
//    le queda una mancha de sangre y luego se agarra la herida, cojea o deja el brazo colgando.
//  · Al morir: cada forma de morir tiene su animación (tiro en la cabeza, por el frente,
//    por la espalda, en la pierna, en el hombro, corriendo, escopeta, francotirador,
//    explosión, golpe, atropello) y al final se forma un charco de sangre.
// =====================================================================
const _hz = new THREE.Vector3(), _hq = new THREE.Vector3();
// zona del cuerpo donde pegó la bala (sphere: 0 cabeza, 1 tronco, 2 piernas)
function npcHitZone(n, point, sphere, ro, rd) {
    const g = n.group, p = g.position, yaw = g.rotation.y;
    let wx = point.x - p.x, wz = point.z - p.z;
    if (ro && rd) {   // punto de la bala más cercano al eje del cuerpo (no la orilla de la esfera)
        const hl = rd.x * rd.x + rd.z * rd.z || 1;
        const t = ((p.x - ro.x) * rd.x + (p.z - ro.z) * rd.z) / hl;
        wx = ro.x + rd.x * t - p.x; wz = ro.z + rd.z * t - p.z;
    }
    const s = n.scale || 1;
    const lx = (wx * Math.cos(yaw) - wz * Math.sin(yaw)) / s;   // izquierda del personaje = -x
    const lz = (wx * Math.sin(yaw) + wz * Math.cos(yaw)) / s;
    if (sphere === 0) return "head";
    if (sphere === 2) return lx < 0 ? "legL" : "legR";
    if (Math.abs(lx) > 0.19 && Math.abs(lx) > Math.abs(lz) * 0.8) return lx < 0 ? "armL" : "armR";
    return "torso";
}
// ¿el disparo le llegó por el frente?
function shotFromFront(n, dir) {
    const yaw = n.group.rotation.y;      // el personaje mira hacia (-sin, -cos)
    return (-Math.sin(yaw) * dir.x - Math.cos(yaw) * dir.z) < 0;
}
const ZONE_BONE = { head: "head", torso: "chest", armL: "upL", armR: "upR", legL: "thL", legR: "thR" };
const ZONE_R = { head: 0.105, torso: 0.165, armL: 0.06, armR: 0.06, legL: 0.085, legR: 0.085 };
let bloodMat = null, bloodPoolTex = null;
// mancha de sangre pegada al hueso (se mueve con el cuerpo)
function addWoundMark(n, zone, point) {
    if (!n.h || !n.h.bones) return;
    n.marks = n.marks || 0;
    if (n.marks >= 6) return;
    n.marks++;
    if (!bloodMat) bloodMat = new THREE.MeshStandardMaterial({ color: 0x5a0606, roughness: 0.25, metalness: 0.1 });
    const bone = n.h.bones[zone === "torso" && point.y - n.group.position.y < 1.25 * (n.scale || 1) ? "spine" : ZONE_BONE[zone]];
    if (!bone) return;
    const p = n.group.position, s = n.scale || 1;
    // se pone sobre la piel: misma altura, a la distancia del cuerpo
    _hz.set(point.x - p.x, 0, point.z - p.z);
    let L = _hz.length() || 1;
    const zoneOff = zone === "armL" ? -0.24 : zone === "armR" ? 0.24 : zone === "legL" ? -0.1 : zone === "legR" ? 0.1 : 0;
    const yaw = n.group.rotation.y;
    const cx = p.x + Math.cos(yaw) * zoneOff * s, cz = p.z - Math.sin(yaw) * zoneOff * s;
    _hz.set(point.x - cx, 0, point.z - cz);
    L = _hz.length() || 1;
    _hz.multiplyScalar(ZONE_R[zone] * s / L);
    _hq.set(cx + _hz.x, point.y, cz + _hz.z);
    bone.updateMatrixWorld(true);
    const m = new THREE.Mesh(SMALL_SPH || new THREE.SphereGeometry(1, 8, 6), bloodMat);
    const local = bone.worldToLocal(_hq.clone());
    m.position.copy(local);
    const ws = new THREE.Vector3(); bone.getWorldScale(ws);
    const r = (zone === "head" ? 0.045 : 0.06) / (ws.x || 1);
    m.scale.set(r, r * 1.25, r * 0.55);
    bone.add(m);
}
function bloodPool(n) {
    if (n.pool) return;
    if (!bloodPoolTex) bloodPoolTex = canvasTex(128, 128, (g) => {
        g.clearRect(0, 0, 128, 128);
        for (let i = 0; i < 7; i++) {
            const x = 64 + (Math.random() - 0.5) * 40, y = 64 + (Math.random() - 0.5) * 40, r = 18 + Math.random() * 26;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, "rgba(70,4,4,0.95)"); gr.addColorStop(0.75, "rgba(80,6,6,0.85)"); gr.addColorStop(1, "rgba(80,6,6,0)");
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
    });
    const chest = n.h.bones.chest.getWorldPosition(new THREE.Vector3());
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: bloodPoolTex, transparent: true, depthWrite: false, roughness: 0.15, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.random() * 6;
    m.position.set(chest.x, floorHeight(chest.x, chest.z, chest.y + 0.5) + 0.025, chest.z);
    m.scale.setScalar(0.01);
    scene.add(m);
    n.pool = { m, t: 0, size: rnd(1.3, 2.0) };
}
function painSound(n) {
    const f = n.h && n.h.gente && n.h.gente[0] === "f" ? 1.6 : 1;
    tone(150 * f, 0.16, 0.05, "sawtooth"); tone(110 * f, 0.22, 0.04, "triangle", 0.05);
    noiseBurst(0.08, 0.05, 700);
}

// recibe un tiro (vivo)
function npcHitReact(n, zone, dir, power) {
    const front = shotFromFront(n, dir);
    n.hitR = { t: 0, zone, front, amp: Math.min(1.6, 0.8 + power) };
    // empujón en la dirección de la bala
    n.hitPush = (n.hitPush || new THREE.Vector3()).set(dir.x, 0, dir.z).normalize().multiplyScalar(2.2 + power * 2);
    // deja lo que estaba haciendo (ya no tiene las manos arriba: le dolió)
    const civ = n.kind === "civilian" || n.kind === "shop" || n.kind === "dealer";
    n.hurtT = civ ? 0.95 : 0.4;
    n.handsT = 0; n.cowerT = 0; n.act = null;
    if (n.phone && n.kind === "civilian") n.phone.visible = false;
    if (zone !== "head") n.wound = zone;
    if (zone === "legL" || zone === "legR") n.limp = Math.min(1, (n.limp || 0) + 0.7);
    if (n.fireT !== undefined) n.fireT = Math.max(n.fireT, 0.55);
    if (Math.random() < 0.8) painSound(n);
}
// cada cuadro, después de la postura normal (vivo)
function npcHitPose(n, dt) {
    const B = n.h.bones;
    if (n.hitPush && n.hitPush.lengthSq() > 0.0001) {
        const p = n.group.position, mx = n.hitPush.x * dt, mz = n.hitPush.z * dt;
        if (!hitsCollider(p.x + mx, p.z + mz, p.y + 0.05, 0.35, 1.9, null)) { p.x += mx; p.z += mz; }
        n.hitPush.multiplyScalar(Math.exp(-dt * 7));
    }
    const R = n.hitR;
    if (R) {
        R.t += dt;
        const e = (R.t < 0.07 ? R.t / 0.07 : Math.exp(-(R.t - 0.07) * 5.5)) * R.amp;
        const sgn = R.front ? -1 : 1;     // por el frente: se va para atrás
        if (R.zone === "torso" || R.zone === "head") {
            addRot(B.spine, -(sgn * 0.7 * e), 0, 0);
            addRot(B.chest, -(sgn * 0.45 * e), 0, 0);
            addRot(B.head, -(sgn * 0.55 * e), 0, 0);
            addRot(B.upL, -0.4 * e, 0, -0.5 * e); addRot(B.upR, -0.4 * e, 0, 0.5 * e);
            addRot(B.foL, 0.6 * e, 0, 0); addRot(B.foR, 0.6 * e, 0, 0);
        } else if (R.zone === "armL" || R.zone === "armR") {
            const L = R.zone === "armL", s = L ? 1 : -1;
            addRot(B[L ? "upL" : "upR"], -1.0 * e, 0, -s * 0.7 * e);
            addRot(B[L ? "foL" : "foR"], 0.8 * e, 0, 0);
            addRot(B.chest, -(0), s * 0.55 * e, 0);
            addRot(B.spine, -(0), s * 0.25 * e, s * 0.1 * e);
            addRot(B.head, -(0), s * 0.4 * e, 0);
        } else {
            const L = R.zone === "legL", s = L ? 1 : -1;
            addRot(B[L ? "thL" : "thR"], 0.7 * e, 0, 0);
            addRot(B[L ? "shinL" : "shinR"], -1.3 * e, 0, 0);
            addRot(B.spine, -(0.35 * e), 0, s * 0.25 * e);
            addRot(B.head, -(0.3 * e), 0, 0);
            addRot(B[L ? "upR" : "upL"], 0, 0, -s * -0.9 * e);
            n.group.position.y -= 0.0;   // (la cadera baja con el muslo doblado)
            B.hips.position.y -= 0.22 * e;
        }
        if (R.t > 1.2) n.hitR = null;
    }
    // heridas que se quedan
    const busy = n.armFwd > 0.5 || n.armUp > 0.5 || n.callAmt > 0.5;
    if (n.wound === "torso" && !busy) {          // se agarra el estómago
        addRot(B.upR, 0.1, 0, -0.3); addRot(B.foR, 1.3, 0, -0.35); addRot(B.spine, -(0.15), 0, 0);
    } else if (n.wound === "armL") {             // el brazo le cuelga
        B.upL.rotation.set(0.08 + Math.sin(elapsed * 3) * 0.03, 0, -0.08); B.foL.rotation.set(0.15, 0, 0);
    } else if (n.wound === "armR" && !busy) {
        B.upR.rotation.set(0.08, 0, 0.08); B.foR.rotation.set(0.15, 0, 0);
        addRot(B.upL, 0.15, 0, 0.45); addRot(B.foL, 1.4, 0, 0.3);     // y se lo agarra con la otra mano
    }
    if (n.limp > 0.05 && n.moveAmt > 0.2) {      // cojea
        const L = n.wound === "legL" || (n.wound !== "legR" && true);
        const ph = n.phase || 0;
        addRot(B.hips, -(0), 0, Math.sin(ph) * 0.14 * n.limp);
        addRot(B.spine, -(0.12 * n.limp), 0, -Math.sin(ph) * 0.1 * n.limp);
        B.hips.position.y -= Math.max(0, Math.sin(ph * (L ? 1 : -1))) * 0.07 * n.limp;
    }
}

// ---------- muertes ----------
// cada llave: t, rx (cae al frente +), rz (cae a su izquierda +), ry (gira), dy (baja), lie (acostado), push (adelante +), pose
const DEATHS = {
    head: [{ t: 0, pose: { head: [0.7, 0, 0], spine: [0.18, 0, 0], upL: [0.15, 0, -0.35], upR: [0.15, 0, 0.35] } },
        { t: 0.2, dy: -0.4, pose: { head: [-0.5, 0.25, 0], spine: [-0.35, 0, 0], chest: [-0.2, 0, 0], thL: [1.0, 0, 0], shinL: [-1.7, 0, 0], thR: [0.9, 0, 0.05], shinR: [-1.5, 0, 0], upL: [0.05, 0, -0.1], upR: [0.05, 0, 0.1], foL: [0.2, 0, 0], foR: [0.2, 0, 0] } },
        { t: 0.62, ease: "in", rx: -1.5, lie: 1, push: -0.3, pose: { head: [-0.1, 0.6, 0.3], spine: [-0.1, 0, 0.1], thL: [0.25, 0, 0], shinL: [-0.5, 0, 0], thR: [0.6, 0, 0.1], shinR: [-1.0, 0, 0], upL: [0.4, 0, -1.1], upR: [-0.2, 0, 0.6], foL: [0.6, 0, 0], foR: [0.3, 0, 0] } },
        { t: 0.95, rx: -1.5, lie: 1, push: -0.3, pose: { head: [0, 0.95, 0.15], spine: [0, 0, 0.12], thL: [0.05, 0, -0.1], shinL: [-0.2, 0, 0], thR: [0.55, 0, 0.15], shinR: [-0.9, 0, 0], upL: [0.3, 0, -1.35], upR: [-0.1, 0, 0.5], foL: [0.5, 0, 0], foR: [0.2, 0, 0] } }
    ],
    frontBack: [   // tiro por el frente: se dobla, retrocede y cae de espaldas
        { t: 0, pose: { spine: [0.45, 0, 0], chest: [0.25, 0, 0], head: [0.55, 0, 0], upL: [-0.4, 0, -0.7], upR: [-0.4, 0, 0.7], foL: [0.5, 0, 0], foR: [0.5, 0, 0] } },
        { t: 0.32, push: 0.5, pose: { spine: [-0.35, 0, 0], chest: [-0.15, 0, 0], head: [-0.35, 0, 0], upR: [0.12, 0, -0.3], foR: [1.35, 0, -0.35], upL: [0.1, 0, 0.3], foL: [1.3, 0, 0.35], thL: [0.25, 0, 0], shinL: [-0.45, 0, 0], thR: [-0.15, 0, 0] } },
        { t: 0.78, push: 0.85, dy: -0.32, pose: { spine: [-0.2, 0, 0], head: [-0.25, 0, 0], upR: [0.12, 0, -0.3], foR: [1.35, 0, -0.35], upL: [0.1, 0, 0.3], foL: [1.3, 0, 0.35], thL: [0.75, 0, 0], shinL: [-1.15, 0, 0], thR: [0.5, 0, 0], shinR: [-0.95, 0, 0] } },
        { t: 1.32, ease: "in", rx: 1.5, lie: 1, push: 1.05, pose: { spine: [0.1, 0, 0], head: [0.35, 0, 0], upL: [0.3, 0, -1.3], foL: [0.35, 0, 0], upR: [0.6, 0, 0.9], foR: [0.7, 0, 0], thL: [0.35, 0, 0], shinL: [-0.65, 0, 0], thR: [0.05, 0, 0], shinR: [-0.15, 0, 0] } },
        { t: 1.7, rx: 1.52, lie: 1, push: 1.05, pose: { spine: [0, 0, 0.05], head: [0.2, 0.75, 0], upL: [0.2, 0, -1.4], foL: [0.3, 0, 0], upR: [0.35, 0, 1.1], foR: [0.4, 0, 0], thL: [0.25, 0, -0.08], shinL: [-0.5, 0, 0], thR: [0.0, 0, 0.1], shinR: [-0.1, 0, 0] } }
    ],
    frontKnees: [  // tiro por el frente: se agarra el estómago, cae de rodillas y luego de cara
        { t: 0, pose: { spine: [0.4, 0, 0], chest: [0.2, 0, 0], head: [0.5, 0, 0], upL: [-0.3, 0, -0.6], upR: [-0.3, 0, 0.6] } },
        { t: 0.35, push: 0.3, pose: { spine: [-0.5, 0, 0], head: [-0.4, 0, 0], upR: [0.12, 0, -0.3], foR: [1.35, 0, -0.35], upL: [0.1, 0, 0.3], foL: [1.3, 0, 0.35] } },
        { t: 0.95, push: 0.3, dy: -0.5, pose: { spine: [-0.45, 0, 0], head: [-0.5, 0, 0], upR: [0.12, 0, -0.3], foR: [1.35, 0, -0.35], upL: [0.1, 0, 0.3], foL: [1.3, 0, 0.35], thL: [1.35, 0, 0], shinL: [-2.2, 0, 0], thR: [1.35, 0, 0], shinR: [-2.2, 0, 0] } },
        { t: 1.25, push: 0.3, dy: -0.5, pose: { spine: [-0.5, 0, 0.1], head: [-0.55, 0, 0], upR: [0.12, 0, -0.3], foR: [1.35, 0, -0.35], upL: [0.1, 0, 0.3], foL: [1.3, 0, 0.35], thL: [1.35, 0, 0], shinL: [-2.2, 0, 0], thR: [1.35, 0, 0], shinR: [-2.2, 0, 0] } },
        { t: 1.75, ease: "in", rx: -1.52, lie: 1, push: -0.25, pose: { spine: [-0.1, 0, 0], head: [0.2, 0.7, 0], upL: [1.6, 0, -0.3], foL: [0.6, 0, 0], upR: [0.9, 0, 0.6], foR: [1.2, 0, 0], thL: [0.4, 0, 0], shinL: [-0.9, 0, 0], thR: [0.3, 0, 0], shinR: [-0.6, 0, 0] } },
        { t: 2.05, rx: -1.52, lie: 1, push: -0.25, pose: { spine: [0, 0, 0.1], head: [0.15, 0.95, 0], upL: [1.5, 0, -0.4], foL: [0.5, 0, 0], upR: [0.5, 0, 0.7], foR: [1.0, 0, 0], thL: [0.2, 0, 0], shinL: [-0.5, 0, 0], thR: [0.1, 0, 0.1], shinR: [-0.3, 0, 0] } }
    ],
    back: [        // tiro por la espalda: se arquea, tropieza y cae de cara
        { t: 0, pose: { spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.55, 0, 0], upL: [-0.6, 0, -0.45], upR: [-0.6, 0, 0.45] } },
        { t: 0.3, push: -0.6, pose: { spine: [-0.25, 0, 0], head: [0.1, 0, 0], upL: [1.0, 0, -0.2], upR: [1.05, 0, 0.2], foL: [0.4, 0, 0], foR: [0.4, 0, 0], thR: [0.75, 0, 0], shinR: [-0.6, 0, 0] } },
        { t: 0.82, ease: "in", rx: -1.52, lie: 1, push: -1.1, pose: { spine: [-0.05, 0, 0], head: [0.25, 0.8, 0], upL: [2.5, 0, -0.35], foL: [0.4, 0, 0], upR: [2.3, 0, 0.35], foR: [0.5, 0, 0], thL: [0.1, 0, 0], thR: [0.35, 0, 0], shinR: [-0.55, 0, 0] } },
        { t: 1.1, rx: -1.52, lie: 1, push: -1.2, pose: { spine: [0, 0, 0.1], head: [0.2, 0.95, 0], upL: [2.6, 0, -0.5], foL: [0.3, 0, 0], upR: [0.6, 0, 0.6], foR: [1.3, 0, 0], thL: [0.05, 0, -0.06], thR: [0.5, 0, 0.12], shinR: [-0.85, 0, 0] } }
    ],
    legL: [        // tiro en la pierna izquierda: cae de rodilla y de lado agarrándose la pierna
        { t: 0, rz: 0.1, dy: -0.12, pose: { thL: [0.5, 0, 0], shinL: [-1.3, 0, 0], upR: [0.2, 0, 1.0], upL: [0.3, 0, -0.25], spine: [-0.25, 0, 0.15], head: [-0.2, 0, 0] } },
        { t: 0.5, rz: 0.16, dy: -0.48, pose: { thL: [1.25, 0, 0], shinL: [-2.1, 0, 0], thR: [0.9, 0, 0], shinR: [-0.95, 0, 0], upL: [0.55, 0, 0.15], foL: [0.35, 0, 0], upR: [0.3, 0, 0.7], spine: [-0.5, 0, 0.2], head: [-0.45, 0, 0] } },
        { t: 1.05, ease: "in", rz: 1.45, lie: 1, pose: { thL: [0.95, 0, 0], shinL: [-1.7, 0, 0], thR: [0.55, 0, 0], shinR: [-1.25, 0, 0], spine: [-0.35, 0, 0], upL: [1.0, 0, -0.35], foL: [1.2, 0, 0], upR: [0.6, 0, 0.4], foR: [0.8, 0, 0], head: [-0.25, 0, 0] } },
        { t: 1.4, rz: 1.47, lie: 1, pose: { thL: [1.1, 0, 0], shinL: [-1.9, 0, 0], thR: [0.7, 0, 0.1], shinR: [-1.4, 0, 0], spine: [-0.45, 0, 0], upL: [1.1, 0, -0.3], foL: [1.3, 0, 0], upR: [1.0, 0, 0.3], foR: [1.5, 0, 0], head: [-0.35, 0, 0] } }
    ],
    spinL: [       // tiro en el hombro izquierdo: lo hace girar y cae de espaldas
        { t: 0, pose: { upL: [-0.9, 0, -0.9], foL: [0.4, 0, 0], chest: [0, 0.55, 0], head: [0.2, 0.35, 0] } },
        { t: 0.45, ry: 1.5, dy: -0.15, pose: { upL: [-0.3, 0, -1.1], upR: [0.4, 0, 0.9], chest: [0.1, 0.25, 0], spine: [-0.15, 0.2, 0], thL: [0.35, 0, 0], shinL: [-0.55, 0, 0], head: [0.3, 0.3, 0] } },
        { t: 1.0, ease: "in", ry: 1.95, rx: 1.5, lie: 1, push: 0.5, pose: { upL: [0.3, 0, -1.35], foL: [0.3, 0, 0], upR: [0.5, 0, 1.2], foR: [0.4, 0, 0], spine: [0.1, 0, 0], head: [0.35, 0.4, 0], thL: [0.25, 0, 0], shinL: [-0.4, 0, 0], thR: [0.1, 0, 0.1] } },
        { t: 1.3, ry: 1.95, rx: 1.52, lie: 1, push: 0.5, pose: { upL: [0.2, 0, -1.45], foL: [0.2, 0, 0], upR: [0.4, 0, 1.3], foR: [0.3, 0, 0], head: [0.2, 0.8, 0], thL: [0.3, 0, -0.1], shinL: [-0.6, 0, 0], thR: [0.0, 0, 0.1] } }
    ],
    running: [     // muerto mientras corría: cae de cara y se resbala
        { t: 0, pose: { spine: [-0.3, 0, 0], upL: [1.2, 0, -0.3], upR: [1.0, 0, 0.3], thL: [0.6, 0, 0], shinL: [-0.8, 0, 0], head: [0.3, 0, 0] } },
        { t: 0.42, ease: "in", rx: -1.52, lie: 1, push: -2.2, pose: { upL: [2.4, 0, -0.4], upR: [2.2, 0, 0.5], foL: [0.3, 0, 0], foR: [0.4, 0, 0], thL: [0.0, 0, 0], thR: [0.45, 0, 0], shinR: [-0.65, 0, 0], head: [0.3, 0.7, 0] } },
        { t: 0.95, rx: -1.52, lie: 1, push: -3.1, pose: { upL: [2.5, 0, -0.5], upR: [0.7, 0, 0.6], foL: [0.2, 0, 0], foR: [1.4, 0, 0], thL: [0.05, 0, -0.08], thR: [0.55, 0, 0.1], shinR: [-0.9, 0, 0], head: [0.2, 0.95, 0] } }
    ],
    collapse: [    // se desploma (el genérico)
        { t: 0, pose: { spine: [-0.2, 0, 0], head: [-0.3, 0, 0] } },
        { t: 0.4, dy: -0.45, pose: { spine: [-0.45, 0, 0], head: [-0.5, 0.2, 0], thL: [1.1, 0, 0], shinL: [-1.9, 0, 0], thR: [1.05, 0, 0], shinR: [-1.8, 0, 0], upL: [0.1, 0, -0.1], upR: [0.1, 0, 0.1] } },
        { t: 0.95, ease: "in", rz: 1.45, lie: 1, pose: { spine: [-0.3, 0, 0], head: [-0.3, 0, 0], thL: [0.7, 0, 0], shinL: [-1.2, 0, 0], thR: [0.5, 0, 0], shinR: [-1.0, 0, 0], upL: [0.6, 0, -0.6], upR: [0.6, 0, 0.6], foL: [0.6, 0, 0], foR: [0.8, 0, 0] } },
        { t: 1.25, rz: 1.47, lie: 1, pose: { spine: [-0.35, 0, 0], head: [-0.4, 0, 0], thL: [0.8, 0, 0], shinL: [-1.4, 0, 0], thR: [0.6, 0, 0.1], shinR: [-1.2, 0, 0], upL: [0.8, 0, -0.5], upR: [0.7, 0, 0.6], foL: [0.8, 0, 0], foR: [0.9, 0, 0] } }
    ]
};
const MIRROR_BONE = { upL: "upR", upR: "upL", foL: "foR", foR: "foL", haL: "haR", haR: "haL", shL: "shR", shR: "shL", thL: "thR", thR: "thL", shinL: "shinR", shinR: "shinL", footL: "footR", footR: "footL" };
function mirrorKeys(keys) {
    return keys.map((k) => {
        const o = Object.assign({}, k, { rz: k.rz ? -k.rz : k.rz, ry: k.ry ? -k.ry : k.ry, pose: {} });
        for (const b in k.pose) { const v = k.pose[b]; o.pose[MIRROR_BONE[b] || b] = [v[0], -v[1], -v[2]]; }
        return o;
    });
}
DEATHS.legR = mirrorKeys(DEATHS.legL);
DEATHS.spinR = mirrorKeys(DEATHS.spinL);
DEATHS.collapseR = mirrorKeys(DEATHS.collapse);
DEATHS.headR = mirrorKeys(DEATHS.head);

function pickDeath(n, zone, dir) {
    const running = n.moveAmt > 0.5 && (n.run || n.fleeT > 0);
    const front = shotFromFront(n, dir);
    if (zone === "head") return Math.random() < 0.5 ? "head" : "headR";
    if (running && zone !== "armL" && zone !== "armR") return "running";
    if (zone === "legL" || zone === "legR") return zone;
    if (zone === "armL") return front ? "spinL" : "spinR";
    if (zone === "armR") return front ? "spinR" : "spinL";
    if (zone === "torso") return front ? (Math.random() < 0.55 ? "frontBack" : "frontKnees") : "back";
    return Math.random() < 0.5 ? "collapse" : "collapseR";
}
function startDeath(n, type) {
    const g = n.group;
    g.rotation.order = "YXZ";
    n.death = { keys: DEATHS[type] || DEATHS.collapse, t: 0, yaw: g.rotation.y, x0: g.position.x, z0: g.position.z, base: n.deadBase, type, done: false };
}
const _dpose = {};
function updateDeath(n, dt) {
    const D = n.death, K = D.keys, g = n.group, B = n.h.bones;
    if (D.done) {
        if (n.pool) updatePool(n, dt);
        return;
    }
    D.t += dt;
    let i = 0;
    while (i < K.length - 2 && K[i + 1].t <= D.t) i++;
    const a = K[i], b = K[i + 1];
    let u = Math.min(1, Math.max(0, (D.t - a.t) / Math.max(0.001, b.t - a.t)));
    const us = b.ease === "in" ? u * u : u * u * (3 - 2 * u);
    const L = (f) => (a[f] || 0) + ((b[f] || 0) - (a[f] || 0)) * us;
    // huesos: de la pose a la siguiente (los que no aparecen van a 0)
    for (const name of HUMAN_BONES) {
        if (name === "hips") continue;
        const pa = a.pose[name] || [0, 0, 0], pb = b.pose[name] || [0, 0, 0];
        B[name].rotation.set(pa[0] + (pb[0] - pa[0]) * us, pa[1] + (pb[1] - pa[1]) * us, pa[2] + (pb[2] - pa[2]) * us);
    }
    const rx = L("rx"), rz = L("rz"), ry = L("ry"), push = L("push"), dy = L("dy"), lie = L("lie");
    g.rotation.set(rx, D.yaw + ry, rz);
    const fx = Math.sin(D.yaw), fz = Math.cos(D.yaw);
    const nx = D.x0 + fx * push, nz = D.z0 + fz * push;
    if (!hitsCollider(nx, nz, D.base + 0.3, 0.3, 1.0, null)) { g.position.x = nx; g.position.z = nz; }
    g.position.y = D.base + dy * (1 - lie) + 0.17 * lie * (Math.abs(Math.sin(rx)) + Math.abs(Math.sin(rz)) > 0.5 ? 1 : 0);
    if (D.t >= K[K.length - 1].t) {
        D.done = true;
        // un leve temblor al final y luego queda quieto; aparece el charco de sangre
        setTimeout(() => { if (!n.removed) bloodPool(n); }, 400);
    }
}
function updatePool(n, dt) {
    const P = n.pool;
    P.t += dt;
    const s = P.size * Math.min(1, Math.sqrt(P.t / 7));
    P.m.scale.setScalar(Math.max(0.01, s));
}
// la escopeta de cerca, el francotirador y las explosiones avientan el cuerpo
function blastNpc(n, dir, power, up) {
    startRagdoll(n, dir.x * power, up, dir.z * power, Math.min(1.6, 0.45 + power / 14));
}

function killNpc(n, byPlayer, how) {
    if (!n.alive) return;
    if (n.puppet && !(how && how.net)) return;      // lo decide su dueño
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
    n.hitR = null; n.hitPush = null;
    // animación de muerte según cómo lo mataste (la escopeta, explosiones y autos usan el cuerpo suelto)
    n.lastHow = how && how.type ? how.type : (Math.random() < 0.5 ? "collapse" : "collapseR");
    startDeath(n, n.lastHow);
    if (!byPlayer) return;
    crimeFor(n.kind, n.group.position, n);
}

// Lo que pasa contigo cuando matas a alguien (policías, testigos…)
function crimeFor(kind, p0, n) {
    countKill();
    if (LAW[kind]) {
        copKills++;
        if (copKills % 3 === 0 && wanted > 0 && wanted < 5) { wanted++; toast("¡Mataste policías! Más refuerzos en camino", 2); }
    } else if (wanted === 0 && kind !== "thug" && kind !== "dealer") {
        // con silenciador solo te delatan si alguien lo vio de cerca
        const witness = elapsed - lastQuietShot > 0.5 || npcs.some((o) => o !== n && o.alive && o.kind === "civilian" && Math.hypot(o.group.position.x - p0.x, o.group.position.z - p0.z) < 14);
        if (witness) triggerAlarm(1, 35, "Alguien vio el crimen y llamó a la policía");
    }
    if (n && n.shop) n.shop.threatT = 10;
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
    const step = Math.min(d, speed * (1 - 0.45 * (n.limp || 0)) * dt);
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
    // el arma está un poco adelante del cuerpo, apuntando hacia ti
    const fdx = to.x - from.x, fdz = to.z - from.z, fl = Math.hypot(fdx, fdz) || 1;
    from.x += fdx / fl * 0.55; from.z += fdz / fl * 0.55;
    npcMuzzle(from);
    addTracer(from, to, 0xffb07a, 320);
    if (netOn && remoteNear(from.x, from.z, 250)) netEmit("lshot", { f: [+from.x.toFixed(1), +from.y.toFixed(1), +from.z.toFixed(1)], t: [+to.x.toFixed(1), +to.y.toFixed(1), +to.z.toFixed(1)], h: n.kind === "heli" ? 1 : 0 });
    gunSound(n.kind === "heli" ? "rifle" : "cop", from, 0.9);
    if (!hit && dist > 6 && Math.random() < 0.75) {
        const sx = to.x - camera.position.x, sz = to.z - camera.position.z;
        const side = THREE.MathUtils.clamp(sx * Math.cos(viewYaw) - sz * Math.sin(viewYaw), -0.9, 0.9);
        setTimeout(() => whizSound(side), Math.min(400, dist / 0.7));
    }
    if (hit) {
        if (vehicle) { damageCar(vehicle, dmg * 1.6); damagePlayer(dmg * 0.35 * (1 - (vehicle.armor || 0)), from); }
        else damagePlayer(dmg * (ride ? 0.5 : 1), from);
    }
    if (Math.random() < 0.15) copShout();
}

function updateGuard(n, dt, dx, dz, dist) {
    const p = n.group.position;
    const hostile = !dead && (n.alerted || (n.calm ? false : (n.kind === "thug" ? dist < 16 || (armedGun() && dist < 30) : (armedGun() || (n.shop && n.shop.alarmed)))));
    if (n.kind === "thug" && hostile && !n.alerted) { n.alerted = true; toast("¡Te descubrieron los guardias!", 2); }
    if (n.calm && !n.alerted && n.kind === "thug" && !n.act && Math.random() < dt * 0.3) n.act = { type: pick(["talk", "look", "phone"]), t: 0, dur: rnd(4, 10) };
    if (n.act) { n.act.t += dt; if (n.act.t > n.act.dur || n.alerted) n.act = null; }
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
    if (n.gun) n.gun.visible = hostile || (n.kind === "thug" && !n.calm);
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
        if (c.carRef) {
            // detrás de un auto: se pone pegado al costado real del auto, del lado contrario a ti
            const car = c.carRef, k = CAR_KINDS[car.kind] || CAR_KINDS.car;
            const h = car.heading, co = Math.cos(h), si = Math.sin(h);
            const tx = T.x - car.x, tz = T.z - car.z;
            const lx = tx * co - tz * si, lz = tx * si + tz * co;   // dónde estás tú visto desde el auto
            const side = Math.abs(lx) / k.hw > Math.abs(lz) / k.hl ? [-(Math.sign(lx) || 1) * (k.hw + 0.55), THREE.MathUtils.clamp(-lz * 0.2, -k.hl * 0.6, k.hl * 0.6)] : [THREE.MathUtils.clamp(-lx * 0.2, -k.hw * 0.5, k.hw * 0.5), -(Math.sign(lz) || 1) * (k.hl + 0.55)];
            const x = car.x + side[0] * co + side[1] * si, z = car.z - side[0] * si + side[1] * co;
            const inBox = x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3;
            if (!inBox) {
                const dSelf = Math.hypot(x - p.x, z - p.z), dT = Math.hypot(x - T.x, z - T.z);
                if (dSelf < 16 && dT > 7 && dT < ideal + 14 && !hitsCollider(x, z, p.y + 0.05, 0.3, 1.9, null)) {
                    const score = dSelf + Math.abs(dT - ideal) * 0.6;
                    if (score < bestScore) { bestScore = score; best = { x, z, cx: car.x, cz: car.z }; }
                }
                return false;
            }
        }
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
    if (n.reloadT > 0) { n.reloadT -= dt; if (n.state === "cover" && n.cover) n.crouchTarget = 1; }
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
            navigate(n, copSearchPoint(n), dt, speed * 0.7);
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
                // sale de lado (de pie) para dispararte y luego regresa a cubrirse
                const px = T.x - cv.cx, pz = T.z - cv.cz;
                const l = Math.hypot(px, pz) || 1;
                const sx = cv.x - pz / l * 1.6 * n.peekSide, sz = cv.z + px / l * 1.6 * n.peekSide;
                if (Math.hypot(sx - p.x, sz - p.z) > 0.3 && !n.sees) moveNpcToward(n, sx, sz, dt, 3.2);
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
            // bajo fuego en campo abierto: busca dónde cubrirse (ya no se agacha en medio de la calle)
            if (n.suppressT > 0 && n.thinkT > 0.4) n.thinkT = 0.4;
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
        if (n.puppet && n.alive) { updateNpcPuppet(n, dt, dist); continue; }

        if (!n.alive) {
            n.deadT += dt;
            if (n.rag) {
                updateRagdoll(n, dt);
                if (n.rag.rest && n.deadT > 1.6 && !n.pool) bloodPool(n);
                if (n.pool) updatePool(n, dt);
            } else if (n.death) updateDeath(n, dt);
            else {
                g.rotation.x += (Math.PI / 2 - g.rotation.x) * Math.min(1, dt * 6);
                p.y += (n.deadBase + 0.14 - p.y) * Math.min(1, dt * 6);
            }
            if (n.deadT > (LAW[n.kind] ? 20 : 30) || (n.netGoneAt && elapsed - n.netGoneAt > 8)) removeNpc(n);
            continue;
        }

        g.visible = dist < (n.kind === "civilian" ? 115 : 170);
        let up = 0, fwd = 0, moving = false, call = 0;
        n.run = false;

        if (n.hurtT > 0) n.hurtT -= dt;
        if (n.kind === "civilian") {
            if (dist > 220) { removeNpc(n); continue; }
            if (n.hurtT > 0) {
                // se tambalea por el tiro (la sacudida la hace npcHitPose)
            } else if (n.cowerT > 0) {
                n.cowerT -= dt;
                n.crouchTarget = 1;
                if (n.cowerT <= 0) n.crouchTarget = 0;
            } else if (n.handsT > 0) {
                n.handsT -= dt;
                up = 1;
                turnTo(g, yawTo(dx, dz), k);
            } else if (n.act) {
                n.act.t += dt;
                if (n.act.type === "phone") n.phone.visible = true;
                if (n.act.t > n.act.dur) { n.act = null; n.phone.visible = false; }
            } else if (n.fleeT <= 0 && Math.random() < dt * 0.05 && dist < 120) {
                n.act = { type: pick(NPC_ACTS), t: 0, dur: rnd(3, 9) };
            } else {
                let sp = n.speed;
                if (n.fleeT > 0) { n.fleeT -= dt; sp = 6.5; n.run = true; }
                sp *= 1 - 0.5 * (n.limp || 0);
                p[n.axis] += n.dir * sp * dt;
                if (p[n.axis] > CITY_HALF - 10) n.dir = -1;
                else if (p[n.axis] < -CITY_HALF + 10) n.dir = 1;
                moving = true;
                turnTo(g, n.axis === "x" ? yawTo(n.dir, 0) : yawTo(0, n.dir), k);
            }
        } else if (n.kind === "shop") {
            const giving = n.alive && n.giveUntil > elapsed;
            if (giving) {
                // el cajero saca el dinero de la caja y te lo entrega
                if (n.handsT > 0) n.handsT -= dt;
                n.giveP = (n.giveP || 0) + dt / 1.35;
                turnTo(g, yawTo(dx, dz), k);
            } else if (n.subdued) {
                // agachado con las manos en la cabeza: no se mueve ni llama
                n.giveP = 0;
                up = 1;
                n.callT = 0;
            } else if (n.handsT > 0) {
                n.giveP = 0;
                n.handsT -= dt;
                up = 1;
                turnTo(g, yawTo(dx, dz), k);
            } else {
                n.giveP = 0;
                turnTo(g, dist < 18 ? yawTo(dx, dz) : n.homeYaw, k * 0.6);
                // sin robo: a ratos ve su teléfono, se estira o ve la hora
                if (n.act) { n.act.t += dt; if (n.act.t > n.act.dur || n.shop && n.shop.threatT > 0) { n.act = null; } }
                else if (Math.random() < dt * 0.04 && !(n.shop && n.shop.threatT > 0)) n.act = { type: pick(["phone", "look", "watch", "stretch", "look"]), t: 0, dur: rnd(3, 7) };
            }
            if (n.handsT > 0 || giving) n.act = null;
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
        } else if (n.kind === "dealer") {
            up = updateDealer(n, dt, dx, dz, dist);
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
        if (n.kind !== "civilian" && !LAW[n.kind]) n.crouchTarget = n.subdued ? 1 : 0;
        const runK = n.run || n.fleeT > 0;
        n.phase += dt * (moving ? (runK ? 11 : 6.5) : 0);
        if (dist < 90) {
            const lookY = (n.kind === "shop" && dist < 12 && n.handsT <= 0) ? THREE.MathUtils.clamp(wrapAngle(yawTo(dx, dz) - g.rotation.y), -0.9, 0.9) : 0;
            n.look += (lookY - n.look) * Math.min(1, dt * 4);
            poseHuman(n.h, {
                phase: n.phase, move: n.moveAmt, run: runK, up: n.armUp, aim: n.armFwd,
                twoHand: n.kind !== "guard" && !n.shield && n.wound !== "armL" && n.wound !== "armR", call: n.callAmt, crouch: n.crouch, look: n.look,
                t: elapsed + i, reload: n.reloadT > 0, give: n.giveP > 0 ? n.giveP % 1 : -1
            });
            if (dist < 45 && (n.kind === "civilian" || n.kind === "shop" || n.kind === "dealer" || (n.kind === "thug" && n.calm && !n.alerted))) npcExtraPose(n, dist, dx, dz);
            if (n.hitR || n.wound || n.limp > 0.05 || n.hitPush) npcHitPose(n, dt);
            if (n.cashProp) n.cashProp.visible = n.giveP > 0 && (n.giveP % 1) > 0.4 && (n.giveP % 1) < 0.93;
        }
    }
}

// =====================================================================
// POLICÍA: alarma, nivel de búsqueda, patrullas, SWAT y FBI
// =====================================================================
// ¿La policía está distraída por tu contacto? (solo durante el golpe al banco, mientras no hagas mucho ruido)
const bankDistracted = () => heist && heist.id === "bank" && heist.distractUntil > elapsed && !heist.loud;
function triggerAlarm(stars, delay, msg, fromNet) {
    if (dead) return;
    if (bankDistracted() && !fromNet) {
        // están ocupados: tardan en llegar y mandan menos patrullas
        delay = Math.max(delay, heist.distractUntil - elapsed + 20);
        stars = Math.min(stars, 3);
        if (msg) msg += " (la policía está ocupada con la distracción)";
    }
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

// Punto de búsqueda de cada policía: primero el lugar del robo, después alrededor
// (el área crece mientras más tiempo pasa sin verte)
function copSearchPoint(n) {
    const lost = elapsed - lastSeenAt;
    const R = Math.min(85, 6 + lost * 2.2);
    const key = Math.round(lastKnown.x) + "," + Math.round(lastKnown.z);
    const p = n.group.position;
    if (!n.searchPt || n.searchKey !== key || Math.hypot(n.searchPt.x - p.x, n.searchPt.z - p.z) < 2.5 || elapsed > n.searchUntil) {
        n.searchKey = key;
        const a = Math.random() * Math.PI * 2, r = lost < 4 ? 2 : Math.sqrt(Math.random()) * R;
        n.searchPt = (n.searchPt || new THREE.Vector3()).set(lastKnown.x + Math.cos(a) * r, 0, lastKnown.z + Math.sin(a) * r);
        n.searchUntil = elapsed + rnd(6, 12);
    }
    return n.searchPt;
}

function clearWanted(hard) {
    wanted = 0;
    copsActive = false;
    dispatchAt = -1;
    if (hard) {
        for (const c of policeCars.slice()) removeCar(c);
        for (const n of npcs.slice()) if (LAW[n.kind] && !n.puppet) removeNpc(n);
        if (heli) removeHeli();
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
            lastSeenAt = elapsed;
            toast("🚨 La policía va al lugar del robo. ¡Que no te vean!", 3.5);
        } else return;
    }
    // al llegar van al lugar del robo (último lugar conocido) y buscan por la zona;
    // solo saben dónde estás si alguien te ve
    if (elapsed - copsSince < 3) lastSeenAt = Math.max(lastSeenAt, elapsed - 1);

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

    if (elapsed - lastSeenAt > 28 + wanted * 7) {
        clearWanted(false);
        toast("😎 ¡Perdiste a la policía!", 3.5);
    }
}

// ---------- HELICÓPTERO DE LA POLICÍA (4 y 5 estrellas) ----------
let heli = null, heliCooldown = 0, roadblockT = 0;
function spawnHeli(puppet) {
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
    if (!puppet) toast("🚁 ¡Llegó el helicóptero de la policía!", 3);
}

// Altura del techo más alto alrededor de un punto (para que el helicóptero no atraviese edificios)
function roofTop(x, z, r) {
    let top = 0;
    forColliders(x - r, x + r, z - r, z + r, (c) => {
        if (!c.move && !c.shoot) return false;
        const t = Math.max(c.maxY, c.shootY || 0);
        if (t > top) top = t;
        return false;
    });
    return top;
}

let heliSpotTex = null;
function heliExtras(h) {
    // disco del rotor en movimiento, luz de búsqueda y el círculo de luz en el suelo
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.6, 32), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 1.66;
    h.g.add(disc);
    if (!heliSpotTex) {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 128;
        const cx = cv.getContext("2d");
        const gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, "rgba(255,250,225,1)");
        gr.addColorStop(0.55, "rgba(255,245,210,.55)");
        gr.addColorStop(1, "rgba(255,240,200,0)");
        cx.fillStyle = gr;
        cx.fillRect(0, 0, 128, 128);
        heliSpotTex = new THREE.CanvasTexture(cv);
    }
    const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: heliSpotTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    spot.rotation.x = -Math.PI / 2;
    spot.scale.setScalar(16);
    spot.renderOrder = 2;
    scene.add(spot);
    const blink = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    blink.position.set(0, -0.4, 6.6);
    h.g.add(blink);
    Object.assign(h, { disc, spot, blink, vx: 0, vz: 0, searchT: 0, lostT: 0, sx: h.x, sz: h.z, ry: 0 });
    h.g.rotation.order = "YXZ";
}
function removeHeli() {
    if (!heli) return;
    scene.remove(heli.g);
    if (heli.spot) scene.remove(heli.spot);
    heli = null;
}

function updateHeli(dt) {
    if (!heli) {
        heliCooldown -= dt;
        if (copsActive && wanted >= 4 && heliCooldown <= 0) spawnHeli();
        return;
    }
    const h = heli, T = playerTarget();
    if (!h.spot) heliExtras(h);
    h.rotor.rotation.y += dt * 28;
    h.tail.rotation.x += dt * 40;
    h.blink.visible = (elapsed % 1) < 0.15;
    h.soundT -= dt;
    const dist = Math.hypot(h.x - T.x, h.z - T.z);
    // ruido de las aspas: golpes graves y rítmicos que se oyen según la distancia
    if (h.soundT <= 0) {
        h.soundT = 0.085;
        const d3 = Math.hypot(dist, h.y - T.y);
        const v = 0.2 * Math.max(0, 1 - d3 / 260);
        if (v > 0.003) { noiseBurst(0.07, v, 260); if (Math.random() < 0.3) noiseBurst2(0.05, v * 0.15, 1800, 0); }
    }
    if (h.falling) {
        h.vy -= 18 * dt;
        h.y += h.vy * dt;
        h.x += h.vx * dt; h.z += h.vz * dt;
        h.g.rotation.y += dt * 4;
        h.g.position.set(h.x, h.y, h.z);
        h.spot.material.opacity = 0;
        if (Math.random() < dt * 12) smokePuff(v3(h.x, h.y + 1, h.z), 0x222222, 2, 2, 1.5);
        const top = Math.max(floorHeight(h.x, h.z, h.y), roofTop(h.x, h.z, 3));
        if (h.y < top + 1) {
            explode(v3(h.x, h.y, h.z), 14, true);
            removeHeli();
            heliCooldown = 60;
        }
        return;
    }
    let gx, gz, cruise;
    if (h.leaving || wanted < 4 || !copsActive) {
        h.leaving = true;
        gx = h.x + Math.cos(h.orbit) * 200; gz = h.z + Math.sin(h.orbit) * 200;
        cruise = 140;
        if (h.y > 125) { removeHeli(); return; }
    } else if (h.sees) {
        // te tiene en la mira: da vueltas a tu alrededor para que el tirador te dispare
        h.searchT = 0;
        h.orbit += dt * 0.28;
        gx = T.x + Math.cos(h.orbit) * 30; gz = T.z + Math.sin(h.orbit) * 30;
        cruise = 34;
    } else {
        // te perdió: vuela a donde te vio por última vez y busca en círculos cada vez más grandes
        h.searchT += dt;
        const R = Math.min(120, 18 + h.searchT * 2.6);
        h.orbit += dt * 0.32 * 40 / R;
        gx = lastKnown.x + Math.cos(h.orbit) * R; gz = lastKnown.z + Math.sin(h.orbit) * R;
        cruise = 42;
    }
    // dirección: acelera hacia el objetivo con un poco de inercia
    const dx = gx - h.x, dz = gz - h.z, dl = Math.hypot(dx, dz) || 1;
    const sp = Math.min(h.leaving ? 34 : 28, dl * 0.9);
    const ax = (dx / dl * sp - h.vx), az = (dz / dl * sp - h.vz);
    const ak = Math.min(1, dt * 1.3);
    h.vx += ax * ak; h.vz += az * ak;
    // altura: siempre por encima de los techos que tiene adelante
    const la = 2.2;
    const top = Math.max(roofTop(h.x, h.z, 9), roofTop(h.x + h.vx * la * 0.5, h.z + h.vz * la * 0.5, 9), roofTop(h.x + h.vx * la, h.z + h.vz * la, 10));
    const want = Math.max(cruise, top + 13);
    h.y += (want - h.y) * Math.min(1, dt * (want > h.y ? 1.8 : 0.7));
    // nunca dentro de un edificio: si lo que sigue es más alto, se detiene y sube
    const nx = h.x + h.vx * dt, nz = h.z + h.vz * dt;
    const topNext = roofTop(nx, nz, 7);
    if (topNext > h.y - 5) {
        h.vx *= Math.max(0, 1 - dt * 4); h.vz *= Math.max(0, 1 - dt * 4);
        h.y += 16 * dt;
    } else { h.x = nx; h.z = nz; }
    const topHere = roofTop(h.x, h.z, 7);
    if (h.y < topHere + 5) h.y = topHere + 5;
    h.g.position.set(h.x, h.y, h.z);
    // mira hacia ti (o hacia donde vuela) y se inclina al acelerar y girar
    const lookX = h.sees ? T.x - h.x : h.vx, lookZ = h.sees ? T.z - h.z : h.vz;
    if (Math.abs(lookX) + Math.abs(lookZ) > 0.5) h.ry += wrapAngle(Math.atan2(lookX, lookZ) + Math.PI - h.ry) * Math.min(1, dt * 1.6);
    const fwd = -h.vx * Math.sin(h.ry) - h.vz * Math.cos(h.ry);
    const side = h.vx * Math.cos(h.ry) - h.vz * Math.sin(h.ry);
    h.g.rotation.set(THREE.MathUtils.clamp(-fwd * 0.012, -0.3, 0.3), h.ry, THREE.MathUtils.clamp(-side * 0.014, -0.35, 0.35));
    // reflector: te sigue si te ve; si no, barre el suelo cerca de donde te perdió
    let sx, sz;
    if (h.sees) { sx = T.x; sz = T.z; }
    else {
        const t = elapsed;
        const rr = 8 + Math.min(28, h.searchT * 0.8);
        sx = lastKnown.x + Math.sin(t * 0.7) * rr + Math.sin(t * 1.9) * 4;
        sz = lastKnown.z + Math.cos(t * 0.53) * rr + Math.cos(t * 1.3) * 4;
    }
    h.sx += (sx - h.sx) * Math.min(1, dt * (h.sees ? 6 : 1.5));
    h.sz += (sz - h.sz) * Math.min(1, dt * (h.sees ? 6 : 1.5));
    const sy = Math.max(floorHeight(h.sx, h.sz, T.y + 1), roofTop(h.sx, h.sz, 0.5));
    h.cone.lookAt(h.sx, sy, h.sz);
    h.cone.rotateX(-Math.PI / 2);
    const coneLen = Math.hypot(h.sx - h.x, sy - h.y, h.sz - h.z), coneR = (h.sees ? 11 : 16) * 0.4 / 4;
    h.cone.scale.set(coneR, coneLen / 40, coneR);
    const night = DAY.night || 0;
    const spotK = h.leaving ? 0 : (0.25 + 0.75 * night);
    h.spot.position.set(h.sx, sy + 0.06, h.sz);
    h.spot.scale.setScalar(h.sees ? 11 : 16);
    h.spot.material.opacity += ((h.leaving ? 0 : 0.85 * spotK) - h.spot.material.opacity) * Math.min(1, dt * 4);
    h.cone.material.opacity = (h.sees ? 0.14 : 0.08) * (0.4 + 0.6 * night);
    if (h.leaving) return;
    // ¿te ve? hace falta línea de vista libre y estar bajo el reflector o muy cerca
    h.losT -= dt;
    if (h.losT <= 0) {
        h.losT = 0.3;
        _ce.set(h.x, h.y - 2, h.z);
        _ct.set(T.x, T.eyeY, T.z);
        const clear = !dead && segmentClear(_ce, _ct);
        const inBeam = Math.hypot(T.x - h.sx, T.z - h.sz) < (h.sees ? 18 : 11);
        if (clear && (h.sees || inBeam || dist < 22)) { h.sees = true; h.lostT = 0; }
        else if (h.sees) {
            h.lostT += 0.3;
            if (h.lostT > 1.5) { h.sees = false; h.searchT = 0; toast("🚁 El helicóptero te perdió de vista", 2); }
        }
    }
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
    // si alguien te acaba de ver, llegan hacia ti; si no, hacia el último lugar conocido (el robo)
    const T = (elapsed - lastSeenAt < 2.5 && elapsed - copsSince > 3) ? playerTarget() : lastKnown;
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
        addDriver(c, true);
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
    removeDriver(c);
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

// Caja con orillas redondeadas (las armas se ven sólidas y con brillos en los bordes)
const bevelCache = new Map();
function bevelBox(w, h, d, r) {
    const key = w.toFixed(4) + "," + h.toFixed(4) + "," + d.toFixed(4) + "," + r.toFixed(4);
    let g = bevelCache.get(key);
    if (g) return g;
    g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
    const P = g.attributes.position, N = g.attributes.normal;
    const H = [w / 2, h / 2, d / 2];
    const R = Math.min(r, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
    const m = [0, 0, 0], inner = [0, 0, 0], off = [0, 0, 0];
    for (let i = 0; i < P.count; i++) {
        const c = [P.getX(i), P.getY(i), P.getZ(i)];
        let len = 0;
        for (let a = 0; a < 3; a++) {
            m[a] = Math.sign(c[a]) * (Math.abs(c[a]) > 0.4 ? H[a] : H[a] - R);
            inner[a] = Math.max(-(H[a] - R), Math.min(H[a] - R, m[a]));
            off[a] = m[a] - inner[a];
            len += off[a] * off[a];
        }
        len = Math.sqrt(len);
        if (len > 1e-7) {
            P.setXYZ(i, inner[0] + off[0] / len * R, inner[1] + off[1] / len * R, inner[2] + off[2] / len * R);
            N.setXYZ(i, off[0] / len, off[1] / len, off[2] / len);
        } else P.setXYZ(i, m[0], m[1], m[2]);
    }
    g.computeBoundingSphere();
    bevelCache.set(key, g);
    return g;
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
        const me = new THREE.Mesh(bevelBox(sx, sy, sz, Math.min(sx, sy, sz) * 0.22), m);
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
    // mano izquierda en su propio grupo (se mueve al recargar)
    const lhand = (gr, x, y, z, elbow) => {
        const g = new THREE.Group();
        gr.add(g);
        hand(g, x, y, z, elbow);
        g.userData.rest = v3(x, y, z);
        let top = gr;
        while (top.parent && top.parent !== vmRoot && !top.userData.base) top = top.parent;
        top.userData.lh = g;
        return g;
    };
    // cargador: grupo que se puede sacar e insertar (dir = hacia dónde sale)
    const magGroup = (gr, x, y, z, rx) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.x = rx;
        gr.add(g);
        g.userData.home = v3(x, y, z);
        g.userData.dir = v3(0, -Math.cos(rx), -Math.sin(rx));
        gr.userData.mag = g;
        return g;
    };
    const make = (name, base, ads, muzzle, eject, build) => {
        const gr = new THREE.Group();
        gr.userData.base = base;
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
        const pm = magGroup(gr, 0, -0.07, 0.022, 0.22);
        vb(pm, metal, 0, -0.048, 0.003, 0.03, 0.01, 0.05);
        vb(pm, metal, 0, 0, 0, 0.026, 0.09, 0.04);
        hand(gr, 0.005, -0.055, 0.035, [0.16, -0.4, 0.55]);
        lhand(gr, -0.035, -0.07, 0.005, [-0.24, -0.42, 0.45]);
        gr.userData.slide = slide;
        gr.userData.slideZ = -0.055;
        const sil = new THREE.Group();
        vc(sil, poly, 0, 0.037, -0.25, 0.019, 0.17);
        vc(sil, metal, 0, 0.037, -0.17, 0.021, 0.02);
        vc(sil, metal, 0, 0.037, -0.335, 0.02, 0.012);
        sil.visible = false;
        gr.add(sil);
        gr.userData.silencer = sil;
    });
    make("smg", { x: 0.21, y: -0.22, z: -0.5 }, { x: 0, y: -0.068, z: -0.38 }, [0, 0.02, -0.34], [0.03, 0.04, -0.05], (gr) => {
        vb(gr, metal, 0, 0.01, -0.08, 0.05, 0.075, 0.32);
        vb(gr, poly, 0, 0.012, -0.2, 0.054, 0.05, 0.1);
        vc(gr, metal, 0, 0.02, -0.29, 0.012, 0.1);
        const sm = magGroup(gr, 0, -0.1, -0.12, -0.1);
        vb(sm, poly, 0, 0, 0, 0.034, 0.16, 0.045);
        vb(gr, poly, 0, -0.07, 0.03, 0.034, 0.1, 0.05, 0.3);
        vb(gr, metal, 0, -0.005, 0.15, 0.02, 0.02, 0.18);
        vb(gr, poly, 0, -0.03, 0.25, 0.035, 0.09, 0.025);
        vb(gr, poly, 0, -0.07, -0.19, 0.03, 0.08, 0.035);
        vb(gr, metal, 0, 0.055, 0.03, 0.03, 0.022, 0.02);
        vb(gr, metal, 0, 0.055, -0.21, 0.007, 0.022, 0.008);
        vb(gr, metal, 0.026, 0.02, -0.06, 0.004, 0.025, 0.06);
        hand(gr, 0.005, -0.065, 0.045, [0.17, -0.42, 0.55]);
        lhand(gr, -0.005, -0.1, -0.19, [-0.3, -0.42, 0.25]);
    });
    make("rifle", { x: 0.2, y: -0.23, z: -0.52 }, { x: 0, y: -0.092, z: -0.32 }, [0, 0.01, -0.75], [0.035, 0.03, -0.02], (gr) => {
        vb(gr, metal, 0, 0, -0.02, 0.055, 0.08, 0.36);
        vb(gr, tan, 0, 0.005, -0.35, 0.062, 0.068, 0.3);
        for (let i = 0; i < 6; i++) vb(gr, poly, 0, 0.042, -0.24 - i * 0.045, 0.03, 0.008, 0.02);
        vb(gr, poly, 0.033, 0.005, -0.35, 0.006, 0.02, 0.28);
        vc(gr, metal, 0, 0.01, -0.6, 0.011, 0.22);
        vc(gr, poly, 0, 0.01, -0.72, 0.017, 0.06);
        const rm = magGroup(gr, 0, -0.085, -0.1, 0);
        vb(rm, tan, 0, 0, 0, 0.038, 0.075, 0.07);
        vb(rm, tan, 0, -0.06, 0.012, 0.038, 0.06, 0.07, 0.2);
        vb(rm, tan, 0, -0.11, 0.035, 0.038, 0.055, 0.07, 0.38);
        vb(gr, poly, 0, -0.075, 0.09, 0.035, 0.1, 0.05, 0.3);
        vb(gr, metal, 0, -0.035, 0.03, 0.03, 0.006, 0.06);
        vb(gr, tan, 0, -0.02, 0.3, 0.045, 0.09, 0.25);
        vb(gr, poly, 0, -0.03, 0.43, 0.05, 0.12, 0.02);
        vb(gr, metal, 0, 0.047, -0.05, 0.026, 0.012, 0.26);
        vb(gr, metal, 0, 0.062, -0.05, 0.03, 0.02, 0.05);
        // mira holográfica: marco rectangular con cristal
        for (const sx of [-0.019, 0.019]) vb(gr, metal, sx, 0.091, -0.065, 0.006, 0.042, 0.05);
        vb(gr, metal, 0, 0.114, -0.065, 0.044, 0.006, 0.05);
        vb(gr, metal, 0, 0.074, -0.03, 0.04, 0.012, 0.03);
        vb(gr, metal, 0, 0.072, -0.05, 0.008, 0.012, 0.06);
        const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.034), lensM);
        lens.position.set(0, 0.092, -0.08);
        gr.add(lens);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 6, 4), dotM);
        dot.position.set(0, 0.092, -0.081);
        gr.add(dot);
        vb(gr, metal, 0.031, 0.01, 0.02, 0.006, 0.02, 0.06);
        hand(gr, 0.005, -0.07, 0.1, [0.17, -0.42, 0.55]);
        lhand(gr, -0.01, -0.04, -0.38, [-0.32, -0.4, 0.05]);
    });
    make("shotgun", { x: 0.2, y: -0.22, z: -0.5 }, { x: 0, y: -0.075, z: -0.34 }, [0, 0.025, -0.72], [0.035, 0.03, -0.05], (gr) => {
        vb(gr, metal, 0, 0.0, -0.02, 0.055, 0.075, 0.32);
        vc(gr, metal, 0, 0.025, -0.42, 0.018, 0.6);
        vc(gr, metal, 0, -0.012, -0.36, 0.016, 0.48);
        const pump = new THREE.Group();
        gr.add(pump);
        gr.userData.pump = pump;
        vb(pump, tan, 0, -0.012, -0.36, 0.06, 0.055, 0.2);
        for (let i = 0; i < 6; i++) vb(pump, poly, 0, -0.012, -0.29 - i * 0.025, 0.064, 0.058, 0.006);
        vb(gr, poly, 0, -0.07, 0.1, 0.035, 0.1, 0.05, 0.3);
        vb(gr, tan, 0, -0.03, 0.3, 0.048, 0.1, 0.26);
        vb(gr, poly, 0, -0.04, 0.44, 0.05, 0.13, 0.02);
        vb(gr, metal, 0, 0.05, -0.7, 0.008, 0.016, 0.008);
        vb(gr, metal, 0, 0.045, 0.05, 0.02, 0.01, 0.02);
        hand(gr, 0.005, -0.07, 0.11, [0.17, -0.42, 0.55]);
        lhand(gr.userData.pump, -0.005, -0.055, -0.36, [-0.32, -0.42, 0.05]);
        gr.userData.lh = gr.userData.pump.children[gr.userData.pump.children.length - 1];
    });
    make("sniper", { x: 0.2, y: -0.23, z: -0.55 }, { x: 0, y: -0.105, z: -0.3 }, [0, 0.01, -0.95], [0.035, 0.03, -0.02], (gr) => {
        vb(gr, metal, 0, 0, -0.05, 0.055, 0.08, 0.4);
        vc(gr, metal, 0, 0.01, -0.62, 0.013, 0.65);
        vc(gr, poly, 0, 0.01, -0.94, 0.02, 0.06);
        vb(gr, poly, 0, -0.02, -0.4, 0.06, 0.06, 0.4);
        const snm = magGroup(gr, 0, -0.08, -0.05, 0);
        vb(snm, poly, 0, 0, 0, 0.035, 0.08, 0.07);
        const bolt = new THREE.Group();
        bolt.position.set(0.03, 0.03, 0.06);
        vb(bolt, metal, 0.03, 0, 0, 0.06, 0.012, 0.012);
        const knob = new THREE.Mesh(UNIT_SPH, metal);
        knob.scale.setScalar(0.016);
        knob.position.set(0.062, -0.006, 0);
        bolt.add(knob);
        gr.add(bolt);
        gr.userData.bolt = bolt;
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
        lhand(gr, -0.01, -0.06, -0.33, [-0.32, -0.42, 0.05]);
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

// Cómo patea cada arma: retroceso del modelo, cuánto sube y se mueve la mira, sacudida
const WFX = {
    pistol:  { kick: 1.0, rot: 0.16, up: 0.020, side: 0.006, keep: 0.25, shake: 0.03 },
    smg:     { kick: 0.55, rot: 0.06, up: 0.009, side: 0.007, keep: 0.35, shake: 0.02 },
    rifle:   { kick: 0.75, rot: 0.08, up: 0.013, side: 0.006, keep: 0.35, shake: 0.03 },
    shotgun: { kick: 1.4, rot: 0.32, up: 0.05, side: 0.012, keep: 0.2, shake: 0.13 },
    sniper:  { kick: 1.6, rot: 0.36, up: 0.06, side: 0.008, keep: 0.15, shake: 0.15 }
};
let recoilYaw = 0, sprintT = 0, lastShotAt = -9, cycleT = 9, vmRoll = 0;
let reloadInfo = null;      // { w, t0, dur, empty, shells, stage, nextShell, sfx: Set }
const smooth01 = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// sonidos de la recarga según el momento (u de 0 a 1)
function reloadSfx(u) {
    const R = reloadInfo;
    const at = (k, x, fn) => { if (u >= x && !R.sfx.has(k)) { R.sfx.add(k); fn(); } };
    at("out", 0.12, () => { mechClick(1900, 0.22); mechClick(900, 0.12, 0.05, 0.05); });
    at("in", 0.62, () => { mechClick(1400, 0.32); mechClick(2600, 0.18, 0.03); });
    if (R.empty) {
        if (R.w === "pistol") { at("r1", 0.78, () => mechClick(2900, 0.26)); at("r2", 0.86, () => mechClick(3600, 0.3, 0, 0.03)); }
        else if (R.w === "sniper") { at("r1", 0.74, () => mechClick(2400, 0.25)); at("r2", 0.84, () => mechClick(3000, 0.28)); }
        else { at("r1", 0.76, () => mechClick(2200, 0.28)); at("r2", 0.85, () => mechClick(3200, 0.3, 0, 0.03)); }
    }
}

function updateViewModel(dt) {
    updateFists(dt);
    for (const k in viewModels) viewModels[k].visible = (k === equipped) && !dead && !inCar() && !handsBusy() && !(k === "sniper" && adsT > 0.85);
    const gr = equipped ? viewModels[equipped] : null;
    vmLight.intensity = 0;
    if (!gr) { adsT = 0; return; }
    const U = gr.userData;
    equipAnim = Math.min(1, equipAnim + dt * 4.5);
    recoil = Math.max(0, recoil - dt * 10);
    muzzleT = Math.max(0, muzzleT - dt);
    cycleT += dt;
    vmRoll *= Math.exp(-dt * 10);
    const ads = zooming && armedGun() && !reloading && equipped !== "grenade";
    adsT += ((ads ? 1 : 0) - adsT) * Math.min(1, dt * 12);
    const sprinting = keys["shift"] && playerMoving && !ads && !reloading && elapsed - lastShotAt > 0.45 && !inCar();
    sprintT += ((sprinting ? 1 : 0) - sprintT) * Math.min(1, dt * 8);
    vmSway.x *= Math.exp(-dt * 9);
    vmSway.y *= Math.exp(-dt * 9);
    const fl = U.flash;
    fl.visible = muzzleT > 0;
    if (fl.visible) {
        fl.rotation.z = Math.random() * 6.28;
        fl.scale.setScalar(rnd(0.75, 1.3) * (silenced() ? 0.35 : 1));
        vmLight.intensity = silenced() ? 0.6 : 5;
    }
    // ---- recarga ----
    let tilt = 0, magOff = 0, magHidden = false, lhOff = null, slideBack = 0;
    const R = reloadInfo && reloadInfo.w === equipped ? reloadInfo : null;
    if (R && R.shells) {
        // escopeta: se inclina y mete cartucho por cartucho
        const t = elapsed - R.t0;
        tilt = smooth01(0, 0.3, t) * (R.stage === "out" ? 1 - smooth01(R.outAt, R.outAt + 0.3, t) : 1);
        const ph = R.stage === "load" ? ((elapsed - R.lastShell) / 0.48) : 1;
        if (U.lh) {
            const k = R.stage === "load" ? Math.sin(Math.min(1, ph) * Math.PI) : 0;
            lhOff = v3(0.03 * k, -0.08 * k, 0.3 * k);
        }
    } else if (R) {
        const u = THREE.MathUtils.clamp((elapsed - R.t0) / R.dur, 0, 1);
        reloadSfx(u);
        tilt = smooth01(0, 0.15, u) * (1 - smooth01(0.82, 1, u));
        if (u < 0.12) magOff = 0;
        else if (u < 0.3) magOff = Math.pow((u - 0.12) / 0.18, 2) * 0.35;
        else if (u < 0.42) { magOff = 0.35; magHidden = true; }
        else if (u < 0.62) magOff = 0.3 * (1 - smooth01(0.42, 0.62, u));
        if (U.mag && U.lh) {
            const m = U.mag.userData, rest = U.lh.userData.rest;
            const grab = smooth01(0.04, 0.18, u) * (1 - smooth01(0.66, 0.82, u));
            const carry = u > 0.22 && u < 0.64 ? (u < 0.3 ? magOff : u < 0.42 ? 0.3 : magOff) : 0;
            lhOff = v3((m.home.x - rest.x - 0.02) * grab, (m.home.y - rest.y - 0.05) * grab, (m.home.z - rest.z + 0.02) * grab).addScaledVector(m.dir, carry);
        }
        if (R.empty) slideBack = u < 0.78 ? 1 : 1 - smooth01(0.84, 0.88, u);
    } else if (inv.mag[equipped] === 0 && equipped === "pistol") slideBack = 1;
    if (U.mag) {
        const m = U.mag.userData;
        U.mag.position.copy(m.home).addScaledVector(m.dir, magOff);
        U.mag.visible = !magHidden;
    }
    if (U.lh) {
        if (lhOff) U.lh.position.copy(lhOff); else U.lh.position.set(0, 0, 0);
    }
    // ---- ciclo después de disparar: corredera de la escopeta y cerrojo del francotirador ----
    if (U.pump) {
        let pk = 0;
        if (cycleT > 0.22 && cycleT < 0.62) pk = Math.sin((cycleT - 0.22) / 0.4 * Math.PI);
        if (R && R.shells && R.stage === "out" && R.empty) { const t = elapsed - R.outAt; if (t > 0 && t < 0.4) pk = Math.sin(t / 0.4 * Math.PI); }
        U.pump.position.z = pk * 0.075;
    }
    if (U.bolt) {
        let up = 0, back = 0;
        const bt = R ? (R.empty ? (elapsed - R.t0) / R.dur - 0.66 : -1) * R.dur : cycleT - 0.2;
        if (bt > 0 && bt < 0.75) {
            up = smooth01(0, 0.12, bt) * (1 - smooth01(0.6, 0.72, bt));
            back = smooth01(0.14, 0.3, bt) * (1 - smooth01(0.38, 0.55, bt));
        }
        U.bolt.rotation.z = up * 1.2;
        U.bolt.position.z = 0.06 + back * 0.08;
    }
    // ---- posición final ----
    const b = U.base, a = U.ads;
    const bobAmp = (1 - adsT * 0.85) * (playerMoving ? 1 : 0.15) * (1 + sprintT * 0.6);
    const bobT = elapsed * (keys["shift"] ? 13 : 9);
    const bobX = Math.cos(bobT * 0.5) * 0.012 * bobAmp;
    const bobY = (playerMoving ? Math.abs(Math.sin(bobT * 0.5)) * 0.014 : Math.sin(elapsed * 1.6) * 0.0025) * bobAmp;
    const k = adsT, e = 1 - equipAnim, eq = e * e;
    const fx = WFX[equipped] || WFX.pistol;
    gr.position.set(
        b.x + (a.x - b.x) * k + bobX - vmSway.x * (1 - k * 0.7) - sprintT * 0.05 - tilt * 0.05,
        b.y + (a.y - b.y) * k + bobY + vmSway.y * (1 - k * 0.7) - eq * 0.3 + tilt * 0.01 - sprintT * 0.04,
        b.z + (a.z - b.z) * k + recoil * fx.kick * (0.055 - k * 0.025) + sprintT * 0.03 + tilt * 0.03
    );
    gr.rotation.set(
        recoil * fx.rot * (1 - k * 0.5) - eq * 0.9 - tilt * 0.16 - sprintT * 0.3,
        vmSway.x * 1.5 + sprintT * 0.6 + tilt * 0.18,
        -vmSway.x * 2 + bobX * 2 + vmRoll + tilt * 0.62 + sprintT * 0.3
    );
    if (U.slide) U.slide.position.z = U.slideZ + Math.max(Math.min(1, recoil * 1.6), slideBack) * 0.035;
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
    reloadInfo = null;
    reloadUntil = 0;
    equipAnim = 0;
    if (equipped) { mechClick(1500, 0.16); mechClick(2600, 0.14, 0.12); }
    else mechClick(1200, 0.12);
}

function holster() {
    equipped = null;
    reloading = null; reloadInfo = null;
}

function startReload() {
    if (!armedGun() || reloading) return;
    const w = WEAPONS[equipped];
    if (inv.mag[equipped] >= w.mag || inv.reserve[equipped] <= 0) return;
    const empty = inv.mag[equipped] === 0;
    reloading = equipped;
    if (equipped === "shotgun") {
        reloadInfo = { w: equipped, t0: elapsed, empty, shells: true, stage: "load", lastShell: elapsed + 0.3 - 0.48, outAt: 0, sfx: new Set() };
        reloadUntil = Infinity;
    } else {
        const dur = w.reload + (empty ? 0.35 : 0);
        reloadInfo = { w: equipped, t0: elapsed, dur, empty, sfx: new Set() };
        reloadUntil = elapsed + dur;
    }
    mechClick(1100, 0.1);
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
    const R = reloadInfo;
    if (reloading && R && R.shells) {
        const w = WEAPONS.shotgun;
        if (R.stage === "load" && elapsed - R.lastShell >= 0.48) {
            if (elapsed - R.t0 > 0.3 && inv.mag.shotgun < w.mag && inv.reserve.shotgun > 0) {
                R.lastShell = elapsed;
                inv.mag.shotgun++;
                inv.reserve.shotgun--;
                mechClick(1700, 0.24, 0.18); mechClick(800, 0.14, 0.2, 0.04);
            }
            if (inv.mag.shotgun >= w.mag || inv.reserve.shotgun <= 0) { R.stage = "out"; R.outAt = elapsed + 0.3; }
        }
        if (R.stage === "out" && elapsed >= R.outAt) {
            if (R.empty && !R.sfx.has("pump")) { R.sfx.add("pump"); mechClick(1500, 0.3, 0.05); mechClick(2300, 0.32, 0.22); }
            if (elapsed >= R.outAt + (R.empty ? 0.45 : 0.3)) { reloading = null; reloadInfo = null; }
        }
    } else if (reloading && elapsed >= reloadUntil) {
        const w = WEAPONS[reloading];
        const take = Math.min(w.mag - inv.mag[reloading], inv.reserve[reloading]);
        inv.mag[reloading] += take;
        inv.reserve[reloading] -= take;
        reloading = null;
        reloadInfo = null;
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

function silenced() { return equipped === "pistol" && inv.silencer && inv.silOn; }
function refreshSilencer() {
    const vm = viewModels && viewModels.pistol;
    if (vm && vm.userData.silencer) {
        vm.userData.silencer.visible = silenced();
        vm.userData.flash.position.z = silenced() ? -0.42 : vm.userData.muzzle.z - 0.08;
        vm.userData.flash.scale.setScalar(silenced() ? 0.35 : 1);
    }
}
function tryShoot() {
    if (!armedGun() || uiOpen) return;
    const w = WEAPONS[equipped];
    // con la escopeta puedes cortar la recarga para disparar
    if (reloading === "shotgun" && reloadInfo && reloadInfo.shells && inv.mag.shotgun > 0 && reloadInfo.stage === "load") {
        reloading = null; reloadInfo = null; nextShotAt = Math.max(nextShotAt, elapsed + 0.15);
    }
    if (elapsed < nextShotAt || reloading) return;
    if (inv.mag[equipped] <= 0) {
        if (inv.reserve[equipped] > 0) startReload();
        else { toast("Sin munición"); nextShotAt = elapsed + 0.35; dryFire(); }
        return;
    }
    inv.mag[equipped]--;
    nextShotAt = elapsed + w.rate;
    lastShotAt = elapsed;
    cycleT = 0;
    const fx = WFX[equipped] || WFX.pistol;
    const aimK = zooming ? 0.6 : 1;
    recoil = 1;
    vmRoll += rnd(-0.04, 0.04) * fx.kick;
    const up = fx.up * aimK * rnd(0.85, 1.15), side = rnd(-1, 1) * fx.side * aimK;
    recoilPitch += up * (1 - fx.keep);
    pitch = Math.min(1.4, pitch + up * fx.keep);
    recoilYaw += side * 0.6;
    yaw -= side * 0.4;
    shake = Math.max(shake, fx.shake);
    muzzleT = 0.05;
    crossSpread = Math.min(1, crossSpread + 0.35);
    spawnCasing();
    gunSound(silenced() ? "silenced" : equipped, null, 1);
    if (equipped === "shotgun") { mechClick(1500, 0.22, 0.3); mechClick(2300, 0.26, 0.48); }
    if (equipped === "sniper") { mechClick(2300, 0.2, 0.22); mechClick(2900, 0.22, 0.42); mechClick(3300, 0.24, 0.62); }
    if (inv.mag[equipped] <= 3 && inv.mag[equipped] > 0 && w.mag > 8) tone(2600, 0.03, 0.025, "square", 0.05);
    muzzleSmoke();
    fireHitscan(w);
    netEmit("shot", { a: [+camera.position.x.toFixed(2), +camera.position.y.toFixed(2), +camera.position.z.toFixed(2)], b: [+lastShotEnd.x.toFixed(1), +lastShotEnd.y.toFixed(1), +lastShotEnd.z.toFixed(1)], s: silenced() ? 1 : 0, k: equipped });
    gunfire(silenced() ? 9 : 0);
}

// humito que sale del cañón después de disparar
function muzzleSmoke() {
    if (inCar() || silenced() && Math.random() < 0.5) return;
    const p = gunPointWorld(viewModels[equipped].userData.muzzle, v3());
    const mt = new THREE.SpriteMaterial({ map: smokeTexture(), color: 0xd8d4cc, transparent: true, opacity: 0.16, depthWrite: false });
    const sp = new THREE.Sprite(mt);
    sp.position.copy(p);
    sp.scale.setScalar(0.12);
    scene.add(sp);
    const vx = rnd(-0.2, 0.2), vz = rnd(-0.2, 0.2);
    effects.push({ obj: sp, t: 0, life: 0.9, update: (e, dt) => {
        const k = e.t / e.life;
        sp.position.x += vx * dt; sp.position.z += vz * dt; sp.position.y += 0.35 * dt;
        sp.scale.setScalar(0.12 + k * 0.5);
        mt.opacity = 0.16 * (1 - k);
    }, dispose: () => mt.dispose() });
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
                if (vel.y < -1) casingTink(e.obj.position);
                vel.y = Math.abs(vel.y) * 0.3;
                vel.x *= 0.5; vel.z *= 0.5;
                spin.multiplyScalar(0.5);
            }
        }
    });
}

const lastShotEnd = new THREE.Vector3();
// Lo que le pasa a una persona cuando le pega una bala (by = id del jugador remoto que disparó)
function applyNpcHit(n, I, by) {
    const local = !by;
    if (n.kind === "guard" || n.kind === "thug") { n.alerted = true; n.calm = false; }
    if (LAW[n.kind]) { n.suppressT = 1.5; n.thinkT = 0; }
    if (by) addWoundMark(n, I.zone, I.point);
    const dieNow = () => {
        if (local) hitMarker(true);
        if (I.blast) { killNpc(n, local, { type: "collapse" }); blastNpc(n, I.dir, I.bp, I.bu); }
        else killNpc(n, local, { type: pickDeath(n, I.zone, I.dir) });
        if (by) netTo(by, "npcDied", { kind: n.kind, x: n.group.position.x, z: n.group.position.z });
    };
    if (I.part === 2) {
        dieNow();
        if (local) { toast("¡Disparo a la cabeza!", 1.5); hitT = 0.25; hitColor = "#ff3030"; }
        return;
    }
    n.hp -= I.dmg * (I.zone === "torso" ? 1 : 0.75);
    if (local) { hitT = 0.15; hitColor = "#ffffff"; }
    if (n.hp <= 0) { dieNow(); return; }
    if (local) hitMarker(false);
    npcHitReact(n, I.zone, I.dir, I.react);
    if (n.kind === "civilian") panicNpc(n, 6);
    else if (n.kind === "shop") scareNpc(n, 6);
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
        let best = null, bestT = tWall, part = 0, heliT = null, bestSph = 1;
        for (const n of npcs) {
            if (!n.alive) continue;
            const p = n.group.position, s = n.scale || 1;
            const dx = p.x - _o.x, dz = p.z - _o.z;
            if (dx * dx + dz * dz > (w.range + 3) * (w.range + 3)) continue;
            const th = raySphere(_o, _d, p.x, p.y + 1.93 * s - n.crouch * 0.4, p.z, 0.19);
            const tb = raySphere(_o, _d, p.x, p.y + 1.38 * s - n.crouch * 0.4, p.z, 0.33);
            const tl = raySphere(_o, _d, p.x, p.y + 0.6 * s, p.z, 0.3);
            let t = null, pt = 0, sph = 1;
            if (th !== null) { t = th; pt = 2; sph = 0; } else if (tb !== null) { t = tb; pt = 1; sph = 1; } else if (tl !== null) { t = tl; pt = 1; sph = 2; }
            if (t !== null && t < bestT) { bestT = t; best = n; part = pt; bestSph = sph; }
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
        // otros jugadores de la sala
        const pv = netOn ? hitRemotePlayer(_o, _d, bestT) : null;
        if (pv) { bestT = pv.t; best = null; heliT = null; }
        _p.copy(_o).addScaledVector(_d, bestT);
        if (pi < 3) addTracer(_m.clone(), _p.clone(), 0xfff2a0);
        if (pi === 0) lastShotEnd.copy(_p);

        if (pv) {
            const dmg = Math.round(w.dmg * (pv.head ? 2 : 1) * 0.6);
            netTo(pv.r.id, "pvp", { dmg, p: [+_o.x.toFixed(1), +_o.y.toFixed(1), +_o.z.toFixed(1)] });
            burst(_p.clone(), 0xa01010, 6, 2.5, 0.04, 0.5, 1);
            bloodMist(_p, _d, 1);
            if (pi === 0) impactSound("flesh", _p);
            hitMarker(false);
            anyHit = true;
            continue;
        }

        if (heliT !== null) {
            if (pi === 0) impactSound("metal", _p);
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
            burst(_p.clone(), 0xa01010, part === 2 ? 14 : 6, part === 2 ? 3.5 : 2.5, 0.04, 0.5, 1);
            if (pi === 0) impactSound("flesh", _p);
            bloodMist(_p, _d, part === 2 ? 1.6 : 1);
            const zone = npcHitZone(best, _p, bestSph, _o, _d);
            addWoundMark(best, zone, _p);
            // escopeta de cerca o francotirador: el cuerpo sale volando
            const blast = (equipped === "shotgun" && bestT < 9) || equipped === "sniper";
            const info = {
                dmg: w.dmg, part, zone, dir: _d.clone(), point: _p.clone(), blast,
                bp: equipped === "sniper" ? 6 : 9 - bestT * 0.4, bu: equipped === "sniper" ? 2 : 2.8,
                react: w.dmg / 45 * (w.pellets ? 0.4 : 1), weapon: equipped
            };
            if (best.puppet) {
                // no es tuyo: se le avisa a quien lo mueve
                hitPuppet(best, { dmg: info.dmg, part, zone, d: [info.dir.x, info.dir.y, info.dir.z], p: [_p.x, _p.y, _p.z], blast: blast ? 1 : 0, bp: info.bp, bu: info.bu, react: info.react, w: equipped });
                if (part === 2) { toast("¡Disparo a la cabeza!", 1.5); hitT = 0.25; hitColor = "#ff3030"; } else { hitT = 0.15; hitColor = "#ffffff"; hitMarker(false); }
            } else applyNpcHit(best, info, null);
            anyHit = true;
        } else if (bestT < w.range - 0.01) {
            const n = hitNormal(wallHit, _p);
            if (pi === 0) impactSound(wallHit && (wallHit.carRef || wallHit.car || wallHit.truck) ? "metal" : "concrete", _p);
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

}

// Todos los que escuchan un disparo reaccionan
// quiet: si es con silenciador, solo se enteran los que están muy cerca (a esa distancia)
function gunfire(quiet) {
    const pp = player.position;
    for (const n of npcs) {
        if (!n.alive) continue;
        const d = Math.hypot(n.group.position.x - pp.x, n.group.position.z - pp.z);
        if (quiet && d > quiet) continue;
        if (n.kind === "civilian" && d < 45) panicNpc(n, 8);
        else if (n.kind === "guard" && d < 30) n.alerted = true;
        else if (n.kind === "thug" && d < (quiet ? 7 : 40)) { n.alerted = true; n.calm = false; }
        else if (n.kind === "dealer" && d < 30 && !quiet) n.handsT = Math.max(n.handsT, 3);
    }
    for (const s of shops) {
        const b = s.bounds;
        const m = quiet ? 0 : 10;
        if (pp.x > b.minX - m && pp.x < b.maxX + m && pp.z > b.minZ - m && pp.z < b.maxZ + m) s.threatT = 10;
    }
    if (quiet) lastQuietShot = elapsed;
}
let lastQuietShot = -10;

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

function explode(pos, R, big, fromNet, by) {
    if (!fromNet) netEmit("boom", { p: [pos.x, pos.y, pos.z], R, big: big ? 1 : 0 });
    boomSound(pos, big ? 1.4 : 1);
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
        if (!n.alive || n.puppet) continue;
        const np = n.group.position;
        const d = Math.hypot(np.x - pos.x, np.z - pos.z);
        if (n.kind === "civilian" && d < 70) panicNpc(n, 10);
        if (n.kind === "guard" && d < 50) n.alerted = true;
        if (d < R && Math.abs(np.y - pos.y) < 4) {
            target.set(np.x, np.y + 1.2, np.z);
            if (!segmentClear(centre, target)) continue;
            n.hp -= 140 * (1 - d / R);
            if (n.hp <= 0) {
                killNpc(n, !fromNet, { type: "collapse" });
                if (fromNet && by) netTo(by, "npcDied", { kind: n.kind, x: np.x, z: np.z });
                const ex = np.x - pos.x, ez = np.z - pos.z, el = Math.hypot(ex, ez) || 1;
                blastNpc(n, { x: ex / el, z: ez / el }, 4 + 11 * (1 - d / R), 4 + 6 * (1 - d / R));
            } else { scareNpc(n, 5); npcHitReact(n, "torso", { x: np.x - pos.x, y: 0, z: np.z - pos.z }, 1.2); }
        }
    }
    for (const gc of glassCases) {
        if (!gc.broken && Math.abs(pos.y) < 3 && Math.hypot(gc.pos.x - pos.x, gc.pos.z - pos.z) < R * 0.8) breakGlass(gc);
    }
    if (pos.y > -2) for (const c of cars) {
        if (c.puppet) continue;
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
// Trazadora: una raya de luz que viaja rápido por el camino de la bala
function addTracer(a, b, color, speed) {
    const len = a.distanceTo(b);
    if (len < 0.5) return;
    const dir = b.clone().sub(a).divideScalar(len);
    const v = speed || 420, streak = Math.min(7, len * 0.6);
    const pos = new Float32Array(6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const line = new THREE.Line(geo, m);
    line.frustumCulled = false;
    scene.add(line);
    const life = len / v + 0.03;
    const step = (t) => {
        const head = Math.min(len, t * v + 1.2), tail = Math.max(0, head - streak);
        pos[0] = a.x + dir.x * tail; pos[1] = a.y + dir.y * tail; pos[2] = a.z + dir.z * tail;
        pos[3] = a.x + dir.x * head; pos[4] = a.y + dir.y * head; pos[5] = a.z + dir.z * head;
        geo.attributes.position.needsUpdate = true;
    };
    step(0);
    effects.push({ obj: line, t: 0, life, update: (e) => { step(e.t); m.opacity = 0.9 * (1 - Math.max(0, e.t - len / v) / 0.03); }, dispose: () => { geo.dispose(); m.dispose(); } });
}

// Nube de sangre al recibir un balazo (sale hacia atrás del impacto)
function bloodMist(p, d, k) {
    const mt = new THREE.SpriteMaterial({ map: smokeTexture(), color: 0x7a0a0a, transparent: true, opacity: 0.55, depthWrite: false });
    const sp = new THREE.Sprite(mt);
    sp.position.copy(p);
    sp.scale.setScalar(0.25 * k);
    scene.add(sp);
    const vx = d.x * 1.6, vy = d.y * 1.6 + 0.2, vz = d.z * 1.6;
    effects.push({ obj: sp, t: 0, life: 0.45, update: (e, dt) => {
        const q = e.t / e.life;
        sp.position.x += vx * dt; sp.position.y += vy * dt - q * dt; sp.position.z += vz * dt;
        sp.scale.setScalar((0.25 + q * 0.7) * k);
        mt.opacity = 0.55 * (1 - q);
    }, dispose: () => mt.dispose() });
}

// Fogonazo de las armas de los enemigos (para que veas de dónde te disparan)
let npcFlashMat = null;
function npcMuzzle(p) {
    if (!npcFlashMat) npcFlashMat = new THREE.SpriteMaterial({ map: flashTexture(), color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(npcFlashMat);
    sp.position.copy(p);
    sp.scale.setScalar(rnd(0.5, 0.8));
    sp.material.rotation = Math.random() * 6.28;
    scene.add(sp);
    effects.push({ obj: sp, t: 0, life: 0.05 });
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
    if (s.counterCash > 0.5) return "Mantén E: agarrar el dinero del mostrador (" + fmt(Math.round(s.counterCash)) + ")";
    if (s.left <= 0) return "La caja está vacía. Vuelve más tarde";
    if (cashierAimed(s) && armedGun()) return null;
    if (s.cashiers.some((c) => c.alive)) {
        return armedGun()
            ? "Apunta al cajero: deja el dinero en el mostrador · o mantén E para abrir la caja tú"
            : "Mantén E para abrir la caja registradora · o saca tu arma (1) y apunta al cajero";
    }
    return "Mantén E para tomar el dinero de la caja";
}

// =====================================================================
// ROBOS EN EQUIPO (inspirado en GTA 6): cada quien toma un rol según dónde está
//   🙌 CONTROL     dentro de la tienda, armado y lejos de la caja: los rehenes
//                  no pueden llamar a la policía mientras alguien los vigila
//   🛡 CONTENCIÓN  afuera, armado, cerca de la puerta: la policía tarda más,
//                  los refuerzos llegan más lento y los policías se cubren
//   💰 BOTÍN       junto a la caja: saca el dinero más rápido si los otros
//                  roles están cubiertos, y el reparto llega a todo el equipo
// Solo funciona en una sala con amigos (en modo solo el juego sigue igual).
// =====================================================================
const TEAM = { shop: null, ui: null, members: [], roles: { control: [], contencion: [], botin: [] }, mult: 1, shareT: 0, sharePending: 0 };
const ROLE_INFO = {
    control: { icon: "🙌", name: "CONTROL DE REHENES", tip: "Entra armado y vigila a la gente (lejos de la caja)" },
    contencion: { icon: "🛡", name: "CONTENCIÓN", tip: "Quédate armado afuera, junto a la puerta" },
    botin: { icon: "💰", name: "BOTÍN", tip: "Ve a la caja y saca el dinero" }
};

function teamMembers() {
    const list = [{ id: myId || "yo", name: (profile && profile.name) || "Tú", me: true, x: player.position.x, y: player.position.y, z: player.position.z,
        armed: !!armedGun() && !dead && !vehicle }];
    for (const r of remotes.values()) {
        if (!r.s || r.s.dead || r.car) continue;
        list.push({ id: r.id, name: r.name || "Amigo", me: false, x: r.x, y: r.y, z: r.z, armed: !!(r.s.eq && r.s.eq !== "grenade") });
    }
    return list;
}

function teamRoleAt(s, m) {
    const b = s.bounds;
    const inside = m.x > b.minX && m.x < b.maxX && m.z > b.minZ && m.z < b.maxZ && m.y > b.minY && m.y < b.maxY;
    if (inside) {
        if (s.regPos && Math.hypot(m.x - s.regPos.x, m.z - s.regPos.z) < 7.5) return "botin";
        return m.armed ? "control" : null;
    }
    if (m.armed && s.door && Math.hypot(m.x - s.door.x, m.z - s.door.z) < 14) return "contencion";
    return null;
}

function updateTeamRobbery(dt) {
    TEAM.mult = 1;
    for (const s of shops) s.teamMult = 1;
    const active = netOn && remotes.size > 0;
    let best = null, bestN = 0, bestRoles = null;
    if (active) {
        const members = teamMembers();
        for (const s of shops) {
            if (!s.cfg) continue;
            const roles = { control: [], contencion: [], botin: [] };
            let n = 0;
            for (const m of members) {
                const r = teamRoleAt(s, m);
                if (r) { roles[r].push(m); n++; }
            }
            if (n >= 2 && n > bestN) { best = s; bestN = n; bestRoles = roles; }
        }
    }
    TEAM.shop = best;
    if (!best) { if (TEAM.ui) TEAM.ui.style.display = "none"; return; }
    TEAM.roles = bestRoles;
    const s = best, R = bestRoles;
    const hasControl = R.control.length > 0, hasCont = R.contencion.length > 0, hasLoot = R.botin.length > 0;

    // botín más grande en equipo (una sola vez por robo)
    if (!s.teamBonus && s.left > 0 && s.threatT > 0) {
        s.teamBonus = true;
        const extra = Math.round(s.tillTotal * 0.5 * Math.min(3, bestN - 1) / 10) * 10;
        s.tillTotal += extra; s.left += extra;
        toast("👥 ¡Robo en equipo! La caja tiene más dinero: +" + fmt(extra), 3.5);
    }

    // 🙌 control: la gente se queda con las manos arriba y no puede llamar
    if (hasControl) {
        for (const n of s.staff) {
            if (!n.alive) continue;
            if (n.callT > 0) { n.callT = 0; toast("🙌 Tu compañero no deja que nadie llame a la policía", 2); }
            n.handsT = Math.max(n.handsT, 0.6);
            n.noCallUntil = Math.max(n.noCallUntil, elapsed + 1.5);
        }
    }
    // 🛡 contención: la policía tarda más y los que llegan se cubren
    if (hasCont && s.alarmed) {
        if (!copsActive && dispatchAt >= 0) dispatchAt += dt * 0.5;
        if (copsActive) {
            copSpawnT += dt * 0.5;
            for (const n of npcs) {
                if (!LAW[n.kind] || !n.alive) continue;
                if (Math.hypot(n.group.position.x - s.door.x, n.group.position.z - s.door.z) < 45) n.suppressT = Math.max(n.suppressT, 0.4);
            }
        }
    }
    // 💰 botín: más rápido mientras más roles estén cubiertos
    TEAM.mult = 1 + (hasControl ? 0.45 : 0) + (hasCont ? 0.45 : 0) + 0.2 * Math.max(0, R.botin.length - 1);
    s.teamMult = TEAM.mult;

    // reparto pendiente (se manda junto, no por cada billete)
    TEAM.shareT -= dt;
    if (TEAM.sharePending > 0 && TEAM.shareT <= 0) {
        const to = [...R.control, ...R.contencion, ...R.botin].filter((m) => !m.me).map((m) => m.id);
        if (to.length) netEmit("reparto", { amount: Math.round(TEAM.sharePending * 0.5), to, shop: s.name });
        TEAM.sharePending = 0;
        TEAM.shareT = 1.5;
    }
    drawTeamPanel(s, R);
}

// cuando tú sacas dinero de la caja, tus compañeros con rol reciben su parte
function teamShare(s, give) {
    if (TEAM.shop === s) TEAM.sharePending += give;
}

function onTeamShare(e) {
    if (!e.to || !e.to.includes(myId)) return;
    const a = Math.max(0, Math.min(20000, Number(e.amount) || 0));
    if (!a) return;
    cash += a;
    tickSound();
    toast("💵 Tu parte del robo: +" + fmt(a) + " (de " + (e.fromName || "tu banda") + ")", 2.5);
}

function drawTeamPanel(s, R) {
    if (!TEAM.ui) {
        TEAM.ui = el("div", "position:fixed;right:16px;top:150px;width:290px;background:rgba(14,10,24,.82);border:2px solid #ff4fa3;border-radius:12px;" +
            "padding:10px 12px;color:#fff;font-family:Arial,Helvetica,sans-serif;z-index:60;box-shadow:0 0 18px rgba(255,79,163,.45);pointer-events:none;", document.body);
    }
    const ui = TEAM.ui;
    ui.style.display = "block";
    const rows = ["control", "contencion", "botin"].map((k) => {
        const who = R[k].map((m) => (m.me ? "<b>TÚ</b>" : m.name)).join(", ");
        const ok = R[k].length > 0;
        return "<div style='margin:5px 0;opacity:" + (ok ? 1 : 0.6) + "'>" + ROLE_INFO[k].icon + " <b style='color:" + (ok ? "#7dffb0" : "#ffb3b3") + "'>" +
            ROLE_INFO[k].name + "</b><br><span style='font-size:12px'>" + (ok ? who : "Nadie · " + ROLE_INFO[k].tip) + "</span></div>";
    }).join("");
    let time = "";
    if (!copsActive && dispatchAt >= 0) time = "🚨 Refuerzos en 0:" + String(Math.max(0, Math.ceil(dispatchAt - elapsed))).padStart(2, "0");
    else if (copsActive) time = "🚔 ¡Llegó la policía! Termina y huyan";
    const pct = s.tillTotal ? Math.round((1 - s.left / s.tillTotal) * 100) : 0;
    ui.innerHTML = "<div style='font-size:17px;font-weight:bold;color:#ff4fa3;letter-spacing:1px'>ROBO EN EQUIPO</div>" +
        "<div style='font-size:12px;opacity:.8;margin-bottom:4px'>" + s.name + " · Caja " + pct + "% · Velocidad del botín x" + TEAM.mult.toFixed(1) + "</div>" +
        rows + (time ? "<div style='margin-top:6px;font-weight:bold;color:#ffd23f'>" + time + "</div>" : "");
}

// El cajero entrega el dinero (animación + fajo de billetes en la mano)
let cashPropGeo = null;
function giveCashAnim(c) {
    c.giveUntil = elapsed + 0.35;
    if (!c.cashProp && c.h && c.h.bones) {
        if (!cashPropGeo) cashPropGeo = mergeParts([
            P(UNIT_BOX, 0x4f9a55, 0, 0, 0, 0, 0, 0, 0.075, 0.03, 0.16),
            P(UNIT_BOX, 0xeae2c4, 0, 0, 0, 0, 0, 0, 0.078, 0.034, 0.03),
            P(UNIT_BOX, 0x3f8446, 0.004, 0.018, 0.01, 0, 0.2, 0, 0.07, 0.008, 0.15)
        ]);
        c.cashProp = new THREE.Mesh(cashPropGeo, vcMat);
        c.cashProp.position.set(0, -0.09, -0.03);
        c.cashProp.visible = false;
        c.h.bones.haR.add(c.cashProp);
    }
}

// =====================================================================
// PUÑOS: sin arma, clic izquierdo = golpe (izquierda/derecha alternados)
// =====================================================================
let punchT = 0, punchSide = 1, nextPunchAt = 0, fists = null;
const PUNCH_TIME = 0.32;

function buildFists() {
    if (!vmRoot || fists) return;
    const skinM = new THREE.MeshStandardMaterial({ color: (profile && profile.outfit && profile.outfit.skin) || 0xd9a070, roughness: 0.65 });
    const sleeveM = new THREE.MeshStandardMaterial({ color: profileShirt(), roughness: 0.9 });
    fists = new THREE.Group();
    for (const sd of [-1, 1]) {
        const arm = new THREE.Group();
        const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.34, 10), sleeveM);
        fore.rotation.x = Math.PI / 2;
        fore.position.z = 0.17;
        const fist = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 0.1), skinM);
        const knuck = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.04), skinM);
        knuck.position.set(0, 0.02, -0.045);
        const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.06), skinM);
        thumb.position.set(-sd * 0.045, -0.01, -0.01);
        for (const m of [fist, knuck, thumb]) m.geometry.translate(0, 0, 0);
        arm.add(fore, fist, knuck, thumb);
        arm.userData.side = sd;
        arm.userData.base = new THREE.Vector3(sd * 0.2, -0.2, -0.42);
        arm.position.copy(arm.userData.base);
        arm.rotation.set(0.1, -sd * 0.12, sd * 0.25);
        fists.add(arm);
    }
    fists.visible = false;
    vmRoot.add(fists);
}

function tryPunch() {
    if (elapsed < nextPunchAt || inCar() || dead || uiOpen) return;
    buildFists();
    nextPunchAt = elapsed + 0.42;
    punchT = PUNCH_TIME;
    punchSide = -punchSide;
    noiseBurst(0.06, 0.12, 700);
    // ¿a quién le pega? alguien enfrente a menos de 1.9 m
    const fx = -Math.sin(viewYaw), fz = -Math.cos(viewYaw), pp = player.position;
    let best = null, bestD = 1.9;
    for (const n of npcs) {
        if (!n.alive) continue;
        const p = n.group.position;
        const dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz);
        if (d > bestD || Math.abs(p.y - pp.y) > 1.2) continue;
        if ((dx * fx + dz * fz) / (d || 1) < 0.55) continue;
        best = n; bestD = d;
    }
    let hitRemote = null;
    if (!best && netOn) {
        for (const r of remotes.values()) {
            if (!r.s || r.s.dead || r.car) continue;
            const dx = r.x - pp.x, dz = r.z - pp.z, d = Math.hypot(dx, dz);
            if (d < 1.9 && (dx * fx + dz * fz) / (d || 1) > 0.55) { hitRemote = r; break; }
        }
    }
    setTimeout(() => {
        if (best && best.alive) punchNpc(best, fx, fz);
        else if (hitRemote) { netEmit("punch", { to: hitRemote.id, dmg: 12, dx: fx, dz: fz }); punchSound(); }
    }, 110);
}

function punchSound() {
    noiseBurst(0.08, 0.5, 380);
    tone(110, 0.08, 0.12, "triangle");
}

function punchNpc(n, fx, fz) {
    punchSound();
    hitT = 0.15; hitColor = "#ffffff";
    if (n.puppet) {
        netTo(n.owner, "npcPunch", { id: n.nid, fx, fz });
        burst(v3(n.group.position.x, n.group.position.y + 1.6, n.group.position.z), 0xa01010, 3, 1.5, 0.03, 0.3, 0.6);
        return;
    }
    n.hp -= 34;
    burst(v3(n.group.position.x, n.group.position.y + 1.6, n.group.position.z), 0xa01010, 3, 1.5, 0.03, 0.3, 0.6);
    if (n.hp <= 0) {
        killNpc(n, true);
        startRagdoll(n, fx * 4.5, 2.2, fz * 4.5, 0.6);
        toast("¡Noqueado!", 1.2);
        return;
    }
    // tambalea hacia atrás
    n.stagger = 0.45;
    npcHitReact(n, Math.random() < 0.5 ? "torso" : (Math.random() < 0.5 ? "armL" : "armR"), { x: fx, y: 0, z: fz }, 0.9);
    n.wound = null;
    if (n.kind === "civilian" || n.kind === "shop") { n.fleeT = 8; n.handsT = 0; }
    if (n.kind === "guard" || n.kind === "thug") n.alerted = true;
    if (LAW[n.kind]) {
        n.thinkT = 0;
        if (wanted === 0) triggerAlarm(1, 0, "¡Golpeaste a un policía!");
    } else if (n.kind === "civilian" && wanted === 0 && Math.random() < 0.35) {
        triggerAlarm(1, 40, "Alguien llamó a la policía por la pelea");
    }
}

function onPunched(e) {
    if (e.to !== myId || dead) return;
    punchSound();
    hitT = 0.3; hitColor = "#ff3030";
    if (typeof damagePlayer === "function") damagePlayer(e.dmg || 12);
    else health = Math.max(0, health - (e.dmg || 12));
    player.position.x += (e.dx || 0) * 0.5;
    player.position.z += (e.dz || 0) * 0.5;
}

function updateFists(dt) {
    if (!fists) return;
    if (updateHandAction()) return;
    punchT = Math.max(0, punchT - dt);
    const show = !equipped && !inCar() && !dead && (punchT > 0 || elapsed - nextPunchAt < 0.8);
    fists.visible = show;
    if (!show) return;
    for (const arm of fists.children) {
        const sd = arm.userData.side, b = arm.userData.base;
        let k = 0;
        if (punchT > 0 && sd === punchSide) {
            const u = 1 - punchT / PUNCH_TIME;
            k = u < 0.35 ? u / 0.35 : Math.max(0, 1 - (u - 0.35) / 0.65);
            k = k * k * (3 - 2 * k);
        }
        const bob = Math.sin(elapsed * 9 + sd) * 0.008 * (playerMoving ? 1 : 0.2);
        arm.position.set(b.x - sd * 0.12 * k, b.y + 0.07 * k + bob, b.z - 0.3 * k);
        arm.rotation.set(0.1 - 0.15 * k, -sd * (0.12 + 0.25 * k), sd * 0.25);
    }
}

// =====================================================================
// RAGDOLL: el cuerpo sale volando, gira, rebota y queda tirado
// =====================================================================
function startRagdoll(n, vx, vy, vz, power) {
    const g = n.group;
    n.rag = {
        v: new THREE.Vector3(vx, vy, vz),
        spin: new THREE.Vector3(rnd(-1, 1) * 9 * power + 6 * power, rnd(-1, 1) * 5 * power, rnd(-1, 1) * 9 * power),
        phase: Math.random() * 10, rest: false, bounces: 0
    };
    g.rotation.order = "YXZ";
    n.deadBase = floorHeight(g.position.x, g.position.z, g.position.y);
}

function updateRagdoll(n, dt) {
    const R = n.rag, g = n.group, p = g.position, B = n.h.bones;
    if (!R.rest) {
        R.v.y -= 22 * dt;
        const nx = p.x + R.v.x * dt, nz = p.z + R.v.z * dt;
        if (nearCollider(nx, nz, 0.35)) { R.v.x *= -0.25; R.v.z *= -0.25; } else { p.x = nx; p.z = nz; }
        p.y += R.v.y * dt;
        g.rotation.x += R.spin.x * dt;
        g.rotation.z += R.spin.z * dt;
        g.rotation.y += R.spin.y * dt;
        const fh = floorHeight(p.x, p.z, p.y + 0.5);
        if (p.y <= fh) {
            p.y = fh;
            R.bounces++;
            if (Math.abs(R.v.y) > 2.5 && R.bounces < 4) {
                R.v.y = -R.v.y * 0.32;
                R.v.x *= 0.55; R.v.z *= 0.55;
                R.spin.multiplyScalar(0.45);
                noiseBurst(0.07, 0.25, 260);
            } else {
                R.rest = true;
                R.lieX = Math.cos(g.rotation.x) >= 0 ? Math.PI / 2 : -Math.PI / 2;
            }
        }
        // brazos y piernas sueltos mientras vuela
        R.phase += dt * 14;
        const f = (a, b) => Math.sin(R.phase * a + b);
        B.upL.rotation.set(f(1.1, 0) * 1.4, 0, -1.2 + f(0.9, 1) * 0.8);
        B.upR.rotation.set(f(1.3, 2) * 1.4, 0, 1.2 + f(0.8, 3) * 0.8);
        B.foL.rotation.set(0.6 + f(1.7, 1) * 0.7, 0, 0);
        B.foR.rotation.set(0.6 + f(1.5, 4) * 0.7, 0, 0);
        B.thL.rotation.set(f(1.2, 5) * 0.9, 0, -0.3);
        B.thR.rotation.set(f(1.4, 6) * 0.9, 0, 0.3);
        B.shinL.rotation.set(-0.5 - Math.abs(f(1.6, 2)) * 1.1, 0, 0);
        B.shinR.rotation.set(-0.5 - Math.abs(f(1.9, 3)) * 1.1, 0, 0);
        B.spine.rotation.set(f(0.9, 7) * 0.4, 0, f(0.7, 8) * 0.3);
        B.head.rotation.set(f(1.1, 9) * 0.6, f(0.8, 1) * 0.5, 0);
    } else {
        // se acomoda tirado en el piso, con brazos y piernas abiertos
        const k = Math.min(1, dt * 5);
        g.rotation.x += (R.lieX - g.rotation.x) * k;
        g.rotation.z += (0 - g.rotation.z) * k;
        p.y += (n.deadBase + 0.16 - p.y) * k;
        if (!R.posed) {
            R.posed = true;
            B.upL.rotation.set(rnd(-0.6, 0.4), 0, -rnd(0.6, 1.5));
            B.upR.rotation.set(rnd(-0.6, 0.4), 0, rnd(0.6, 1.5));
            B.foL.rotation.set(rnd(0.1, 1.2), 0, 0);
            B.foR.rotation.set(rnd(0.1, 1.2), 0, 0);
            B.thL.rotation.set(rnd(-0.3, 0.5), 0, -rnd(0.1, 0.4));
            B.thR.rotation.set(rnd(-0.3, 0.5), 0, rnd(0.1, 0.4));
            B.shinL.rotation.set(-rnd(0.1, 0.9), 0, 0);
            B.shinR.rotation.set(-rnd(0.1, 0.9), 0, 0);
            B.spine.rotation.set(0, 0, rnd(-0.2, 0.2));
            B.head.rotation.set(0, rnd(-0.7, 0.7), 0);
        }
    }
}

// Siempre empiezas con algo de munición para la pistola
function ensureStartAmmo() {
    inv.owned.pistol = true;
    if (inv.mag.pistol < 12) inv.mag.pistol = 12;
    if (inv.reserve.pistol < 36) inv.reserve.pistol = 36;
}

// =====================================================================
// ROBO SIGILOSO (inspirado en GTA 6)
//  · Las tiendas tienen puerta: si la cierras, nadie de la calle ve el robo.
//  · Al empezar el robo, el cajero aprieta la alarma silenciosa: tienes unos
//    segundos para apagarla en el cuarto de atrás. Si no, llega la policía.
//  · En el cuarto de atrás: caja fuerte (la clave te la dice el cajero si le
//    apuntas), el panel de la alarma y la grabadora de las cámaras.
//  · Si sales sin que sonara la alarma, al rato se enteran y la policía va a la
//    tienda; si borraste las cámaras, no saben bien quién fue (menos estrellas).
// =====================================================================
const ALARM_TIME = { "24h": 30, gas: 30, super: 26, jewel: 22 };
const SAFE_CASH = { "24h": [1200, 2200], gas: [1000, 1800], super: [2600, 4200], jewel: [5000, 8000] };
let handAct = { kind: null, t: -10, prop: null };
function handAction(kind) { handAct.kind = kind; handAct.t = elapsed; if (typeof buildFists === "function") buildFists(); }
function handsBusy() { return elapsed - handAct.t < 0.15; }

// puerta con bisagra (pivote en un lado); open() / close() / toggle()
function makeHingedDoor(g, L2W, odd, hx, lz, width, height, material, dir, opts) {
    const piv = new THREE.Group();
    piv.position.set(hx, 0, lz);
    g.add(piv);
    const panel = new THREE.Mesh(UNIT_BOX, material);
    panel.scale.set(width, height, 0.08);
    panel.position.set(dir * width / 2, height / 2, 0);
    panel.castShadow = true;
    piv.add(panel);
    if (opts && opts.frame) {
        const fr = new THREE.Mesh(UNIT_BOX, opts.frame);
        fr.scale.set(0.07, height, 0.1); fr.position.set(dir * (width - 0.04), height / 2, 0); piv.add(fr);
        const hd = new THREE.Mesh(UNIT_BOX, opts.frame);
        hd.scale.set(0.06, 0.9, 0.16); hd.position.set(dir * (width - 0.25), 1.1, 0); piv.add(hd);
    }
    const c1 = L2W(hx, lz), c2 = L2W(hx + dir * width, lz);
    const pad = 0.12;
    const col = addCollider(Math.min(c1.x, c2.x) - (odd ? pad : 0), Math.max(c1.x, c2.x) + (odd ? pad : 0),
        Math.min(c1.z, c2.z) - (odd ? 0 : pad), Math.max(c1.z, c2.z) + (odd ? 0 : pad), height, { shootY: height });
    const d = { piv, col, open: false, target: 0, ang: 0, openAng: (opts && opts.openAng) || dir * Math.PI * 0.5 };
    d.set = (o) => { d.open = o; d.target = o ? d.openAng : 0; d.col.on = !o; };
    d.set(false);
    stealthDoors.push(d);
    return d;
}
const stealthDoors = [];
function updateStealthDoors(dt) {
    for (const s of shops) {
        const S = s.safe;
        if (S && S.piv) { const t = S.open ? -1.6 : 0; if (Math.abs(S.piv.rotation.y - t) > 0.001) S.piv.rotation.y += (t - S.piv.rotation.y) * Math.min(1, dt * 3); }
    }
    for (const d of stealthDoors) {
        if (Math.abs(d.ang - d.target) > 0.001) {
            d.ang += (d.target - d.ang) * Math.min(1, dt * 6);
            d.piv.rotation.y = d.ang;
        }
    }
}
function doorSound(open) { noiseBurst(0.18, 0.12, open ? 900 : 600); tone(open ? 220 : 160, 0.08, 0.04, "triangle"); }

// Puerta principal (dos hojas de vidrio) y cuarto de atrás. ctx = cosas de createShop
function addShopDoorAndBackRoom(ctx) {
    const { g, box, L2W, w, d, t, hi, M, type, shop, odd, DW } = ctx;
    const glassDoor = new THREE.MeshStandardMaterial({ color: 0x9fc6d6, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.4 });
    const alu = mat(0xb9bec4, { metalness: 0.7, roughness: 0.3 });
    const fz = d / 2 - t / 2;
    const left = makeHingedDoor(g, L2W, odd, -DW / 2, fz, DW / 2, 4.3, glassDoor, 1, { frame: alu, openAng: -Math.PI * 0.5 });
    const right = makeHingedDoor(g, L2W, odd, DW / 2, fz, DW / 2, 4.3, glassDoor, -1, { frame: alu, openAng: Math.PI * 0.5 });
    shop.front = {
        doors: [left, right], open: true,
        set(o) { this.open = o; left.set(o); right.set(o); }
    };
    shop.front.set(true);
    const toggleFront = () => { shop.front.set(!shop.front.open); doorSound(shop.front.open); };
    interactables.push({ pos: L2W(0, d / 2 - 1.6), r: 2.4, prompt: () => shop.front.open ? "E: Cerrar la puerta (así nadie de afuera ve el robo)" : "E: Abrir la puerta", use: toggleFront });
    interactables.push({ pos: L2W(0, d / 2 + 1.4), r: 2.2, prompt: () => shop.front.open ? "E: Cerrar la puerta" : "E: Abrir la puerta", use: toggleFront });
    if (type === "guns") return;

    // ----- cuarto de atrás (en la esquina contraria al mostrador) -----
    const sg = type === "jewel" ? 1 : -M;
    const RW = type === "super" ? 6.2 : (type === "jewel" ? 6 : (type === "gas" ? 4.2 : 5.0));
    const RD = type === "super" ? 6 : (type === "jewel" ? 4.0 : (type === "gas" ? 4.0 : 5.4));
    const xo = sg * (w / 2 - t), xi = sg * (w / 2 - t - RW), zb = -(d / 2 - t), zf = zb + RD;
    const wallM = pbrBoxMat("yeso", 2, 0xe9e4da, 0.9);
    const WT = 0.22, DWr = 1.5, zd = (zb + zf) / 2;
    // pared del frente del cuarto (completa) y pared de lado con hueco para la puerta
    box((xo + xi) / 2, hi / 2, zf, Math.abs(xo - xi) + WT, hi, WT, wallM, true, hi);
    const segA = (zd - DWr / 2) - zb, segB = zf - (zd + DWr / 2);
    box(xi, hi / 2, zb + segA / 2, WT, hi, segA, wallM, true, hi);
    box(xi, hi / 2, zf - segB / 2, WT, hi, segB, wallM, true, hi);
    box(xi, (2.4 + hi) / 2, zd, WT, hi - 2.4, DWr, wallM, false);
    // letrero "SOLO PERSONAL"
    const sp = makeSign("SOLO PERSONAL", 0x8c2929, 1.2);
    sp.position.set(xi - sg * (WT / 2 + 0.02), 2.75, zd);
    sp.rotation.y = -sg * Math.PI / 2;
    g.add(sp);
    // puerta de madera del cuarto
    const wood = interiorMat("woodDark");
    const bdoor = makeHingedDoor(g, L2W, !odd, 0, 0, DWr, 2.35, wood, 1, { frame: mat(0x9a9ea4, { metalness: 0.7 }), openAng: 0 });
    // (la puerta va en la pared de lado: la giramos 90°)
    bdoor.piv.position.set(xi, 0, zd - DWr / 2);
    bdoor.piv.rotation.y = -Math.PI / 2;
    bdoor.baseRot = -Math.PI / 2;
    removeCollider(bdoor.col);
    const p1 = L2W(xi, zd - DWr / 2), p2 = L2W(xi, zd + DWr / 2);
    bdoor.col = addCollider(Math.min(p1.x, p2.x) - 0.12, Math.max(p1.x, p2.x) + 0.12, Math.min(p1.z, p2.z) - 0.12, Math.max(p1.z, p2.z) + 0.12, 2.4);
    bdoor.openAng = -Math.PI / 2 - sg * Math.PI * 0.55;
    bdoor.set = (o) => { bdoor.open = o; bdoor.target = o ? bdoor.openAng : bdoor.baseRot; bdoor.col.on = !o; };
    bdoor.ang = bdoor.baseRot; bdoor.set(false);
    const toggleBack = () => { bdoor.set(!bdoor.open); doorSound(bdoor.open); };
    interactables.push({ pos: L2W(xi - sg * 1.0, zd), r: 1.8, prompt: () => bdoor.open ? "E: Cerrar la puerta del cuarto" : "E: Abrir el cuarto de atrás", use: toggleBack });
    interactables.push({ pos: L2W(xi + sg * 1.0, zd), r: 1.8, prompt: () => bdoor.open ? "E: Cerrar la puerta" : "E: Abrir la puerta", use: toggleBack });

    // ----- caja fuerte -----
    const steel = mat(0x4a4f57, { metalness: 0.75, roughness: 0.35 });
    const sx = xo - sg * 0.75, sz = zb + 0.65;
    box(sx, 0.7, sz, 1.1, 1.4, 1.0, steel, true, 1.4);
    const sdPiv = new THREE.Group();
    sdPiv.position.set(sx - 0.55, 0, sz + 0.52);
    g.add(sdPiv);
    const sdoor = new THREE.Mesh(UNIT_BOX, mat(0x5a606a, { metalness: 0.8, roughness: 0.3 }));
    sdoor.scale.set(1.04, 1.28, 0.1); sdoor.position.set(0.52, 0.7, 0); sdPiv.add(sdoor);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), mat(0xd9d9d9, { metalness: 0.9, roughness: 0.2 }));
    dial.rotation.x = Math.PI / 2; dial.position.set(0.52, 0.85, 0.07); sdPiv.add(dial);
    const mark = new THREE.Mesh(UNIT_BOX, basic(0x222222)); mark.scale.set(0.02, 0.1, 0.02); mark.position.set(0, 0.06, 0.035); dial.add(mark);
    const handle = new THREE.Mesh(UNIT_BOX, mat(0xd9d9d9, { metalness: 0.9 })); handle.scale.set(0.35, 0.05, 0.06); handle.position.set(0.52, 0.5, 0.08); sdPiv.add(handle);
    const stacks = [];
    for (let i = 0; i < 6; i++) {
        const st = new THREE.Mesh(cashStackGeo(), vcMat);
        st.position.set(sx - 0.3 + (i % 3) * 0.3, 0.32 + Math.floor(i / 3) * 0.12, sz + 0.1);
        g.add(st); stacks.push(st);
    }
    const code = String(1000 + (Math.abs(Math.imul(Math.round(shop.x * 13 + shop.z * 7) | 0, 2654435761)) % 9000));
    shop.safe = { piv: sdPiv, dial, stacks, code, known: false, open: false, crack: 0, take: 0, taken: false, cash: 0,
        reset() { this.open = false; this.crack = 0; this.take = 0; this.taken = false; this.piv.rotation.y = 0; this.cash = Math.round(rnd(...SAFE_CASH[type]) / 10) * 10; this.stacks.forEach((m) => { m.visible = true; }); } };
    shop.safe.reset();
    interactables.push({
        pos: L2W(sx, sz + 1.2), r: 1.6,
        prompt: () => {
            const S = shop.safe;
            if (S.taken) return "La caja fuerte está vacía";
            if (S.open) return "Mantén E: sacar el dinero de la caja fuerte (" + fmt(S.cash) + ")";
            if (S.lockUntil && elapsed < S.lockUntil) return "🔒 Teclado bloqueado " + Math.ceil(S.lockUntil - elapsed) + " s";
            return "E: escribir la clave de la caja fuerte" + (S.known ? " (te dijeron: " + S.code + ")" : " · apúntale al cajero para que te la diga");
        },
        use: () => {
            const S = shop.safe;
            if (S.taken || S.open) return;
            if (S.lockUntil && elapsed < S.lockUntil) return;
            startRob(shop);
            openSafePad(shop);
        },
        hold: (dt) => {
            const S = shop.safe;
            if (S.taken) return;
            if (!S.open) return;
            startRob(shop);
            {
                S.take += dt / 2.6;
                handAction("grab");
                showHold("Sacando los fajos…", S.take);
                const left = Math.ceil((1 - S.take) * S.stacks.length);
                S.stacks.forEach((m, i) => { m.visible = i < left; });
                if (S.take >= 1) {
                    S.taken = true;
                    shop.rob.loot += S.cash;
                    addLoot(S.cash, "de la caja fuerte (a tu bolsillo)");
                }
            }
        }
    });

    // ----- panel de la alarma -----
    const ax = (xo + xi) / 2 + sg * 0.6, az = zb + 0.08;
    box(ax, 1.55, az, 0.5, 0.65, 0.08, mat(0xe8e8e6), false);
    box(ax, 1.62, az + 0.05, 0.36, 0.16, 0.02, basic(0x0e1a12), false);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box(ax - 0.1 + c * 0.1, 1.42 - r * 0.075, az + 0.05, 0.07, 0.05, 0.02, mat(0x9aa0a6), false);
    const led = new THREE.Mesh(SMALL_SPH, basic(0xff2020));
    led.scale.setScalar(0.035); led.position.set(ax + 0.18, 1.8, az + 0.06);
    g.add(led);
    shop.alarmPanel = { led, off: false, prog: 0 };
    interactables.push({
        pos: L2W(ax, az + 1.1), r: 1.4,
        prompt: () => shop.alarmPanel.off ? "🔕 Alarma desactivada" : "Mantén E: desactivar la alarma",
        hold: (dt) => {
            const A = shop.alarmPanel;
            if (A.off) return;
            A.prog += dt / 3.5;
            handAction("type");
            showHold("Escribiendo el código de la alarma…", A.prog);
            if (elapsed % 0.25 < dt) tone(900 + Math.random() * 600, 0.04, 0.03, "square");
            if (A.prog >= 1) {
                A.off = true;
                A.led.material = basic(0x20e060);
                tone(1400, 0.12, 0.06, "sine"); tone(1900, 0.18, 0.06, "sine", 0.12);
                if (shop.alarmed) toast("La alarma ya había sonado… la policía ya viene", 3);
                else toast("🔕 Alarma desactivada. Nadie se enteró… por ahora", 3);
            }
        }
    });

    // ----- grabadora de las cámaras (escritorio con monitor) -----
    const dx = xo - sg * 0.45, dzz = zf - 1.3;
    box(dx, 0.75, dzz, 0.8, 0.06, 1.6, interiorMat("wood"), true, 1.0);
    for (const oz of [-0.7, 0.7]) box(dx, 0.37, dzz + oz, 0.7, 0.74, 0.05, mat(0x333333), false);
    box(dx + sg * 0.15, 1.1, dzz, 0.25, 0.5, 0.06, mat(0x111111), false);
    const scrTex = canvasTex(256, 192, (cg) => {
        cg.fillStyle = "#0a0f0a"; cg.fillRect(0, 0, 256, 192);
        for (let i = 0; i < 4; i++) {
            const x = (i % 2) * 128, y = Math.floor(i / 2) * 96;
            cg.fillStyle = "#3a4a3a"; cg.fillRect(x + 4, y + 4, 120, 88);
            cg.fillStyle = "#cfe8cf"; cg.font = "bold 14px monospace"; cg.fillText("CAM " + (i + 1), x + 10, y + 20);
            cg.fillStyle = "#ff3030"; cg.beginPath(); cg.arc(x + 112, y + 16, 5, 0, 7); cg.fill();
        }
    });
    const erasedTex = canvasTex(256, 192, (cg) => {
        cg.fillStyle = "#1438a8"; cg.fillRect(0, 0, 256, 192);
        cg.fillStyle = "#fff"; cg.font = "bold 26px monospace"; cg.textAlign = "center";
        cg.fillText("SIN VIDEO", 128, 88); cg.font = "16px monospace"; cg.fillText("grabación borrada", 128, 120);
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.52), new THREE.MeshBasicMaterial({ map: scrTex }));
    scr.position.set(dx - sg * 0.02, 1.25, dzz);
    scr.rotation.y = -sg * Math.PI / 2;
    box(dx + sg * 0.02, 1.25, dzz, 0.06, 0.58, 0.82, mat(0x1a1a1a), false);
    g.add(scr);
    box(dx - sg * 0.1, 0.8, dzz + 0.3, 0.2, 0.04, 0.5, mat(0x2a2a2a), false);
    shop.cams = { scr, erasedTex, scrTex, erased: false, prog: 0 };
    interactables.push({
        pos: L2W(dx - sg * 1.0, dzz), r: 1.4,
        prompt: () => shop.cams.erased ? "📹 Grabación borrada" : "Mantén E: borrar la grabación de las cámaras",
        hold: (dt) => {
            const C = shop.cams;
            if (C.erased) return;
            C.prog += dt / 3;
            handAction("type");
            showHold("Borrando los videos…", C.prog);
            if (C.prog >= 1) {
                C.erased = true;
                C.scr.material.map = C.erasedTex; C.scr.material.needsUpdate = true;
                tone(600, 0.1, 0.05, "square"); tone(400, 0.2, 0.05, "square", 0.1);
                toast("📹 Borraste las cámaras: no sabrán quién fue", 3);
            }
        }
    });
    // cajas de mercancía para que el cuarto no se vea vacío
    for (let i = 0; i < 3; i++) box(xi + sg * 0.6, 0.3 + i * 0.55, zb + 0.6 + (i % 2) * 0.1, 0.8, 0.55, 0.8, mat(0xb08a5a), false);
    shop.backRoom = { minx: Math.min(xo, xi), maxx: Math.max(xo, xi), door: bdoor };
}

// ---------- TECLADO DE LA CAJA FUERTE: tú escribes la clave ----------
let safePad = null;    // { shop, entry, flash }
function openSafePad(shop) {
    safePad = { shop, entry: "", msg: "", msgCol: "" };
    openPanel(renderSafePad);
    mechClick(2200, 0.12);
}
function safeBeep(d) { tone(700 + d * 90, 0.07, 0.05, "square"); }
function safePadKey(k) {
    if (!safePad) return false;
    const S = safePad.shop.safe;
    if (/^[0-9]$/.test(k)) {
        if (safePad.entry.length < 4) { safePad.entry += k; safeBeep(+k); safePad.msg = ""; }
        if (safePad.entry.length === 4) setTimeout(() => safePadKey("enter"), 260);
    } else if (k === "backspace") { safePad.entry = safePad.entry.slice(0, -1); tickSound(); }
    else if (k === "enter") {
        if (safePad.entry.length < 4) return true;
        if (safePad.entry === S.code) {
            safePad.msg = "ABIERTA"; safePad.msgCol = "#3dffb0";
            tone(1200, 0.08, 0.06, "sine"); tone(1600, 0.16, 0.06, "sine", 0.08);
            mechClick(900, 0.35, 0.25, 0.06); mechClick(500, 0.3, 0.45, 0.08);
            S.open = true; S.known = true;
            renderSafePad();
            setTimeout(() => { if (safePad) { closePanel(); toast("🔓 ¡Caja fuerte abierta! Mantén E para sacar el dinero", 3); } }, 650);
            return true;
        }
        S.fails = (S.fails || 0) + 1;
        safePad.entry = "";
        tone(180, 0.35, 0.08, "sawtooth");
        if (S.fails >= 3) {
            S.fails = 0;
            S.lockUntil = elapsed + 12;
            const shop = safePad.shop;
            closePanel();
            if (shop.alarmPanel && shop.alarmPanel.off) toast("🔒 Clave incorrecta 3 veces: el teclado se bloqueó 12 s (la alarma está apagada)", 3.5);
            else startShopAlarm(shop, "🚨 Clave incorrecta 3 veces: ¡sonó la alarma de la caja fuerte!");
            return true;
        }
        safePad.msg = "ERROR · " + (3 - S.fails) + " intento" + (3 - S.fails === 1 ? "" : "s"); safePad.msgCol = "#ff5c8a";
    } else if (k === "escape") { closePanel(); return true; }
    else return false;
    renderSafePad();
    return true;
}
function renderSafePad() {
    if (!safePad) return;
    const p = hud.panel, S = safePad.shop.safe;
    p.innerHTML = "";
    p.style.width = "min(330px,94vw)";
    panelTitle(p, "Caja fuerte", "#ffb547");
    el("div", "font-size:13px;opacity:.75;margin-bottom:12px;", p, S.known ? "El cajero te dijo la clave: " + S.code : "No sabes la clave. Apúntale al cajero para que te la diga… o adivina (3 intentos).");
    const scr = el("div", "font-family:'Courier New',monospace;font-size:" + (safePad.msg ? "22px;letter-spacing:.08em;line-height:44px" : "38px;letter-spacing:.35em") + ";text-align:center;padding:12px 0 12px .35em;border-radius:10px;background:#0b1410;color:" + (safePad.msg ? safePad.msgCol : "#3dffb0") + ";box-shadow:inset 0 2px 10px rgba(0,0,0,.7);margin-bottom:12px;text-shadow:0 0 10px currentColor;", p);
    scr.textContent = safePad.msg || (safePad.entry.padEnd(4, "_").split("").map((c) => c === "_" ? "_" : "•").join(""));
    const grid = el("div", "display:grid;grid-template-columns:repeat(3,1fr);gap:8px;", p);
    const keyBtn = (label, k, col) => {
        const b = el("button", "padding:14px 0;border-radius:12px;border:none;cursor:pointer;font:700 22px 'DM Sans',sans-serif;background:" + (col || "rgba(255,241,222,.1)") + ";color:" + (col ? "#170a26" : "#fff1de") + ";box-shadow:inset 0 -3px 0 rgba(0,0,0,.25);", grid, label);
        b.addEventListener("click", () => safePadKey(k));
    };
    for (const d of ["1", "2", "3", "4", "5", "6", "7", "8", "9"]) keyBtn(d, d);
    keyBtn("⌫", "backspace", "#ffb547");
    keyBtn("0", "0");
    keyBtn("OK", "enter", "#35e0d0");
    el("div", "font-size:12px;opacity:.6;margin-top:10px;text-align:center;", p, "También puedes usar los números del teclado · Esc para salir");
}

let _cashStackGeo = null;
function cashStackGeo() {
    if (!_cashStackGeo) _cashStackGeo = mergeParts([
        P(UNIT_BOX, 0x4f9a55, 0, 0.05, 0, 0, 0, 0, 0.16, 0.1, 0.32),
        P(UNIT_BOX, 0xeae2c4, 0, 0.05, 0, 0, 0, 0, 0.165, 0.104, 0.06)
    ]);
    return _cashStackGeo;
}

// empieza el robo: el cajero aprieta la alarma silenciosa
function startRob(s) {
    if (!s.cfg || s.rob) return;
    s.rob = { t0: elapsed, alarmAt: elapsed + (ALARM_TIME[s.type] || 30), loot: 0, leftAt: 0, codeAim: 0, doorOpenT: 0 };
    if (s.alarmPanel && !s.alarmPanel.off) toast("🔔 El cajero apretó la alarma silenciosa: apágala en el cuarto de atrás antes de " + Math.round(ALARM_TIME[s.type] || 30) + " s", 4);
}

// el cajero va dejando fajos en el mostrador
function counterStack(s, i) {
    if (!s.counterStacks) s.counterStacks = [];
    while (s.counterStacks.length <= i) {
        const k = s.counterStacks.length;
        const m = new THREE.Mesh(cashStackGeo(), vcMat);
        const sp = s.cashSpot;
        m.position.set(sp.x + (k % 4) * 0.22 - 0.33, 1.22 + Math.floor(k / 4) * 0.1, sp.z + (Math.floor(k / 4) % 2) * 0.05);
        m.rotation.y = rnd(-0.3, 0.3);
        s.g.add(m);
        s.counterStacks.push(m);
    }
    return s.counterStacks[i];
}
function showCounterCash(s) {
    const n = Math.min(8, Math.ceil((s.counterCash || 0) / Math.max(40, s.tillTotal / 8)));
    for (let i = 0; i < Math.max(n, s.counterStacks ? s.counterStacks.length : 0); i++) counterStack(s, i).visible = i < n;
}

// cada cuadro: alarma, cámaras, testigos y aviso a la policía al salir
function updateStealth(s, dt, inside) {
    if (!s.cfg) return;
    const R = s.rob;
    if (!R) return;
    const A = s.alarmPanel;
    // la alarma silenciosa
    if (!s.alarmed && A && !A.off && elapsed > R.alarmAt) {
        startShopAlarm(s, "🚨 No apagaste la alarma a tiempo: ¡viene la policía!");
    }
    if (!A && !s.alarmed && elapsed > R.alarmAt) startShopAlarm(s, "🚨 Sonó la alarma de la tienda");
    // con la puerta abierta, alguien de la calle puede ver el robo
    if (!s.alarmed && s.front && s.front.open && inside) {
        R.doorOpenT += dt;
        if (R.doorOpenT > 6 && Math.random() < dt * 0.08) startShopAlarm(s, "👀 Alguien vio el robo desde la calle (la puerta estaba abierta)");
    }
    // te dice la clave si le apuntas un rato
    if (s.safe && !s.safe.known && cashierAimed(s) && armedGun()) {
        R.codeAim += dt;
        if (R.codeAim > 2.2) {
            s.safe.known = true;
            toast("😰 «¡No me dispares! La clave de la caja fuerte es " + s.safe.code.split("").join("-") + "»", 4.5);
        }
    }
    // saliste sin que sonara la alarma: al rato se enteran
    const pp = player.position;
    const out = Math.hypot(pp.x - s.x, pp.z - s.z) > Math.max(s.bounds.maxX - s.bounds.minX, s.bounds.maxZ - s.bounds.minZ) / 2 + 6;
    if (!s.alarmed && R.loot > 0 && out) {
        if (!R.leftAt) {
            R.leftAt = elapsed;
            toast(s.cams && s.cams.erased ? "Saliste limpio y sin video… pronto se darán cuenta del robo" : "Saliste sin que sonara la alarma… pero las cámaras te grabaron", 3.5);
        } else if (elapsed - R.leftAt > 18) {
            s.alarmed = true;
            s.resetAt = elapsed + 300;
            const erased = s.cams && s.cams.erased;
            triggerAlarm(erased ? 1 : Math.max(1, s.cfg.stars), 30, erased ? "📰 Descubrieron el robo, pero no saben quién fue" : "📰 Descubrieron el robo y vieron el video: te buscan");
            lastKnown.copy(s.door);
            lastSeenAt = elapsed - (erased ? 40 : 0);
        }
    }
}
function resetStealth(s) {
    s.rob = null;
    s.counterCash = 0;
    showCounterCash(s);
    if (s.safe) s.safe.reset();
    if (s.alarmPanel) { s.alarmPanel.off = false; s.alarmPanel.prog = 0; s.alarmPanel.led.material = basic(0xff2020); }
    if (s.cams) { s.cams.erased = false; s.cams.prog = 0; s.cams.scr.material.map = s.cams.scrTex; s.cams.scr.material.needsUpdate = true; }
    if (s.front) s.front.set(true);
}
// HUD del robo (arriba al centro)
function updateRobHud(s) {
    if (!hud.rob) hud.rob = el("div", "position:absolute;right:20px;top:118px;background:rgba(10,6,20,.72);padding:8px 14px;border-radius:10px;font-size:14px;font-weight:bold;line-height:1.55;text-align:right;display:none;pointer-events:none;max-width:360px;", hud.root || document.body);
    if (!s) { hud.rob.style.display = "none"; return; }
    const R = s.rob, lines = [];
    if (s.alarmed) lines.push("🚨 Alarma sonando · la policía viene");
    else if (s.alarmPanel && s.alarmPanel.off) lines.push("🔕 Alarma apagada");
    else lines.push("🔔 Alarma silenciosa en " + Math.max(0, Math.ceil(R.alarmAt - elapsed)) + " s · apágala en el cuarto de atrás");
    if (s.cams) lines.push(s.cams.erased ? "📹 Cámaras borradas" : "📹 Las cámaras te están grabando");
    if (s.safe) lines.push(s.safe.taken ? "🔐 Caja fuerte vacía" : (s.safe.known ? "🔐 Clave de la caja fuerte: " + s.safe.code : "🔐 Apúntale al cajero para saber la clave"));
    if (s.front) lines.push(s.front.open ? "🚪 Puerta abierta: te pueden ver" : "🚪 Puerta cerrada");
    hud.rob.innerHTML = lines.join("<br>");
    hud.rob.style.display = "block";
}

// manos en primera persona: agarrar, girar la perilla, teclear, meter a la bolsa
let handProp = null;
function updateHandAction() {
    if (!fists) return false;
    if (!handsBusy()) { if (handProp) handProp.visible = false; return false; }
    fists.visible = true;
    if (!handProp) {
        handProp = new THREE.Mesh(cashStackGeo(), vcMat);
        handProp.scale.setScalar(0.45);
        fists.children[1].add(handProp);
        handProp.position.set(0, -0.02, -0.02);
    }
    const k = handAct.kind, t = elapsed;
    handProp.visible = k === "grab" && Math.sin(t * 7) < 0;
    if (k === "gem") { handProp.visible = Math.sin(t * 7) < 0; }
    for (const arm of fists.children) {
        const sd = arm.userData.side, b = arm.userData.base;
        let x = b.x, y = b.y, z = b.z, rx = 0.1, ry = -sd * 0.12, rz = sd * 0.25;
        if (k === "grab" || k === "gem") {
            const u = (Math.sin(t * 7 + (sd > 0 ? 0 : Math.PI)) + 1) / 2;   // estirar y regresar
            x = b.x - sd * 0.05; y = b.y - 0.12 * u + (k === "gem" && u < 0.3 ? -0.15 * (0.3 - u) : 0); z = b.z - 0.32 * u;
            rx = 0.1 - 0.7 * u;
            if (k === "gem" && sd < 0 && u < 0.4) { y -= 0.12; x -= 0.12; }   // a la bolsa
        } else if (k === "dial") {
            if (sd > 0) { x = 0.08; y = -0.2; z = -0.72; rz = Math.sin(t * 6) * 0.9; rx = 0; }
            else { y = -0.35; }
        } else if (k === "type") {
            if (sd > 0) { x = 0.09; y = -0.27 + Math.abs(Math.sin(t * 14)) * 0.03; z = -0.75; rx = -0.4; }
            else { x = -0.13; y = -0.3 + Math.abs(Math.sin(t * 14 + 1.5)) * 0.03; z = -0.72; rx = -0.4; }
        }
        arm.position.set(x, y, z);
        arm.rotation.set(rx, ry, rz);
    }
    return true;
}

function startShopAlarm(s, msg) {
    if (s.alarmed) return;
    if (s.type === "bank" && bankDistracted()) return;    // la alarma silenciosa nadie la atiende
    s.alarmed = true;
    s.resetAt = elapsed + 300;
    triggerAlarm(s.cfg.stars, s.cfg.delay, msg);
}

let robHudShop = null;
function updateShops(dt) {
    updateShopsCore(dt);
    updateRobHud(robHudShop && robHudShop.rob && !robHudShop.rob.done ? robHudShop : null);
}
function updateShopsCore(dt) {
    updateTeamRobbery(dt);
    updateStealthDoors(dt);
    robHudShop = null;
    const pp = player.position;
    callProgress = 0;
    for (const s of shops) {
        const b = s.bounds;
        const inside = !vehicle && pp.x > b.minX && pp.x < b.maxX && pp.z > b.minZ && pp.z < b.maxZ && pp.y > b.minY && pp.y < b.maxY;
        if (inside && armedGun()) { s.threatT = 10; if (s.cfg && s.staff.some((n) => n.alive)) startRob(s); }
        if (inside && armedGun() && s.type === "bank") subdueHostages(s);
        if (inside && s.rob) robHudShop = s;
        updateStealth(s, dt, inside);
        if (s.threatT > 0) s.threatT -= dt;

        // la tienda se recupera un rato después del robo
        if (s.resetAt && elapsed > s.resetAt && !inside && Math.hypot(pp.x - s.x, pp.z - s.z) > 50) {
            s.resetAt = 0;
            s.teamBonus = false;
            s.alarmed = false;
            s.called = false;
            resetStealth(s);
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
        // el cajero deja los fajos en el mostrador; tú los agarras (o abres la caja tú mismo)
        if (s.cfg && s.regPos && !dead && !vehicle && (s.left > 0 || s.counterCash > 0)) {
            const d = Math.hypot(pp.x - s.regPos.x, pp.z - s.regPos.z);
            const near = d < 7.5 && Math.abs(pp.y) < 2;
            const aimed = cashierAimed(s) && armedGun();
            const grabbing = elapsed - s.grabbing < 0.12;
            const isBank = s.type === "bank";
            if (near && aimed && s.left > 0) {
                for (const c of s.cashiers) if (c.alive && elapsed - c.aimedAt < 0.3) giveCashAnim(c);
                const amount = Math.min(s.left, s.tillTotal / s.cfg.time * (s.teamMult || 1) * dt);
                s.left -= amount;
                if (isBank) { s.pending += amount; } else { s.counterCash = (s.counterCash || 0) + amount; showCounterCash(s); }
                s.threatT = 10;
                if (isBank) startShopAlarm(s, "🚨 ¡Asalto al banco! Sonó la alarma"); else startRob(s);
                showHold(isBank ? "El cajero te está dando el dinero… ¡no dejes de apuntarle!" : "El cajero está dejando el dinero en el mostrador… (E para agarrarlo)", 1 - s.left / s.tillTotal);
                if (s.left <= 0.01) { s.left = 0; toast(isBank ? "¡Vaciaste la caja!" : "Ya te dio todo: agarra el dinero del mostrador (E)", 3); }
            }
            if (near && grabbing && !isBank) {
                startRob(s);
                s.threatT = 10;
                let amount;
                if (s.counterCash > 0.5) {          // agarrar los fajos del mostrador
                    amount = Math.min(s.counterCash, s.tillTotal / 3 * dt);
                    s.counterCash -= amount;
                    showCounterCash(s);
                    handAction("grab");
                    showHold("Agarrando el dinero del mostrador…", 1 - s.counterCash / Math.max(1, s.counterCash + s.pending + 1));
                } else if (s.left > 0) {            // abrir la caja registradora tú mismo
                    amount = Math.min(s.left, s.tillTotal / s.cfg.time * 0.6 * (s.teamMult || 1) * dt);
                    s.left -= amount;
                    if (s.drawer) s.drawer.position.z = s.drawer.userData.z0 + 0.32;
                    handAction("grab");
                    showHold("Sacando el dinero de la caja registradora…", 1 - s.left / s.tillTotal);
                } else amount = 0;
                s.pending += amount;
                if (s.rob) s.rob.loot += amount;
            }
            if (isBank && s.pending >= 10) { const give = Math.round(s.pending); cash += give; teamShare(s, give); s.pending = 0; tickSound(); }
            if (!isBank && s.pending >= 10) {
                const give = Math.round(s.pending);
                cash += give;                 // directo a tu bolsillo
                teamShare(s, give);
                s.pending = 0;
                tickSound();
                if (s.left <= 0 && s.counterCash <= 0.5) { toast("💵 ¡Te llevaste todo el dinero de la caja! Revisa el cuarto de atrás o escapa", 3.5); cashSound(); }
            }
            if (s.drawer && !(near && grabbing)) s.drawer.position.z += (s.drawer.userData.z0 - s.drawer.position.z) * 0.1;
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
                if (!n.alive || n.handsT > 0 || n.subdued || elapsed < n.noCallUntil) continue;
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
    if (gc.shop) startRob(gc.shop);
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
    if (gc.shop.alarmPanel && gc.shop.alarmPanel.off) { toast("Vitrina rota… la alarma está apagada 😎", 2); return; }
    startShopAlarm(gc.shop, "🚨 ¡Rompiste una vitrina con la alarma prendida! Viene la policía");
}

function lootCase(gc, dt) {
    gc.progress += dt / 2.6;
    handAction("gem");
    showHold("Metiendo las joyas a la bolsa…", gc.progress);
    // las joyas van desapareciendo una por una (a tu bolsa)
    const left = Math.ceil((1 - gc.progress) * gc.gems.length);
    gc.gems.forEach((m, i) => { m.visible = i < left; });
    if (elapsed % 0.45 < dt) tone(2600 + Math.random() * 800, 0.05, 0.025, "triangle");
    if (gc.progress >= 1) {
        gc.looted = true;
        gc.gems.forEach((m) => { m.visible = false; });
        const v = gc.value * (heist && heist.id === "jewel" ? 3 : 1);
        if (gc.shop.rob) gc.shop.rob.loot += v;
        if (heist && heist.active) addLoot(v, "en joyas");
        else {
            inv.loot = inv.loot || { joyas: 0, mercancia: 0 };
            inv.loot.joyas += v;
            toast("💎 +" + fmt(v) + " en joyas a tu bolsa · Véndelas con un comprador (mira el mapa)", 3.5);
            cashSound();
        }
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
    if (heist && heist.id === "bank") heist.loud = true;
    toast("💣 ¡Carga colocada! Aléjate: explota en 6 segundos", 3);
    if (bankShop) bankShop.threatT = 10;
}

function updateBomb(dt) {
    const v = bankVault;
    if (!v) return;
    if (v.gate) v.gate.position.x += ((v.gateOpen ? -3.8 : 0) - v.gate.position.x) * Math.min(1, dt * 2);
    updateDrill(dt);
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
function damagePlayer(amount, fromPos) {
    if (dead || amount <= 0 || godMode) return;
    if (fromPos) damageIndicator(fromPos);
    if (actx) { thump(actx.currentTime, 110, 50, 0.12, 0.35); noiseHit(actx.currentTime, 0.08, 0.3, "lowpass", 700); }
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
    reloading = null; reloadInfo = null;
    player.position.set(HOSPITAL_SPAWN.x, 0, HOSPITAL_SPAWN.z);
    ensureStartAmmo();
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
    { id: "compacto", name: "Compacto Chispa", kind: "car", model: "compacto", price: 8000, color: 0x42a477 },
    { id: "sedan", name: "Sedán Ejecutivo", kind: "car", model: "sedan", price: 12000, color: 0x2f3a4a },
    { id: "pickup", name: "Pickup Ranchera", kind: "car", model: "pickup", price: 16000, color: 0x4185d8 },
    { id: "muscle", name: "Muscle Toro", kind: "muscle", model: "muscle", price: 18000, color: 0xd84315 },
    { id: "van", name: "Minibús Familiar", kind: "car", model: "van", price: 20000, color: 0xe5c44d },
    { id: "descapotable", name: "Descapotable Brisa", kind: "car", model: "descapotable", price: 26000, color: 0xf2f2f2 },
    { id: "sport", name: "Deportivo Rayo", kind: "sport", model: "deportivo", price: 32000, color: 0xf9a825 },
    { id: "suv", name: "Camioneta Blindada", kind: "suv", model: "suv", price: 45000, color: 0x1a1c20, armor: 0.35 },
    { id: "super", name: "Superauto Cometa", kind: "super", model: "super", price: 95000, color: 0x00bcd4 }
];
function vehSpeed(d) { return d.kind === "car" ? carInfo(d.model).speed : CAR_KINDS[d.kind].speed; }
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
        if (phoneOpen) renderPhone();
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
    c.maxSpeed = vehSpeed(def.kind ? def : entry) * (1 + 0.08 * (entry.engine || 0));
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
            const vdef = VEHICLES.find((v) => v.id === entry.id) || {};
            const c = makeCar(x, z, best.axis === "x" ? Math.PI / 2 : 0, entry.color, entry.kind, vdef.model);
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
function panelTitle(p, text, color) { el("div", "font-family:Anton,Impact,sans-serif;font-size:32px;line-height:1.1;letter-spacing:.01em;margin-bottom:4px;color:" + (color || "#ffb547") + ";", p, text); }
function panelClose(p) {
    const close = el("button", "margin-top:16px;width:100%;padding:11px;border-radius:12px;border:none;font:700 15px 'DM Sans',sans-serif;cursor:pointer;background:rgba(255,241,222,.1);color:#fff1de;", p, "Cerrar (Esc)");
    close.addEventListener("click", closePanel);
}
function row(p) { return el("div", "display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid rgba(255,255,255,.15);", p); }

const PHONE_TABS = [["imperio", "Imperio"], ["props", "Propiedades"], ["autos", "Autos"], ["golpes", "Golpes"], ["ropa", "Ropa"], ["banda", "Banda"]];

// =====================================================================
// TELÉFONO: pantalla de inicio con apps, barra de estado y navegación
// (P abre y cierra · flechas y Enter en el inicio · Retroceso para volver)
// =====================================================================
const PHONE_ICONS = {
    imperio: '<path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4z"/><path d="M4 20h16"/>',
    props: '<path d="M4 21V7l7-4v18"/><path d="M11 21V10l9 3v8"/><path d="M7 9v.01M7 13v.01M7 17v.01M15 15v.01M15 18v.01"/>',
    autos: '<path d="M3 15l2-6h14l2 6v4H3z"/><circle cx="7.5" cy="17" r="1.6"/><circle cx="16.5" cy="17" r="1.6"/><path d="M5 12h14"/>',
    golpes: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    ropa: '<path d="M8 3l4 3 4-3 5 4-3 4-2-1v11H8V10l-2 1-3-4z"/>',
    banda: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c2.9.3 5 2.4 5 5.8"/>',
    mapa: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    contactos: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mensajes: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
};
const PHONE_APPS = [
    ["imperio", "Imperio", "#ffb547", "#ff5c8a"], ["props", "Propiedades", "#35e0d0", "#2a7bbf"], ["autos", "Autos", "#ff5c8a", "#a23ad8"],
    ["golpes", "Golpes", "#ff6b3d", "#b3123d"], ["ropa", "Ropa", "#c18bff", "#5b3bd1"], ["banda", "Banda", "#7ee08a", "#1d8a6b"],
    ["mapa", "Mapa", "#5ab8ff", "#2546c9"], ["contactos", "Contactos", "#9be37a", "#2f9e44"], ["mensajes", "Mensajes", "#ffe27a", "#e08a1c"],
    ["ajustes", "Ajustes", "#c9c3d6", "#5d5670"]
];
const phoneLog = [];      // mensajes recibidos (chat de la banda y avisos importantes)
let phoneOpen = false, phoneView = "home", phoneSel = 0, phoneUnread = 0;
function phoneMsg(from, text, mine) {
    phoneLog.push({ from, text, mine: !!mine, at: dayHour() });
    if (phoneLog.length > 60) phoneLog.shift();
    if (!(phoneOpen && phoneView === "mensajes")) { phoneUnread++; if (!mine) tone(1320, 0.07, 0.04, "sine"); }
    else renderPhone();
}
function phoneClock() {
    const h = dayHour(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
}
function buildPhone() {
    if (hud.phone) return;
    const ph = el("div", "", hud.root);
    ph.className = "phone";
    const scr = el("div", "", ph);
    scr.className = "ph-screen";
    const st = el("div", "", scr);
    st.className = "ph-status";
    hud.phClock = el("span", "", st);
    el("span", "", st).className = "ph-notch";
    el("span", "", st).innerHTML = '<svg viewBox="0 0 24 12" width="34" height="14"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.5" width="3" height="6.5" rx="1"/><rect x="9" y="3" width="3" height="9" rx="1"/></g><rect x="15" y="2" width="8" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="16.5" y="3.5" width="4.2" height="6" rx="1" fill="currentColor"/></svg>';
    hud.phView = el("div", "", scr);
    hud.phView.className = "ph-view";
    el("div", "", scr).className = "ph-homebar";
    hud.phone = ph;
}
function openPhone(app) {
    buildPhone();
    if (dead) return;
    uiOpen = true; phoneOpen = true; mouseDown = false; zooming = false;
    document.exitPointerLock();
    hud.prompt.style.opacity = 0;
    phoneView = app || "home";
    hud.phone.classList.add("open");
    hud.root.classList.add("phone-on");
    mechClick(2600, 0.08); tone(880, 0.05, 0.03, "sine", 0.03);
    renderPhone();
}
function closePhone() {
    if (!phoneOpen) return;
    phoneOpen = false;
    hud.phone.classList.remove("open");
    hud.root.classList.remove("phone-on");
    tone(660, 0.05, 0.03, "sine");
}
function phoneGo(view) {
    phoneView = view;
    if (view !== "home") phoneTab = view;
    tickSound();
    renderPhone();
    hud.phView.scrollTop = 0;
}
function renderPhone() {
    if (!phoneOpen) return;
    setText(hud.phClock, phoneClock());
    const v = hud.phView;
    v.innerHTML = "";
    if (phoneView === "home") {
        v.className = "ph-view ph-home";
        const top = el("div", "", v);
        top.className = "ph-lock";
        el("div", "", top, phoneClock()).className = "ph-big";
        el("div", "", top, "Costa Neón · " + (netOn ? "Sala " + roomCode : "Juego individual")).className = "ph-date";
        const grid = el("div", "", v);
        grid.className = "ph-grid";
        PHONE_APPS.forEach(([id, label, c1, c2], i) => {
            const b = el("button", "", grid);
            b.className = "ph-app" + (i === phoneSel ? " sel" : "");
            const ic = el("span", "background:linear-gradient(150deg," + c1 + "," + c2 + ");", b);
            ic.className = "ph-ico";
            ic.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + PHONE_ICONS[id] + "</svg>";
            if (id === "mensajes" && phoneUnread) el("i", "", ic, String(phoneUnread)).className = "ph-badge";
            el("span", "", b, label).className = "ph-label";
            b.addEventListener("click", () => { phoneSel = i; openApp(id); });
        });
        el("div", "", v, "Flechas y Enter para elegir · P para guardar el teléfono").className = "ph-hint";
        return;
    }
    v.className = "ph-view ph-appview";
    const app = PHONE_APPS.find((a) => a[0] === phoneView) || PHONE_APPS[0];
    const head = el("div", "background:linear-gradient(150deg," + app[2] + "," + app[3] + ");", v);
    head.className = "ph-head";
    const back = el("button", "", head);
    back.className = "ph-back";
    back.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
    back.addEventListener("click", () => phoneGo("home"));
    el("div", "", head, app[1]).className = "ph-title";
    const body = el("div", "", v);
    body.className = "ph-body";
    const fn = { imperio: phoneEmpire, props: phoneProps, autos: phoneCars, golpes: phoneHeists, ropa: phoneClothes, banda: phoneCrew, contactos: phoneContacts, mensajes: phoneMessages, ajustes: phoneSettings }[phoneView];
    if (fn) fn(body);
}
function openApp(id) {
    if (id === "mapa") { closePanel(); toggleMap(); return; }
    phoneGo(id);
}
function phoneKey(k) {
    if (k === "backspace") { if (phoneView !== "home") phoneGo("home"); return true; }
    if (phoneView !== "home") return false;
    const cols = 3, n = PHONE_APPS.length;
    if (k === "arrowright" || k === "d") phoneSel = (phoneSel + 1) % n;
    else if (k === "arrowleft" || k === "a") phoneSel = (phoneSel - 1 + n) % n;
    else if (k === "arrowdown" || k === "s") phoneSel = Math.min(n - 1, phoneSel + cols);
    else if (k === "arrowup" || k === "w") phoneSel = Math.max(0, phoneSel - cols);
    else if (k === "enter" || k === "e") { openApp(PHONE_APPS[phoneSel][0]); return true; }
    else return false;
    tickSound();
    renderPhone();
    return true;
}
function phoneContacts(p) {
    const card = (name, sub, color, btnLabel, enabled, onClick) => {
        const r = row(p);
        el("div", "width:38px;height:38px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:700;color:#170a26;background:" + color + ";", r, name[0]);
        const info = el("div", "flex:1;min-width:0;", r);
        el("div", "font-weight:700;", info, name);
        el("div", "font-size:12px;opacity:.7;", info, sub);
        panelButton(r, btnLabel, enabled, onClick);
    };
    const hidden = wanted > 0 && elapsed - lastSeenAt > 6;
    const fee = 2500 * wanted;
    card("Licenciado Ortega", wanted ? (hidden ? "Te quita las estrellas por " + fmt(fee) : "Primero piérdeles la vista a los policías") : "Abogado. Llámalo si te busca la policía.", "#ffb547",
        "Llamar", wanted > 0 && hidden && cash >= fee, () => {
            cash -= fee; clearWanted(false); cashSound();
            phoneMsg("Licenciado Ortega", "Listo. Hablé con unos amigos en la comandancia. Ya no te buscan.");
            toast("📞 El abogado arregló todo: ya no te busca la policía", 3.5);
            renderPhone();
        });
    card("Taller Turbo", profile.cars.length ? "Te trae uno de tus autos" : "Aún no tienes autos propios", "#35e0d0", "Pedir auto", profile.cars.length > 0 && owns("garage"), () => phoneGo("autos"));
    card("Doctora Ríos", inv.medkits ? "Tienes " + inv.medkits + " botiquín(es)" : "Cura a domicilio por $800", "#ff5c8a", "Curarme", health < 100 && cash >= 800, () => {
        cash -= 800; health = 100; cashSound(); toast("❤️ La doctora te curó", 2.5); renderPhone();
    });
}
function phoneMessages(p) {
    phoneUnread = 0;
    const list = el("div", "display:flex;flex-direction:column;gap:8px;margin-bottom:10px;", p);
    if (!phoneLog.length) el("div", "opacity:.7;font-size:13px;text-align:center;margin:20px 0;", list, netOn ? "Aún no hay mensajes. Escríbele a tu banda." : "Aquí llegan los mensajes de tu banda cuando juegas en una sala.");
    for (const m of phoneLog.slice(-30)) {
        const b = el("div", "max-width:82%;padding:8px 11px;border-radius:14px;font-size:13px;line-height:1.35;" + (m.mine ? "align-self:flex-end;background:#35e0d0;color:#170a26;border-bottom-right-radius:4px;" : "align-self:flex-start;background:rgba(255,241,222,.12);border-bottom-left-radius:4px;"), list);
        if (!m.mine) el("div", "font-size:11px;font-weight:700;opacity:.75;margin-bottom:2px;", b, m.from);
        el("div", "", b, m.text);
    }
    if (netOn) {
        const f = el("div", "display:flex;gap:6px;position:sticky;bottom:0;", p);
        const inp = el("input", "flex:1;min-width:0;padding:9px 12px;border-radius:18px;border:none;background:rgba(255,241,222,.14);color:#fff1de;font:500 14px 'DM Sans',sans-serif;outline:none;", f);
        inp.placeholder = "Escribe a tu banda…";
        inp.maxLength = 120;
        const send = () => {
            const t = inp.value.trim();
            if (!t || !socket) return;
            socket.emit("chat", t);
            inp.value = "";
        };
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); send(); } e.stopPropagation(); });
        panelButton(f, "Enviar", true, send);
        setTimeout(() => inp.focus(), 30);
    }
    setTimeout(() => { hud.phView.scrollTop = hud.phView.scrollHeight; }, 0);
}
function phoneSettings(p) {
    const r1 = row(p);
    el("div", "flex:1;", r1, "Gráficos");
    for (let q = 0; q < 3; q++) panelButton(r1, ["Bajos", "Medios", "Altos"][q], quality !== q, () => { setQuality(q, true); renderPhone(); });
    const slider = (label, min, max, step, val, onIn) => {
        const r = row(p);
        el("div", "flex:1;", r, label);
        const s = el("input", "width:130px;accent-color:#35e0d0;", r);
        s.type = "range"; s.min = min; s.max = max; s.step = step; s.value = val;
        s.addEventListener("input", () => onIn(+s.value));
    };
    slider("Volumen", 0, 1.5, 0.05, audioOut ? audioOut.gain.value : 0.95, (v) => { if (audioOut) audioOut.gain.value = v; profile.vol = v; saveGame(); });
    slider("Sensibilidad del mouse", 0.4, 2, 0.05, profile.sens || 1, (v) => { profile.sens = v; saveGame(); });
    el("div", "font-size:12px;opacity:.6;margin-top:12px;line-height:1.5;", p, "Controles: WASD mover · Shift correr · Clic disparar · Clic derecho apuntar · R recargar · E usar · F auto · M mapa · Tab banda");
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
        const ci = carInfo(d.model), cl = CAR_CLASS[ci.cls] || CAR_CLASS.normal, ns = carSeatList(d.model).length;
        el("div", "flex:1;", r, cl.icon + " " + d.name + " · " + cl.name + " · " + ns + " jugadores · " + Math.round(vehSpeed(d) * 3.6) + " km/h" + (d.armor ? " · blindada" : ""));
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

// ---------- TU PERSONAJE SENTADO EN EL AUTO (se ve en tercera persona) ----------
let selfAvatar = null, selfAvatarKey = "";
function updateSelfAvatar(dt) {
    const c = vehicle || (ride && ride.car);
    const show = !!c && !dead && (vehicle ? camThird : true);
    const key = JSON.stringify(profile.outfit);
    if (selfAvatar && (selfAvatarKey !== key)) { scene.remove(selfAvatar.root); selfAvatar = null; }
    if (!show) { if (selfAvatar) selfAvatar.root.visible = false; return; }
    if (!selfAvatar) { selfAvatar = buildHuman(profile.outfit); selfAvatarKey = key; scene.add(selfAvatar.root); }
    const model = vehicle ? vehicle.model : ride.model, seat = vehicle ? 0 : ride.seat;
    const sw = seatWorld(c.x, c.z, c.heading, model, seat);
    const h = selfAvatar;
    h.root.visible = true;
    h.root.position.set(sw.x, sw.y, sw.z);
    h.root.rotation.set(0, c.heading, 0);
    const steerLook = vehicle ? (vehicle.steer || 0) * 0.5 : 0;
    poseHuman(h, { sit: 1, t: elapsed, look: steerLook, aim: equipped && equipped !== "grenade" && !vehicle ? 1 : 0, twoHand: true });
    if (vehicle) handsOnWheel(h, vehicle.steer || 0);
}

// Manos al volante: brazos hacia adelante (no hacia atrás) y giran con el volante
// Conductor sencillo para los autos del tráfico y las patrullas (cuerpo de la cintura para arriba)
const driverGeos = new Map();
const DRIVER_SKIN = [0xffdcb8, 0xf2bd91, 0xd9a070, 0xa8714a, 0x7a4b2c];
const DRIVER_SHIRT = [0xd84e4e, 0x4185d8, 0x42a477, 0xf0f0f0, 0x2e2e3a, 0xe6ad37, 0x9c69c9, 0xb64b75];
const DRIVER_HAIR = [0x1a1a1a, 0x3b2516, 0x6b4a2b, 0xc9a35a, 0x8a8a8a];
function driverGeo(seed, cop) {
    const key = cop ? "cop" + (seed % 3) : seed % 24;
    let g = driverGeos.get(key);
    if (g) return g;
    const R = mulberry32(seed * 7 + 3);
    const skin = DRIVER_SKIN[Math.floor(R() * DRIVER_SKIN.length)];
    const shirt = cop ? 0x1d2b4a : DRIVER_SHIRT[Math.floor(R() * DRIVER_SHIRT.length)];
    const hair = DRIVER_HAIR[Math.floor(R() * DRIVER_HAIR.length)];
    const parts = [
        P(UNIT_BOX, shirt, 0, 0.88, 0.03, -0.08, 0, 0, 0.4, 0.52, 0.24),          // torso
        P(UNIT_CYL, skin, 0, 1.17, -0.03, 0, 0, 0, 0.07, 0.12, 0.07),             // cuello
        P(UNIT_SPH, skin, 0, 1.32, -0.06, 0, 0, 0, 0.13, 0.15, 0.14),             // cabeza
        P(UNIT_SPH, hair, 0, 1.38, -0.03, 0, 0, 0, 0.14, 0.11, 0.145)             // pelo
    ];
    if (cop) parts.push(P(UNIT_CYL, 0x14181f, 0, 1.45, -0.05, 0, 0, 0, 0.15, 0.06, 0.15));   // gorra
    for (const sx of [-1, 1]) {
        // brazo hacia el volante
        const sh = v3(sx * 0.2, 1.08, -0.02), el = v3(sx * 0.27, 0.98, -0.25), ha = v3(sx * 0.17, 1.02, -0.48);
        for (const [a, b, r, c] of [[sh, el, 0.055, shirt], [el, ha, 0.045, skin]]) {
            const d = b.clone().sub(a), len = d.length();
            const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
            const e = new THREE.Euler().setFromQuaternion(q);
            const m = a.clone().lerp(b, 0.5);
            parts.push(P(UNIT_CYL, c, m.x, m.y, m.z, e.x, e.y, e.z, r, len, r));
        }
        parts.push(P(UNIT_SPH, skin, sx * 0.17, 1.02, -0.5, 0, 0, 0, 0.045, 0.045, 0.045));
    }
    g = mergeParts(parts);
    driverGeos.set(key, g);
    return g;
}
function addDriver(c, cop) {
    if (c.driverMesh) return;
    const seat = carSeatList(c.model)[0];
    if (!seat) return;
    const m = new THREE.Mesh(driverGeo(Math.abs(Math.round(c.x * 3 + c.z * 7)), cop), vcMat);
    m.position.set(seat[0], seat[2], seat[1]);
    m.castShadow = true;
    c.mesh.add(m);
    c.driverMesh = m;
}
function removeDriver(c) {
    if (!c.driverMesh) return;
    c.mesh.remove(c.driverMesh);
    c.driverMesh = null;
}

function handsOnWheel(h, steer) {
    const B = h.bones, st = THREE.MathUtils.clamp(steer, -1, 1);
    addRot(B.upL, 1.05 - st * 0.15, 0, 0.15 + st * 0.12);
    addRot(B.upR, 1.05 + st * 0.15, 0, -0.15 + st * 0.12);
    addRot(B.foL, 0.55, 0, 0);
    addRot(B.foR, 0.55, 0, 0);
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
        box = el("div", "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,94vw);max-height:88vh;overflow:auto;background:#170a26;border-left:8px solid #ff5c8a;box-shadow:14px 14px 0 rgba(53,224,208,.9);padding:22px;z-index:2000;color:#fff1de;font-family:'DM Sans',Arial,Helvetica,sans-serif;", document.body);
        box.id = "custom-panel";
    }
    const render = () => {
        box.innerHTML = "";
        el("div", "font-family:Anton,Impact,sans-serif;font-size:36px;color:#fff1de;", box, "Tu personaje");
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
        name: "El Gran Golpe al Banco Central", cost: 25000, payout: "$90,000 – $160,000",
        desc: "Tu contacto distrae a la policía 5 minutos. Controla a los rehenes para que nadie llame, roba la tarjeta del gerente, abre la reja y perfora la bóveda con el taladro. (La carga explosiva también sirve, pero avisa a la policía.)",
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
    v.gateOpen = false;
    if (v.gateCol) v.gateCol.forEach((c) => { c.on = true; });
    if (v.gate) v.gate.position.x = 0;
    if (v.drill) { scene.remove(v.drill.mesh); v.drill = null; }
    inv.bankCard = 0;
    if (v.card) v.card.visible = true;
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

// Apuntarle a la gente del banco: se agacha, pone las manos en la cabeza y ya no se atreve a llamar
function subdueHostages(s) {
    camera.getWorldDirection(_aim);
    const cp = camera.position;
    for (const n of s.staff) {
        if (!n.alive || n.subdued) continue;
        const p = n.group.position;
        const dx = p.x - cp.x, dy = p.y + 1.3 - cp.y, dz = p.z - cp.z, d = Math.hypot(dx, dy, dz);
        if (d > 22) continue;
        const dot = (dx * _aim.x + dy * _aim.y + dz * _aim.z) / d;
        if (d < 3.2 || (dot > 0.975 && segmentClear(cp, _ct.set(p.x, p.y + 1.3, p.z)))) {
            n.subdued = true;
            n.callT = 0;
            n.noCallUntil = Infinity;
            n.handsT = 0;
            n.act = null;
            if (n.icon) { scene.remove(n.icon); n.icon = null; }
            if (n.phone) n.phone.visible = false;
            const left = s.staff.filter((o) => o.alive && !o.subdued).length;
            toast(left ? "🙇 Se agachó: no va a llamar · faltan " + left : "🙇 Todos los rehenes están controlados", 1.8);
            tone(500, 0.06, 0.04, "triangle");
        }
    }
}
const bankHostagesLeft = () => bankShop ? bankShop.staff.filter((o) => o.alive && !o.subdued).length : 0;

function bankFinale() {
    const distractLeft = () => Math.max(0, Math.ceil(heist.distractUntil - elapsed));
    const tag = () => heist.loud ? " · 🚨 La policía ya viene" : heist.distractUntil > elapsed ? " · 🚓 Distracción: " + distractLeft() + " s" : " · ⚠ Se acabó la distracción";
    return {
        title: HEISTS.bank.name,
        steps: [
            {
                start: (m) => {
                    resetVault();
                    for (const n of bankShop.staff) n.subdued = false;
                    inv.drill = 1;
                    if (heist.recon) for (const g of bankShop.guards) g.marked = true;
                    if (heist.car) spawnGetaway(m, -25, -5.4, Math.PI / 2);
                    toast("🧰 La banda te dio un taladro para la bóveda", 4);
                    setObj(m, "Ve al Banco Central", v3(-40, 0, -14));
                },
                update: (m) => near(m.target, 10)
            },
            {
                start: (m) => {
                    heist.distractUntil = elapsed + 300;
                    toast("📞 Tu contacto armó un choque en el puerto: la policía estará ocupada 5 minutos", 5);
                    setObj(m, "", v3(-40, 0, -38));
                },
                update: (m) => {
                    const left = bankHostagesLeft();
                    m.text = "Entra y apúntale a la gente para que se agache (faltan " + left + "). Cuidado con los guardias" + tag();
                    return left === 0 || bankVault.open || bankVault.gateOpen;
                }
            },
            {
                start: (m) => setObj(m, "", v3(-50, 0, -46), F2_Y),
                update: (m) => { m.text = "Sube al segundo piso y toma la tarjeta del gerente" + tag(); return !!inv.bankCard || bankVault.gateOpen || bankVault.open; }
            },
            {
                start: (m) => setObj(m, "", v3(-40, 0, -42.6), BASE_Y),
                update: (m) => { m.text = "Baja al sótano y abre la reja con la tarjeta (E)" + tag(); return bankVault.gateOpen || bankVault.open; }
            },
            {
                start: (m) => setObj(m, "", v3(-40, 0, -45.2), BASE_Y),
                update: (m) => {
                    const dr = bankVault.drill;
                    m.text = (dr ? (dr.jam ? "¡El taladro se atoró! Arréglalo (E)" : "Taladrando la bóveda… " + Math.floor(dr.p * 100) + "%") : "Pon el taladro en la bóveda (E)") + tag();
                    return bankVault.open;
                }
            },
            {
                start: (m) => setObj(m, "", v3(-40, 0, -51), BASE_Y),
                update: (m) => { m.text = "Toma el botín: llena la bolsa con al menos 2 montones" + tag(); return bankVault.piles.filter((p) => p.taken).length >= 2; }
            },
            {
                start: (m) => setObj(m, m.data.getaway ? "Escapa en tu auto" : "Escapa", m.data.getaway || null),
                update: (m) => {
                    if (m.data.getaway && vehicle !== m.data.getaway && cars.includes(m.data.getaway)) m.target = { x: m.data.getaway.x, z: m.data.getaway.z };
                    else m.target = null;
                    const far = Math.hypot(player.position.x + 40, player.position.z + 40) > 120;
                    m.text = wanted > 0 ? "Escapa y pierde a la policía" : (far ? "¡Te fuiste sin que nadie te viera!" : "Aléjate del banco sin que te vean");
                    return wanted === 0 && far;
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
                const first = !netOn;
                netOn = true;
                roomCode = res.code;
                myId = res.id;
                if (res.crew) crew = res.crew;
                if (first) netJoined(res); else { hostId = res.host || hostId; if (res.world) for (const k in res.world) applyWS(k, res.world[k]); }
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
        socket.on("snap", (d) => netSnap(d));
        socket.on("ws", (e) => applyWS(e.k, e.v));
        socket.on("host", (id) => { if (id && id !== hostId) { hostId = id; if (id === myId) for (const c of traffic) delete c.netS; } });
        socket.on("event", (e) => handleNetEvent(e));
        socket.on("joined", (p) => { toast("👋 " + p.name + " se unió a la banda", 3); phoneMsg("Sala " + roomCode, p.name + " entró a la sala."); });
        socket.on("left", (p) => {
            toast(p.name + " salió de la sala", 3);
            removeRemote(p.id);
            removeHeliPuppet(p.id);
            for (const [k, o] of [...puppets]) if (o.owner === p.id) { puppets.delete(k); if (o.group) removeNpc(o); else if (o !== vehicle) removeCar(o); }
            phoneMsg("Sala " + roomCode, p.name + " salió de la sala.");
        });
        socket.on("outfit", (p) => { const r = remotes.get(p.id); if (r) { removeRemote(p.id); } });
        socket.on("chat", (m) => { const mine = m.id === myId; if (!mine) toast("💬 " + m.name + ": " + m.text, 4); phoneMsg(m.name, m.text, mine); });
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
    if (s.lim) { r.h.root.visible = false; if (r.car) { scene.remove(r.car); r.car = null; r.carKey = ""; } r.init = false; return; }   // está en el otro lado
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
        if (s.ride.id === myId && vehicle) { seatRemote(r, vehicle.x, vehicle.z, vehicle.heading, s.ride.seat, vehicle.model); return; }
        const d = remotes.get(s.ride.id);
        if (d && d.car) { seatRemote(r, d.car.position.x, d.car.position.z, d.car.rotation.y, s.ride.seat, d.car.userData.model); return; }
        r.h.root.visible = false;
        return;
    }
    if (s.veh) {
        const key = s.veh.k + "|" + s.veh.c + "|" + (s.veh.m || "");
        if (r.carKey !== key) {
            if (r.car) scene.remove(r.car);
            r.car = buildCar(s.veh.c, s.veh.k, 0, s.veh.m);
            scene.add(r.car);
            r.carKey = key;
        }
        r.car.position.set(r.x, 0, r.z);
        r.car.rotation.y += wrapAngle(s.veh.h - r.car.rotation.y) * k;
        // el conductor va sentado al volante
        const hh = r.car.rotation.y;
        const sw = seatWorld(r.x, r.z, hh, r.car.userData.model, 0);
        r.h.root.visible = true;
        r.h.root.position.set(sw.x, sw.y, sw.z);
        r.h.root.rotation.set(0, hh, 0);
        poseHuman(r.h, { sit: 1, aim: r.gun.visible ? 1 : 0, twoHand: true, t: elapsed });
        if (!r.gun.visible) handsOnWheel(r.h, 0);
        r.tag.visible = true;
        return;
    }
    if (r.car) { scene.remove(r.car); r.car = null; r.carKey = ""; }
    r.h.root.visible = true;
    r.tag.visible = true;
    r.h.root.position.set(r.x, r.y, r.z);
    r.h.root.rotation.set(s.dead ? Math.PI / 2 : 0, r.yaw, 0);
    r.move += ((speed > 0.6 ? 1 : 0) - r.move) * Math.min(1, dt * 8);
    r.aim += (((s.eq && s.eq !== "grenade") || s.pu ? 1 : 0) - r.aim) * Math.min(1, dt * (s.pu ? 20 : 8));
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
            eq: equipped, dead, pu: punchT > 0 ? 1 : 0,
            veh: vehicle ? { k: vehicle.kind, c: vehicle.color, h: +vehicle.heading.toFixed(3), m: vehicle.model || undefined } : null,
            ride: ride ? { id: ride.id, seat: ride.seat } : null,
            money: Math.round(cash + bank), w: wanted, emp: Math.round(empireValue())
        });
    }
    for (const r of remotes.values()) updateRemote(r, dt);
    netWorldUpdate(dt);
}

function handleNetEvent(e) {
    const pp = player.position;
    if (e.type === "shot" && e.a) {
        const d = Math.hypot(e.a[0] - pp.x, e.a[2] - pp.z);
        gunSound(e.s ? "silenced" : (e.k || "pistol"), v3(e.a[0], e.a[1], e.a[2]), 1);
        const r = remotes.get(e.from);
        const gp = r ? v3(r.x - Math.sin(r.yaw) * 0.6, r.y + 1.45, r.z - Math.cos(r.yaw) * 0.6) : v3(e.a[0], e.a[1] - 0.25, e.a[2]);
        if (d < 150 && !e.s) npcMuzzle(gp);
        if (e.b && d < 220) addTracer(gp, v3(e.b[0], e.b[1], e.b[2]), 0xfff2a0);
        gunfireAt(v3(e.a[0], 0, e.a[2]), e.s ? 9 : 0);
    } else if (e.type === "npcHit") { onNpcHit(e);
    } else if (e.type === "npcRun") { onNpcRun(e);
    } else if (e.type === "npcPunch") { onNpcPunch(e);
    } else if (e.type === "npcDied") { onNpcDied(e);
    } else if (e.type === "carHit") { const c = ownedCar(e.id); if (c) damageCar(c, e.a);
    } else if (e.type === "carTake") { const c = ownedCar(e.id); if (c && c !== vehicle) { c.nid = 0; removeCar(c); }
    } else if (e.type === "tgone") {
        const c = trafficById.get(e.tid);
        if (c) { trafficById.delete(e.tid); if (c !== vehicle) removeCar(c); }
    } else if (e.type === "lshot" && e.f) {
        const f = v3(e.f[0], e.f[1], e.f[2]);
        npcMuzzle(f);
        addTracer(f, v3(e.t[0], e.t[1], e.t[2]), 0xffb07a, 320);
        gunSound(e.h ? "rifle" : "cop", f, 0.9);
    } else if (e.type === "horror") { toast("😱 " + (e.fromName || "Alguien") + " mató a demasiada gente…", 3); startHorror(false, e.ep);
    } else if (e.type === "limboCaught") { if (limbo) limboCaught();
    } else if (e.type === "pvp") { onPvpHit(e);
    } else if (e.type === "pvpKill") {
        if (e.by === myId) { hitMarker(true); toast("💀 Derribaste a " + (e.fromName || "un jugador"), 3); }
        else toast("💀 " + (e.fromName || "Alguien") + " cayó", 2.5);
    } else if (e.type === "bankGate" && bankVault && !bankVault.gateOpen) {
        bankVault.gateOpen = true; bankVault.gateCol.forEach((c) => { c.on = false; }); bankVault.gateLed.material = basic(0x20ff60);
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
    } else if (e.type === "punch") {
        onPunched(e);
    } else if (e.type === "reparto") {
        onTeamShare(e);
    } else if (e.type === "boom" && e.p) {
        // la explosión de otro jugador: se ve, se oye y lastima igual que una tuya
        const d = Math.hypot(e.p[0] - pp.x, e.p[2] - pp.z);
        if (d < 600) explode(v3(e.p[0], e.p[1], e.p[2]), e.R || 9, !!e.big, true, e.from);
    }
}

// =====================================================================
// MUNDO COMPARTIDO: que todos los de la sala vean lo mismo y al mismo tiempo
// - Cada jugador "es dueño" de lo que aparece cerca de él (peatones, policías,
//   autos, helicóptero) y manda 10 veces por segundo dónde están y qué hacen.
//   Los demás los ven como copias que solo se mueven ("títeres").
// - Si le disparas o atropellas a algo que no es tuyo, se le avisa a su dueño.
// - El anfitrión de la sala mueve el tráfico para todos.
// - Puertas, tiendas, vitrinas, cajas fuertes, casas y la bóveda se guardan en
//   el servidor: quien entra tarde ve el mundo como está.
// =====================================================================
let hostId = "", clockOff = 0, worldBuilding = false, worldNpcSeq = 0, worldCarSeq = 0, netSeq = 0, makingPuppet = false;
const isHost = () => !netOn || hostId === myId;
const netNow = () => Date.now() + clockOff;
const puppets = new Map();       // "dueño:id" -> npc o auto de otro jugador
const heliPuppets = new Map();   // dueño -> helicóptero de otro jugador
const netGone = [], netGoneCars = [];
const syncObjs = new Map();      // estado del mundo: clave -> { get, set, last, pos }
let snapT = 0, syncPollT = 0;

function netTo(to, type, data) {
    if (netOn && socket && to) socket.emit("event", Object.assign({ type, to }, data || {}));
}
function netWS(k, v) { if (netOn && socket) socket.emit("ws", { k, v }); }

// ---------- estado del mundo ----------
function regSync(key, pos, get, set) { syncObjs.set(key, { get, set, pos, last: undefined }); }
function syncBaseline() { for (const o of syncObjs.values()) o.last = JSON.stringify(o.get()); }
function applyWS(k, v) {
    if (k[0] === "L") { (window.__worldLimbo = window.__worldLimbo || {})[k] = v; limboWS(k, v); return; }
    const o = syncObjs.get(k);
    if (!o || v === null || v === undefined) return;
    try { o.set(v); } catch (e) { /* ignorar */ }
    o.last = JSON.stringify(o.get());
}
function pollSync(dt) {
    syncPollT -= dt;
    if (syncPollT > 0) return;
    syncPollT = 0.25;
    const pp = player.position;
    for (const [k, o] of syncObjs) {
        if (o.pos && (Math.abs(o.pos.x - pp.x) > 140 || Math.abs(o.pos.z - pp.z) > 140) && o.last !== undefined) continue;
        const s = JSON.stringify(o.get());
        if (o.last === undefined) { o.last = s; continue; }
        if (s !== o.last) { o.last = s; netWS(k, JSON.parse(s)); }
    }
}
const serverTime = (localT) => localT ? Math.round(netNow() + (localT - elapsed) * 1000) : 0;
const localTime = (srvT) => srvT ? elapsed + (srvT - netNow()) / 1000 : 0;

function registerSyncObjects() {
    stealthDoors.forEach((d, i) => {
        const p = new THREE.Vector3();
        d.piv.getWorldPosition(p);
        regSync("d" + i, p, () => d.open ? 1 : 0, (v) => {
            if (!!v === d.open) return;
            d.set(!!v);
            if (Math.hypot(p.x - player.position.x, p.z - player.position.z) < 25) doorSound(d.open);
        });
    });
    shops.forEach((s, i) => {
        if (!s.cfg) return;
        regSync("s" + i, v3(s.x, 0, s.z), () => [
            Math.round(s.left), Math.round(s.counterCash || 0), s.alarmed ? 1 : 0, s.alarmPanel && s.alarmPanel.off ? 1 : 0,
            s.cams && s.cams.erased ? 1 : 0, s.safe ? (s.safe.taken ? 2 : s.safe.open ? 1 : 0) : 0,
            s.safe ? Math.round(s.safe.take * 10) : 0, s.resetAt ? Math.round(serverTime(s.resetAt) / 1000) : 0
        ], (v) => {
            const wasAlarm = s.alarmed;
            if (v[7] === 0 && s.resetAt && !v[2]) {
                // otro jugador ya vio que la tienda volvió a abrir
                s.resetAt = 0; s.alarmed = false; s.called = false; s.teamBonus = false;
                resetStealth(s);
            }
            s.left = v[0];
            s.counterCash = v[1];
            showCounterCash(s);
            s.alarmed = !!v[2];
            if (v[7]) s.resetAt = localTime(v[7] * 1000);
            if (s.alarmPanel && !!v[3] !== s.alarmPanel.off) {
                s.alarmPanel.off = !!v[3];
                s.alarmPanel.led.material = basic(s.alarmPanel.off ? 0x20e060 : 0xff2020);
            }
            if (s.cams && !!v[4] !== s.cams.erased) {
                s.cams.erased = !!v[4];
                s.cams.scr.material.map = s.cams.erased ? s.cams.erasedTex : s.cams.scrTex;
                s.cams.scr.material.needsUpdate = true;
            }
            if (s.safe) {
                const S = s.safe;
                S.open = v[5] >= 1;
                S.taken = v[5] === 2;
                S.take = v[6] / 10;
                S.known = S.known || S.open;
                const left = S.taken ? 0 : Math.ceil((1 - S.take) * S.stacks.length);
                S.stacks.forEach((m, j) => { m.visible = j < left; });
            }
            if (!wasAlarm && s.alarmed) {
                const d = Math.hypot(s.x - player.position.x, s.z - player.position.z);
                if (d < 60) alarmSound();
            }
        });
    });
    glassCases.forEach((gc, i) => {
        regSync("g" + i, gc.pos, () => gc.looted ? 2 : gc.broken ? 1 : 0, (v) => {
            if (v >= 1 && !gc.broken) breakGlass(gc, true);
            if (v === 2 && !gc.looted) { gc.looted = true; gc.gems.forEach((m) => { m.visible = false; }); }
            if (v === 0 && gc.broken) {
                gc.broken = gc.looted = false; gc.progress = 0; gc.glass.visible = true;
                gc.gems.forEach((m) => { m.visible = true; }); gc.col.shootY = 1.4;
            }
        });
    });
    if (bankVault) {
        regSync("v", v3(-40, 0, -40), () => bankVault.open ? 1 : 0, (v) => {
            if (v && !bankVault.open) { bankVault.open = true; bankVault.doorCol.on = false; }
        });
        (bankVault.piles || []).forEach((pile, i) => {
            regSync("vp" + i, v3(-40, 0, -40), () => pile.taken ? 1 : 0, (v) => {
                if (v && !pile.taken) { pile.taken = true; pile.meshes.forEach((m) => { m.visible = false; }); }
            });
        });
    }
    houseLoot.forEach((H, i) => {
        regSync("h" + i, H.pos || null, () => [H.locked ? 1 : 0, H.loot.map((it) => it.taken ? 1 : 0).join("")], (v) => {
            H.locked = !!v[0];
            const bits = String(v[1] || "");
            H.loot.forEach((it, j) => {
                const t = bits[j] === "1";
                if (t && !it.taken) { it.taken = true; it.p = 1; if (it.hideMeshes) it.hideMeshes(); }
                else if (!t && it.taken && it.reset) it.reset();
            });
        });
    });
    // personas fijas del mundo (cajeros, guardias, pandilleros, vendedores…): si muere en un juego, muere en todos
    for (const n of npcs) {
        if (n.wid === undefined) continue;
        regSync("n" + n.wid, n.group.position, () => n.alive ? 1 : [0, n.lastHow || "collapse"], (v) => {
            if (v === 1 || !n.alive) return;
            killNpc(n, false, { type: v[1] || "collapse", net: true });
        });
    }
    // autos estacionados: si alguien se lo lleva o lo vuela, desaparece/queda quemado para todos
    for (const c of cars) {
        if (c.wid === undefined || c.tid !== undefined) continue;
        regSync("c" + c.wid, v3(c.x, 0, c.z), () => c.taken ? 0 : c.wreck ? 2 : 1, (v) => {
            if (v === 0 && !c.taken && c !== vehicle) { c.taken = true; removeCar(c); }
            else if (v === 2 && !c.wreck && c !== vehicle) carWreckVisual(c);
        });
    }
}

// Auto quemado sin explosión (la explosión ya la mandó quien la causó)
function carWreckVisual(c) {
    if (c.wreck) return;
    c.wreck = true; c.burnT = 0; c.speed = 0; c.mode = "wreck";
    if (!burntMat) burntMat = new THREE.MeshStandardMaterial({ color: 0x1d1b1a, roughness: 0.95, metalness: 0.2 });
    removeDriver(c);
    c.mesh.traverse((m) => { if (m.isMesh && m.material !== burntMat) m.material = burntMat; });
    c.siren = null;
    for (const list of [traffic, policeCars]) { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); }
    setCarMoving(c, false);
    c.wreckT = 0;
}

// ---------- títeres: lo que mueve otro jugador ----------
const q9 = (v) => Math.max(0, Math.min(9, Math.round(v * 9)));
const DEATH_CODES = Object.keys(DEATHS);

function ownedNpc(id) { for (const n of npcs) if (n.nid === id && !n.puppet) return n; return null; }
function ownedCar(id) { for (const c of cars) if (c.nid === id && !c.puppet) return c; return null; }

function remoteNear(x, z, R) {
    for (const r of remotes.values()) if (Math.abs(r.x - x) < R && Math.abs(r.z - z) < R) return true;
    return false;
}

function netSendSnap(dt) {
    snapT -= dt;
    if (snapT > 0 || !remotes.size) return;
    snapT = 0.1;
    const d = { n: [], ns: [], c: [], cs: [] };
    for (const n of npcs) {
        if (n.puppet || n.wid !== undefined || n.removed || !n.nid) continue;
        const p = n.group.position;
        if (!remoteNear(p.x, p.z, 260)) continue;
        const fl = (n.run || n.fleeT > 0 ? 1 : 0) | (n.phone && n.phone.visible ? 2 : 0) | (n.gun && n.gun.visible ? 4 : 0) | (n.reloadT > 0 ? 8 : 0) | (n.group.visible ? 16 : 0);
        d.n.push([n.nid, Math.round(p.x * 10), Math.round(p.z * 10), Math.round(p.y * 100), Math.round(n.group.rotation.y * 100),
            q9(n.moveAmt), q9(n.armUp), q9(n.armFwd), q9(n.crouch), q9(n.callAmt), fl,
            n.alive ? 0 : 1 + Math.max(0, DEATH_CODES.indexOf(n.lastHow || "collapse")), n.rag ? 1 : 0]);
        if (!n.netSent || elapsed - n.netSent > 3) {
            n.netSent = elapsed;
            d.ns.push([n.nid, n.kind, n.outfit || null, n.shield ? 1 : 0]);
        }
    }
    for (const c of cars) {
        if (c.puppet || c === vehicle || c.tid !== undefined || (c.wid !== undefined && !c.taken) || !c.nid) continue;
        if (!remoteNear(c.x, c.z, 300)) continue;
        d.c.push([c.nid, Math.round(c.x * 10), Math.round(c.z * 10), Math.round(c.heading * 100), Math.round((c.speed || 0) * 10),
            (c.siren ? 1 : 0) | (c.wreck ? 2 : 0) | (c.burnT > 0 ? 4 : 0) | (c.driverMesh ? 8 : 0)]);
        if (!c.netSent || elapsed - c.netSent > 3) {
            c.netSent = elapsed;
            d.cs.push([c.nid, c.kind, c.color, c.model || null]);
        }
    }
    if (heli && remoteNear(heli.x, heli.z, 400)) {
        d.h = [Math.round(heli.x * 10), Math.round(heli.y * 10), Math.round(heli.z * 10), Math.round((heli.ry || 0) * 100),
            Math.round(heli.g.rotation.x * 100), Math.round(heli.g.rotation.z * 100), Math.round((heli.sx || heli.x) * 10), Math.round((heli.sz || heli.z) * 10),
            (heli.sees ? 1 : 0) | (heli.falling ? 2 : 0)];
    }
    if (isHost()) {
        d.t = [];
        for (const c of traffic) if (c.tid !== undefined) d.t.push([c.tid, Math.round((c.axis === "x" ? c.x : c.z) * 10), Math.round(c.speed * 10)]);
    }
    if (netGone.length) d.g = netGone.splice(0);
    if (netGoneCars.length) d.gc = netGoneCars.splice(0);
    socket.volatile.emit("snap", d);
}

function netSnap(d) {
    const from = d.from;
    if (!from) return;
    if (d.ns) for (const s of d.ns) {
        const key = from + ":" + s[0];
        if (puppets.has(key)) continue;
        const st = (d.n || []).find((r) => r[0] === s[0]);
        if (!st) continue;
        makingPuppet = true;
        let n = null;
        try { n = createNpc({ kind: s[1], x: st[1] / 10, z: st[2] / 10, yaw: st[4] / 100, outfit: s[2] || undefined }); }
        finally { makingPuppet = false; }
        n.puppet = key; n.owner = from; n.nid = s[0]; n.netT = elapsed;
        n.hp = 9999;
        if (s[3] && !n.shield) {
            n.shield = new THREE.Mesh(npcGeos().shield, vcMat);
            n.shield.position.set(-0.05, 1.25, -0.42);
            n.group.add(n.shield);
        }
        puppets.set(key, n);
    }
    if (d.n) for (const r of d.n) {
        const n = puppets.get(from + ":" + r[0]);
        if (!n || n.removed) continue;
        n.net = r; n.netT = elapsed;
    }
    if (d.cs) for (const s of d.cs) {
        const key = from + ":" + s[0];
        if (puppets.has(key)) continue;
        const st = (d.c || []).find((r) => r[0] === s[0]);
        if (!st) continue;
        makingPuppet = true;
        let c = null;
        try { c = makeCar(st[1] / 10, st[2] / 10, st[3] / 100, s[2], s[1], s[3] || undefined); }
        finally { makingPuppet = false; }
        c.puppet = key; c.owner = from; c.nid = s[0]; c.netT = elapsed; c.mode = "puppet";
        c.tx = c.x; c.tz = c.z; c.th = c.heading; c.tv = 0;
        if (s[1] === "police" || s[1] === "swat" || s[1] === "fbi") setCarMoving(c, true);
        puppets.set(key, c);
    }
    if (d.c) for (const r of d.c) {
        const c = puppets.get(from + ":" + r[0]);
        if (!c) continue;
        c.tx = r[1] / 10; c.tz = r[2] / 10; c.th = r[3] / 100; c.tv = r[4] / 10; c.netFl = r[5]; c.netT = elapsed;
        if ((r[5] & 2) && !c.wreck) carWreckVisual(c);
        if ((r[5] & 8) && !c.driverMesh && !c.wreck) addDriver(c, c.kind === "police" || c.kind === "swat" || c.kind === "fbi");
        else if (!(r[5] & 8) && c.driverMesh) removeDriver(c);
    }
    if (d.g) for (const id of d.g) { const n = puppets.get(from + ":" + id); if (n) { puppets.delete(from + ":" + id); if (n.alive) removeNpc(n); else n.netGoneAt = elapsed; } }
    if (d.gc) for (const id of d.gc) { const c = puppets.get(from + ":" + id); if (c) { puppets.delete(from + ":" + id); if (c !== vehicle) removeCar(c); } }
    if (d.h) netHeliPuppet(from, d.h);
    else if (heliPuppets.has(from)) { const hp = heliPuppets.get(from); if (elapsed - hp.netT > 2) removeHeliPuppet(from); }
    if (d.t && from === hostId && !isHost()) netTrafficSnap(d.t);
}

// peatón o policía de otro jugador: se desliza hacia donde dice su dueño
function updateNpcPuppet(n, dt, dist) {
    const r = n.net, g = n.group, p = g.position;
    if (elapsed - n.netT > 3) { puppets.delete(n.puppet); removeNpc(n); return; }
    if (!r) { g.visible = false; return; }
    const tx = r[1] / 10, tz = r[2] / 10, ty = r[3] / 100;
    if (!n.netInit || Math.hypot(tx - p.x, tz - p.z) > 12) { p.set(tx, ty, tz); g.rotation.y = r[4] / 100; n.netInit = true; }
    const k = Math.min(1, dt * 9);
    const ox = p.x, oz = p.z;
    p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (ty - p.y) * k;
    g.rotation.y += wrapAngle(r[4] / 100 - g.rotation.y) * k;
    g.visible = !!(r[10] & 16) && dist < 170;
    const sp = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001);
    if (r[11]) {
        // su dueño dice que murió: misma animación de muerte
        const how = DEATH_CODES[r[11] - 1] || "collapse";
        killNpc(n, false, { type: r[12] ? "collapse" : how, net: true });
        if (r[12]) startRagdoll(n, rnd(-2, 2), 2, rnd(-2, 2), 0.8);
        return;
    }
    n.moveAmt = r[5] / 9; n.armUp = r[6] / 9; n.armFwd = r[7] / 9; n.crouch = r[8] / 9; n.callAmt = r[9] / 9;
    const run = !!(r[10] & 1);
    if (n.phone) n.phone.visible = !!(r[10] & 2);
    if (n.gun) n.gun.visible = !!(r[10] & 4);
    n.phase += dt * (n.moveAmt > 0.3 ? (run || sp > 4.5 ? 11 : 6.5) : 0);
    if (dist < 90) {
        poseHuman(n.h, {
            phase: n.phase, move: n.moveAmt, run, up: n.armUp, aim: n.armFwd, twoHand: n.kind !== "guard" && !n.shield,
            call: n.callAmt, crouch: n.crouch, look: 0, t: elapsed, reload: !!(r[10] & 8), give: -1
        });
        if (n.hitR || n.hitPush) npcHitPose(n, dt);
    }
}

// auto de otro jugador: se mueve suave y predice un poco con su velocidad
function updateCarPuppets(dt) {
    for (const c of cars) {
        if (!c.puppet || c === vehicle) continue;
        if (elapsed - c.netT > 3) { puppets.delete(c.puppet); removeCar(c); continue; }
        if (c.wreck) continue;
        const fx = -Math.sin(c.th), fz = -Math.cos(c.th);
        c.tx += fx * c.tv * dt; c.tz += fz * c.tv * dt;
        const k = Math.min(1, dt * 8);
        if (Math.hypot(c.tx - c.x, c.tz - c.z) > 15) { c.x = c.tx; c.z = c.tz; c.heading = c.th; }
        c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k;
        c.heading += wrapAngle(c.th - c.heading) * k;
        c.speed = c.tv;
        placeCar(c);
        if (c.siren && (c.netFl & 1)) {
            const on = Math.floor(elapsed * 6) % 2 === 0;
            c.siren[0].color.setHex(on ? 0xff2020 : 0x440000);
            c.siren[1].color.setHex(on ? 0x002244 : 0x2080ff);
        }
    }
}

// helicóptero de la policía de otro jugador
function netHeliPuppet(from, h) {
    let hp = heliPuppets.get(from);
    if (!hp) {
        const keep = heli, cd = heliCooldown;
        heli = null;
        spawnHeli(true);
        hp = heli;
        heli = keep; heliCooldown = cd;
        heliExtras(hp);
        heliPuppets.set(from, hp);
    }
    hp.netT = elapsed;
    hp.tx = h[0] / 10; hp.ty = h[1] / 10; hp.tz = h[2] / 10; hp.try = h[3] / 100; hp.trx = h[4] / 100; hp.trz = h[5] / 100;
    hp.tsx = h[6] / 10; hp.tsz = h[7] / 10; hp.sees = !!(h[8] & 1); hp.falling = !!(h[8] & 2);
}
function removeHeliPuppet(from) {
    const hp = heliPuppets.get(from);
    if (!hp) return;
    scene.remove(hp.g);
    if (hp.spot) scene.remove(hp.spot);
    heliPuppets.delete(from);
}
function updateHeliPuppets(dt) {
    for (const [from, h] of heliPuppets) {
        if (elapsed - h.netT > 2.5 || !remotes.has(from)) { removeHeliPuppet(from); continue; }
        const k = Math.min(1, dt * 6);
        h.x += (h.tx - h.x) * k; h.y += (h.ty - h.y) * k; h.z += (h.tz - h.z) * k;
        h.ry += wrapAngle(h.try - h.ry) * k;
        h.g.position.set(h.x, h.y, h.z);
        h.g.rotation.set(h.trx, h.ry, h.trz);
        h.rotor.rotation.y += dt * 28;
        h.tail.rotation.x += dt * 40;
        h.sx += (h.tsx - h.sx) * k; h.sz += (h.tsz - h.sz) * k;
        const sy = floorHeight(h.sx, h.sz, 3);
        h.cone.lookAt(h.sx, sy, h.sz);
        h.cone.rotateX(-Math.PI / 2);
        const len = Math.hypot(h.sx - h.x, sy - h.y, h.sz - h.z);
        h.cone.scale.set(1.2, len / 40, 1.2);
        const night = DAY.night || 0;
        h.cone.material.opacity = (h.sees ? 0.14 : 0.08) * (0.4 + 0.6 * night);
        h.spot.position.set(h.sx, sy + 0.06, h.sz);
        h.spot.material.opacity = 0.85 * (0.25 + 0.75 * night);
        h.blink.visible = (elapsed % 1) < 0.15;
        h.soundT = (h.soundT || 0) - dt;
        if (h.soundT <= 0) {
            h.soundT = 0.085;
            const d3 = Math.hypot(h.x - camera.position.x, h.y - camera.position.y, h.z - camera.position.z);
            const v = 0.2 * Math.max(0, 1 - d3 / 260);
            if (v > 0.003) noiseBurst(0.07, v, 260);
        }
    }
}

// tráfico que mueve el anfitrión
function netTrafficSnap(list) {
    const seen = new Set();
    for (const [tid, s, sp] of list) {
        seen.add(tid);
        const c = trafficById.get(tid);
        if (!c || !traffic.includes(c)) continue;
        c.netS = s / 10; c.netV = sp / 10; c.netT = elapsed;
    }
    // los que ya no están (alguien se los llevó o se quemaron)
    for (const c of traffic.slice()) if (c.tid !== undefined && !seen.has(c.tid) && c !== vehicle) { removeCar(c); }
}
function updateTrafficClient(dt) {
    updateTrafficLights(dt);
    for (const c of traffic) {
        if (c.netS === undefined) { placeCar(c); continue; }
        c.netS += (c.axis === "x" ? 1 : 1) * c.dir * c.netV * dt;
        const cur = c.axis === "x" ? c.x : c.z;
        let diff = c.netS - cur;
        if (Math.abs(diff) > 30) { if (c.axis === "x") c.x = c.netS; else c.z = c.netS; diff = 0; }
        const nv = cur + diff * Math.min(1, dt * 5);
        if (c.axis === "x") c.x = nv; else c.z = nv;
        c.speed = c.netV;
        placeCar(c);
    }
}
const trafficById = new Map();

// ---------- golpes a cosas de otros jugadores ----------
// tú le pegas a algo que no es tuyo: se le avisa a su dueño
function hitPuppet(n, info) {
    netTo(n.owner, "npcHit", Object.assign({ id: n.nid }, info));
    n.netHitAt = elapsed;
}
// el dueño recibe el golpe y lo aplica como si fuera suyo
function onNpcHit(e) {
    const n = ownedNpc(e.id);
    if (!n || !n.alive) return;
    const dir = v3(e.d[0], e.d[1], e.d[2]);
    const pt = v3(e.p[0], e.p[1], e.p[2]);
    applyNpcHit(n, { dmg: e.dmg, part: e.part, zone: e.zone, dir, point: pt, blast: e.blast, bp: e.bp, bu: e.bu, react: e.react, weapon: e.w }, e.from);
}
function onNpcRun(e) {
    const n = ownedNpc(e.id);
    if (!n || !n.alive) return;
    killNpc(n, false);
    startRagdoll(n, e.v[0], e.v[1], e.v[2], e.v[3]);
    netTo(e.from, "npcDied", { kind: n.kind, x: n.group.position.x, z: n.group.position.z });
}
function onNpcPunch(e) {
    const n = ownedNpc(e.id);
    if (!n || !n.alive) return;
    n.hp -= 34;
    if (n.hp <= 0) {
        killNpc(n, false);
        startRagdoll(n, e.fx * 4.5, 2.2, e.fz * 4.5, 0.6);
        netTo(e.from, "npcDied", { kind: n.kind, x: n.group.position.x, z: n.group.position.z });
        return;
    }
    n.stagger = 0.45;
    npcHitReact(n, "torso", { x: e.fx, y: 0, z: e.fz }, 0.9);
    if (n.kind === "civilian") { n.fleeT = 8; n.handsT = 0; }
}
// tu peatón/policía murió por culpa de otro: a él le toca la policía
function onNpcDied(e) {
    hitMarker(true);
    crimeFor(e.kind, v3(e.x, 0, e.z), null);
}

// los disparos de otros jugadores asustan a la gente que tú mueves
function gunfireAt(pos, quiet) {
    for (const n of npcs) {
        if (!n.alive || n.puppet) continue;
        const d = Math.hypot(n.group.position.x - pos.x, n.group.position.z - pos.z);
        if (quiet && d > quiet) continue;
        if (n.kind === "civilian" && d < 45) panicNpc(n, 8);
        else if (n.kind === "guard" && d < 30) n.alerted = true;
        else if (n.kind === "thug" && d < (quiet ? 7 : 40)) { n.alerted = true; n.calm = false; }
    }
}

// balazos entre jugadores
function hitRemotePlayer(o, d, maxT) {
    let best = null, bt = maxT, head = false;
    for (const r of remotes.values()) {
        if (!r.h.root.visible || (r.s && r.s.dead)) continue;
        const th = raySphere(o, d, r.x, r.y + 1.85, r.z, 0.2);
        const tb = raySphere(o, d, r.x, r.y + 1.2, r.z, 0.42);
        const t = th !== null ? th : tb;
        if (t !== null && t < bt) { bt = t; best = r; head = th !== null; }
    }
    return best ? { r: best, t: bt, head } : null;
}
function onPvpHit(e) {
    if (dead) return;
    damagePlayer(e.dmg, v3(e.p[0], e.p[1], e.p[2]));
    hitT = 0.3; hitColor = "#ff3030";
    if (dead) netEmit("pvpKill", { by: e.from });
}

// al unirse: hora del servidor, mundo guardado y quién es el anfitrión
function netJoined(res) {
    hostId = res.host || myId;
    if (res.now) clockOff = res.now - Date.now();
    syncBaseline();
    if (res.world) for (const k in res.world) applyWS(k, res.world[k]);
    // los peatones que ya tenías se vuelven compartidos
    for (const n of npcs) if (n.wid === undefined && !n.nid) n.nid = ++netSeq;
    for (const c of cars) if (c.wid === undefined && c.tid === undefined && !c.nid) c.nid = ++netSeq;
    // ajustar el reloj con varias medidas de ida y vuelta (se queda con la más rápida)
    let bestRtt = 1e9;
    for (let i = 0; i < 5; i++) setTimeout(() => {
        if (!socket) return;
        const t0 = Date.now();
        socket.emit("ping2", t0, (srv) => {
            const rtt = Date.now() - t0;
            if (rtt < bestRtt) { bestRtt = rtt; clockOff = srv + rtt / 2 - Date.now(); }
        });
    }, 800 + i * 1500);
}

function netWorldUpdate(dt) {
    if (!netOn || !socket) return;
    pollSync(dt);
    netSendSnap(dt);
    updateCarPuppets(dt);
    updateHeliPuppets(dt);
}

// =====================================================================
// EL AMIGO DORMIDO: aparece dormido en una banqueta o callejón (signo ? en
// el mapa). Lo despiertas con E y te pide Freddy coins. Si le das, por buena
// persona te regresa $1,000. Cambia de lugar cada 10 minutos (igual para todos).
// =====================================================================
const AMIGO_PIC = {
    dormido: "personajes/amigo_dormido.jpg", despierto: "personajes/amigo_despierto.jpg",
    enojado: "personajes/amigo_enojado.jpg", feliz: "personajes/amigo_feliz.jpg"
};
const AMIGO_ASK = 500, AMIGO_GIVE = 1000, AMIGO_SLOT = 600000;
let amigo = null, amigoTalk = null;

function amigoSpots() {
    // junto a paredes de edificios (con la pared a la espalda), en banquetas y callejones
    const R = mulberry32(9090), spots = [];
    const cand = colliders.filter((c) => c.maxY > 7 && c.maxX - c.minX > 8 && c.maxZ - c.minZ > 8 && Math.abs(c.minX) < 540 && Math.abs(c.minZ) < 540);
    for (let tries = 0; tries < 600 && spots.length < 70; tries++) {
        const c = cand[Math.floor(R() * cand.length)];
        if (!c) break;
        const side = Math.floor(R() * 4), u = 0.2 + R() * 0.6;
        let x, z, yaw;
        if (side === 0) { x = c.minX + (c.maxX - c.minX) * u; z = c.maxZ + 0.5; yaw = 0; }
        else if (side === 1) { x = c.minX + (c.maxX - c.minX) * u; z = c.minZ - 0.5; yaw = Math.PI; }
        else if (side === 2) { x = c.maxX + 0.5; z = c.minZ + (c.maxZ - c.minZ) * u; yaw = -Math.PI / 2; }
        else { x = c.minX - 0.5; z = c.minZ + (c.maxZ - c.minZ) * u; yaw = Math.PI / 2; }
        // mira hacia afuera de la pared: el modelo ve hacia -Z
        yaw += Math.PI;
        if (nearCollider(x, z, 0.3) || floorHeight(x, z, 1) > 0.3) continue;
        if (ROADS.some((r) => Math.abs(x - r) < 6.5 || Math.abs(z - r) < 6.5)) continue;   // no en medio de la calle
        if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 60)) continue;
        spots.push({ x, z, yaw });
    }
    return spots;
}

// Él mismo es la foto: un recorte de su cuerpo parado en la banqueta (siempre te da la cara).
// Para hablarle tienes que mirarlo y estar cerca.
const AMIGO_CUT = {
    dormido: "personajes/amigo_dormido_c.png", despierto: "personajes/amigo_despierto_c.png",
    enojado: "personajes/amigo_enojado_c.png", feliz: "personajes/amigo_feliz_c.png"
};
function createAmigo() {
    const spots = amigoSpots();
    if (!spots.length) return;
    const loader = new THREE.TextureLoader(), tex = {};
    for (const k in AMIGO_CUT) {
        tex[k] = loader.load(AMIGO_CUT[k], (t) => { t.userData.aspect = t.image.width / t.image.height; if (amigo && amigo.state === k) amigoSetState(k); });
        tex[k].colorSpace = THREE.SRGBColorSpace;
        tex[k].anisotropy = 4;
    }
    const mat2 = new THREE.MeshStandardMaterial({ map: tex.dormido, transparent: true, alphaTest: 0.35, roughness: 1, metalness: 0, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex.dormido, emissiveIntensity: 0.18 });
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    const body = new THREE.Mesh(geo, mat2);
    body.castShadow = true;
    const g = new THREE.Group();
    g.add(body);
    // cartón en el piso y una caja enfrente (donde se acaba la foto), con un vasito para las monedas
    const card = new THREE.Mesh(UNIT_BOX, mat(0xa98258, { roughness: 1 }));
    card.scale.set(1.5, 0.03, 1.1); card.position.set(0, 0.015, 0.1);
    card.receiveShadow = true;
    g.add(card);
    const boxM = mat(0xb48a5c, { roughness: 0.95 });
    const bx = new THREE.Mesh(UNIT_BOX, boxM);
    bx.scale.set(0.95, 0.32, 0.4); bx.position.set(0, 0.16, -0.38);
    bx.castShadow = true;
    g.add(bx);
    const flap = new THREE.Mesh(UNIT_BOX, boxM);
    flap.scale.set(0.95, 0.02, 0.3); flap.position.set(0, 0.33, -0.62); flap.rotation.x = -0.5;
    g.add(flap);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.13, 12, 1, true), mat(0xf2ede0, { side: THREE.DoubleSide }));
    cup.position.set(0.5, 0.065, -0.72);
    g.add(cup);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 10), mat(0xd4af37, { metalness: 0.9, roughness: 0.3 }));
    coin.position.set(0.5, 0.03, -0.72);
    g.add(coin);
    scene.add(g);
    // las "Z" de que está dormido
    const cv = document.createElement("canvas");
    cv.width = 128; cv.height = 128;
    const cx = cv.getContext("2d");
    cx.font = "bold 74px Anton, Impact, sans-serif";
    cx.fillStyle = "#fff1de"; cx.strokeStyle = "rgba(23,10,38,.8)"; cx.lineWidth = 8;
    cx.strokeText("z", 20, 100); cx.fillText("z", 20, 100);
    cx.font = "bold 50px Anton, Impact, sans-serif";
    cx.strokeText("z", 74, 56); cx.fillText("z", 74, 56);
    const zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    zzz.scale.setScalar(0.6);
    scene.add(zzz);
    const icon = { x: 0, z: 0, type: "amigo" };
    mapIcons.push(icon);
    amigo = { g, body, tex, mat: mat2, spots, zzz, icon, slot: -1, spot: null, doneSlot: -1, state: "dormido", stateUntil: 0, aimed: false, posV: new THREE.Vector3(), ray: new THREE.Raycaster() };
    interactables.push({
        get pos() { return amigo.spot ? amigo.posV : v3(9999, 0, 9999); },
        r: 7,
        prompt: () => !amigo.aimed ? null : amigo.doneSlot === amigo.slot ? "Ya se volvió a dormir…" : (amigo.state === "dormido" ? "E: despertarlo" : "E: hablarle"),
        use: () => { if (amigo.aimed && amigo.doneSlot !== amigo.slot) openAmigoTalk(); }
    });
}
function amigoSetState(k) {
    const A = amigo;
    A.state = k;
    const t = A.tex[k];
    A.mat.map = t; A.mat.emissiveMap = t; A.mat.needsUpdate = true;
    const asp = (t.userData && t.userData.aspect) || 0.6;
    A.h0 = k === "dormido" ? 1.5 : 1.62;
    A.body.scale.set(A.h0 * asp, A.h0, 1);
}

function updateAmigo(dt) {
    const A = amigo;
    if (!A) return;
    const slot = Math.floor(netNow() / AMIGO_SLOT);
    if (slot !== A.slot) {
        A.slot = slot;
        const i = Math.abs(Math.imul(slot ^ 0x2f6b3a, 2654435761)) % A.spots.length;
        A.spot = A.spots[i];
        A.posV.set(A.spot.x, 0, A.spot.z);
        A.icon.x = A.spot.x; A.icon.z = A.spot.z;
        amigoSetState("dormido");
    }
    if (A.stateUntil && elapsed > A.stateUntil && !amigoTalk) { A.stateUntil = 0; amigoSetState("dormido"); }
    if (!A.h0) amigoSetState(A.state);
    const S = A.spot, cp = camera.position;
    const d = Math.hypot(cp.x - S.x, cp.z - S.z);
    A.g.visible = d < 170;
    A.zzz.visible = false;
    A.aimed = false;
    if (!A.g.visible) return;
    A.g.position.set(S.x, 0, S.z);
    A.g.rotation.y = S.yaw;
    // la foto siempre mira hacia ti (solo gira de lado)
    A.body.rotation.y = Math.atan2(cp.x - S.x, cp.z - S.z) - S.yaw;
    A.body.position.set(0, 0.02, 0.05);
    // respira cuando duerme; brinquito cuando le hablas
    const sleeping = A.state === "dormido";
    const bob = sleeping ? 1 + Math.sin(elapsed * 1.7) * 0.012 : 1 + Math.max(0, Math.sin(elapsed * 9)) * 0.015;
    A.body.scale.y = A.h0 * bob;
    A.body.rotation.z = sleeping ? 0.06 : 0;
    if (sleeping && A.doneSlot !== A.slot || (sleeping && !amigoTalk)) {
        A.zzz.visible = true;
        const k = (elapsed * 0.6) % 1;
        A.zzz.position.set(S.x + Math.sin(S.yaw) * -0.15, A.h0 + 0.15 + k * 0.5, S.z + Math.cos(S.yaw) * -0.15);
        A.zzz.material.opacity = Math.sin(k * Math.PI);
    }
    // ¿lo estás mirando? (la mira tiene que estar sobre él)
    if (d < 7 && !vehicle && !uiOpen) {
        camera.getWorldDirection(_aim);
        A.ray.set(cp, _aim);
        A.ray.far = 8;
        A.body.updateMatrixWorld(true);
        A.aimed = A.ray.intersectObject(A.body, false).length > 0;
    }
}

function openAmigoTalk() {
    amigoTalk = { stage: "ask" };
    amigoSetState("despierto");
    openPanel(renderAmigoTalk);
    tone(520, 0.08, 0.05, "sine"); tone(390, 0.12, 0.05, "sine", 0.1);
}
function amigoAnswer(give) {
    if (!amigoTalk || amigoTalk.stage !== "ask") return;
    if (give) {
        if (cash < AMIGO_ASK) return;
        cash -= AMIGO_ASK;
        amigoTalk.stage = "feliz";
        amigoSetState("feliz");
        amigo.stateUntil = elapsed + 8;
        cashSound();
        setTimeout(() => {
            cash += AMIGO_GIVE;
            cashSound();
            toast("💸 +" + fmt(AMIGO_GIVE) + " · Te devolvió tus Freddy coins y más, por buena persona", 4);
            saveGame();
        }, 900);
    } else {
        amigoTalk.stage = "enojado";
        amigoSetState("enojado");
        amigo.stateUntil = elapsed + 8;
        tone(200, 0.25, 0.06, "sawtooth");
    }
    amigo.doneSlot = amigo.slot;
    renderAmigoTalk();
}
function amigoKey(k) {
    if (!amigoTalk) return false;
    if (amigoTalk.stage === "ask" && k === "1") { amigoAnswer(true); return true; }
    if (amigoTalk.stage === "ask" && k === "2") { amigoAnswer(false); return true; }
    if (k === "escape" || (amigoTalk.stage !== "ask" && (k === "e" || k === "enter" || k === " "))) { closePanel(); return true; }
    return false;
}
// lo que dice y tus opciones (abajo, para que lo sigas viendo a él)
function renderAmigoTalk() {
    if (!amigoTalk) return;
    const p = hud.panel, T = amigoTalk;
    p.innerHTML = "";
    p.style.width = "min(460px,92vw)";
    p.style.top = "auto"; p.style.bottom = "4%"; p.style.transform = "translateX(-50%)";
    const say = (t) => el("div", "background:#fff1de;color:#170a26;padding:13px 16px;border-radius:16px 16px 16px 4px;font-size:17px;font-weight:600;line-height:1.4;margin-bottom:12px;", p, t);
    if (T.stage === "ask") {
        say("Ey… ¿me regalas unas Freddy coins? Ando bien bajo de lana. 🥺");
        const r = el("div", "display:flex;gap:8px;flex-wrap:wrap;", p);
        panelButton(r, "1 · Darle " + fmt(AMIGO_ASK), cash >= AMIGO_ASK, () => amigoAnswer(true), "#35e0d0").style.flex = "1";
        panelButton(r, "2 · Rechazar", true, () => amigoAnswer(false), "#ff5c8a").style.flex = "1";
        if (cash < AMIGO_ASK) el("div", "font-size:12px;opacity:.65;margin-top:6px;", p, "No te alcanza: traes " + fmt(cash) + " en efectivo.");
    } else if (T.stage === "feliz") {
        say("¡Gracias, eres buena persona! Toma, te lo regreso con intereses. 😄");
        const r = el("div", "display:flex;align-items:center;gap:12px;", p);
        el("div", "font-family:Anton,Impact,sans-serif;font-size:30px;color:#3dffb0;flex:1;", r, "+" + fmt(AMIGO_GIVE));
        panelButton(r, "Seguir (E)", true, () => closePanel());
    } else {
        say("Órale… qué codo. Ya ni modo. 😒");
        panelButton(p, "Seguir (E)", true, () => closePanel());
    }
}

// =====================================================================
// EL COBRADOR (secreto): si matas a 60 personas aparece una advertencia,
// todo se pone rojo y un ser te persigue a ti y a todos los de la sala.
// Aunque huyas en auto, termina alcanzándote.
// =====================================================================
const HORROR_KILLS = 60;
let killCount = 0, horror = null, horrorWarned = false;

function countKill() {
    killCount++;
    if (killCount === HORROR_KILLS - 15 && !horrorWarned) {
        horrorWarned = true;
        toast("…algo te está observando", 3);
        if (actx) noiseHit(actx.currentTime, 1.6, 0.25, "bandpass", 900, 6, undefined, 300);
    }
    if (killCount >= HORROR_KILLS && !horror) {
        const ep = Date.now();
        netEmit("horror", { ep });
        startHorror(true, ep);
    }
}

function buildCobrador() {
    const g = new THREE.Group();
    const black = new THREE.MeshStandardMaterial({ color: 0x050407, roughness: 0.95 });
    const rag = new THREE.MeshStandardMaterial({ color: 0x0d0a10, roughness: 1, side: THREE.DoubleSide });
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xff1a1a });
    const toothM = new THREE.MeshStandardMaterial({ color: 0xd8d0b8, roughness: 0.6 });
    const part = (geo, m, x, y, z, sx, sy, sz, rx, rz) => {
        const me = new THREE.Mesh(geo, m);
        me.position.set(x, y, z); me.scale.set(sx, sy, sz);
        if (rx) me.rotation.x = rx; if (rz) me.rotation.z = rz;
        me.castShadow = true;
        return me;
    };
    const body = new THREE.Group();
    g.add(body);
    body.add(part(UNIT_CYL, black, 0, 2.05, 0, 0.32, 1.5, 0.22));                 // torso flaco y largo
    body.add(part(UNIT_SPH, black, 0, 2.85, 0, 0.42, 0.22, 0.28));                // hombros
    // capa hecha jirones
    for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const strip = part(new THREE.PlaneGeometry(0.34, 1.9), rag, Math.cos(a) * 0.3, 1.75, Math.sin(a) * 0.3, 1, 1, 1);
        strip.rotation.y = -a + Math.PI / 2;
        strip.userData.a = a;
        body.add(strip);
    }
    // la cabeza es la cara de la foto (siempre te está viendo)
    const head = new THREE.Group();
    head.position.set(0, 3.25, 0);
    body.add(head);
    head.add(part(UNIT_SPH, black, 0, 0.0, 0.06, 0.26, 0.34, 0.24));
    const faceTex = new THREE.TextureLoader().load("personajes/cobrador_cara.png");
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceTex, transparent: true, depthWrite: false, fog: false }));
    face.scale.set(0.95, 1.18, 1);
    face.position.set(0, 0.02, -0.34);
    head.add(face);
    // brazos larguísimos con garras
    const arms = [];
    for (const sx of [-1, 1]) {
        const sh = new THREE.Group();
        sh.position.set(sx * 0.42, 2.85, 0);
        body.add(sh);
        sh.add(part(UNIT_CYL, black, 0, -0.8, 0, 0.07, 1.6, 0.07));
        const fo = new THREE.Group();
        fo.position.set(0, -1.6, 0);
        sh.add(fo);
        fo.add(part(UNIT_CYL, black, 0, -0.65, 0, 0.055, 1.3, 0.055));
        for (let f = 0; f < 4; f++) fo.add(part(new THREE.ConeGeometry(0.025, 0.42, 4), black, (f - 1.5) * 0.045, -1.5, 0.02, 1, 1, 1, Math.PI + 0.25, (f - 1.5) * 0.15));
        arms.push({ sh, fo, sx });
    }
    // piernas que casi no tocan el piso
    const legs = [];
    for (const sx of [-1, 1]) {
        const l = new THREE.Group();
        l.position.set(sx * 0.15, 1.35, 0);
        body.add(l);
        l.add(part(UNIT_CYL, black, 0, -0.65, 0, 0.07, 1.3, 0.07));
        legs.push(l);
    }
    const light = new THREE.PointLight(0xff1010, 0, 9, 2);
    light.position.set(0, 3.2, -0.6);
    g.add(light);
    return { g, body, head, arms, legs, light, face };
}

// el susto de cuando te alcanza (dibujado por código)
function scareFace() {
    const c = document.createElement("canvas");
    c.width = 800; c.height = 800;
    const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, 800, 800);
    const gr = x.createRadialGradient(400, 380, 40, 400, 400, 420);
    gr.addColorStop(0, "#1a0508"); gr.addColorStop(1, "#000");
    x.fillStyle = gr; x.beginPath(); x.ellipse(400, 400, 260, 360, 0, 0, Math.PI * 2); x.fill();
    for (const ex of [290, 510]) {
        const eg = x.createRadialGradient(ex, 320, 2, ex, 320, 70);
        eg.addColorStop(0, "#fff"); eg.addColorStop(0.15, "#ff2a2a"); eg.addColorStop(1, "rgba(255,0,0,0)");
        x.fillStyle = eg; x.beginPath(); x.arc(ex, 320, 70, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = "#e8dfc8";
    for (let i = 0; i < 16; i++) {
        const tx = 210 + i * 24, curve = Math.abs(i - 7.5) * 5;
        x.beginPath(); x.moveTo(tx, 520 - curve); x.lineTo(tx + 22, 520 - curve); x.lineTo(tx + 11, 600 - curve); x.fill();
        x.beginPath(); x.moveTo(tx, 660 - curve); x.lineTo(tx + 22, 660 - curve); x.lineTo(tx + 11, 590 - curve); x.fill();
    }
    return c.toDataURL();
}

// música de terror generada: zumbido grave, chirridos y latido del corazón
function horrorMusic() {
    if (!actx) return null;
    const out = actx.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.5, actx.currentTime + 3);
    out.connect(aOut());
    const lp = actx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 180;
    lp.connect(out);
    const oscs = [];
    for (const f of [41, 43.6, 61.7]) {
        const o = actx.createOscillator();
        o.type = "sawtooth"; o.frequency.value = f;
        o.connect(lp); o.start();
        oscs.push(o);
    }
    // tono agudo que desafina despacio
    const hi = actx.createOscillator(), hg = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain();
    hi.type = "sine"; hi.frequency.value = 1180; hg.gain.value = 0.018;
    lfo.frequency.value = 0.13; lg.gain.value = 60;
    lfo.connect(lg); lg.connect(hi.frequency);
    hi.connect(hg); hg.connect(out);
    hi.start(); lfo.start();
    oscs.push(hi, lfo);
    return { out, oscs, beatT: 0, screechT: 4 };
}
function stopHorrorMusic(m) {
    if (!m || !actx) return;
    m.out.gain.cancelScheduledValues(actx.currentTime);
    m.out.gain.setValueAtTime(m.out.gain.value, actx.currentTime);
    m.out.gain.linearRampToValueAtTime(0, actx.currentTime + 1.5);
    setTimeout(() => { for (const o of m.oscs) try { o.stop(); } catch (e) { /* ya paró */ } m.out.disconnect(); }, 1700);
}

function startHorror(mine, ep) {
    if (horror || dead || limbo) return;
    // la advertencia
    const ov = el("div", "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;background:rgba(40,0,0,.92);z-index:5;pointer-events:none;", hud.root);
    ov.className = "horror-warn";
    el("div", "font-family:Anton,Impact,sans-serif;font-size:min(120px,13vw);line-height:1;color:#ff1a1a;letter-spacing:.03em;text-align:center;", ov, "NO DEBISTE");
    el("div", "font-family:Anton,Impact,sans-serif;font-size:min(120px,13vw);line-height:1;color:#ff1a1a;letter-spacing:.03em;text-align:center;", ov, "HACER ESO");
    el("div", "font-size:18px;font-weight:700;color:#ffb3b3;margin-top:18px;letter-spacing:.2em;", ov, mine ? "60 PERSONAS" : "ALGUIEN DE TU SALA LO DESPERTÓ");
    el("div", "position:absolute;inset:0;background:url(personajes/cobrador_cara.png) center/auto 85% no-repeat;opacity:.13;mix-blend-mode:screen;", ov);
    const red = el("div", "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(120,0,0,.15) 35%,rgba(90,0,0,.75) 100%);mix-blend-mode:multiply;opacity:0;transition:opacity 2s;", hud.root);
    if (actx) {
        // golpe de estática y un chillido
        noiseHit(actx.currentTime, 1.2, 0.9, "highpass", 600);
        thump(actx.currentTime, 90, 25, 1.6, 1);
        const o = actx.createOscillator(), gg = actx.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(380, actx.currentTime); o.frequency.exponentialRampToValueAtTime(1600, actx.currentTime + 1.2);
        gg.gain.setValueAtTime(0.12, actx.currentTime); gg.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 1.4);
        o.connect(gg); gg.connect(aOut()); o.start(); o.stop(actx.currentTime + 1.5);
    }
    shake = Math.max(shake, 1.2);
    if (!hud.scare) {   // se prepara desde antes para que la foto ya esté cargada
        hud.scare = el("div", "position:absolute;inset:0;background:#000 center/cover no-repeat;z-index:6;display:none;pointer-events:none;", hud.root);
        hud.scare.style.backgroundImage = "url(personajes/cobrador_susto.jpg)";
        hud.scare.className = "horror-scare";
    }
    const M = buildCobrador();
    M.g.visible = false;
    scene.add(M.g);
    horror = { ep: ep || Date.now(), t: 0, ov, red, M, music: horrorMusic(), spawned: false, x: 0, z: 0, kills: 0, fogC: scene.fog.color.clone(), fogFar: scene.fog.far, caught: false };
}

function endHorror() {
    const H = horror;
    if (!H) return;
    horror = null;
    stopHorrorMusic(H.music);
    if (H.ov.parentNode) H.ov.remove();
    H.red.style.opacity = 0;
    setTimeout(() => H.red.remove(), 2100);
    scene.remove(H.M.g);
    if (hud.scare) hud.scare.style.display = "none";
    killCount = 0;
    horrorWarned = false;
}

function updateHorror(dt) {
    const H = horror;
    if (!H) return;
    if (dead && !H.caught) { endHorror(); return; }
    H.t += dt;
    const T = playerTarget();
    // la advertencia tiembla y se va; todo se pone rojo
    if (H.t < 3.2) {
        H.ov.style.transform = "translate(" + rnd(-8, 8).toFixed(1) + "px," + rnd(-6, 6).toFixed(1) + "px)";
        H.ov.style.opacity = H.t > 2.6 ? (3.2 - H.t) / 0.6 : (Math.random() < 0.12 ? 0.4 : 1);
        return;
    }
    if (H.ov.parentNode) H.ov.remove();
    H.red.style.opacity = 1;
    if (!H.spawned) {
        H.spawned = true;
        const a = viewYaw + Math.PI + rnd(-0.6, 0.6);
        H.x = T.x - Math.sin(a) * -45; H.z = T.z - Math.cos(a) * -45;
        H.M.g.visible = true;
        toast("👁 Te encontró. ¡CORRE!", 3);
    }
    // te persigue atravesando todo; cada vez más rápido (los autos no lo salvan para siempre)
    const dx = T.x - H.x, dz = T.z - H.z, d = Math.hypot(dx, dz) || 1;
    const chase = H.t - 3.2;
    const sp = inCar() ? Math.min(62, 16 + chase * 1.3) : Math.min(13, 8.5 + chase * 0.08);
    const step = Math.min(d - 0.6, sp * dt);
    H.x += dx / d * step; H.z += dz / d * step;
    if (d > 140) { H.x = T.x - dx / d * 90; H.z = T.z - dz / d * 90; }   // nunca te deja muy lejos
    const M = H.M;
    M.g.position.set(H.x, Math.max(0, floorHeight(H.x, H.z, T.y + 1)) + Math.sin(H.t * 2.2) * 0.08, H.z);
    M.g.rotation.y = Math.atan2(-dx, -dz);
    // se mueve feo: tirones de cabeza, brazos colgando, parpadeo
    const ph = H.t * (sp > 14 ? 9 : 6);
    M.arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(ph + i * Math.PI) * 0.6 - 0.2; a.fo.rotation.x = -0.4 + Math.sin(ph * 0.7 + i) * 0.3; a.sh.rotation.z = a.sx * 0.12; });
    M.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * 0.7; });
    M.head.rotation.z = Math.random() < 0.06 ? rnd(-0.6, 0.6) : M.head.rotation.z * 0.9;
    M.face.material.rotation = M.head.rotation.z;
    M.face.material.color.setScalar(0.8 + Math.random() * 0.4);
    M.head.rotation.x = Math.sin(H.t * 1.3) * 0.15;
    M.body.children.forEach((c) => { if (c.userData.a !== undefined) c.rotation.x = Math.sin(H.t * 4 + c.userData.a * 3) * 0.25; });
    M.g.visible = !(Math.random() < 0.04);
    M.light.intensity = 6 + Math.random() * 6;
    // mata a la gente que se le cruza
    for (const n of npcs) {
        if (!n.alive || n.puppet) continue;
        const p = n.group.position;
        if (Math.abs(p.x - H.x) < 1.6 && Math.abs(p.z - H.z) < 1.6) {
            killNpc(n, false, { type: "collapse" });
            startRagdoll(n, dx / d * 9, 4, dz / d * 9, 1.2);
            burst(v3(p.x, 1.4, p.z), 0x8a0000, 12, 4, 0.05, 0.6, 1);
        }
    }
    for (const c of cars) if (c !== vehicle && !c.puppet && !c.wreck && Math.hypot(c.x - H.x, c.z - H.z) < 2.6) damageCar(c, 60 * dt * 10);
    // música: el corazón late más rápido mientras más cerca está
    const m = H.music;
    if (m && actx) {
        m.beatT -= dt;
        const rate = THREE.MathUtils.clamp(d / 60, 0.28, 1.2);
        if (m.beatT <= 0) {
            m.beatT = rate;
            thump(actx.currentTime, 70, 38, 0.14, 0.7);
            thump(actx.currentTime + 0.17, 62, 34, 0.16, 0.5);
        }
        m.screechT -= dt;
        if (m.screechT <= 0) {
            m.screechT = rnd(4, 9);
            noiseHit(actx.currentTime, rnd(0.6, 1.4), 0.12, "bandpass", rnd(1800, 3600), 12, undefined, rnd(400, 900));
        }
    }
    shake = Math.max(shake, Math.max(0, 0.35 - d / 120));
    // te alcanzó: primero te agarra y te obliga a verlo, te grita… y luego el susto
    if (d < 1.9 && !H.caught) {
        H.caught = true;
        H.grabT = 0;
        if (vehicle) exitCar();
        closePanel();
        uiOpen = true;                // no te puedes mover ni voltear
        mouseDown = false; zooming = false;
        holster();
        if (!hud.scare) {
            hud.scare = el("div", "position:absolute;inset:0;background:#000 center/cover no-repeat;z-index:6;display:none;pointer-events:none;", hud.root);
            hud.scare.style.backgroundImage = "url(personajes/cobrador_susto.jpg)";
            hud.scare.className = "horror-scare";
        }
        if (actx) { thump(actx.currentTime, 60, 25, 0.6, 1); noiseHit(actx.currentTime, 0.4, 0.5, "lowpass", 600); }
    }
    if (H.caught && H.grabT !== undefined && !H.scared) {
        H.grabT += dt;
        const g = H.grabT;
        const P = player.position;
        // se pega a ti, inclinado, con la cara a tu altura
        const ang = Math.atan2(H.x - P.x, H.z - P.z);
        const want = 2.1 - Math.min(0.45, g * 0.3);
        H.x = P.x + Math.sin(ang) * want; H.z = P.z + Math.cos(ang) * want;
        M.g.position.set(H.x, P.y - 1.2 + Math.min(0.6, g * 0.4), H.z);
        M.g.rotation.y = Math.atan2(P.x - H.x, P.z - H.z) + Math.PI;
        M.body.rotation.x = -0.18;
        M.g.visible = true;
        M.arms.forEach((a, i) => { a.sh.rotation.x = -0.9 + Math.sin(g * 30 + i) * 0.05; a.sh.rotation.z = a.sx * 1.05; a.fo.rotation.x = -1.1; });
        // te voltea la cabeza hacia su cara
        const faceY = M.g.position.y + 3.25 * 0.92;
        const eye = camera.position;
        const wantYaw = Math.atan2(-(H.x - eye.x), -(H.z - eye.z));
        const wantPitch = Math.atan2(faceY - eye.y, Math.max(0.3, Math.hypot(H.x - eye.x, H.z - eye.z)));
        const k = Math.min(1, dt * (g < 0.4 ? 3 : 9));
        yaw += wrapAngle(wantYaw - yaw) * k;
        pitch += (THREE.MathUtils.clamp(wantPitch, -1.2, 1.2) - pitch) * k;
        camera.fov += (48 - camera.fov) * Math.min(1, dt * 2);
        camera.updateProjectionMatrix();
        shake = Math.max(shake, 0.15 + g * 0.25);
        M.light.intensity = 14;
        if (g > 0.9 && !H.screamed) { H.screamed = true; horrorScream(); }
        if (g > 2.6) {
            H.scared = true;
            hud.scare.style.display = "block";
            if (actx) noiseHit(actx.currentTime, 1.4, 1, "bandpass", 1500, 0.6);
            setTimeout(() => {
                // no te mata: te lleva al otro lado
                const ep = H.ep;
                uiOpen = false;
                camera.fov = 75; camera.updateProjectionMatrix();
                endHorror();
                enterLimbo(ep);
            }, 1200);
        }
    }
}
// su grito: voz rasposa que sube y tiembla
function horrorScream() {
    if (!actx) return;
    const t0 = actx.currentTime, dur = 1.7;
    const out = actx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(0.4, t0 + 0.08);
    out.gain.setValueAtTime(0.4, t0 + dur - 0.3);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const dist = actx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 6); }
    dist.curve = curve;
    const bp = actx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 0.7;
    dist.connect(bp); bp.connect(out); out.connect(aOut());
    const w = actx.createGain(); w.gain.value = 0.8; out.connect(w); w.connect(reverbIn);
    const lfo = actx.createOscillator(), lg = actx.createGain();
    lfo.frequency.value = 11; lg.gain.value = 35;
    lfo.connect(lg);
    for (const [f0, f1] of [[330, 760], [347, 790], [165, 380]]) {
        const o = actx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(f0, t0);
        o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.7);
        lg.connect(o.frequency);
        o.connect(dist);
        o.start(t0); o.stop(t0 + dur);
    }
    lfo.start(t0); lfo.stop(t0 + dur);
    noiseHit(t0, dur, 0.5, "bandpass", 2600, 1.2, out);
}
function godModeOff() { godMode = false; }

// =====================================================================
// EL OTRO LADO: si El Cobrador te atrapa no te mueres… despiertas aquí.
// Un laberinto oscuro de pasillos. Para salir hay que encontrar 3 fusibles,
// ponerlos en la caja eléctrica y cruzar la puerta de SALIDA.
// Tienes linterna (F). Su cara solo se mueve cuando NADIE la está viendo:
// si le quitan la vista de encima, viene por ustedes.
// En multijugador todos los atrapados aparecen en el mismo lugar.
// =====================================================================
let limbo = null, limboEp = 0;
const LC = 8, LN = 12, LT = LC * LN;     // laberinto de 12 x 12 cuartos de 8 m
const LIMBO_START = { x: 4, z: 4 };
const LIMBO_TEXTS = ["¿Por qué lo hiciste?", "Nadie va a venir por ti.", "60.", "No mires atrás.", "Te está viendo.", "Ellos también tenían familia.", "Shhh…"];
let limboMaze = null;

// laberinto igual para todos (con algunos atajos para que no sea tan cerrado)
function buildLimboMaze() {
    if (limboMaze) return limboMaze;
    const R = mulberry32(666);
    const right = [], down = [];   // pared a la derecha / abajo de cada cuarto
    for (let i = 0; i < LN; i++) { right.push(new Array(LN).fill(true)); down.push(new Array(LN).fill(true)); }
    const seen = new Set(), stack = [[0, 0]];
    seen.add("0,0");
    while (stack.length) {
        const [i, j] = stack[stack.length - 1];
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < LN && b < LN && !seen.has(a + "," + b));
        if (!nb.length) { stack.pop(); continue; }
        const [a, b] = nb[Math.floor(R() * nb.length)];
        if (a > i) right[i][j] = false; else if (a < i) right[a][b] = false;
        else if (b > j) down[i][j] = false; else down[a][b] = false;
        seen.add(a + "," + b);
        stack.push([a, b]);
    }
    for (let i = 0; i < LN; i++) for (let j = 0; j < LN; j++) {
        if (R() < 0.22) right[i][j] = false;
        if (R() < 0.22) down[i][j] = false;
    }
    const walls = [], t = 0.25;
    for (let i = 0; i < LN; i++) for (let j = 0; j < LN; j++) {
        const x = i * LC, z = j * LC;
        if (right[i][j] && i < LN - 1) walls.push([x + LC - t, x + LC + t, z, z + LC]);
        if (down[i][j] && j < LN - 1) walls.push([x, x + LC, z + LC - t, z + LC + t]);
    }
    walls.push([-t, LT + t, -t * 2, 0], [-t, LT + t, LT, LT + t * 2], [-t * 2, 0, 0, LT], [LT, LT + t * 2, 0, LT]);
    limboMaze = { walls };
    return limboMaze;
}

function limboBlocked(x, z, r) {
    r = r === undefined ? 0.4 : r;
    for (const w of limboMaze.walls) if (x + r > w[0] && x - r < w[1] && z + r > w[2] && z - r < w[3]) return true;
    return false;
}
function limboLOS(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5);
    for (let i = 1; i < n; i++) { const t = i / n; if (limboBlocked(ax + (bx - ax) * t, az + (bz - az) * t, 0.05)) return false; }
    return true;
}

// dónde están los fusibles, la caja eléctrica y la puerta (cambia en cada ocasión)
function limboLayout(ep) {
    const R = mulberry32(ep % 2147483647);
    const cell = (i, j) => ({ x: i * LC + 4, z: j * LC + 4 });
    const used = new Set(["0,0"]);
    const pickFar = (min) => {
        for (let k = 0; k < 200; k++) {
            const i = Math.floor(R() * LN), j = Math.floor(R() * LN);
            if (i + j < min || used.has(i + "," + j)) continue;
            used.add(i + "," + j);
            return cell(i, j);
        }
        return cell(LN - 1, Math.floor(R() * LN));
    };
    const fuses = [pickFar(5), pickFar(5), pickFar(5)].map((p) => ({ x: p.x + (R() - 0.5) * 3, z: p.z + (R() - 0.5) * 3, s: 0, by: "" }));
    const panel = pickFar(4);
    const door = { x: LT - 0.6, z: (Math.floor(R() * (LN - 2)) + 1) * LC + 4 };
    return { fuses, panel, door };
}

function limboKey(k) {
    const L = limbo;
    if (!L) return;
    if (k === "f") { L.flashOn = !L.flashOn; mechClick(2600, 0.15); }
    else if (k === "e") {
        const near = (p, r) => Math.hypot(p.x - L.x, p.z - L.z) < r;
        for (let i = 0; i < 3; i++) {
            const f = L.lay.fuses[i];
            if (f.s === 0 && near(f, 1.8)) { limboSetFuse(i, 1, myId || "yo"); limboSay("Tienes un fusible", 1.5, true); tone(880, 0.1, 0.05, "sine"); return; }
        }
        if (near(L.lay.panel, 2.2)) {
            let n = 0;
            for (let i = 0; i < 3; i++) if (L.lay.fuses[i].s === 1 && L.lay.fuses[i].by === (myId || "yo")) { limboSetFuse(i, 2, ""); n++; }
            if (n) { mechClick(1200, 0.35); mechClick(1800, 0.3, 0.15); limboSay("Pusiste " + n + " fusible" + (n > 1 ? "s" : ""), 2, true); }
            else if (limboInserted() < 3) limboSay("Faltan fusibles (" + limboInserted() + "/3)", 2, true);
            return;
        }
        if (near(L.lay.door, 2.4)) {
            if (limboInserted() >= 3) exitLimbo();
            else { limboSay("La puerta no tiene corriente…", 2, true); tone(150, 0.3, 0.06, "square"); }
        }
    }
}
const limboInserted = () => limbo ? limbo.lay.fuses.filter((f) => f.s === 2).length : 0;
function limboSetFuse(i, s, by) {
    const f = limbo.lay.fuses[i];
    f.s = s; f.by = by;
    netWS("L" + limboEp + "f" + i, { s, by });
}
// lo que llega de los demás (o del servidor al entrar)
function limboWS(k, v) {
    if (!limbo || !k.startsWith("L" + limboEp + "f")) return;
    const i = +k.slice(("L" + limboEp + "f").length);
    const f = limbo.lay.fuses[i];
    if (!f || !v) return;
    const was = limboInserted();
    f.s = v.s; f.by = v.by;
    if (limboInserted() >= 3 && was < 3) limboSay("¡Se prendió la luz de SALIDA!", 3, true);
}

function enterLimbo(ep) {
    if (limbo) return;
    limboEp = ep || limboEp || Date.now();
    if (vehicle) exitCar();
    closePanel();
    holster();
    buildLimboMaze();
    const S = new THREE.Scene();
    S.background = new THREE.Color(0x030001);
    S.fog = new THREE.Fog(0x050102, 2, 26);
    const hemi2 = new THREE.HemisphereLight(0x8a2a20, 0x100404, 0.55);
    S.add(hemi2);
    const lamp = new THREE.PointLight(0xff4a35, 10, 10, 1.6);
    S.add(lamp);
    // linterna (sale de tu cámara)
    const flash = new THREE.SpotLight(0xfff1d8, 16, 34, 0.48, 0.65, 0.9);
    S.add(flash, flash.target);
    const wallM = new THREE.MeshStandardMaterial({ color: 0x7a5444, roughness: 0.92 });
    const W = limboMaze.walls;
    const wim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 3.4, 1), wallM, W.length);
    const o = new THREE.Object3D();
    W.forEach((w, i) => {
        o.position.set((w[0] + w[1]) / 2, 1.7, (w[2] + w[3]) / 2);
        o.scale.set(w[1] - w[0], 1, w[3] - w[2]);
        o.updateMatrix();
        wim.setMatrixAt(i, o.matrix);
    });
    const lightM = new THREE.MeshBasicMaterial({ color: 0xff5040 });
    const lim = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 0.35), lightM, LN * LN);
    for (let i = 0; i < LN; i++) for (let j = 0; j < LN; j++) {
        o.position.set(i * LC + 4, 3.38, j * LC + 4); o.rotation.set(Math.PI / 2, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix();
        lim.setMatrixAt(i * LN + j, o.matrix);
    }
    S.add(wim, lim);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(LT + 4, LT + 4), new THREE.MeshStandardMaterial({ color: 0x2a1a15, roughness: 0.4, metalness: 0.15 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(LT / 2, 0, LT / 2);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(LT + 4, LT + 4), new THREE.MeshStandardMaterial({ color: 0x1a110e, roughness: 1 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(LT / 2, 3.4, LT / 2);
    S.add(floor, ceil);
    // fusibles, caja eléctrica y puerta
    const lay = limboLayout(limboEp);
    const glowTex = flashTexture();
    const fuseMeshes = lay.fuses.map((f) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffaa00, emissiveIntensity: 1.4 })));
        for (const y of [-0.17, 0.17]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), mat(0xb8bcc4, { metalness: 0.8 })); c.position.y = y; g.add(c); }
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb020, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        gl.scale.setScalar(1.1); g.add(gl);
        g.position.set(f.x, 0.5, f.z);
        g.rotation.z = Math.PI / 2;
        S.add(g);
        return g;
    });
    const sideOf = (p) => {   // pega el objeto a la pared más cercana del cuarto
        const ci = Math.floor(p.x / LC), cj = Math.floor(p.z / LC);
        return { x: ci * LC + 4, z: cj * LC + LC - 0.45 };
    };
    lay.panel = sideOf(lay.panel);
    const panel = new THREE.Group();
    panel.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.25), mat(0x5c6066, { metalness: 0.6, roughness: 0.5 })));
    const leds = [];
    for (let i = 0; i < 3; i++) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
        l.position.set(-0.3 + i * 0.3, 0.35, -0.14); panel.add(l); leds.push(l);
    }
    const ps = makeSign("FUSIBLES", 0x2a2d31, 1.0); ps.position.set(0, 0.85, -0.13); ps.rotation.y = Math.PI; panel.add(ps);
    panel.position.set(lay.panel.x, 1.4, lay.panel.z);
    S.add(panel);
    const door = new THREE.Group();
    door.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 2.0), mat(0x2b2f35, { metalness: 0.5 })));
    const doorLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 1.1), new THREE.MeshBasicMaterial({ color: 0x401010 }));
    doorLight.position.set(-0.12, 1.6, 0);
    door.add(doorLight);
    const ds = makeSign("SALIDA", 0x0c3a1a, 1.2); ds.position.set(-0.13, 1.6, 0); ds.rotation.y = -Math.PI / 2; door.add(ds);
    door.position.set(lay.door.x, 1.3, lay.door.z);
    S.add(door);
    const doorGlow = new THREE.PointLight(0x30ff60, 0, 9, 1.5);
    doorGlow.position.set(lay.door.x - 1, 2, lay.door.z);
    S.add(doorGlow);
    // su cara
    const faceTex = new THREE.TextureLoader().load("personajes/cobrador_cara.png");
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceTex, transparent: true, depthWrite: false, color: 0xffc0c0 }));
    face.scale.set(1.15, 1.43, 1);
    face.visible = false;
    S.add(face);
    // pantalla: sin el HUD normal; solo el objetivo, avisos y textos que dan miedo
    hud.root.style.display = "none";
    const ov = el("div", "position:fixed;inset:0;z-index:1001;pointer-events:none;font-family:'DM Sans',Arial,sans-serif;color:#fff1de;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,.8) 100%);", document.body);
    const txt = el("div", "position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);font-family:Anton,Impact,sans-serif;font-size:min(58px,7.5vw);color:#c41a1a;letter-spacing:.03em;text-align:center;opacity:0;transition:opacity 1.2s;text-shadow:0 0 30px rgba(255,0,0,.4);max-width:86vw;line-height:1.1;", ov);
    const obj = el("div", "position:absolute;left:18px;top:16px;font-size:15px;font-weight:700;line-height:1.6;text-shadow:0 2px 6px #000;", ov);
    const prompt = el("div", "position:absolute;left:50%;bottom:16%;transform:translateX(-50%);font-size:17px;font-weight:700;background:rgba(0,0,0,.55);padding:8px 16px;border-radius:10px;display:none;", ov);
    const scare = el("div", "position:absolute;inset:0;background:#000 url(personajes/cobrador_susto.jpg) center/cover no-repeat;display:none;", ov);
    scare.className = "horror-scare";
    const black = el("div", "position:fixed;inset:0;z-index:1002;pointer-events:none;background:#000;opacity:1;transition:opacity 3s;", document.body);
    setTimeout(() => { black.style.opacity = 0; }, 400);
    const music = horrorMusic();
    if (music) music.out.gain.linearRampToValueAtTime(0.22, actx.currentTime + 4);
    limbo = {
        S, lamp, flash, lightM, face, ov, txt, obj, prompt, scare, black, music, lay, fuseMeshes, leds, doorLight, doorGlow,
        t: 0, x: LIMBO_START.x + rnd(-1.5, 1.5), z: LIMBO_START.z + rnd(-1.5, 1.5), flashOn: true, textOff: 0, nextText: 30,
        mon: { x: LT - 12, z: LT - 12, tx: LT - 12, tz: LT - 12 }, see: false, stareT: 0, nextNoise: 3, blackT: 0, caughtT: 0, sendT: 0, inLimbo: new Set()
    };
    yaw = Math.PI * 0.75; pitch = 0;
    // lo que ya hicieron los demás en esta ocasión (si llegaste tarde)
    if (netOn && window.__worldLimbo) for (const k in window.__worldLimbo) limboWS(k, window.__worldLimbo[k]);
    setTimeout(() => limboSay(netOn && remotes.size ? "Busquen 3 fusibles. Unos vigilen su cara con la linterna mientras otros buscan." : "Encuentra 3 fusibles y la puerta de SALIDA. No le quites la vista de encima.", 6), 2500);
}

function limboSay(t, sec, small) {
    const L = limbo;
    L.txt.textContent = t;
    L.txt.style.fontSize = small ? "min(30px,5vw)" : "min(58px,7.5vw)";
    L.txt.style.color = small ? "#fff1de" : "#c41a1a";
    L.txt.style.opacity = 1;
    L.textOff = L.t + (sec || 3.5);
}

// jugadores que también están aquí (en esta misma ocasión)
function limboPlayers() {
    const list = [{ id: myId || "yo", x: limbo.x, z: limbo.z, me: true }];
    for (const r of remotes.values()) if (r.s && r.s.lim === limboEp) list.push({ id: r.id, x: r.lx, z: r.lz, r });
    return list;
}

function limboCaught() {
    const L = limbo;
    if (L.caughtT > 0) return;
    L.caughtT = 1.4;
    L.scare.style.display = "block";
    if (actx) {
        noiseHit(actx.currentTime, 1.2, 1, "bandpass", 1400, 0.6);
        const os = actx.createOscillator(), g = actx.createGain();
        os.type = "square"; os.frequency.setValueAtTime(900, actx.currentTime); os.frequency.linearRampToValueAtTime(200, actx.currentTime + 1.1);
        g.gain.setValueAtTime(0.15, actx.currentTime); g.gain.linearRampToValueAtTime(0.0001, actx.currentTime + 1.2);
        os.connect(g); g.connect(aOut()); os.start(); os.stop(actx.currentTime + 1.25);
    }
    // se te caen los fusibles que llevabas (regresan a donde estaban)
    for (let i = 0; i < 3; i++) if (L.lay.fuses[i].s === 1 && L.lay.fuses[i].by === (myId || "yo")) limboSetFuse(i, 0, "");
    setTimeout(() => {
        if (!limbo) return;
        L.scare.style.display = "none";
        L.x = LIMBO_START.x + rnd(-1.5, 1.5); L.z = LIMBO_START.z + rnd(-1.5, 1.5);
        L.black.style.transition = "none"; L.black.style.opacity = 1;
        setTimeout(() => { L.black.style.transition = "opacity 2.5s"; L.black.style.opacity = 0; }, 50);
        limboSay("Te regresó al principio.", 3);
    }, 1100);
}

function exitLimbo() {
    const L = limbo;
    if (!L) return;
    limbo = null;
    stopHorrorMusic(L.music);
    L.ov.remove();
    L.black.style.transition = "opacity 2.5s";
    L.black.style.opacity = 1;
    setTimeout(() => { L.black.style.opacity = 0; setTimeout(() => L.black.remove(), 2600); }, 300);
    for (const r of remotes.values()) { if (r.h.root.parent !== scene) scene.add(r.h.root); r.init = false; }
    hud.root.style.display = "block";
    clearWanted(true);
    player.position.set(HOSPITAL_SPAWN.x, 0, HOSPITAL_SPAWN.z);
    velocityY = 0;
    killCount = 0;
    toast("Escapaste… por ahora.", 5);
    if (netOn) netEmit("limboOut", {});
}

function updateLimbo(dt) {
    const L = limbo;
    L.t += dt;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    if (L.caughtT > 0) L.caughtT -= dt;
    // caminar
    let mx = 0, mz = 0;
    if (L.caughtT <= 0) {
        if (keys["w"]) { mx += fx; mz += fz; }
        if (keys["s"]) { mx -= fx; mz -= fz; }
        if (keys["d"]) { mx += rx; mz += rz; }
        if (keys["a"]) { mx -= rx; mz -= rz; }
    }
    const ml = Math.hypot(mx, mz), moving = ml > 0;
    if (moving) {
        const sp = (keys["shift"] ? 4.4 : 2.7) * dt / ml;
        if (!limboBlocked(L.x + mx * sp, L.z)) L.x += mx * sp;
        if (!limboBlocked(L.x, L.z + mz * sp)) L.z += mz * sp;
        L.stepT = (L.stepT || 0) - dt;
        if (L.stepT <= 0 && actx) { L.stepT = keys["shift"] ? 0.34 : 0.52; noiseHit(actx.currentTime, 0.07, 0.12, "lowpass", 500); }
    }
    const bob = moving ? Math.sin(L.t * (keys["shift"] ? 11 : 7)) * 0.04 : 0;
    camera.position.set(L.x, 1.65 + bob, L.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch, yaw, Math.sin(L.t * 0.4) * 0.015);
    if (shake > 0) { camera.position.x += rnd(-1, 1) * shake * 0.05; camera.position.y += rnd(-1, 1) * shake * 0.05; shake = Math.max(0, shake - dt); }
    camera.updateMatrixWorld();
    L.lamp.position.set(L.x, 3.0, L.z);
    // linterna: tiembla y falla cuando él está cerca
    const md = Math.hypot(L.mon.x - L.x, L.mon.z - L.z);
    const fail = md < 9 && Math.random() < 0.12;
    camera.getWorldDirection(_aim);
    L.flash.position.copy(camera.position).addScaledVector(_aim, 0.2);
    L.flash.position.y -= 0.15;
    L.flash.target.position.copy(camera.position).addScaledVector(_aim, 10);
    L.flash.target.updateMatrixWorld();
    L.flash.intensity = L.flashOn && !fail ? 16 : 0;
    L.blackT -= dt;
    const on = L.blackT > 0 ? 0.05 : (Math.random() < 0.04 ? 0.25 : 1);
    L.lamp.intensity = 10 * on;
    L.lightM.color.setRGB(0.9 * on, 0.25 * on, 0.2 * on);
    // fusibles, caja y puerta
    const ins = limboInserted();
    L.lay.fuses.forEach((f, i) => {
        const m = L.fuseMeshes[i];
        m.visible = f.s === 0;
        m.rotation.y += dt * 1.5;
        m.position.y = 0.5 + Math.sin(L.t * 2 + i) * 0.06;
    });
    L.leds.forEach((l, i) => l.material.color.setHex(i < ins ? 0x30ff60 : 0xff2020));
    const open = ins >= 3;
    L.doorLight.material.color.setHex(open ? 0x30ff60 : 0x401010);
    L.doorGlow.intensity = open ? 8 + Math.sin(L.t * 4) * 2 : 0;
    const mine = L.lay.fuses.filter((f) => f.s === 1 && f.by === (myId || "yo")).length;
    const others = L.lay.fuses.filter((f) => f.s === 1 && f.by !== (myId || "yo")).length;
    const team = limboPlayers().length;
    L.obj.innerHTML = "Fusibles en la caja: <b>" + ins + "/3</b>" + (mine ? " · Llevas " + mine : "") + (others ? " · Tu banda lleva " + others : "") +
        "<br>" + (open ? "<span style='color:#3dffb0'>La puerta de SALIDA tiene corriente</span>" : "Busca la caja de FUSIBLES y la puerta de SALIDA") +
        "<br><span style='opacity:.7;font-weight:600'>F linterna (" + (L.flashOn ? "prendida" : "apagada") + ") · E agarrar/usar" + (team > 1 ? " · " + team + " atrapados aquí" : "") + "</span>";
    let pr = "";
    const near = (p, r) => Math.hypot(p.x - L.x, p.z - L.z) < r;
    if (L.lay.fuses.some((f) => f.s === 0 && near(f, 1.8))) pr = "E: agarrar el fusible";
    else if (near(L.lay.panel, 2.2)) pr = mine ? "E: poner tus fusibles" : "Caja de fusibles (" + ins + "/3)";
    else if (near(L.lay.door, 2.4)) pr = open ? "E: SALIR" : "La puerta no tiene corriente";
    L.prompt.style.display = pr ? "block" : "none";
    if (pr) L.prompt.textContent = pr;
    // los demás jugadores atrapados aquí
    netLimboSync(dt);
    // ¿quién mueve la cara? el de id más chico entre los que están aquí
    const players = limboPlayers();
    const owner = players.map((p) => p.id).sort()[0] === (myId || "yo");
    // ¿la estás viendo? (con la linterna o muy cerca, y sin paredes en medio)
    const M = L.mon;
    const dx = M.x - L.x, dz = M.z - L.z, d = Math.hypot(dx, dz) || 1;
    const dot = (dx * _aim.x + dz * _aim.z) / d;
    L.see = L.t > 4 && dot > 0.82 && limboLOS(L.x, L.z, M.x, M.z) && ((L.flashOn && d < 26) || d < 7);
    if (owner) {
        const watched = L.see || players.some((p) => p.r && p.r.s.see);
        if (L.t > 20 && !watched) {
            // va por el más cercano, atravesando paredes
            let tgt = null, best = 1e9;
            for (const p of players) { const dd = Math.hypot(p.x - M.x, p.z - M.z); if (dd < best) { best = dd; tgt = p; } }
            if (tgt) {
                const sp = 3.6 + Math.min(1.4, (L.t - 20) / 120);
                M.x += (tgt.x - M.x) / (best || 1) * sp * dt;
                M.z += (tgt.z - M.z) / (best || 1) * sp * dt;
                if (best < 1.2) {
                    if (tgt.me) limboCaught(); else netTo(tgt.id, "limboCaught", {});
                    // reaparece lejos de todos
                    for (let k = 0; k < 30; k++) {
                        const nx = rnd(4, LT - 4), nz = rnd(4, LT - 4);
                        if (players.every((p) => Math.hypot(p.x - nx, p.z - nz) > 35)) { M.x = nx; M.z = nz; break; }
                    }
                }
            }
        }
        M.tx = M.x; M.tz = M.z;
    } else {
        M.x += (M.tx - M.x) * Math.min(1, dt * 8);
        M.z += (M.tz - M.z) * Math.min(1, dt * 8);
    }
    const F = L.face;
    F.visible = L.t > 12 && !(Math.random() < 0.03);
    F.position.set(M.x + (Math.random() - 0.5) * 0.04, 1.75, M.z);
    F.material.rotation = L.see ? (Math.random() < 0.08 ? rnd(-0.3, 0.3) : F.material.rotation * 0.9) : 0;
    if (L.see) {
        L.stareT += dt;
        if (L.stareT > 0.2 && L.stareT < 0.3 && actx) noiseHit(actx.currentTime, 0.9, 0.18, "bandpass", 900, 7, undefined, 300);
    } else L.stareT = 0;
    // textos y ruidos
    if (L.t > L.textOff && L.txt.style.opacity !== "0") L.txt.style.opacity = 0;
    if (L.t > L.nextText) { L.nextText = L.t + rnd(25, 40); limboSay(LIMBO_TEXTS[Math.floor(Math.random() * LIMBO_TEXTS.length)]); }
    L.nextNoise -= dt;
    if (L.nextNoise <= 0 && actx) {
        L.nextNoise = rnd(6, 12);
        const kind = Math.random();
        if (kind < 0.4) for (let i = 0; i < 3; i++) thump(actx.currentTime + i * 0.28, 90, 40, 0.18, 0.25);
        else if (kind < 0.7) noiseHit(actx.currentTime, 1.8, 0.1, "bandpass", rnd(1500, 2800), 14, undefined, rnd(500, 900));
        else { L.blackT = rnd(1, 2.2); thump(actx.currentTime, 50, 30, 0.4, 0.4); }
    }
    // latido cuando está cerca
    if (L.music && actx) {
        L.music.beatT -= dt;
        if (md < 20 && L.music.beatT <= 0) {
            L.music.beatT = THREE.MathUtils.clamp(md / 18, 0.3, 1.1);
            thump(actx.currentTime, 70, 38, 0.14, 0.6);
            thump(actx.currentTime + 0.17, 62, 34, 0.16, 0.45);
        }
    }
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(L.S, camera);
}

// en el otro lado también ves a tus amigos atrapados (y ellos a ti)
function netLimboSync(dt) {
    const L = limbo;
    if (!netOn || !socket) return;
    L.sendT -= dt;
    if (L.sendT <= 0) {
        L.sendT = 1 / 12;
        socket.volatile.emit("state", {
            x: +L.x.toFixed(2), y: 0, z: +L.z.toFixed(2), yaw: +yaw.toFixed(3), eq: null, dead: false, pu: 0, veh: null, ride: null,
            money: Math.round(cash + bank), w: 0, emp: Math.round(empireValue()), lim: limboEp, see: L.see ? 1 : 0,
            mon: [+L.mon.x.toFixed(2), +L.mon.z.toFixed(2)]
        });
    }
    const players = [myId, ...[...remotes.values()].filter((r) => r.s && r.s.lim === limboEp).map((r) => r.id)].sort();
    for (const r of remotes.values()) {
        const s = r.s;
        if (!s || s.lim !== limboEp) { if (r.h.root.parent === L.S) { L.S.remove(r.h.root); r.h.root.visible = false; } continue; }
        if (r.h.root.parent !== L.S) { L.S.add(r.h.root); r.lx = s.x; r.lz = s.z; }
        const k = Math.min(1, dt * 10), ox = r.lx, oz = r.lz;
        r.lx += (s.x - r.lx) * k; r.lz += (s.z - r.lz) * k;
        r.yaw += wrapAngle(s.yaw - r.yaw) * k;
        const sp = Math.hypot(r.lx - ox, r.lz - oz) / Math.max(dt, 0.001);
        r.h.root.visible = true;
        r.h.root.position.set(r.lx, 0, r.lz);
        r.h.root.rotation.set(0, r.yaw, 0);
        r.phase = (r.phase || 0) + dt * (sp > 0.5 ? (sp > 3.6 ? 11 : 6.5) : 0);
        poseHuman(r.h, { phase: r.phase, move: sp > 0.5 ? 1 : 0, run: sp > 3.6, aim: 0, t: elapsed });
        r.gun.visible = false;
        // la cara la mueve el de id más chico
        if (r.id === players[0] && s.mon) { L.mon.tx = s.mon[0]; L.mon.tz = s.mon[1]; }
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
// "🚐 Minibús · Grande · 8 jugadores"
function carLabel(c) {
    const info = carInfo(c.model);
    const cl = CAR_CLASS[info.cls] || CAR_CLASS.normal;
    const n = carSeatList(c.model).length;
    return cl.icon + " " + info.name + " · " + cl.name + " · " + n + " jugador" + (n === 1 ? "" : "es");
}
// asientos ocupados en el auto de un jugador (el 0 es el del conductor)
function takenSeats(id) {
    const taken = new Set([0]);
    for (const q of remotes.values()) if (q.s && q.s.ride && q.s.ride.id === id) taken.add(q.s.ride.seat);
    return taken;
}
// posición de un asiento en el mundo
function seatWorld(carX, carZ, heading, model, seat) {
    const list = carSeatList(model);
    const [lx, lz, y] = list[seat] || list[list.length - 1];
    return { x: carX + lx * Math.cos(heading) + lz * Math.sin(heading), z: carZ - lx * Math.sin(heading) + lz * Math.cos(heading), y, lx };
}
const damagedCars = new Set();
let burntMat = null;

// El auto en el que vas (manejando o de pasajero)
function inCar() { return vehicle || (ride && ride.car) || null; }

function carMaxHp(c) { return CAR_HP[c.kind] || 260; }

function damageCar(c, amount) {
    if (!c || c.wreck || c.col.truck) return;
    if (c.puppet) { netTo(c.owner, "carHit", { id: c.nid, a: Math.round(amount) }); return; }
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
    removeDriver(c);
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
        const s = driverEye(c);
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
    const taken = takenSeats(r.id);
    const model = r.s.veh.m || modelFor(r.s.veh.k, 0);
    const n = carSeatList(model).length;
    let seat;
    for (let i = 1; i < n; i++) if (!taken.has(i)) { seat = i; break; }
    if (seat === undefined) { toast("El " + carInfo(model).name + " de " + r.name + " está lleno (caben " + n + ")", 2.5); return; }
    const k = r.s.veh.k, info = carInfo(model);
    ride = { id: r.id, seat, name: r.name, model, car: { x: r.x, z: r.z, heading: r.car.rotation.y, speed: 0, kind: k, model, hw: info.hw || CAR_KINDS[k].hw, hl: info.hl || CAR_KINDS[k].hl, armor: 0 } };
    equipped = null;
    reloading = null; reloadInfo = null;
    lookYaw = wrapAngle(yaw - ride.car.heading);
    toast("🚗 Vas de pasajero con " + r.name + " · Saca tu arma (1, 2, 3 o 5) para disparar · F para bajarte", 4.5);
}

function leaveRide(msg) {
    if (!ride) return;
    const c = ride.car;
    const side = seatWorld(0, 0, 0, ride.model, ride.seat).lx < 0 ? -1 : 1;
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
    const sw = seatWorld(c.x, c.z, c.heading, ride.model, ride.seat);
    player.position.set(sw.x, 0, sw.z);
    velocityY = 0;
    playerMoving = false;
    if (elapsed - lastMouseT > 1.5 && c.speed > 4) lookYaw = wrapAngle(lookYaw) * Math.exp(-2 * dt);
}

// Pone a un jugador sentado en un asiento de un auto
function seatRemote(r, carX, carZ, heading, seat, model) {
    const sw = seatWorld(carX, carZ, heading, model, seat);
    const x = sw.x, z = sw.z;
    r.h.root.visible = true;
    r.h.root.position.set(x, sw.y, z);
    r.h.root.rotation.set(0, heading, 0);
    r.tag.visible = true;
    r.x = x; r.z = z;
    poseHuman(r.h, { sit: 1, aim: r.s.eq && r.s.eq !== "grenade" ? 1 : 0, twoHand: true, t: elapsed });
}

// =====================================================================
// INTERFAZ (HUD), RADAR Y MAPA
// =====================================================================
// Barra de salud o armadura (flex = cuánto ancho ocupa)
function makeBar(parent, color, flex) {
    const back = el("div", "flex:" + flex + ";height:9px;background:rgba(23,10,38,.7);border-radius:5px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,241,222,.22);position:relative;", parent);
    const ghost = el("div", "position:absolute;inset:0 auto 0 0;width:100%;background:rgba(255,92,138,.85);transition:width .6s ease .25s;", back);
    const fill = el("div", "position:absolute;inset:0 auto 0 0;width:100%;background:" + color + ";", back);
    return { fill, ghost, back };
}

function createHud() {
    const root = el("div", "position:fixed;inset:0;pointer-events:none;z-index:1000;font-family:'DM Sans',Arial,sans-serif;color:#fff1de;user-select:none;", document.body);
    root.className = "hud";
    hud.root = root;
    hud.flash = el("div", "position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(255,0,0,0) 45%,rgba(200,0,0,.85) 100%);opacity:0;", root);
    hud.cross = el("div", "position:absolute;left:50%;top:50%;width:0;height:0;", root);
    hud.crossBars = [];
    for (let i = 0; i < 4; i++) {
        const v = i < 2;
        hud.crossBars.push(el("div", "position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.6);" + (v ? "width:2px;height:8px;" : "width:8px;height:2px;"), hud.cross));
    }
    hud.crossDot = el("div", "position:absolute;left:-1.5px;top:-1.5px;width:3px;height:3px;border-radius:50%;background:#fff;", hud.cross);
    // marca de impacto (X) y de muerte (X roja más grande)
    hud.hitm = el("div", "position:absolute;left:50%;top:50%;width:0;height:0;opacity:0;", root);
    for (let i = 0; i < 4; i++) {
        const a = 45 + i * 90;
        el("div", "position:absolute;left:-1px;top:-14px;width:2.5px;height:8px;background:currentColor;box-shadow:0 0 0 1px rgba(0,0,0,.45);transform-origin:1px 14px;transform:rotate(" + a + "deg);", hud.hitm);
    }
    // de dónde te están disparando
    hud.dmg = [];
    for (let i = 0; i < 4; i++) {
        hud.dmg.push({ el: el("div", "position:absolute;left:50%;top:50%;width:240px;height:240px;margin:-120px 0 0 -120px;border-radius:50%;border:7px solid transparent;border-top-color:rgba(255,46,46,.85);filter:blur(1.5px);opacity:0;", root), t: 0, pos: null });
    }
    const tr = el("div", "position:absolute;right:22px;top:16px;text-align:right;text-shadow:0 2px 6px rgba(0,0,0,.55);", root);
    tr.className = "hud-tr";
    hud.money = el("div", "font-family:Anton,Impact,sans-serif;font-size:36px;line-height:1;letter-spacing:.01em;color:#fff1de;", tr);
    hud.bank = el("div", "font-size:14px;font-weight:600;opacity:.85;margin-top:3px;", tr);
    hud.clock = el("div", "font-size:14px;font-weight:600;opacity:.85;margin-top:1px;", tr);
    hud.stars = el("div", "display:flex;justify-content:flex-end;gap:3px;margin-top:6px;height:30px;", tr);
    hud.starEls = [];
    for (let i = 0; i < 5; i++) hud.starEls.push(el("span", "font-size:28px;line-height:30px;transition:color .2s,text-shadow .2s;", hud.stars, "★"));
    hud.alarm = el("div", "font-size:15px;font-weight:700;color:#ffb547;margin-top:2px;", tr);

    hud.empire = el("div", "font-size:13px;font-weight:600;color:#ffb547;margin-top:4px;opacity:.9;", tr);
    hud.room = el("div", "font-size:13px;font-weight:600;color:#35e0d0;margin-top:2px;", tr);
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
        "WASD mover · Shift correr · Espacio saltar · Clic disparar (sin arma: golpear) · Clic der. apuntar · 1-6 armas · Q guardar · R recargar\nH curar · E usar · F auto · V cámara del auto · M mapa · P teléfono · Tab banda · G gráficos · Y silenciador");

    // radar
    hud.radar = el("canvas", "position:absolute;left:22px;bottom:52px;width:200px;height:200px;border-radius:50%;box-shadow:0 0 0 3px rgba(23,10,38,.85),0 0 0 4px rgba(255,241,222,.25),0 8px 22px rgba(0,0,0,.45);", root);
    hud.radar.width = 200;
    hud.radar.height = 200;
    hud.radarCtx = hud.radar.getContext("2d");

    const stats = el("div", "position:absolute;left:22px;bottom:18px;width:200px;display:flex;gap:6px;", root);
    hud.hp = makeBar(stats, "#35e0d0", 3);
    hud.ar = makeBar(stats, "#9db4ff", 2);

    const wbox = el("div", "position:absolute;right:24px;bottom:20px;text-align:right;text-shadow:0 2px 6px rgba(0,0,0,.55);", root);
    wbox.className = "hud-wbox";
    hud.wname = el("div", "font-size:15px;font-weight:700;opacity:.9;", wbox);
    const ammo = el("div", "font-family:Anton,Impact,sans-serif;line-height:1;margin-top:2px;", wbox);
    hud.ammoBig = el("span", "font-size:52px;", ammo);
    hud.ammoSmall = el("span", "font-size:24px;opacity:.6;margin-left:6px;", ammo);
    hud.wbar = el("div", "height:4px;width:180px;margin:6px 0 0 auto;background:rgba(255,241,222,.18);border-radius:2px;overflow:hidden;", wbox);
    hud.wbarFill = el("div", "height:100%;width:0;background:#ffb547;", hud.wbar);
    hud.items = el("div", "display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap;margin-top:9px;max-width:46vw;margin-left:auto;", wbox);

    // aviso de llamada a la policía
    hud.call = el("div", "position:absolute;left:50%;top:9%;transform:translateX(-50%);background:rgba(170,0,0,.85);border:2px solid #fff;padding:10px 18px;border-radius:12px;text-align:center;display:none;", root);
    el("div", "font-size:20px;font-weight:bold;", hud.call, "📞 ¡ESTÁN LLAMANDO A LA POLICÍA!");
    el("div", "font-size:13px;margin:4px 0 6px;", hud.call, "Apunta a la persona marcada con ! para que cuelgue");
    const cb = el("div", "height:10px;background:rgba(0,0,0,.5);border-radius:5px;overflow:hidden;", hud.call);
    hud.callFill = el("div", "height:100%;width:0%;background:#fff;", cb);

    hud.prompt = el("div", "position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:rgba(23,10,38,.78);backdrop-filter:blur(6px);padding:10px 18px;border-radius:12px;font-size:17px;font-weight:600;opacity:0;transition:opacity .15s;text-align:center;max-width:80vw;box-shadow:0 0 0 1px rgba(255,241,222,.16),0 8px 24px rgba(0,0,0,.35);", root);
    hud.toast = el("div", "position:absolute;left:50%;top:20%;transform:translateX(-50%);background:rgba(23,10,38,.8);backdrop-filter:blur(6px);padding:11px 20px 11px 18px;border-left:4px solid #35e0d0;border-radius:10px;font-size:18px;font-weight:600;opacity:0;transition:opacity .25s;text-align:center;max-width:80vw;box-shadow:0 8px 24px rgba(0,0,0,.35);", root);

    hud.hold = el("div", "position:absolute;left:50%;bottom:30%;transform:translateX(-50%);width:360px;display:none;text-align:center;", root);
    hud.holdLabel = el("div", "font-weight:bold;margin-bottom:4px;text-shadow:0 1px 3px #000;", hud.hold);
    const hb = el("div", "height:16px;background:rgba(0,0,0,.6);border:2px solid #fff;border-radius:8px;overflow:hidden;", hud.hold);
    hud.holdFill = el("div", "height:100%;width:0%;background:#e5c44d;", hb);

    hud.hint = el("div", "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.75);padding:16px 26px;border-radius:12px;font-size:20px;display:none;", root, "Haz clic para volver al juego");

    hud.death = el("div", "position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(23,10,38,.35),rgba(80,8,30,.82));backdrop-filter:grayscale(.85) blur(2px);display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;", root);
    el("div", "font-family:Anton,Impact,sans-serif;font-size:min(110px,16vw);line-height:1;letter-spacing:.02em;color:#ff5c8a;text-shadow:0 6px 30px rgba(0,0,0,.5);", hud.death, "Te derrotaron");
    hud.deathText = el("div", "font-size:18px;font-weight:600;margin-top:14px;max-width:80vw;opacity:.9;", hud.death);

    hud.panel = el("div", "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(600px,94vw);max-height:84vh;overflow:auto;background:linear-gradient(180deg,rgba(32,16,48,.97),rgba(18,10,28,.97));border-radius:18px;padding:20px 22px;display:none;pointer-events:auto;box-shadow:0 0 0 1px rgba(255,241,222,.14),0 30px 80px rgba(0,0,0,.55);", root);
    hud.panel.className = "game-panel";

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

let hitmT = 0;
function hitMarker(kill) {
    if (!hud.hitm) return;
    hitmT = kill ? 0.42 : 0.2;
    hud.hitm.style.color = kill ? "#ff3b5c" : "#fff1de";
    hud.hitm.style.transform = "scale(" + (kill ? 1.35 : 1) + ")";
    if (actx) {
        if (kill) { tone(1300, 0.06, 0.05, "square"); tone(820, 0.12, 0.05, "square", 0.05); }
        else tone(1750, 0.035, 0.04, "square");
    }
}
function damageIndicator(pos) {
    if (!hud.dmg) return;
    let slot = hud.dmg[0];
    for (const d of hud.dmg) if (d.t < slot.t) slot = d;
    slot.t = 1;
    slot.pos = { x: pos.x, z: pos.z };
}
function updateHitMarks(dt) {
    hitmT = Math.max(0, hitmT - dt);
    hud.hitm.style.opacity = Math.min(1, hitmT * 7);
    const cp = camera.position, fx = -Math.sin(viewYaw), fz = -Math.cos(viewYaw), rx = Math.cos(viewYaw), rz = -Math.sin(viewYaw);
    for (const d of hud.dmg) {
        if (d.t <= 0) continue;
        d.t = Math.max(0, d.t - dt * 0.9);
        const dx = d.pos.x - cp.x, dz = d.pos.z - cp.z;
        const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
        d.el.style.transform = "rotate(" + ang.toFixed(3) + "rad)";
        d.el.style.opacity = Math.min(1, d.t * 1.6).toFixed(2);
    }
}

function updateHud(dt) {
    setText(hud.money, fmt(cash));
    setText(hud.bank, "Banco " + fmt(bank));
    const hpw = Math.max(0, health) + "%", arw = Math.max(0, armor) + "%";
    if (hud.hp.fill.style.width !== hpw) { hud.hp.fill.style.width = hpw; hud.hp.ghost.style.width = hpw; }
    if (hud.ar.fill.style.width !== arw) { hud.ar.fill.style.width = arw; hud.ar.ghost.style.width = arw; }
    hud.hp.fill.style.background = health < 30 && Math.floor(elapsed * 3) % 2 ? "#ff5c8a" : "#35e0d0";
    updateHitMarks(dt);

    // estrellas de búsqueda
    if (wanted > 0) {
        const hidden = copsActive && elapsed - lastSeenAt > 2.5;
        const blink = hidden && Math.floor(elapsed * 3) % 2 === 0;
        hud.stars.style.display = "flex";
        hud.starEls.forEach((st, i) => {
            const on = i < wanted;
            st.style.color = !on ? "rgba(255,241,222,.22)" : blink ? "rgba(255,241,222,.45)" : "#ffb547";
            st.style.textShadow = on && !blink ? "0 0 12px rgba(255,181,71,.75),0 2px 4px rgba(0,0,0,.6)" : "0 2px 4px rgba(0,0,0,.5)";
        });
        if (!copsActive && dispatchAt >= 0) {
            const s = Math.max(0, Math.ceil(dispatchAt - elapsed));
            setText(hud.alarm, "🚨 La policía llegará en 0:" + String(s).padStart(2, "0"));
        } else if (hidden) {
            setText(hud.alarm, "La policía te está buscando… ¡escóndete!");
        } else {
            setText(hud.alarm, "¡Te persiguen!");
        }
    } else {
        hud.stars.style.display = "none";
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
    // arma y munición (o velocímetro si vas manejando)
    let wn = "Sin arma", big = "", small = "", bar = 0, barCol = "#ffb547";
    const ammoOf = (k) => inv.mag[k] + "|" + inv.reserve[k];
    if (vehicle) {
        const hpk = vehicle.hp === undefined ? 1 : vehicle.hp / carMaxHp(vehicle);
        wn = equipped ? WEAPONS[equipped].name + "  " + ammoOf(equipped).replace("|", " / ") : "Auto";
        big = String(Math.round(Math.abs(vehicle.speed) * 3.6));
        small = "km/h";
        bar = Math.max(0, hpk); barCol = hpk < 0.3 ? "#ff5c8a" : "#35e0d0";
    } else if (ride) {
        wn = "Pasajero de " + ride.name;
        if (equipped) { big = String(inv.mag[equipped]); small = "/ " + inv.reserve[equipped]; bar = inv.mag[equipped] / WEAPONS[equipped].mag; }
    } else if (equipped === "grenade") { wn = "Granada"; big = String(inv.grenades); small = ""; }
    else if (equipped) {
        const w = WEAPONS[equipped];
        wn = w.name + (silenced() ? " · silenciada" : "") + (reloading ? " · recargando" : "");
        big = String(inv.mag[equipped]); small = "/ " + inv.reserve[equipped];
        bar = inv.mag[equipped] / w.mag;
        if (inv.mag[equipped] <= Math.max(2, w.mag * 0.2)) barCol = "#ff5c8a";
    }
    setText(hud.wname, wn);
    setText(hud.ammoBig, big);
    setText(hud.ammoSmall, small);
    hud.ammoBig.style.color = barCol === "#ff5c8a" && !vehicle ? "#ff5c8a" : "#fff1de";
    hud.wbar.style.display = big ? "block" : "none";
    hud.wbarFill.style.width = (bar * 100).toFixed(1) + "%";
    hud.wbarFill.style.background = barCol;
    const L = inv.loot || { joyas: 0, mercancia: 0 };
    const chips = [["4", "Granadas", inv.grenades], ["H", "Botiquines", inv.medkits], ["", "Cargas", inv.bombs]];
    if (inv.silencer) chips.push(["Y", "Silenciador", inv.silOn ? "puesto" : "quitado"]);
    if (L.joyas + L.mercancia > 0) chips.push(["", "Bolsa", fmt(L.joyas + L.mercancia)]);
    const key = chips.map((c) => c.join(":")).join("|");
    if (hud.items.dataset.k !== key) {
        hud.items.dataset.k = key;
        hud.items.innerHTML = "";
        for (const [k, label, v] of chips) {
            const c = el("span", "display:inline-flex;align-items:center;gap:6px;background:rgba(23,10,38,.62);padding:3px 9px 3px 4px;border-radius:7px;font-size:12px;font-weight:600;box-shadow:0 0 0 1px rgba(255,241,222,.14);", hud.items);
            if (k) el("b", "display:inline-block;min-width:17px;padding:0 4px;border-radius:4px;background:#fff1de;color:#170a26;font-size:11px;text-align:center;", c, k);
            else c.style.paddingLeft = "9px";
            el("span", "opacity:.8;", c, label);
            el("span", "", c, String(v));
        }
    }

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
    { name: "Silenciador para pistola", desc: "Los balazos casi no se oyen: la gente de lejos no se entera y no hace saltar alarmas. Ponlo o quítalo con Y.", price: 1800,
      state: () => inv.silencer ? "Ya lo tienes (Y para ponerlo/quitarlo)" : null,
      buy: () => { inv.silencer = true; inv.silOn = true; refreshSilencer(); } },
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
    const btn = el("button", "padding:8px 14px;border-radius:10px;border:none;font:700 14px 'DM Sans',sans-serif;cursor:pointer;min-width:110px;color:#170a26;", parent, label);
    if (!enabled) {
        btn.disabled = true;
        btn.style.background = "rgba(255,241,222,.12)";
        btn.style.color = "rgba(255,241,222,.5)";
        btn.style.cursor = "not-allowed";
    } else {
        btn.style.background = color === "#8ecbff" ? "#35e0d0" : (color || "#ffb547");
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
    if (render === renderPhone) { openPhone(phoneTab === "imperio" ? "home" : phoneTab); return; }
    if (dead) return;
    closePhone();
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
    closePhone();
    if (safePad || amigoTalk) {
        safePad = null; amigoTalk = null;
        Object.assign(hud.panel.style, { width: "min(600px,94vw)", top: "50%", bottom: "auto", transform: "translate(-50%,-50%)" });
    }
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
        const rc = nearestRemoteCar(), rm = rc.s.veh.m, free = carSeatList(rm).length - 1 - takenSeats(rc.id).size + 1;
        setText(hud.prompt, "F: Subirte de pasajero con " + rc.name + " · " + carInfo(rm).name + " (" + Math.max(0, free) + " lugares libres)");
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
        setText(hud.prompt, "F: Subirte · " + carLabel(nearestCar()));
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
    pos.x = THREE.MathUtils.clamp(pos.x, -WALK_MAX, WALK_MAX);
    pos.z = THREE.MathUtils.clamp(pos.z, -WALK_MAX, WALK_MAX);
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
    recoilYaw *= Math.exp(-dt * 9);
    camera.rotation.order = "YXZ";
    camera.rotation.set(camPitch + recoilPitch, viewYaw + recoilYaw, 0);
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
    // espera a que carguen los personajes y los edificios (máximo 15 segundos)
    const loadingEl = document.getElementById("loading");
    if (loadingEl) loadingEl.hidden = false;
    await Promise.race([Promise.all([kitReady, genteReady, edifReady, palmReady, autosReady]), new Promise((r) => setTimeout(r, 15000))]);
    if (loadingEl) loadingEl.hidden = true;
    loadGame();
    ensureStartAmmo();

    menuScreen.hidden = true;
    gameScreen.hidden = false;
    if (oldMoney) oldMoney.style.display = "none";
    initAudio();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe9c4ad);
    scene.fog = new THREE.Fog(0xe6c2ab, 80, 380);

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
    worldBuilding = true;
    createCity();
    worldBuilding = false;
    registerSyncObjects();
    createAmigo();
    applyShadows(scene);
    mapCanvas = buildMapCanvas();
    buildViewModels();
    refreshSilencer();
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
                    (h.meshes || [h.mesh]).forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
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

// =====================================================================
// CLIMA: despejado, nublado, lluvia, tormenta con rayos y neblina.
// Cambia cada 3 minutos y es igual para todos los jugadores (sale de la hora).
// =====================================================================
const WEATHERS = [
    { id: "despejado", name: "☀️ Despejado", cloud: 0, rain: 0, storm: 0, fog: 0 },
    { id: "nublado", name: "⛅ Nublado", cloud: 0.75, rain: 0, storm: 0, fog: 0.15 },
    { id: "lluvia", name: "🌧 Lluvia", cloud: 0.9, rain: 0.65, storm: 0, fog: 0.3 },
    { id: "tormenta", name: "⛈ Tormenta", cloud: 1, rain: 1, storm: 1, fog: 0.4 },
    { id: "neblina", name: "🌫 Neblina", cloud: 0.55, rain: 0, storm: 0, fog: 1 }
];
// más días soleados que malos, como en Miami
const WEATHER_BAG = [0, 0, 0, 1, 0, 2, 1, 0, 3, 0, 4, 1, 2, 0, 0, 1];
const WEATHER_SLOT = 180000;   // 3 minutos
const W = { cur: { cloud: 0, rain: 0, storm: 0, fog: 0 }, idx: -1, base: null, rain: null, flashT: 0, nextBolt: 0, wet: [], rainGain: null };

function weatherNow() {
    const slot = Math.floor(netNow() / WEATHER_SLOT);
    const h = Math.abs(Math.imul(slot ^ 0x5bd1e995, 2654435761) >>> 0);
    return WEATHER_BAG[h % WEATHER_BAG.length];
}

function initWeather() {
    W.base = {
        sun: sun.intensity, hemi: hemi.intensity, top: sky.material.uniforms.top.value.clone(), mid: sky.material.uniforms.mid.value.clone(),
        bottom: sky.material.uniforms.bottom.value.clone(), bg: scene.background.clone(), fog: scene.fog.color.clone(),
        near: scene.fog.near, far: scene.fog.far, env: scene.environmentIntensity || 0.5
    };
    W.clouds = [];
    scene.traverse((o) => { if (o.isSprite && o.userData.cloud) W.clouds.push(o); });
    W.cloudMat = W.clouds.length ? W.clouds[0].material : null;
    W.cloudColor = W.cloudMat ? W.cloudMat.color.clone() : null;
    // materiales del piso que se ven mojados con la lluvia
    scene.traverse((o) => {
        if (o.isMesh && o.material && o.material.normalMap && o.material.roughness > 0.8 && !W.wet.includes(o.material)) W.wet.push(o.material);
    });
    // gotas de lluvia: rayitas que caen alrededor de la cámara
    const N = 2600, pos = new Float32Array(N * 6);
    W.drops = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        W.drops[i * 3] = (Math.random() - 0.5) * 60;
        W.drops[i * 3 + 1] = Math.random() * 30;
        W.drops[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    W.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xbfd4e8, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    W.rain.frustumCulled = false;
    scene.add(W.rain);
    W.idx = weatherNow();
    Object.assign(W.cur, WEATHERS[W.idx]);
    W.shown = W.idx;
}

function startRainSound() {
    if (!actx || W.rainGain) return;
    const len = actx.sampleRate * 2, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = actx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const f = actx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.4;
    W.rainGain = actx.createGain(); W.rainGain.gain.value = 0;
    src.connect(f).connect(W.rainGain).connect(actx.destination);
    src.start();
}

// =====================================================================
// HORA DEL DÍA: amanecer rosado, mediodía brillante, tarde dorada,
// atardecer naranja y noche azul con el neón encendido.
// Un día dura 24 minutos (el día 18 y la noche 6) y es igual para todos.
// =====================================================================
const DAY_MS = 24 * 60000;
let dayOverride = null;   // para probar: una hora fija (0-24)
// [hora, color del sol, fuerza del sol, cielo arriba, horizonte, abajo, neblina, luz del cielo, luz del suelo, fuerza ambiente, exposición, tono (r,g,b), noche]
const DAY_KEYS = [
    [0, 0x7f93d6, 0.55, 0x070c24, 0x23214a, 0x1d1a33, 0x1f1d36, 0x5566b0, 0x2e2634, 0.74, 1.18, [0.92, 0.96, 1.1], 1],
    [4.6, 0x7f93d6, 0.55, 0x0a1230, 0x2c2752, 0x241f3a, 0x262340, 0x5566b0, 0x2e2634, 0.74, 1.18, [0.92, 0.96, 1.1], 1],
    [5.6, 0x9a8fc8, 0.35, 0x24305e, 0x8a6076, 0x6a4c5c, 0x6e5468, 0x6f75b4, 0x47343c, 0.62, 1.08, [1.0, 0.95, 1.02], 0.7],
    [6.4, 0xff8a4e, 1.5, 0x46619c, 0xffa77c, 0xe8a58a, 0xe6a48e, 0x8d9cc7, 0x7a5a4a, 0.75, 1.02, [1.08, 0.97, 0.92], 0.15],
    [8.0, 0xffcf9e, 2.7, 0x3274c8, 0xf7c8a8, 0xe9bb9a, 0xe8c2aa, 0xb6cdea, 0x9a7458, 0.98, 1.0, [1.06, 0.99, 0.95], 0],
    [12.5, 0xfff0dc, 3.4, 0x2a78d4, 0xf4d2bd, 0xe6c2a4, 0xe8cbb6, 0xc4dbf4, 0xa07c60, 1.1, 1.0, [1.03, 1.0, 0.98], 0],
    [16.3, 0xffc888, 3.3, 0x2b6cc6, 0xf8c49e, 0xeaab86, 0xebbb9a, 0xb7c8e2, 0xa47250, 1.06, 1.0, [1.09, 0.98, 0.9], 0],
    [18.2, 0xff9150, 2.4, 0x34509e, 0xff9a6e, 0xe38c70, 0xe2967a, 0xa196c4, 0x8a5440, 0.82, 1.02, [1.13, 0.95, 0.88], 0.05],
    [19.0, 0xff6a38, 1.2, 0x2c3a86, 0xff7d64, 0xb86a6c, 0xbc7072, 0x8f84bc, 0x5c3a3a, 0.7, 1.05, [1.12, 0.93, 0.92], 0.3],
    [19.7, 0x9a8fc8, 0.35, 0x1a255e, 0x7c4c86, 0x4e3a5c, 0x54405e, 0x6670b4, 0x3a2a35, 0.62, 1.1, [1.0, 0.94, 1.06], 0.8],
    [20.6, 0x7f93d6, 0.55, 0x0b1335, 0x2e2a5a, 0x241f3a, 0x29264a, 0x5566b0, 0x2e2634, 0.74, 1.18, [0.92, 0.96, 1.1], 1],
    [24, 0x7f93d6, 0.55, 0x070c24, 0x23214a, 0x1d1a33, 0x1f1d36, 0x5566b0, 0x2e2634, 0.74, 1.18, [0.92, 0.96, 1.1], 1]
];
const DAY = { hour: 12, night: 0, bright: 1, warm: new THREE.Vector3(1.06, 0.99, 0.95), cloud: new THREE.Color(0xfff1dc), indoor: 0, shownHour: -1 };
const SUN_UP = 6.1, SUN_DOWN = 19.4;
const _dc1 = new THREE.Color(), _dc2 = new THREE.Color(), _moonDir = new THREE.Vector3(-0.45, 0.72, -0.53).normalize();

// la hora que corre igual para todos; el día pasa más lento que la noche
function dayHour() {
    if (dayOverride !== null) return dayOverride;
    const p = ((netNow() + 7 * 60000) % DAY_MS) / DAY_MS;   // 0..1 (hora del servidor: igual para todos)
    // 0..0.75 = de 6:00 a 20:00 ; 0.75..1 = de 20:00 a 6:00
    return p < 0.75 ? 6 + (p / 0.75) * 14 : (20 + ((p - 0.75) / 0.25) * 10) % 24;
}

function dayLerpColor(out, a, b, t) { return out.setHex(a).lerp(_dc2.setHex(b), t); }

function updateDay(dt) {
    const h = dayHour();
    DAY.hour = h;
    let i = 0;
    while (i < DAY_KEYS.length - 2 && DAY_KEYS[i + 1][0] <= h) i++;
    const A = DAY_KEYS[i], Bk = DAY_KEYS[i + 1];
    const t = THREE.MathUtils.smoothstep(h, A[0], Bk[0]);
    const B = W.base;
    dayLerpColor(sun.color, A[1], Bk[1], t);
    B.sun = lerpN(A[2], Bk[2], t);
    dayLerpColor(B.top, A[3], Bk[3], t);
    dayLerpColor(B.mid, A[4], Bk[4], t);
    dayLerpColor(B.bottom, A[5], Bk[5], t);
    dayLerpColor(B.fog, A[6], Bk[6], t);
    B.bg.copy(B.fog);
    dayLerpColor(hemi.color, A[7], Bk[7], t);
    dayLerpColor(hemi.groundColor, A[8], Bk[8], t);
    B.hemi = lerpN(A[9], Bk[9], t);
    renderer.toneMappingExposure = lerpN(A[10], Bk[10], t);
    DAY.warm.set(lerpN(A[11][0], Bk[11][0], t), lerpN(A[11][1], Bk[11][1], t), lerpN(A[11][2], Bk[11][2], t));
    DAY.night = lerpN(A[12], Bk[12], t);
    DAY.bright = 0.25 + 0.75 * (1 - DAY.night);
    B.env = 0.5 * (0.25 + 0.75 * (1 - DAY.night));
    DAY.cloud.copy(W.cloudColor || _dc1.setHex(0xfff1dc)).lerp(_dc1.setHex(0x3a3d5c), DAY.night * 0.85);
    if (h > 17 && h < 19.6) DAY.cloud.lerp(_dc1.setHex(0xff9a7a), 0.35 * (1 - Math.abs(h - 18.5) / 1.2));
    // dirección del sol: sale por el este, sube y se mete por el oeste; de noche alumbra la luna
    if (h > SUN_UP - 0.3 && h < SUN_DOWN + 0.3) {
        const a = THREE.MathUtils.clamp((h - SUN_UP) / (SUN_DOWN - SUN_UP), 0, 1) * Math.PI;
        const el = Math.max(0.05, Math.sin(a) * 1.08);
        SUN_DIR.set(Math.cos(a) * Math.cos(el), Math.sin(el), 0.42 * Math.cos(el) + 0.12).normalize();
        sky.material.uniforms.sunTint.value.copy(sun.color).multiplyScalar(0.95);
    } else {
        SUN_DIR.copy(_moonDir);
        sky.material.uniforms.sunTint.value.setRGB(0.55, 0.6, 0.75);
    }
    // adentro de las tiendas y el banco hay luz de lámparas aunque sea de noche
    const pp = camera.position;
    let inside = 0;
    for (const sh of shops) {
        const b = sh.bounds;
        if (b && pp.x > b.minX && pp.x < b.maxX && pp.z > b.minZ && pp.z < b.maxZ && pp.y < (b.maxY || 6) + 3) { inside = 1; break; }
    }
    DAY.indoor += (inside - DAY.indoor) * Math.min(1, dt * 3);
    if (DAY.indoor > 0.01) {
        const k = DAY.indoor * DAY.night;
        B.hemi = lerpN(B.hemi, 1.05, k);
        hemi.color.lerp(_dc1.setHex(0xfff2e0), k);
        hemi.groundColor.lerp(_dc1.setHex(0x9a8a78), k);
        renderer.toneMappingExposure = lerpN(renderer.toneMappingExposure, 1.0, k);
    }
    // dentro del cabaret: luz morada y rosa, casi nada de sol
    if (cabaret && cabaret.inside > 0.01) {
        const k = cabaret.inside;
        B.sun *= 1 - 0.85 * k;
        B.hemi = lerpN(B.hemi, 1.6, k);
        hemi.color.lerp(_dc1.setHex(0xffb8e8), k);
        hemi.groundColor.lerp(_dc1.setHex(0x8a4a9a), k);
        renderer.toneMappingExposure = lerpN(renderer.toneMappingExposure, 1.2, k);
    }
    // neón, letreros y ventanas
    for (const e of nightMats) {
        const v = lerpN(e.day, e.night, DAY.night);
        if (e.u) e.u.value = v; else e.m.emissiveIntensity = v;
    }
    if (lampGlow) { lampGlow.visible = DAY.night > 0.02; lampGlow.material.opacity = 0.85 * DAY.night; }
    if (towerBeacons) towerBeacons.visible = (elapsed % 1.6) < 0.5;
    // faros del auto en el que vas
    const c = typeof inCar === "function" ? inCar() : null;
    if (headLight) {
        if (c && DAY.night > 0.2 && c.mesh) {
            const fx = -Math.sin(c.heading), fz = -Math.cos(c.heading);
            headLight.position.set(c.x + fx * (c.hl - 0.2), 0.95, c.z + fz * (c.hl - 0.2));
            headLight.target.position.set(c.x + fx * 22, 0, c.z + fz * 22);
            headLight.intensity = 60 * DAY.night;
        } else headLight.intensity = 0;
    }
    // reloj en pantalla
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
    const key = hh * 100 + mm;
    if (DAY.shownHour !== key && hud && hud.clock) {
        DAY.shownHour = key;
        const icon = h >= 20 || h < 5.5 ? "🌙" : (h < 7.5 ? "🌅" : (h < 17 ? "☀️" : "🌇"));
        hud.clock.textContent = icon + " " + String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    }
}

const _wc = new THREE.Color();
function updateWeather(dt) {
    if (!W.base) { if (sun && sky && scene.fog) initWeather(); else return; }
    updateDay(dt);
    const target = WEATHERS[weatherNow()];
    if (W.idx !== WEATHERS.indexOf(target)) {
        W.idx = WEATHERS.indexOf(target);
        toast("Clima: " + target.name, 3);
    }
    // cambio suave (unos 20 segundos)
    const k = Math.min(1, dt * 0.12);
    for (const key of ["cloud", "rain", "storm", "fog"]) W.cur[key] += (target[key] - W.cur[key]) * k;
    const { cloud, rain, storm, fog } = W.cur, B = W.base;
    const dim = DAY.bright;   // de noche las nubes y la neblina también se oscurecen

    // rayos
    W.flashT = Math.max(0, W.flashT - dt);
    if (storm > 0.6 && elapsed > W.nextBolt) {
        W.nextBolt = elapsed + rnd(5, 14);
        W.flashT = 0.35;
        const delay = rnd(0.4, 2.2);
        setTimeout(() => { noiseBurst(2.2, 0.7, 180); noiseBurst(0.6, 0.5, 900); }, delay * 1000);
    }
    const flash = W.flashT > 0 ? (Math.sin(W.flashT * 60) > 0 ? 1 : 0.3) * (W.flashT / 0.35) : 0;

    // luz y cielo
    sun.intensity = B.sun * (1 - 0.8 * cloud) + flash * 3;
    hemi.intensity = B.hemi * (1 - 0.3 * cloud - 0.2 * storm) + flash * 2.5;
    scene.environmentIntensity = B.env * (1 - 0.4 * cloud);
    const U = sky.material.uniforms;
    U.top.value.copy(B.top).lerp(_wc.setHex(0x7d8794).multiplyScalar(dim), cloud * 0.8);
    U.mid.value.copy(B.mid).lerp(_wc.setHex(0xa9b0b8).multiplyScalar(dim), cloud * 0.85);
    U.bottom.value.copy(B.bottom).lerp(_wc.setHex(0x9aa1a8).multiplyScalar(dim), cloud * 0.85);
    if (flash) { U.top.value.lerp(_wc.setHex(0xe8ecff), flash * 0.6); U.mid.value.lerp(_wc.setHex(0xf2f4ff), flash * 0.6); }
    scene.background.copy(B.bg).lerp(_wc.setHex(0xa3aab2).multiplyScalar(dim), cloud * 0.85);
    scene.fog.color.copy(B.fog).lerp(_wc.setHex(0xa8afb6).multiplyScalar(dim), Math.max(cloud * 0.8, fog));
    scene.fog.near = B.near * (1 - 0.8 * fog);
    scene.fog.far = B.far * (1 - 0.62 * fog);
    if (W.cloudMat) {
        W.cloudMat.color.copy(DAY.cloud).lerp(_wc.setHex(0x6d737b).multiplyScalar(dim), cloud * 0.9);
        W.cloudMat.opacity = 0.85 + 0.15 * cloud;
    }
    if (post && post.comp) {
        const wm = DAY.warm;
        post.comp.u.sat.value = (1.14 + 0.06 * DAY.night) - 0.3 * cloud;
        post.comp.u.warm.value.set(wm.x - 0.1 * cloud, wm.y - 0.02 * cloud, wm.z + 0.07 * cloud);
        post.comp.u.bloomK.value = 0.4 + 0.75 * DAY.night;
        post.bright.u.thr.value = 1.15 - 0.4 * DAY.night;
    }
    sky.material.uniforms.night.value = DAY.night * (1 - cloud * 0.9);
    // piso mojado (refleja más)
    for (const m of W.wet) m.roughness = 0.93 - 0.55 * rain;

    // gotas
    const a = Math.min(1, rain * 1.3);
    W.rain.material.opacity = 0.7 * a;
    W.rain.visible = a > 0.02;
    if (W.rain.visible) {
        const n = Math.floor(W.drops.length / 3 * a), pos = W.rain.geometry.attributes.position.array, cp = camera.position;
        const fall = (24 + 10 * storm) * dt, wind = 3 * storm * dt, len = 0.9 + storm * 0.4;
        for (let i = 0; i < W.drops.length / 3; i++) {
            const j = i * 3;
            W.drops[j + 1] -= fall;
            W.drops[j] += wind;
            if (W.drops[j + 1] < -2) { W.drops[j + 1] += 30; W.drops[j] = (Math.random() - 0.5) * 60; W.drops[j + 2] = (Math.random() - 0.5) * 60; }
            const o = i * 6;
            if (i >= n) { pos[o] = pos[o + 3] = 0; pos[o + 1] = pos[o + 4] = -999; pos[o + 2] = pos[o + 5] = 0; continue; }
            // las gotas siguen a la cámara (dan la vuelta en una caja de 60 m)
            const x = cp.x + ((W.drops[j] - cp.x) % 60 + 90) % 60 - 30, z = cp.z + ((W.drops[j + 2] - cp.z) % 60 + 90) % 60 - 30;
            const y = cp.y - 8 + W.drops[j + 1];
            pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
            pos[o + 3] = x - wind * 4; pos[o + 4] = y + len; pos[o + 5] = z;
        }
        W.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (actx) {
        startRainSound();
        if (W.rainGain) W.rainGain.gain.value = 0.09 * rain * (inCar() ? 0.5 : 1);
    }
}

// =====================================================================
// PLAYA ESTILO MIAMI alrededor de la ciudad (la ciudad es una isla):
// malecón de madera, arena, palmeras, casetas de salvavidas de colores,
// sombrillas, camastros y el mar con olas y espuma.
// =====================================================================
const SHORE = CITY_HALF + 62;       // donde empieza el agua
const WALK_MAX = SHORE + 5;         // hasta donde puedes meterte al agua
let seaMat = null, foam = null;

function createBeach() {
    // arena (debajo del pasto de la ciudad, se ve afuera)
    // (con hueco en la rampa del sótano del banco, si no se ve como una pared al bajar)
    const sand = planeWithHole(SHORE * 2 + 4, SHORE * 2 + 4, 0, 0, BANK_HOLE,
        pbrMat("arena", (SHORE * 2) / 3, (SHORE * 2) / 3, { color: new THREE.Color(2.05, 1.85, 1.5), roughness: 0.95 }), -0.08);
    sand.receiveShadow = true;
    // arena mojada en la orilla
    const wet = new THREE.MeshStandardMaterial({ color: 0xc9ae86, roughness: 0.35, metalness: 0.05 });
    const ring = (inner, outer, y, m) => {
        for (const s of [-1, 1]) {
            const a = new THREE.Mesh(new THREE.PlaneGeometry(outer * 2, outer - inner), m);
            a.rotation.x = -Math.PI / 2; a.position.set(0, y, s * (inner + outer) / 2); scene.add(a);
            const b = new THREE.Mesh(new THREE.PlaneGeometry(outer - inner, inner * 2), m);
            b.rotation.x = -Math.PI / 2; b.position.set(s * (inner + outer) / 2, y, 0); scene.add(b);
        }
    };
    ring(SHORE - 7, SHORE + 2, -0.075, wet);

    // mar: turquesa en la orilla, azul profundo lejos (color según la distancia a la orilla)
    seaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.15, envMapIntensity: 1.5, fog: false });
    seaMat.normalMap = waterNormals();
    seaMat.normalScale = new THREE.Vector2(0.55, 0.55);
    seaMat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = { value: 0 };
        sh.uniforms.uShore = { value: SHORE };
        seaMat.userData.sh = sh;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSeaW;")
            .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvSeaW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSeaW;\nuniform float uTime;\nuniform float uShore;")
            .replace("#include <color_fragment>", `#include <color_fragment>
                float dd = max(abs(vSeaW.x), abs(vSeaW.z)) - uShore;
                vec3 shallow = vec3(0.25, 0.86, 0.82), mid = vec3(0.05, 0.55, 0.72), deep = vec3(0.02, 0.22, 0.42);
                vec3 sc = mix(shallow, mid, smoothstep(0.0, 45.0, dd));
                sc = mix(sc, deep, smoothstep(45.0, 260.0, dd));
                diffuseColor.rgb = sc;
                if (vSeaW.x > -59.5 && vSeaW.x < -54.9 && vSeaW.z > -46.1 && vSeaW.z < -27.9) discard;`)
;
    };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.3;
    sea.receiveShadow = true;
    scene.add(sea);
    seaMat.normalMap.repeat.set(380, 380);

    // espuma de las olas (sube y baja en la orilla)
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false });
    foam = new THREE.Group();
    for (const s of [-1, 1]) {
        const a = new THREE.Mesh(new THREE.PlaneGeometry(SHORE * 2 + 8, 1.6), foamMat);
        a.rotation.x = -Math.PI / 2; a.position.set(0, 0, s * SHORE); foam.add(a);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6, SHORE * 2 + 8), foamMat);
        b.rotation.x = -Math.PI / 2; b.position.set(s * SHORE, 0, 0); foam.add(b);
    }
    foam.position.y = -0.06;
    foam.userData.mat = foamMat;
    scene.add(foam);

    // malecón de madera alrededor de la ciudad
    const deck = pbrMat("madera", 1, 1, { color: 0xd8b48c, roughness: 0.7 });
    const W0 = CITY_HALF + 1, W1 = CITY_HALF + 7;
    for (const s of [-1, 1]) {
        for (const horiz of [true, false]) {
            const len = W1 * 2;
            const m = deck.clone();
            m.map = deck.map.clone(); m.normalMap = deck.normalMap.clone();
            m.map.repeat.set(horiz ? len / 1.7 : 6 / 1.7, horiz ? 6 / 1.7 : len / 1.7);
            m.normalMap.repeat.copy(m.map.repeat);
            const b = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : 6, 0.12, horiz ? 6 : len), m);
            b.position.set(horiz ? 0 : s * (W0 + W1) / 2, -0.02, horiz ? s * (W0 + W1) / 2 : 0);
            b.receiveShadow = true;
            scene.add(b);
        }
    }

    // casetas de salvavidas, sombrillas, camastros, toallas, redes de voleibol y postes
    const parts = [], glow = [];
    const TOWER_COLS = [0xf4b89a, 0x9fd3e6, 0xf6e3a1, 0xf2c4ce, 0xb8e0c2, 0xc9b8e8, 0xff8a65];
    const umb = [], lounge = [];
    const R = mulberry32(77);
    const along = (s, horiz, u, v) => horiz ? [u, s * v] : [s * v, u];   // u: a lo largo, v: distancia del centro
    let k = 0;
    for (const s of [-1, 1]) for (const horiz of [true, false]) {
        const ry = horiz ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2);   // mirando al mar
        for (let u = -SHORE + 40; u < SHORE - 40; u += 6) {
            const r = R();
            if (r < 0.1 && Math.abs(u) % 110 < 6) {
                // caseta de salvavidas sobre pilotes con rampa
                const [x, z] = along(s, horiz, u, SHORE - 30);
                const c = TOWER_COLS[k++ % TOWER_COLS.length];
                const add = (dx, dy, dz, sx, sy, sz, col, geo) => {
                    const cs = Math.cos(ry), sn = Math.sin(ry);
                    parts.push(P(geo || UNIT_BOX, col, x + dx * cs + dz * sn, dy, z - dx * sn + dz * cs, 0, ry, 0, sx, sy, sz));
                };
                for (const dx of [-1.3, 1.3]) for (const dz of [-1.1, 1.1]) add(dx, 1.1, dz, 0.18, 2.2, 0.18, 0xeae6dc);
                add(0, 2.3, 0, 3.2, 0.2, 2.8, 0xeae6dc);
                add(0, 3.4, 0, 2.8, 2.0, 2.4, c);
                add(0, 3.6, 1.21, 2.0, 0.9, 0.04, 0x1c2a33);
                add(0, 4.55, 0, 3.4, 0.25, 3.0, 0xffffff);
                add(0, 4.8, 0, 2.2, 0.25, 1.8, c);
                add(0, 1.25, -2.6, 1.0, 0.12, 3.4, 0xeae6dc);
                add(1.7, 4.3, 0.9, 0.06, 2.5, 0.06, 0xdcdcdc);
                add(1.95, 5.3, 0.9, 0.5, 0.3, 0.02, 0xd9473a);
                addCollider(x - 1.6, x + 1.6, z - 1.6, z + 1.6, 2.4);
                continue;
            }
            if (r < 0.42) {
                // sombrilla con dos camastros y toallas
                const v = SHORE - 14 - R() * 26;
                const [x, z] = along(s, horiz, u + R() * 3, v);
                umb.push([x, z, R()]);
                for (const off of [-0.9, 0.9]) {
                    const cs = Math.cos(ry), sn = Math.sin(ry);
                    lounge.push([x + off * cs + 1.2 * sn, z - off * sn + 1.2 * cs, ry, R()]);
                }
            } else if (r < 0.5) {
                const [x, z] = along(s, horiz, u, SHORE - 18 - R() * 25);
                parts.push(P(UNIT_BOX, cpick([0xe0457b, 0x2f6fb3, 0xffd23f, 0x2a9d6f, 0xf28c28]), x, -0.04, z, 0, ry + R() * 0.6, 0, 1.0, 0.03, 1.9));
            } else if (r < 0.515) {
                // red de voleibol
                const [x, z] = along(s, horiz, u, SHORE - 38);
                const cs = Math.cos(ry), sn = Math.sin(ry);
                for (const off of [-4.5, 4.5]) parts.push(P(UNIT_CYL, 0xdedede, x + off * cs, 1.25, z - off * sn, 0, 0, 0, 0.06, 2.5, 0.06));
                parts.push(P(UNIT_BOX, 0x22252a, x, 2.1, z, 0, ry, 0, 9, 0.9, 0.02));
            }
        }
        // palmeras sobre la arena
        for (let u = -SHORE + 12; u < SHORE - 12; u += 9 + R() * 9) {
            const v = W1 + 3 + R() * 14;
            const [x, z] = along(s, horiz, u, v);
            addTree(x, z, true);
        }
    }
    // sombrillas y camastros instanciados (muchos, una sola llamada)
    const UMB = [0xe0457b, 0x2f9fd8, 0xffd23f, 0xf28c28, 0x2a9d6f, 0xffffff, 0xd9473a];
    const top = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 0.6, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }), umb.length);
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), mat(0xeeeeee), umb.length);
    const o = new THREE.Object3D(), col = new THREE.Color();
    umb.forEach(([x, z, r], i) => {
        o.position.set(x, 2.35, z); o.rotation.set((r - 0.5) * 0.25, 0, (r - 0.5) * 0.2); o.scale.setScalar(1); o.updateMatrix();
        top.setMatrixAt(i, o.matrix); top.setColorAt(i, col.setHex(UMB[Math.floor(r * UMB.length)]));
        o.position.set(x, 1.1, z); o.rotation.set(0, 0, 0); o.updateMatrix(); pole.setMatrixAt(i, o.matrix);
    });
    const lg = mergeParts([P(UNIT_BOX, 0xffffff, 0, 0.32, 0, 0, 0, 0, 0.7, 0.08, 1.4), P(UNIT_BOX, 0xffffff, 0, 0.5, -0.78, -0.7, 0, 0, 0.7, 0.08, 0.6),
        P(UNIT_BOX, 0x9a9a9a, 0, 0.15, 0.55, 0, 0, 0, 0.6, 0.3, 0.05), P(UNIT_BOX, 0x9a9a9a, 0, 0.15, -0.55, 0, 0, 0, 0.6, 0.3, 0.05)]);
    const lou = new THREE.InstancedMesh(lg, vcMat.clone(), lounge.length);
    lounge.forEach(([x, z, ry, r], i) => {
        o.position.set(x, 0, z); o.rotation.set(0, ry + Math.PI, 0); o.updateMatrix(); lou.setMatrixAt(i, o.matrix);
        lou.setColorAt(i, col.setHex([0x2f9fd8, 0xffffff, 0xf28c28, 0x2a9d6f][Math.floor(r * 4)]));
    });
    for (const m of [top, pole, lou]) { m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); }
    const pm = new THREE.Mesh(mergeParts(parts), vcMat);
    pm.castShadow = true; pm.receiveShadow = true;
    scene.add(pm);
}

function waterNormals() {
    const S = 256, R = mulberry32(5);
    const h = new Float32Array(S * S);
    // ondas suaves sumadas (se repiten sin costuras)
    const waves = [];
    for (let i = 0; i < 14; i++) waves.push([1 + Math.floor(R() * 6), Math.floor(R() * 7) - 3, R() * 6.28, 0.4 + R()]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let v = 0;
        for (const [a, b, ph, amp] of waves) v += Math.sin((x * a + y * b) / S * 6.2832 + ph) * amp / (a + Math.abs(b));
        h[y * S + x] = v;
    }
    const t = canvasTex(S, S, (g) => {
        const img = g.createImageData(S, S);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            const dx = h[y * S + (x + 1) % S] - h[y * S + (x - 1 + S) % S];
            const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
            const nx = -dx * 3, ny = -dy * 3, nz = 1, L = Math.hypot(nx, ny, nz);
            const i = (y * S + x) * 4;
            img.data[i] = (nx / L * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / L * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / L * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
    });
    t.colorSpace = THREE.NoColorSpace;
    return t;
}

function updateBeach(dt) {
    if (seaMat && seaMat.normalMap) {
        seaMat.normalMap.offset.x = (elapsed * 0.004) % 1;
        seaMat.normalMap.offset.y = (elapsed * 0.0027) % 1;
    }
    if (foam) {
        const w = Math.sin(elapsed * 0.7);
        const k = 1 - 2.5 * (0.5 + 0.5 * w) / SHORE;
        foam.scale.set(k, 1, k);
        foam.userData.mat.opacity = 0.35 + 0.4 * (0.5 - 0.5 * w);
    }
}

function animate() {
    if (!gameStarted) return;
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (limbo) { updateLimbo(dt); return; }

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
    updateWeather(dt);
    updateBeach(dt);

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
        for (const o of nearCullables) o.visible = Math.hypot(o.position.x - px, o.position.z - pz) < 190;
        for (const c of cars) {
            const d = c === vehicle ? 0 : Math.hypot(c.x - px, c.z - pz);
            c.mesh.visible = d < 230;
            // de lejos no se dibujan las llantas, rines ni el interior (no se notan y ahorra mucho)
            const det = c.mesh.userData.detail;
            if (det) { const near = d < 85; if (det[0].visible !== near) for (const m of det) m.visible = near; }
        }
    }

    updateHouses(dt);
    updateAmigo(dt);
    updateHorror(dt);
    updateBuyers(dt);
    updateSelfAvatar(dt);
    updateCabaret(dt);
    applyDrunk();
    renderFrame();
}

function renderFrame() {
    const vm = !!(vmScene && (equipped || (fists && fists.visible)) && !vehicle && !dead);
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
    if (limbo) { limboKey(k); return; }
    if (hackGame) { if (k === " ") hackPress(); return; }
    if (k === "p" && !mapOpen && !dead) {
        if (uiOpen) closePanel(); else openPhone("home");
        return;
    }
    if (phoneOpen && phoneKey(k)) return;
    if (safePad && safePadKey(k)) return;
    if (amigoTalk && amigoKey(k)) return;
    if (k === "b" && bankVault && !bankVault.open && !bankVault.bomb && !bankVault.drill && inv.bombs > 0 && Math.hypot(player.position.x + 40, player.position.z + 45.2) < 3 && player.position.y < -3) { plantBomb(); return; }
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
    else if (k === "y") {
        if (!inv.silencer) toast("No tienes silenciador. Cómpralo en la Armería", 2.5);
        else { inv.silOn = !inv.silOn; refreshSilencer(); toast(inv.silOn ? "🔇 Silenciador puesto" : "Silenciador quitado", 1.8); tone(700, 0.05, 0.04, "square"); }
    }
    else if (k === "e") {
        if (mission) mission.eHit = true;
        if (currentInteract && currentInteract.use) currentInteract.use();
    }
}

window.addEventListener("keydown", (event) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if ((tag === "INPUT" || tag === "TEXTAREA") && event.key !== "Escape") return;
    if (event.key === " " || event.key === "Tab" || ((phoneOpen || safePad) && /^Arrow|Backspace|Enter/.test(event.key))) event.preventDefault();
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
    const sens = 0.0025 * (camera.fov / 75) * (profile.sens || 1);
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
    if (!gameStarted || uiOpen || dead || mapOpen || limbo || document.pointerLockElement !== canvas) return;
    if (event.button === 0) {
        if (inCar() && !equipped) return;
        mouseDown = true;
        if (!equipped) tryPunch();
        else if (equipped === "grenade") throwGrenade(); else tryShoot();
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