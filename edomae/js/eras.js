// 江戸前 Edomae — the street fronts of the sixteen places that are not Edo, in their own
// materials: chestnut and cord, vermilion and blinds, gold leaf, brick, glass, coral, moonlight.
//
// createFamilies(h) takes the shared pieces of buildings.js and returns { family: draw(ctx, w) }.
// Building space: x along the street (0 = middle of the frontage), y = 0 the street, up is −y.
// Anything that answers a tap goes through ctx.toy(node, title, line) → { v, n, since }, and
// anything that moves by itself through ctx.live.anims.push(env => …), run only while in view.

import { el, f } from './lib/ink.js';
import { lerp } from './lib/motion.js';
import {
    SP, GOLD, P, S, B, C, M, F, G, shade, rect, wallRect, oval, text, tileRoof, thatchRoof, brick, pane,
    chochin, lamp, smoke, kokuDial, banner, pine, blossomTree, roundTree, bamboo, barrel, asagao
} from './kit.js';

const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const box = (g, x0, y0, x1, y1, mat, w = SP * 0.8) => M(g, rect(x0, y0, x1, y1), mat, w);
const lines = (g, n, fn, w = SP * 0.4) => P(g, seq(n, fn).join(' '), w);
const under = (g, x0, x1, y, h = 9) => shade(g, rect(x0, y, x1, y + h));
const spin = (r, n, rot = 0) => seq(n, i => { const a = rot + i / n * Math.PI * 2; return `M0 0 L${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; }).join(' ');
const petals = (x, y, r) => seq(5, i => { const a = i * 1.257 - 1.57; return oval(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.72); }).join(' ');

export function createFamilies({ sign, posts, win, waterAt, sitter, machiya, shelves, has }) {
    // ---------------------------------------------------------------- pieces several places share

    const swing = (ctx, x, y, k = 10) => { const grp = G(ctx.g); ctx.live.swing.push({ grp, x, y, p: { a: 0, v: 0, ph: ctx.rnd() * 6 }, k }); return grp; };
    // a string of little flags between two points
    function bunting(ctx, x0, x1, y, sag, mats) {
        const n = Math.max(3, Math.round((x1 - x0) / 9)), at = t => [lerp(x0, x1, t), y + sag * 4 * t * (1 - t)];
        P(ctx.g, `M${f(x0)} ${f(y)} Q${f((x0 + x1) / 2)} ${f(y + sag * 2)} ${f(x1)} ${f(y)}`, SP * 0.45);
        mats.forEach((m, k) => M(ctx.g, seq(n, i => { if (i % mats.length !== k) return ''; const [a, b] = at((i + 0.5) / n); return `M${f(a - 2.6)} ${f(b)} L${f(a + 2.6)} ${f(b)} L${f(a)} ${f(b + 6)}Z`; }).join(' '), m, SP * 0.4));
    }
    // a row of small flowers in a bed
    function bed(g, x0, x1, mats, rnd, h = 7) {
        const n = Math.round((x1 - x0) / 4), st = [], by = mats.map(() => []);
        for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n) + rnd(-1, 1), y = -h * rnd(0.6, 1.2); st.push(`M${f(x)} 0 Q${f(x + 0.8)} ${f(y / 2)} ${f(x)} ${f(y)} m0 ${f(-y * 0.5)} q2 -1.4 3 -0.4`); by[i % mats.length].push(petals(x, y, 0.95)); }
        P(g, st.join(' '), SP * 0.35);
        by.forEach((d, k) => d.length && M(g, d.join(' '), mats[k], SP * 0.22));
    }
    function pitHouse(ctx, x, w, h) {
        const { g, rnd } = ctx;
        thatchRoof(g, { x0: x - w / 2, x1: x + w / 2, eave: -2, ridge: -h, inset: w * 0.42, round: 0.9, rnd });
        F(g, `M${f(x - w * 0.5)} -2 Q${f(x - w * 0.3)} ${f(-h * 0.5)} ${f(x - w * 0.12)} ${f(-h * 0.86)} L${f(x - w * 0.02)} ${f(-h * 0.8)} Q${f(x - w * 0.2)} ${f(-h * 0.4)} ${f(x - w * 0.3)} -2Z`, 'moss').setAttribute('opacity', '0.55');
        M(g, `M${f(x - w * 0.12)} ${f(-h - 4)} l${f(w * 0.24)} -12 M${f(x + w * 0.12)} ${f(-h - 4)} l${f(-w * 0.24)} -12`, 'woodD', SP * 1.5);
        M(g, `M${f(x - 8)} 0 L${f(x - 6.6)} -19 Q${f(x)} -23 ${f(x + 6.6)} -19 L${f(x + 8)} 0Z`, 'wood', SP * 0.8);
        ctx.live.windows.push(pane(g, ctx.gl, x - 4.6, -15, x + 4.6, 0, rnd, { thr: 0.05, spill: true }));
        P(g, rect(x - 4.6, -15, x + 4.6, 0), SP * 0.6);
        ctx.live.smokes.push(smoke(g, x, -h - 8, rnd, { rate: 0.9 }));
    }
    // 火焔土器: a pot with a rim of flames, bigger than its owner
    function flamePot(ctx, x, s, title, line) {
        const a = G(ctx.g); a.setAttribute('transform', `translate(${f(x)} 0) scale(${s})`);
        const fire = el('path', { fill: '#f3a54d', opacity: 0 }, a);
        M(a, 'M-5 0 Q-7 -9 -8 -15 Q-9 -20 -12 -23 L-13 -30 Q-10 -28 -9 -32 Q-7 -28 -5 -33 Q-3 -28 0 -34 Q3 -28 5 -33 Q7 -28 9 -32 Q10 -28 13 -30 L12 -23 Q9 -20 8 -15 Q7 -9 5 0Z', 'beni', SP * 0.9);
        P(a, 'M-11 -23 Q0 -20 11 -23 M-8 -15 Q0 -12.6 8 -15 M-6.6 -8 Q0 -6 6.6 -8 M-7 -19 q2 -2.6 4 0 t4 0 t4 0 M-9 -27 q1.6 -2.4 3 0 q1.6 -2.4 3 0 M3 -27 q1.6 -2.4 3 0 q1.6 -2.4 3 0 M-5 -12 l1 3 M-2 -11.6 l1 3 M1 -11.6 l1 3 M4 -12 l1 3', SP * 0.45);
        const q = ctx.toy(a, title, line);
        ctx.live.anims.push(e => { if (q.v <= 0) { if (q.lit) { q.lit = 0; fire.setAttribute('opacity', 0); } return; } q.lit = 1; const h = 26 * q.v, w = k => Math.sin(e.t * 9 + k) * 2.4; fire.setAttribute('d', `M-9 -30 Q${f(-8 + w(1))} ${f(-34 - h * 0.6)} ${f(-3 + w(2))} ${f(-32 - h)} Q${f(1 + w(3))} ${f(-36 - h * 0.4)} ${f(4 + w(4))} ${f(-34 - h * 0.8)} Q${f(9 + w(5))} ${f(-34 - h * 0.3)} 9 -30Z`); fire.setAttribute('opacity', f(Math.min(1, q.v * 1.6))); });
    }
    // a bell that rings when it is touched
    function bell(ctx, x, y, s, title, line, mat = 'copper') {
        const grp = G(ctx.g);
        P(grp, 'M0 0 L0 4', SP * 0.8);
        M(grp, 'M-7 22 Q-5.6 19 -5.6 12 Q-5.6 4 0 4 Q5.6 4 5.6 12 Q5.6 19 7 22 Q0 24 -7 22Z', mat, SP * 0.8);
        P(grp, 'M-5.4 10 Q0 11.4 5.4 10 M-5.8 17 Q0 18.6 5.8 17 M-1.6 4 l0 6 M1.6 4 l0 6', SP * 0.4);
        const q = ctx.toy(grp, title, line, { fall: 0.3 }), ring = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.5 }, ctx.g);
        ctx.live.anims.push(e => {
            grp.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${s}) rotate(${f(Math.sin(q.since * 7) * 20 * q.v * q.v + e.wind * 1.2)})`);
            if (q.v > 0.02) { const r = (1 - q.v) * 60 + 8; ring.setAttribute('d', `${oval(x, y + 14 * s, r, r * 0.8)} ${oval(x, y + 14 * s, r * 0.6, r * 0.48)}`); ring.setAttribute('opacity', f(q.v * 0.6)); q.on = 1; } else if (q.on) { q.on = 0; ring.setAttribute('opacity', 0); }
        });
        return q;
    }
    // something light that hops when it is touched: petals, stars, notes, sparks
    function burst(ctx, q, x, y, d, mat, { n = 10, r = 46, up = 26, s = 1 } = {}) {
        const parts = seq(n, i => ({ a: i / n * 6.28 + ctx.rnd() * 0.5, k: 0.5 + ctx.rnd() * 0.5, n: el('path', { d, class: 'm-' + mat, stroke: 'currentColor', 'stroke-width': SP * 0.35, style: 'pointer-events:none;display:none' }, ctx.g) }));
        ctx.live.anims.push(() => {
            if (q.v <= 0.01) { if (q.b) { q.b = 0; parts.forEach(p => { p.n.style.display = 'none'; }); } return; }
            const u = 1 - q.v;
            if (!q.b) { q.b = 1; parts.forEach(p => { p.n.style.display = ''; }); }
            for (const p of parts) { p.n.setAttribute('transform', `translate(${f(x + Math.cos(p.a) * r * p.k * Math.sqrt(u))} ${f(y + Math.sin(p.a) * r * 0.6 * p.k * Math.sqrt(u) - up * u + 40 * u * u)}) rotate(${f(u * 260 * (p.k - 0.7))}) scale(${f(s * (0.6 + q.v * 0.6))})`); p.n.setAttribute('opacity', f(Math.min(1, q.v * 2))); }
        });
    }
    const PETAL = 'M0 -2.4 Q2 -0.6 0 2.4 Q-2 -0.6 0 -2.4Z', STAR = 'M0 -3.4 L0.9 -0.9 L3.4 0 L0.9 0.9 L0 3.4 L-0.9 0.9 L-3.4 0 L-0.9 -0.9Z', NOTE = 'M-1.8 2 a1.6 1.2 0 1 0 3 0 L1.2 -4 L3.6 -3 L3.6 -1.6 L1.2 -2.6 L1.2 2Z', LEAF = 'M0 3 Q-4 0 -2.4 -3 Q0 -1.4 2.4 -3 Q4 0 0 3Z';

    return {
        // ============================================================ 縄文
        jomon(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, '櫓')) {
                // six great chestnut trunks, three decks, knotted cords and a beacon at the top
                const xs = [-30, -18, -6, 6, 18, 30].map(x => x * (w / 150));
                for (const x of xs) { M(g, `M${f(x - 2.6)} 0 Q${f(x - 1.4)} -60 ${f(x * 0.92 - 1.9)} -128 L${f(x * 0.92 + 1.9)} -128 Q${f(x + 2.4)} -60 ${f(x + 2.6)} 0Z`, 'wood', SP * 0.9); }
                P(g, xs.map(x => `M${f(x - 0.4)} -8 q0.8 -10 0 -18 M${f(x + 0.6)} -50 q-0.8 -8 0 -16 M${f(x * 0.95)} -92 q0.8 -8 0 -16`).join(' '), SP * 0.35);
                for (const y of [-42, -84, -124]) {
                    box(g, xs[0] - 8, y - 3.4, xs[5] + 8, y, 'woodD', SP);
                    lines(g, 13, i => `M${f(lerp(xs[0] - 7, xs[5] + 7, i / 12))} ${y - 3.4} l0 3.4`, SP * 0.4);
                    P(g, `M${f(xs[0] - 8)} ${y - 12} L${f(xs[5] + 8)} ${y - 12} ${seq(9, i => `M${f(lerp(xs[0] - 7, xs[5] + 7, i / 8))} ${y - 12} l0 9`).join(' ')}`, SP * 0.6);
                }
                P(g, `M${f(xs[1] - 5)} 0 L${f(xs[2] - 5)} -42 M${f(xs[1] + 1)} 0 L${f(xs[2] + 1)} -42 ${seq(7, i => { const t = (i + 0.6) / 7; return `M${f(lerp(xs[1], xs[2], t) - 5)} ${f(-42 * t)} l6 0`; }).join(' ')}`, SP * 0.8);
                [-42, -84].forEach((y, k) => [0.12, 0.38, 0.62, 0.88].forEach((t, i) => { const c = swing(ctx, lerp(xs[0], xs[5], t), y, 8); P(c, 'M0 0 q1.4 6 0 11 q-1.4 5 0 9', SP * 0.7); M(c, `${oval(0, 7, 1.7, 1.4)} ${oval(0, 13, 1.7, 1.4)} ${oval(0, 19, 1.9, 1.6)}`, (i + k) % 2 ? 'shu' : 'teal', SP * 0.4); }));
                thatchRoof(g, { x0: xs[0] - 14, x1: xs[5] + 14, eave: -138, ridge: -164, inset: 18, rnd });
                P(g, `M${f(xs[0] + 1)} -127 L${f(xs[0] + 1)} -138 M${f(xs[5] - 1)} -127 L${f(xs[5] - 1)} -138`, SP * 1.4);
                ctx.live.windows.push(pane(g, ctx.gl, -6, -137, 6, -128, rnd, { thr: 0, lateOff: 9 }));
                flamePot(ctx, xs[0] - 22, 0.9, '火焔土器', n => n % 2 ? '縁がほんとうに燃えだした。だれも驚かない。' : 'もう一度、ぼうっと。煮炊きがはかどる。');
                sign(ctx, xs[5] + 9, -52, 10, { vertical: true, h: 40, colour: '#b3261e', light: true });
            } else if (has(d, '渡し')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 4, w * 0.12, -6));
                const boat = G(g), bx = -w * 0.2;
                M(boat, 'M-26 -8 Q-27 0 -18 0 L18 0 Q27 0 26 -9 L22 -8 Q0 -5 -22 -7Z', 'wood', SP * 0.9);
                P(boat, 'M-22 -3 Q0 -1 22 -3.6 M-8 -6 l0 5 M8 -6 l0 5', SP * 0.4);
                F(boat, 'M-14 -7 L-11 -11 L-8 -7Z M-7 -7 L-3 -12 L0 -7Z M1 -7 L4 -10.4 L7 -7Z', 'ai'); P(boat, 'M-14 -7 L-11 -11 L-8 -7 M-7 -7 L-3 -12 L0 -7 M1 -7 L4 -10.4 L7 -7 M16 -7 L10 -50', SP * 0.7);
                const q = ctx.toy(boat, '黒曜石の丸木舟', '割ればどこまでも鋭い、夜の色の石を積んでいる。');
                ctx.live.anims.push(e => boat.setAttribute('transform', `translate(${f(bx)} ${f(-3 + Math.sin(e.t * 1.1) * 0.8)}) rotate(${f(Math.sin(e.t * 0.9) * 1.6 + Math.sin(q.since * 6) * 11 * q.v)})`));
                pitHouse(ctx, w * 0.3, 52, 48);
                P(g, `M${f(-w * 0.46)} 0 L${f(-w * 0.44)} -34 M${f(-w * 0.3)} 0 L${f(-w * 0.32)} -34 M${f(-w * 0.47)} -32 L${f(-w * 0.29)} -32`, SP * 1.1);
                seq(4, i => { const c = swing(ctx, -w * 0.44 + i * w * 0.037, -32, 9); M(c, 'M0 0 Q3 5 0 11 Q-3 5 0 0Z M0 11 l-2.4 3 l4.8 0Z', i % 2 ? 'iron' : 'coral', SP * 0.45); });
                sign(ctx, w * 0.06, -46, 10, { vertical: true, h: 34 });
            } else if (has(d, '渓')) {
                pitHouse(ctx, -w * 0.24, 62, 54);
                ctx.live.waters.push(waterAt(ctx, w * 0.02, w / 2 - 4, -5));
                // boulders of jade, lit from inside after dark
                [[w * 0.12, 9, 7], [w * 0.24, 13, 11], [w * 0.36, 8, 6]].forEach(([x, rx, h], i) => {
                    const a = G(g), gem = M(a, `M${f(x - rx)} -3 Q${f(x - rx * 0.9)} ${f(-h - 2)} ${f(x - rx * 0.1)} ${f(-h - 3)} Q${f(x + rx * 0.9)} ${f(-h)} ${f(x + rx)} -3 Q${f(x)} 0 ${f(x - rx)} -3Z`, i === 1 ? 'neonG' : 'teal', SP * 0.8);
                    P(a, `M${f(x - rx * 0.5)} ${f(-h * 0.7)} q${f(rx * 0.4)} -3 ${f(rx * 0.8)} -1 M${f(x)} -5 q${f(rx * 0.3)} -2 ${f(rx * 0.6)} 0`, SP * 0.4);
                    if (i === 1) { const q = ctx.toy(a, '翡翠の大珠', n => `みがかれる前から、川の底で${n}回光った。`), gl = el('circle', { cx: f(x), cy: f(-h), r: 34, fill: 'url(#e-blueglow)', opacity: 0 }, ctx.gl); ctx.live.anims.push(e => gl.setAttribute('opacity', f(Math.max(q.v, e.lamp * (0.4 + 0.12 * Math.sin(e.t * 1.3))) * 0.8))); }
                });
                // the little shrine on its stilts, a red cord round its roof
                box(g, w * 0.4 - 7, -24, w * 0.4 + 7, -10, 'wood'); posts(g, [w * 0.4 - 6, w * 0.4 + 6], -10, 0, SP); M(g, `M${f(w * 0.4 - 12)} -23 L${f(w * 0.4)} -36 L${f(w * 0.4 + 12)} -23Z`, 'straw', SP * 0.8); M(g, rect(w * 0.4 - 3, -21, w * 0.4 + 3, -10), 'woodD', SP * 0.5);
                sign(ctx, -w * 0.24 + 40, -40, 10, { vertical: true, h: 36 });
            } else {
                pitHouse(ctx, -w * 0.3, 54, 46);
                // the guardian of the gate: a clay figure as tall as the trees, goggle-eyed
                const a = G(g), x = -w * 0.02;
                M(a, `M${f(x - 11)} 0 L${f(x - 12)} -14 Q${f(x - 20)} -22 ${f(x - 20)} -36 Q${f(x - 25)} -44 ${f(x - 18)} -50 L${f(x - 12)} -48 Q${f(x - 17)} -62 ${f(x - 11)} -72 L${f(x - 12)} -80 L${f(x - 5)} -75 Q${f(x)} -77 ${f(x + 5)} -75 L${f(x + 12)} -80 L${f(x + 11)} -72 Q${f(x + 17)} -62 ${f(x + 12)} -48 L${f(x + 18)} -50 Q${f(x + 25)} -44 ${f(x + 20)} -36 Q${f(x + 20)} -22 ${f(x + 12)} -14 L${f(x + 11)} 0 L${f(x + 3)} 0 L${f(x)} -12 L${f(x - 3)} 0Z`, 'beni', SP);
                const eyes = M(a, `${oval(x - 6, -62, 5.4, 4.2)} ${oval(x + 6, -62, 5.4, 4.2)}`, 'cream', SP * 0.8);
                P(a, `M${f(x - 10.6)} -62 l9.2 0 M${f(x + 1.4)} -62 l9.2 0 M${f(x - 12)} -48 Q${f(x)} -44 ${f(x + 12)} -48 M${f(x - 18)} -34 q6 -5 12 0 t12 0 t12 0 M${f(x - 16)} -26 Q${f(x)} -22 ${f(x + 16)} -26 M${f(x - 12)} -15 Q${f(x)} -12 ${f(x + 12)} -15 ${oval(x, -36, 3, 3)} ${oval(x, -36, 1.2, 1.2)} M${f(x - 2)} -53 l4 0`, SP * 0.55);
                const q = ctx.toy(a, '土偶守', n => n % 2 ? '目がひらいた。……と思ったら、また眠った。' : '「かゆい」とは、言わなかった。'), gl = seq(2, i => el('circle', { cx: f(x - 6 + i * 12), cy: -62, r: 13, fill: 'url(#e-blueglow)', opacity: 0 }, ctx.gl));
                ctx.live.anims.push(e => { const o = f(Math.max(q.v * 1.4, e.lamp * 0.5)); gl.forEach(n => n.setAttribute('opacity', o)); eyes.setAttribute('class', q.v > 0.1 || e.lamp > 0.4 ? 'm-neonC' : 'm-cream'); });
                // lacquer trees, scored and dripping red into their cups
                for (let i = 0; i < 2; i++) { const tx = w * 0.22 + i * 24; roundTree(g, tx, 72 + i * 12, rnd); M(g, seq(3, k => `M${f(tx - 2)} ${-22 - k * 7} l4 1 l0 1.8 l-4 -1Z`).join(' '), 'shu', SP * 0.4); M(g, `M${f(tx - 3)} -17 l6 0 l-1 5 l-4 0Z`, 'woodD', SP * 0.5); }
                sign(ctx, w * 0.45, -46, 10, { vertical: true, h: 38, colour: '#b3261e', light: true });
            }
        },

        // ============================================================ 平安
        heian(ctx, w) {
            const { g, rnd, d } = ctx, wing = has(d, '漏刻', '天文台', '水路', '桑', '宝庫');
            if (has(d, '漏刻')) {
                // four stepped tanks of bronze, each pouring into the next, and a float that tells the hour
                const a = G(g), falls = [];
                for (let i = 0; i < 4; i++) {
                    const x = -w * 0.42 + i * 15, y = -74 + i * 16;
                    P(a, `M${f(x + 2)} 0 L${f(x + 2)} ${f(y + 13)} M${f(x + 11)} 0 L${f(x + 11)} ${f(y + 13)}`, SP * 1.1);
                    box(a, x, y, x + 13, y + 13, 'copper'); F(a, rect(x + 1, y + 1, x + 12, y + 4), 'water'); P(a, `M${f(x)} ${f(y + 6)} l13 0 M${f(x + 13)} ${f(y + 9)} l4 0`, SP * 0.5);
                    M(a, oval(x + 6.5, y + 9.6, 1.6, 1.6), 'gold', SP * 0.4);
                    falls.push(el('path', { class: 'm-water', stroke: 'currentColor', 'stroke-width': SP * 0.3, d: '' }, a));
                }
                const q = ctx.toy(a, '四段の漏刻', n => n % 3 === 0 ? 'こぼれた一滴が、きょうの正午になった。' : '水が一段おりるたびに、都がひとつ年をとる。', { fall: 0.35 });
                ctx.live.anims.push(e => falls.forEach((n, i) => { const x = -w * 0.42 + i * 15 + 17, y = -65 + i * 16, h = i === 3 ? 9 : 7, k = 0.8 + 0.3 * Math.sin(e.t * 8 + i) + q.v * 2.2; n.setAttribute('d', `M${f(x - k)} ${y} Q${f(x + 1.4)} ${y + 1} ${f(x + 1 + k)} ${y + h + 6 * q.v} L${f(x - 0.6 - k)} ${y + h + 6 * q.v}Z`); }));
                box(g, -w * 0.42 + 60, -17, -w * 0.42 + 76, 0, 'copper'); ctx.live.dials.push(kokuDial(g, -w * 0.42 + 68, -30, 9));
            } else if (has(d, '天文台')) {
                // a stepped dais of stone with the armillary sphere of the bureau turning on it
                [[0, 0.4], [-13, 0.33], [-26, 0.26]].forEach(([y, k]) => { box(g, -w * 0.23 - w * k * 0.45, y - 13, -w * 0.23 + w * k * 0.45, y, 'stone'); });
                lines(g, 9, i => `M${f(-w * 0.4 + i * w * 0.042)} -6.5 l${f(w * 0.03)} 0`);
                const a = G(g); a.setAttribute('transform', `translate(${f(-w * 0.23)} -62)`);
                M(a, 'M-10 23 L-6 12 L6 12 L10 23Z', 'goldD', SP * 0.8); F(a, oval(0, 0, 19, 19), 'cream').setAttribute('opacity', '0.4');
                const r1 = P(a, '', SP * 1.4), r2 = P(a, '', SP * 1.1), r3 = P(a, oval(0, 0, 19, 19), SP * 1.6); [r1, r2, r3].forEach(n => { n.style.stroke = 'var(--m-goldD)'; });
                M(a, oval(0, 0, 3, 3), 'gold', SP * 0.6);
                const q = ctx.toy(a, '渾天儀', n => `天をひとまわり早送り。${n}年ぶんの星がすぎた。`, { fall: 0.22 }); let turn = 0;
                ctx.live.anims.push(e => { turn += e.dt * (0.25 + q.v * q.v * 7); r1.setAttribute('d', oval(0, 0, 19, Math.abs(Math.sin(turn)) * 17 + 1.5)); r2.setAttribute('d', oval(0, 0, Math.abs(Math.cos(turn * 0.7)) * 17 + 1.5, 19)); });
            } else if (has(d, '水路')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 6, -w * 0.0, -6));
                const x0 = -w * 0.45, x1 = -w * 0.02, m = (x0 + x1) / 2;
                M(g, `M${f(x0)} -5 Q${f(m)} -29 ${f(x1)} -5 L${f(x1)} -10 Q${f(m)} -34 ${f(x0)} -10Z`, 'shu', SP * 0.8);
                P(g, `M${f(x0)} -20 Q${f(m)} -44 ${f(x1)} -20`, SP * 1.2);
                lines(g, 7, i => { const t = i / 6, y = -10 - 48 * t * (1 - t); return `M${f(lerp(x0, x1, t))} ${f(y)} l0 -10`; }, SP * 1);
                M(g, [x0, m, x1].map((x, i) => `M${f(x - 1.6)} ${f(i === 1 ? -33 : -21)} q1.6 -5 3.2 0Z`).join(' '), 'gold', SP * 0.4);
                M(g, seq(4, i => oval(x0 + 12 + i * 13, -3.4, 4, 1.4)).join(' '), 'leafD', SP * 0.4); M(g, petals(x0 + 25, -5.4, 1.7), 'sakura', SP * 0.35);
            } else if (has(d, '桑')) {
                for (let i = 0; i < 3; i++) roundTree(g, -w * 0.42 + i * 19, 52 + (i % 2) * 10, rnd);
                // star silk hung between the trees: a skein that shines when it is plucked
                const a = G(g), hook = [-w * 0.42, -w * 0.42 + 38];
                const th = seq(4, () => P(a, '', SP * 0.6)); th.forEach((n, i) => { n.style.stroke = `var(--m-${['neonY', 'neonC', 'lilac', 'neonP'][i]})`; n.setAttribute('stroke-width', 1.1); });
                F(a, rect(hook[0], -30, hook[1], -10), 'cream').setAttribute('opacity', '0');
                const q = ctx.toy(a, '星桑の糸', '糸をはじくと、七夕の音がした。');
                ctx.live.anims.push(e => th.forEach((n, i) => { const y = -28 + i * 4.4, s = 5 + Math.sin(e.t * 26 + i * 2) * 6 * q.v + e.wind * 0.6; n.setAttribute('d', `M${f(hook[0])} ${y} Q${f((hook[0] + hook[1]) / 2)} ${f(y + s)} ${f(hook[1])} ${y}`); }));
            } else if (has(d, '宝庫')) {
                // azekura: a storehouse of stacked logs on stilts, a treasure light under its door
                const x0 = -w * 0.46, x1 = -w * 0.02;
                M(g, [0.08, 0.36, 0.64, 0.92].map(t => rect(lerp(x0, x1, t) - 2.4, -22, lerp(x0, x1, t) + 2.4, 0)).join(' '), 'woodD', SP * 0.8);
                box(g, x0, -64, x1, -21, 'wood');
                lines(g, 9, i => `M${f(x0 - 2)} ${f(-60 + i * 4.6)} L${f(x1 + 2)} ${f(-60 + i * 4.6)}`, SP * 0.55); under(g, x0, x1, -64, 10);
                const door = G(g), c = (x0 + x1) / 2; ctx.live.windows.push(pane(door, ctx.gl, c - 8, -50, c + 8, -21, rnd, { thr: 0, lateOff: 9 }));
                const L = box(door, c - 8, -50, c, -21, 'shu'), Rr = box(door, c, -50, c + 8, -21, 'shu');
                const q = ctx.toy(door, '正倉のとびら', '千二百年ぶりに、ちょっとだけ。……まぶしい。', { fall: 0.25 });
                ctx.live.anims.push(() => { const k = Math.min(1, q.v * 2.2) * 6; if (k !== q.k) { q.k = k; L.setAttribute('d', rect(c - 8, -50, c - k, -21)); Rr.setAttribute('d', rect(c + k, -50, c + 8, -21)); } });
                tileRoof(g, { x0: x0 - 8, x1: x1 + 8, eave: -64, ridge: -88, inset: 16, mat: 'copper' });
            }
            // a shinden hall on a raised floor: vermilion posts, green blinds, railings, a deep roof
            const x0 = wing ? w * 0.05 : -w * 0.42, x1 = w * 0.44, n = wing ? 3 : 5;
            box(g, x0 - 3, -5, x1 + 3, 0, 'stone'); box(g, x0 - 1, -14, x1 + 1, -10.4, 'wood'); box(g, x0 + 2, -56, x1 - 2, -14, 'plaster', SP * 0.6);
            const pp = seq(n, i => lerp(x0 + 4, x1 - 4, i / (n - 1)));
            for (let i = 0; i < n - 1; i++) {
                const a = pp[i] + 2.4, b = pp[i + 1] - 2.4;
                win(ctx, a, -50, b, -15, 'plain', { sil: i === 0 ? 'sit' : null });
                const down = [-30, -22, -34, -26][i % 4];
                M(g, rect(a, -50, b, down), 'leaf', SP * 0.6); lines(g, Math.round((down + 50) / 2.2), k => `M${f(a)} ${f(-48 + k * 2.2)} L${f(b)} ${f(-48 + k * 2.2)}`, SP * 0.26);
                M(g, [0.25, 0.75].map(t => rect(lerp(a, b, t) - 1.1, -50, lerp(a, b, t) + 1.1, down)).join(' '), 'lilac', SP * 0.3); M(g, oval((a + b) / 2, down + 1, 1.8, 1.4), 'gold', SP * 0.3);
            }
            M(g, pp.map(x => rect(x - 1.8, -57, x + 1.8, 0)).join(' '), 'shu', SP * 0.7);
            M(g, `${rect(x0 - 5, -23.4, x1 + 5, -21.6)} ${rect(x0 - 5, -18, x1 + 5, -16.6)}`, 'shu', SP * 0.5);
            box(g, x0 - 2, -61, x1 + 2, -56, 'shu', SP * 0.6); under(g, x0, x1, -56, 8);
            tileRoof(g, { x0: x0 - 17, x1: x1 + 17, eave: -60, ridge: -94, inset: 26, sori: 5, tile: 6.4, mat: 'copper' });
            sign(ctx, (x0 + x1) / 2, -79, Math.min(56, x1 - x0 - 26), { h: 10 });
            ctx.live.lanterns.push(chochin(g, ctx.gl, x1 - 2, -56, rnd), chochin(g, ctx.gl, x0 + 2, -56, rnd));
            // 几帳: a curtain stand whose ribbons move with the air
            [0, 1, 2].forEach(i => { const c = swing(ctx, lerp(x0, x1, 0.5) - 6 + i * 6, -15.5, 7); M(c, 'M-2.6 0 Q-3 6 -2.6 12 L2.6 12 Q3 6 2.6 0Z', ['sakura', 'cream', 'lilac'][i], SP * 0.4); });
        },

        // ============================================================ 平泉
        hiraizumi(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, '光堂')) {
                // the golden hall: gold walls, inlaid posts, a steep roof with a jewel on it
                box(g, -w * 0.36, -7, w * 0.36, 0, 'stone'); box(g, -w * 0.32, -10, w * 0.32, -7, 'woodD');
                box(g, -w * 0.3, -62, w * 0.3, -10, 'gold');
                const door = G(g); win({ ...ctx, g: door }, -w * 0.08, -52, w * 0.08, -10, 'grid', { thr: 0.0, lateOff: 9, spill: true });
                [-0.19, 0.19].forEach(k => { win(ctx, w * k - 9, -50, w * k + 9, -24, 'grid', { thr: 0.05 }); });
                M(g, [-0.3, -0.1, 0.1, 0.3].map(k => rect(w * k - 2.4, -62, w * k + 2.4, -10)).join(' '), 'goldD', SP * 0.7);
                lines(g, 16, i => { const x = w * [-0.3, -0.1, 0.1, 0.3][i % 4], y = -56 + Math.floor(i / 4) * 12; return oval(x, y, 1.4, 1.4); }, SP * 0.4);
                M(g, `M${f(-w * 0.45)} -60 Q0 -65 ${f(w * 0.45)} -60 Q${f(w * 0.2)} -72 ${f(w * 0.06)} -100 L${f(-w * 0.06)} -100 Q${f(-w * 0.2)} -72 ${f(-w * 0.45)} -60Z`, 'gold', SP);
                lines(g, 13, i => { const t = i / 12 - 0.5; return `M${f(w * 0.86 * t)} -62 Q${f(w * 0.36 * t)} -74 ${f(w * 0.11 * t)} -99`; }, SP * 0.45); under(g, -w * 0.3, w * 0.3, -61, 8);
                M(g, `M-5 -100 L5 -100 L3 -105 L-3 -105Z M0 -118 Q6 -110 0 -105 Q-6 -110 0 -118Z`, 'gold', SP * 0.7);
                seq(2, i => { const c = swing(ctx, (i ? 1 : -1) * w * 0.43, -59, 8); P(c, 'M0 0 l0 3', SP * 0.5); M(c, 'M-2.4 8 Q-2 3 0 3 Q2 3 2.4 8Z', 'goldD', SP * 0.45); });
                ctx.live.mirrors.push({ n: null, glow: el('ellipse', { cx: 0, cy: -40, rx: w * 0.4, ry: 50, fill: 'url(#e-sunglow2)', opacity: 0 }, ctx.gl) });
                const q = ctx.toy(door, '光堂の扉', n => n % 2 ? '中から、もうひとつの朝がもれてきた。' : '金の埃がきらきら舞う。くしゃみは禁止。', { fall: 0.4 });
                burst(ctx, q, 0, -34, STAR, 'gold', { n: 14, r: 60, s: 1.2 });
                sign(ctx, 0, -84, 34, { h: 9 });
            } else if (has(d, '港', '川')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 4, w * 0.1, -6));
                // a ship with a sail of light, tied to the pier
                const s = G(g), bx = -w * 0.2;
                M(s, 'M-30 -8 Q-28 2 -16 2 L18 2 Q28 2 33 -11 L24 -8Z', 'wood', SP); M(s, 'M-30 -8 L24 -8 L33 -11 L32 -14 L24 -11 L-31 -11Z', 'gold', SP * 0.7); P(s, 'M-24 -3 L22 -3', SP * 0.4);
                P(s, 'M0 -10 L0 -78', SP * 1.4);
                const sail = el('path', { class: 'm-neonY', stroke: 'currentColor', 'stroke-width': SP * 0.8 }, s), rib = P(s, '', SP * 0.4);
                M(s, 'M0 -78 l9 3 l-9 3Z', 'shu', SP * 0.5);
                const q = ctx.toy(s, '光帆船', '帆に朝日をためている。満タンまであと少し。', { fall: 0.3 }), gl = el('ellipse', { cx: f(bx), cy: -44, rx: 46, ry: 42, fill: 'url(#e-warmglow)', opacity: 0 }, ctx.gl);
                ctx.live.anims.push(e => { const b = 7 + e.wind * 2 + q.v * 12 + Math.sin(e.t * 0.9); sail.setAttribute('d', `M-19 -70 L19 -70 Q${f(19 + b)} -44 20 -20 L-20 -20 Q${f(-20 + b)} -44 -19 -70Z`); rib.setAttribute('d', [-57, -44, -32].map(y => `M${f(-19 + b * 0.5)} ${y} L${f(19 + b * 0.5)} ${y}`).join(' ')); s.setAttribute('transform', `translate(${f(bx)} ${f(-5 + Math.sin(e.t * 0.8) * 0.9)}) rotate(${f(Math.sin(e.t * 0.7) * 1.2)})`); gl.setAttribute('opacity', f(e.lamp * 0.7 + q.v * 0.5)); });
                machiya(ctx, w * 0.13, w / 2 - 2, { task: 'abacus', noren: '#c9a23a', label: '金', storeys: 1, style: 'shiro' });
                sign(ctx, w * 0.31, -98, 44, { h: 10 });
            } else if (has(d, '谷')) {
                // mossy terraces: water steps down through gold-dusted moss
                [[0.5, 0], [0.42, 12], [0.32, 24], [0.2, 36]].forEach(([k, y], i) => { M(g, `M${f(-w * k)} ${-y} Q${f(-w * k)} ${-y - 13} ${f(-w * k + 10)} ${-y - 13} L${f(w * k - 26)} ${-y - 13} Q${f(w * k - 16)} ${-y - 13} ${f(w * k - 16)} ${-y}Z`, i % 2 ? 'moss' : 'leaf', SP * 0.8); F(g, rect(-w * k + 14, -y - 13, w * k - 30, -y - 11), 'water'); });
                const gl0 = G(g); M(gl0, seq(46, () => { const y = rnd(3, 50), k = lerp(0.46, 0.2, y / 50); return oval(rnd(-w * k, w * k - 20), -y, 1.1, 1); }).join(' '), 'neonY', SP * 0.25);
                const fl = seq(3, i => el('path', { class: 'm-water', stroke: 'currentColor', 'stroke-width': SP * 0.3 }, g));
                const q = ctx.toy(gl0, '金苔', 'さわると、指のかたちに光がのこる。'); burst(ctx, q, -4, -26, STAR, 'neonY', { n: 12, r: 54 });
                ctx.live.anims.push(e => fl.forEach((n, i) => { const x = -w * 0.06 + i * 9, y = -45 + i * 12, k = 2.6 + Math.sin(e.t * 7 + i) * 0.5; n.setAttribute('d', `M${f(x - k)} ${y} L${f(x + k)} ${y} L${f(x + k + 0.6)} ${y + 11} L${f(x - k - 0.6)} ${y + 11}Z`); }));
                pine(g, -w * 0.32, 92, rnd); win(ctx, w * 0.28, -28, w * 0.42, -8, 'shoji', { sil: 'sit' }); thatchRoof(g, { x0: w * 0.23, x1: w * 0.47, eave: -28, ridge: -48, inset: 10, rnd });
                sign(ctx, w * 0.2, -40, 10, { vertical: true, h: 36 });
            } else if (has(d, '丘')) {
                M(g, `M${f(-w / 2)} 0 Q${f(-w * 0.14)} -58 ${f(w / 2)} -4 L${f(w / 2)} 0Z`, 'moss', SP);
                M(g, `M${f(-w * 0.4)} 0 Q${f(-w * 0.1)} -26 ${f(w * 0.3)} 0Z`, 'aki', SP * 0.6);
                // the golden cock on the hill: it turns to where the wind is
                const a = G(g); P(a, 'M0 0 L0 -34', SP * 1.2); const hen = G(a); M(hen, 'M-9 -36 Q-15 -40 -13 -50 Q-8 -46 -5 -42 Q0 -42 3 -45 Q3 -51 7 -51 L11 -48 L7.6 -47 Q7 -38 0 -35 Q-5 -34 -9 -36Z', 'gold', SP * 0.7); M(hen, 'M4 -51 q1 -4 3 -1 q2 -2 2 2Z', 'shu', SP * 0.4); P(hen, 'M-2 -39 q3 1 4 -2 M0 -35 l0 2', SP * 0.4);
                a.setAttribute('transform', `translate(${f(-w * 0.12)} -28)`);
                const q = ctx.toy(a, '金鶏', n => `コケコッコー。きょう${n}度目の朝。`, { fall: 0.4 });
                ctx.live.anims.push(e => hen.setAttribute('transform', `translate(0 ${f(-Math.abs(Math.sin(q.since * 9)) * 12 * q.v)}) scale(${f(Math.cos(e.wind * 0.5 + q.v * 9))} 1)`));
                // ginkgo avenue, all gold
                for (const x of [-w * 0.4, w * 0.12, w * 0.3]) { M(g, `M${f(x - 2)} -4 L${f(x - 1)} -34 L${f(x + 1)} -34 L${f(x + 2)} -4Z`, 'woodD', SP * 0.7); M(g, `M${f(x)} -92 Q${f(x + 16)} -70 ${f(x + 14)} -46 Q${f(x + 8)} -28 ${f(x)} -28 Q${f(x - 8)} -28 ${f(x - 14)} -46 Q${f(x - 16)} -70 ${f(x)} -92Z`, 'gold', SP * 0.8); lines(g, 14, () => { const k = rnd(-9, 9), y = rnd(-76, -36); return `M${f(x + k)} ${f(y)} q1.4 -2 2.8 0`; }); }
                sign(ctx, w * 0.42, -44, 10, { vertical: true, h: 36 });
            } else {
                const m = machiya(ctx, -w / 2 + 4, w / 2 - 4, { task: 'hammer', noren: '#c9a23a', label: '箔', storeys: 1, style: 'shiro' });
                // sheets of leaf hung to dry: they lift and flash together
                const a = G(g), q = ctx.toy(a, '千枚の箔', '息をかけると、千枚ぜんぶが返事をした。', { fall: 0.35 });
                const sh = seq(7, i => el('path', { class: i % 2 ? 'm-gold' : 'm-neonY', stroke: 'currentColor', 'stroke-width': SP * 0.45 }, a)), y0 = m.ridge - 14;
                P(g, `M${f(-w * 0.4)} ${f(y0)} Q0 ${f(y0 + 4)} ${f(w * 0.4)} ${f(y0)} M${f(-w * 0.4)} ${f(y0 - 3)} L${f(-w * 0.4)} ${f(m.ridge + 4)} M${f(w * 0.4)} ${f(y0 - 3)} L${f(w * 0.4)} ${f(m.ridge + 4)}`, SP * 0.8);
                ctx.live.anims.push(e => sh.forEach((n, i) => { const x = lerp(-w * 0.35, w * 0.3, i / 6), s = e.wind * 1.5 + Math.sin(e.t * 1.4 + i) * 1.2 + Math.sin(e.t * 13 + i) * 6 * q.v; n.setAttribute('d', `M${f(x)} ${f(y0 + 2)} l10 0.6 Q${f(x + 10 + s * 0.4)} ${f(y0 + 7)} ${f(x + 10 + s)} ${f(y0 + 13)} l-10 -0.4 Q${f(x + s * 0.4)} ${f(y0 + 7)} ${f(x)} ${f(y0 + 2)}Z`); }));
                for (let i = 0; i < 2; i++) ctx.live.banners.push(banner(g, (i ? 1 : -1) * (w / 2 - 6), -58, 0, 8, GOLD, rnd));
                sign(ctx, 0, m.eave - 13, 70, { h: 11 });
            }
        },

        // ============================================================ 戦国
        sengoku(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, '自鳴鐘')) {
                // a clock tower: Japanese roofs, a western dial, its works open to the street
                M(g, `M-27 0 L-23 -26 L23 -26 L27 0Z`, 'stone', SP); lines(g, 8, i => `M${f(-22 + i * 6)} ${i % 2 ? -9 : -18} l5 0.4 l0 8`, SP * 0.45);
                box(g, -22, -112, 22, -26, 'plaster', SP); box(g, -22, -50, 22, -26, 'woodD', SP * 0.7); under(g, -22, 22, -112, 10);
                const cogs = G(g); box(cogs, -13, -48, 13, -28, 'room', SP * 0.6);
                const gs = [[-5, -38, 8, 10, 1], [7, -41, 5, 8, -1.6], [6, -31, 3.6, 7, 2.2]].map(([x, y, r, n, s]) => { const c = G(cogs); M(c, seq(n * 2, i => { const a = i / (n * 2) * 6.28, k = i % 2 ? r : r * 0.8; return `${i ? 'L' : 'M'}${f(Math.cos(a) * k)} ${f(Math.sin(a) * k)}`; }).join(' ') + 'Z', 'goldD', SP * 0.5); P(c, spin(r * 0.7, 4), SP * 0.4); return { c, x, y, s }; });
                const q = ctx.toy(cogs, '鳴る前の歯車', '一枚だけ、反対に回りたがっている。', { fall: 0.25 }); let a = 0;
                ctx.live.anims.push(e => { a += e.dt * (24 + q.v * 500); gs.forEach(o => o.c.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${f(a * o.s)})`)); });
                ctx.live.dials.push(kokuDial(g, 0, -80, 14));
                tileRoof(g, { x0: -36, x1: 36, eave: -110, ridge: -128, inset: 14 });
                posts(g, [-9, 9], -150, -130, SP * 1.2); bell(ctx, 0, -150, 0.8, '自鳴鐘', '誰も撞いていないのに、いい音で鳴る。', 'gold');
                tileRoof(g, { x0: -19, x1: 19, eave: -150, ridge: -162, inset: 9, tile: 4.4, oni: false });
                machiya(ctx, 28, w / 2 + 2, { task: 'hammer', storeys: 1, inner: true, noren: '#2f4d5c' });
                const s0 = -w / 2; box(g, s0, -30, -30, 0, 'wood'); shelves(g, s0 + 4, -34, -27, -4, rnd); tileRoof(g, { x0: s0 - 4, x1: -27, eave: -31, ridge: -42, inset: 7, tile: 4.4, oni: false });
                sign(ctx, 0, -62, 34, { h: 9 });
            } else if (has(d, '楽市')) {
                // the free market: striped awnings, piled goods, flags on strings; a lion of a clock on a pole
                const n = 4, sw = (w - 8) / n, goods = ['beni', 'teal', 'gold', 'lilac'];
                for (let i = 0; i < n; i++) {
                    const a = -w / 2 + 4 + i * sw, b = a + sw - 5, h = 44 + (i % 2) * 9;
                    box(g, a + 2, -h + 6, b - 2, 0, 'room', SP * 0.5); posts(g, [a + 2.4, b - 2.4], -h, 0, SP * 1.1);
                    if (i !== 1) sitter(ctx, (a + b) / 2 - 2, -13, { task: ['pour', '', 'sew', 'abacus'][i], colour: ['#7a2e3a', '', '#34507a', '#4f6b55'][i] });
                    box(g, a, -17, b, 0, 'wood', SP * 0.8); lines(g, 4, k => `M${f(lerp(a, b, (k + 0.6) / 4.4))} -17 l0 17`, SP * 0.35);
                    M(g, seq(5, k => oval(a + 5 + k * (sw - 14) / 4, -19.4 - (k % 2) * 1.2, 2.9, 2.6)).join(' '), goods[i], SP * 0.45);
                    const st = 6, cl = ['shu', 'ai', 'pine', 'beni'][i];
                    M(g, `M${f(a - 3)} ${f(-h + 2)} L${f(b + 3)} ${f(-h + 2)} L${f(b)} ${f(-h - 10)} L${f(a)} ${f(-h - 10)}Z`, 'cream', SP * 0.8);
                    F(g, seq(3, k => { const t0 = (k * 2) / st, t1 = (k * 2 + 1) / st; return `M${f(lerp(a - 3, b + 3, t0))} ${f(-h + 2)} L${f(lerp(a - 3, b + 3, t1))} ${f(-h + 2)} L${f(lerp(a, b, t1))} ${f(-h - 10)} L${f(lerp(a, b, t0))} ${f(-h - 10)}Z`; }).join(' '), cl);
                    M(g, seq(st, k => { const x = lerp(a - 3, b + 3, k / st), ww = (b - a + 6) / st; return `M${f(x)} ${f(-h + 2)} q${f(ww / 2)} 7 ${f(ww)} 0Z`; }).join(' '), 'cream', SP * 0.5);
                }
                bunting(ctx, -w / 2 + 4, w / 2 - 4, -72, 8, ['shu', 'neonY', 'teal', 'cream']);
                posts(g, [-w / 2 + 4, w / 2 - 4], -76, 0, SP * 1.2);
                for (let i = 0; i < 2; i++) ctx.live.banners.push(banner(g, (i ? 1 : -1) * w * 0.27, -104, -58, 9, ['#b3412d', '#2f4d5c'][i], rnd));
                const pot = G(g), x = -w / 2 + 4 + 1.45 * sw; M(pot, 'M-7 -17 Q-13 -26 -6 -34 L-7 -38 L7 -38 L6 -34 Q13 -26 7 -17Z', 'teal', SP * 0.8); P(pot, 'M-9.6 -28 q3 -3 6 0 t6 0 t6 0', SP * 0.5); pot.setAttribute('transform', `translate(${f(x)} 0)`);
                const q = ctx.toy(pot, 'なんでも出る壺', n => ['金平糖が出た。', '金平糖しか出ない。', 'まだ金平糖が出る。'][(n - 1) % 3]); burst(ctx, q, x, -40, STAR, 'neonP', { n: 14, r: 40, up: 34 });
                sign(ctx, w * 0.0, -96, 50, { h: 11 });
            } else if (has(d, '灰吹き')) {
                M(g, `M${f(-w * 0.5)} 0 Q${f(-w * 0.44)} -52 ${f(-w * 0.26)} -84 Q${f(-w * 0.12)} -98 ${f(w * 0.0)} -70 Q${f(w * 0.12)} -40 ${f(w * 0.16)} 0Z`, 'stoneD', SP);
                M(g, `M${f(-w * 0.44)} -40 Q${f(-w * 0.34)} -52 ${f(-w * 0.2)} -44 Q${f(-w * 0.3)} -34 ${f(-w * 0.44)} -40Z M${f(-w * 0.12)} -70 Q${f(-w * 0.02)} -72 ${f(w * 0.04)} -52 Q${f(-w * 0.06)} -54 ${f(-w * 0.12)} -70Z`, 'moss', SP * 0.5);
                // the mine mouth: a timbered adit with a truck that rolls out
                const mx = -w * 0.18; F(g, `M${f(mx - 17)} 0 L${f(mx - 14)} -34 Q${f(mx)} -42 ${f(mx + 14)} -34 L${f(mx + 17)} 0Z`, 'kuro');
                M(g, `${rect(mx - 19, -38, mx - 14, 0)} ${rect(mx + 14, -38, mx + 19, 0)} ${rect(mx - 22, -43, mx + 22, -37)}`, 'wood', SP * 0.8);
                P(g, `M${f(mx - 14)} -1.4 L${f(w * 0.14)} -1.4`, SP * 0.8);
                const cart = G(g); M(cart, 'M-9 -4 L-11 -15 L11 -15 L9 -4Z', 'iron', SP * 0.8); M(cart, 'M-9 -15 L-6 -20 L-2 -17 L2 -21 L6 -17 L9 -15Z', 'neonC', SP * 0.6); M(cart, `${oval(-5, -3.4, 3, 3)} ${oval(5, -3.4, 3, 3)}`, 'woodD', SP * 0.6);
                const q = ctx.toy(cart, '銀のトロッコ', '押しすぎた。……戻ってくるまで待とう。', { fall: 0.28 });
                ctx.live.anims.push(e => cart.setAttribute('transform', `translate(${f(mx + 4 + Math.sin(q.v * Math.PI) * w * 0.26 + Math.sin(e.t * 0.5) * 3)} 0)`));
                win(ctx, w * 0.22, -30, w * 0.44, -10, 'grid', { thr: 0, lateOff: 9 }); box(g, w * 0.18, -10, w * 0.48, 0, 'stone');
                tileRoof(g, { x0: w * 0.15, x1: w * 0.5, eave: -31, ridge: -48, inset: 9, tile: 4.6, oni: false });
                [0.26, 0.38].forEach((k, i) => { M(g, `M${f(w * k - 4)} -44 L${f(w * k - 3)} ${-66 - i * 8} L${f(w * k + 3)} ${-66 - i * 8} L${f(w * k + 4)} -44Z`, 'brick', SP * 0.8); ctx.live.smokes.push(smoke(g, w * k, -68 - i * 8, rnd, { rate: 1.6, max: 6 })); });
                sign(ctx, w * 0.12, -64, 10, { vertical: true, h: 0 });
            } else {
                const smith = has(d, '鍛冶'), m = machiya(ctx, -w / 2 + 4, w / 2 - 4, { task: smith ? 'hammer' : 'write', noren: smith ? '#2f4d5c' : '#7a2e3a', label: smith ? '螺子' : '活字', storeys: smith ? 1 : 2, upper: 'shoji', style: smith ? 'wood' : 'shiro' });
                if (smith) {
                    M(g, rect(w / 2 - 28, m.ridge - 14, w / 2 - 17, m.ridge + 18), 'brick', SP * 0.8); ctx.live.smokes.push(smoke(g, w / 2 - 22, m.ridge - 16, rnd, { rate: 1.4 }));
                    // the great screw on the roof: it turns, and rises, and comes down again
                    const a = G(g); box(a, -12, m.ridge - 3, 12, m.ridge + 3, 'goldD'); const sc = G(a); M(sc, rect(-5, -46, 5, 0), 'iron', SP * 0.8); M(sc, 'M-10 -54 L-7 -46 L7 -46 L10 -54 L7 -60 L-7 -60Z', 'gold', SP * 0.8); const th = P(sc, '', SP * 0.7);
                    const q = ctx.toy(a, '銘のある大ねじ', '右に回すと晴れ、左に回すと晴れ。', { fall: 0.24 }); let turn = 0;
                    ctx.live.anims.push(e => { turn += e.dt * (0.5 + q.v * 9); th.setAttribute('d', seq(7, i => { const y = -44 + ((i * 6.6 + turn * 6.6) % 46); return `M-5 ${f(y)} L5 ${f(y - 3)}`; }).join(' ')); sc.setAttribute('transform', `translate(0 ${f(m.ridge - 1 - Math.sin(q.v * Math.PI) * 13)})`); });
                } else {
                    P(g, `M${f(-w / 2 + 10)} ${f(-m.H1 - 10)} L${f(w / 2 - 10)} ${f(-m.H1 - 10)} ${seq(Math.floor(w / 4) - 6, i => `M${f(-w / 2 + 13 + i * 4)} ${f(-m.H1 - 10)} l0 8`).join(' ')}`, SP * 0.5);
                    // type blocks tumbling along the balcony
                    const a = G(g), blocks = seq(6, i => { const c = G(a); box(c, -4.4, -4.4, 4.4, 4.4, 'iron', SP * 0.6); text(c, 0, 0.4, 'いろはにほへ'[i], 5.6, { weight: 700 }); return c; });
                    const q = ctx.toy(a, '銀の活字', n => n % 2 ? '並べかえると、だれかの手紙になる。' : 'い、ろ、は、……ひとつ足りない。');
                    ctx.live.anims.push(() => blocks.forEach((c, i) => c.setAttribute('transform', `translate(${f(-28 + i * 11)} ${f(-m.H1 - 15 - Math.abs(Math.sin(q.since * 5 - i * 0.5)) * 22 * q.v)}) rotate(${f(q.v * 360 * (i % 2 ? 1 : -1))})`)));
                }
                sign(ctx, smith ? -w * 0.12 : 0, m.eave - 14, 58, { h: 11 });
            }
        },

        // ============================================================ 明治
        meiji(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, '凌雲閣')) {
                // the brick tower to the sky station: twelve floors, a lift that climbs, a mast for airships
                let y = 0, half = w * 0.25; const lift = G(g);
                for (let i = 0; i < 11; i++) {
                    const hh = 18 - i * 0.4, nh = half * 0.97, m = i % 3 === 2 ? 'cream' : 'brick';
                    M(lift, `M${f(-half)} ${f(y)} L${f(-nh)} ${f(y - hh)} L${f(nh)} ${f(y - hh)} L${f(half)} ${f(y)}Z`, m, SP * 0.7);
                    F(lift, `M${f(half * 0.45)} ${f(y)} L${f(nh * 0.45)} ${f(y - hh)} L${f(nh)} ${f(y - hh)} L${f(half)} ${f(y)}Z`, 'brick').setAttribute('opacity', '0.55');
                    P(lift, `M${f(-half * 0.45)} ${f(y)} L${f(-nh * 0.45)} ${f(y - hh)} M${f(half * 0.45)} ${f(y)} L${f(nh * 0.45)} ${f(y - hh)} M${f(-half - 1.4)} ${f(y - hh)} L${f(half + 1.4)} ${f(y - hh)}`, SP * 0.5);
                    for (const k of [-0.7, 0, 0.7]) win(ctx, nh * k - 3.4, y - hh + 4, nh * k + 3.4, y - 3.6, 'arch', { thr: 0.06 + i * 0.03 + Math.abs(k) * 0.1 });
                    y -= hh; half = nh;
                }
                M(g, `M${f(-half - 7)} ${f(y)} L${f(half + 7)} ${f(y)} L${f(half + 4)} ${f(y - 4)} L${f(-half - 4)} ${f(y - 4)}Z`, 'cream', SP * 0.7);
                win(ctx, -half + 2, y - 18, half - 2, y - 4, 'grid', { thr: 0 }); M(g, `M${f(-half - 2)} ${f(y - 18)} Q0 ${f(y - 40)} ${f(half + 2)} ${f(y - 18)}Z`, 'copper', SP * 0.8); P(g, `M0 ${f(y - 30)} L0 ${f(y - 54)}`, SP * 1.1);
                const fl = el('path', { class: 'm-shu', stroke: 'currentColor', 'stroke-width': SP * 0.5 }, g); ctx.live.anims.push(e => fl.setAttribute('d', `M0 ${f(y - 54)} Q${f(8 + e.wind * 2)} ${f(y - 56 + Math.sin(e.t * 5) * 2)} ${f(16 + e.wind * 2)} ${f(y - 51 + Math.sin(e.t * 5 + 1) * 2)} L${f(15 + e.wind * 2)} ${f(y - 44)} Q7 ${f(y - 47)} 0 ${f(y - 46)}Z`));
                // the glass lift on the outside
                const car = G(g), lx = w * 0.32; P(g, `M${f(lx - 6)} 0 L${f(lx - 6)} ${f(y + 14)} M${f(lx + 6)} 0 L${f(lx + 6)} ${f(y + 14)} ${seq(9, i => `M${f(lx - 6)} ${f(-10 - i * 18)} l12 -9`).join(' ')}`, SP * 0.6);
                box(car, -7, -15, 7, 0, 'glass'); box(car, -8, -18, 8, -15, 'gold'); P(car, 'M0 -15 L0 0', SP * 0.4); F(car, 'M-4.4 0 L-4.4 -7 Q-3 -11 -1.6 -7 L-1.6 0Z M1.8 0 L1.8 -6 Q3 -9.6 4.4 -6 L4.4 0Z', 'ai');
                const q = ctx.toy(car, '空の駅ゆき昇降機', n => `「上へまいります」。きょう${n}便目。`, { fall: 0.12 });
                ctx.live.anims.push(e => { const u = (Math.sin(e.t * 0.22) * 0.5 + 0.5) * 0.7 + Math.sin(q.v * Math.PI) * 0.3; car.setAttribute('transform', `translate(${f(lx)} ${f(lerp(-2, y + 32, u))})`); });
                box(g, -w * 0.3, -6, w * 0.3, 0, 'stone'); M(g, `M-8 0 L-8 -17 Q0 -26 8 -17 L8 0Z`, 'woodD', SP * 0.8);
                ctx.live.lamps.push(lamp(g, ctx.gl, w * 0.46, -56, rnd));
                sign(ctx, -w * 0.4, -72, 11, { vertical: true, h: 56, colour: '#2c2a2a', light: true });
            } else if (has(d, '烏の丘')) {
                M(g, `M${f(-w / 2)} 0 Q0 -52 ${f(w / 2)} -2 L${f(w / 2)} 0Z`, 'moss', SP);
                // the hangar: a ribbed glass vault with a beetle flyer inside
                const x0 = w * 0.02, x1 = w * 0.48, m = (x0 + x1) / 2, a = G(g);
                M(a, `M${f(x0)} 0 L${f(x0)} -26 Q${f(m)} -78 ${f(x1)} -26 L${f(x1)} 0Z`, 'glass', SP);
                F(a, `M${f(x0 + 6)} 0 L${f(x0 + 6)} -25 Q${f(m)} -68 ${f(x1 - 6)} -25 L${f(x1 - 6)} 0Z`, 'room');
                P(a, `M${f(x0 + 6)} 0 L${f(x0 + 6)} -25 Q${f(m)} -68 ${f(x1 - 6)} -25 L${f(x1 - 6)} 0 ${seq(5, i => { const t = (i + 1) / 6, y = 4 * t * (1 - t); return `M${f(lerp(x0, x1, t))} ${f(-26 - 26 * y)} L${f(lerp(x0 + 6, x1 - 6, t))} ${f(-25 - 21.5 * y)}`; }).join(' ')}`, SP * 0.6);
                const bug = G(a); M(bug, `${oval(0, 0, 16, 7)}`, 'pine', SP * 0.8); M(bug, 'M-14 -2 Q-4 -10 8 -5 Q-2 -2 -14 -2Z', 'neonG', SP * 0.5); const wing = el('path', { class: 'm-glass', stroke: 'currentColor', 'stroke-width': SP * 0.5, opacity: 0.85 }, bug); P(bug, 'M15 -2 q5 -4 7 -3 M15 1 q5 1 7 3 M-6 6 l-2 5 M4 6 l2 5', SP * 0.6);
                const q = ctx.toy(a, '玉虫型一号機', '翅を試している。まだ飛ばない。たぶん。', { fall: 0.3 });
                ctx.live.anims.push(e => { const s = q.v > 0.02 ? Math.sin(e.t * 34) * 12 : 0; wing.setAttribute('d', `M2 -6 Q-10 ${f(-22 - s)} -20 ${f(-15 - s)} Q-10 -7 2 -6Z`); bug.setAttribute('transform', `translate(${f(m)} ${f(-15 - q.v * 12)}) rotate(${f(-4 * q.v)})`); });
                P(g, `M${f(-w * 0.2)} -26 L${f(-w * 0.2)} -112 M${f(-w * 0.2 - 18)} -98 L${f(-w * 0.2 + 18)} -98 M${f(-w * 0.2 - 12)} -86 L${f(-w * 0.2 + 12)} -86`, SP * 1.3); M(g, `M${f(-w * 0.2)} -112 l12 3.4 l-12 3.6Z`, 'shu', SP * 0.5);
                ctx.live.perches.push({ x0: -w * 0.2 - 16, x1: -w * 0.2 + 16, y: -98 });
                box(g, -w * 0.46, -38, -w * 0.28, -4, 'cream'); win(ctx, -w * 0.43, -32, -w * 0.31, -16, 'sash'); tileRoof(g, { x0: -w * 0.49, x1: -w * 0.25, eave: -38, ridge: -50, inset: 7, tile: 4.4, oni: false });
                sign(ctx, m, -82, 44, { h: 10 });
            } else {
                const mill = has(d, '工場'), tall = mill ? 58 : 94, x0 = -w / 2 + 4, x1 = w / 2 - 4;
                M(g, wallRect(x0, -tall, x1, 0, 0.4), 'brick', SP); brick(g, x0, -tall, x1, 0, rnd); box(g, x0 - 2, -6, x1 + 2, 0, 'stone');
                const n = Math.max(3, Math.floor((x1 - x0) / 26));
                for (let r = 0; r < (tall > 80 ? 2 : 1); r++) for (let i = 0; i < n; i++) {
                    const a = lerp(x0 + 9, x1 - 23, i / (n - 1)), y = -tall + 13 + r * 38;
                    M(g, `M${f(a - 2)} ${f(y + 27)} L${f(a - 2)} ${f(y + 6)} Q${f(a - 2)} ${f(y - 3)} ${f(a + 7)} ${f(y - 3)} Q${f(a + 16)} ${f(y - 3)} ${f(a + 16)} ${f(y + 6)} L${f(a + 16)} ${f(y + 27)}Z`, 'cream', SP * 0.6);
                    if (r === 1 || mill) if (i === Math.floor(n / 2)) { M(g, `M${f(a - 3)} 0 L${f(a - 3)} ${f(y + 6)} Q${f(a + 7)} ${f(y - 5)} ${f(a + 17)} ${f(y + 6)} L${f(a + 17)} 0Z`, 'woodD', SP * 0.9); win(ctx, a + 1, y + 6, a + 13, y + 18, 'grid', { thr: 0.02, spill: true }); continue; }
                    win(ctx, a, y, a + 14, y + 25, 'arch', { sil: r === 0 && i === 1 ? 'wave' : null });
                }
                box(g, x0 - 3, -tall - 6, x1 + 3, -tall, 'cream', SP); lines(g, Math.floor((x1 - x0) / 5), i => `M${f(x0 + i * 5)} ${f(-tall - 1)} l0 3`);
                if (mill) {
                    // sawtooth roofs, and silk wings being tried in the wind over them
                    const k = 4, sw = (x1 - x0) / k; for (let i = 0; i < k; i++) { const a = x0 + i * sw; M(g, `M${f(a)} ${f(-tall - 6)} L${f(a)} ${f(-tall - 28)} L${f(a + sw)} ${f(-tall - 6)}Z`, 'tile', SP * 0.8); win(ctx, a, -tall - 24, a + 4.4, -tall - 8, 'plain', { thr: 0.1 }); lines(g, 5, j => `M${f(a + 7 + j * (sw - 9) / 5)} ${f(-tall - 6)} L${f(a + 7 + j * (sw - 9) / 5)} ${f(-tall - 24 + (7 + j * (sw - 9) / 5) / sw * 20)}`); }
                    const a = G(g), wg = seq(2, () => el('path', { class: 'm-cream', stroke: 'currentColor', 'stroke-width': SP * 0.7 }, a)); P(a, 'M0 0 L0 26', SP * 0.8); a.setAttribute('transform', `translate(${f(x1 - 24)} ${f(-tall - 52)})`);
                    const q = ctx.toy(a, '絹の翼', '風のほうが「もう一回」と言った。', { fall: 0.3 }); ctx.live.anims.push(e => { const s = Math.sin(e.t * (2 + q.v * 12)) * (5 + q.v * 9); wg.forEach((n, i) => { const k = i ? 1 : -1; n.setAttribute('d', `M0 0 Q${f(k * 14)} ${f(-12 + s)} ${f(k * 34)} ${f(-6 + s)} Q${f(k * 20)} ${f(2 + s * 0.5)} ${f(k * 14)} 6 Q${f(k * 6)} 3 0 4Z`); }); });
                } else {
                    // a parapet with a battery sign: the first electric light of the avenue
                    M(g, `M${f(x0)} ${f(-tall - 6)} L${f(x0)} ${f(-tall - 14)} L-26 ${f(-tall - 14)} Q0 ${f(-tall - 44)} 26 ${f(-tall - 14)} L${f(x1)} ${f(-tall - 14)} L${f(x1)} ${f(-tall - 6)}Z`, 'cream', SP * 0.8);
                    const a = G(g), y = -tall - 28; box(a, -8, y - 7, 6, y + 7, 'copper'); box(a, 6, y - 3, 9, y + 3, 'gold'); const bolt = M(a, `M-1 ${y - 5} L-5 ${y + 1} L-1.6 ${y + 1} L-3 ${y + 6} L3 ${y - 1} L-0.6 ${y - 1} L1.4 ${y - 5}Z`, 'neonY', SP * 0.4);
                    const q = ctx.toy(a, '屋井の乾電池', 'びりっ。……街路灯がいっせいに瞬いた。'); burst(ctx, q, 0, y, STAR, 'neonY', { n: 12, r: 50 }); ctx.live.anims.push(() => { if (q.v > 0 || q.o) { q.o = q.v > 0; bolt.setAttribute('opacity', f(q.v > 0 ? 0.4 + 0.6 * Math.abs(Math.sin(q.since * 30)) : 1)); } });
                    for (const k of [-1, 1]) M(g, `M${f(k < 0 ? x0 + 5 : x1 - 27)} -32 l22 0 l4 9 l-30 0Z`, k < 0 ? 'ai' : 'shu', SP * 0.7);
                }
                ctx.live.lamps.push(lamp(g, ctx.gl, x0 - 1, -52, rnd), lamp(g, ctx.gl, x1 + 1, -52, rnd));
                sign(ctx, mill ? -10 : 0, mill ? -tall + 1 : -tall - 13, Math.min(80, w - 34), { h: 11, colour: '#2c2a2a', light: true });
            }
        },

        // ============================================================ 大正
        taisho(ctx, w) {
            const { g, rnd, d } = ctx, x0 = -w / 2 + 8, x1 = w / 2 - 8, H = 78;
            const kind = has(d, '天気') ? 'sky' : has(d, '雪の手紙', '六花') ? 'snow' : has(d, '無線', '大ラッパ') ? 'radio' : 'school';
            const [wall, trim, roof] = { sky: ['teal', 'cream', 'tileD'], snow: ['cream', 'ai', 'yamaD'], radio: ['beni', 'cream', 'copper'], school: ['cream', 'moss', 'brick'] }[kind];
            // a clapboard front with a turret: sash windows, a fanlight of coloured glass, a porch
            box(g, x0 - 2, -6, x1 + 2, 0, 'stone'); M(g, wallRect(x0, -H, x1, -5, 0.5), wall, SP);
            lines(g, 16, i => `M${f(x0)} ${f(-H + 5 + i * 4.4)} L${f(x1)} ${f(-H + 5 + i * 4.4)}`, SP * 0.28);
            M(g, `${rect(x0 - 1, -H, x0 + 3, -5)} ${rect(x1 - 3, -H, x1 + 1, -5)} ${rect(x0 - 2, -H - 3, x1 + 2, -H + 1)}`, trim, SP * 0.6); under(g, x0, x1, -H + 1, 7);
            for (const [a, b, sil] of [[x0 + 9, x0 + 28, 'wave'], [x1 - 28, x1 - 9, 'sit']]) { box(g, a - 3, -H + 10, b + 3, -H + 41, trim, SP * 0.6); win(ctx, a, -H + 13, b, -H + 38, 'sash', { sil }); M(g, `M${f(a - 4)} ${f(-H + 10)} Q${f((a + b) / 2)} ${f(-H + 3)} ${f(b + 4)} ${f(-H + 10)}Z`, trim, SP * 0.6); box(g, a - 3, -H + 42, b + 3, -H + 47, 'woodD', SP * 0.6); M(g, seq(5, i => petals(a + 1 + i * 4.4, -H + 41, 1.1)).join(' '), 'coral', SP * 0.25); }
            // the porch and its rose of stained glass
            box(g, -14, -36, 14, 0, trim, SP * 0.8); box(g, -10, -30, 10, 0, 'woodD', SP * 0.8); win(ctx, -7, -27, 7, -14, 'grid', { thr: 0.03, spill: true });
            const rose = G(g); ['neonP', 'neonC', 'neonY', 'neonG', 'neonP', 'neonC'].forEach((m, i) => { const a = Math.PI + i * Math.PI / 6, b = a + Math.PI / 6; M(rose, `M0 -38 L${f(Math.cos(a) * 14)} ${f(-38 + Math.sin(a) * 13)} L${f(Math.cos(b) * 14)} ${f(-38 + Math.sin(b) * 13)}Z`, m, SP * 0.5); });
            tileRoof(g, { x0: x0 - 7, x1: x1 + 7, eave: -H - 3, ridge: -H - 27, inset: 22, tile: 6, oni: false, mat: roof });
            const tx = kind === 'snow' ? 0 : x1 - 20;
            if (kind === 'sky') {
                // the weather bureau: a cupola with a cloud engine, tap and it rains (a little)
                box(g, tx - 11, -H - 40, tx + 11, -H - 12, 'cream'); win(ctx, tx - 7, -H - 36, tx + 7, -H - 20, 'arch', { thr: 0.02 }); M(g, `M${f(tx - 14)} ${f(-H - 39)} Q${f(tx - 12)} ${f(-H - 60)} ${f(tx)} ${f(-H - 62)} Q${f(tx + 12)} ${f(-H - 60)} ${f(tx + 14)} ${f(-H - 39)}Z`, 'copper', SP * 0.8); P(g, `M${f(tx)} ${f(-H - 62)} l0 -18`, SP);
                const cups = G(g); P(cups, 'M-11 0 L11 0 M0 -11 L0 11', SP * 0.7); M(cups, [[-11, 0], [11, 0], [0, -11], [0, 11]].map(([a, b]) => oval(a, b, 2.6, 2)).join(' '), 'shu', SP * 0.5); ctx.live.spinners.push({ g: cups, x: tx, y: -H - 80, a: 0 });
                const c = G(g), rain = P(c, '', SP * 0.6), cl = M(c, 'M-20 0 Q-26 -9 -15 -11 Q-13 -21 -2 -18 Q7 -26 14 -15 Q25 -14 22 -4 Q22 2 14 1Z', 'snow', SP * 0.8); rain.style.stroke = 'var(--m-waterD)';
                const q = ctx.toy(c, '試作中の雲', n => n % 3 ? 'つつくと、小雨。' : 'こんどは虹。設計どおりではない。', { fall: 0.25 }), bow = seq(4, i => { const n = P(c, '', 1.5); n.style.stroke = `var(--m-${['shu', 'neonY', 'neonG', 'neonC'][i]})`; n.setAttribute('opacity', 0); return n; });
                ctx.live.anims.push(e => { c.setAttribute('transform', `translate(${f(x0 + 26 + Math.sin(e.t * 0.3) * 7)} ${f(-H - 52 + Math.sin(e.t * 0.8) * 2.4)})`); rain.setAttribute('d', q.v > 0.02 ? seq(9, i => { const y = (q.since * 60 + i * 13) % 44; return `M${f(-16 + i * 4)} ${f(4 + y)} l-1 5`; }).join(' ') : ''); const bo = q.n % 3 === 0 && q.v > 0 ? Math.min(1, q.v * 2) : 0; bow.forEach((n, i) => { n.setAttribute('d', bo ? `M${-26 + i * 1.8} 20 Q0 ${-46 + i * 3.6} ${26 - i * 1.8} 20` : ''); n.setAttribute('opacity', f(bo)); }); });
            } else if (kind === 'snow') {
                M(g, `M${f(x0 - 7)} ${f(-H - 4)} Q${f(x0 + 6)} ${f(-H - 24)} ${f(x0 + 18)} ${f(-H - 32)} L${f(x1 - 18)} ${f(-H - 32)} Q${f(x1 - 6)} ${f(-H - 24)} ${f(x1 + 7)} ${f(-H - 4)} Q${f(x1 - 4)} ${f(-H - 1)} ${f(x1 - 14)} ${f(-H - 7)} Q${f(x1 - 28)} ${f(-H - 2)} ${f(x1 - 42)} ${f(-H - 9)} Q0 ${f(-H - 3)} ${f(x0 + 40)} ${f(-H - 9)} Q${f(x0 + 24)} ${f(-H - 1)} ${f(x0 - 7)} ${f(-H - 4)}Z`, 'snow', SP * 0.8);
                P(g, seq(9, i => `M${f(lerp(x0, x1, i / 8))} ${f(-H - 2)} l1 ${4 + (i % 3) * 3} l1 ${-4 - (i % 3) * 3}`).join(' '), SP * 0.5);
                // a gramophone letterbox: letters go in, snow crystals come out
                const a = G(g), px = x1 - 4; M(a, `M${px - 9} 0 L${px - 9} -26 Q${px} -36 ${px + 9} -26 L${px + 9} 0Z`, 'shu', SP * 0.9); P(a, `M${px - 6} -20 l12 0`, SP * 1.2); M(a, `M${px} -32 Q${px + 2} -44 ${px - 8} -50 L${px - 22} -60 Q${px - 6} -64 ${px + 6} -56 Q${px + 8} -42 ${px + 3} -32Z`, 'gold', SP * 0.8);
                const q = ctx.toy(a, '蓄音機の投函口', '声を入れると、雪になって届く。', { fall: 0.25 }); burst(ctx, q, px - 16, -60, 'M0 -4 L0 4 M-3.5 -2 L3.5 2 M-3.5 2 L3.5 -2', 'snow', { n: 14, r: 62, up: 16, s: 1.2 });
                const y = -H - 46; M(g, oval(0, y, 15, 15), 'glass', SP); P(g, `${spin(12, 6).replace(/M0 0/g, `M0 ${f(y)}`).replace(/L(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `L${a} ${f(+b + y)}`)}`, SP * 1); box(g, -5, y + 14, 5, -H - 26, trim);
            } else if (kind === 'radio') {
                // the wireless hall: a horn as big as a room, broadcasting to nobody in particular
                P(g, `M${f(x0 + 12)} ${f(-H - 12)} L${f(x0 + 12)} ${f(-H - 78)} M${f(x0 + 4)} ${f(-H - 12)} L${f(x0 + 12)} ${f(-H - 60)} L${f(x0 + 20)} ${f(-H - 12)} M${f(x0 + 5)} ${f(-H - 70)} l14 0 M${f(x0 + 7)} ${f(-H - 62)} l10 0`, SP * 0.8); ctx.live.lamps.push(lamp(g, ctx.gl, x0 + 12, -H - 82, rnd, { kind: 'post', tint: '#ff9a7a', thr: 0.02 }));
                const a = G(g); M(a, 'M-4 0 Q-8 -14 4 -22 L16 -30 Q14 -44 30 -50 Q34 -26 12 -12 Q6 -8 6 0Z', 'gold', SP); M(a, 'M16 -30 Q14 -44 30 -50 Q36 -34 26 -24 Q19 -24 16 -30Z', 'goldD', SP * 0.7); P(a, 'M4 -21 Q12 -20 13 -13 M10 -26 Q18 -24 19 -18', SP * 0.4);
                const q = ctx.toy(a, '無線座の大ラッパ', n => ['「本日も晴天なり」。', '「本日も晴天なり」。二回言った。', '拍手だけが放送された。'][(n - 1) % 3], { fall: 0.25 }); ctx.live.anims.push(() => a.setAttribute('transform', `translate(${f(tx - 6)} ${f(-H - 22)}) rotate(${f(Math.sin(q.since * 16) * 7 * q.v)})`)); burst(ctx, q, tx + 26, -H - 66, NOTE, 'neonP', { n: 9, r: 66, up: 30, s: 1.5 });
                for (let i = 0; i < 3; i++) ctx.live.banners.push(banner(g, -12 + i * 12, -H + 5, -38, 7, ['#7a2e3a', '#6a4a8a', '#c9a23a'][i], rnd));
            } else {
                // the school of the fields: a bell gable, a blackboard outdoors, sunflowers
                box(g, tx - 9, -H - 38, tx + 9, -H - 12, 'cream'); F(g, `M${f(tx - 6)} ${f(-H - 14)} L${f(tx - 6)} ${f(-H - 28)} Q${f(tx)} ${f(-H - 35)} ${f(tx + 6)} ${f(-H - 28)} L${f(tx + 6)} ${f(-H - 14)}Z`, 'kuro'); bell(ctx, tx, -H - 34, 0.62, '授業のおわりの鐘', '畑のほうから先に「やったー」と聞こえた。', 'gold'); M(g, `M${f(tx - 13)} ${f(-H - 37)} L${f(tx)} ${f(-H - 54)} L${f(tx + 13)} ${f(-H - 37)}Z`, 'brick', SP * 0.8);
                for (let i = 0; i < 4; i++) { const x = x0 - 3 + i * 7, h = 26 + (i % 2) * 9; P(g, `M${f(x)} 0 Q${f(x + 1)} ${f(-h / 2)} ${f(x)} ${f(-h)} M${f(x)} ${f(-h * 0.4)} q5 -4 7 -1 M${f(x)} ${f(-h * 0.6)} q-5 -3 -6 0`, SP * 0.7); M(g, seq(9, k => { const a = k * 0.698; return oval(x + Math.cos(a) * 4.4, -h - 1 + Math.sin(a) * 4.4, 1.8, 1.8); }).join(' '), 'neonY', SP * 0.3); M(g, oval(x, -h - 1, 3, 3), 'woodD', SP * 0.4); }
            }
            ctx.live.lamps.push(lamp(g, ctx.gl, x0 - 4, -50, rnd));
            sign(ctx, 0, -H + 1, Math.min(78, w - 72), { h: 10 });
        },

        // ============================================================ 昭和
        showa(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, 'ペンシル')) {
                box(g, w * 0.14, -40, w * 0.48, 0, 'cream'); win(ctx, w * 0.18, -33, w * 0.44, -19, 'grid', { sil: 'sit' }); box(g, w * 0.13, -44, w * 0.49, -40, 'teal', SP * 0.7); box(g, w * 0.2, -14, w * 0.27, 0, 'beni', SP * 0.7);
                // the launch rail: a pencil rocket goes up on a tap and comes back under a parachute
                P(g, `M${f(-w * 0.44)} 0 L${f(-w * 0.12)} -62 M${f(-w * 0.36)} 0 L${f(-w * 0.09)} -56 ${seq(6, i => { const t = (i + 0.6) / 6; return `M${f(lerp(-w * 0.44, -w * 0.12, t))} ${f(-62 * t)} L${f(lerp(-w * 0.36, -w * 0.09, t))} ${f(-56 * t)}`; }).join(' ')} M${f(-w * 0.1)} 0 L${f(-w * 0.12)} -58`, SP * 0.9);
                const r = G(g); const fl = el('path', { fill: '#f3a54d' }, r); M(r, 'M-3.4 0 L-3.4 -24 Q0 -34 3.4 -24 L3.4 0Z', 'cream', SP * 0.8); M(r, 'M-3.4 -22 Q0 -34 3.4 -22Z', 'shu', SP * 0.6); M(r, 'M-3.4 -7 L-7.6 2 L-3.4 0Z M3.4 -7 L7.6 2 L3.4 0Z', 'shu', SP * 0.6); P(r, 'M-3.4 -14 l6.8 0', SP * 0.5); const ch = el('path', { class: 'm-neonP', stroke: 'currentColor', 'stroke-width': SP * 0.6 }, r), cord = P(r, '', SP * 0.4);
                const q = ctx.toy(r, 'ペンシルロケット', n => `第${n}号機、発射。全長二十三センチの大計画。`, { fall: 0.13 }), ang = Math.atan2(62, w * 0.32) * 57.3;
                ctx.live.anims.push(() => { const u = q.v > 0 ? 1 - q.v : 0; let x = -w * 0.36, y = -20, a = 90 - ang, par = 0, burn = 0; if (u > 0 && u < 0.35) { const k = u / 0.35, e = k * k; x += e * w * 0.5; y -= e * 190; burn = 1; } else if (u >= 0.35 && u < 1) { const k = (u - 0.35) / 0.65; x += w * 0.5 * (1 - k); y = lerp(-210, -20, k); a = (90 - ang) * k; par = Math.min(1, k * 6) * Math.min(1, (1 - k) * 8); } r.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(a)})`); fl.setAttribute('d', burn ? `M-3 0 Q0 ${f(18 + Math.sin(u * 300) * 5)} 3 0Z` : ''); ch.setAttribute('d', par > 0.02 ? `M${f(-14 * par)} -48 Q0 ${f(-48 - 20 * par)} ${f(14 * par)} -48 Q${f(7 * par)} -52 0 -48 Q${f(-7 * par)} -52 ${f(-14 * par)} -48Z` : ''); cord.setAttribute('d', par > 0.02 ? `M${f(-14 * par)} -48 L0 -30 L${f(14 * par)} -48` : ''); });
                for (let i = 0; i < 4; i++) { const x = -w * 0.03 + i * 8, h = 20 + i * 2; M(g, `M${f(x - 2)} -3 L${f(x - 2)} ${-h} L${f(x)} ${-h - 6} L${f(x + 2)} ${-h} L${f(x + 2)} -3Z`, ['shu', 'neonY', 'teal', 'lilac'][i], SP * 0.6); } box(g, -w * 0.06, -4, -w * 0.06 + 34, 0, 'wood');
                sign(ctx, w * 0.31, -59, 48, { h: 11 });
            } else if (has(d, '海上')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 2, w / 2 - 2, -8));
                // a capsule tower on the sea: pods plugged into a trunk; a tapped pod swaps its place
                box(g, -8, -146, 8, -2, 'iron', SP); M(g, `M-24 -2 L-8 -26 L-8 -2Z M24 -2 L8 -26 L8 -2Z`, 'iron', SP * 0.8); lines(g, 9, i => `M-8 ${-20 - i * 14} l16 0`);
                const mats = ['cream', 'coral', 'teal', 'neonY', 'cream', 'lilac', 'coral', 'cream', 'teal', 'cream'], a = G(g);
                const pods = seq(10, i => { const c = G(a), s = i % 2 ? 1 : -1, y = -36 - Math.floor(i / 2) * 22 - (s > 0 ? 9 : 0); M(c, 'M-13 -9 Q-13 -10 -12 -10 L12 -10 Q13 -10 13 -9 L13 9 Q13 10 12 10 L-12 10 Q-13 10 -13 9Z', mats[i], SP * 0.8); win({ ...ctx, g: c }, -5.6, -5.6, 5.6, 5.6, 'plain', { thr: 0.06 + (i * 0.37) % 0.5, sil: i % 3 ? null : 'sit' }).n.setAttribute('d', oval(0, 0, 6, 6)); P(c, `${oval(0, 0, 7.4, 7.4)} M9.6 -6 l0 12`, SP * 0.6); return { c, x: s * 22, y }; });
                const q = ctx.toy(a, 'カプセルの塔', n => `部屋が${n}回、席替えした。住人は寝ている。`, { fall: 0.4 }); ctx.live.anims.push(() => pods.forEach((p, i) => { const k = Math.sin(q.v * Math.PI) * (i % 3 === q.n % 3 ? 1 : 0); p.c.setAttribute('transform', `translate(${f(p.x + Math.sign(p.x) * 16 * k)} ${f(p.y)})`); }));
                M(g, 'M-10 -146 L10 -146 L8 -152 L-8 -152Z', 'iron', SP * 0.7); P(g, 'M0 -152 L0 -172 M-6 -162 l12 0', SP * 0.8);
                [[-w * 0.36, 48], [w * 0.36, 58]].forEach(([x, h], i) => { M(g, `M${f(x - 4)} -2 L${f(x - 3)} ${-h} L${f(x + 3)} ${-h} L${f(x + 4)} -2Z`, 'iron', SP * 0.8); M(g, `M${f(x - 20)} ${-h} Q${f(x - 18)} ${-h + 9} ${f(x)} ${-h + 9} Q${f(x + 18)} ${-h + 9} ${f(x + 20)} ${-h}Z`, 'cream', SP * 0.8); roundTree(g, x - 7, 0.1, rnd, { leaves: false }); M(g, `${oval(x - 8, -h - 8, 8, 7)} ${oval(x + 6, -h - 10, 9, 9)}`, i ? 'leafD' : 'leaf', SP * 0.7); P(g, `M${f(x - 8)} ${-h} l0 -3 M${f(x + 6)} ${-h} l0 -3`, SP); });
                P(g, `M${f(-w * 0.36 + 20)} -46 Q${f(-w * 0.18)} -40 -24 -30 M24 -40 Q${f(w * 0.2)} -44 ${f(w * 0.36 - 20)} -56`, SP * 0.9);
                sign(ctx, 0, -166, 54, { h: 11 });
            } else if (has(d, '蜘蛛糸')) {
                // the spider-thread lift: a lattice mast with a cabin climbing to the sky
                P(g, `M-15 0 L-6 -200 M15 0 L6 -200 ${seq(14, i => { const y = -i * 14, a = 15 + y * 0.045, b = 15 + (y - 14) * 0.045; return `M${f(-a)} ${y} L${f(b)} ${y - 14} M${f(a)} ${y} L${f(-b)} ${y - 14}`; }).join(' ')}`, SP * 0.7);
                const line = P(g, 'M0 -200 L0 -420', SP * 0.6); line.style.stroke = 'var(--m-neonC)'; line.setAttribute('stroke-width', 1.2);
                const car = G(g); M(car, `${oval(0, 0, 10, 12)}`, 'glass', SP * 0.8); M(car, 'M-10 0 Q-9 12 0 12 Q9 12 10 0Z', 'coral', SP * 0.7); P(car, 'M-10 0 L10 0 M0 -12 L0 -18', SP * 0.7); F(car, 'M-5 0 L-5 -4 Q-3.4 -8 -1.8 -4 L-1.8 0Z M1.6 0 L1.6 -3 Q3.2 -7 4.8 -3 L4.8 0Z', 'ai');
                const gl = el('circle', { r: 26, fill: 'url(#e-blueglow)', opacity: 0 }, ctx.gl), q = ctx.toy(car, '譲り合いの昇降機', 'お先にどうぞ。いえ、お先にどうぞ。……まだ出ない。', { fall: 0.12 });
                ctx.live.anims.push(e => { const y = lerp(-34, -178, Math.sin(e.t * 0.16) * 0.5 + 0.5) - Math.sin(q.v * Math.PI) * 160; car.setAttribute('transform', `translate(0 ${f(y)})`); gl.setAttribute('cy', f(y)); gl.setAttribute('opacity', f(e.lamp * 0.8)); });
                ctx.live.lamps.push(lamp(g, ctx.gl, 0, -204, rnd, { kind: 'post', tint: '#ff9a7a', thr: 0.05 }));
                M(g, `M${f(w * 0.17)} 0 L${f(w * 0.17)} -22 Q${f(w * 0.31)} -52 ${f(w * 0.45)} -22 L${f(w * 0.45)} 0Z`, 'cream', SP); P(g, `M${f(w * 0.17)} -22 Q${f(w * 0.31)} -30 ${f(w * 0.45)} -22`, SP * 0.5);
                M(g, `M-26 0 L-20 -9 L20 -9 L26 0Z`, 'iron', SP * 0.8);
                sign(ctx, w * 0.31, -58, 44, { h: 10 });
            } else {
                // the never-ending expo: a glass dome, a space needle, a dancing fountain, flags of everywhere
                const cx = -w * 0.2, r = w * 0.25;
                M(g, `M${f(cx - r)} 0 L${f(cx - r)} -26 Q${f(cx - r * 0.9)} -84 ${f(cx)} -88 Q${f(cx + r * 0.9)} -84 ${f(cx + r)} -26 L${f(cx + r)} 0Z`, 'glass', SP);
                P(g, `${[-0.5, 0, 0.5].map(k => `M${f(cx + r * k)} 0 Q${f(cx + r * k * 1.1)} -50 ${f(cx)} -88`).join(' ')} M${f(cx - r)} -26 L${f(cx + r)} -26 M${f(cx - r * 0.86)} -54 L${f(cx + r * 0.86)} -54 M${f(cx - r * 0.5)} -76 L${f(cx + r * 0.5)} -76 ${seq(6, i => `M${f(cx - r + i * r / 3)} -26 L${f(cx - r * 0.86 + (i + 0.5) * r * 0.29)} -54`).join(' ')}`, SP * 0.45);
                win(ctx, cx - r + 6, -20, cx - 4, -3, 'grid', { sil: 'sit' }); win(ctx, cx + 4, -20, cx + r - 6, -3, 'grid', {});
                M(g, `M${f(cx - 17)} -30 Q${f(cx)} -62 ${f(cx + 17)} -30Z`, 'leafD', SP * 0.6);
                const nx = w * 0.3; M(g, `M${f(nx - 7)} 0 Q${f(nx - 1.6)} -60 ${f(nx - 2)} -128 L${f(nx + 2)} -128 Q${f(nx + 1.6)} -60 ${f(nx + 7)} 0Z`, 'cream', SP * 0.9);
                const top = G(g); M(top, 'M-26 0 Q0 11 26 0 Q14 -7 0 -7 Q-14 -7 -26 0Z', 'coral', SP * 0.9); M(top, 'M-13 -6 Q0 -20 13 -6Z', 'glass', SP * 0.8); const lt = seq(7, i => M(top, oval(-19 + i * 6.3, 1.6, 1.8, 1.5), ['neonY', 'neonP', 'neonC'][i % 3], SP * 0.4)); top.setAttribute('transform', `translate(${f(nx)} -128)`);
                const q = ctx.toy(top, 'まわる展望台', n => n % 2 ? '未来が、もう一周しています。' : '昨日の未来が見えた。わりと近い。', { fall: 0.2 }); ctx.live.anims.push(e => { const k = e.t * 1.2 + q.n * 2 + (1 - q.v) * 6; lt.forEach((n, i) => n.setAttribute('d', oval(Math.sin(k + i * 0.9) * 21, 1.6 + Math.cos(k + i * 0.9) * 1.6, 1.9, 1.5))); top.setAttribute('transform', `translate(${f(nx)} ${f(-128 - Math.sin(q.v * Math.PI) * 26)})`); });
                bunting(ctx, cx + r * 0.4, nx - 4, -84, 9, ['shu', 'cream', 'ai', 'neonY']);
                bed(g, w * 0.08, w * 0.48, ['neonY', 'coral', 'neonP', 'cream'], rnd, 9);
                sign(ctx, nx, -100, 11, { vertical: true, h: 44 });
            }
        },

        // ============================================================ 令和
        reiwa(ctx, w) {
            const { g, rnd, d } = ctx;
            if (d.id === 'kokurin_hiroba') {
                M(g, `M${f(-w * 0.42)} 0 L${f(-w * 0.38)} -5 L${f(w * 0.38)} -5 L${f(w * 0.42)} 0Z`, 'stone'); M(g, `M${f(-w * 0.3)} -5 L${f(-w * 0.27)} -10 L${f(w * 0.27)} -10 L${f(w * 0.3)} -5Z`, 'stone');
                // the clock of ten thousand ages: ten small spheres go round one great dial
                const a = G(g); M(a, 'M-11 -10 L-7 -104 L7 -104 L11 -10Z', 'kuro', SP); P(a, 'M-7 -24 L6 -40 M-6.6 -44 L6 -60 M-6 -64 L5.6 -80', SP * 0.5);
                M(a, oval(0, -130, 30, 30), 'kuroL', SP); M(a, oval(0, -130, 26.4, 26.4), 'gold', SP * 0.7);
                ctx.live.dials.push(kokuDial(a, 0, -130, 23.5));
                const ms = ['beni', 'shu', 'gold', 'teal', 'lilac', 'neonY', 'coral', 'neonC', 'neonP', 'cream'], orb = ms.map(m => M(a, oval(0, 0, 3.4, 3.4), m, SP * 0.5));
                const q = ctx.toy(a, '万世時計', n => `十の時代が、${n}度ずつすれちがった。`, { fall: 0.16 }); let turn = 0;
                ctx.live.anims.push(e => { turn += e.dt * (0.06 + q.v * q.v * 4); orb.forEach((n, i) => { const k = turn + i * 0.6283, r = 36 + Math.sin(q.v * Math.PI) * 14; n.setAttribute('transform', `translate(${f(Math.sin(k) * r)} ${f(-130 - Math.cos(k) * r)})`); }); });
                sign(ctx, 0, -98, 42, { h: 9 });
            } else if (d.id === 'reiwa_tabidachi_guchi') {
                // the departure gate: an arch of glass ribs with the milky way standing in it
                M(g, `M${f(-w * 0.44)} 0 L${f(-w * 0.44)} -64 Q0 -126 ${f(w * 0.44)} -64 L${f(w * 0.44)} 0 L${f(w * 0.32)} 0 L${f(w * 0.32)} -56 Q0 -104 ${f(-w * 0.32)} -56 L${f(-w * 0.32)} 0Z`, 'glass', SP);
                P(g, seq(7, i => { const t = (i + 0.5) / 7, y = 4 * t * (1 - t); return `M${f(lerp(-w * 0.44, w * 0.44, t))} ${f(-64 - 31 * y)} L${f(lerp(-w * 0.32, w * 0.32, t))} ${f(-56 - 24 * y)}`; }).join(' '), SP * 0.5);
                const a = G(g); M(a, `M${f(-w * 0.32)} 0 L${f(-w * 0.32)} -56 Q0 -104 ${f(w * 0.32)} -56 L${f(w * 0.32)} 0Z`, 'ai', SP * 0.6); const st = seq(3, k => F(a, seq(16, () => oval(rnd(-w * 0.29, w * 0.29), rnd(-66, -8), 0.6 + rnd() * 0.7, 0.6 + rnd() * 0.7)).join(' '), ['snow', 'neonY', 'neonC'][k]));
                const q = ctx.toy(a, '時層鳥居', n => ['いってらっしゃい。', 'おかえりなさい。まだ出てもいないのに。', '一歩ぶんだけ、昨日になった。'][(n - 1) % 3], { fall: 0.35 }); ctx.live.anims.push(e => st.forEach((n, i) => n.setAttribute('transform', `translate(${f(Math.sin(e.t * 0.1 + i) * 5)} 0) scale(${f(1 + q.v * 0.25 * (i + 1) * Math.sin(q.since * 4))})`)));
                burst(ctx, q, 0, -46, STAR, 'neonY', { n: 14, r: 70 });
                ctx.live.lamps.push(lamp(g, ctx.gl, 0, -40, rnd, { kind: 'post', tint: '#bfe3ff', thr: 0.1 }));
                sign(ctx, 0, -112, 48, { h: 10 });
            } else {
                // towers of glass with gardens on their ledges, screens, and lit signs climbing the side
                const x0 = -w / 2 + 6, x1 = w / 2 - 6, night = has(d, 'ネオン'), book = has(d, '書庫'), cut = lerp(x0, x1, 0.56), tall = 132 + rnd() * 26, low = tall * 0.62;
                const m1 = book ? 'cream' : night ? 'kuro' : 'glass', m2 = book ? 'glass' : night ? 'lilac' : 'plaster';
                box(g, cut - 4, -low, x1, 0, m2, SP); box(g, x0, -tall, cut, 0, m1, SP); F(g, rect(x0, -tall, x0 + 5, 0), 'glass').setAttribute('opacity', '0.5');
                const rows = Math.floor((tall - 46) / 13); for (let r = 0; r < rows; r++) win(ctx, x0 + 6, -tall + 9 + r * 13, cut - 6, -tall + 17 + r * 13, 'grid', { thr: rnd(0.05, 0.5), sil: r % 3 === 1 ? 'sit' : null });
                const r2 = Math.floor((low - 44) / 14); for (let r = 0; r < r2; r++) win(ctx, cut + 5, -low + 8 + r * 14, x1 - 12, -low + 17 + r * 14, 'plain', { thr: rnd(0.05, 0.5) });
                // sky gardens
                [[x0 - 2, cut + 2, -tall], [cut, x1 + 3, -low]].forEach(([a, b, y]) => { M(g, seq(Math.floor((b - a) / 7), i => oval(a + 5 + i * 7, y - 3 - (i % 3), 5, 4.6)).join(' '), 'leaf', SP * 0.6); box(g, a, y - 3, b, y + 1, 'stone', SP * 0.7); P(g, seq(4, i => `M${f(a + 4 + i * (b - a - 8) / 3)} ${f(y + 1)} q-2 5 0 ${8 + (i % 2) * 5}`).join(' '), SP * 0.5); });
                if (book) {
                    // the open library: shelves the height of the street front, a book that flies off them
                    box(g, x0 + 4, -36, x1 - 4, 0, 'room'); lines(g, 3, i => `M${f(x0 + 4)} ${-26 + i * 10} L${f(x1 - 4)} ${-26 + i * 10}`, SP * 0.7);
                    ['beni', 'teal', 'gold', 'lilac', 'cream'].forEach((m, k) => M(g, seq(Math.floor((x1 - x0 - 12) / 12) * 3, i => { const c = Math.floor((x1 - x0 - 12) / 12), x = x0 + 6 + (i % c) * 12 + k * 2.3, y = -26 + Math.floor(i / c) * 10; return rect(x, y - rnd(5, 8.4), x + 2.1, y); }).join(' '), m, SP * 0.3));
                    const b = G(g), pg = el('path', { class: 'm-cream', stroke: 'currentColor', 'stroke-width': SP * 0.8 }, b), q = ctx.toy(b, '飛ぶ本', n => ['ページをばたつかせて、棚から棚へ。', '読みかけのところで止まってくれた。', '結末だけ、教えてくれない。'][(n - 1) % 3], { fall: 0.16 });
                    ctx.live.anims.push(e => { const k = Math.sin(e.t * (3 + q.v * 9)) * 7, u = 1 - q.v; b.setAttribute('transform', `translate(${f(Math.sin(e.t * 0.4 + (q.v ? u * 6.28 : 0)) * w * 0.24)} ${f(-52 + Math.sin(e.t * 0.9) * 4 - Math.sin(q.v * Math.PI) * 60)})`); pg.setAttribute('d', `M0 3 Q-5 ${f(-1 - k * 0.5)} -13 ${f(-k)} L-13 ${f(-7 - k)} Q-5 ${f(-8 - k * 0.5)} 0 -4 Q5 ${f(-8 - k * 0.5)} 13 ${f(-7 - k)} L13 ${f(-k)} Q5 ${f(-1 - k * 0.5)} 0 3Z M0 3 L0 -4`); });
                } else if (night) {
                    seq(4, i => { const y = -tall + 26 + i * 25; box(g, x1 - 9, y - 11, x1 + 7, y + 11, 'kuro', SP * 0.7); const n = text(g, x1 - 1, y, ['酒', '湯', '本', '飯'][i], 11, { vertical: true, fill: ['#ff8cc4', '#6af2e6', '#ffd97a', '#ff8cc4'][i] }); ctx.live.neon.push({ n, ph: rnd() * 6 }); });
                    // a neon cat on the roof line, blinking tail
                    const a = G(g), y = -tall - 5, c1 = P(a, '', 1.6), c2 = P(a, `M-14 ${y} Q-16 ${y - 14} -4 ${y - 15} L8 ${y - 14} Q14 ${y - 10} 12 ${y} M8 ${y - 14} L7 ${y - 24} L11 ${y - 20} L16 ${y - 20} L20 ${y - 24} L19 ${y - 12} Q14 ${y - 8} 8 ${y - 12}`, 1.6); c1.style.stroke = 'var(--m-neonP)'; c2.style.stroke = 'var(--m-neonC)'; F(a, rect(-18, y - 26, 22, y), 'cream').setAttribute('opacity', '0');
                    const q = ctx.toy(a, 'ネオン招き猫', n => `にゃ。（訳：${['いらっしゃい', '雪見の席、空いてます', '電球が切れそうです'][(n - 1) % 3]}）`), gl = el('ellipse', { cx: 2, cy: f(y - 12), rx: 40, ry: 28, fill: 'url(#e-blueglow)', opacity: 0 }, ctx.gl); ctx.live.anims.push(e => { const s = Math.floor(e.t * (1.4 + q.v * 6)) % 2; c1.setAttribute('d', s ? `M-14 ${y - 2} Q-26 ${y - 6} -24 ${y - 22}` : `M-14 ${y - 2} Q-28 ${y - 2} -32 ${y - 14}`); gl.setAttribute('opacity', f(e.lamp * 0.7 + q.v * 0.4)); a.setAttribute('transform', `translate(${f((x0 + cut) / 2 + 4)} ${f(-Math.abs(Math.sin(q.since * 7)) * 9 * q.v)})`); });
                    box(g, x0 + 3, -30, x1 - 3, 0, 'room'); win(ctx, x0 + 7, -25, cut - 5, -3, 'grid', { thr: 0, sil: 'sit', spill: true }); win(ctx, cut + 1, -25, x1 - 7, -3, 'grid', { thr: 0.02 });
                } else {
                    box(g, x0 + 3, -30, x1 - 3, 0, 'plaster'); win(ctx, x0 + 7, -25, x1 - 7, -3, 'grid', { thr: 0.02, sil: 'sit', spill: true });
                    // the great screen: the hour's weather as a kaleidoscope
                    const a = G(g), cx = (x0 + cut) / 2, cy = -tall - 22, tri = seq(12, i => M(a, '', ['neonP', 'neonC', 'neonY', 'neonG', 'lilac', 'coral'][i % 6], SP * 0.5)); P(a, `${oval(cx, cy, 21, 21)}`, SP * 1.2); posts(g, [cx - 8, cx + 8], cy + 20, -tall - 3, SP * 1.1);
                    const q = ctx.toy(a, '万華鏡の看板', 'まわすたびに、街の模様がひとつ増える。', { fall: 0.2 }); let turn = 0; ctx.live.anims.push(e => { turn += e.dt * (0.12 + q.v * 3); tri.forEach((n, i) => { const b = turn + i * 0.5236, r = i % 2 ? 20 : 14 + 5 * Math.sin(turn * 2 + q.n); n.setAttribute('d', `M${f(cx)} ${f(cy)} L${f(cx + Math.cos(b) * r)} ${f(cy + Math.sin(b) * r)} L${f(cx + Math.cos(b + 0.5236) * 20)} ${f(cy + Math.sin(b + 0.5236) * 20)}Z`); }); });
                }
                sign(ctx, 0, -46, Math.min(74, w - 24), { h: 11, colour: night ? '#171b2e' : null, light: night });
            }
        },

        // ============================================================ 銀河鉄道
        ginga(ctx, w) {
            const { g, rnd, d } = ctx, x0 = -w / 2 + 6, x1 = w / 2 - 6;
            // a platform of night-blue tile under a glass vault on iron arches, set with stars
            box(g, x0, -10, x1, 0, 'ai'); M(g, rect(x0, -11.4, x1, -8.6), 'cream', SP * 0.5); F(g, seq(18, () => oval(rnd(x0 + 4, x1 - 4), rnd(-7, -2), 0.8, 0.8)).join(' '), 'neonY');
            const y0 = -64; M(g, `M${f(x0 - 8)} ${y0} Q0 ${y0 - 38} ${f(x1 + 8)} ${y0} L${f(x1 + 4)} ${y0 - 5} Q0 ${y0 - 45} ${f(x0 - 4)} ${y0 - 5}Z`, 'iron', SP * 0.9);
            const gls = F(g, `M${f(x0 - 8)} ${y0} Q0 ${y0 - 38} ${f(x1 + 8)} ${y0}Z`, 'glass'); gls.setAttribute('opacity', '0.6');
            P(g, `M${f(x0 - 8)} ${y0} L${f(x1 + 8)} ${y0} ${seq(9, i => { const t = (i + 1) / 10; return `M${f(lerp(x0 - 8, x1 + 8, t))} ${y0} L${f(lerp(x0 - 4, x1 + 4, t))} ${f(y0 - 76 * t * (1 - t))}`; }).join(' ')}`, SP * 0.5);
            for (const x of [x0 + 10, 0, x1 - 10]) { box(g, x - 1.8, y0, x + 1.8, -10, 'iron', SP * 0.7); P(g, `M${f(x)} ${y0 + 14} Q${f(x + 2)} ${y0 + 3} ${f(x + 13)} ${y0} M${f(x)} ${y0 + 14} Q${f(x - 2)} ${y0 + 3} ${f(x - 13)} ${y0} ${oval(x + 6, y0 + 5, 2.4, 2.4)} ${oval(x - 6, y0 + 5, 2.4, 2.4)}`, SP * 0.7); }
            ctx.live.dials.push(kokuDial(g, 0, -46, 8));
            for (const [x, c, m] of [[x0 + 20, '#2f5bd3', 0], [x1 - 20, '#f2b33d', 1]]) {
                const a = G(g); P(a, `M${f(x)} -10 L${f(x)} -36`, SP * 1.1); const tri = el('path', { d: `M${f(x - 7)} -36 L${f(x + 7)} -36 L${f(x)} -49Z`, fill: c, stroke: 'currentColor', 'stroke-width': SP * 0.7 }, a);
                ctx.live.signals.push({ n: tri, c, glow: el('circle', { cx: f(x), cy: -40, r: 20, fill: m ? 'url(#e-warmglow)' : 'url(#e-blueglow)', opacity: 0 }, ctx.gl) });
                if (!m) { const q = ctx.toy(a, '三角標', n => `星が${n * 3}つ、信号を見てから落ちていった。`, { fall: 0.3 }); burst(ctx, q, x, -44, STAR, 'neonC', { n: 12, r: 60, up: 40 }); }
            }
            if (has(d, '観測')) { M(g, `M${f(w * 0.16)} -78 Q${f(w * 0.17)} -100 ${f(w * 0.26)} -101 Q${f(w * 0.35)} -100 ${f(w * 0.36)} -78Z`, 'copper', SP * 0.8); M(g, `M${f(w * 0.25)} -92 L${f(w * 0.37)} -110 L${f(w * 0.4)} -106 L${f(w * 0.29)} -87Z`, 'gold', SP * 0.7); }
            if (has(d, '海岸')) { M(g, seq(9, i => `M${f(x0 + 8 + i * 12)} -11 L${f(x0 + 10 + i * 12)} ${f(-17 - (i % 3) * 3)} L${f(x0 + 13 + i * 12)} -11Z`).join(' '), 'neonC', SP * 0.45); }
            // luggage of a traveller of the stars
            box(g, x0 + 34, -19, x0 + 47, -11.4, 'beni', SP * 0.6); box(g, x0 + 36, -25, x0 + 45, -19, 'cream', SP * 0.6); P(g, `M${f(x0 + 38)} -19 l0 7 M${f(x0 + 43)} -19 l0 7`, SP * 0.5);
            ctx.live.lamps.push(lamp(g, ctx.gl, x0 + 30, -52, rnd, { kind: 'post', tint: '#cfe6ff', thr: 0 }), lamp(g, ctx.gl, x1 - 30, -52, rnd, { kind: 'post', tint: '#cfe6ff', thr: 0 }));
            ctx.live.awake.push(...ctx.live.lamps.slice(-2));
            sign(ctx, 0, -28, Math.min(84, w - 54), { h: 10, colour: '#0e1636', light: true });
        },

        // ============================================================ イーハトーヴ
        ihatov(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, '山猫軒')) {
                M(g, wallRect(-w / 2 + 8, -74, w / 2 - 8, 0, 0.4), 'cream'); brick(g, -w / 2 + 8, -74, w / 2 - 8, 0, rnd); box(g, -w / 2 + 6, -6, w / 2 - 6, 0, 'brick');
                // the door with gold letters, and what is behind it
                const a = G(g); M(a, 'M-14 0 L-14 -42 Q0 -54 14 -42 L14 0Z', 'brick', SP); F(a, 'M-10 0 L-10 -40 Q0 -48 10 -40 L10 0Z', 'kuro'); const eyes = F(a, `M-7 -28 Q-4 -33 -1 -28 Q-4 -25 -7 -28Z M1 -28 Q4 -33 7 -28 Q4 -25 1 -28Z`, 'neonY'); const leaf = M(a, 'M-10 0 L-10 -40 Q0 -48 10 -40 L10 0Z', 'glass', SP * 0.8), label = text(a, 0, -22, '山猫軒', 5.4, { vertical: true, fill: '#c9a23a', weight: 700 });
                const q = ctx.toy(a, '山猫軒の硝子戸', n => ['どなたもどうかお入りください。', 'ことに肥ったお方や若いお方は、大歓迎いたします。', '……目が、ふたつ光っている。'][(n - 1) % 3], { fall: 0.22 }); ctx.live.anims.push(() => { const k = Math.min(1, q.v * 2.4); if (k === q.k) return; q.k = k; const x = lerp(10, -4, k); leaf.setAttribute('d', `M-10 0 L-10 -40 Q${f((x - 10) / 2)} ${f(-40 - 8 * (1 - k * 0.4))} ${f(x)} ${f(-40 + 3 * k)} L${f(x)} ${f(3 * k)}Z`); label.setAttribute('opacity', f(1 - k)); eyes.setAttribute('opacity', f(k)); });
                for (const [a, b] of [[-w / 2 + 16, -w / 2 + 38], [w / 2 - 38, w / 2 - 16]]) { box(g, a - 3, -60, b + 3, -27, 'pine', SP * 0.6); win(ctx, a, -57, b, -30, 'sash', { sil: 'sit' }); M(g, seq(4, i => petals(a + 3 + i * 5.4, -26, 1.4)).join(' '), 'shu', SP * 0.3); }
                tileRoof(g, { x0: -w / 2, x1: w / 2, eave: -74, ridge: -98, inset: 20, oni: false, mat: 'pine' }); box(g, w * 0.22, -112, w * 0.22 + 10, -90, 'brick'); ctx.live.smokes.push(smoke(g, w * 0.22 + 5, -114, rnd));
                sign(ctx, 0, -71, 54, { h: 11, colour: '#2c4a3a', light: true });
            } else if (has(d, '谷川')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 4, w / 2 - 4, -8));
                roundTree(g, -w * 0.34, 78, rnd); roundTree(g, w * 0.32, 66, rnd); M(g, seq(9, i => oval(-w * 0.34 + rnd(-15, 15), -56 + rnd(-13, 13), 2.6, 2.6)).join(' '), 'neonY', SP * 0.4);
                M(g, `M${f(-w * 0.2)} -6 Q${f(-w * 0.19)} -20 ${f(-w * 0.1)} -19 Q${f(-w * 0.02)} -17 ${f(-w * 0.02)} -6Z M${f(w * 0.08)} -6 Q${f(w * 0.1)} -14 ${f(w * 0.16)} -13 Q${f(w * 0.21)} -11 ${f(w * 0.21)} -6Z`, 'stone', SP * 0.8); M(g, `M${f(-w * 0.17)} -16 Q${f(-w * 0.1)} -23 ${f(-w * 0.04)} -16 Q${f(-w * 0.1)} -13 ${f(-w * 0.17)} -16Z`, 'moss', SP * 0.5);
                // yamanashi: a pear that drops into the stream and sends up bubbles
                const a = G(g), px = -w * 0.02; P(a, 'M0 -10 L0 -5', SP * 0.6); M(a, 'M0 -6 Q7 -5 6 2 Q5 9 0 9 Q-5 9 -6 2 Q-7 -5 0 -6Z', 'gold', SP * 0.8); M(a, 'M0 -8 q6 -6 8 -1 q-4 3 -8 1Z', 'leaf', SP * 0.5); P(g, `M${f(-w * 0.34)} -50 Q${f(-w * 0.12)} -76 ${f(px)} -62`, SP * 0.9);
                const q = ctx.toy(a, 'やまなし', '「かぷかぷ」と笑ったのは、だれだろう。', { fall: 0.2 }); let was = 0; ctx.live.anims.push(e => { const u = 1 - q.v, falling = q.v > 0; const y = falling ? Math.min(-8, -52 + u * u * 420) : -52; a.setAttribute('transform', `translate(${f(px)} ${f(y + (y === -8 ? Math.sin(e.t * 3) * 1.2 : 0))}) rotate(${f(e.wind * 2 + (falling ? u * 90 : 0))})`); if (falling && y === -8 && was !== q.n) { was = q.n; const s = ctx.live.surfaces[ctx.live.surfaces.length - 1]; if (s && s.splash) s.splash(px, 1.2, 0.5); } });
                sign(ctx, w * 0.08, -56, 10, { vertical: true, h: 38 });
            } else if (has(d, '夜市')) {
                for (let i = 0; i < 3; i++) {
                    const a = -w / 2 + 6 + i * (w - 12) / 3, b = a + (w - 12) / 3 - 6, m = ['ai', 'shu', 'gold'][i];
                    box(g, a + 2, -42, b - 2, 0, 'room', SP * 0.5); posts(g, [a + 2, b - 2], -44, 0, SP * 1.1); if (i !== 1) sitter(ctx, (a + b) / 2, -14, { task: i ? 'sew' : 'pour' }); box(g, a, -17, b, 0, 'wood');
                    M(g, seq(5, k => oval(a + 6 + k * (b - a - 12) / 4, -20, 2.8, 2.8)).join(' '), ['neonC', 'coral', 'neonY'][i], SP * 0.4);
                    M(g, `M${f(a - 4)} -42 Q${f((a + b) / 2)} -47 ${f(b + 4)} -42 L${f((a + b) / 2)} -62Z`, m, SP * 0.8); P(g, [0.3, 0.7].map(t => `M${f(lerp(a - 4, b + 4, t))} -44 L${f((a + b) / 2)} -62`).join(' '), SP * 0.4);
                    ctx.live.lanterns.push(chochin(g, ctx.gl, (a + b) / 2, -40, rnd, { red: i === 1 }));
                }
                const a = G(g); M(a, 'M-9 -2 Q-16 -10 -9 -17 Q0 -22 9 -17 Q16 -10 9 -2 Q0 2 -9 -2Z', 'neonP', SP * 0.7); M(a, 'M-13 -10 L-22 -16 L-20 -5Z', 'coral', SP * 0.6); F(a, oval(6, -11, 1.6, 1.6), 'kuro'); P(a, 'M-4 -17 q3 6 0 14 M2 -18 q3 7 0 16', SP * 0.4);
                const q = ctx.toy(a, '幻燈の魚', n => `夜市のうえを、${n}回まわって帰っていった。`, { fall: 0.12 }); ctx.live.anims.push(e => { const u = q.v > 0 ? (1 - q.v) * 6.28 : 0, k = Math.sin(e.t * 0.35 + u); a.setAttribute('transform', `translate(${f(k * w * 0.36)} ${f(-82 + Math.sin(e.t * 0.9) * 4 - Math.sin(q.v * Math.PI) * 24)}) scale(${Math.cos(e.t * 0.35 + u) > 0 ? 1 : -1} 1)`); });
                sign(ctx, 0, -76, 50, { h: 10 });
            } else {
                // a cottage in the field with a deep red roof, and trees that listen
                M(g, wallRect(-w * 0.36, -54, w * 0.36, 0, 0.5), 'cream'); box(g, -w * 0.38, -7, w * 0.38, 0, 'stone'); lines(g, 6, i => `M${f(-w * 0.36 + 3 + i * w * 0.14)} -54 l0 47`, SP * 0.5); under(g, -w * 0.36, w * 0.36, -53, 9);
                win(ctx, -w * 0.29, -44, -w * 0.09, -20, 'sash', { sil: 'sit' }); win(ctx, w * 0.09, -44, w * 0.29, -20, 'sash'); box(g, -7, -34, 7, 0, 'pine'); B(g, oval(4.4, -16, 0.9, 0.9));
                tileRoof(g, { x0: -w * 0.43, x1: w * 0.43, eave: -54, ridge: -80, inset: 16, oni: false, mat: 'brick' });
                if (has(d, 'どんぐり')) {
                    // the great acorn: tap it and the court is in session
                    const a = G(g), x = w * 0.42; M(a, 'M-9 -14 Q-9 -1 0 3 Q9 -1 9 -14Z', 'wood', SP * 0.8); M(a, 'M-11 -13 Q-11 -23 0 -24 Q11 -23 11 -13 Q0 -10 -11 -13Z', 'woodD', SP * 0.8); P(a, 'M0 -24 l1 -5 M-9 -16 q3 3 6 0 t6 0 t6 0 M-7 -20 q3 3 6 0 t6 0', SP * 0.45);
                    const q = ctx.toy(a, '黄金のどんぐり', n => ['「いちばん頭のとがっているのがいちばんえらい」。', '「いいえ、まるいのがえらい」。', '……裁判は、あしたに持ちこし。'][(n - 1) % 3]); ctx.live.anims.push(() => a.setAttribute('transform', `translate(${f(x)} ${f(-4 - Math.abs(Math.sin(q.since * 6)) * 20 * q.v)}) rotate(${f(Math.sin(q.since * 9) * 16 * q.v)})`)); burst(ctx, q, x, -24, oval(0, 0, 1.8, 2.4), 'gold', { n: 10, r: 44 });
                }
                sign(ctx, 0, -72, Math.min(70, w * 0.6), { h: 10 });
            }
        },

        // ============================================================ 遠野
        tono(ctx, w) {
            const { g, rnd, d } = ctx;
            const house = (x0, x1, h, rh) => { M(g, wallRect(x0, -h, x1, 0, 0.4), 'tsuchi'); box(g, x0 - 1, -5, x1 + 1, 0, 'stone', SP * 0.6); lines(g, 4, i => `M${f(lerp(x0 + 2, x1 - 2, i / 3))} ${-h} l0 ${h - 5}`, SP * 0.9); under(g, x0, x1, -h + 1, 8); thatchRoof(g, { x0: x0 - 8, x1: x1 + 8, eave: -h + 2, ridge: -h - rh, inset: Math.min(34, (x1 - x0) * 0.32), rnd }); M(g, seq(5, i => { const t = (i + 0.5) / 5; return `M${f(lerp(x0 + 18, x1 - 18, t))} ${f(-h - rh - 3)} q2 -8 4 0Z`; }).join(' '), 'leaf', SP * 0.4); };
            if (has(d, '曲り家')) {
                house(-w * 0.44, w * 0.18, 38, 56); house(w * 0.21, w * 0.45, 31, 34);
                win(ctx, -w * 0.36, -30, -w * 0.12, -7, 'shoji', { sil: 'sit' }); box(g, -w * 0.06, -30, w * 0.1, 0, 'room'); win(ctx, -w * 0.05, -29, w * 0.09, -25, 'plain', { thr: 0.02, spill: true });
                // a horse at the stable window, wanting something
                const a = G(g), x = w * 0.31; F(a, rect(-9, -25, 9, -8), 'kuro'); const h = G(a); M(h, 'M-4 -8 Q-5 -18 2 -20 L1 -25 L5 -22 Q13 -16 14 -10 Q11 -7 8 -10 Q5 -11 5 -7 L4 -4 L-4 -4Z', 'woodD', SP * 0.7); P(h, 'M-3 -10 q-3 -7 3 -12 M0 -12 q-1 -5 3 -9', SP * 0.7); B(h, oval(7, -15.6, 0.8, 0.8)); P(a, 'M-10 -8 L10 -8', SP * 1.2); a.setAttribute('transform', `translate(${f(x)} 0)`);
                const q = ctx.toy(a, '曲り家の馬', n => ['ひひん（にんじんは？）', 'ひひん（いま持ってないの？）', 'ひひん（そういう日もある）'][(n - 1) % 3]); ctx.live.anims.push(e => h.setAttribute('transform', `rotate(${f(Math.sin(e.t * 0.8) * 3 - Math.sin(q.since * 8) * 13 * q.v)})`));
                ctx.live.smokes.push(smoke(g, -w * 0.13, -98, rnd)); sign(ctx, w * 0.45, -34, 10, { vertical: true, h: 30 });
            } else if (has(d, '水車')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 4, 0, -6));
                house(w * 0.04, w * 0.43, 40, 32); win(ctx, w * 0.22, -31, w * 0.38, -9, 'shoji', { sil: 'sit' });
                const wheel = G(g); M(wheel, `${oval(0, 0, 24, 24)} ${oval(0, 0, 18, 18)}`, 'wood', SP * 0.8).setAttribute('fill-rule', 'evenodd'); P(wheel, spin(24, 8), SP * 1); M(wheel, seq(12, i => { const a = i / 12 * 6.28, c = Math.cos(a), s = Math.sin(a); return `M${f(c * 18)} ${f(s * 18)} L${f(c * 27)} ${f(s * 27)} L${f(c * 27 - s * 4)} ${f(s * 27 + c * 4)} L${f(c * 18 - s * 4)} ${f(s * 18 + c * 4)}Z`; }).join(' '), 'woodD', SP * 0.5); M(wheel, oval(0, 0, 3, 3), 'iron', SP * 0.6);
                const sp = { g: wheel, x: -w * 0.12, y: -24, a: 0, speed: 0.6 }; ctx.live.spinners.push(sp);
                box(g, -w * 0.46, -55, -w * 0.12, -51, 'wood', SP * 0.7); posts(g, [-w * 0.42, -w * 0.28], -51, 0, SP * 1.1); F(g, rect(-w * 0.46, -55, -w * 0.12, -53.6), 'water'); const fall = el('path', { class: 'm-water', stroke: 'currentColor', 'stroke-width': SP * 0.3 }, g);
                // a kappa's plate floating by the bank: tap, and he looks up
                const a = G(g), kx = -w * 0.36, k = G(a); M(k, 'M-8 4 Q-9 -6 0 -8 Q9 -6 8 4Z', 'leafD', SP * 0.8); M(k, 'M-9 -6 L-6 -9 L-4 -7 L0 -10 L4 -7 L6 -9 L9 -6 Q0 -3 -9 -6Z', 'woodD', SP * 0.6); M(k, oval(0, -9, 5, 1.7), 'water', SP * 0.6); M(k, 'M-3 0 L0 3 L3 0Z', 'gold', SP * 0.5); F(k, `${oval(-3.4, -2, 1, 1.2)} ${oval(3.4, -2, 1, 1.2)}`, 'kuro'); F(a, rect(-12, -14, 12, 0), 'water').setAttribute('opacity', '0'); a.setAttribute('transform', `translate(${f(kx)} -6)`);
                const q = ctx.toy(a, '河童', n => ['ざばっ。', 'きゅうり、ある？', '皿の水はきょうも満タン。'][(n - 1) % 3], { fall: 0.22 }); ctx.live.anims.push(e => { k.setAttribute('transform', `translate(0 ${f(7 - 9 * Math.min(1, q.v * 3) + Math.sin(e.t * 1.6) * 0.8)})`); const x = -w * 0.12, j = Math.sin(e.t * 9) * 0.6; fall.setAttribute('d', `M${f(x - 2)} -55 Q${f(x + 6)} -54 ${f(x + 7 + j)} -44 L${f(x + 11 + j)} -42 Q${f(x + 9)} -56 ${f(x - 2)} -56Z`); });
                sign(ctx, w * 0.12, -34, 10, { vertical: true, h: 28 });
            } else if (has(d, '帽子屋')) {
                const m = machiya(ctx, -w / 2 + 4, w / 2 - 4, { task: 'sew', noren: '#3e5a49', label: '帽子', storeys: 1 });
                const hats = seq(5, i => { const c = G(g); M(c, 'M-7 0 Q0 2 7 0 L4 -1 Q4.6 -9 0 -9 Q-4.6 -9 -4 -1Z', ['shu', 'ai', 'gold', 'pine', 'lilac'][i], SP * 0.6); P(c, 'M-4 -2.4 Q0 -1 4 -2.4', SP * 0.8); return { c, x: lerp(m.sx0 + 7, m.sx1 - 7, i / 4) }; }), a = G(g); hats.forEach(h => a.append(h.c)); const y = -m.H1 + 26;
                const q = ctx.toy(a, '試着中の帽子たち', 'ひとつだけ、耳用の穴があいている。'); ctx.live.anims.push(() => hats.forEach((h, i) => h.c.setAttribute('transform', `translate(${f(h.x)} ${f(y - Math.abs(Math.sin(q.since * 6 - i * 0.7)) * 26 * q.v)}) rotate(${f(q.v * 360 * (i % 2 ? 1 : -1))})`)));
                // a giant top hat for a shop sign, with a lit band
                M(g, `M-24 ${f(m.ridge - 6)} Q0 ${f(m.ridge + 1)} 24 ${f(m.ridge - 6)} L14 ${f(m.ridge - 9)} L16 ${f(m.ridge - 38)} Q0 ${f(m.ridge - 43)} -16 ${f(m.ridge - 38)} L-14 ${f(m.ridge - 9)}Z`, 'kuro', SP); M(g, `M-14.4 ${f(m.ridge - 10)} Q0 ${f(m.ridge - 6)} 14.4 ${f(m.ridge - 10)} L14.8 ${f(m.ridge - 17)} Q0 ${f(m.ridge - 13)} -14.8 ${f(m.ridge - 17)}Z`, 'neonY', SP * 0.5);
                ctx.live.lamps.push(lamp(g, ctx.gl, w / 2 - 2, -46, rnd, { kind: 'andon' })); sign(ctx, 0, m.eave - 13, 56, { h: 11 });
            } else if (has(d, 'オシラ', '桑')) {
                for (let i = 0; i < 3; i++) roundTree(g, -w * 0.4 + i * 19, 50 + (i % 2) * 12, rnd);
                house(w * 0.04, w * 0.44, 36, 32); win(ctx, w * 0.1, -28, w * 0.26, -8, 'shoji', { sil: 'sit' });
                // the paired oshira: they nod to each other when greeted
                const a = G(g), o = seq(2, i => { const c = G(a); M(c, 'M-4 0 L-5 -20 L5 -20 L4 0Z', i ? 'shu' : 'ai', SP * 0.6); M(c, 'M-6 -9 L-5 -20 L5 -20 L6 -9 Q0 -6 -6 -9Z', i ? 'sakura' : 'teal', SP * 0.5); M(c, oval(0, -24, 3.6, 4.2), 'wood', SP * 0.6); return c; }); box(a, -14, 0, 14, 3, 'woodD');
                const q = ctx.toy(a, 'オシラさま', 'ふたりは、いつも同じ夢を見ている。'); ctx.live.anims.push(() => { o.forEach((c, i) => c.setAttribute('transform', `translate(${i ? 7 : -7} 0) rotate(${f((i ? -1 : 1) * Math.sin(Math.min(1, q.v * 1.6) * Math.PI) * 17)})`)); }); a.setAttribute('transform', `translate(${f(w * 0.36)} -8)`);
                sign(ctx, w * 0.02, -42, 10, { vertical: true, h: 34 });
            } else {
                // the house that is only there if you are lost: black gate, red and white flowers, no one home
                for (let i = 0; i < 2; i++) roundTree(g, -w * 0.42 + i * 16, 62 + i * 14, rnd);
                house(w * 0.08, w * 0.45, 38, 38); win(ctx, w * 0.14, -30, w * 0.39, -8, 'shoji', { thr: 0 });
                const x = -w * 0.08; M(g, `${rect(x - 19, -44, x - 13, 0)} ${rect(x + 13, -44, x + 19, 0)} ${rect(x - 24, -50, x + 24, -43)}`, 'kuro', SP * 0.9); tileRoof(g, { x0: x - 28, x1: x + 28, eave: -50, ridge: -62, inset: 9, tile: 4.6, oni: false });
                bed(g, -w * 0.46, -w * 0.2, ['shu', 'snow'], rnd, 10); bed(g, w * 0.03, w * 0.12, ['snow', 'shu'], rnd, 9);
                const a = G(g); M(a, 'M-7 0 Q-8 7 0 8 Q8 7 7 0Z', 'shu', SP * 0.7); P(a, 'M-7 0 Q0 2.4 7 0 M-3 8 l0 2 l6 0 l0 -2', SP * 0.6);
                const q = ctx.toy(a, '流れてきた朱椀', 'ひとりでについてくる。返さなくていいらしい。', { fall: 0.16 }); ctx.live.anims.push(e => a.setAttribute('transform', `translate(${f(x + Math.sin(q.v * Math.PI) * w * 0.36)} ${f(-14 - Math.abs(Math.sin(e.t * (1 + (q.v > 0 ? 7 : 0)))) * (2 + 8 * Math.min(1, q.v * 4)))}) rotate(${f(Math.sin(e.t * 2) * 5)})`));
                sign(ctx, w * 0.48, -40, 10, { vertical: true, h: 32 });
            }
        },

        // ============================================================ 桜の森
        sakura(ctx, w) {
            const { g, rnd, d } = ctx;
            const pts = blossomTree(g, -w * 0.28, 108 + rnd() * 18, rnd), pts2 = blossomTree(g, w * 0.28, 94 + rnd() * 18, rnd);
            ctx.live.blossoms.push(...pts, ...pts2);
            M(g, seq(26, i => `M${f(lerp(-w / 2 + 4, w / 2 - 4, i / 25))} 0 q1.6 ${f(-rnd(1.6, 3))} 3.4 0Z`).join(' '), 'sakura', SP * 0.3);
            // the bough itself is the toy: shake it and it snows
            const a = G(g), cl = M(a, `M${f(-w * 0.28 - 22)} -84 Q${f(-w * 0.28 - 30)} -104 ${f(-w * 0.28 - 8)} -108 Q${f(-w * 0.28 + 4)} -122 ${f(-w * 0.28 + 18)} -108 Q${f(-w * 0.28 + 34)} -100 ${f(-w * 0.28 + 22)} -84 Q${f(-w * 0.28)} -76 ${f(-w * 0.28 - 22)} -84Z`, 'sakuraD', SP * 0.6); cl.setAttribute('opacity', '0.75');
            const q = ctx.toy(a, '花の枝', n => ['ふれただけで、これだけ降る。', '音はしない。', 'しばらく、だれの足あとも見えない。'][(n - 1) % 3], { fall: 0.18 }); ctx.live.anims.push(e => a.setAttribute('transform', `translate(${f(Math.sin(e.t * 0.9) * 1.2 + e.wind + Math.sin(q.since * 14) * 4 * q.v * q.v)} 0)`));
            burst(ctx, q, -w * 0.28, -92, PETAL, 'sakura', { n: 26, r: 78, up: 4, s: 1.3 });
            if (has(d, '木戸')) { M(g, `${rect(-15, -54, -10, 0)} ${rect(10, -54, 15, 0)} ${rect(-22, -58, 22, -53)} ${rect(-17, -47, 17, -44)}`, 'wood', SP * 0.8); thatchRoof(g, { x0: -28, x1: 28, eave: -57, ridge: -70, inset: 9, rnd, cap: false }); }
            if (has(d, '花筵')) {
                M(g, 'M-40 0 L-34 -4 L34 -4 L40 0Z', 'shu', SP * 0.7); sitter(ctx, -16, -3, { task: 'tea', dir: 1, colour: '#e8a8bd', hair: 'bun' }); sitter(ctx, 14, -3, { task: 'pour', dir: -1, colour: '#6a4a8a' });
                box(g, -4, -9, 5, -3, 'kuro', SP * 0.6); box(g, -3, -13, 4, -9, 'shu', SP * 0.6); M(g, `${oval(-24, -6, 2.4, 2)} ${oval(26, -6, 2.4, 2)}`, 'gold', SP * 0.5);
                P(g, 'M36 0 L36 -66', SP * 1.1); M(g, 'M10 -62 Q36 -80 62 -62 Q54 -65 49 -61 Q43 -65 36 -61 Q29 -65 23 -61 Q17 -65 10 -62Z', 'shu', SP * 0.9); P(g, 'M36 -74 L23 -61 M36 -74 L49 -61', SP * 0.4);
            }
            if (has(d, 'しじま')) { box(g, -15, -5, 15, 0, 'stone'); box(g, -11, -16, 11, -5, 'stone'); M(g, 'M-11 -16 Q-4 -19 11 -16Z', 'sakura', SP * 0.4); }
            if (has(d, '花の天井', '花吹雪')) M(g, 'M-26 0 Q-14 -9 -6 -9 L10 -9 Q22 -9 34 0Z', 'sakura', SP * 0.5);
            ctx.live.lanterns.push(chochin(g, ctx.gl, -w * 0.28 + 16, -54, rnd, { r: 4.6, h: 10 }), chochin(g, ctx.gl, w * 0.28 - 15, -48, rnd, { r: 4.2, h: 9 }));
            sign(ctx, has(d, '木戸') ? 30 : 0, -44, 10, { vertical: true, h: 0 });
        },

        // ============================================================ 竜宮
        ryugu(ctx, w) {
            const { g, rnd, d } = ctx;
            // coral growing by the walls, everywhere under the sea
            const coral = (x, s, mat) => { P(g, `M${f(x)} 0 Q${f(x - 2 * s)} ${f(-14 * s)} ${f(x)} ${f(-26 * s)} M${f(x)} ${f(-9 * s)} Q${f(x - 10 * s)} ${f(-15 * s)} ${f(x - 10 * s)} ${f(-25 * s)} M${f(x)} ${f(-13 * s)} Q${f(x + 9 * s)} ${f(-18 * s)} ${f(x + 10 * s)} ${f(-30 * s)} M${f(x + 7 * s)} ${f(-18 * s)} l${f(7 * s)} ${f(-5 * s)}`, 3.4 * s).style.stroke = `var(--m-${mat})`; };
            const clam = (x, s, title, line) => { const a = G(g), top = G(a); M(a, 'M-12 0 Q-13 -6 0 -6 Q13 -6 12 0Z', 'lilac', SP * 0.8); const pearl = M(a, oval(0, -8, 3.6, 3.6), 'snow', SP * 0.6); M(top, 'M-12 0 Q-15 -13 -8 -15 Q-5 -18 0 -15 Q5 -18 8 -15 Q15 -13 12 0 Q0 -3 -12 0Z', 'coral', SP * 0.8); P(top, 'M-6 -1.6 L-7 -14 M0 -2 L0 -14.6 M6 -1.6 L7 -14', SP * 0.45); a.setAttribute('transform', `translate(${f(x)} 0) scale(${s})`);
                const q = ctx.toy(a, title, line, { fall: 0.22 }), gl = el('circle', { cx: f(x), cy: f(-9 * s), r: f(24 * s), fill: 'url(#e-blueglow)', opacity: 0 }, ctx.gl); ctx.live.anims.push(e => { const k = Math.max(Math.min(1, q.v * 2.4), (Math.sin(e.t * 0.5 + x) > 0.86 ? 0.35 : 0)); top.setAttribute('transform', `translate(0 -5) rotate(${f(-38 * k)} -11 0)`); pearl.setAttribute('opacity', f(Math.min(1, k * 3))); gl.setAttribute('opacity', f(k)); }); };
            if (has(d, '玉の枝')) {
                // the jewelled branch: silver root, gold stem, fruit of white jade, on a turtle's back
                M(g, `M${f(-w * 0.42)} 0 Q${f(-w * 0.36)} -20 0 -22 Q${f(w * 0.34)} -20 ${f(w * 0.4)} 0Z`, 'leafD', SP); P(g, `M${f(-w * 0.2)} -18 L${f(-w * 0.12)} -8 L${f(w * 0.06)} -8 L${f(w * 0.14)} -18 M${f(-w * 0.12)} -8 L${f(-w * 0.16)} 0 M${f(w * 0.06)} -8 L${f(w * 0.1)} 0`, SP * 0.6);
                const head = G(g); M(head, 'M0 0 Q4 -14 14 -12 Q22 -9 18 -2 Q12 2 0 4Z', 'leaf', SP * 0.8); B(head, oval(14, -7, 1, 1)); head.setAttribute('transform', `translate(${f(w * 0.36)} -4)`);
                const a = G(g); [['M0 -20 Q-3 -50 0 -98 Q3 -50 3 -20Z', 'gold']].forEach(([p, m]) => M(a, p, m, SP * 0.8)); const br = P(a, 'M0 -48 Q-16 -58 -28 -80 M1 -60 Q16 -70 26 -92 M0 -76 Q-10 -84 -14 -102 M1 -40 Q14 -44 24 -56', 2); br.style.stroke = 'var(--m-goldD)';
                const fruit = [[-28, -82], [-20, -68], [26, -94], [16, -74], [-14, -104], [0, -100], [24, -58], [-9, -88], [10, -62]], F2 = M(a, fruit.map(([x, y]) => oval(x, y, 3.6, 3.6)).join(' '), 'snow', SP * 0.6);
                const q = ctx.toy(a, '玉の枝', '実がふれあって、さらさらと高い音がする。', { fall: 0.25 }), gl = el('ellipse', { cx: 0, cy: -78, rx: 48, ry: 38, fill: 'url(#e-warmglow)', opacity: 0 }, ctx.gl); ctx.live.anims.push(e => { a.setAttribute('transform', `rotate(${f(Math.sin(e.t * 0.7) * 1.2 + Math.sin(q.since * 9) * 7 * q.v)} 0 -20)`); gl.setAttribute('opacity', f(e.lamp * 0.6 + q.v * 0.6)); }); burst(ctx, q, 0, -80, STAR, 'neonY', { n: 14, r: 56 });
                coral(-w * 0.44, 1.1, 'coral'); coral(w * 0.24, 0.8, 'lilac');
                sign(ctx, -w * 0.32, -58, 10, { vertical: true, h: 0 }); return;
            }
            if (has(d, '羽化', '蝶')) {
                // the butterfly keepers' beach: white sand, a stone, and a chrysalis that wakes
                M(g, `M${f(-w / 2 + 2)} 0 Q${f(-w * 0.2)} -16 ${f(w * 0.1)} -9 Q${f(w * 0.3)} -5 ${f(w / 2 - 2)} 0Z`, 'snow', SP * 0.8); M(g, `M${f(-w * 0.2)} -10 L${f(-w * 0.18)} -48 Q${f(-w * 0.11)} -56 ${f(-w * 0.04)} -48 L${f(-w * 0.03)} -10Z`, 'stone', SP); lines(g, 5, i => `M${f(-w * 0.15)} ${-42 + i * 6} l${f(w * 0.08)} 0`, SP * 0.4);
                const x = w * 0.2; P(g, `M${f(x - 16)} -4 Q${f(x - 12)} -50 ${f(x + 10)} -66 M${f(x)} -58 L${f(x)} -52`, SP * 1.3); const a = G(g), ws = seq(2, i => el('path', { class: i ? 'm-neonC' : 'm-lilac', stroke: 'currentColor', 'stroke-width': SP * 0.6 }, a)); const pupa = M(a, 'M0 -10 Q5 -4 3 6 Q0 12 -3 6 Q-5 -4 0 -10Z', 'gold', SP * 0.7);
                const q = ctx.toy(a, '羽化', n => `${n}羽目の時守蝶。砂より静かに飛んだ。`, { fall: 0.13 }); ctx.live.anims.push(e => { const u = 1 - q.v, on = q.v > 0, k = on ? Math.min(1, u * 4) * Math.min(1, q.v * 5) : 0, fl = Math.abs(Math.sin(e.t * 9)); a.setAttribute('transform', `translate(${f(x + (on ? Math.sin(u * 9) * 26 : 0))} ${f(-42 - (on ? Math.sin(u * Math.PI) * 74 : 0))})`); ws.forEach((n, i) => { const s = i ? 1 : -1, r = 22 * k * (0.35 + 0.65 * fl); n.setAttribute('d', `M0 0 Q${f(s * r)} -24 ${f(s * r * 1.1)} -6 Q${f(s * r * 0.8)} 3 0 2 Q${f(s * r * 0.9)} 10 ${f(s * r * 0.5)} 15 Q${f(s * 3)} 13 0 5Z`); n.setAttribute('opacity', f(k)); }); pupa.setAttribute('opacity', f(1 - k * 0.7)); });
                coral(w * 0.42, 1, 'coral'); coral(-w * 0.44, 0.8, 'teal'); sign(ctx, -w * 0.32, -52, 10, { vertical: true, h: 0 }); return;
            }
            ctx.live.waters.push(waterAt(ctx, -w / 2 + 1, w / 2 - 1, -10, 'sea'));
            // a pavilion on coral columns: mother-of-pearl frieze, wave blinds, a roof like a shell
            const x0 = -w / 2 + 12, x1 = w / 2 - 12, n = 5, cols = seq(n, i => lerp(x0 + 4, x1 - 4, i / (n - 1)));
            box(g, x0, -58, x1, -2, 'teal', SP * 0.6); for (let i = 0; i < n - 1; i++) { win(ctx, cols[i] + 4, -50, cols[i + 1] - 4, -14, 'plain', { thr: 0.1, sil: i === 1 ? 'sit' : null }); P(g, `${rect(cols[i] + 4, -50, cols[i + 1] - 4, -14)} ${seq(3, k => `M${f(cols[i] + 4)} ${-40 + k * 9} q${f((cols[i + 1] - cols[i] - 8) / 4)} -5 ${f((cols[i + 1] - cols[i] - 8) / 2)} 0 t${f((cols[i + 1] - cols[i] - 8) / 2)} 0`).join(' ')}`, SP * 0.5); }
            M(g, cols.map(x => `M${f(x - 3)} 0 Q${f(x - 3.8)} -30 ${f(x - 2.6)} -58 L${f(x + 2.6)} -58 Q${f(x + 3.8)} -30 ${f(x + 3)} 0Z`).join(' '), 'coral', SP * 0.8); P(g, cols.map(x => `M${f(x - 3)} -12 l6 -5 M${f(x - 3)} -28 l6 -5 M${f(x - 2.8)} -44 l5.6 -5`).join(' '), SP * 0.4);
            box(g, x0 - 3, -69, x1 + 3, -57, 'snow'); M(g, seq(Math.floor((x1 - x0) / 7), i => `M${f(x0 + 2 + i * 7)} -59 a3.4 3.4 0 0 1 6.8 0Z`).join(' '), 'neonC', SP * 0.4);
            // the roof: overlapping scales, curled at the eaves, pearls on the ridge
            M(g, `M${f(x0 - 18)} -76 Q${f(x0 - 8)} -66 0 -67 Q${f(x1 + 8)} -66 ${f(x1 + 18)} -76 Q${f(x1 + 2)} -78 ${f(x1 - 14)} -100 Q0 -108 ${f(x0 + 14)} -100 Q${f(x0 - 2)} -78 ${f(x0 - 18)} -76Z`, 'copper', SP); P(g, seq(3, r => seq(Math.floor((x1 - x0 - r * 12) / 8), i => `M${f(x0 + r * 6 + i * 8)} ${-73 - r * 8} q4 5 8 0`).join(' ')).join(' '), SP * 0.45); M(g, seq(7, i => oval(lerp(x0 + 18, x1 - 18, i / 6), -104, 2.4, 2.4)).join(' '), 'snow', SP * 0.4);
            coral(x0 - 4, 1.1, 'coral'); coral(x1 + 5, 0.9, 'lilac'); coral(x1 - 6, 0.6, 'beni');
            if (has(d, '税関', '封印')) {
                // the tamatebako: it opens a crack. you were warned
                const a = G(g), lid = G(a); box(a, -10, -12, 10, 0, 'kuro'); M(a, 'M-10 -7 L10 -7 L10 -5 L-10 -5Z', 'gold', SP * 0.3); box(lid, -11, -5, 11, 0, 'kuro'); P(lid, 'M-3 -5 q3 -5 6 0', SP * 0.9).style.stroke = 'var(--m-shu)'; const puff = F(a, '', 'snow'); a.setAttribute('transform', `translate(${f(w * 0.12)} 0)`);
                const q = ctx.toy(a, '玉手箱（検査中）', n => n < 3 ? 'けっして開けてはいけません。……煙が、少し。' : `だから言ったのに。${n * 100}年たちました。`, { fall: 0.22 }); ctx.live.anims.push(() => { const k = Math.min(1, q.v * 3); lid.setAttribute('transform', `translate(0 ${f(-12 - 5 * k)}) rotate(${f(-12 * k)})`); puff.setAttribute('d', q.v > 0.02 ? seq(5, i => { const u = (1 - q.v) * 1.2 + i * 0.06; return oval(Math.sin(i * 2 + u * 5) * 10 * u, -14 - u * 46 + i * 5, 5 + u * 9, 4 + u * 7); }).join(' ') : ''); puff.setAttribute('opacity', f(q.v * 0.8)); });
            } else clam(w * 0.12, 1.1, '時貝', n => `真珠がひとつ、${n}年ぶんまるくなった。`);
            sign(ctx, 0, -93, Math.min(64, w * 0.5), { h: 11, colour: '#0b2545', light: true });
        },

        // ============================================================ 月の都
        tsuki(ctx, w) {
            const { g, rnd, d } = ctx;
            const rabbit = (x, s, title, line) => { const a = G(g), b = G(a); M(b, 'M-8 0 Q-11 -10 -3 -13 Q-7 -26 -2 -27 Q2 -24 1 -14 Q3 -26 7 -25 Q9 -21 4 -13 Q10 -10 8 -6 Q10 0 6 0Z', 'snow', SP * 0.8); F(b, oval(5, -9.4, 0.9, 0.9), 'shu'); P(b, 'M-6 -1 q2 -4 5 -3 M-9 -4 q-3 -1 -3 2', SP * 0.5); const q = ctx.toy(a, title, line); ctx.live.anims.push(e => { const hop = Math.abs(Math.sin(q.since * 6)) * 24 * q.v; b.setAttribute('transform', `translate(${f(x)} ${f(-hop)}) scale(${s}) rotate(${f(Math.sin(e.t * 1.2 + x) * 1.6)})`); }); return q; };
            if (has(d, '藤棚')) {
                const x0 = -w / 2 + 8, x1 = w / 2 - 8;
                M(g, [x0 + 4, 0, x1 - 4].map(x => `M${f(x - 2.4)} 0 Q${f(x + 1)} -30 ${f(x - 1.6)} -66 L${f(x + 1.6)} -66 Q${f(x + 3)} -30 ${f(x + 2.4)} 0Z`).join(' '), 'woodD', SP * 0.9);
                M(g, seq(Math.floor((x1 - x0) / 9), i => oval(x0 + 4 + i * 9, -72 - (i % 3) * 1.6, 7, 4.6)).join(' '), 'leaf', SP * 0.6); box(g, x0 - 5, -68, x1 + 5, -64, 'wood');
                const q0 = { v: 0 }; let k = 0; const row = G(g);
                for (let x = x0; x < x1; x += 7) { const grp = G(row), l = 15 + rnd() * 14; M(grp, `M-3.4 0 Q-4 ${f(l * 0.5)} 0 ${f(l)} Q4 ${f(l * 0.5)} 3.4 0Z`, k % 3 === 0 ? 'neonP' : 'lilac', SP * 0.45); P(grp, seq(Math.floor(l / 4), i => `M${f(-2.6 + i * 0.4)} ${f(3 + i * 4)} q2.6 2 ${f(5.2 - i * 0.8)} 0`).join(' '), SP * 0.3); ctx.live.swing.push({ grp, x, y: -64, p: { a: 0, v: 0, ph: k * 0.4 }, k: 9 }); k++; }
                const q = ctx.toy(row, '千尺藤', 'ゆれるたびに、地球が少し近くなる。', { fall: 0.2 }); burst(ctx, q, 0, -50, PETAL, 'lilac', { n: 22, r: 90, up: -8, s: 1.2 });
                sign(ctx, x1 - 2, -56, 10, { vertical: true, h: 0 });
            } else if (has(d, '餅搗き')) {
                M(g, `M${f(-w * 0.3)} 0 Q${f(-w * 0.06)} -12 ${f(w * 0.2)} 0Z`, 'cream', SP * 0.6); M(g, 'M-15 0 L-12 -17 Q0 -20 12 -17 L15 0Z', 'wood', SP * 0.9); M(g, oval(0, -17, 12, 3.4), 'snow', SP * 0.7); P(g, 'M-13 -6 Q0 -3 13 -6', SP * 0.5);
                // two rabbits at the mortar: one swings the mallet, one turns the cake
                const a = G(g), mal = G(a), r1 = G(a), r2 = G(a); for (const [c, s] of [[r1, 1], [r2, -1]]) { M(c, `M${-8 * s} 0 Q${-11 * s} -16 ${-3 * s} -21 Q${-8 * s} -37 ${-3 * s} -38 Q${1 * s} -34 0 -22 Q${3 * s} -36 ${7 * s} -35 Q${9 * s} -30 ${4 * s} -21 Q${11 * s} -17 ${8 * s} -12 Q${11 * s} 0 ${6 * s} 0Z`, 'snow', SP * 0.8); F(c, oval(5 * s, -17, 1, 1), 'shu'); }
                M(r1, 'M-9 -6 L8 -6 L9 -2 L-9 -2Z', 'shu', SP * 0.5); M(mal, 'M-2 0 L-2 -26 L2 -26 L2 0Z', 'woodD', SP * 0.6); M(mal, 'M-7 -34 L7 -34 L7 -24 L-7 -24Z', 'wood', SP * 0.7);
                const q = ctx.toy(a, '餅つき', n => `ぺったん。${n}枚目の望月が搗けた。`, { fall: 0.4 }); r2.setAttribute('transform', 'translate(26 0)'); ctx.live.anims.push(e => { const s = 1.7 + q.v * 6; q.ph = (q.ph || 0) + e.dt * s; const u = Math.abs(Math.sin(q.ph)); r1.setAttribute('transform', `translate(-27 ${f(-u * 3)})`); mal.setAttribute('transform', `translate(-20 -13) rotate(${f(lerp(104, 12, u))})`); });
                burst(ctx, q, 0, -20, oval(0, 0, 2.4, 2), 'snow', { n: 9, r: 40, up: 30 });
                sign(ctx, w * 0.3, -50, 10, { vertical: true, h: 0 });
            } else {
                // a tea house of pale wood under a thatch of moonlight, a round window, bamboo
                const x0 = -w * 0.4, x1 = w * 0.4;
                box(g, x0 - 5, -8, x1 + 5, 0, 'stone'); M(g, rect(x0, -54, x1, -8), 'snow', SP * 0.9); M(g, [x0, x0 + (x1 - x0) * 0.5, x1].map(x => rect(x - 1.6, -54, x + 1.6, -8)).join(' '), 'lilac', SP * 0.5); under(g, x0, x1, -53, 9);
                win(ctx, x0 + 5, -44, -4, -12, 'shoji', { sil: 'sit' }); const c = w * 0.21; const r = win(ctx, c - 13, -44, c + 13, -18, 'plain', { thr: 0.02 }); r.n.setAttribute('d', oval(c, -30, 13, 13)); P(g, `${oval(c, -30, 13, 13)} ${oval(c, -30, 14.8, 14.8)} M${f(c - 13)} -30 l26 0 M${f(c)} -43 l0 26`, SP * 0.6);
                if (has(d, '難題')) seq(5, i => { const x = x0 + 12 + i * (x1 - x0 - 24) / 4; M(g, `M${f(x - 5)} -8 L${f(x - 5)} -22 Q${f(x)} -29 ${f(x + 5)} -22 L${f(x + 5)} -8Z`, 'lilac', SP * 0.6); M(g, [`M${f(x - 3)} -10 q3 5 6 0Z`, `M${f(x)} -21 l0 11 M${f(x)} -17 l3 -3`, `M${f(x - 3)} -10 q0 -8 6 -8 l0 8Z`, oval(x, -14, 3, 3), `M${f(x - 3)} -13 a3 3 0 0 1 6 0 l-3 3Z`][i], ['stone', 'gold', 'shu', 'neonC', 'coral'][i], SP * 0.6); });
                thatchRoof(g, { x0: x0 - 12, x1: x1 + 12, eave: -52, ridge: -84, inset: 20, rnd }); bamboo(g, x1 + 6, 80, rnd);
                rabbit(x0 - 1, 0.8, '月兎', n => ['ぴょん。', '重力は六分の一。よく跳べる。', '地球の茶柱が立ったらしい。'][(n - 1) % 3]);
                sign(ctx, 0, -72, Math.min(56, w * 0.5), { h: 10 });
            }
        },

        // ============================================================ 天守の異界
        tenshu(ctx, w) {
            const { g, rnd, d } = ctx;
            // white plaster floors under blue-green tiles on a wall of great stones; gold where it can be
            const top = has(d, '天守', '第五重'), base = top ? 4 : 2; let y = -16, half = w * 0.36;
            M(g, `M${f(-half - 18)} 0 Q${f(-half - 8)} -6 ${f(-half - 4)} -16 L${f(half + 4)} -16 Q${f(half + 8)} -6 ${f(half + 18)} 0Z`, 'stone', SP); P(g, seq(9, i => { const x = lerp(-half - 8, half, i / 8); return `M${f(x)} -7.6 q4 -1 8 0 M${f(x + 4)} -15 l1 7`; }).join(' '), SP * 0.5);
            for (let i = 0; i < base; i++) {
                const hh = 32 - i * 3; box(g, -half, y - hh, half, y, 'plaster', SP * 0.9); box(g, -half, y - hh * 0.32, half, y, 'kuro', SP * 0.6); under(g, -half, half, y - hh, 7);
                const n = i ? 2 : 3; for (let k = 0; k < n; k++) { const c = lerp(-half, half, (k + 0.5) / n), ww = half / n * 0.6; win(ctx, c - ww, y - hh + 8, c + ww, y - hh * 0.4, 'mushiko', { thr: 0.06 + i * 0.08 + k * 0.05, sil: k === 1 && !i ? 'sit' : null }); }
                M(g, seq(5, k => oval(lerp(-half + 5, half - 5, k / 4), y - hh * 0.32, 1.5, 1.5)).join(' '), 'gold', SP * 0.35);
                tileRoof(g, { x0: -half - 13, x1: half + 13, eave: y - hh, ridge: y - hh - 13, inset: 14, tile: 5, oni: false, rafters: false, sori: 4, mat: 'copper' });
                if (i === 0 || i === base - 1) { const gy = y - hh; M(g, `M-17 ${f(gy + 1)} Q-7 ${f(gy - 7)} 0 ${f(gy - 19)} Q7 ${f(gy - 7)} 17 ${f(gy + 1)}Z`, 'copper', SP * 0.8); M(g, `M-9 ${f(gy - 1)} Q-3 ${f(gy - 6)} 0 ${f(gy - 12)} Q3 ${f(gy - 6)} 9 ${f(gy - 1)}Z`, 'plaster', SP * 0.5); M(g, oval(0, gy - 4, 1.8, 1.8), 'gold', SP * 0.4); }
                y -= hh + 13; half *= 0.8;
            }
            const sh = G(g), fish = seq(2, () => { const c = G(sh); M(c, 'M0 0 Q-7 -3 -6 -11 Q-4 -17 2 -20 L-3 -24 Q4 -27 8 -22 Q6 -19 4 -17 Q0 -11 3 -6 Q5 -2 4 0Z', 'gold', SP * 0.7); P(c, 'M-4 -6 q3 1 5 -1 M-4.4 -10 q3 1 4.4 -1 M-2 -14 q2 1 3 0', SP * 0.4); return c; });
            const q = ctx.toy(sh, '金の鯱', n => n % 2 ? 'ぴちっ、と屋根の上で水がはねた。' : '夜ごと、雲の海まで泳ぎに行くという。'); ctx.live.anims.push(e => fish.forEach((c, i) => { const s = i ? -1 : 1, k = Math.sin(q.v * Math.PI); c.setAttribute('transform', `translate(${f(-s * (half * 1.25 - 2 - k * 10))} ${f(y + 11 - k * 34)}) scale(${s} 1) rotate(${f(k * 60 + Math.sin(e.t * 1.2) * 2)})`); }));
            burst(ctx, q, 0, y, STAR, 'neonY', { n: 12, r: 54 });
            if (has(d, '欄干', '秋草')) { M(g, `${rect(-w / 2 + 2, -18, w / 2 - 2, -16)} ${seq(8, i => rect(lerp(-w / 2 + 4, w / 2 - 6, i / 7), -18, lerp(-w / 2 + 4, w / 2 - 6, i / 7) + 2, 0)).join(' ')}`, 'shu', SP * 0.6); bed(g, -w / 2 + 4, w / 2 - 4, ['lilac', 'coral', 'neonY', 'beni'], rnd, 13); }
            if (has(d, '星見')) { const a = G(g); M(a, 'M-4 0 L-1 -14 L1 -14 L4 0Z', 'woodD', SP * 0.7); const tube = G(a); M(tube, 'M-17 -4 L17 -6 L17 6 L-17 4Z', 'gold', SP * 0.8); M(tube, rect(17, -7, 20, 7), 'goldD', SP * 0.6); a.setAttribute('transform', `translate(${f(w * 0.38)} 0)`); const q2 = ctx.toy(a, '反射望遠鏡', 'ゆらいで見えるのは、星のほうが笑っているから。', { fall: 0.25 }); ctx.live.anims.push(e => tube.setAttribute('transform', `translate(0 -16) rotate(${f(-38 + Math.sin(e.t * 0.2) * 9 - Math.sin(q2.v * Math.PI) * 34)})`)); }
            ctx.live.lanterns.push(chochin(g, ctx.gl, -w * 0.45, -44, rnd, { r: 4, h: 9 })); P(g, `M${f(-w * 0.45)} -46 L${f(-w * 0.45)} -50 M${f(-w * 0.49)} -50 l${f(w * 0.08)} 0`, SP * 0.8);
            sign(ctx, w * 0.46, -74, 11, { vertical: true, h: 0 });
        },

        // ============================================================ 夢十夜
        yume(ctx, w) {
            const { g, rnd, d } = ctx;
            if (has(d, '山門')) {
                box(g, -w * 0.42, -6, w * 0.42, 0, 'stone');
                M(g, [-0.35, -0.12, 0.12, 0.35].map(k => `M${f(w * k - 4)} -6 L${f(w * k - 3)} -76 L${f(w * k + 3)} -76 L${f(w * k + 4)} -6Z`).join(' '), 'shu', SP * 0.9); box(g, -w * 0.4, -88, w * 0.4, -75, 'shu'); M(g, seq(9, i => { const x = lerp(-w * 0.37, w * 0.37, i / 8); return `M${f(x - 4)} -88 l8 0 l-2 -5 l-4 0Z`; }).join(' '), 'cream', SP * 0.5);
                // the guardian in the bay is still inside the wood: a tap lets out a chip
                const a = G(g), x = w * 0.235; box(a, x - 13, -72, x + 13, -6, 'room'); M(a, `M${f(x - 7)} -6 L${f(x - 8)} -34 Q${f(x - 13)} -44 ${f(x - 10)} -58 L${f(x - 6)} -48 Q${f(x - 7)} -60 ${f(x)} -64 Q${f(x + 7)} -60 ${f(x + 5)} -50 Q${f(x + 12)} -42 ${f(x + 8)} -30 L${f(x + 8)} -6 L${f(x + 1)} -6 L${f(x)} -22 L${f(x - 2)} -6Z`, 'wood', SP * 0.9); P(a, `M${f(x - 4)} -56 l3 1 M${f(x + 1)} -55 l3 -1 M${f(x - 3)} -51 q3 2 6 0 M${f(x - 8)} -34 q8 5 15 -2 M${f(x - 5)} -28 l8 6 M${f(x - 6)} -42 q6 4 10 0`, SP * 0.6); P(a, seq(4, i => `M${f(x - 12 + i * 8)} -72 L${f(x - 12 + i * 8)} -6`).join(' '), SP * 0.5);
                const q = ctx.toy(a, '木の中の仁王', n => `あと${Math.max(1, 1000 - n)}打ちで出てくる。最初からそこにいた。`); burst(ctx, q, x, -44, 'M-2.4 -1 L2.4 -1.6 L2 1 L-2 1.4Z', 'wood', { n: 14, r: 50, up: 30 });
                tileRoof(g, { x0: -w * 0.53, x1: w * 0.53, eave: -92, ridge: -124, inset: 28, sori: 6 }); pine(g, w * 0.46, 98, rnd); pine(g, -w * 0.47, 82, rnd);
                sign(ctx, 0, -72, 11, { vertical: true, h: 0 });
            } else if (has(d, '百合')) {
                M(g, `M${f(-w / 2)} 0 Q${f(-w * 0.2)} -13 ${f(w * 0.1)} -8 Q${f(w * 0.3)} -5 ${f(w / 2)} 0Z`, 'moss', SP * 0.7);
                const st = [], fl = []; for (let i = 0; i < 12; i++) { const x = -w * 0.46 + i * w * 0.08, h = 22 + rnd() * 16; st.push(`M${f(x)} -3 Q${f(x + 2)} ${f(-h / 2)} ${f(x + 1)} ${f(-h)} M${f(x + 1)} ${f(-h * 0.5)} q5 -5 7 -10 M${f(x + 1)} ${f(-h * 0.35)} q-5 -4 -6 -8`); fl.push(`M${f(x + 1)} ${f(-h)} Q${f(x - 5)} ${f(-h - 5)} ${f(x - 6)} ${f(-h - 10)} Q${f(x - 1)} ${f(-h - 9)} ${f(x + 1)} ${f(-h - 12)} Q${f(x + 3)} ${f(-h - 9)} ${f(x + 8)} ${f(-h - 10)} Q${f(x + 7)} ${f(-h - 5)} ${f(x + 1)} ${f(-h)}Z`); }
                P(g, st.join(' '), SP * 0.7); M(g, fl.join(' '), 'snow', SP * 0.6);
                // the lily of the hundredth year: it grows on a tap, up to where you stand, and opens
                const a = G(g), x = -w * 0.1; M(a, `M${f(x - 13)} 0 Q${f(x - 12)} -14 ${f(x)} -15 Q${f(x + 12)} -14 ${f(x + 13)} 0Z`, 'stone', SP * 0.8); const stem = P(a, '', SP * 1.3), bl = el('path', { class: 'm-snow', stroke: 'currentColor', 'stroke-width': SP * 0.8 }, a); stem.style.stroke = 'var(--m-leafD)';
                const q = ctx.toy(a, '百年目の百合', n => n % 2 ? '「百年待っていて下さい」。……もう来ていたんだな。' : '露がひとつ、花に落ちた。', { fall: 0.12 }), gl = el('circle', { r: 40, fill: 'url(#e-warmglow)', opacity: 0 }, ctx.gl);
                ctx.live.anims.push(e => { const u = 1 - q.v, k = q.v > 0 ? Math.min(1, u * 2.4) * Math.min(1, q.v * 4) : 0.12, h = 14 + 76 * k, o = Math.max(0, k - 0.6) * 2.5, s = Math.sin(e.t * 0.8) * 2 * k; stem.setAttribute('d', `M${f(x)} -13 Q${f(x + 6 * k)} ${f(-13 - h * 0.5)} ${f(x + s)} ${f(-13 - h)}`); const X = x + s, Y = -13 - h; bl.setAttribute('d', `M${f(X)} ${f(Y + 3)} Q${f(X - 4 - 9 * o)} ${f(Y - 4)} ${f(X - 3 - 15 * o)} ${f(Y - 12 + 2 * o)} Q${f(X - 1 - 3 * o)} ${f(Y - 11)} ${f(X)} ${f(Y - 16)} Q${f(X + 1 + 3 * o)} ${f(Y - 11)} ${f(X + 3 + 15 * o)} ${f(Y - 12 + 2 * o)} Q${f(X + 4 + 9 * o)} ${f(Y - 4)} ${f(X)} ${f(Y + 3)}Z`); gl.setAttribute('cx', f(X)); gl.setAttribute('cy', f(Y)); gl.setAttribute('opacity', f(o)); });
                sign(ctx, w * 0.46, -52, 10, { vertical: true, h: 0 });
            } else if (has(d, '鯉')) {
                ctx.live.waters.push(waterAt(ctx, -w / 2 + 6, w / 2 - 6, -7)); ctx.live.ponds.push({ x0: -w / 2 + 10, x1: w / 2 - 10, y: -6 });
                const x0 = -w * 0.34, x1 = w * 0.34; M(g, `M${f(x0)} -5 Q0 -41 ${f(x1)} -5 L${f(x1 - 5)} -5 Q0 -30 ${f(x0 + 5)} -5Z`, 'shu', SP * 0.9); P(g, `M${f(x0)} -19 Q0 -56 ${f(x1)} -19 ${seq(7, i => { const t = i / 6, y = -5 - 72 * t * (1 - t); return `M${f(lerp(x0, x1, t))} ${f(y)} l0 -14`; }).join(' ')}`, SP * 1);
                M(g, seq(6, i => oval(lerp(-w * 0.42, w * 0.42, i / 5), -3.4, 7, 2)).join(' '), 'leafD', SP * 0.5); M(g, [-0.24, 0.08, 0.38].map(k => `M${f(w * k)} -4 q-7 -5 -5 -9 q3 1 5 4 q2 -5 0 -9 q5 3 3 9 q3 -3 5 -3 q0 6 -8 8Z`).join(' '), 'sakura', SP * 0.5);
                sign(ctx, w * 0.45, -50, 10, { vertical: true, h: 0 });
            } else {
                // the corridor of ten nights: painted doors, each opening on another sky
                const x0 = -w / 2 + 6, x1 = w / 2 - 6, n = 6; box(g, x0, -62, x1, 0, 'woodD'); box(g, x0 - 2, -5, x1 + 2, 0, 'wood');
                const mats = ['shu', 'lilac', 'ai', 'gold', 'teal', 'sakura'], a = G(g), doors = seq(n, i => { const p = lerp(x0 + 2, x1 - 2, i / n), b = lerp(x0 + 2, x1 - 2, (i + 1) / n); win(ctx, p + 1, -56, b - 1, -6, 'plain', { thr: 0.05 + i * 0.06, sil: i === 2 ? 'sit' : null }); const c = G(a); box(c, p + 1, -56, b - 1, -6, 'cream', SP * 0.7); M(c, [oval((p + b) / 2, -40, 6, 6), `M${f(p + 3)} -14 q${f((b - p) / 2 - 3)} -26 ${f(b - p - 6)} 0Z`, `M${f(p + 3)} -30 q4 -5 8 0 t8 0 l0 10 q-4 5 -8 0 t-8 0Z`, petals((p + b) / 2, -34, 4), `M${f(p + 4)} -10 L${f((p + b) / 2)} -44 L${f(b - 4)} -10Z`, `${petals((p + b) / 2 - 3, -40, 2.6)} ${petals((p + b) / 2 + 3, -26, 2.6)}`][i], mats[i], SP * 0.5); box(c, (p + b) / 2 - 1.8, -54, (p + b) / 2 + 1.8, -46, 'snow', SP * 0.4); return { c, w: b - p }; });
                g.append(a);     // the painted doors slide in front of the lit rooms
                const q = ctx.toy(a, '夢へひらく襖', n2 => ['第一夜。開けると、まだ夢だった。', '第三夜。背中が、すこし重い。', '第六夜。木屑のにおいがする。', '第十夜。帽子がひとつ落ちている。'][(n2 - 1) % 4], { fall: 0.22 }); ctx.live.anims.push(() => { if (q.v <= 0 && !q.o) return; q.o = q.v > 0; doors.forEach((o, i) => { const k = Math.max(0, Math.min(1, Math.sin(Math.min(1, q.v * 1.2) * Math.PI) * 1.4)) * (i % 2 === q.n % 2 ? 1 : 0); o.c.setAttribute('transform', `translate(${f((i === n - 1 ? -1 : 1) * o.w * 0.82 * k)} 0)`); }); });
                tileRoof(g, { x0: x0 - 9, x1: x1 + 9, eave: -62, ridge: -84, inset: 14 }); sign(ctx, 0, -78, Math.min(70, w * 0.5), { h: 10 });
            }
        }
    };
}
