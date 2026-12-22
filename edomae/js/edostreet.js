// 江戸前 Edomae — the front of the Edo street: an earth road, a quay of fitted stone and
// the canal the town lived by. The canal answers the hour: it carries the shapes of the
// houses by day and the lamps by night, broken by small waves. Boats work along it and
// willows stand on the quay. Everything here is on the ring and turns with the globe.

import { el, f, pt } from './lib/ink.js';
import { lerp, smooth, clamp, seeded, pendulum } from './lib/motion.js';
import { SP, P, M, F, B, G, rect, oval, chochin, tileRoof } from './kit.js';
import { createSitter } from './sitter.js';
import { shadowAt } from './materials.js';

const WALL0 = 24, WATER = 45;      // how far below the street the stone begins and the water lies

export function createEdoStreet({ back, front, shadeLayer, glow, layout, R }) {
    const edo = layout.places.filter(p => p.family === 'edo').sort((a, b) => a.s0 - b.s0);
    const s0 = edo[0].s0, s1 = edo[edo.length - 1].s1, mid = (s0 + s1) / 2, H = (s1 - s0) / 2;
    const rot = `rotate(${f(mid / R * 57.29578)})`;
    const g = el('g', { transform: rot, style: 'pointer-events:none' }, back), fr = el('g', { transform: rot, style: 'pointer-events:none' }, front);
    const gl = el('g', { transform: rot, style: 'pointer-events:none' }, glow), sh = el('g', { transform: rot, style: 'pointer-events:none' }, shadeLayer);
    const at = (u, d = 0) => { const a = u / R, r = R - d; return [Math.sin(a) * r, -Math.cos(a) * r]; };
    const stand = (parent, u, d = 0) => el('g', { transform: `rotate(${f(u / R * 57.29578)}) translate(0 ${f(-R + d)})` }, parent);
    const sector = (a, b, d0, d1) => `M${pt(at(a, d0))} A${f(R - d0)} ${f(R - d0)} 0 0 1 ${pt(at(b, d0))} L${pt(at(b, d1))} A${f(R - d1)} ${f(R - d1)} 0 0 0 ${pt(at(a, d1))}Z`;
    const rnd = seeded(1657);

    F(g, sector(-H, H, 0, 21), 'road');
    const grit = []; for (let i = 0; i < H / 3; i++) { const u = lerp(-H, H, rnd()), q = at(u, 3 + rnd() * 16); grit.push(`M${pt(q)} l${f(1.5 + rnd() * 4)} 0`); }
    P(g, grit.join(' '), SP * 0.35).setAttribute('opacity', '0.5');
    // the water first, then the wall that stands in it
    F(g, sector(-H, H, WATER, 260), 'water');
    for (const [d, o] of [[WATER, 0.34], [WATER + 5, 0.16], [WATER + 34, 0.2], [WATER + 62, 0.3]]) F(g, sector(-H, H, d, d < WATER + 10 ? d + 6 : 260), 'waterD').setAttribute('opacity', o);
    const refl = G(g);
    const dark = el('path', { class: 'm-waterD', opacity: 0.75 }, g), light = el('path', { class: 'm-foam', opacity: 0.85 }, g);

    M(g, sector(-H, H, 20.4, WALL0), 'stone', SP * 0.6);          // the coping
    M(g, sector(-H, H, WALL0, WATER), 'stoneD', SP * 0.7);
    // fitted stones: five-sided, no long joints, moss at the waterline
    const st = [[], []], rows = 3, hh = (WATER - WALL0) / rows;
    for (let r = 0; r < rows; r++) for (let u = -H + rnd() * 6; u < H - 14;) {
        const w = 10 + rnd() * 10, d0 = WALL0 + r * hh, j = () => (rnd() - 0.5) * 2.4;
        st[rnd() < 0.55 ? 0 : 1].push(`M${pt(at(u + 0.7 + j() * 0.4, d0 + 0.8))} L${pt(at(u + w * 0.5, d0 + 0.5 + rnd()))} L${pt(at(u + w - 0.7, d0 + 0.9))} L${pt(at(u + w - 0.5 + j() * 0.5, d0 + hh * 0.6))} L${pt(at(u + w * 0.62, d0 + hh - 0.4))} L${pt(at(u + 1.2 + j() * 0.5, d0 + hh - 0.8))}Z`);
        u += w;
    }
    M(g, st[0].join(' '), 'stone', SP * 0.42);
    P(g, st[1].join(' '), SP * 0.42);
    F(g, sector(-H, H, WATER - 2.4, WATER), 'pine').setAttribute('opacity', '0.55');
    // where the canal meets the next country's ground it ends in a pier
    for (const [a, b] of [[-H, -H + 9], [H - 9, H]]) { M(g, sector(a, b, WALL0 - 6, 200), 'stone', SP * 0.7); P(g, [30, 38, 47, 57, 68, 80].map(d => `M${pt(at(a, d))} L${pt(at(b, d))}`).join(' '), SP * 0.45); }
    // 雁木: steps down to the water where goods are landed
    for (const p of edo) for (const u of [p.s0 + 70, p.mid + 40]) {
        const q = stand(g, u - mid, 20);
        for (let i = 0; i < 6; i++) M(q, rect(-17 - i * 0.6, i * 4.2, 17 + i * 0.6, i * 4.2 + 4.2), i % 2 ? 'stone' : 'road', SP * 0.5);
    }

    // the houses on the water: their roofline turned over, squeezed, and cut by the waves
    let reflected = false;
    function reflect(districts) {
        reflected = true;
        for (const { d, g: dg } of districts) {
            const b = dg.getBBox(), h = Math.min(150, -b.y), w = d.w / 2 - 4, q = stand(refl, d.s - mid, WATER);
            // bands that thin out with depth, so it reads as a shape on moving water, not a slab
            for (let k = 0, y = 1; y < h * 0.46; k++) {
                const v = y / (h * 0.46), bh = 3.6 - v * 1.6, ww = w * (v < 0.55 ? 1 : 1 - (v - 0.55) * 0.5) + (k % 2 ? 2.4 : -1.4);
                F(q, `M${f(-ww)} ${f(y + 0.8)} Q0 ${f(y - 0.6)} ${f(ww)} ${f(y + 0.4)} L${f(ww - 3)} ${f(y + bh)} Q0 ${f(y + bh + 0.8)} ${f(-ww + 3)} ${f(y + bh)}Z`, v < 0.5 ? 'waterD' : 'tileD').setAttribute('opacity', f(0.34 * (1 - v * 0.8)));
                y += bh + 0.9 + v * 2.4;
            }
        }
    }

    // ------------------------------------------------------------------ shadows on the road
    const shadows = layout.places.filter(p => p.family === 'edo').flatMap(p => p.districts).map(d => ({ w: d.w / 2 - 7, n: el('path', { class: 'shade' }, stand(sh, d.s - mid)) }));
    let lastDir = 9;

    // ------------------------------------------------------------------ willows on the quay
    const willows = [];
    const gaps = [];
    for (const p of edo) { const ds = p.districts; for (let i = 0; i < ds.length - 1; i++) if (ds[i + 1].x0 - ds[i].x1 < 60) gaps.push((ds[i].x1 + ds[i + 1].x0) / 2); gaps.push(ds[ds.length - 1].x1 + 22); }
    gaps.forEach((s, i) => {
        if (i % 2) return;
        const h = 116 + rnd() * 20, q = stand(fr, s - mid, 21), lean = rnd() < 0.5 ? -1 : 1;
        const bk = el('path', { class: 'm-leaf', stroke: 'none', opacity: 0.55 }, q);
        // a leaning trunk that forks into boughs; each bough arches over and the withies hang from it
        const fx = lean * 7, fy = -h * 0.5;
        const boughs = [[-34, 0.74], [-19, 0.92], [-3, 1.0], [15, 0.95], [31, 0.8]].map(([x, y]) => { const X = lean * 9 + x + (rnd() - 0.5) * 5, Y = -h * (y + (rnd() - 0.5) * 0.05); return { x: X, y: Y, cx: fx + (X - fx) * 0.35, cy: Y - 9 }; });
        P(q, boughs.map(o => `M${f(fx)} ${f(fy + 3)} Q${f(o.cx)} ${f(o.cy)} ${f(o.x)} ${f(o.y)}`).join(' '), SP * 1.9);
        M(q, `M-6 1 Q-3 -5 -3.6 ${f(-h * 0.2)} Q-3 ${f(-h * 0.36)} ${f(fx - 4)} ${f(fy - 6)} L${f(fx + 4)} ${f(fy - 7)} Q4.6 ${f(-h * 0.34)} 3.6 ${f(-h * 0.18)} Q4 -5 7.4 1Z`, 'woodD');
        P(q, `M-1 -5 q1.4 -9 0 -19 M1.4 ${f(-h * 0.24)} q0.6 -9 ${f(lean * 2.4)} -18 M-2.4 ${f(-h * 0.3)} q3 -2 4.4 0.4`, SP * 0.4);
        const fill = el('path', { class: 'm-leaf', stroke: 'currentColor', 'stroke-width': SP * 0.32, 'stroke-linejoin': 'round' }, q);
        const strands = [];
        for (const o of boughs) for (let k = 0; k < 9; k++) {
            const u = 0.4 + 0.6 * ((k + rnd() * 0.7) / 8.7), v = 1 - u, x = v * v * fx + 2 * u * v * o.cx + u * u * o.x, y = v * v * fy + 2 * u * v * o.cy + u * u * o.y;
            const foot = -h * (0.16 + 0.24 * rnd() * rnd() + 0.12 * Math.abs(x - fx) / 36);
            strands.push({ x: x + (rnd() - 0.5) * 3, y: y - 1.5, l: Math.max(16, foot - y), out: (x - fx) * 0.1 + (rnd() - 0.5) * 3, ph: rnd() * 6, k: 0.7 + rnd() * 0.7, w: 1.5 + rnd() * 0.9 });
        }
        strands.sort((a, b) => a.y - b.y);                  // the high ones hang behind the low ones
        willows.push({ s, h, q, bk, fill, strands, lean, p: pendulum(3.4, 0.8) });
    });
    function drawWillow(w, t, dt, wind) {
        const sway = w.p.step(wind * 0.5 + 0.12 * Math.sin(t * 0.5 + w.h), dt), d = [], b = [];
        for (const s of w.strands) {
            const long = s.l / w.h, a = (sway * 20 * s.k + Math.sin(t * 1.1 * s.k + s.ph) * 1.6) * (0.35 + long), x0 = s.x, x1 = x0 + s.out + a * 0.3, x2 = x0 + s.out * 1.2 + a, y1 = s.y + s.l * 0.45, y2 = s.y + s.l;
            // a withy in leaf: it leaves the bough rounded, thickens, and draws out to a point
            d.push(`M${f(x0 - 1)} ${f(s.y + 1)} Q${f(x0)} ${f(s.y - 3)} ${f(x0 + 1.4)} ${f(s.y)} C${f(x1 + s.w + 1)} ${f(s.y + s.l * 0.2)} ${f(x1 + s.w)} ${f(y1 + s.l * 0.2)} ${f(x2)} ${f(y2)} C${f(x1 - s.w)} ${f(y1 + s.l * 0.2)} ${f(x1 - s.w - 1)} ${f(s.y + s.l * 0.2)} ${f(x0 - 1)} ${f(s.y + 1)}Z`);
            b.push(`M${f(x0 - 5)} ${f(s.y + 4)} Q${f(x0)} ${f(s.y - 7)} ${f(x0 + 6)} ${f(s.y + 3)} Q${f(x1 + 6)} ${f(y1)} ${f(x2 + 2)} ${f(y2 - 12)} Q${f(x1 - 5)} ${f(y1)} ${f(x0 - 5)} ${f(s.y + 4)}Z`);
        }
        w.bk.setAttribute('d', b.join('')); w.fill.setAttribute('d', d.join(''));
    }

    // ------------------------------------------------------------------ boats
    const boats = [];
    function boat(kind, s, dir, depth, v) {
        const q = G(fr), body = G(q), bg = G(gl);
        const wake = el('path', { class: 'm-foam', opacity: 0.9 }, fr);
        const lights = [];
        F(body, 'M-46 6 Q0 13 48 6 L40 10 Q0 16 -40 10Z', 'waterD').setAttribute('opacity', '0.8');
        let mans;
        if (kind === 'yakata') {                        // 屋形船: a roofed pleasure boat hung with lanterns
            const hull = M(body, 'M-52 -4 Q-50 6 -38 7 L40 7 Q54 5 62 -9 L52 -5 L-52 -5Z', 'woodD');
            M(body, rect(-34, -26, 34, -5), 'lit', SP * 0.7);
            P(body, [-34, -20.4, -6.8, 6.8, 20.4, 34].map(x => `M${f(x)} -26 L${f(x)} -5`).join(' '), SP * 0.8);
            for (const x of [-22, -2, 17]) F(body, `M${x - 5} -5 Q${x - 5} -12 ${x - 1.6} -13 Q${x - 3} -18 ${x} -18.6 Q${x + 3} -18 ${x + 1.6} -13 Q${x + 5} -12 ${x + 5} -5Z`, 'room');
            tileRoof(body, { x0: -40, x1: 40, eave: -26, ridge: -33, inset: 8, tile: 6, oni: false, rafters: false, sori: 1.4, mat: 'itago' });
            for (const x of [-34, -17, 0, 17, 34]) lights.push(chochin(body, bg, x, -25, rnd, { r: 3.2, h: 6.6, red: true, thr: 0.12 }));
            mans = createSitter(body, { x: -44, y: -4, scale: 0.44, kind: 'stand', task: 'pour', colour: '#2f5580', hair: 'cap', seed: 0.2 });
        } else if (kind === 'takase') {                 // 荷舟: rice bales stacked amidships
            M(body, 'M-46 -6 Q-46 6 -34 7 L36 7 Q48 6 56 -10 L46 -5 L-46 -5Z', 'wood');
            P(body, 'M-44 0 Q0 3 48 -1', SP * 0.5);
            for (const [x, y] of [[-14, -5], [0, -5], [14, -5], [28, -5], [-7, -14], [7, -14], [21, -14], [0, -23], [14, -23]]) { M(body, `M${x - 7} ${y - 4.5} Q${x - 8} ${y - 9} ${x} ${y - 9.4} Q${x + 8} ${y - 9} ${x + 7} ${y - 4.5} Q${x + 8} ${y} ${x} ${y} Q${x - 8} ${y} ${x - 7} ${y - 4.5}Z`, 'straw', SP * 0.6); P(body, `M${x - 3.4} ${y - 9} q-1 4.5 0 9 M${x + 3.4} ${y - 9} q1 4.5 0 9`, SP * 0.4); }
            mans = createSitter(body, { x: -36, y: -4, scale: 0.46, kind: 'stand', task: 'pour', colour: '#4f6b55', hair: 'cap', seed: 0.7 });
        } else {                                        // 猪牙舟: the quick little water-taxi with its boar's-tusk prow
            M(body, 'M-36 -5 Q-36 4 -26 5.6 L20 5.6 Q38 3 54 -13 L42 -6 L-36 -5Z', 'wood');
            P(body, 'M-34 -1 Q4 3 44 -7', SP * 0.5);
            createSitterStill(body, 10, -3);
            mans = createSitter(body, { x: -26, y: -3, scale: 0.46, kind: 'stand', task: 'pour', colour: '#34507a', hair: 'topknot', seed: 0.5 });
        }
        const pole = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 1.1, 'stroke-linecap': 'round' }, body);
        boats.push({ kind, s, dir, depth, v, q, bg, body, wake, mans, pole, lights, ph: rnd(), px: kind === 'yakata' ? -44 : kind === 'takase' ? -36 : -26 });
    }
    const riders = [];
    function createSitterStill(p, x, y) { riders.push(createSitter(p, { x, y, scale: 0.44, task: 'read', colour: '#6a4a6a', hair: 'topknot', seed: 0.9 })); }
    boat('takase', edo[0].mid - 70, 1, WATER + 26, 5.5);
    boat('choki', edo[0].s1 - 150, -1, WATER + 15, 11);
    boat('yakata', edo[1].mid + 40, -1, WATER + 28, 4.2);
    boat('choki', edo[1].s0 + 90, 1, WATER + 16, 10);

    // ------------------------------------------------------------------ lamps on the water
    const streak = el('path', { fill: '#ffc977' }, gl), streakR = el('path', { fill: '#ff8a55' }, gl);
    let lampSource = () => [];

    const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    const lens = (u, d, w, h) => { const [x, y] = at(u, d), a = u / R, c = Math.cos(a) * w, s = Math.sin(a) * w; return `M${f(x - c)} ${f(y - s)} Q${f(x)} ${f(y - h)} ${f(x + c)} ${f(y + s)} Q${f(x)} ${f(y + h * 0.5)} ${f(x - c)} ${f(y - s)}Z`; };
    let shown = true;
    return {
        reflect, setLamps(fn) { lampSource = fn; },
        update(t, dt, Pal, wind, view, half, tau, fire = 0, rain = 0) {
            const L = layout.total; let v = (view - mid) % L; if (v > L / 2) v -= L; if (v < -L / 2) v += L;
            const on = v + half > -H && v - half < H;
            if (on !== shown) { shown = on; for (const n of [g, fr, gl, sh]) n.style.display = on ? '' : 'none'; }
            if (!on) return;
            const a = Math.max(-H + 8, v - half), b = Math.min(H - 8, v + half);
            // small waves: rows that widen toward us, each stroke swelling and closing as it drifts
            const D = [], Lt = [];
            for (let r = 0; r < 9; r++) {
                const d = WATER + 4 + r * r * 0.62 + r * 3.4, step = 19 + r * 5, drift = t * (1.6 + r * 0.5) * (r % 2 ? 1 : -0.6);
                for (let i = Math.ceil((a - drift) / step); i * step + drift < b; i++) {
                    const n = noise(i, r), u = i * step + drift + n * step * 0.7; if (u < a || u > b) continue;
                    const k = 0.5 + 0.5 * Math.sin(t * (0.7 + n * 0.8) + n * 30), w = (4 + r * 1.5) * (0.35 + 0.65 * k);
                    (n > 0.56 ? Lt : D).push(lens(u, d + n * 3, w, 0.5 + r * 0.1 * k));
                }
            }
            dark.setAttribute('d', D.join('')); light.setAttribute('d', Lt.join(''));

            // shadows of the houses, swinging round from one side to the other
            const sd = rain > 0.05 ? { k: 0, dir: 2 } : shadowAt(tau);        // no sun, no shadows
            if (Math.abs(sd.dir - lastDir) > 0.004) { lastDir = sd.dir; const dx = sd.dir * 13; for (const s of shadows) s.n.setAttribute('d', sd.k ? `M${f(-s.w)} 0 L${f(s.w)} 0 L${f(s.w + dx)} 12 L${f(-s.w + dx)} 12Z` : ''); }

            for (const w of willows) { const u = w.s - mid; if (u > a - 60 && u < b + 60) drawWillow(w, t, dt, wind); }

            // lamplight standing on the water in broken columns
            const A = [], C = [];
            const lampOn = smooth(0.1, 0.5, Pal.lamp);
            if (lampOn > 0.02) for (const l of lampSource()) {
                const u = l.s - mid; if (l.lit < 0.05 || u < a || u > b) continue;
                for (let k = 0; k < 7; k++) {
                    const n = Math.sin(t * (1.5 + (k % 3) * 0.5) + l.s * 0.37 + k * 2.1), w = (l.w * (0.55 + 0.45 * n) + k * 0.5) * l.lit * (1 - k * 0.07);
                    if (w > 0.4) (l.red ? C : A).push(lens(u + Math.sin(t * 0.9 + k * 1.3 + l.s) * (0.5 + k * 0.35), WATER + 3 + k * 5.2, w, 1.5));
                }
            }
            if (fire > 0.02) for (let k = 0; k < 16; k++) A.push(lens(lerp(a, b, noise(k, 5)), WATER + 6 + noise(k, 9) * 40, 7 * fire, 1.1));
            streak.setAttribute('d', A.join('')); streakR.setAttribute('d', C.join(''));
            streak.setAttribute('opacity', f(0.62 * lampOn)); streakR.setAttribute('opacity', f(0.62 * lampOn));

            for (const o of boats) {
                o.s += o.dir * o.v * dt;
                if (o.s - mid > H - 90) o.dir = -1; if (o.s - mid < -H + 90) o.dir = 1;
                const u = o.s - mid, vis = u > v - half - 80 && u < v + half + 80;
                if (vis !== o.vis) { o.vis = vis; for (const n of [o.q, o.bg, o.wake]) n.style.display = vis ? '' : 'none'; }
                if (!vis) continue;
                o.ph = (o.ph + dt / 2.6) % 1;
                const heave = Math.sin(t * 1.1 + o.depth) * 0.7, roll = Math.sin(t * 0.8 + o.depth) * 0.7;
                const tr = `rotate(${f(u / R * 57.29578)}) translate(0 ${f(-R + o.depth + heave)}) rotate(${f(roll)}) scale(${o.dir} 1)`;
                o.q.setAttribute('transform', tr); o.bg.setAttribute('transform', tr);
                // the pole goes in ahead, is leaned on, and trails out behind
                const k = o.ph < 0.65 ? smooth(0, 0.65, o.ph) : 1 - smooth(0.65, 1, o.ph), lift = o.ph < 0.65 ? 0 : Math.sin((o.ph - 0.65) / 0.35 * Math.PI) * 6;
                o.pole.setAttribute('d', `M${f(o.px + 10 - k * 5)} ${f(-34 - lift)} L${f(o.px - 2 - k * 17)} ${f(9 - lift)}`);
                o.mans.draw(t, dt, Pal);
                for (const l of o.lights) l.draw(t, dt, wind, Pal);
                const w = [];
                for (let i = 0; i < 6; i++) { const q = i / 6; w.push(lens(u + o.dir * (50 - i * 20) + Math.sin(t * 2 + i) * 1.4, o.depth + 7 + (i % 2) * 2.6, 11 - q * 4 + 2 * Math.sin(t * 1.6 + i * 2), 0.9)); }
                o.wake.setAttribute('d', w.join(''));
            }
            for (const r of riders) r.draw(t, dt, Pal);
        }
    };
}
