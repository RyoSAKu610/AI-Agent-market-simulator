// 江戸前 Edomae 立体 — folk: the forms brought to life. One Body is one skinned figure; Person poses it with
// two-bone reaches (feet stay where they are put, hands go where they are sent), Beast, Bird and Fish move by
// their own gaits. Nothing here knows about the economy: see street.js.

import { T, matter, bodyOf, clamp, lerp, smooth } from './yard.js';
import { BONES } from './forms.js';
import { make } from './workshop.js';
import { createShelf, weight } from './shelf.js';

const V = (x, y, z) => new T.Vector3(x, y, z), stock = createShelf({ most: 28e6, size: weight, drop: g => g.dispose() }), Q = new T.Quaternion(), X = V(1, 0, 0);
/** the geometry of a form, shared by everyone cut from it, and kept for a while after the last of them has left */
export const shape = (kind, o) => stock.get(kind + JSON.stringify(o), async () => { const b = bodyOf(await make(kind, o)); b.computeBoundingSphere(); return b; });

export class Body {
    /** what a kind of body adds of its own */ sheet = null; pole = null; poleA = null; tmp = null; tmp2 = null;
    constructor(geo, bones) {
        stock.use(geo); this.geo = geo; this.mat = matter('folk'); this.root = new T.Group(); this.J = bones; this.bones = [];
        if (!bones) { this.mesh = new T.Mesh(geo, this.mat); this.root.add(this.mesh); }
        else {
            for (const [x, y, z, p] of bones) { const b = new T.Bone(), q = p < 0 ? [0, 0, 0] : bones[p]; b.position.set(x - q[0], y - q[1], z - q[2]); b.userData.rest = b.position.clone(); (p < 0 ? this.root : this.bones[p]).add(b); this.bones.push(b); }
            this.root.updateMatrixWorld(true); this.mesh = new T.SkinnedMesh(geo, this.mat); this.root.add(this.mesh); this.mesh.bind(new T.Skeleton(this.bones), new T.Matrix4());
        }
        this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.fade = 1;
    }
    set fade(v) { this.f = v; this.mat.userData.own.uFade.value = v; this.root.visible = v > 0.01; this.mesh.castShadow = v > 0.5; }
    get fade() { return this.f; }
    lamp(l) { this.mat.userData.own.uLampC.value.set(l[0], l[1], l[2]); this.mat.userData.own.uLampD.value.set(l[3], l[4], l[5]); }
    drop() { if (!this.geo) return; this.root.removeFromParent(); (/** @type {any} */ (this.mesh)).skeleton?.dispose(); this.mat.dispose(); if (this.sheet) { this.sheet.geometry.dispose(); this.sheet.material.dispose(); } stock.leave(this.geo); this.geo = null; }
}

// ------------------------------------------------------------------ reaching: shoulder–elbow–hand, hip–knee–foot
const a = V(), b = V(), c = V(), d = V(), n = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
/** turn two bones so that the end of the second lands on `to` (in the parent's frame), the joint bending toward `pole` */
function reach(u, l, e, to, pole) {
    const A = l.userData.rest, B = e.userData.rest, L1 = A.length(), L2 = B.length(); a.copy(to).sub(u.position); const D = clamp(a.length(), Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.998); a.normalize();
    const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); n.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); b.copy(a).multiplyScalar(x).addScaledVector(n, h); c.copy(a).multiplyScalar(D).sub(b);
    q1.setFromUnitVectors(d.copy(A).normalize(), b.normalize()); u.quaternion.copy(q1); q2.copy(q1).invert(); l.quaternion.setFromUnitVectors(d.copy(B).normalize(), c.normalize().applyQuaternion(q2));
}
const beat = (T, at, w) => at.reduce((s, t) => s + (Math.abs(T - t) < w / 2 ? 0.5 + 0.5 * Math.cos((T - t) / w * 6.283) : 0), 0);
/** the gesture each is known for: T in seconds → { r, l: hand targets [out, up, fore] , lean, turn, hop, nod } */
export const SIGNS = {
    sing: T => ({ r: [0.34, 1.34 + 0.12 * Math.sin(T * 3), 0.2], l: [0.34, 1.34 + 0.12 * Math.sin(T * 3 + 0.8), 0.2], lean: -0.1, nod: -0.22, hop: 0.02 * beat(T, [0.6, 1.4, 2.2], 0.5) }),
    sky: T => ({ r: [0.2, 1.78, 0.3], lean: -0.06, nod: -0.42, turn: 0.2 * Math.sin(T * 0.9) }),
    spin: T => ({ r: [0.52, 1.24, 0.05], l: [0.52, 1.24, 0.05], turn: 6.283 * smooth(0.4, 2.3, T), hop: 0.05 * beat(T, [0.5, 1.1, 1.7], 0.5) }),
    thread: T => ({ r: [0.12 + 0.24 * (0.5 + 0.5 * Math.sin(T * 2.6)), 1.3, 0.3], l: [0.12, 1.22, 0.28], nod: 0.16 }),
    count: T => ({ r: [0.06 + 0.05 * beat(T, [0.5, 0.9, 1.3, 1.7, 2.1], 0.3), 1.2, 0.3], l: [0.1, 1.14, 0.28], nod: 0.24 + 0.05 * beat(T, [0.5, 0.9, 1.3, 1.7, 2.1], 0.3) }),
    strike: T => { const k = beat(T, [0.6, 1.25, 1.9], 0.6); return { r: [0.16, 0.98 + k * 0.72, 0.36 - k * 0.12], l: [0.1, 0.92, 0.3], lean: 0.24 - k * 0.2 }; },
    offer: T => ({ r: [0.09, 1.14, 0.4], l: [0.09, 1.14, 0.4], lean: 0.16 * smooth(0.2, 0.7, T) * smooth(3, 2.4, T), nod: 0.1 }),
    ask: T => ({ r: [0.05, 1.33, 0.17], l: [0.02, 1.06, 0.2], nod: -0.1 + 0.1 * Math.sin(T * 1.6), tilt: 0.22 }),
    think: T => ({ r: [0.03, 1.31, 0.16], l: [0.04, 1.08, 0.18], nod: 0.2, tilt: -0.06 }),
    spark: T => ({ r: [0.26, 1.72 + 0.05 * Math.sin(T * 22) * smooth(1.6, 0, T), 0.24], l: [0.3, 1.2, 0.2], lean: -0.12, hop: 0.12 * beat(T, [0.5], 0.6), nod: -0.24 }),
    salute: T => ({ r: [0.13, 1.6, 0.13], hop: 0.03 * beat(T, [0.3], 0.4) }),
    laugh: T => ({ r: [0.18, 1.08, 0.2], l: [0.18, 1.08, 0.2], lean: -0.2 + 0.05 * beat(T, [0.4, 0.75, 1.1, 1.45, 1.8, 2.15], 0.28), nod: -0.26, hop: 0.018 * beat(T, [0.4, 0.75, 1.1, 1.45, 1.8], 0.28) }),
    paint: T => ({ r: [0.24 * Math.sin(T * 2.2), 1.36 + 0.16 * Math.sin(T * 4.4), 0.4], l: [0.12, 1.12, 0.24], nod: 0.04 })
};
const HOLD = { tray: { r: [0.1, 1.07, 0.27], l: [0.06, 1.07, 0.3] }, chest: { r: [0.05, 1.12, 0.2], l: [0.04, 1.1, 0.22] }, read: { r: [0.13, 1.2, 0.27], l: [0.13, 1.2, 0.27], nod: 0.26 }, staff: { r: [0.24, 1.06, 0.2], up: true } };

export class Person extends Body {
    constructor(geo, wear) { super(geo, BONES[wear.form || 'person'](wear)); this.wear = wear; this.k = 0; this.H = { r: V(), l: V(), rq: 0, lq: 0 }; this.look = 0; this.nod = 0; this.breath = Math.random() * 6; this.yaw = 0; this.sheet = null; this.aim = /** @type {null | ((g: number[]) => number[])} */ (null); }
    /** the paper someone reads: it hangs between the hands */
    paper(tex) { const g = new T.PlaneGeometry(0.34, 0.25, 8, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.cos(p.getX(i) * 9)); g.computeVertexNormals(); this.sheet = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, side: T.DoubleSide, roughness: 0.95 })); this.sheet.castShadow = true; this.root.add(this.sheet); }
    /**
     * p: { phase, go, v: ground speed in m/s ÷ size, period, t, dt, near: which arm is nearer the lens, bow, lean, hop, nod, look,
     *      hands: { near:[fore, up], wn, far:[fore, up], wf }, sig, sigK, sigT, reach, chin, sit, umb }
     */
    pose(p) {
        if (this.wear.form === 'dogu') { // clay legs do not bend: it rocks from foot to foot
            const [b0, b1, l, r] = this.bones, g = smooth(0, 0.45, p.go || 0), w = p.phase * 6.2832, k = (p.sigK || 0) * Math.sin(p.sigT * 5); b0.rotation.set((p.bow || 0) * 0.6 + (p.lean || 0) * 0.5, 0.16 * g * Math.cos(w), 0.075 * g * Math.sin(w) + 0.1 * k); b0.position.y = this.J[0][1] + 0.012 * g * Math.abs(Math.sin(w)) + (p.hop || 0) + 0.02 * Math.abs(k); b1.rotation.set((p.nod || 0) * 0.5 - (p.bow || 0) * 0.2, (p.look || 0) * 0.6, 0.12 * k); l.rotation.x = 0.42 * g * Math.sin(w); r.rotation.x = -l.rotation.x; return;
        }
        const B = this.bones, dt = p.dt, { t } = p, go = p.go || 0, amp = smooth(0, 0.45, go), W = this.wear, u = p.phase * 6.2832, J = this.J; if (!B.length) return;
        const S = p.sigK > 0.001 && SIGNS[W.sig] ? SIGNS[W.sig](p.sigT) : null, sk = S ? p.sigK : 0, H = W.hold && HOLD[W.hold], bow = (p.bow || 0) * 1.15, breathe = Math.sin(t * 1.5 + this.breath) * (1 - amp);
        const lean = (p.lean || 0) + (S?.lean || 0) * sk + 0.045 * amp + bow, sit = p.sit || 0, hop = (p.hop || 0) + (S?.hop || 0) * sk;
        B[0].position.set(0, J[0][1] - sit * 0.44 - 0.016 * amp + 0.014 * amp * Math.cos(u * 2 + 0.5) - bow * 0.02 + hop, -bow * 0.11 - sit * 0.05); B[0].rotation.set(bow * 0.28 + lean * 0.12, 0.09 * amp * Math.cos(u), 0.025 * amp * Math.sin(u));
        B[1].rotation.set(lean * 0.72 + 0.008 * breathe, -0.15 * amp * Math.cos(u) + (p.look || 0) * 0.25, -0.02 * amp * Math.sin(u)); B[1].position.copy(B[1].userData.rest); B[1].position.y += 0.0025 * breathe;
        this.nod += ((p.nod || 0) + (S?.nod || 0) * sk + (H?.nod || 0) * (1 - sk) * (1 - amp * 0.5) - this.nod) * Math.min(1, dt * 7); this.look += ((p.look || 0) - this.look) * Math.min(1, dt * 5);
        B[2].rotation.set(this.nod - lean * 0.42 + 0.01 * breathe, this.look * 0.75 + 0.06 * amp * Math.cos(u), (S?.tilt || 0) * sk + (p.tilt || 0));
        // feet: on the ground they go back exactly as fast as the body goes forward
        const stance = 0.62, reachZ = (p.v || 0) * (p.period || 1) * stance / 2, inv = Q.copy(B[0].quaternion).invert();
        for (const [k, i] of [[0, 9], [0.5, 12]]) {
            const f = ((p.phase + k) % 1 + 1) % 1, on = f < stance, w = on ? f / stance : (f - stance) / (1 - stance), z = on ? lerp(reachZ, -reachZ, w) : lerp(-reachZ, reachZ, smooth(0, 1, w)), up = on ? 0 : Math.sin(w * Math.PI) * (0.055 + reachZ * 0.12), pitch = on ? smooth(0.72, 1, w) * 0.5 - smooth(0.16, 0, w) * 0.22 : lerp(0.5, -0.22, w);
            const heel = Math.max(0, pitch) * 0.1; a.set(J[i + 2][0], J[i + 2][1] + (up + heel) * amp + (hop > 0.03 ? hop * 0.8 : 0), J[i + 2][2] + z * amp + sit * 0.4); a.sub(B[0].position).applyQuaternion(inv); const to = this.tmp ||= V(); to.copy(a); reach(B[i], B[i + 1], B[i + 2], to, this.pole ||= V(0, 0.05, 1));
            q1.copy(B[0].quaternion).multiply(B[i].quaternion).multiply(B[i + 1].quaternion).invert(); B[i + 2].quaternion.copy(q1).multiply(q2.setFromAxisAngle(X, pitch * amp));
        }
        // hands: where the talk, the errand, the prop or the walk sends them
        const near = p.near === 6 ? 'l' : 'r'; for (const [side, i, sg] of /** @type {[string, number, number][]} */ ([['r', 3, -1], ['l', 6, 1]])) {
            const o = J[i], s = side === 'r' ? 0 : 0.5, sw = Math.cos((p.phase + s) * 6.2832) * amp * (W.garment === 'robe' ? 0.1 : 0.17); let T3 = [Math.abs(J[i + 2][0]) - (W.garment === 'robe' ? 0.03 : 0.075) - 0.01 * amp, J[i + 2][1] + 0.03 * amp + 0.05 * Math.abs(sw), J[i + 2][2] + 0.02 + sw];
            const mix = (g, w) => { if (w > 0.001) { if (this.aim) g = this.aim(g); T3 = T3.map((v, k) => lerp(v, g[k], w)); } }, holdSide = side === 'l' ? 'r' : 'l';           // the prop is in bones 6–8: that hand is 'r' in the tables
            if (H && H[holdSide]) mix(H[holdSide], 1); if (W.prop === 'lantern' && side === 'l') mix([0.16, 1.1, 0.24], 0.85); if (p.umb && side === 'l') mix([0.14, 1.24, 0.2], p.umb);
            if (S && S[holdSide]) mix(S[holdSide], sk); if (p.chin && side === near) mix([0.03, 1.31, 0.17], p.chin); if (p.reach && side === near) mix([0.12, 1.14, 0.46], p.reach);
            const h = p.hands; if (h) { if (side === near) mix([0.13, h.near[1], h.near[0]], h.wn); else mix([0.13, h.far[1], h.far[0]], h.wf); }
            if (sit) mix([0.13, 0.62 + (B[0].position.y - J[0][1]) * 0 , 0.26], sit * (H ? 0 : 1));
            const goal = side === 'r' ? this.H.r : this.H.l; b.set(sg * T3[0], T3[1], T3[2]); if (goal.lengthSq() === 0) goal.copy(b); goal.lerp(b, Math.min(1, dt * (amp > 0.3 && !h ? 26 : 13)));
            // into the chest's frame, as if it stood upright: reaches lean with the body
            c.copy(goal); c.y -= J[1][1]; c.z -= J[1][2]; const e = (this.tmp2 ||= V()).copy(c); reach(B[i], B[i + 1], B[i + 2], e, (this.poleA ||= V()).set(sg * 0.55, -0.35, -1)); void o;
            q1.copy(B[i].quaternion).multiply(B[i + 1].quaternion).invert(); B[i + 2].quaternion.slerpQuaternions(Q.identity(), q1, side === 'l' && W.prop ? 1 : 0.45); if (H?.up && side === 'l') B[i + 2].quaternion.multiply(q2.setFromAxisAngle(X, -1.45)); inv.copy(B[0].quaternion).invert();
        }
        if (S?.turn) this.spin = S.turn * sk; else this.spin = 0; if (this.sheet) { this.sheet.position.set(0, 1.2 - sit * 0.44, 0.33); this.sheet.rotation.set(-0.5, Math.PI, 0); this.sheet.visible = sk < 0.3; }
    }
    /** where a bone is, in the world */
    at(i, out = V()) { return this.bones[i] ? this.bones[i].getWorldPosition(out) : out.copy(this.root.position); }
}

// ------------------------------------------------------------------ four feet, two wings, one tail
export class Beast extends Body {
    constructor(geo, o) { super(geo, BONES.beast(o)); this.o = o; this.ph = Math.random(); this.sway = Math.random() * 6; }
    /** go 0…1, v m/s at full pace; hop: hares travel in bounds */
    pose({ t, dt, go = 0, v = 0.5, graze = 0, look = 0, wag = 0, bound = false, sit = 0 }) {
        const B = this.bones, H = this.o.legs || 0.28, step = H * 1.1, s = Math.min(0.62, step / 2 / H); this.ph += dt * v * go / (step / 0.6); const u = this.ph * 6.2832, k = smooth(0, 0.3, go), r = this.J;
        if (bound) { const f = (this.ph * 0.6) % 1, up = f < 0.6 ? Math.sin(f / 0.6 * Math.PI) : 0; B[0].position.y = r[0][1] + up * H * 0.9 * k; B[0].rotation.x = -0.3 * k * Math.cos(f / 0.6 * Math.PI) * (f < 0.6 ? 1 : 0); for (const [i, e] of [[2, 1], [3, 1], [4, -1], [5, -1]]) B[i].rotation.x = -e * 0.9 * up * k; }
        else { B[0].position.y = r[0][1] + 0.01 * H * Math.cos(u * 2) * k; B[0].rotation.x = -sit * 0.5; for (const [i, o] of [[2, 0], [5, 0.02], [3, 0.5], [4, 0.52]]) { const f = ((this.ph + o) % 1 + 1) % 1, on = f < 0.6; B[i].rotation.x = -(on ? lerp(s, -s, f / 0.6) : lerp(-s, s, smooth(0, 1, (f - 0.6) / 0.4))) * k + (sit ? (i > 3 ? -1.1 : 0.5) * sit : 0); B[i].position.y = B[i].userData.rest.y + (on ? 0 : Math.sin((f - 0.6) / 0.4 * Math.PI) * H * 0.14 * k); } B[0].position.y -= sit * H * 0.2; }
        B[1].rotation.set(graze * 1.35 + 0.06 * Math.sin(u * 2) * k + 0.03 * Math.sin(t * 0.9 + this.sway) + sit * 0.4, look, 0); B[6].rotation.set(0.1 * Math.sin(t * 1.1 + this.sway), 0.3 * Math.sin(t * 1.7 + this.sway) + wag * 0.6 * Math.sin(t * 15), 0);
    }
}
export class Bird extends Body {
    constructor(geo, o) { super(geo, BONES.bird(o)); this.o = o; this.s = o.size || 1; }
    /** wings are folded away when it stands: squeezed along the back */
    pose({ t, fly = 0, peck = 0, glide = 0 }) { const [r, l, w] = this.bones, rate = 22 / Math.sqrt(this.s), f = Math.sin(t * rate) * (1 - glide) * 0.95 + 0.12; for (const [b, k] of /** @type {[T.Bone, number][]} */ ([[l, 1], [w, -1]])) { b.scale.set(lerp(0.24, 1, fly), 1, lerp(1.25, 1, fly)); b.rotation.set(0, 0, lerp(0.95, f, fly) * k); } r.rotation.x = lerp(peck * 0.95, -0.12, fly); }
}
export class Fish extends Body {
    constructor(geo, o) { super(geo, BONES.fish(o)); this.o = o; }
    pose({ t, k = 1, bend = 0 }) { this.bones.forEach((b, i) => { b.rotation.y = i ? (0.1 + i * 0.09) * Math.sin(t * 5 * k - i * 1.1) + bend * 0.25 : 0; }); }
}
/** wings without a body to speak of: butterflies, moths, dragonflies */
let wingGeo = null; const wingMats = new Map();
export class Wings { constructor(col, edge, size = 1) {
    if (!wingGeo) { const P = [], U = [], I = []; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 6; j++) { const u = i / 10, v = j / 6 * 2 - 1, w = 0.075 * Math.pow(Math.sin(Math.min(1, u * 1.04 + 0.05) * Math.PI), 0.6) * (1 + 0.25 * Math.sin(u * 6)); P.push(u * 0.1, 0, v * w - 0.012 + 0.02 * u); U.push(u, j / 6); } for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; I.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } wingGeo = new T.BufferGeometry(); wingGeo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); wingGeo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); wingGeo.setIndex(I); wingGeo.computeVertexNormals(); }
    const key = col + edge; if (!wingMats.has(key)) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = edge; x.fillRect(0, 0, 64, 64); const g = x.createRadialGradient(22, 32, 4, 24, 32, 32); g.addColorStop(0, col); g.addColorStop(0.8, col); g.addColorStop(1, edge); x.fillStyle = g; x.beginPath(); x.ellipse(24, 32, 24, 25, 0, 0, 7); x.fill(); x.strokeStyle = edge; x.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(0, 32); x.lineTo(60, 32 + i * 13); x.stroke(); } x.fillStyle = '#ffffffcc'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(56, 9 + i * 11.5, 2, 0, 7); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; wingMats.set(key, new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.22, side: T.DoubleSide, roughness: 0.45, metalness: 0.1 })); }
    this.root = new T.Group(); this.l = new T.Mesh(wingGeo, wingMats.get(key)); this.r = new T.Mesh(wingGeo, wingMats.get(key)); this.r.scale.x = -1; this.root.add(this.l, this.r); this.root.scale.setScalar(size); }
pose(t, rate = 15) { const f = 0.35 + 0.95 * Math.abs(Math.sin(t * rate * 0.5)); this.l.rotation.z = f; this.r.rotation.z = -f; } lamp() {} set fade(v) { this.root.visible = v > 0.01; } drop() { this.root.removeFromParent(); } }
