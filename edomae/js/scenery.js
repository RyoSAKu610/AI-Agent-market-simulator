// 江戸前 Edomae — the landscape kit the vistas share: ridges, woods, clouds, towers, arches,
// lit windows by the grid. Base on y = 0, up is negative, like kit.js. Shapes of one material
// are gathered into one path wherever they do not overlap, so a whole wood is three nodes.

import { el, f } from './lib/ink.js';
import { lerp } from './lib/motion.js';
import { SP, P, M, F, rect, oval, shade } from './kit.js';

/** A group, with attributes if it needs any (a transform, usually). */
export const G = (g, attrs = {}) => el('g', attrs, g);

/** A line of hills as a height function: smooth, repeatable, never ruler-straight. */
export function hills(rnd, amp, base, wave = 90) {
    const w = Array.from({ length: 5 }, (_, i) => [wave / (1 + i * 0.8), rnd() * 6.28, amp / (1 + i * 1.15)]);
    return x => { let h = base; for (const [l, p, a] of w) h += Math.sin(x / l + p) * a; return Math.max(2, h); };
}
const sample = (x0, x1, h, step) => { const p = []; for (let x = x0; x < x1 + step; x += step) p.push([Math.min(x, x1), -h(Math.min(x, x1))]); return p; };
const soft = p => { let d = `M${f(p[0][0])} ${f(p[0][1])}`; for (let i = 1; i < p.length - 1; i++) { const m = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; d += ` Q${f(p[i][0])} ${f(p[i][1])} ${f(m[0])} ${f(m[1])}`; } const e = p[p.length - 1]; return d + ` L${f(e[0])} ${f(e[1])}`; };

/** A ridge: a filled slope with one ink line along its top and a few folds down its side. */
export function ridge(g, x0, x1, h, mat, { ink = 0.7, folds = 0, rnd = null, step = 14, foot = 60 } = {}) {
    const p = sample(x0, x1, h, step), top = soft(p);
    F(g, `${top} L${f(x1)} ${foot} L${f(x0)} ${foot}Z`, mat);
    if (ink) P(g, top, SP * ink);
    if (folds && rnd) { const d = []; for (let i = 0; i < folds; i++) { const x = lerp(x0, x1, rnd()), y = -h(x) + 3 + rnd() * 8, l = 8 + rnd() * 18, s = rnd() < 0.5 ? -1 : 1; d.push(`M${f(x)} ${f(y)} q${f(s * l * 0.2)} ${f(l * 0.5)} ${f(s * l * 0.7)} ${f(l)}`); } P(g, d.join(' '), SP * 0.4).setAttribute('opacity', '0.6'); }
}

/** One peak with concave flanks; `snow` caps it down to a ragged line. */
export function peak(g, x, w, h, mat, { snow = 0, rnd = Math.random, ink = 0.8, skew = 0 } = {}) {
    const top = x + skew, L = [x - w / 2, 14], R = [x + w / 2, 14];
    F(g, `M${f(L[0])} ${L[1]} Q${f(lerp(L[0], top, 0.62))} ${f(-h * 0.26)} ${f(top - w * 0.012)} ${f(-h)} L${f(top + w * 0.004)} ${f(-h * 0.985)} L${f(top + w * 0.018)} ${f(-h * 0.99)} Q${f(lerp(R[0], top, 0.62))} ${f(-h * 0.28)} ${f(R[0])} ${R[1]}Z`, mat);
    P(g, `M${f(L[0])} ${L[1]} Q${f(lerp(L[0], top, 0.62))} ${f(-h * 0.26)} ${f(top - w * 0.012)} ${f(-h)} L${f(top + w * 0.004)} ${f(-h * 0.985)} L${f(top + w * 0.018)} ${f(-h * 0.99)} Q${f(lerp(R[0], top, 0.62))} ${f(-h * 0.28)} ${f(R[0])} ${R[1]}`, SP * ink);
    if (snow) {
        // where the flank is at a given height (both flanks are the quadratics above)
        const at = (A, end, v) => { const c = [lerp(A[0], top, 0.62), -h * (A === L ? 0.26 : 0.28)], u = 1 - v; return [u * u * end[0] + 2 * u * v * c[0] + v * v * A[0], u * u * end[1] + 2 * u * v * c[1] + v * v * A[1]]; };
        const eL = [top - w * 0.012, -h], eR = [top + w * 0.018, -h * 0.99], vv = snow * 0.4, a = at(L, eL, vv), b = at(R, eR, vv), z = [], n = 7;
        const lp = [], rp = []; for (let i = 0; i <= 4; i++) { lp.push(at(L, eL, vv * (1 - i / 4))); rp.push(at(R, eR, vv * (i / 4))); }
        for (let i = 1; i < n; i++) z.push(`L${f(lerp(b[0], a[0], i / n))} ${f(lerp(b[1], a[1], i / n) + (i % 2 ? h * 0.12 * (0.6 + rnd()) : -h * 0.06 * rnd()))}`);
        M(g, `M${lp.map(q => `${f(q[0])} ${f(q[1])}`).join(' L')} L${rp.map(q => `${f(q[0])} ${f(q[1])}`).join(' L')} ${z.join(' ')}Z`, 'snow', SP * 0.45);
    }
}

/** A broadleaf wood seen from outside: a scalloped canopy, darker lumps inside it, a few leaf ticks. */
export function wood(g, x0, x1, h, rnd, mat = 'leaf', { matD = 'leafD', trunk = true, bump = 11, vary = 0.3 } = {}) {
    if (trunk) { const t = []; for (let x = x0 + 6; x < x1 - 4; x += 9 + rnd() * 9) t.push(`M${f(x)} 2 q${f(rnd() * 2 - 1)} ${f(-h * 0.3)} ${f(rnd() * 4 - 2)} ${f(-h * 0.6)}`); P(g, t.join(' '), SP * 1.2); }
    const top = []; let x = x0, y = -h * (0.5 + rnd() * 0.2); let d = `M${f(x0)} ${f(-h * 0.24)} Q${f(x0 - 5)} ${f(y * 0.7)} ${f(x)} ${f(y)}`;
    while (x < x1) {
        const w = bump * (0.7 + rnd() * 0.7), nx = Math.min(x1, x + w), k = Math.sin(Math.PI * Math.min(1, (nx - x0) / (x1 - x0))), ny = -h * (0.52 + (0.34 + rnd() * vary) * Math.pow(Math.max(0, k), 0.4));
        d += ` C${f(x + w * 0.05)} ${f(Math.min(y, ny) - w * 0.62)} ${f(nx - w * 0.05)} ${f(Math.min(y, ny) - w * 0.62)} ${f(nx)} ${f(ny)}`; top.push([(x + nx) / 2, (y + ny) / 2]); x = nx; y = ny;
    }
    const lo = []; for (let u = x1; u > x0; u -= bump * 1.3) lo.push(`Q${f(u - bump * 0.65)} ${f(-h * 0.24 + bump * 0.36)} ${f(Math.max(x0, u - bump * 1.3))} ${f(-h * (0.24 + rnd() * 0.04))}`);
    M(g, `${d} Q${f(x1 + 5)} ${f(-h * 0.4)} ${f(x1)} ${f(-h * 0.24)} ${lo.join(' ')}Z`, mat, SP * 0.7);
    const dk = [], tk = [];
    for (const [cx, cy] of top) {
        if (rnd() < 0.7) { const w = bump * (0.7 + rnd() * 0.5), yy = lerp(cy, -h * 0.3, 0.35 + rnd() * 0.45); dk.push(`M${f(cx - w)} ${f(yy)} Q${f(cx - w * 0.5)} ${f(yy - w * 0.8)} ${f(cx)} ${f(yy - w * 0.12)} Q${f(cx + w * 0.5)} ${f(yy - w * 0.7)} ${f(cx + w)} ${f(yy)} Q${f(cx)} ${f(yy + w * 0.36)} ${f(cx - w)} ${f(yy)}Z`); }
        for (let i = 0; i < 2; i++) { const a = cx + rnd() * 10 - 5, b = lerp(cy + 4, -h * 0.32, rnd()); tk.push(`M${f(a)} ${f(b)} q1.6 -1.8 3.4 0`); }
    }
    F(g, dk.join(' '), matD); P(g, tk.join(' '), SP * 0.4);
}

/** A stand of conifers, spire by spire, in one path. */
export function conifers(g, x0, x1, h, rnd, mat = 'pine', { gap = 9, snow = false } = {}) {
    const d = [], s = [], t = [];
    for (let x = x0; x < x1; x += gap * (0.6 + rnd() * 0.8)) {
        const k = h * (0.62 + rnd() * 0.42), w = k * 0.2; let l = `M${f(x)} ${f(-k)}`, r = '';
        for (let i = 1; i <= 4; i++) { const v = i / 4, yy = -k * (1 - v * 0.88), ww = w * (0.35 + v * 0.75); l += ` L${f(x - ww)} ${f(yy + 2)} L${f(x - ww * 0.5)} ${f(yy)}`; r = ` L${f(x + ww * 0.5)} ${f(yy)} L${f(x + ww)} ${f(yy + 2)}` + r; }
        d.push(l + r + 'Z'); t.push(`M${f(x)} 2 L${f(x)} ${f(-k * 0.14)}`);
        if (snow) s.push(`M${f(x)} ${f(-k)} L${f(x - w * 0.5)} ${f(-k * 0.76)} L${f(x)} ${f(-k * 0.82)} L${f(x + w * 0.42)} ${f(-k * 0.77)}Z`);
    }
    P(g, t.join(' '), SP); M(g, d.join(' '), mat, SP * 0.55); if (snow) F(g, s.join(' '), 'snow');
}

/** A heap of cumulus, flat below; for seas of cloud and for towering weather. */
export function cloud(g, x, y, w, rnd, { mat = 'snow', ink = 0.6, tall = 0.34, op = 1 } = {}) {
    const n = Math.max(4, Math.round(w / 16)); let d = `M${f(x)} ${f(y)}`, px = x, py = y;
    for (let i = 1; i <= n; i++) { const nx = x + (w * i) / n, ny = y - Math.sin(Math.PI * i / n) * w * tall * (0.7 + rnd() * 0.5) * (i === n ? 0 : 1), r = w / n; d += ` C${f(px - r * 0.12)} ${f(Math.min(py, ny) - r * 0.86)} ${f(nx + r * 0.1)} ${f(Math.min(py, ny) - r * 0.8)} ${f(nx)} ${f(ny)}`; px = nx; py = ny; }
    const n0 = F(g, `${d} Q${f(x + w / 2)} ${f(y + 5)} ${f(x)} ${f(y)}Z`, mat); if (op < 1) n0.setAttribute('opacity', op);
    if (ink) { P(g, d, SP * ink).setAttribute('opacity', '0.75'); const c = []; for (let i = 0; i < n / 2; i++) { const cx = x + w * (0.2 + rnd() * 0.6), cy = y - rnd() * w * tall * 0.5; c.push(`M${f(cx)} ${f(cy)} q4 -4 9 -1 q3 3 -1 4`); } P(g, c.join(' '), SP * 0.35).setAttribute('opacity', '0.6'); }
    return n0;
}

/** Windows by the grid, a share of them lit, in two paths. */
export function windows(g, x0, y0, x1, y1, nx, ny, rnd, { on = 0.55, off = 'woodD', lit = 'lit', gap = 0.36, ink = 0.4, arch = false } = {}) {
    const a = [], b = [], cw = (x1 - x0) / nx, ch = (y1 - y0) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const l = x0 + cw * (i + gap / 2), r = x0 + cw * (i + 1 - gap / 2), t = y0 + ch * (j + gap / 2), u = y0 + ch * (j + 1 - gap / 2);
        (rnd() < on ? a : b).push(arch ? `M${f(l)} ${f(u)} L${f(l)} ${f(t + (r - l) / 2)} Q${f((l + r) / 2)} ${f(t - (r - l) * 0.3)} ${f(r)} ${f(t + (r - l) / 2)} L${f(r)} ${f(u)}Z` : rect(l, t, r, u));
    }
    if (b.length) M(g, b.join(' '), off, SP * ink); if (a.length) M(g, a.join(' '), lit, SP * ink);
}

/** A latticed mast tapering to its top. */
export function lattice(g, x, w, h, top = 2, { ink = 0.7, step = 12 } = {}) {
    const d = [`M${f(x - w)} 0 L${f(x - top)} ${f(-h)} M${f(x + w)} 0 L${f(x + top)} ${f(-h)}`];
    for (let y = 0; y > -h + 2; y -= step) { const a = lerp(w, top, -y / h), b = lerp(w, top, Math.min(1, (-y + step) / h)), y2 = Math.max(-h, y - step); d.push(`M${f(x - a)} ${f(y)} L${f(x + b)} ${f(y2)} M${f(x + a)} ${f(y)} L${f(x - b)} ${f(y2)} M${f(x - b)} ${f(y2)} L${f(x + b)} ${f(y2)}`); }
    return P(g, d.join(' '), SP * ink);
}

/** An arcade of round arches carrying a level deck. */
export function viaduct(g, x0, x1, y, h, mat = 'brick', { span = 34, pier = 6, thick = 7 } = {}) {
    let holes = ''; const n = Math.max(1, Math.round((x1 - x0) / span)), s = (x1 - x0) / n, v = [];
    for (let i = 0; i < n; i++) { const a = x0 + i * s + pier / 2, b = x0 + (i + 1) * s - pier / 2, r = (b - a) / 2; holes += ` M${f(a)} ${f(y + h)} L${f(a)} ${f(y + thick + r)} A${f(r)} ${f(r)} 0 0 1 ${f(b)} ${f(y + thick + r)} L${f(b)} ${f(y + h)}Z`; v.push(`M${f(a - 1)} ${f(y + thick + r)} A${f(r + 1.6)} ${f(r + 1.6)} 0 0 1 ${f(b + 1)} ${f(y + thick + r)}`); }
    const p = M(g, rect(x0, y, x1, y + h) + holes, mat, SP * 0.6); p.setAttribute('fill-rule', 'evenodd');
    P(g, v.join(' ') + ` M${f(x0)} ${f(y + 2.6)} L${f(x1)} ${f(y + 2.6)}`, SP * 0.4);
}

/** Rows of a crop or terraces: level lines with ticks. */
export function furrows(g, x0, x1, y0, y1, rnd, { rows = 5, tick = 6, op = 0.6 } = {}) {
    const d = []; for (let i = 0; i < rows; i++) { const v = i / (rows - 1 || 1), y = lerp(y0, y1, v); d.push(`M${f(x0)} ${f(y)} Q${f((x0 + x1) / 2)} ${f(y - 2)} ${f(x1)} ${f(y)}`); for (let x = x0 + 3; x < x1; x += tick * (0.7 + rnd() * 0.6)) d.push(`M${f(x)} ${f(y)} l${f(rnd() - 0.5)} ${f(-1.6 - v * 1.6)}`); }
    P(g, d.join(' '), SP * 0.4).setAttribute('opacity', op);
}

/** Tall grasses, pampas, reeds; `head` paints their plumes. */
export function grasses(g, x0, x1, h, rnd, { gap = 3, head = null, mat = null, lean = 4 } = {}) {
    const d = [], p = []; for (let x = x0; x < x1; x += gap * (0.6 + rnd() * 0.8)) { const k = h * (0.55 + rnd() * 0.5), l = lean * (rnd() - 0.2); d.push(`M${f(x)} 1 Q${f(x + l * 0.2)} ${f(-k * 0.6)} ${f(x + l)} ${f(-k)}`); if (head && rnd() < 0.55) p.push(`M${f(x + l)} ${f(-k + 1)} q${f(1.2 + lean * 0.3)} -4 ${f(3 + lean * 0.5)} -5 q-1 4 ${f(-3 - lean * 0.5)} 5Z`); }
    if (mat) { const n = P(g, d.join(' '), SP * 0.8); n.removeAttribute('stroke'); n.style.stroke = `var(--m-${mat})`; } else P(g, d.join(' '), SP * 0.45);
    if (p.length) M(g, p.join(' '), head, SP * 0.3);
}

/** A gear wheel around (0, 0), to be turned by its owner. */
export function gear(g, r, teeth, mat = 'gold', { hub = 0.26, spokes = 5 } = {}) {
    const d = []; for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.2832, s = 6.2832 / teeth, q = (k, t) => `${f(Math.cos(a + s * t) * r * k)} ${f(Math.sin(a + s * t) * r * k)}`; d.push(`${i ? 'L' : 'M'}${q(0.86, 0)} L${q(1, 0.14)} L${q(1, 0.42)} L${q(0.86, 0.56)}`); }
    const holes = Array.from({ length: spokes }, (_, i) => { const a = (i + 0.5) / spokes * 6.2832; return oval(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, r * 0.17, r * 0.17); }).join(' ');
    M(g, `${d.join(' ')}Z ${holes}`, mat, SP * 0.6).setAttribute('fill-rule', 'evenodd');
    M(g, oval(0, 0, r * hub, r * hub), 'iron', SP * 0.5); P(g, oval(0, 0, r * 0.76, r * 0.76), SP * 0.35);
}

/** A five-petalled lotus or water-lily seen from the side. */
export const lotus = (x, y, s) => `M${f(x - 5 * s)} ${f(y - 1 * s)} Q${f(x - 3 * s)} ${f(y - 5 * s)} ${f(x - 2 * s)} ${f(y - 1.6 * s)} Q${f(x - 1.6 * s)} ${f(y - 7 * s)} ${f(x)} ${f(y - 7.4 * s)} Q${f(x + 1.6 * s)} ${f(y - 7 * s)} ${f(x + 2 * s)} ${f(y - 1.6 * s)} Q${f(x + 3 * s)} ${f(y - 5 * s)} ${f(x + 5 * s)} ${f(y - 1 * s)} Q${f(x)} ${f(y + 2 * s)} ${f(x - 5 * s)} ${f(y - 1 * s)}Z`;

// ------------------------------------------------------------------ buildings seen from afar

/** A sweeping hipped roof: turned-up eaves, a ridge, a few channels. Three nodes. */
export function roof(g, x0, x1, eave, ridge, { mat = 'tile', dark = 'tileD', inset = null, up = 3, n = null, finial = null } = {}) {
    const w = x1 - x0, cx = (x0 + x1) / 2, i = inset ?? w * 0.2;
    M(g, `M${f(x0)} ${f(eave - up)} Q${f(x0 + w * 0.12)} ${f(eave + 0.6)} ${f(cx)} ${f(eave)} Q${f(x1 - w * 0.12)} ${f(eave + 0.6)} ${f(x1)} ${f(eave - up)} Q${f(x1 - i * 0.7)} ${f(lerp(eave, ridge, 0.42))} ${f(x1 - i)} ${f(ridge)} L${f(x0 + i)} ${f(ridge)} Q${f(x0 + i * 0.7)} ${f(lerp(eave, ridge, 0.42))} ${f(x0)} ${f(eave - up)}Z`, mat, SP * 0.7);
    const c = [], k = n ?? Math.max(3, Math.round(w / 7));
    for (let j = 1; j < k; j++) { const u = j / k, a = lerp(x0 + 2, x1 - 2, u), b = lerp(x0 + i, x1 - i, u); c.push(`M${f(a)} ${f(eave - up * Math.pow(Math.abs(u - 0.5) * 2, 3) - 0.6)} Q${f(lerp(a, b, 0.6))} ${f(lerp(eave, ridge, 0.5))} ${f(b)} ${f(ridge + 1)}`); }
    P(g, c.join(' '), SP * 0.36).setAttribute('opacity', '0.75');
    M(g, `M${f(x0 + i - 2)} ${f(ridge + 0.6)} Q${f(x0 + i - 4)} ${f(ridge - 2)} ${f(x0 + i - 4.6)} ${f(ridge - 5)} Q${f(x0 + i)} ${f(ridge - 2.6)} ${f(cx)} ${f(ridge - 2.6)} Q${f(x1 - i)} ${f(ridge - 2.6)} ${f(x1 - i + 4.6)} ${f(ridge - 5)} Q${f(x1 - i + 4)} ${f(ridge - 2)} ${f(x1 - i + 2)} ${f(ridge + 0.6)}Z`, dark, SP * 0.5);
    if (finial) M(g, `M${f(cx - 2)} ${f(ridge - 2.4)} Q${f(cx - 3.4)} ${f(ridge - 7)} ${f(cx)} ${f(ridge - 11)} Q${f(cx + 3.4)} ${f(ridge - 7)} ${f(cx + 2)} ${f(ridge - 2.4)}Z`, finial, SP * 0.5);
}

/** A great hall on a podium: posts, glowing screens between them, one to three roofs. */
export function hall(g, x0, w, h, { tiers = 1, mat = 'tile', dark = 'tileD', wall = 'plaster', post = 'shu', lit = 'lit', base = 'stone', finial = null, bay = 11 } = {}) {
    M(g, `M${f(x0 - 3)} 2 L${f(x0 - 1)} -5 L${f(x0 + w + 1)} -5 L${f(x0 + w + 3)} 2Z`, base, SP * 0.6);
    let a = x0 + 4, b = x0 + w - 4, y = -5; const bodyH = h * 0.3 / Math.sqrt(tiers), roofH = h * 0.42 / Math.sqrt(tiers);
    for (let t = 0; t < tiers; t++) {
        const top = y - bodyH * (t ? 0.62 : 1), n = Math.max(2, Math.round((b - a) / bay)), s = (b - a) / n, pp = [], sc = [];
        M(g, rect(a, top, b, y), wall, SP * 0.5);
        for (let i = 0; i < n; i++) sc.push(rect(a + s * i + 2, top + 2.4, a + s * (i + 1) - 1, y - 0.6));
        for (let i = 0; i <= n; i++) pp.push(rect(a + s * i - 0.9, top, a + s * i + 0.9, y));
        M(g, sc.join(' '), lit, SP * 0.35); M(g, pp.join(' '), post, SP * 0.35);
        const over = 9 - t * 1.5, last = t === tiers - 1;
        roof(g, a - over, b + over, top + 1.6, top - roofH * (last ? 1 : 0.42), { mat, dark, inset: last ? (b - a) * 0.2 + over : over + 4, up: 4, finial: last ? finial : null });
        y = top - roofH * (last ? 1 : 0.42) + 0.6; a += (b - a) * 0.12; b -= (b - a) * 0.12 / 0.88;
    }
}

/** A tower of many roofs. */
export function pagoda(g, x, s, { tiers = 5, mat = 'tile', dark = 'tileD', wall = 'plaster', post = 'shu', lit = 'lit', spire = 'goldD' } = {}) {
    let y = 0;
    for (let i = 0; i < tiers; i++) {
        const w = (17 - i * 2) * s, h = (i ? 8 : 12) * s;
        M(g, rect(x - w * 0.6, y - h, x + w * 0.6, y), wall, SP * 0.45);
        M(g, `${rect(x - w * 0.22, y - h * 0.8, x + w * 0.22, y)}`, lit, SP * 0.35);
        M(g, `${rect(x - w * 0.6, y - h, x - w * 0.5, y)} ${rect(x + w * 0.5, y - h, x + w * 0.6, y)} ${rect(x - w * 0.6, y - h * 0.22, x + w * 0.6, y - h * 0.1)}`, post, SP * 0.3);
        roof(g, x - w, x + w, y - h + 1, y - h - 6.4 * s, { mat, dark, inset: w * 0.52, up: 2.4 * s, n: 5 });
        y -= h + 6 * s;
    }
    M(g, `M${f(x - 0.8 * s)} ${f(y)} L${f(x - 0.4 * s)} ${f(y - 22 * s)} L${f(x + 0.4 * s)} ${f(y - 22 * s)} L${f(x + 0.8 * s)} ${f(y)}Z ${[4, 7, 10, 13].map(k => rect(x - (3 - k * 0.12) * s, y - k * s - 0.9 * s, x + (3 - k * 0.12) * s, y - k * s)).join(' ')}`, spire, SP * 0.3);
}

/** A castle keep: battered stone foot, white storeys, gables on the roofs. */
export function keep(g, x, w, { tiers = 4, mat = 'tile', dark = 'tileD', wall = 'plaster', skirt = 'kuro', lit = 'lit', base = 'stone', foot = 22, gold = 'gold' } = {}) {
    if (foot) {
        M(g, `M${f(x - w / 2 - foot * 0.42)} 3 Q${f(x - w / 2 - foot * 0.1)} ${f(-foot * 0.5)} ${f(x - w / 2)} ${f(-foot)} L${f(x + w / 2)} ${f(-foot)} Q${f(x + w / 2 + foot * 0.1)} ${f(-foot * 0.5)} ${f(x + w / 2 + foot * 0.42)} 3Z`, base, SP * 0.7);
        const st = []; for (let r = 0; r < 3; r++) for (let i = -w / 2 + 3 + (r % 2) * 5; i < w / 2 - 4; i += 11) st.push(`M${f(x + i)} ${f(-foot + 4 + r * foot * 0.3)} q4 -1.6 8 0.4 q0.8 3 -0.6 5`); P(g, st.join(' '), SP * 0.4);
    }
    let y = -foot, a = w;
    for (let i = 0; i < tiers; i++) {
        const last = i === tiers - 1, h = a * 0.17 + 5, rh = last ? a * 0.3 : a * 0.13 + 2, l = x - a / 2, r = x + a / 2;
        M(g, rect(l, y - h, r, y), wall, SP * 0.5); M(g, rect(l, y - h * 0.36, r, y), skirt, SP * 0.35);
        windows(g, l + a * 0.1, y - h * 0.92, r - a * 0.1, y - h * 0.36, Math.max(3, Math.round(a / 9)), 1, () => 0.2 + ((i * 7) % 5) / 9, { lit, gap: 0.5 });
        roof(g, l - 6, r + 6, y - h + 1.4, y - h - rh, { mat, dark, inset: last ? a * 0.22 + 6 : 6 + a * 0.09, up: 3 });
        if (!last && i % 2 === 0) { const gw = a * 0.2, gy = y - h + 0.6; M(g, `M${f(x - gw)} ${f(gy)} Q${f(x - gw * 0.3)} ${f(gy - rh * 0.7)} ${f(x)} ${f(gy - rh * 1.35)} Q${f(x + gw * 0.3)} ${f(gy - rh * 0.7)} ${f(x + gw)} ${f(gy)}Z`, dark, SP * 0.5); M(g, `M${f(x - gw * 0.6)} ${f(gy)} Q${f(x)} ${f(gy - rh * 1.2)} ${f(x + gw * 0.6)} ${f(gy)}Z`, wall, SP * 0.35); }
        y -= h + rh - 0.8; a *= 0.78;
    }
    if (gold) { const rw = a / 0.78 * 0.28; M(g, [-1, 1].map(s => `M${f(x + s * rw)} ${f(y)} q${f(s * 2)} -3 ${f(s * 0.6)} -8 q${f(s * 5)} 2 ${f(s * 4.6)} 8Z`).join(' '), gold, SP * 0.4); }
    return y;
}

/** A house with a pitched roof, for western streets and farms. */
export function cottage(g, x, w, h, rnd, { wall = 'cream', top = 'beni', lit = 0.5, chimney = true, storeys = 1, door = 'woodD' } = {}) {
    if (chimney) M(g, rect(x + w * 0.68, -h * 1.12, x + w * 0.68 + 5, -h * 0.7), 'brick', SP * 0.5);
    M(g, rect(x, -h * 0.62, x + w, 2), wall, SP * 0.6);
    windows(g, x + 3, -h * 0.56, x + w - 3, -h * 0.56 + h * 0.46 * (storeys > 1 ? 1 : 0.62), Math.max(2, Math.round(w / 13)), storeys, rnd, { on: lit });
    M(g, `M${f(x - 4)} ${f(-h * 0.6)} L${f(x + w * 0.16)} ${f(-h)} Q${f(x + w / 2)} ${f(-h - 1.4)} ${f(x + w * 0.84)} ${f(-h)} L${f(x + w + 4)} ${f(-h * 0.6)}Z`, top, SP * 0.6);
    const c = []; for (let i = 1; i < 4; i++) c.push(`M${f(x - 4 + i * w * 0.05)} ${f(lerp(-h * 0.6, -h, i / 4))} L${f(x + w + 4 - i * w * 0.05)} ${f(lerp(-h * 0.6, -h, i / 4))}`); P(g, c.join(' '), SP * 0.35);
}

/** A block of flats or offices with its windows, for the later places. */
export function block(g, x, w, h, rnd, { wall = 'cream', nx = null, ny = null, on = 0.5, lit = 'lit', cap = null, gap = 0.4, off = 'glass' } = {}) {
    M(g, rect(x, -h, x + w, 3), wall, SP * 0.6);
    windows(g, x + 2, -h + 4, x + w - 2, -4, nx ?? Math.max(2, Math.round(w / 8)), ny ?? Math.max(3, Math.round(h / 10)), rnd, { on, lit, off, gap });
    if (cap) M(g, rect(x - 1.4, -h - 2.4, x + w + 1.4, -h), cap, SP * 0.45);
}

export { SP, P, M, F, rect, oval, shade, el, f, lerp };
