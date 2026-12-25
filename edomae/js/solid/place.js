// 江戸前 Edomae 立体 — place: raises one 時片 out of its plan (places/*.js) and takes it down again.

import { T, Yard, matter, leafSheet, loadGrain, bodyOf } from './yard.js';
import { LAYERS } from './weave.js';
import { make } from './workshop.js';
import { farland, farMatter, flame, phaseOf } from './stage.js';

let mats = null;
/** the textures and the three materials, once */
export async function openShed(lite) {
    if (mats) return mats; const size = lite ? 256 : 512, layers = await Promise.all(LAYERS.map(name => make('weave', { name, size }))); loadGrain(layers, size);
    const sheet = leafSheet(), leaf = matter('leaf', sheet); leaf.userData.depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: sheet, alphaTest: 0.45, side: T.DoubleSide });
    return (mats = { solid: matter('solid'), leaf, far: farMatter(), sheet });
}
/** what is written on boards and curtains: one sheet of lettering for the whole place */
function lettering(signs, group) {
    if (!signs.length) return; const S = 2048, G = [], c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), P = [], N = [], U = [], I = []; let cx = 8, cy = 8, row = 0;
    for (const s of signs) {
        const chars = [...s.text], px = 190, W = Math.min(S - 16, Math.round(s.w * px)), H = Math.round(s.h * px); if (cx + W + 8 > S) { cx = 8; cy += row + 8; row = 0; } if (cy + H > S) break; row = Math.max(row, H);
        x.save(); x.beginPath(); x.rect(cx, cy, W, H); x.clip(); if (s.bg) { x.fillStyle = s.bg; x.fillRect(cx, cy, W, H); } x.fillStyle = s.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = s.across ? Math.min(H * 0.82, W / chars.length * 0.94) : Math.min(W * 0.8, H / chars.length * 0.95); x.font = `700 ${f}px "Shippori Mincho", serif`;
        chars.forEach((ch, i) => { const px2 = s.across ? cx + W * (i + 0.5) / chars.length : cx + W / 2, py = s.across ? cy + H / 2 : cy + H * (i + 0.5) / chars.length; if (!s.across && 'ー―〜～（）「」'.includes(ch)) { x.save(); x.translate(px2, py); x.rotate(Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); } else x.fillText(ch, px2, py); }); x.restore();
        const q = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...[0, 1, 2].map(k => s.p[k] + (s.ex[k] * a * s.w + s.ey[k] * b * s.h) * 0.5 * s.k + s.n[k] * 0.012)); N.push(...s.n); U.push((cx + (a + 1) / 2 * W) / S, 1 - (cy + (1 - (b + 1) / 2) * H) / S); } (s.glow ? G : I).push(q, q + 1, q + 2, q, q + 2, q + 3); cx += W + 8;
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex([...I, ...G]); g.addGroup(0, I.length, 0); g.addGroup(I.length, G.length, 1); const o = { map: t, transparent: true, alphaTest: 0.08, polygonOffset: true, polygonOffsetFactor: -2 };
    const m = new T.Mesh(g, [new T.MeshStandardMaterial({ ...o, roughness: 0.85 }), new T.MeshBasicMaterial({ ...o, color: new T.Color(1.6, 1.6, 1.6) })]); m.receiveShadow = true; group.add(m);
}
/**
 * Raise a place. plan: { build(y, env), mood?, forms?: {name: [kind, options]}, falls? }
 * Returns { group, y, enter(), leave(), frame(t, dt, env), drop() }.
 */
export async function raise(plan, stage, { W, sekki = 4, lite = false, seed = 1, info = {}, pause = async () => {} }) {
    const M = await openShed(lite), phase = phaseOf(sekki), y = new Yard({ W, fine: lite ? 0.45 : 1, phase, seed }), forms = {}; y.sekki = sekki; y.info = info;
    if (plan.forms) { const F = plan.forms(phase, sekki); await Promise.all(Object.entries(F).map(async ([k, v]) => { forms[k] = Array.isArray(v[0]) ? await Promise.all(v.map(q => make(q[0], { ...q[1], q: lite ? 1.5 : 1 }))) : await make(v[0], { ...v[1], q: lite ? 1.5 : 1 }); })); }
    await pause(); y.F = forms; plan.build(y, forms); await pause();
    const group = new T.Group(), movers = []; const tris = await y.finish(group, { pause, solidMat: M.solid, leafMat: M.leaf });
    for (const o of y.live) {
        if (o.kind === 'mover') { const g = new T.Group(), inner = new T.Group(); await o.yard.finish(inner, { pause, solidMat: M.solid, leafMat: M.leaf }); for (const f of o.yard.solids) { const m = new T.Mesh(bodyOf(f.g), f.mat || (M.beast ??= matter('folk'))); m.position.fromArray(f.p); m.scale.setScalar(f.s); m.castShadow = true; inner.add(m); } g.add(inner); g.position.fromArray(o.p); g.rotation.y = o.ry; g.scale.setScalar(o.s); group.add(g); movers.push({ g: inner, move: o.move }); }
        else { const f = flame(o.s, o.kind, lite); f.position.fromArray(o.p); group.add(f); }
    }
    lettering(y.signs, group); farland(y.far, phase, group, M.far); const waters = y.waters.map(w => stage.water(w)); if (waters.length) group.add(...waters);
    const leave = () => { stage.scene.remove(group); stage.use([]); };
    return { group, y, tris, movers, plan, phase, sekki, frame(t, dt, env) { for (const m of movers) m.move(m.g, t, env, dt); },
        /** step into the place: only one is in the scene at a time, the others wait ready */
        enter() { stage.S.mood = plan.mood || null; stage.use(waters); stage.scene.add(group); }, leave,
        drop() { if (group.parent) leave(); const keep = new Set([M.solid, M.leaf, M.far, M.beast]); group.traverse(/** @type {any} */ (o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m && !keep.has(m)) { m.map?.dispose(); m.dispose(); } })); } };
}
