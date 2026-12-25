// 江戸前 Edomae — the vistas of the older places: 縄文, 平安, 平泉, 戦国, 天守, 月の都, 遠野, 桜の森.
// Not a record of how anywhere looked: each is that place as its own people might boast of it.
import { SP, P, M, F, G, rect, oval, el, f, lerp, hills, ridge, peak, wood, conifers, cloud, windows, furrows, grasses, gear, lotus, roof, hall, pagoda, keep } from './scenery.js';
import { plume, falls, flyer, fall, petal, fan, glints, motes, wrap } from './drift.js';

const C3 = (...h) => h.map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)));

/** A pit house: thatch to the ground, a dark mouth, light inside. */
function pit(g, x, w, h) {
    M(g, `M${f(x - w / 2)} 2 Q${f(x - w * 0.2)} ${f(-h * 0.62)} ${f(x - 2)} ${f(-h)} L${f(x + 2)} ${f(-h)} Q${f(x + w * 0.2)} ${f(-h * 0.62)} ${f(x + w / 2)} 2Z`, 'straw', SP * 0.6);
    M(g, `M${f(x - w * 0.12)} 2 Q${f(x - w * 0.1)} ${f(-h * 0.34)} ${f(x)} ${f(-h * 0.36)} Q${f(x + w * 0.1)} ${f(-h * 0.34)} ${f(x + w * 0.12)} 2Z`, 'lit', SP * 0.5);
    const d = []; for (let i = -4; i <= 4; i++) if (Math.abs(i) > 1) d.push(`M${f(x + i * w * 0.1)} 0 Q${f(x + i * w * 0.05)} ${f(-h * 0.5)} ${f(x + i * 0.5)} ${f(-h * 0.92)}`);
    P(g, d.join(' ') + ` M${f(x - 5)} ${f(-h - 4)} L${f(x + 3)} ${f(-h + 3)} M${f(x + 5)} ${f(-h - 4)} L${f(x - 3)} ${f(-h + 3)}`, SP * 0.42);
}
/** A giant tree: buttressed trunk, a canopy in lobes; people have built in it. */
function giant(g, h, rnd, { homes = true, mat = 'leaf', matD = 'leafD' } = {}) {
    const w = h * 0.1;
    M(g, `M${f(-w * 2.3)} 4 Q${f(-w * 0.9)} ${f(-h * 0.1)} ${f(-w * 0.8)} ${f(-h * 0.34)} Q${f(-w * 0.8)} ${f(-h * 0.5)} ${f(-w * 2.4)} ${f(-h * 0.66)} L${f(-w * 1.8)} ${f(-h * 0.68)} Q${f(-w * 0.3)} ${f(-h * 0.56)} 0 ${f(-h * 0.5)} Q${f(w * 0.4)} ${f(-h * 0.58)} ${f(w * 2)} ${f(-h * 0.7)} L${f(w * 2.5)} ${f(-h * 0.66)} Q${f(w * 0.9)} ${f(-h * 0.48)} ${f(w * 0.8)} ${f(-h * 0.32)} Q${f(w)} ${f(-h * 0.1)} ${f(w * 2.5)} 4Z`, 'woodD', SP * 0.7);
    P(g, [-0.5, -0.1, 0.3, 0.6].map(u => `M${f(u * w * 1.8)} 0 Q${f(u * w * 0.9)} ${f(-h * 0.2)} ${f(u * w * 0.8)} ${f(-h * (0.36 + 0.06 * rnd()))}`).join(' '), SP * 0.4);
    const lobes = [[-h * 0.3, -h * 0.68, h * 0.24], [h * 0.31, -h * 0.7, h * 0.23], [-h * 0.12, -h * 0.86, h * 0.25], [h * 0.14, -h * 0.88, h * 0.23], [0, -h * 0.7, h * 0.22]];
    for (const [cx, cy, r] of lobes) { let d = ''; const n = 11; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = r * (0.94 + 0.1 * Math.sin(i * 2.3 + cx)), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * 0.66; d += i ? ` A${f(r * 0.3)} ${f(r * 0.28)} 0 0 1 ${f(x)} ${f(y)}` : `M${f(x)} ${f(y)}`; } M(g, d + 'Z', mat, SP * 0.6); F(g, `M${f(cx - r * 0.8)} ${f(cy + r * 0.2)} Q${f(cx)} ${f(cy + r * 0.02)} ${f(cx + r * 0.82)} ${f(cy + r * 0.16)} Q${f(cx + r * 0.4)} ${f(cy + r * 0.62)} ${f(cx)} ${f(cy + r * 0.62)} Q${f(cx - r * 0.5)} ${f(cy + r * 0.6)} ${f(cx - r * 0.8)} ${f(cy + r * 0.2)}Z`, matD); P(g, Array.from({ length: 6 }, () => `M${f(cx + (rnd() - 0.5) * r * 1.4)} ${f(cy + (rnd() - 0.6) * r * 0.8)} q2 -2.4 4.6 0`).join(' '), SP * 0.4); }
    if (homes) for (const [u, v, s] of [[-1.5, 0.46, 1], [1.2, 0.36, 1.1], [0.1, 0.56, 0.8]]) { const x = u * w, y = -h * v, k = s * h * 0.05; M(g, rect(x - k * 1.6, y - 1.2, x + k * 1.6, y + 1), 'wood', SP * 0.4); M(g, `M${f(x - k)} ${f(y - 1)} L${f(x - k)} ${f(y - k * 1.1)} L${f(x + k)} ${f(y - k * 1.1)} L${f(x + k)} ${f(y - 1)}Z`, 'lit', SP * 0.4); M(g, `M${f(x - k * 1.5)} ${f(y - k)} Q${f(x)} ${f(y - k * 2.6)} ${f(x + k * 1.5)} ${f(y - k)}Z`, 'straw', SP * 0.45); }
}
/** A broad cherry in flower, its boughs showing through. */
function cherry(g, h, rnd, { weep = false, mat = 'sakura', matD = 'sakuraD' } = {}) {
    const w = h * 0.05;
    P(g, `M${f(w)} ${f(-h * 0.3)} Q${f(h * 0.1)} ${f(-h * 0.5)} ${f(h * 0.32)} ${f(-h * 0.62)} M0 ${f(-h * 0.36)} Q${f(-h * 0.08)} ${f(-h * 0.56)} ${f(-h * 0.34)} ${f(-h * 0.6)}`, SP * 2.2);
    M(g, `M${f(-w * 1.5)} 3 Q${f(-w * 0.4)} ${f(-h * 0.12)} ${f(-w)} ${f(-h * 0.3)} Q${f(-w * 1.4)} ${f(-h * 0.45)} ${f(-w * 0.4)} ${f(-h * 0.62)} L${f(w * 0.6)} ${f(-h * 0.62)} Q${f(w * 0.2)} ${f(-h * 0.46)} ${f(w)} ${f(-h * 0.3)} Q${f(w * 1.1)} ${f(-h * 0.12)} ${f(w * 1.7)} 3Z`, 'woodD', SP * 0.6);
    const lob = [[-h * 0.34, -h * 0.64, h * 0.2], [h * 0.34, -h * 0.66, h * 0.2], [-h * 0.16, -h * 0.8, h * 0.21], [h * 0.16, -h * 0.82, h * 0.21], [0, -h * 0.68, h * 0.22]], tk = [], sh = [];
    for (const [cx, cy, r] of lob) { let d = ''; const n = 13; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = r * (0.93 + 0.1 * Math.sin(i * 1.9 + cy)); const x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * 0.72; d += i ? ` A${f(r * 0.26)} ${f(r * 0.24)} 0 0 1 ${f(x)} ${f(y)}` : `M${f(x)} ${f(y)}`; } M(g, d + 'Z', mat, SP * 0.45); for (let i = 0; i < 5; i++) { const x = cx + (rnd() - 0.5) * r * 1.5, y = cy + (rnd() - 0.4) * r; sh.push(oval(x, y, r * (0.1 + rnd() * 0.14), r * 0.09)); tk.push(`M${f(x)} ${f(y)} l1.6 -1.6 m-1.6 1.6 l1.7 1`); } }
    F(g, sh.join(' '), matD); P(g, tk.join(' '), SP * 0.35);
    if (weep) { const d = [], b = []; for (let x = -h * 0.52; x < h * 0.53; x += h * 0.032) { const y0 = -h * (0.56 + 0.1 * Math.cos(x / h * 3)), l = h * (0.26 + 0.24 * rnd()), s = (rnd() - 0.5) * 5; d.push(`M${f(x)} ${f(y0)} Q${f(x + s)} ${f(y0 + l * 0.5)} ${f(x + s * 0.4)} ${f(y0 + l)}`); for (let k = 0.15; k < 1; k += 0.13) b.push(oval(x + s * k, y0 + l * k, 1.7 - k * 0.5, 1.5)); } P(g, d.join(' '), SP * 0.4); M(g, b.join(' '), mat, SP * 0.22); }
}
const boatHull = (w, h) => `M${f(-w / 2)} ${f(-h)} Q${f(-w * 0.42)} ${f(h * 0.4)} ${f(-w * 0.2)} ${f(h * 0.5)} L${f(w * 0.24)} ${f(h * 0.5)} Q${f(w * 0.46)} ${f(h * 0.2)} ${f(w / 2)} ${f(-h * 1.5)} Q${f(w * 0.2)} ${f(-h * 0.5)} ${f(-w / 2)} ${f(-h)}Z`;

export const SCENES_OLD = {
    // ------------------------------------------------------------ 縄文: the great forest and its tree-cities
    jomon: {
        day: C3('#7fb0a4', '#cfe0c4', '#f6e6bd'), night: C3('#0c1f2c', '#17353c', '#2c4a44'),
        build(v) {
            const { rnd } = v, far = v.layer(0.12, 0.8, 0.62, -34), fg = far.at(0);
            peak(fg, 150, 420, 190, 'yama', { snow: 0.5, rnd, skew: -10 });
            const rim = M(fg, 'M124 -186 Q134 -193 148 -190 Q160 -194 170 -186 Q150 -181 124 -186Z', 'beni', SP * 0.5);
            const fire = v.toy(rim, '煙を吐く山', n => n > 2 ? '三度つつくと、山は少し得意になる。' : 'ぽん、と丸い煙がひとつ増えた。', { fall: 0.22 }); rim.setAttribute('stroke-width', 3);
            plume(v, fg, 147, -190, { n: 7, rise: 74, w: 15, lean: 34, period: 13, k: () => 0.4 + fire.v * 0.9 });
            ridge(fg, -760, 760, hills(rnd, 26, 64, 120), 'yamaD', { folds: 26, rnd });
            v.mist(-70, [[0.1, 230, 10, 1.4], [0.5, 280, 11, 1.4], [0.8, 180, 8, 1.4]], 0.85);

            const mid = v.layer(0.34, 0.86, 0.36, -20);
            mid.row((q, i) => { const w = 90 + rnd() * 60; wood(q, 0, w, 74 + rnd() * 34, rnd, i % 4 === 2 ? 'aki' : i % 3 ? 'leaf' : 'pine', { matD: i % 4 === 2 ? 'beni' : 'leafD', bump: 13 }); return w - 16; });
            mid.set([-0.92, 1.34], q => giant(q, 212, rnd));
            mid.set([-0.36, 0.86], q => { // a cliff with a fall
                M(q, 'M-40 6 L-34 -92 Q-22 -112 -4 -108 L14 -110 Q34 -112 40 -88 L48 6Z', 'stone', SP * 0.6); M(q, 'M-40 -84 Q-30 -112 -4 -110 L14 -112 Q36 -114 46 -84 Q30 -96 14 -98 Q-20 -98 -40 -84Z', 'moss', SP * 0.5);
                P(q, 'M-26 -78 l4 24 l-5 22 M30 -76 l-3 20 l6 26 M-20 -40 l3 26', SP * 0.45); falls(v, q, 4, -104, 17, 104);
            });
            // the great pillars, taller than the trees, with a beacon on top
            mid.set([-0.02], q => {
                for (const s of [-1, 0, 1]) M(q, rect(s * 26 - 5, -186, s * 26 + 5, 4), 'wood', SP * 0.7);
                const d = []; for (const y of [-52, -98, -146]) d.push(rect(-46, y - 5, 46, y)); M(q, d.join(' '), 'woodD', SP * 0.6);
                P(q, 'M-26 -52 L0 -98 L26 -52 M-26 -98 L0 -146 L26 -98 M-30 -60 q4 4 9 0 M22 -60 q4 4 9 0 M-30 -106 q4 4 9 0 M22 -106 q4 4 9 0', SP * 0.5);
                M(q, 'M-36 -186 Q-14 -214 0 -218 Q14 -214 36 -186Z', 'straw', SP * 0.7); M(q, oval(0, -194, 5, 4), 'lit', SP * 0.4);
                for (const [x, y] of [[-34, -58], [30, -104], [-30, -152]]) pit(G(q, { transform: `translate(${x} ${y})` }), 0, 15, 14);
            });
            mid.light(0, -168, 60); mid.light(-0.92 * v.half * 0.34, -80, 40);
            v.mist(-40, [[0.2, 170, 8, 2], [0.7, 220, 9, 2]], 0.6);

            const near = v.layer(0.7, 0.95, 0.14, 4);
            near.row((q, i) => { const w = 60 + rnd() * 40; if (i % 5 === 3) { pit(q, 24, 46, 42); return 50; } wood(q, 0, w, 46 + rnd() * 22, rnd, ['moss', 'leaf', 'aki', 'leaf', 'pine'][i % 5], { bump: 10 }); return w - 14; });
            near.row(q => { grasses(q, 0, 60, 16, rnd, { gap: 3.4 }); return 58; }, 0);
            const hawk = flyer(v, 0.25, g => { M(g, 'M-1 0 Q-12 -7 -25 -3 Q-14 -1 -6 4 L-1 3 L2 9 L6 3 Q14 0 25 -4 Q12 -8 3 -1Z', 'woodD', SP * 0.5); return []; }, { period: 70, y: 0.12, wave: 10, tilt: 9 });
            const cry = v.toy(hawk.g, '空の見張り', 'ぴいひょろ。輪がひとまわり大きくなった。'); v.anim(() => { if (cry.since < 0.05) hawk.boost = 1; });
            motes(v, 0, 16, { y0: 90 });
        }
    },

    // ------------------------------------------------------------ 平安: the capital that reads the stars
    heian: {
        day: C3('#8fb8cf', '#dfe6dc', '#fbe3c4'), night: C3('#0b1030', '#1c2252', '#3b3568'),
        build(v) {
            const { rnd } = v, far = v.layer(0.12, 0.8, 0.6, -34), fg = far.at(0);
            ridge(fg, -780, 780, hills(rnd, 24, 82, 150), 'yama', { folds: 18, rnd });
            ridge(fg, -780, 780, hills(rnd, 14, 48, 80), 'yamaD', { folds: 20, rnd });
            v.mist(-84, [[0.05, 260, 11, 1.2], [0.42, 220, 9, 1.2], [0.78, 260, 11, 1.2]], 0.9);
            // 渾天儀: rings as tall as a hill, still turning
            const mid0 = v.layer(0.2, 0.9, 0.46, -30), sph = mid0.at(96);
            hall(sph, -58, 116, 62, { mat: 'teal', dark: 'copper', bay: 12 });
            const ball = G(sph, { transform: 'translate(0 -128)' });
            M(ball, 'M-30 60 L-20 40 Q0 56 20 40 L30 60Z', 'goldD', SP * 0.6);
            const hit = M(ball, oval(0, 0, 58, 58), 'glass', SP * 0.4); hit.setAttribute('fill-opacity', '0.28');
            const rings = [0, 1, 2, 3].map(i => el('ellipse', { rx: 56, ry: 20, fill: 'none', 'stroke-width': i ? 3.4 : 5, style: `stroke:var(--m-${i % 2 ? 'gold' : 'goldD'})` }, ball));
            const rim = [0, 1, 2, 3].map(() => el('ellipse', { rx: 57.8, ry: 21.6, fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.4 }, ball));
            M(ball, oval(0, 0, 9, 9), 'neonY', SP * 0.5);
            const spin = v.toy(hit, '渾天儀', '星の輪がまわり、今夜の空がひとめぐり先に進んだ。', { fall: 0.25 }); let turn = 0;
            v.anim(({ dt }) => { turn += dt * (0.16 + spin.v * 2.6); for (let i = 0; i < 4; i++) { const a = turn * (i % 2 ? -1 : 1) + i * 0.8, ry = Math.abs(Math.cos(a)) * 54 + 2, rot = i * 41 + 12; for (const [n, k] of [[rings[i], 0], [rim[i], 1.8]]) { n.setAttribute('ry', f(ry + k)); n.setAttribute('transform', `rotate(${rot})`); } } });
            mid0.light(96, -115, 80, 'e-coolglow', 0.55);
            mid0.set([-0.9], q => pagoda(q, 0, 2.1, { tiers: 5 })); mid0.light(-0.9 * v.half * 0.2, -80, 54);

            const mid = v.layer(0.36, 0.8, 0.34, -20);
            mid.row((q, i) => {
                const k = i % 6;
                if (k === 0) { hall(q, 0, 178, 104, { tiers: 2, mat: 'tile', finial: 'gold', bay: 13 }); return 188; }
                if (k === 3) { hall(q, 0, 126, 72, { mat: 'teal', dark: 'copper' }); return 134; }
                if (k === 4) { pagoda(q, 24, 1.3, { tiers: 3 }); return 46; }
                wood(q, 0, 58, 66 + rnd() * 16, rnd, k === 1 ? 'pine' : k === 2 ? 'sakura' : 'leaf', { matD: k === 2 ? 'sakuraD' : 'leafD' }); return 50;
            });
            v.mist(-46, [[0.12, 200, 8, 2], [0.6, 240, 9, 2]], 0.75);

            // the pond, the vermilion bridge, a boat with a dragon's head
            const near = v.layer(0.68, 0.95, 0.12, 3);
            near.row((q, i) => {
                const k = i % 5;
                if (k === 1) { F(q, rect(-6, -13, 176, 6), 'water'); P(q, 'M-6 -13 Q80 -14.4 176 -13', SP * 0.6); glints(v, q, 0, 168, -10, -2, { n: 7 }); M(q, 'M18 -12 Q78 -58 138 -12 L128 -12 Q78 -46 28 -12Z', 'shu', SP * 0.6); const p = []; for (let j = 0; j <= 8; j++) { const u = j / 8, x = lerp(22, 134, u), y = -12 - Math.sin(Math.PI * u) * 24; p.push(rect(x - 0.9, y - 9, x + 0.9, y)); } M(q, p.join(' '), 'shu', SP * 0.35); P(q, 'M22 -20 Q78 -66 134 -20 M22 -16 Q78 -61 134 -16', SP * 0.7); M(q, [lotus(8, -7, 1.1), lotus(152, -5, 1.2), lotus(166, -9, 0.9)].join(' '), 'sakura', SP * 0.4); return 170; }
                if (k === 3) { hall(q, 0, 118, 62, { mat: 'tile', bay: 10 }); return 122; }
                const w = 54 + rnd() * 26; wood(q, 0, w, 48 + rnd() * 18, rnd, ['pine', 'aki', 'sakura', 'leaf'][(i >> 1) % 4], { matD: ['leafD', 'beni', 'sakuraD', 'leafD'][(i >> 1) % 4], bump: 9 }); return w - 10;
            });
            fall(v, 0.1, ['sakura', 'sakuraD'], 16, petal, { speed: 13 });
            // paper cranes that carry the hour across the capital
            const cr = flyer(v, 0.18, g => { M(g, 'M-3 2 L-20 -9 L-8 5 L-13 11 L3 6 L20 1 L15 -4 L5 1 L4 -15Z', 'snow', SP * 0.6); P(g, 'M-3 2 L4 6 M5 1 L-3 2 M4 -15 L-1 3', SP * 0.4); return []; }, { period: 58, y: 0.2, wave: 8, tilt: 6 });
            const q = v.toy(cr.g, '刻を運ぶ折鶴', 'ひらり。翼の裏に、小さく今の刻が書いてある。'); v.anim(() => { if (q.since < 0.05) cr.boost = 1; });
            motes(v, 0, 10, { y0: 70, id: 'e-blueglow', r: 6 });
        }
    },

    // ------------------------------------------------------------ 平泉: the golden country
    hiraizumi: {
        day: C3('#9cc0c2', '#f3e2b0', '#ffd58f'), night: C3('#151434', '#3a2c4c', '#6d4a3e'),
        build(v) {
            const { rnd } = v, far = v.layer(0.12, 0.8, 0.52, -34), fg = far.at(0);
            peak(fg, -140, 360, 158, 'gold', { rnd, skew: 14 }); ridge(fg, -780, 780, hills(rnd, 22, 70, 130), 'goldD', { folds: 24, rnd });
            v.mist(-84, [[0.08, 240, 10, 1.2], [0.5, 260, 11, 1.2], [0.85, 190, 9, 1.2]], 0.8);
            const m0 = v.layer(0.22, 0.95, 0.36, -28), gh = m0.at(60);
            hall(gh, -104, 208, 176, { tiers: 3, mat: 'gold', dark: 'goldD', wall: 'gold', post: 'shu', finial: 'gold', bay: 15 });
            const bird = G(gh, { transform: 'translate(0 -168)' });
            const b1 = M(bird, 'M-3 0 Q-10 -9 -4 -16 Q-1 -22 5 -21 L10 -19 L5 -17 Q8 -9 4 0Z', 'gold', SP * 0.6), wingL = M(bird, 'M-2 -11 Q-16 -26 -30 -22 Q-20 -18 -22 -13 Q-14 -14 -16 -8 Q-8 -8 -2 -4Z', 'gold', SP * 0.5), wingR = M(bird, 'M4 -11 Q16 -26 30 -22 Q20 -18 22 -13 Q14 -14 16 -8 Q8 -8 4 -4Z', 'gold', SP * 0.5);
            const flap = v.toy(b1, '棟の鳳凰', '金の羽がひらいて、谷じゅうに朝が二度きた。', { fall: 0.3 }); b1.setAttribute('stroke-width', 2);
            v.anim(({ t }) => { const a = Math.sin(t * 0.8) * 5 + flap.v * Math.sin(flap.since * 14) * 34; wingL.setAttribute('transform', `rotate(${f(a)} -2 -8)`); wingR.setAttribute('transform', `rotate(${f(-a)} 4 -8)`); });
            m0.light(60, -90, 120, 'e-warmglow', 0.8); m0.set([-0.95, 0.98], q => pagoda(q, 0, 2, { tiers: 5, mat: 'gold', dark: 'goldD', wall: 'cream' }));

            // the river the light-sail ships use, running behind the town
            const riv = v.layer(0.4, 1, 0.26, -15), rg = riv.at(-riv.half); F(rg, rect(0, -20, riv.half * 2 + 60, 26), 'water'); P(rg, `M0 -20 L${f(riv.half * 2 + 60)} -20`, SP * 0.5); glints(v, rg, 0, riv.half * 2, -16, 2, { n: 30, w: 16, mat: 'neonY' });
            riv.row((q, i) => { const w = 70 + rnd() * 60; wood(q, 0, w, 44 + rnd() * 20, rnd, i % 3 ? 'aki' : 'gold', { matD: i % 3 ? 'beni' : 'goldD', bump: 11 }); return w + (i % 3 === 1 ? 120 : -12); }, 4, -19);
            const ship = i => { const q = el('g', {}, riv.g), s = G(q); M(s, 'M-2 -8 Q-30 -34 -4 -78 L0 -78 L0 -8Z M4 -8 Q30 -28 6 -62 L2 -62 L2 -8Z', 'neonY', SP * 0.6); P(s, 'M-6 -20 L-1 -20 M-14 -34 L-1 -36 M-13 -50 L-1 -52 M-8 -64 L-1 -65 M4 -22 L14 -20 M4 -38 L16 -36 M0 -84 L0 -8', SP * 0.45); M(s, boatHull(56, 7), 'wood', SP * 0.7); const tap = v.toy(q, '光の帆船', '帆が夕日を吸って、ふくらんだ。', { id: 'ship', fall: 0.25 }); return [q, s, tap, i]; };
            const ships = [0, 1, 2].map(ship), lights = ships.map(() => riv.light(0, 0, 40, 'e-warmglow', 0.7)); let sail = 0;
            v.anim(({ t, dt }) => { sail += dt * 7; const L = riv.half * 2; ships.forEach(([q, s, tap, i]) => { const x = wrap(sail * (1 + i * 0.12) + i * L / 3 + tap.n * 26 * (1 - tap.v), L) - riv.half; q.setAttribute('transform', `translate(${f(x)} -2)`); s.setAttribute('transform', `rotate(${f(Math.sin(t * 0.9 + i) * 2.4)}) scale(${f(1 + tap.v * 0.16)} 1)`); lights[i].setAttribute('cx', f(x)); lights[i].setAttribute('cy', '-40'); }); });
            v.mist(-34, [[0.3, 200, 8, 2], [0.8, 160, 7, 2]], 0.5);

            const near = v.layer(0.72, 0.95, 0.1, 4);
            near.row((q, i) => { const k = i % 6; if (k === 2) { hall(q, 0, 92, 58, { mat: 'gold', dark: 'goldD', wall: 'cream' }); return 98; } if (k === 4) { F(q, rect(-4, -9, 92, 6), 'water'); P(q, 'M-4 -9 L92 -9', SP * 0.6); M(q, [0, 1, 2, 3, 4].map(j => lotus(8 + j * 18, -6 - (j % 2) * 4, 1.3)).join(' '), j2(i), SP * 0.45); M(q, [0, 1, 2, 3].map(j => oval(16 + j * 19, -3, 8, 2.4)).join(' '), 'leaf', SP * 0.4); return 92; } const w = 58 + rnd() * 34; wood(q, 0, w, 52 + rnd() * 24, rnd, k % 2 ? 'gold' : 'aki', { matD: k % 2 ? 'goldD' : 'beni' }); return w - 12; });
            fall(v, 0.05, ['gold', 'goldD'], 20, fan, { speed: 12 });
        }
    },

    // ------------------------------------------------------------ 戦国: the port of screws and clockwork
    sengoku: {
        day: C3('#7fa9b8', '#dcdcc6', '#f8d3a4'), night: C3('#10162c', '#2a2844', '#6a3a34'),
        build(v) {
            const { rnd } = v, far = v.layer(0.12, 0.8, 0.58, -34), fg = far.at(0);
            ridge(fg, -780, 780, hills(rnd, 34, 74, 110), 'yama', { folds: 24, rnd });
            F(fg, rect(-780, -30, 780, 30), 'water'); P(fg, 'M-780 -30 L780 -30', SP * 0.5); glints(v, fg, -700, 700, -26, -4, { n: 24, w: 18, speed: 2 });
            v.mist(-76, [[0.1, 230, 10, 1.2], [0.55, 270, 11, 1.2], [0.86, 180, 8, 1.2]], 0.85);
            // the clockwork castle: its wheels are on the outside
            const m0 = v.layer(0.24, 1, 0.34, -26), kg = m0.at(-80), wheels = [];
            for (const [x, y, r, n, mat, sp] of /** @type {[number, number, number, number, string, number][]} */ ([[-62, -58, 42, 18, 'copper', 1], [2, -132, 24, 12, 'gold', -1.75], [64, -74, 34, 15, 'gold', -1.24], [104, -30, 24, 11, 'copper', 1.75]])) { const q = G(kg, { transform: `translate(${x} ${y})` }), w = G(q); gear(w, r, n, mat); wheels.push([w, sp]); }
            keep(kg, 0, 96, { tiers: 4, foot: 34, gold: 'gold' });
            const dial = G(kg, { transform: 'translate(0 -47)' }); M(dial, oval(0, 0, 13, 13), 'cream', SP * 0.7); P(dial, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return `M${f(Math.cos(a) * 10)} ${f(Math.sin(a) * 10)} L${f(Math.cos(a) * 12)} ${f(Math.sin(a) * 12)}`; }).join(' '), SP * 0.5); const hand = P(dial, '', SP * 0.9);
            const wind = v.toy(dial, 'ぜんまい天守', n => `きりきり。${n}回巻いたぶん、城が少し早口になった。`, { fall: 0.14 }); let ang = 0;
            v.anim(({ dt }) => { ang += dt * (0.22 + wind.v * 2.4); for (const [w, s] of wheels) w.setAttribute('transform', `rotate(${f(ang * s * 57.3)})`); const a = ang * 0.7, b = ang * 0.1; hand.setAttribute('d', `M0 0 L${f(Math.sin(a) * 9)} ${f(-Math.cos(a) * 9)} M0 0 L${f(Math.sin(b) * 6)} ${f(-Math.cos(b) * 6)}`); });
            m0.light(-80, -90, 90);

            // great ships at the quay: three masts, striped sails, a lantern astern
            const sea = v.layer(0.36, 1, 0.26, -14), sg = sea.at(-sea.half); F(sg, rect(0, -16, sea.half * 2 + 60, 24), 'waterD'); P(sg, `M0 -16 L${f(sea.half * 2 + 60)} -16`, SP * 0.5); glints(v, sg, 0, sea.half * 2, -13, 3, { n: 28, w: 15 });
            const nao = (x, s, stripe, i) => { const q = el('g', {}, sea.g), b = G(q); P(b, 'M-26 -16 L-28 -98 M2 -14 L2 -116 M30 -18 L32 -88 M-28 -98 L-46 -20 M2 -116 L30 -30 M32 -88 L52 -24', SP * 0.7); for (const [mx, y, w, h] of [[-28, -88, 26, 38], [2, -106, 34, 46], [32, -80, 24, 34]]) { M(b, `M${mx - w / 2} ${y} L${mx + w / 2} ${y} Q${mx + w * 0.78} ${y + h / 2} ${mx + w / 2} ${y + h} L${mx - w / 2} ${y + h} Q${mx - w * 0.24} ${y + h / 2} ${mx - w / 2} ${y}Z`, 'cream', SP * 0.6); F(b, `M${mx - w / 2 + 2} ${y + h * 0.3} L${mx + w * 0.6} ${y + h * 0.3} L${mx + w * 0.64} ${y + h * 0.56} L${mx - w * 0.3} ${y + h * 0.56}Z`, stripe); } M(b, 'M-58 -34 L-50 -36 L-44 -18 Q0 -10 36 -18 L44 -40 L58 -44 Q56 -8 34 8 L-34 8 Q-52 -4 -58 -34Z', 'wood', SP * 0.8); M(b, [-30, -14, 2, 18].map(k => rect(k, -8, k + 5, -3)).join(' '), 'lit', SP * 0.4); P(b, 'M-50 -14 Q0 -4 48 -18 M-46 -4 Q0 4 44 -8', SP * 0.45); M(b, 'M2 -116 L2 -126 L20 -122 L2 -116Z', stripe, SP * 0.4); const tap = v.toy(b, '南蛮船', 'ぎいっ、と船が会釈した。積荷は胡椒と、時計のねじ。', { id: 'nao' }); v.anim(({ t }) => q.setAttribute('transform', `translate(${f(x)} ${f(-6 + Math.sin(t * 0.7 + i) * 1.6)}) rotate(${f(Math.sin(t * 0.6 + i * 2) * 1.6 + tap.v * Math.sin(tap.since * 6) * 7)}) scale(${s})`)); };
            nao(-250, 1.05, 'shu', 0); nao(70, 1.25, 'ai', 1); nao(330, 1, 'gold', 2);
            for (const u of [-250, 70, 330]) sea.light(u, -20, 34);
            v.mist(-30, [[0.35, 180, 7, 2], [0.75, 210, 8, 2]], 0.6);

            const near = v.layer(0.7, 0.95, 0.12, 4);
            near.row((q, i) => {
                const k = i % 6, w = 66 + rnd() * 24;
                if (k === 1) { M(q, `M10 2 L16 -70 L34 -70 L40 2Z`, 'brick', SP * 0.7); P(q, 'M12 -20 L38 -20 M14 -44 L36 -44', SP * 0.4); M(q, 'M18 2 L18 -14 Q25 -24 32 -14 L32 2Z', 'lit', SP * 0.5); plume(v, q, 25, -72, { rise: 60, w: 8, mat: 'stone' }); return 48; }
                if (k === 3) { const c = G(q); M(c, rect(-3, -74, 3, 2), 'wood', SP * 0.6); const j = G(c, { transform: 'translate(0 -72)' }); M(j, 'M-22 -3 L46 -16 L47 -12 L-22 3Z', 'wood', SP * 0.6); const gg = G(j); gear(gg, 12, 10, 'copper'); const rope = P(j, '', SP * 0.5), box = M(j, '', 'woodD', SP * 0.5); v.anim(({ t }) => { const l = 26 + Math.sin(t * 0.35 + i) * 16; gg.setAttribute('transform', `rotate(${f(l * 9)})`); rope.setAttribute('d', `M44 -14 L44 ${f(l)}`); box.setAttribute('d', rect(37, l, 51, l + 11)); }); return 62; }
                if (k === 4) { wood(q, 0, 50, 58, rnd, 'pine'); return 44; }
                M(q, rect(0, -36, w, 2), k % 2 ? 'plaster' : 'wood', SP * 0.6); windows(q, 5, -30, w - 5, -14, 4, 1, rnd, {}); roof(q, -6, w + 6, -34, -56 - rnd() * 8, {}); return w + 4;
            });
        }
    },

    // ------------------------------------------------------------ 天守の異界: keeps above a sea of cloud
    tenshu: {
        day: C3('#6f9ed0', '#cfdcee', '#fde7e2'), night: C3('#0e0d30', '#2a2056', '#5a3f78'),
        build(v) {
            const { rnd } = v, far = v.layer(0.1, 0.8, 0.58, -30), fg = far.at(0);
            for (const [x, h, w] of [[-330, 96, 110], [-150, 150, 130], [120, 120, 120], [330, 170, 150]]) peak(fg, x, w * 1.7, h, 'yama', { rnd, snow: 0.55 });
            for (const [x, s, y] of [[-250, 0.72, -84], [30, 0.86, -104], [240, 0.66, -76]]) keep(G(fg, { transform: `translate(${x} ${y}) scale(${s})` }), 0, 70, { tiers: 4, skirt: 'plaster', foot: 16 });
            for (let i = 0; i < 9; i++) cloud(fg, -700 + i * 160 + rnd() * 30, -52 + rnd() * 16, 200, rnd, { tall: 0.22 });
            v.mist(-92, [[0.05, 280, 12, 2], [0.45, 240, 10, 2], [0.8, 260, 11, 2]], 0.85);
            // the main keep, with a stair of light between two towers
            const m0 = v.layer(0.24, 1, 0.3, -30), kg = m0.at(70);
            keep(kg, 0, 118, { tiers: 5, foot: 36 }); keep(G(kg, { transform: 'translate(-132 6)' }), 0, 62, { tiers: 3, foot: 26 }); keep(G(kg, { transform: 'translate(128 8)' }), 0, 56, { tiers: 3, foot: 24 });
            M(kg, 'M-104 -34 Q-80 -52 -56 -40 L-56 -35 Q-80 -46 -104 -29Z M58 -40 Q82 -52 102 -32 L102 -27 Q82 -46 58 -35Z', 'shu', SP * 0.6);
            const top = M(kg, oval(0, -150, 7, 5), 'lit', SP * 0.6), lamp = v.toy(top, '第五重の灯', 'だれかが窓の内から、同じ数だけ灯を瞬かせた。', { fall: 0.3 }), lg = m0.light(70, -150, 60, 'e-warmglow', 0.8);
            v.anim(() => lg.setAttribute('r', f(60 + lamp.v * 60 * Math.abs(Math.sin(lamp.since * 7)))));
            m0.light(70, -80, 100, 'e-warmglow', 0.55);
            // the lion's head that came up out of the clouds to look
            const lion = G(m0.at(-236), {}), ln = G(lion); M(ln, 'M-30 4 Q-42 -28 -26 -44 Q-10 -58 10 -54 Q34 -50 38 -26 L42 -8 Q30 2 20 -2 L18 8 L-8 10Z', 'shu', SP * 0.8); M(ln, 'M-30 4 Q-50 -8 -46 -28 Q-52 -40 -36 -48 Q-34 -62 -18 -58 Q-6 -70 8 -58 Q-20 -46 -20 -20 Q-20 0 -8 10Z', 'gold', SP * 0.6); M(ln, `${oval(16, -34, 6, 7)}`, 'cream', SP * 0.6); const eye = F(ln, oval(18, -33, 2.6, 3), 'kuro'); M(ln, 'M6 -46 Q16 -52 28 -44 L26 -41 Q16 -47 8 -42Z', 'gold', SP * 0.5); const jaw = M(ln, 'M-6 -2 L38 -10 L36 4 Q16 16 -4 10Z', 'beni', SP * 0.7); M(ln, 'M4 -5 L8 1 L12 -6 L16 0 L20 -8 L24 -2 L28 -9Z', 'cream', SP * 0.4);
            const roar = v.toy(ln, '雲の獅子頭', n => n % 2 ? 'かっ、と歯を鳴らした。厄がひとつ逃げていった。' : 'まぶたを半分おろして、見なかったふりをしている。', { fall: 0.35 });
            v.anim(({ t }) => { ln.setAttribute('transform', `translate(0 ${f(8 + Math.sin(t * 0.4) * 5 - roar.v * 16)}) rotate(${f(Math.sin(t * 0.3) * 3)})`); jaw.setAttribute('transform', `rotate(${f(roar.v * Math.abs(Math.sin(roar.since * 11)) * 22)} -6 2)`); eye.setAttribute('transform', `translate(${f(Math.sin(t * 0.5) * 1.6)} 0)`); });

            const mid = v.layer(0.42, 1, 0.14, -12);
            const drift = []; for (let i = 0; i < 8; i++) { const q = el('g', {}, mid.g); cloud(q, 0, 0, 150 + rnd() * 90, rnd, { tall: 0.3 }); drift.push([q, i * 160 - mid.half, 2 + rnd() * 3, -4 + rnd() * 18]); }
            v.anim(({ t }) => { for (const [q, x, s, y] of drift) q.setAttribute('transform', `translate(${f(wrap(x + t * s + mid.half + 200, mid.half * 2 + 400) - mid.half - 200)} ${f(y)})`); });
            const near = v.layer(0.7, 0.95, 0.06, 4);
            near.row((q, i) => { const w = 110 + rnd() * 50; cloud(q, 0, 6, w, rnd, { tall: 0.34 + rnd() * 0.12 }); if (i % 3 === 1) { grasses(q, 20, w - 24, 44, rnd, { head: 'straw', gap: 4, lean: 9 }); M(q, Array.from({ length: 9 }, () => oval(24 + rnd() * (w - 50), -14 - rnd() * 24, 2, 1.8)).join(' '), 'lilac', SP * 0.35); } if (i % 4 === 2) wood(q, 30, 78, 58, rnd, 'pine'); return w - 34; });
            const crane = (at, y, s) => { const fl = flyer(v, 0.12, g => { const w = M(g, '', 'snow', SP * 0.5); M(g, 'M-16 1 Q0 -4 12 -1 Q22 -4 30 -9 L31 -7 Q22 1 10 3 Q-4 5 -16 1Z', 'snow', SP * 0.5); F(g, oval(30, -8.4, 1.8, 1.3), 'shu'); P(g, 'M-14 2 L-32 4 M-14 2.6 L-31 6', SP * 0.6); return w; }, { period: 64, at, y, scale: s, wave: 8 }); v.anim(({ t }) => { const a = Math.sin(t * 3 + at * 9) * 13; fl.parts.setAttribute('d', `M-6 -1 Q-6 ${f(-12 - a * 0.5)} -20 ${f(-14 - a)} Q-4 ${f(-16 - a * 0.7)} 8 -1Z`); }); return fl; };
            const c0 = crane(0, 0.16, 1); crane(0.03, 0.22, 0.8); crane(0.055, 0.13, 0.7);
            const cc = v.toy(c0.g, '雲上の鶴', '三羽が並びなおした。先頭は交代制らしい。'); v.anim(() => { if (cc.since < 0.05) c0.boost = 0.6; });
        }
    },

    // ------------------------------------------------------------ 月の都: the capital under the blue Earth
    tsuki: {
        noCloud: 1, day: C3('#5b5f9c', '#a9a7d3', '#e9dcec'), night: C3('#07081f', '#1a1a48', '#3f3a78'),
        build(v) {
            const { rnd } = v, sky = v.air(0.2);
            // the Earth, turning slowly
            const E = el('g', {}, sky); const halo = el('circle', { r: 62, class: 'm-glass', opacity: 0.3 }, E); const disc = el('circle', { r: 46, class: 'm-water', stroke: 'currentColor', 'stroke-width': SP * 0.7 }, E);
            const cid = 'e-earthclip'; el('circle', { r: 45.6 }, el('clipPath', { id: cid }, E)); const land = el('g', { 'clip-path': `url(#${cid})` }, E), lm = G(land);
            for (const o of [0, 184]) { F(lm, `M${o - 40} -20 q12 -16 30 -10 q14 -2 12 10 q-10 6 -14 18 q-6 14 -14 4 q-2 -12 -14 -22Z M${o + 12} -26 q22 -12 40 0 q14 12 4 22 q-16 -2 -18 14 q-10 14 -18 0 q4 -16 -8 -36Z M${o + 70} 10 q14 -8 22 2 q2 14 -12 14 q-12 -4 -10 -16Z M${o - 10} 28 q20 -4 34 6 q-14 12 -34 -6Z`, 'leaf'); F(lm, `M${o - 50} -4 q30 -10 60 0 q-26 6 -60 0Z M${o + 20} 14 q30 -8 60 2 q-30 6 -60 -2Z M${o + 60} -30 q20 -6 44 2 q-20 6 -44 -2Z`, 'snow'); }
            const et = v.toy(disc, '青い地球', n => ['あの青いところに、江戸も令和もみんな入っている。', 'くるり。いま夜のほうが、こちらに手を振った。'][n % 2], { fall: 0.2 }); let spin = 0;
            v.anim(({ dt, VW, GY, top, off }) => { spin += dt * (2 + et.v * 90); lm.setAttribute('transform', `translate(${f(-wrap(spin, 184))} 0)`); E.setAttribute('transform', `translate(${f(VW * 0.74 - off * 0.05)} ${f(Math.max(top + 54, GY - 196))}) rotate(-14)`); halo.setAttribute('r', f(62 + et.v * 14)); });

            const far = v.layer(0.12, 0.8, 0.5, -34), fg = far.at(0);
            ridge(fg, -780, 780, hills(rnd, 30, 58, 100), 'lilac', { rnd }); const cr = []; for (let i = 0; i < 18; i++) { const x = -700 + i * 80 + rnd() * 30, y = -14 - rnd() * 26, r = 8 + rnd() * 12; cr.push(`${oval(x, y, r, r * 0.34)} M${f(x - r)} ${f(y)} q${f(r)} ${f(r * 0.7)} ${f(r * 2)} 0`); } P(fg, cr.join(' '), SP * 0.45);
            const crystal = (g, x, h, mat) => { M(g, `M${f(x - h * 0.09)} 2 L${f(x - h * 0.11)} ${f(-h * 0.76)} L${f(x)} ${f(-h)} L${f(x + h * 0.1)} ${f(-h * 0.72)} L${f(x + h * 0.08)} 2Z`, mat, SP * 0.6); P(g, `M${f(x)} ${f(-h)} L${f(x - h * 0.02)} 0 M${f(x - h * 0.11)} ${f(-h * 0.76)} L${f(x - h * 0.02)} ${f(-h * 0.66)} L${f(x + h * 0.1)} ${f(-h * 0.72)}`, SP * 0.4); };
            for (let i = 0; i < 16; i++) crystal(fg, -640 + i * 86 + rnd() * 30, 70 + rnd() * 84, i % 3 ? 'glass' : 'lilac');
            v.mist(-80, [[0.2, 240, 9, 1], [0.7, 260, 10, 1]], 0.4);

            const mid = v.layer(0.3, 0.95, 0.28, -24);
            mid.row((q, i) => { const k = i % 4; if (k === 0) { hall(q, 0, 170, 150, { tiers: 3, mat: 'iron', dark: 'lilac', wall: 'snow', post: 'lilac', finial: 'glass', base: 'glass' }); return 176; } if (k === 2) { pagoda(q, 26, 1.9, { tiers: 5, mat: 'iron', dark: 'lilac', wall: 'snow', post: 'lilac', spire: 'glass' }); return 56; } for (let j = 0; j < 3; j++) crystal(q, 14 + j * 20, 56 + rnd() * 50, j % 2 ? 'lilac' : 'glass'); return 62; });
            for (let u = -mid.half; u < mid.half; u += 150) mid.light(u, -46, 46, 'e-coolglow', 0.5);
            // the rabbits at their mortar on the ridge
            const rb = mid.at(-46, 0), team = G(rb, { transform: 'translate(0 -4)' }); M(team, 'M-60 8 Q0 -14 62 8Z', 'snow', SP * 0.6); M(team, 'M-9 -2 L-7 -16 L9 -16 L11 -2Z', 'wood', SP * 0.7); M(team, oval(1, -16, 8, 2.4), 'snow', SP * 0.5);
            const rabbit = s => { const g = G(team); M(g, `M${s * 34} -2 Q${s * 38} -20 ${s * 28} -24 Q${s * 18} -24 ${s * 19} -10 Q${s * 18} -2 ${s * 22} -2Z`, 'snow', SP * 0.6); M(g, oval(s * 24, -28, 6, 5.4), 'snow', SP * 0.6); M(g, `M${s * 25} -32 Q${s * 24} -46 ${s * 29} -47 Q${s * 32} -42 ${s * 28} -31Z M${s * 28} -31 Q${s * 32} -43 ${s * 37} -41 Q${s * 36} -34 ${s * 30} -29Z`, 'snow', SP * 0.5); F(g, oval(s * 21, -29, 0.9, 1.1), 'beni'); return M(g, '', 'woodD', SP * 0.6); };
            const m1 = rabbit(-1), m2 = rabbit(1), pound = v.toy(team, '月うさぎ', n => `ぺったん。${n}臼めがつきあがった。`, { fall: 0.2 });
            const malletD = (s, a) => { const px = s * 22, py = -20, L = 26, x = px - s * Math.cos(a) * L, y = py - Math.sin(a) * L; return `M${f(px)} ${f(py - 1)} L${f(x)} ${f(y - 1)} L${f(x)} ${f(y + 1)} L${f(px)} ${f(py + 1)}Z M${f(x - 3)} ${f(y - 6)} L${f(x + 3)} ${f(y - 6)} L${f(x + 3)} ${f(y + 6)} L${f(x - 3)} ${f(y + 6)}Z`; };
            v.anim(({ t }) => { const r = t * (2.2 + (pound.v > 0 ? 3 : 0)), h = p => Math.pow(Math.max(0, Math.sin(p)), 0.7) * 1.3; m1.setAttribute('d', malletD(-1, h(r) - 0.06)); m2.setAttribute('d', malletD(1, h(r + 3.14) - 0.06)); });

            // wisteria in the near ground, and bamboo with a light in one joint
            const near = v.layer(0.7, 0.95, 0.08, 4), sway = [];
            near.row((q, i) => {
                if (i % 3 === 1) { const d = [], n = []; for (let j = 0; j < 6; j++) { const x = 6 + j * 9 + rnd() * 3, h = 84 + rnd() * 40; d.push(`M${f(x - 1.8)} 2 L${f(x - 1.4)} ${f(-h)} L${f(x + 1.4)} ${f(-h)} L${f(x + 1.8)} 2Z`); for (let y = 14; y < h; y += 14) n.push(`M${f(x - 2)} ${f(-y)} l4 0`); for (let y = h * 0.5; y < h; y += 11) n.push(`M${f(x)} ${f(-y)} q7 -3 12 2 M${f(x)} ${f(-y - 4)} q-7 -2 -11 3`); } M(q, d.join(' '), 'copper', SP * 0.5); P(q, n.join(' '), SP * 0.45); if (i % 2) M(q, rect(22.6, -44, 26.6, -31), 'neonY', SP * 0.5); return 60; }
                const w = 104; M(q, `${rect(4, -86, 8, 2)} ${rect(w - 8, -86, w - 4, 2)}`, 'wood', SP * 0.6); M(q, rect(-2, -91, w + 2, -86), 'wood', SP * 0.6); wood(q, 0, w, 30, rnd, 'leaf', { trunk: false, bump: 8 }); q.lastChild && 0;
                const vine = G(q, { transform: 'translate(0 -80)' }); wood(vine, -2, w + 2, 22, rnd, 'leaf', { trunk: false, bump: 8 });
                for (let j = 0; j < 9; j++) { const h = G(q, { transform: `translate(${f(6 + j * 11.4)} -86)` }), c = G(h), l = 30 + rnd() * 22, b = []; for (let y = 0; y < l; y += 3.6) { const r = 4.4 * (1 - y / l) + 1; b.push(oval(-r * 0.5, y + 2, r * 0.62, 2.1), oval(r * 0.5, y + 3.6, r * 0.62, 2.1)); } M(c, b.join(' '), j % 3 ? 'lilac' : 'sakura', SP * 0.28); sway.push([c, i * 1.7 + j * 0.6]); }
                return w + 2;
            });
            v.anim(({ t, wind }) => { for (const [c, p] of sway) c.setAttribute('transform', `rotate(${f(Math.sin(t * 0.9 + p) * 3 + wind * 5)})`); });
            // 月牛車 on its road of cloud
            const cart = flyer(v, 0.12, g => { cloud(g, -46, 20, 92, rnd, { tall: 0.12 }); M(g, 'M-26 -4 L-26 -24 Q-8 -32 12 -24 L12 -4Z', 'kuroL', SP * 0.6); M(g, 'M-31 -23 Q-8 -36 17 -23 L15 -20 Q-8 -31 -29 -20Z', 'gold', SP * 0.5); M(g, rect(-20, -20, -8, -8) + rect(-4, -20, 7, -8), 'lit', SP * 0.4); const w = el('g', {}, g); M(w, oval(0, 0, 11, 11) + oval(0, 0, 8.6, 8.6), 'gold', SP * 0.5).setAttribute('fill-rule', 'evenodd'); P(w, Array.from({ length: 8 }, (_, i) => `M0 0 L${f(Math.cos(i * 0.785) * 9)} ${f(Math.sin(i * 0.785) * 9)}`).join(' '), SP * 0.5); P(g, 'M12 -4 L34 -2', SP * 0.9); M(g, 'M30 8 L31 -4 Q36 -13 48 -11 Q56 -15 58 -9 Q62 -4 55 -2 L54 8 L51 8 L50 0 L36 0 L34 8Z', 'snow', SP * 0.6); P(g, 'M54 -13 q1 -5 5 -5 M50 -13 q0 -5 3 -7', SP * 0.7); return w; }, { period: 84, y: 0.36, wave: 5, scale: 1.05 });
            v.anim(({ t }) => cart.parts.setAttribute('transform', `translate(-7 4) rotate(${f(t * 40)})`)); const ct = v.toy(cart.g, '月牛車', 'もう。牛は一歩で三里をすすむ。'); v.anim(() => { if (ct.since < 0.05) cart.boost = 1; });
            motes(v, 0, 12, { y0: 120, id: 'e-coolglow', r: 5 });
        }
    },

    // ------------------------------------------------------------ 遠野: terraces, mist, and who lives in the river
    tono: {
        day: C3('#86adb0', '#d3e0cf', '#f0e6c8'), night: C3('#0c1a2a', '#1b3140', '#33494e'),
        build(v) {
            const { rnd } = v, far = v.layer(0.12, 0.8, 0.62, -34), fg = far.at(0);
            peak(fg, 180, 460, 168, 'yama', { rnd, skew: 20 }); peak(fg, -260, 380, 140, 'yama', { rnd, skew: -16 }); ridge(fg, -780, 780, hills(rnd, 20, 62, 90), 'yamaD', { folds: 30, rnd });
            v.mist(-92, [[0.0, 300, 13, 1.4], [0.4, 260, 11, 1.4], [0.75, 300, 12, 1.4]], 0.95);
            // terraced fields that hold the sky
            const m0 = v.layer(0.24, 0.95, 0.4, -24);
            m0.row((q, i) => {
                // a hillside of paddies: a round shoulder of moss, each step cut along its curve and split by the bunds
                const w = 250, c = 118 + (i % 3) * 10, H = 104 + (i % 2) * 14;
                M(q, `M-34 4 Q${f(c - 92)} ${f(-H * 0.5)} ${f(c - 46)} ${f(-H * 0.93)} Q${f(c)} ${f(-H * 1.12)} ${f(c + 48)} ${f(-H * 0.9)} Q${f(c + 96)} ${f(-H * 0.46)} ${w + 34} 4Z`, 'moss', SP * 0.6);
                for (let j = 0; j < 6; j++) {
                    const y = -H * 0.86 + j * 15.5, half = 30 + j * 15 + (j % 2) * 7, n = 2 + (j >> 1), dip = 5 + j;
                    const yy = x => y + dip * Math.pow((x - c) / half, 2);
                    for (let k = 0; k < n; k++) {
                        const a = c - half + k / n * 2 * half + 1.4, b = c - half + (k + 1) / n * 2 * half - 1.4, m = (a + b) / 2;
                        F(q, `M${f(a)} ${f(yy(a))} Q${f(m)} ${f(yy(m) - 1.6)} ${f(b)} ${f(yy(b))} L${f(b)} ${f(yy(b) + 10)} Q${f(m)} ${f(yy(m) + 11.5)} ${f(a)} ${f(yy(a) + 10)}Z`, (i + j + k) % 4 ? 'water' : 'neonY');
                    }
                    P(q, `M${f(c - half)} ${f(yy(c - half) + 11.4)} Q${f(c)} ${f(y + 11 - dip * 0.6)} ${f(c + half)} ${f(yy(c + half) + 11.4)}`, SP * 0.5);
                }
                return w;
            }, 0);
            const mid = v.layer(0.38, 0.9, 0.26, -16);
            mid.row((q, i) => { const k = i % 5; if (k === 1 || k === 4) { const w = 74; M(q, rect(6, -26, w - 6, 2), 'tsuchi', SP * 0.6); windows(q, 12, -22, w - 12, -4, 4, 1, rnd, { on: 0.6 }); M(q, `M-6 -22 Q8 -44 18 -62 L${w - 18} -62 Q${w - 8} -44 ${w + 6} -22 Q${w / 2} -18 -6 -22Z`, 'straw', SP * 0.7); P(q, Array.from({ length: 12 }, (_, j) => `M${f(2 + j * 6)} -22 Q${f(8 + j * 5.4)} -44 ${f(18 + j * 3.4)} -60`).join(' '), SP * 0.4); M(q, `M14 -61 Q${w / 2} -68 ${w - 14} -61 L${w - 16} -66 Q${w / 2} -73 16 -66Z`, 'woodD', SP * 0.5); plume(v, q, w * 0.4, -68, { rise: 40, w: 5, n: 4 }); return 80; } if (k === 2) { conifers(q, 0, 60, 92, rnd, 'pine'); return 58; } const w = 70 + rnd() * 30; wood(q, 0, w, 60 + rnd() * 20, rnd, k ? 'leaf' : 'moss'); return w - 12; });
            v.mist(-44, [[0.15, 220, 9, 2.4], [0.55, 260, 10, 2.4], [0.9, 170, 8, 2.4]], 0.8);
            // the fox wedding: a line of lanterns climbing the ridge after dark
            const lan = Array.from({ length: 14 }, () => v.glow('e-warmglow', 9)), walk = { t: 0 };
            v.anim(({ dt, night, VW, GY, off }) => { walk.t += dt; const u0 = wrap(walk.t / 80, 1.5) - 0.25; lan.forEach((n, i) => { const u = u0 - i * 0.022, x = VW * (0.1 + 0.8 * u) - off * 0.2, y = GY - 92 - Math.sin(u * 7) * 14 - u * 26 + Math.abs(Math.sin(walk.t * 2.4 + i)) * 2; n.setAttribute('cx', f(x)); n.setAttribute('cy', f(y)); n.setAttribute('opacity', f(night * (u > 0 && u < 1 ? 0.95 : 0))); }); });

            // the river behind the houses, and the kappa in it
            const near = v.layer(0.68, 0.95, 0.12, 3), kp = [];
            near.row((q, i) => {
                const k = i % 5;
                if (k === 2) {
                    F(q, 'M-4 -10 Q50 -14 128 -10 L128 8 L-4 8Z', 'water'); P(q, 'M-4 -10 Q50 -14 128 -10', SP * 0.6); glints(v, q, 0, 122, -8, 2, { n: 7 });
                    const w = G(q), b = G(w); M(b, 'M-9 6 Q-11 -8 0 -9 Q11 -8 9 6Z', 'leaf', SP * 0.7); M(b, 'M-10 -16 Q-9 -24 0 -24 Q9 -24 10 -16 Q8 -7 0 -7 Q-8 -7 -10 -16Z', 'leaf', SP * 0.7); M(b, 'M-11 -19 Q-7 -26 0 -25 Q7 -26 11 -19 Q6 -21 0 -20.6 Q-6 -21 -11 -19Z', 'kuroL', SP * 0.4); M(b, oval(0, -24.6, 6, 1.8), 'water', SP * 0.5); M(b, 'M-3 -13 Q0 -16 3 -13 Q0 -9.6 -3 -13Z', 'gold', SP * 0.45); F(b, oval(-4.4, -16, 1.1, 1.4) + oval(4.4, -16, 1.1, 1.4), 'kuro');
                    const cu = M(w, 'M10 -4 Q18 -10 24 -8 Q26 -5 20 -2 Q14 1 10 -4Z', 'pine', SP * 0.5), tap = v.toy(w, '淵のカッパ', n => ['きゅうりを背中に隠した。', '皿の水をこぼさないように、おじぎをした。', '「見たな」という顔で、ぷくぷく沈んだ。'][n % 3], { id: 'kappa', fall: 0.3 });
                    v.anim(({ t }) => { const up = Math.sin(t * 0.34 + i) * 5 - 1, dip = tap.v > 0.3 && tap.n % 3 === 2 ? 30 : 0; kp[i] = (kp[i] ?? 0) + (dip - (kp[i] ?? 0)) * 0.08; w.setAttribute('transform', `translate(${f(62 + Math.sin(t * 0.13 + i) * 20)} ${f(-1 - up * 0.4 + kp[i])})`); b.setAttribute('transform', `rotate(${f(tap.n % 3 === 1 ? Math.sin(Math.min(1, tap.since) * 3.14) * 24 : 0)})`); cu.setAttribute('opacity', tap.n % 3 === 0 && tap.v > 0 ? 0 : 1); });
                    F(q, 'M-4 0 Q60 -3 128 0 L128 10 L-4 10Z', 'waterD'); grasses(q, -4, 24, 24, rnd, { gap: 3 }); grasses(q, 104, 130, 22, rnd, { gap: 3 }); return 122;
                }
                if (k === 4) { furrows(q, 0, 80, -16, -1, rnd, { rows: 4 }); M(q, Array.from({ length: 8 }, (_, j) => { const x = 6 + j * 9.6, h = 30 + rnd() * 8; return `${rect(x - 0.6, -h, x + 0.6, 0)}`; }).join(' '), 'leafD', SP * 0.3); M(q, Array.from({ length: 8 }, (_, j) => oval(6 + j * 9.6, -34 - rnd() * 4, 5, 5)).join(' '), 'gold', SP * 0.45); F(q, Array.from({ length: 8 }, (_, j) => oval(6 + j * 9.6, -35, 2, 2)).join(' '), 'woodD'); return 80; }
                const w = 60 + rnd() * 30; wood(q, 0, w, 50 + rnd() * 20, rnd, k === 3 ? 'moss' : k ? 'leaf' : 'pine', { bump: 9 }); return w - 12;
            });
            motes(v, 0, 14, { y0: 60 });
        }
    },

    // ------------------------------------------------------------ 桜の森: nothing but blossom, as far as it goes
    sakura: {
        day: C3('#a9bcd8', '#f3dbe3', '#fde8e2'), night: C3('#160f2c', '#3a2248', '#7a4668'),
        build(v) {
            const { rnd } = v, far = v.layer(0.1, 0.85, 0.56, -34), fg = far.at(0);
            peak(fg, 210, 420, 150, 'yama', { rnd, snow: 0.4 });
            ridge(fg, -780, 780, hills(rnd, 26, 84, 130), 'sakuraD', { ink: 0.5 }); for (let i = 0; i < 15; i++) wood(G(fg, { transform: `translate(${-720 + i * 98} ${f(-64 - rnd() * 22)})` }), 0, 104, 44, rnd, 'sakura', { matD: 'sakuraD', trunk: false, bump: 9 });
            v.mist(-84, [[0.05, 280, 12, 1.6], [0.45, 240, 10, 1.6], [0.8, 270, 11, 1.6]], 0.8);
            const m0 = v.layer(0.24, 1, 0.34, -26);
            m0.row((q, i) => { const w = 100 + rnd() * 40; wood(q, 0, w, 84 + rnd() * 30, rnd, 'sakura', { matD: 'sakuraD', bump: 12 }); return w - 20; });
            const big = m0.at(90, 0), bg = G(big); cherry(bg, 236, rnd, { weep: true });
            const shake = v.toy(bg, '千年の枝垂れ', '枝がひと揺れして、花が雪のように降ってきた。', { fall: 0.25 }); m0.light(90, -110, 170, 'e-warmglow', 0.55);
            const mid = v.layer(0.42, 0.95, 0.2, -12);
            mid.row((q, i) => { cherry(G(q, { transform: 'translate(46 0)' }), 118 + rnd() * 34, rnd, { weep: i % 3 === 1 }); return 88 + rnd() * 16; }, 0);
            for (let u = -mid.half; u < mid.half; u += 170) mid.light(u, -50, 60, 'e-warmglow', 0.42);
            v.mist(-30, [[0.2, 200, 8, 2.2], [0.66, 240, 9, 2.2]], 0.55);
            const near = v.layer(0.72, 1, 0.06, 4);
            near.row((q, i) => { if (i % 3 === 0) { cherry(G(q, { transform: 'translate(40 0)' }), 96 + rnd() * 24, rnd); return 74; } F(q, `M0 4 Q30 ${f(-10 - rnd() * 6)} 64 4Z`, 'moss'); F(q, Array.from({ length: 12 }, () => oval(4 + rnd() * 56, -1 - rnd() * 4, 1.6, 0.9)).join(' '), 'sakura'); grasses(q, 0, 62, 12, rnd, { gap: 4 }); return 60; }, 0);
            const pet = fall(v, 0, ['sakura', 'sakuraD', 'snow'], 42, petal, { speed: 18, sway: 20, size: 1.05 });
            v.anim(({ t }) => { if (shake.since < 0.05) pet.gust = 3; bg.setAttribute('transform', `rotate(${f(shake.v * Math.sin(shake.since * 9) * 1.6)})`); });
        }
    }
};
const j2 = i => (i % 2 ? 'sakura' : 'snow');
