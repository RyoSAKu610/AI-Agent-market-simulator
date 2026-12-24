// 江戸前 Edomae 立体 — street: who is about in the place being shown. The 32 residents are moved by
// ../residents.js (the economy, the gates, the walks) and only get their bodies here; the townsfolk, the
// animals and the world's creatures live here entirely. It also answers for `town` in ../residents.js and
// ../duet.js: who gathers round a conversation, and money and goods passing from hand to hand.

import { T, clamp, lerp, smooth, rng } from './yard.js';
import { shape, Person, Beast, Bird, Fish, Wings } from './folk.js';
import { figure, Figure } from './figure.js';
import { FIGURES, WEAR, TOWN, BEAST, CREATURE, STREET } from './wardrobe.js';
import { gait } from '../lib/gait.js';
import { arcDelta, hash01 } from '../layout.js';
import { moneyOf, goodsOf, amountText, currencyFor, headline, pickHeadline, sheetOf } from '../news.js';

export const UNIT = 30;                                   // scene units of ../layout.js to a metre
const RAD = Math.PI / 180, V = () => new T.Vector3(), turnTo = (a, b, k) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * k; };
export const laneZ = off => 0.75 + off * 0.12;            // the three lanes of the street, in metres before the house fronts

// ------------------------------------------------------------------ a figure for ../residents.js that has no body: it keeps the pose
const blank = () => ({ style: {}, setAttribute() {}, addEventListener() {}, append() {}, appendChild() {} });
export function bodiless(layer, glow, look) { return { g: blank(), body: blank(), glowRoot: blank(), glowBody: blank(), look, gait: gait({ kind: look.gaitKind }), hand: [54, 66], upToFig: (x, y) => [x, y], update(p) { const e = p.act.em; this.hand = e && e.wn > 0.2 ? e.near : [54, 66]; return null; } }; }
export const blankLayer = blank;

// ------------------------------------------------------------------ small things made once
let soft = null, paper = null; const disc = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (soft = new T.CanvasTexture(c)); };
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function blob(w, d = w) { const m = new T.Mesh(blobGeo, new T.MeshBasicMaterial({ map: disc(), color: '#0b0806', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.scale.set(w, 1, d); m.renderOrder = 1; return m; }
function wagasa(colour, band) { // an oiled-paper umbrella: ribs, a white ring, a dark tip
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = colour; x.fillRect(0, 0, 512, 64); x.fillStyle = band; x.fillRect(0, 22, 512, 12); x.fillStyle = '#1c1410'; x.fillRect(0, 0, 512, 6); x.strokeStyle = 'rgba(20,12,8,.55)'; x.lineWidth = 1.4; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(i * 12.8, 0); x.lineTo(i * 12.8, 64); x.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; const g = new T.Group(), top = new T.Mesh(new T.CylinderGeometry(0.012, 0.56, 0.2, 40, 4, true), new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.55 })), pole = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 1, 8), new T.MeshStandardMaterial({ color: '#c9a46a', roughness: 0.6 })); top.position.y = 0.76; pole.position.y = 0.38; for (const m of [top, pole]) { m.castShadow = true; g.add(m); } return g;
}
/** a printed sheet with the newest line of the economy on it */
function sheetOfNews(kind) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 288; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return { t, set(text) { x.fillStyle = kind === 'kawaraban' ? '#efe3c4' : '#f4f1e8'; x.fillRect(0, 0, 384, 288); x.strokeStyle = '#2a211a'; x.lineWidth = 3; x.strokeRect(10, 10, 364, 268); x.fillStyle = '#1c1410'; x.textAlign = 'center'; x.textBaseline = 'middle'; const ch = [...text]; x.font = '700 30px "Shippori Mincho", serif'; for (let i = 0; i < ch.length && i < 56; i++) x.fillText(ch[i], 346 - Math.floor(i / 8) * 40, 34 + (i % 8) * 32); if (ch.length < 40) { x.globalAlpha = 0.75; x.beginPath(); x.ellipse(92, 150, 52, 34, 0.2, 0, 7); x.fill(); x.beginPath(); x.moveTo(140, 150); x.lineTo(172, 126); x.lineTo(168, 176); x.fill(); x.globalAlpha = 1; } t.needsUpdate = true; } };
}
const coinGeo = new T.CylinderGeometry(0.03, 0.03, 0.007, 18), goldMat = new T.MeshStandardMaterial({ color: '#ffcf5a', metalness: 0.9, roughness: 0.25, emissive: '#7a4a08', emissiveIntensity: 0.35 }), silverMat = new T.MeshStandardMaterial({ color: '#e4e8ee', metalness: 0.9, roughness: 0.25 }), bagGeo = new T.SphereGeometry(0.1, 18, 12).scale(1, 0.82, 1), knotGeo = new T.SphereGeometry(0.035, 10, 8);

export function createStreet({ stage, layout, W, lite, feed, words }) {
    const L = layout.total, Q = lite ? { q: 2.1 } : { q: 1.35 }, scene = stage.scene, group = new T.Group(), weather = { rain: 0, wet: 0 }; let cur = null, residents = null, count = 0; group.visible = false; scene.add(group);
    const people = new Map();                               // resident (or the second of a pair) → its body here
    const wearOf = q => { const w = WEAR[q.look.id] || WEAR[q.id] || WEAR.kita; return { ...w, ...Q, figure: FIGURES.has(q.look.id || q.id) ? q.look.id || q.id : undefined, build: clamp(q.look.build || 1, 0.84, 1.24), seed: 1 + Math.floor(hash01(q.look.id || q.id, 'cut') * 9) }; };
    const ground = (x, z) => (cur ? cur.pl.y.high(x, z) : 0);
    /** nobody wades: how far forward (z) the ground stays dry at x, smoothed so a walker skirts the water */
    function banks() { const n = Math.ceil(cur.half * 4) * 2 + 9, raw = [], c = (n - 1) / 2; for (let i = 0; i < n; i++) { let z = -1.2; while (z < 3.7 && ground((i - c) / 4, z + 0.1) > -0.1) z += 0.1; raw.push(z); } const low = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - 3), i + 4))); return { c, z: low.map((_, i) => { const q = low.slice(Math.max(0, i - 4), i + 5); return q.reduce((a, b) => a + b) / q.length; }) }; }
    const foot = (x, z) => { const b = cur.bank, u = clamp(x * 4 + b.c, 0, b.z.length - 1.001), i = Math.floor(u), lim = lerp(b.z[i], b.z[i + 1], u - i); return z < lim - 0.35 ? z : lim - 0.35 - 0.3 * clamp(3.2 - z, 0, 2.4) / 2.4; };
    const xOf = s => arcDelta(cur.entry.mid, s, L) / UNIT;

    /** the modelled body where there is one; if it cannot be fetched, say so and sculpt */
    const body = wear => { const cut = () => shape(wear.form || 'person', { ...wear, figure: undefined }); return wear.figure ? figure(wear.figure, lite).catch(e => { console.error(`江戸前: ${wear.figure} のモデルを読めませんでした。彫刻の体で代えます`, e); return cut(); }) : cut(); };
    /** a body on its way: sculpted in the workshop, then set on the street */
    function embody(wear, size, blobs = 0.62) {
        const o = { b: null, size, yaw: 0, x: 0, z: 1, y: 0, fade: 0, lampT: 0, gone: false, blob: blob(blobs * size, blobs * 0.8 * size), umb: null }; group.add(o.blob); o.blob.visible = false; count++;
        body(wear).then(g => { count--; if (o.gone) return; o.b = g.rest ? new Figure(g, wear) : new Person(g, wear); o.b.root.scale.setScalar(size); if (lite) o.b.mesh.castShadow = false; group.add(o.b.root); }, e => { count--; console.error('江戸前: 人の形を作れませんでした', e); }); return o;
    }
    const unbody = o => { o.gone = true; o.b?.drop(); o.blob.removeFromParent(); o.blob.material.dispose(); o.umb?.removeFromParent(); };
    function settle(o, x, z, yaw, dt, fade = 1) { z = foot(x, z);
        o.x = x; o.z = z; o.y = ground(x, z); o.yaw = turnTo(o.yaw, yaw, Math.min(1, dt * 7)); const b = o.b; if (!b) return; o.fade = Math.min(fade, o.fade + dt * 1.6); b.fade = o.fade; if (lite) b.mesh.castShadow = false; b.root.position.set(x, o.y, z); b.root.rotation.y = o.yaw + (b.spin || 0); o.blob.visible = true; o.blob.position.set(x, o.y + 0.012, z); o.blob.material.opacity = (lite ? 0.62 : 0.42) * o.fade; o.lampT -= dt; if (o.lampT < 0) { o.lampT = 0.3 + Math.random() * 0.2; b.lamp(cur.pl.y.lampAt(x, o.y + 1.2, z)); }
    }
    function shelter(o, k, id) { // an umbrella when it rains, for those with a hand free
        const w = o.b?.wear; if (!w || w.prop || w.hold || w.form || w.hat === 'kasa' || w.scarf === 'hire') return 0; if (k < 0.02) { if (o.umb) o.umb.visible = false; return 0; }
        if (!o.umb) { const h = hash01(id, 'umb'); o.umb = wagasa(['#a8322c', '#2f4a7a', '#4a6a3a', '#6a3a6a', '#c98a2a'][Math.floor(h * 5)], '#f2e8d2'); o.b.root.add(o.umb); }
        o.umb.visible = true; const p = o.b.at(8, tmp); o.b.root.worldToLocal(p); o.umb.position.set(p.x, p.y - 0.06, p.z); o.umb.rotation.set(-0.06, 0, 0.2); o.umb.scale.setScalar(smooth(0, 1, k)); return k;
    }
    const tmp = V(), tmp2 = V();

    // ---------------------------------------------------------------- the 32
    function dress(q, r) { let o = people.get(q); if (!o) { o = embody(wearOf(q), q.look.scale || 1); o.q = q; o.r = r; o.yaw = q.dir * 0.5; people.set(q, o); } return o; }
    function drawResident(q, r, t, dt) {
        const o = dress(q, r), act = q.act, em = q.em, x = xOf(q.s), z = laneZ(q.off), size = o.size, moving = q.go > 0.12, talking = !!r.scene && r.scene.phase !== 'walk', want = q.dir * (moving ? 1.53 : talking || r.external ? 1.08 : act.sig > 0.05 ? 0.2 : 0.5);
        if (o.b) o.b.pose({ phase: q.phase, go: q.go, v: residents.speedOf(q) / UNIT / size, period: q.fig.gait.period, t, dt, near: q.dir > 0 ? 3 : 6, bow: act.bow || 0, lean: em.on ? em.lean * RAD : 0, hop: em.on ? em.hop / 60 : 0, reach: act.reach || 0, chin: act.chin || 0, sigK: act.sig || 0, sigT: act.sigT || 0, umb: shelter(o, act.umb || 0, r.id) , look: talking ? 0 : moving ? 0 : 0.3 * Math.sin(t * 0.37 + o.size * 9), nod: moving ? 0.03 : 0, hands: em.on && (em.wn > 0.01 || em.wf > 0.01) ? { near: [(em.near[0] - 40) / 60, (120 - em.near[1]) / 60], wn: em.wn, far: [(em.far[0] - 40) / 60, (120 - em.far[1]) / 60], wf: em.wf } : null });
        settle(o, x, z, want, dt, r.fade); o.seen = t;
    }

    // ---------------------------------------------------------------- townsfolk
    const folk = [], beasts = [], air = []; let keepers = new Map(), gathering = null;
    function townsman(wear, i, kind, x, z) {
        const g = gait({ kind: ['short', 'coat', 'tunic'].includes(wear.garment) ? 'walk' : 'shuffle' }), size = (wear.tall || 1) * (0.95 + 0.09 * hash01(cur.entry.id, i, 'size')), o = embody({ ...wear, tall: undefined, ...Q, seed: 2 + i }, size), v = g.speed / 60 * size;
        const p = { id: `${cur.entry.id}/${i}`, o, wear, kind, x, z, x0: x, dir: hash01(i, x) < 0.5 ? 1 : -1, go: 0, goT: 0, to: x, phase: hash01(i, 'ph'), g, v, T: 1 + 6 * hash01(i, 'wait'), mode: 'idle', face: 0.35, bow: 0, reach: 0, look: 0, nod: 0, chin: 0, laughT: 9, sit: 0, busy: false, gest: hash01(i, 'g'), sheet: null };
        if (kind === 'read') { p.sheet = sheetOfNews(sheetOf(cur.entry.family)); p.sheet.set(''); }
        folk.push(p); return p;
    }
    const send = (p, x, mode = 'walk') => { const lim = cur.half - 1; p.to = clamp(x, -lim, lim); p.mode = mode; p.goT = 1; };
    function populate() {
        const wear = TOWN[cur.entry.id], D = cur.entry.districts, n = wear.length, span = cur.half; keepers = new Map();
        D.forEach((d, i) => { const k = townsman(wear[(i * 2 + 1) % n], i, 'keep', xOf(d.s) + (hash01(d.id, 'k') - 0.5) * 1.2, 0.72); k.district = d; keepers.set(d.id, k); });
        const more = lite ? 3 : 6; for (let i = 0; i < more; i++) townsman(wear[(i * 2) % n], 20 + i, i === 0 ? 'read' : 'stroll', lerp(-span * 0.75, span * 0.75, (i + 0.5) / more), [2.75, 2.1, 3.0, 1.3, 2.4, 1.7][i]);
        for (const [i, k] of (STREET[cur.entry.id] || []).entries()) if (!lite || i < 3) animal(k, i, null);
        const ids = new Set(D.map(d => d.id)), mine = W.creatures.filter(c => (c.home || []).some(h => ids.has(h)) && CREATURE[c.id]).sort((a, b) => hash01(a.id, 'o') - hash01(b.id, 'o')); for (const [i, c] of mine.entries()) if (!lite || i < 4) { const h = D.find(d => c.home.includes(d.id)); creature(c, xOf(h.s), i); }
        for (const r of residents.list) { const c = r.pet; if (c) animal(c.kind === 'dog' ? 'dog' : c.kind === 'fox' ? 'fox' : c.kind === 'bird' ? 'sparrow' : 'wings', 60, r, c.colour); }
    }
    function drawFolk(p, t, dt) {
        const o = p.o; p.T -= dt; if (p.goT) { const d = p.to - p.x, stop = p.v * 0.2; if (Math.abs(d) > 0.03) p.dir = Math.sign(d); if (Math.abs(d) < stop + 0.03) { p.goT = 0; if (p.mode === 'walk') p.mode = 'idle'; p.T = 3 + Math.random() * 7; } }
        p.go = clamp(p.go + (p.goT > p.go ? dt * 2.4 : -dt * 3), 0, 1); p.x += p.dir * p.v * p.go * dt; p.phase += dt / p.g.period * p.go;
        if (p.mode === 'idle' && !p.busy && p.T < 0) {
            const k = Math.random(); p.T = 4 + Math.random() * 8;
            if (p.kind === 'keep') { if (k < 0.3) send(p, p.x0 + (Math.random() - 0.5) * 2.4); else p.act = { kind: k < 0.6 ? 'bow' : k < 0.8 ? 'call' : 'look', T: 0 }; }
            else if (k < (p.kind === 'read' ? 0.25 : 0.75)) send(p, p.kind === 'read' ? p.x + (Math.random() - 0.5) * 5 : (Math.random() * 2 - 1) * (cur.half - 1.5)); else p.act = { kind: k < 0.88 ? 'up' : 'chin', T: 0 };
        }
        let bow = p.bow, chin = 0, hop = 0, lean = 0, nod = p.nod, hands = null; const a = p.act; if (a) { a.T += dt; const e = smooth(0, 0.5, a.T) * smooth(2.4, 1.9, a.T); if (a.kind === 'bow') bow = Math.max(bow, e * 0.8); if (a.kind === 'chin') chin = e; if (a.kind === 'up') nod = -0.42 * e; if (a.kind === 'call') { hands = { near: [0.2, 1.62 + 0.06 * Math.sin(a.T * 9)], wn: e, far: [0, 0], wf: 0 }; nod = -0.08; } if (a.T > 2.5 || p.busy) p.act = null; }
        p.laughT += dt; if (p.laughT > 0 && p.laughT < 1.5) { const s = Math.sin(p.laughT * 13); hop = 0.012 * Math.abs(s); lean = -0.1; nod = -0.12; hands ||= { near: [0.12, 1.02], wn: 0.8, far: [0.12, 1.02], wf: 0.8 }; }
        const face = p.facing ?? null, yaw = p.go > 0.12 ? p.dir * 1.53 : p.busy ? p.dir * 1.05 : face !== null ? Math.sign(face - p.x || 1) * 0.95 : p.dir * p.face;
        if (o.b) { if (p.sheet && !o.b.sheet) o.b.paper(p.sheet.t); o.b.pose({ phase: p.phase, go: p.go, v: p.v / o.size, period: p.g.period, t, dt, near: p.dir > 0 ? 3 : 6, bow, lean, hop, nod, chin, reach: p.reach, look: p.go > 0.1 ? 0 : 0.45 * Math.sin(t * 0.31 + p.gest * 20), umb: shelter(o, p.kind === 'keep' ? 0 : smooth(0.1, 0.3, weather.rain), p.id), hands }); }
        settle(o, p.x, p.z, yaw, dt, 1);
    }

    // ---------------------------------------------------------------- animals and creatures
    function animal(kind, i, owner, colour, c = null) {
        const h = hash01(cur.entry.id, kind, i, owner ? owner.id : ''), z = owner ? 1 : 0.9 + 2.2 * hash01(kind, i, 'z'), a = { kind, owner, c, x: (h * 2 - 1) * (cur.half - 2), z, z0: z, y: 0, yaw: h < 0.5 ? 1.2 : -1.2, go: 0, T: 1 + h * 6, mode: 'idle', to: [0, z], seed: h * 50, tap: 9, b: null, gone: false, blob: null, h: 0.4, w: 0.3 }; if (owner) a.x = xOf(owner.s) - owner.dir * 0.9;
        if (kind === 'wings') { a.b = new Wings(colour || '#7fc8e8', '#1c1a24', 1.15); a.air = true; a.style = 'flit'; group.add(a.b.root); a.home = [a.x, 1.5, z]; beasts.push(a); return a; }
        const [form, o] = BEAST[kind], opt = { ...o, ...(colour && form === 'beast' ? { main: colour } : {}), q: lite ? 1.7 : 1.15 }; a.form = form; a.o = o; a.blob = blob(form === 'bird' ? 0.13 * (o.size || 1) : (o.long || 0.3) * 1.7, form === 'bird' ? 0.13 * (o.size || 1) : (o.fat || 0.08) * 3.4); group.add(a.blob); a.h = form === 'bird' ? 0.14 * (o.size || 1) : (o.legs || 0.28) * 2.1; a.w = form === 'bird' ? 0.12 * (o.size || 1) : (o.long || 0.3) * 0.9; count++;
        shape(form, opt).then(g => { count--; if (a.gone) return; a.b = new { beast: Beast, bird: Bird, fish: Fish }[form](g, opt); if (lite) a.b.mesh.castShadow = false; group.add(a.b.root); a.b.lamp(cur.pl.y.lampAt(a.x, 0.6, a.z)); }, e => { count--; console.error('江戸前: 生きものの形を作れませんでした', e); });
        beasts.push(a); return a;
    }
    function creature(c, x, i) {
        const [kind, style, col, edge] = CREATURE[c.id];
        if (kind === 'wings') { const a = animal('wings', 0, null, null, c); a.b.drop(); a.b = new Wings(col, edge, style === 'dart' ? 0.95 : 1.7); group.add(a.b.root); a.style = style; a.home = [x, 1.5 + 0.35 * (i % 3), 1.6 + 0.5 * (i % 2)]; a.h = a.w = 0.3; return; }
        if (kind === 'wisp') { const g = new T.Group(), halo = new T.Sprite(new T.SpriteMaterial({ map: disc(), color: col, blending: T.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false })), core = new T.Mesh(new T.SphereGeometry(0.07, 18, 14), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(1.7) })); halo.scale.setScalar(0.85); g.add(halo, core); group.add(g); beasts.push({ kind, style, c, wisp: { root: g, halo, core }, home: [x + 1.2, 1.35 + 0.3 * (i % 2), 1.2], x, y: 1.4, z: 1.2, seed: i * 7.3, tap: 9, T: 0, h: 0.4, w: 0.4, air: true }); return; }
        const a = animal(kind, 30 + i, null, null, c); a.style = style; a.x = x; if (style === 'swim' || style === 'sky') { a.air = true; a.home = style === 'sky' ? [0, 15, -46] : [x, 2.5 + 0.7 * (i % 2), 0.4]; a.h = (a.o.long || 0.4) * 0.6; a.w = a.o.long || 0.4; }
    }
    function drawBeast(a, t, dt) {
        a.T -= dt; a.tap += dt; const night = stage.S.night, own = a.owner; let goal = a.to;
        if (own) { const seen = people.get(own), on = own.visible && own.mode !== 'gone' && seen?.b; if (a.b) a.b.fade = on ? seen.fade : 0; if (a.blob) a.blob.visible = !!on; if (!on) { a.x = xOf(own.s) - own.dir * 0.8; return; } goal = [xOf(own.s) - own.dir * (own.scene ? 1.15 : 0.95), laneZ(own.off) + 0.3]; }
        if (a.wisp) { const k = t * 0.33 + a.seed, j = smooth(0, 0.3, a.tap) * smooth(2.4, 1.2, a.tap); a.x = a.home[0] + 1.3 * Math.sin(k); a.y = ground(a.home[0], a.home[2]) + a.home[1] + 0.22 * Math.sin(k * 2.3) + j * 0.7; a.z = a.home[2] + 0.5 * Math.cos(k * 1.3); a.wisp.root.position.set(a.x, a.y, a.z); const g = 0.32 + 0.5 * night + j * 0.5; a.wisp.halo.material.opacity = g * (0.85 + 0.15 * Math.sin(t * 3 + a.seed)); a.wisp.root.scale.setScalar(1 + j * 0.5); return; }
        if (!a.b) return; const b = a.b, near = a.air ? null : [...folk, ...[...people.values()]].some(p => (p.go > 0.4 || p.q?.go > 0.4) && Math.hypot((p.o ? p.o.x : p.x) - a.x, (p.o ? p.o.z : p.z) - a.z) < 0.6);
        if (a.kind === 'wings') { // butterflies hang about, dragonflies hold still and dart
            const h = own ? [goal[0] + own.dir * 1.0, 1.75 * (own.look.scale || 1), goal[1]] : a.home, k = t * 0.5 + a.seed; let px, py, pz; if (a.style === 'dart') { const q = Math.floor(t * 0.55 + a.seed), u = smooth(0, 0.28, (t * 0.55 + a.seed) % 1), R1 = hash01(q, a.seed), R0 = hash01(q - 1, a.seed); px = h[0] + lerp(R0, R1, u) * 5 - 2.5; py = h[1] + 0.5 * lerp(hash01(q - 1, 'y'), hash01(q, 'y'), u); pz = h[2] + lerp(hash01(q - 1, 'z'), hash01(q, 'z'), u); } else { px = h[0] + (own ? 0.4 : 1.7) * Math.sin(k * 0.9) + 0.25 * Math.sin(k * 3.1); py = h[1] + 0.25 * Math.sin(k * 2.2) + 0.09 * Math.sin(k * 9); pz = h[2] + 0.5 * Math.cos(k * 1.1); }
            if (a.tap < 3) py += 1.2 * Math.sin(Math.min(1, a.tap / 3) * Math.PI); py += ground(px, pz); const dx = px - a.x, dz = pz - a.z; if (Math.hypot(dx, dz) > 1e-4) a.yaw = turnTo(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 5)); a.x = px; a.y = py; a.z = pz; b.root.position.set(px, py, pz); b.root.rotation.set(-0.35, a.yaw, 0, 'YXZ'); b.pose(t + a.seed, a.style === 'dart' ? 46 : a.tap < 2 ? 24 : 13); return;
        }
        if (a.form === 'fish') { const w = a.style === 'sky' ? 0.045 : 0.34, r = a.style === 'sky' ? [26, 6] : [2.6, 1], k = t * w + a.seed; const at = q => [a.home[0] + r[0] * Math.sin(q), a.home[2] + r[1] * Math.cos(q)], [px, pz] = at(k), [qx, qz] = at(k + 0.02); a.x = px; a.z = pz; a.y = (a.style === 'sky' ? 0 : ground(px, pz)) + a.home[1] + 0.2 * Math.sin(k * 3) + (a.tap < 2 ? 0.8 * Math.sin(a.tap / 2 * Math.PI) : 0); b.root.position.set(px, a.y, pz); b.root.rotation.set(a.tap < 2 ? -0.7 * Math.cos(a.tap / 2 * Math.PI) : 0, Math.atan2(qx - px, qz - pz), 0, 'YXZ'); b.pose({ t: t + a.seed, k: a.style === 'sky' ? 0.22 : 1 }); if (a.blob) a.blob.visible = false; return; }
        if (a.form === 'bird') {
            if (a.mode === 'fly') { a.F += dt / a.D; const u = Math.min(1, a.F), e = smooth(0, 1, u); a.x = lerp(a.from[0], a.to[0], e); a.z = lerp(a.from[1], a.to[1], e); a.y = ground(a.x, a.z) + a.H * Math.sin(u * Math.PI); a.yaw = turnTo(a.yaw, Math.atan2(a.to[0] - a.from[0], a.to[1] - a.from[1]), Math.min(1, dt * 9)); b.pose({ t: t + a.seed, fly: smooth(0, 0.08, u) * smooth(1, 0.93, u), glide: smooth(0.6, 0.85, u) * 0.6 }); if (u >= 1) { a.mode = 'idle'; a.T = 2 + Math.random() * 6; } }
            else { const s = a.o.size || 1, off = own ? Math.hypot(goal[0] - a.x, goal[1] - a.z) > 1.1 : near || a.tap < 0.1 || a.T < 0 && Math.random() < 0.25; if (off) { a.mode = 'fly'; a.F = 0; a.from = [a.x, a.z]; a.to = own ? [goal[0], goal[1]] : [clamp(a.x + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 7), 1 - cur.half, cur.half - 1), 0.9 + Math.random() * 2.3]; if (!own) a.to[1] = foot(...a.to); a.D = 0.9 + Math.hypot(a.to[0] - a.x, a.to[1] - a.z) * 0.14 * Math.sqrt(s); a.H = own ? 0.6 : 1.4 + Math.random() * 1.6; } else if (a.T < 0) { a.T = 1 + Math.random() * 4; a.yaw += (Math.random() - 0.5) * 2; } a.y = ground(a.x, a.z); const pk = Math.max(0, Math.sin(t * (s > 2 ? 0.8 : 3.4) + a.seed)); b.pose({ t, fly: 0, peck: s > 2 ? pk ** 6 * 0.7 : pk ** 3 }); }
        } else {
            const hare = a.kind === 'hare', v = hare ? 1.5 : a.kind === 'turtle' || a.kind === 'crabhouse' ? 0.09 : a.kind === 'deer' ? 0.75 : own ? 1.25 : 0.62; if (own) { const d = Math.hypot(goal[0] - a.x, goal[1] - a.z); a.mode = d > (a.mode === 'walk' ? 0.12 : 0.55) ? 'walk' : 'idle'; a.to = goal; } else if (a.mode === 'idle' && (a.T < 0 || near && a.kind !== 'turtle')) { a.mode = 'walk'; a.to = [clamp(a.x + (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 6), 1.2 - cur.half, cur.half - 1.2), a.kind === 'deer' ? 0.7 : 0.85 + Math.random() * 2.2]; a.to[1] = foot(a.to[0], a.to[1]); }
            const dx = a.to[0] - a.x, dz = a.to[1] - a.z, d = Math.hypot(dx, dz), walking = a.mode === 'walk'; if (walking && !own && d < 0.12) { a.mode = 'idle'; a.T = 4 + Math.random() * 11; } a.go = clamp(a.go + (walking && d > 0.1 ? dt * 2.5 : -dt * 3), 0, 1); if (a.go > 0.02 && d > 0.02) { a.yaw = turnTo(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6)); const st = Math.min(d, v * a.go * dt); a.x += dx / d * st; a.z += dz / d * st; }
            a.z = Math.min(a.z, foot(a.x, 3.4)); a.y = ground(a.x, a.z); const still = 1 - a.go, cat = a.kind.includes('cat') || a.kind === 'dog'; a.sit = clamp((a.sit || 0) + (still > 0.95 && cat && a.T < 9 ? dt : -dt * 2.5), 0, 1); b.pose({ t, dt, go: a.go, v, bound: hare, graze: still * (['deer', 'hare', 'turtle'].includes(a.kind) ? smooth(-0.1, 0.5, Math.sin(t * 0.5 + a.seed)) : 0) * (a.tap < 3 ? 0 : 1), look: 0.5 * Math.sin(t * 0.6 + a.seed) * still, wag: a.kind === 'dog' ? 0.5 + (a.tap < 3 ? 1 : 0) : 0, sit: smooth(0, 1, a.sit) }); if (a.tap < 0.7) a.y += 0.16 * Math.sin(a.tap / 0.7 * Math.PI);
        }
        b.root.position.set(a.x, a.y, a.z); b.root.rotation.y = a.yaw; if (!own) b.fade = Math.min(1, b.fade); if (a.blob) { a.blob.visible = b.root.visible; const g = ground(a.x, a.z); a.blob.position.set(a.x, g + 0.011, a.z); a.blob.rotation.y = a.yaw + Math.PI / 2; a.blob.material.opacity = 0.42 * clamp(1 - (a.y - g) / 1.5); }
    }

    // ---------------------------------------------------------------- money and goods, hand to hand
    const deals = [], things = Array.from({ length: 6 }, () => { const m = new T.Mesh(coinGeo, goldMat); m.visible = false; m.castShadow = true; scene.add(m); return m; }), bag = new T.Group(), bagMat = new T.MeshStandardMaterial({ roughness: 0.95 }); { const a = new T.Mesh(bagGeo, bagMat), k = new T.Mesh(knotGeo, bagMat); k.position.y = 0.09; a.castShadow = true; bag.add(a, k); bag.visible = false; scene.add(bag); }
    const bodyFor = e => (e.o ? e.o : people.get(e)), handAt = (e, out) => { const o = bodyFor(e); if (!o?.b?.bones.length || o.b.bones.length < 9) return out.set(o ? o.x : 0, (o ? o.y : 0) + 1.05, (o ? o.z : 1) + 0.1); return o.b.at(e.dir > 0 ? 5 : 8, out); }, act = (e, k, v) => { if (e.act && e.fig) e.act[k] = v; else e[k] = v; };
    function closeDeal(d) { for (const e of [d.payer, d.payee]) { act(e, 'reach', 0); act(e, 'bow', 0); } d.keeper.busy = false; d.r.external = false; if (deals.indexOf(d) >= 0) deals.splice(deals.indexOf(d), 1); for (const m of things) m.visible = false; bag.visible = false; }
    function drawDeal(d, dt) {
        d.T += dt; const T0 = d.T, { payer, payee, keeper, r } = d, way = xOf(r.s) > keeper.x ? 1 : -1; keeper.dir = way; r.dir = -way; act(payer, 'reach', smooth(0, 0.45, T0) * smooth(2.6, 2.2, T0)); act(payee, 'reach', smooth(0.3, 0.8, T0) * smooth(2.6, 2.2, T0)); const bow = smooth(2.5, 2.95, T0) * smooth(3.9, 3.4, T0) * 0.75; act(payer, 'bow', bow); act(payee, 'bow', bow * 0.9);
        const a = handAt(payer, tmp), b = handAt(payee, tmp2); if (d.money !== 'none') things.forEach((m, i) => { const u = (T0 - 0.6 - i * 0.09) / 0.55; m.visible = u > 0 && u < 1 && i < d.coins; if (!m.visible) return; m.material = ['koban', 'coin', 'leaf', 'zeni'].includes(d.money) ? goldMat : silverMat; m.position.lerpVectors(a, b, u); m.position.y += 0.34 * 4 * u * (1 - u) + 0.04; m.rotation.set(T0 * 11 + i, i, T0 * 7); });
        if (T0 > 0.75 && !d.said && d.amount) { d.said = true; words.float(d.amount, a.clone().lerp(b, 0.5).setY(a.y + 0.75)); } const u = clamp((T0 - 1.35) / 0.75); bag.visible = T0 > 1.2 && T0 < 2.3; if (bag.visible) { bagMat.color.set(d.colour); bag.position.lerpVectors(b, a, smooth(0, 1, u)); bag.position.y += 0.12 + 0.1 * Math.sin(u * Math.PI); } if (T0 > 4) closeDeal(d);
    }

    // ---------------------------------------------------------------- firsts and lasts
    const api = {
        weather, folk, beasts, people, group, ground, foot, xOf, get place() { return cur && cur.entry.id; }, get waiting() { return count; },
        use(list) { residents = list; },
        /** the place now on show; everybody there appears, everybody else is let go */
        enter(pl, entry, half) { api.leave(); cur = { pl, entry, half }; cur.bank = banks(); group.visible = true; populate(); },
        leave() { for (const d of [...deals]) closeDeal(d); if (!cur) return; for (const p of folk) { p.sheet?.t.dispose(); unbody(p.o); } folk.length = 0; for (const a of beasts) { a.gone = true; a.b?.drop(); if (a.blob) { a.blob.removeFromParent(); a.blob.material.dispose(); } if (a.wisp) { a.wisp.root.removeFromParent(); a.wisp.halo.material.dispose(); a.wisp.core.geometry.dispose(); a.wisp.core.material.dispose(); } } beasts.length = 0; for (const [q, o] of people) { unbody(o); people.delete(q); } gathering = null; group.visible = false; cur = null; },
        update(t, dt) {
            if (!cur) return; for (const r of residents.list) { const here = r.visible && r.mode !== 'gone'; for (const q of r.partner ? [r, r.partner] : [r]) if (here) drawResident(q, r, t, dt); else { const o = people.get(q); if (o) { o.fade = Math.max(0, o.fade - dt * 3); if (o.b) o.b.fade = o.fade; o.blob.visible = false; if (t - o.seen > 25 || t < o.seen) { unbody(o); people.delete(q); } } } }
            for (const d of [...deals]) drawDeal(d, dt); for (const p of folk) drawFolk(p, t, dt); for (const a of beasts) drawBeast(a, t, dt);
        },
        // ---- what ../duet.js and ../residents.js ask of a town
        gather(place, mid, half) { if (!cur || cur.entry.id !== place) return; const x = xOf(mid), w = half / UNIT; gathering = folk.filter(p => p.kind !== 'keep' && !p.busy && Math.abs(p.x - x) < 7).slice(0, 3); gathering.forEach((p, i) => { p.facing = x; send(p, x + (i & 1 ? 1 : -1) * (w + 0.55 + 0.5 * i), 'watch'); }); for (const k of keepers.values()) if (Math.abs(k.x - x) < 4) k.facing = x; },
        disperse() { for (const p of folk) p.facing = null; for (const p of gathering || []) { p.mode = 'idle'; p.T = 1 + Math.random() * 3; } gathering = null; },
        laugh() { (gathering || []).forEach((p, i) => { p.laughT = -0.3 - i * 0.22; }); },
        /** a resident buys, sells or has something made: the keeper of that house serves them */
        residentTrade(r, m, good) {
            const k = keepers.get(m.district); if (!k || k.busy || !cur) return false; const money = moneyOf(cur.entry.family, m.total), currency = currencyFor(W.currencies, new Set(cur.entry.districts.map(d => d.id)), W.baseCurrency), x = xOf(r.s), side = x >= k.x ? 1 : -1, there = cur.entry; r.external = true; k.busy = true; k.goT = 0; k.mode = 'idle';
            return { spot: there.mid + (k.x + side * 0.92) * UNIT, start: () => { if (cur?.entry !== there || !folk.includes(k)) { r.external = false; return; } const sell = m.action === 'sell'; deals.push({ T: 0, r, keeper: k, payer: sell ? k : r, payee: sell ? r : k, money, coins: clamp(1 + Math.round(Math.log10(1 + (m.total || 0)) * 2), 1, 6), goods: goodsOf(good && good.category), amount: money === 'none' ? '' : amountText(m.total, currency), colour: ['#a8322c', '#2f4a7a', '#c9a23a', '#4f7a55'][Math.floor(hash01(m.good || 'g') * 4)] }); } };
        },
        news() { const ids = cur && new Set(cur.entry.districts.map(d => d.id)); for (const p of folk) if (p.sheet && ids) { p.line = pickHeadline(feed, ids); p.sheet.set(p.line ? headline(p.line, 52) : ''); } },
        /** what is under a point of the page: project() gives page pixels for a point of the scene */
        pick(px, py, project) {
            let best = null, top = 1; const test = (x, y, z, h, w, hit, pad = 9) => { const a = project(x, y, z), b = project(x, y + h, z), hw = Math.abs(a[1] - b[1]) * w / h / 2 + pad, dx = Math.abs(px - a[0]) / hw, dy = Math.abs(py - (a[1] + b[1]) / 2) / (Math.abs(a[1] - b[1]) / 2 + pad), d = Math.max(dx, dy); if (d < 1 && (!best || d - z * 0.12 < top)) { best = hit; top = d - z * 0.12; } };
            for (const [q, o] of people) if (o.b && o.fade > 0.4) test(o.x, o.y, o.z, 1.75 * o.size, 0.7 * o.size, { resident: o.r, q }); for (const p of folk) if (p.o.b) test(p.o.x, p.o.y, p.o.z, 1.7 * p.o.size, 0.6, { folk: p }); for (const a of beasts) if (a.b || a.wisp) test(a.x, a.air ? a.y - a.h / 2 : a.y, a.z, a.h, a.w, { beast: a }, 12); return best;
        }
    };
    return api;
}
