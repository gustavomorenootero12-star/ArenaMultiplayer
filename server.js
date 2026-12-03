const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));
app.use("/vendor/three", express.static(path.join(__dirname, "node_modules/three")));

// =====================================================================
// SALAS: cada sala tiene un código, hasta 8 jugadores y una banda compartida
// =====================================================================
const MAX_PLAYERS = 8;
const rooms = new Map();

// Ganancias por minuto de cada negocio (igual que en el juego)
const INCOME = {
    bar: { income: 120, cap: 6000 },
    bodega: { income: 250, cap: 12000 },
    club: { income: 420, cap: 20000 },
    dealer: { income: 300, cap: 15000 },
    casino: { income: 900, cap: 40000 }
};

function makeCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code;
    do {
        code = "";
        for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
    } while (rooms.has(code));
    return code;
}

function newCrew(name) {
    return { name: "Banda de " + name, props: {}, fund: 0, preps: { bank: {}, jewel: {} }, heists: 0, earned: 0 };
}

// Las mismas reglas que usa el juego en modo individual
function crewApply(cr, a, who) {
    if (!a || typeof a !== "object") return { ok: false, msg: "Acción inválida" };
    if (a.t === "buy") {
        if (typeof a.id !== "string") return { ok: false };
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
        cr.heists += 1;
        cr.earned += Math.max(0, Math.min(500000, Number(a.amount) || 0));
        return { ok: true };
    }
    if (a.t === "fund") {
        const amount = Math.round(Number(a.amount) || 0);
        if (amount < 0 && cr.fund + amount < 0) return { ok: false, msg: "No hay suficiente en el fondo de la banda" };
        cr.fund += amount;
        return { ok: true };
    }
    if (a.t === "rename") {
        cr.name = String(a.name || "Mi banda").slice(0, 24);
        return { ok: true };
    }
    // lo que cada jugador ya había comprado (se guarda en su computadora) se suma a la banda
    if (a.t === "merge") {
        const ok = /^[a-z0-9_]{1,20}$/;
        if (Array.isArray(a.props)) for (const id of a.props.slice(0, 30)) if (typeof id === "string" && ok.test(id) && !cr.props[id]) cr.props[id] = { owner: who, till: 0 };
        if (a.preps && typeof a.preps === "object") for (const h of Object.keys(a.preps).slice(0, 10)) {
            if (!ok.test(h) || !a.preps[h] || typeof a.preps[h] !== "object") continue;
            cr.preps[h] = cr.preps[h] || {};
            for (const pid of Object.keys(a.preps[h]).slice(0, 10)) if (ok.test(pid) && a.preps[h][pid]) cr.preps[h][pid] = true;
        }
        return { ok: true };
    }
    return { ok: false, msg: "Acción desconocida" };
}

function cleanName(n) {
    return String(n || "Jugador").replace(/[<>]/g, "").slice(0, 16) || "Jugador";
}

function joinRoom(socket, room, data) {
    const player = { id: socket.id, name: cleanName(data && data.name), outfit: (data && data.outfit) || null, s: null };
    room.players.set(socket.id, player);
    room.emptySince = 0;
    // el anfitrión mueve el tráfico de la sala; si se va, toma su lugar el siguiente
    if (!room.host || !room.players.has(room.host)) room.host = socket.id;
    socket.join(room.code);
    socket.data.room = room.code;
    socket.to(room.code).emit("joined", { id: player.id, name: player.name });
    return player;
}

// Lo que todos deben ver igual: puertas, tiendas robadas, cajas fuertes, vitrinas…
function roomInfo(room, socket) {
    return { ok: true, code: room.code, id: socket.id, crew: room.crew, host: room.host, world: room.world, now: Date.now() };
}

io.on("connection", (socket) => {
    console.log("Un jugador se conectó:", socket.id);

    socket.on("createRoom", (data, cb) => {
        if (typeof cb !== "function") return;
        const code = makeCode();
        const room = { code, players: new Map(), crew: newCrew(cleanName(data && data.name)), emptySince: 0, host: "", world: {} };
        rooms.set(code, room);
        joinRoom(socket, room, data);
        cb(roomInfo(room, socket));
        console.log("Sala creada:", code);
    });

    socket.on("joinRoom", (data, cb) => {
        if (typeof cb !== "function") return;
        const code = String((data && data.code) || "").toUpperCase();
        const room = rooms.get(code);
        if (!room) { cb({ ok: false, msg: "No existe una sala con ese código" }); return; }
        if (room.players.size >= MAX_PLAYERS) { cb({ ok: false, msg: "La sala está llena (máximo 8)" }); return; }
        joinRoom(socket, room, data);
        cb(roomInfo(room, socket));
        io.to(room.code).emit("host", room.host);
    });

    // hora del servidor (para que el día y el clima sean iguales para todos)
    socket.on("ping2", (t, cb) => { if (typeof cb === "function") cb(Date.now()); });

    // estado del mundo compartido: se guarda y se reparte a todos
    socket.on("ws", (e) => {
        const room = rooms.get(socket.data.room);
        if (!room || !e || typeof e.k !== "string" || e.k.length > 40) return;
        if (Object.keys(room.world).length > 3000 && !(e.k in room.world)) return;
        if (e.v === null) delete room.world[e.k]; else room.world[e.k] = e.v;
        socket.to(room.code).emit("ws", { k: e.k, v: e.v });
    });

    // lo que simula cada jugador (peatones, policías, autos) se reenvía a los demás
    socket.on("snap", (d) => {
        const room = rooms.get(socket.data.room);
        if (!room || !d || typeof d !== "object") return;
        d.from = socket.id;
        socket.to(room.code).volatile.emit("snap", d);
    });

    socket.on("state", (s) => {
        const room = rooms.get(socket.data.room);
        if (!room || !s || typeof s !== "object") return;
        const p = room.players.get(socket.id);
        if (p) p.s = s;
    });

    socket.on("outfit", (o) => {
        const room = rooms.get(socket.data.room);
        if (!room) return;
        const p = room.players.get(socket.id);
        if (p) { p.outfit = o; socket.to(room.code).emit("outfit", { id: socket.id }); }
    });

    // eventos del mundo: disparos, explosiones, bóveda, vitrinas, alarmas, golpes
    socket.on("event", (e) => {
        const room = rooms.get(socket.data.room);
        if (!room || !e || typeof e !== "object") return;
        const p = room.players.get(socket.id);
        const out = Object.assign({}, e, { from: socket.id, fromName: p ? p.name : "" });
        // mensaje para un solo jugador (por ejemplo: "le pegaste a tu peatón")
        if (typeof e.to === "string") { if (room.players.has(e.to)) io.to(e.to).emit("event", out); return; }
        socket.to(room.code).emit("event", out);
    });

    socket.on("crew", (a, cb) => {
        const room = rooms.get(socket.data.room);
        if (!room) { if (typeof cb === "function") cb({ ok: false, msg: "No estás en una sala" }); return; }
        const p = room.players.get(socket.id);
        const res = crewApply(room.crew, a, p ? p.name : "?");
        if (typeof cb === "function") cb(res);
        io.to(room.code).emit("crew", room.crew);
    });

    socket.on("chat", (text) => {
        const room = rooms.get(socket.data.room);
        if (!room) return;
        const p = room.players.get(socket.id);
        io.to(room.code).emit("chat", { id: socket.id, name: p ? p.name : "?", text: String(text || "").slice(0, 120) });
    });

    socket.on("disconnect", () => {
        console.log("Un jugador se desconectó:", socket.id);
        const room = rooms.get(socket.data.room);
        if (!room) return;
        const p = room.players.get(socket.id);
        room.players.delete(socket.id);
        socket.to(room.code).emit("left", { id: socket.id, name: p ? p.name : "" });
        if (room.host === socket.id) {
            room.host = room.players.size ? room.players.keys().next().value : "";
            io.to(room.code).emit("host", room.host);
        }
        if (room.players.size === 0) room.emptySince = Date.now();
    });
});

// 15 veces por segundo se envía a cada sala dónde está cada jugador
setInterval(() => {
    for (const room of rooms.values()) {
        if (!room.players.size) continue;
        const list = [];
        for (const p of room.players.values()) if (p.s) list.push({ id: p.id, name: p.name, outfit: p.outfit, s: p.s });
        io.to(room.code).volatile.emit("players", list);
    }
}, 66);

// Ganancias de los negocios cada 5 segundos; las salas vacías se borran a los 30 minutos
setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
        if (!room.players.size && room.emptySince && now - room.emptySince > 30 * 60 * 1000) {
            rooms.delete(code);
            continue;
        }
        let changed = false;
        for (const id in room.crew.props) {
            const def = INCOME[id];
            if (!def) continue;
            const p = room.crew.props[id];
            const before = p.till || 0;
            p.till = Math.min(def.cap, before + def.income * 5 / 60);
            if (p.till !== before) changed = true;
        }
        if (changed && room.players.size) io.to(code).emit("crew", room.crew);
    }
}, 5000);

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Servidor funcionando en el puerto ${PORT}`);
});