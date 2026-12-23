// 江戸前 Edomae 立体 — forms: people, creatures and carved things as distance fields, meshed once.
// Pure: no DOM, no imports, so the worker (sculptor.js) and the Node tests load it as is.
//
// A form returns plain arrays: pos, nor, col (linear RGB × how closed-in the place is), surf (roughness,
// metalness), idx, and for what moves, bone indices and weights. Lengths are metres, feet on y = 0, facing +z.

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const H = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) H[i] = r(); }
const h2 = (x, y) => H[(x & 255) + ((y & 255) << 8)];
export function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), a), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), a), b); }
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= 0.5; x = x * 2 + 17; y = y * 2 + 9; } return s / n; }
export function ridged(x, y, o = 3) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x, y) * 2 - 1)); n += a; a *= 0.5; x = x * 2 + 17; y = y * 2 + 9; } return s / n; }
const lin = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const hexes = new Map();
export function rgb(h) { let c = hexes.get(h); if (!c) { const n = parseInt(h.slice(1), 16); c = [lin((n >> 16) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)]; hexes.set(h, c); } return c; }
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---- distance fields
export const ell = (x, y, z, a, b, c) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(a, b, c); };
export const cone = (px, py, pz, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(px - ax - dx * t, py - ay - dy * t, pz - az - dz * t) - lerp(ra, rb, t); };
export const box = (x, y, z, a, b, c, r = 0) => { const qx = Math.abs(x) - a + r, qy = Math.abs(y) - b + r, qz = Math.abs(z) - c + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
export const ring = (x, y, z, R, r) => Math.hypot(Math.hypot(x, z) - R, y) - r;                 // lies flat, round the y axis
export const drum = (x, y, z, R, h, r = 0) => { const a = Math.hypot(x, z) - R + r, b = Math.abs(y) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
export const sun = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
export const cut = (a, b, k) => -sun(-a, b, k);

/**
 * Mesh a field (naive surface nets). Blocks far from the surface are skipped; normals and the
 * closed-in shade are read off the sampled grid. paint(x,y,z,nx,ny,nz) → [r,g,b, rough, metal].
 */
export function sculpt(f, lo, hi, step, paint, reach = step * 5, slack = 1.35) {
    const B = 4, bx = Math.ceil((hi[0] - lo[0]) / step / B), by = Math.ceil((hi[1] - lo[1]) / step / B), bz = Math.ceil((hi[2] - lo[2]) / step / B), nx = bx * B + 1, ny = by * B + 1, nz = bz * B + 1;
    const F = new Float32Array(nx * ny * nz), done = new Uint8Array(nx * ny * nz), sy = nx, sz = nx * ny, near = [], half = B * step / 2, far = half * Math.sqrt(3) * slack + step;
    for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
        const x = lo[0] + (i * B) * step, y = lo[1] + (j * B) * step, z = lo[2] + (k * B) * step, d = f(x + half, y + half, z + half), o = i * B + sy * j * B + sz * k * B, skip = Math.abs(d) > far; if (!skip) near.push(o);
        for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0, q = o + sy * b + sz * c; a <= B; a++, q++) if (skip) { if (!done[q]) F[q] = d; } else if (!done[q]) { done[q] = 1; F[q] = f(x + a * step, y + b * step, z + c * step); }
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], cx = Math.max;
    const E = [[0, 1, 0], [2, 3, 0], [4, 5, 0], [6, 7, 0], [0, 2, 1], [1, 3, 1], [4, 6, 1], [5, 7, 1], [0, 4, 2], [1, 5, 2], [2, 6, 2], [3, 7, 2]], off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], c = new Float32Array(8);
    for (const o of near) for (let w = 0; w < B; w++) for (let v = 0; v < B; v++) for (let u = 0; u < B; u++) {
        const q = o + u + sy * v + sz * w; let m = 0; for (let e = 0; e < 8; e++) { c[e] = F[q + off[e]]; if (c[e] < 0) m |= 1 << e; }
        if (m === 0 || m === 255) continue;
        let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b, ax] of E) if (((m >> a) & 1) !== ((m >> b) & 1)) { const t = c[a] / (c[a] - c[b]); X += ax === 0 ? t : a & 1; Y += ax === 1 ? t : (a >> 1) & 1; Z += ax === 2 ? t : a >> 2; n++; }
        id[q] = P.length / 3; P.push((q % sy) + X / n, (Math.floor(q / sy) % ny) + Y / n, Math.floor(q / sz) + Z / n);
    }
    const quad = (a, b, d, e, s) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (s) I.push(a, b, d, a, d, e); else I.push(a, d, b, a, e, d); };
    for (const o of near) for (let w = 0; w < B; w++) for (let v = 0; v < B; v++) for (let u = 0; u < B; u++) {
        const q = o + u + sy * v + sz * w, i = q % sy, j = Math.floor(q / sy) % ny, k = Math.floor(q / sz); if (!i || !j || !k) continue; const s = F[q] < 0;
        if (s !== F[q + 1] < 0) quad(id[q - sy - sz], id[q - sz], id[q], id[q - sy], s);
        if (s !== F[q + sy] < 0) quad(id[q - 1 - sz], id[q - 1], id[q], id[q - sz], s);
        if (s !== F[q + sz] < 0) quad(id[q - 1 - sy], id[q - sy], id[q], id[q - 1], s);
    }
    const at = (x, y, z) => { x = clamp(x, 0, nx - 1.001); y = clamp(y, 0, ny - 1.001); z = clamp(z, 0, nz - 1.001); const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, q = i + sy * j + sz * k; return lerp(lerp(lerp(F[q], F[q + 1], u), lerp(F[q + sy], F[q + sy + 1], u), v), lerp(lerp(F[q + sz], F[q + sz + 1], u), lerp(F[q + sz + sy], F[q + sz + sy + 1], u), v), w); };
    const n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), surf = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
        const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], e = 0.7; let a = at(X + e, Y, Z) - at(X - e, Y, Z), b = at(X, Y + e, Z) - at(X, Y - e, Z), d = at(X, Y, Z + e) - at(X, Y, Z - e); const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l;
        let oc = 0, wt = 0; for (let k = 1; k <= 3; k++) { const r = reach * k / 3, g = r / step, q = 1 / k; oc += q * clamp((r - at(X + a * g, Y + b * g, Z + d * g)) / r); wt += q; }
        const ao = Math.pow(1 - clamp(oc / wt) * 0.82, 1.5), x = lo[0] + X * step, y = lo[1] + Y * step, z = lo[2] + Z * step, p = paint(x, y, z, a, b, d);
        pos.set([x, y, z], i * 3); nor.set([a, b, d], i * 3); col.set([p[0] * ao, p[1] * ao, p[2] * ao], i * 3); surf.set([p[3] ?? 0.85, p[4] ?? 0], i * 2);
    }
    return { pos, nor, col, surf, idx: new Uint32Array(I) };
}
/** Several parts as one form; each part may carry `skin`, a function of a point → [[bone, weight] …]. */
export function weld(parts) {
    let n = 0, m = 0; for (const p of parts) { n += p.pos.length / 3; m += p.idx.length; } const moves = parts.some(p => p.skin);
    const o = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3), surf: new Float32Array(n * 2), idx: new Uint32Array(m) }; if (moves) { o.bone = new Uint8Array(n * 4); o.wt = new Float32Array(n * 4); }
    let v = 0, q = 0; for (const p of parts) {
        for (const k of ['pos', 'nor', 'col']) o[k].set(p[k], v * 3); o.surf.set(p.surf, v * 2); for (let i = 0; i < p.idx.length; i++) o.idx[q + i] = p.idx[i] + v;
        if (moves) for (let i = 0, c = p.pos.length / 3; i < c; i++) { const w = p.skin(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); let s = 0; w.sort((a, b) => b[1] - a[1]); for (let k = 0; k < 4 && k < w.length; k++) s += w[k][1]; for (let k = 0; k < 4 && k < w.length; k++) { o.bone[(v + i) * 4 + k] = w[k][0]; o.wt[(v + i) * 4 + k] = w[k][1] / s; } }
        v += p.pos.length / 3; q += p.idx.length;
    }
    return o;
}

// ------------------------------------------------------------------ people
// bones: where each joint rests, and its parent
export const BONE = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, handL: 5, armR: 6, foreR: 7, handR: 8, legL: 9, shinL: 10, footL: 11, legR: 12, shinR: 13, footR: 14 };
export function skeleton(b = 1) {
    const s = 0.158 * (0.55 + 0.45 * b), l = 0.078 * (0.7 + 0.3 * b), J = [];
    J[0] = [0, 0.93, 0, -1]; J[1] = [0, 1.08, 0, 0]; J[2] = [0, 1.41, -0.005, 1];
    for (const [k, i] of [[-1, 3], [1, 6]]) { J[i] = [k * s, 1.335, 0, 1]; J[i + 1] = [k * (s + 0.095), 1.085, -0.012, i]; J[i + 2] = [k * (s + 0.155), 0.862, 0.012, i + 1]; }
    for (const [k, i] of [[-1, 9], [1, 12]]) { J[i] = [k * l, 0.9, 0, 0]; J[i + 1] = [k * l, 0.475, 0.012, i]; J[i + 2] = [k * l, 0.07, -0.012, i + 1]; }
    return J;
}
const segD = (x, y, z, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t); };
const only = b => () => [[b, 1]];

const SKIN = '#c98f6b';
/** o: { skin, hair, style, beard, age, kind, hat, hatCol, size, q, seed } → parts round the head's joint */
function headParts(o, J, q) {
    const S = rgb(o.skin || SKIN), Hc = rgb(o.hair || '#17120f'), L = mix(S, rgb('#8e2f2a'), 0.5), Bl = mix(S, rgb('#b5432f'), 0.35), k = (o.size || 1) * 1.13, cy = J[2][1] + 0.128 * k, cz = 0.012, out = [], W = only(BONE.head), style = o.style || 'bun', kind = o.kind || 'human', acc = rgb(o.accent || '#c8403a');
    const put = (f, lo, hi, st, paint, reach) => { const g = (x, y, z) => f(x / k, (y - cy) / k, (z - cz) / k) * k; const p = sculpt(g, lo.map((v, i) => v * k + (i === 1 ? cy : i === 2 ? cz : 0)), hi.map((v, i) => v * k + (i === 1 ? cy : i === 2 ? cz : 0)), st * q * k, (x, y, z, a, b, c) => paint(x / k, (y - cy) / k, (z - cz) / k, a, b, c), reach); p.skin = W; out.push(p); };
    if (kind === 'human') {
        const eyes = o.closed ? 0.0125 : 0;
        put((x, y, z) => {
            const ax = Math.abs(x);
            let d = sun(ell(x, y - 0.025, z + 0.012, 0.074, 0.092, 0.092), ell(x, y + 0.045, z - 0.022, 0.053, 0.062, 0.062), 0.045);
            if (d > 0.06 && y > -0.05) return d;
            d = sun(d, ell(ax - 0.041, y + 0.022, z - 0.05, 0.024, 0.02, 0.022), 0.03);
            d = sun(d, cone(ax, y, z, 0, 0.022, 0.079, 0.043, 0.024, 0.06, 0.011, 0.009), 0.018);
            d = cut(d, ell(ax - 0.03, y - 0.004, z - 0.089, 0.017, 0.010, 0.012), 0.012);
            d = sun(d, cone(x, y, z, 0, 0.012, 0.08, 0, -0.026, 0.096, 0.006, 0.0092), 0.010);
            d = sun(d, ell(ax - 0.0295, y - 0.003, z - 0.0665, 0.0155, 0.0125, 0.0135), 0.004);
            d = sun(d, ell(x, y + 0.057, z - 0.077, 0.021, 0.0085, 0.009), 0.005);
            d = cut(d, cone(ax, y, z, 0, -0.0578, 0.0885, 0.021, -0.0555 + (o.smile || 0) * 0.006, 0.077, 0.0016, 0.001), 0.003);
            d = sun(d, ell(x, y + 0.095, z - 0.062, 0.018, 0.014, 0.014), 0.02);
            d = sun(d, ell(ax - 0.077, y + 0.004, z + 0.008, 0.008, 0.027, 0.016), 0.008);
            return sun(d, cone(x, y, z, 0, -0.06, -0.012, 0, -0.2, -0.02, 0.043, 0.05), 0.03);
        }, [-0.1, -0.2, -0.12], [0.1, 0.14, 0.125], 0.0058, (x, y, z) => {
            const ax = Math.abs(x); let c = mix(S, Bl, 0.7 * Math.exp(-((ax - 0.045) ** 2 + (y + 0.025) ** 2) / 0.0005) * smooth(0, 0.05, z)), ro = 0.56;
            if (z > 0.04) {
                const ex = (ax - 0.0295) / 0.0125, ey = (y - 0.0025) / (eyes ? 0.0018 : 0.0062), r = ex * ex + ey * ey;
                if (r < 1) { const ir = Math.hypot(ax - 0.0295, (y - 0.0025) * 1.05); c = eyes ? Hc : ir < 0.0066 ? rgb('#1c0f09') : rgb('#e9dfd0'); ro = 0.2; } else if (r < 1.75 && y > -0.001) c = dim(Hc, 0.8);
                c = mix(c, L, smooth(0.0115, 0.006, Math.abs(y + 0.057)) * smooth(0.024, 0.017, ax) * smooth(0.055, 0.066, z));
                c = mix(c, Hc, 0.88 * smooth(0.0058, 0.0028, Math.abs(y - 0.0285 - (0.04 - Math.abs(ax - 0.03)) * 0.08)) * smooth(0.011, 0.016, ax) * smooth(0.05, 0.043, ax));
            }
            if (o.beard && y < -0.03 && z > -0.01) c = mix(c, Hc, o.beard * smooth(-0.035, -0.06, y) * smooth(0.028, 0.034, Math.hypot(ax * 0.9, (y + 0.058) * 2.4)));
            return [...dim(c, 0.95 + 0.1 * noise(x * 160 + 99, y * 160 + 99)), ro];
        }, 0.02);
        if (style !== 'none') {
            const strand = (x, y, z) => { const a = Math.atan2(x, -z); return 0.0035 * ridged(a * 9 + 30, y * 14 + 7) + 0.002 * noise(a * 46 + 190, y * 20 + 40); };
            put((x, y, z) => {
                const ax = Math.abs(x); let d = ell(x, y - 0.03, z + 0.016, 0.083, 0.1, 0.1); const line = z - 0.056 + (y - 0.076) * -1.15 + ax * 0.35 + 0.006 * noise(x * 90 + 20, 4); d = cut(d, -line * 0.65, 0.006);
                if (style === 'bun') { d = sun(d, ell(x, y - 0.142, z + 0.03, 0.038, 0.032, 0.038), 0.012); d = sun(d, ell(ax - 0.074, y - 0.01, z + 0.02, 0.018, 0.05, 0.04), 0.02); }
                if (style === 'topknot') { d = cut(d, ell(x, y - 0.13, z - 0.045, 0.05, 0.05, 0.075), 0.01); d = sun(d, cone(x, y, z, 0, 0.13, -0.075, 0, 0.142, 0.03, 0.013, 0.011), 0.01); }
                if (style === 'long') { d = sun(d, ell(x, y + 0.13, z + 0.062, 0.076, 0.24, 0.032), 0.03); d = sun(d, cone(ax, y, z, 0.076, 0.03, 0.016, 0.082, -0.15, 0.012, 0.014, 0.008), 0.014); }
                if (style === 'tied') { d = sun(d, cone(x, y, z, 0, 0.03, -0.1, 0, -0.2, -0.13, 0.028, 0.012), 0.02); }
                if (style === 'bob') { d = sun(d, ell(ax - 0.062, y + 0.03, z + 0.024, 0.032, 0.062, 0.066), 0.03); d = sun(d, ell(x, y - 0.062, z - 0.05, 0.07, 0.036, 0.034), 0.03); }
                if (style === 'wild') d -= 0.03 * Math.pow(ridged(x * 26 + 40, y * 26 + z * 20 + 40, 2), 3) * smooth(0, 0.08, y);
                if (style === 'mizura') d = sun(d, ell(ax - 0.092, y + 0.03, z, 0.016, 0.042, 0.02), 0.01);
                return d - strand(x, y, z) + 0.003;
            }, [-0.13, -0.38, -0.17], [0.13, 0.2, 0.11], 0.0074, (x, y, z) => { const a = Math.atan2(x, -z); let c = mix(Hc, rgb('#a39a8c'), (o.age || 0) * noise(a * 30 + 50, y * 6 + 30)); if ((style === 'bun' && Math.abs(y - 0.12) < 0.006) || (style === 'tied' && Math.abs(y - 0.005) < 0.012 && z < -0.09)) c = acc; return [...dim(c, 0.65 + 0.9 * ridged(a * 9 + 30, y * 14 + 7)), 0.42]; }, 0.03);
        }
    } else if (kind === 'cat' || kind === 'fox') {
        const fox = kind === 'fox', main = rgb(fox ? '#d08a48' : '#1d1a22'), low = rgb(fox ? '#f3ead8' : '#2c2833'), iris = rgb(o.accent || '#5aa8ff');
        put((x, y, z) => { const ax = Math.abs(x); let d = ell(x, y, z, 0.092, 0.082, 0.085); d = sun(d, ell(x, y + 0.028, z - 0.075, fox ? 0.03 : 0.036, 0.026, fox ? 0.058 : 0.032), 0.03); const e = cone(ax, y, z, 0.05, 0.055, -0.005, 0.07, 0.15, -0.01, 0.036, 0.004); d = sun(d, Math.max(e, -(cone(ax, y, z, 0.052, 0.065, 0.026, 0.07, 0.14, 0.012, 0.02, 0.002))), 0.012); d = sun(d, cone(x, y, z, 0, -0.05, -0.02, 0, -0.18, -0.02, 0.045, 0.05), 0.03); return d - 0.003 * noise(x * 120 + 50, y * 120 + z * 90 + 90); },
            [-0.12, -0.19, -0.1], [0.12, 0.17, 0.15], 0.0066, (x, y, z) => { const ax = Math.abs(x); let c = mix(main, low, smooth(0.005, -0.03, y) * smooth(-0.02, 0.05, z)), ro = 0.8; const r = Math.hypot((ax - 0.036) / 0.0165, (y - 0.012) / 0.012); if (z > 0.045 && r < 1) { c = Math.abs(ax - 0.036) < 0.0035 ? [0, 0, 0] : iris; ro = 0.15; } if (z > (fox ? 0.125 : 0.1) && y < -0.008 && y > -0.03) c = rgb('#3a1c1c'); if (y > 0.075 && z > 0.004 && ax > 0.035) c = mix(c, rgb('#c98078'), 0.6); if (fox && y > 0.12) c = rgb('#2a1a14'); return [...dim(c, 0.8 + 0.4 * noise(x * 150 + 90, y * 90 + z * 120 + 90)), ro]; }, 0.03);
    } else if (kind === 'gear' || kind === 'crab') {
        const brass = rgb('#b98a3a'), dark = rgb('#4a3a2c'), glow = rgb(o.accent || '#ffb84a');
        put((x, y, z) => { const ax = Math.abs(x), a = Math.atan2(z, x); let d = kind === 'gear' ? drum(x, y, z, 0.082, 0.085, 0.02) : ell(x, y, z, 0.1, 0.085, 0.095); d = sun(d, ring(x, y - 0.04, z, 0.084, 0.008), 0.004); d = Math.min(d, Math.max(Math.hypot(x, z) - 0.108 - 0.012 * smooth(-0.3, 0.3, Math.sin(a * 12)), Math.abs(y - 0.092) - 0.012)); d = Math.min(d, cone(x, y, z, 0, 0.1, 0, 0, 0.16, 0, 0.022, 0.018) - 0.004 * Math.sin(y * 380 + a)); d = Math.min(d, Math.max(Math.abs(Math.hypot(ax - 0.034, y - 0.004) - 0.021) - 0.006, Math.abs(z - 0.088) - 0.014)); return Math.min(d, cone(x, y, z, 0, -0.08, 0, 0, -0.18, -0.01, 0.034, 0.045)); },
            [-0.13, -0.19, -0.13], [0.13, 0.19, 0.13], 0.0062, (x, y, z) => { const r = Math.hypot(Math.abs(x) - 0.034, y - 0.004); if (z > 0.06 && r < 0.017) return [...dim(glow, 1.6), 0.2, 0]; const n = fbm(x * 30 + 50, y * 30 + z * 20 + 50); return [...dim(mix(brass, dark, smooth(0.45, 0.7, n)), 0.7 + 0.6 * n), 0.34, 0.85]; }, 0.03);
    } else if (kind === 'paper') {
        put((x, y, z) => { const ax = Math.abs(x); let d = Math.max(box(x, y, z, 0.085, 0.075, 0.012, 0.002), (ax + y - 0.12) * 0.7); d = Math.min(d, Math.max(Math.abs(z - (ax - 0.06) * 0.6) - 0.004, y - 0.16 + ax * 1.1, 0.05 - y)); return Math.min(d, box(x, y + 0.11, z, 0.02, 0.05, 0.006)); }, [-0.12, -0.18, -0.06], [0.12, 0.18, 0.08], 0.0062, (x, y, z) => { const eye = Math.hypot(Math.abs(x) - 0.032, y - 0.005) < 0.0085 && z > 0; const seal = y > 0.05 && Math.abs(x) < 0.02 && z > 0; return [...(eye ? rgb('#1a1512') : seal ? acc : rgb('#f6f1e4')), 0.9]; }, 0.03);
    }
    // ---- hats
    const hat = o.hat || 'none', hc = rgb(o.hatCol || '#caa56a');
    if (hat === 'kasa') put((x, y, z) => { const r = Math.hypot(x, z + 0.01), s = 0.125 - r * 0.42 - 0.35 * r * r; return Math.max(Math.abs(y - 0.02 - s) * 0.85 - 0.004, r - 0.245) - 0.0016 * Math.sin(Math.atan2(z, x) * 40); }, [-0.26, 0, -0.27], [0.26, 0.17, 0.25], 0.0085, (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); return [...dim(hc, 0.6 + 0.3 * Math.abs(Math.sin(r * 160)) + 0.3 * noise(a * 20 + 90, r * 30)), 0.85]; }, 0.04);
    if (hat === 'eboshi') put((x, y, z) => { const t = clamp((y - 0.06) / 0.2); return Math.max(ell(x, y - 0.13, z + 0.02 + t * 0.03, 0.068 - t * 0.012, 0.15, 0.085 - t * 0.02), 0.075 - y + z * 0.3) + 0.004 * Math.sin(y * 60 + z * 20); }, [-0.1, 0.03, -0.17], [0.1, 0.3, 0.1], 0.008, () => [...rgb('#14110f'), 0.45]);
    if (hat === 'hachimaki') put((x, y, z) => { const r = Math.hypot(x / 0.082, (z + 0.012) / 0.101); return Math.min(Math.hypot((r - 1) * 0.09, (y - 0.062 - z * 0.08) * 0.42) - 0.0075, cone(x, y, z, 0.012, 0.066, 0.092, 0.05, 0.1, 0.1, 0.008, 0.005), cone(x, y, z, 0.01, 0.066, 0.092, 0.055, 0.075, 0.1, 0.008, 0.005)); }, [-0.11, 0.02, -0.13], [0.11, 0.13, 0.12], 0.0062, () => [...rgb('#f2ede0'), 0.9]);
    if (hat === 'hokamuri') put((x, y, z) => { let d = ell(x, y - 0.012, z + 0.012, 0.094, 0.122, 0.108); d = cut(d, -(0.03 - z + Math.abs(y) * 0.25), 0.01); return sun(d, ell(x, y + 0.1, z - 0.04, 0.03, 0.02, 0.03), 0.01) - 0.002 * Math.sin(y * 90 + x * 40); }, [-0.12, -0.14, -0.14], [0.12, 0.15, 0.1], 0.0072, (x, y) => [...(Math.abs(((y * 26 + 9) % 1) - 0.5) < 0.16 ? rgb('#f2ede0') : rgb('#34507a')), 0.9]);
    if (hat === 'flightcap') put((x, y, z) => { const ax = Math.abs(x); let d = ell(x, y - 0.024, z + 0.014, 0.09, 0.106, 0.106); d = cut(d, -(0.052 - z - Math.max(0, y - 0.05) * 0.8), 0.008); d = sun(d, ell(ax - 0.082, y + 0.04, z, 0.016, 0.055, 0.035), 0.02); return Math.min(d, Math.max(Math.abs(Math.hypot(ax - 0.034, y - 0.083) - 0.026) - 0.007, Math.abs(z - 0.082) - 0.014)); }, [-0.12, -0.12, -0.14], [0.12, 0.16, 0.12], 0.0068, (x, y, z) => { const lens = Math.hypot(Math.abs(x) - 0.034, y - 0.083); return lens < 0.034 && z > 0.05 ? (lens < 0.02 ? [...rgb('#7fb8c8'), 0.1] : [...rgb('#b98a3a'), 0.3, 0.9]) : [...dim(rgb(o.hatCol || '#6a4a30'), 0.8 + 0.4 * noise(x * 60 + 90, y * 60 + 90)), 0.6]; });
    if (hat === 'crown') put((x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z + 0.012); return Math.max(Math.abs(r - 0.078) - 0.004, 0.09 - y, y - 0.13 - 0.045 * Math.pow(Math.abs(Math.sin(a * 2.5)), 2)); }, [-0.1, 0.07, -0.11], [0.1, 0.19, 0.09], 0.0058, () => [...rgb('#d9ab3a'), 0.25, 0.95]);
    if (hat === 'pins') put((x, y, z) => { const ax = Math.abs(x); return Math.min(cone(ax, y, z, 0.03, 0.12, -0.02, 0.12, 0.15, -0.01, 0.003, 0.004), Math.hypot(ax - 0.12, y - 0.15, z + 0.01) - 0.01, Math.hypot(ax - 0.05, y - 0.125, z - 0.03) - 0.014); }, [-0.14, 0.1, -0.05], [0.14, 0.17, 0.06], 0.0056, x => [...(Math.abs(x) < 0.07 ? acc : rgb('#d9ab3a')), 0.3, 0.7]);
    return out;
}

const PATTERN = {
    none: () => 0, stripes: a => (Math.abs(((a * 7 + 50) % 1) - 0.5) < 0.13 ? 1 : 0),
    kasuri: (a, y) => { const u = (a * 4 + 40) % 1, v = (y * 11 + 40 + Math.floor(a * 4 + 40) * 0.5) % 1; return (Math.abs(u - 0.5) < 0.24 && Math.abs(v - 0.5) < 0.09) || (Math.abs(u - 0.5) < 0.07 && Math.abs(v - 0.5) < 0.3) ? 0.9 : 0; },
    arrows: (a, y) => { const u = (a * 4 + 40) % 1, v = (y * 8 + Math.abs(u - 0.5) * 1.2 + 40) % 1; return v < 0.42 === ((Math.floor(a * 4 + 40) & 1) === 0) ? 0.85 : 0; },
    stars: (a, y) => { const u = (a * 3 + 40) % 1 - 0.5, v = (y * 9 + 40 + (Math.floor(a * 3 + 40) & 1) * 0.5) % 1 - 0.5, r = Math.hypot(u, v); return r < 0.13 + 0.05 * Math.cos(Math.atan2(v, u) * 5) ? 1 : 0; },
    bolts: (a, y) => { const u = (a * 2.4 + 40) % 1, v = (y * 7 + 40) % 1; return Math.abs(u - 0.5 - (Math.abs(v - 0.5) - 0.25) * 0.9) < 0.07 ? 1 : 0; },
    snow: (a, y) => { const u = (a * 3 + 40) % 1 - 0.5, v = (y * 9 + 40 + (Math.floor(a * 3 + 40) & 1) * 0.5) % 1 - 0.5, r = Math.hypot(u, v), t = Math.atan2(v, u); return r < 0.3 && Math.abs(Math.sin(t * 3)) < 0.24 ? 1 : 0; },
    spiral: (a, y) => { const u = (a * 2.2 + 40) % 1 - 0.5, v = (y * 6 + 40) % 1 - 0.5, r = Math.hypot(u, v), t = Math.atan2(v, u) / 6.283; return r < 0.42 && ((r * 7 - t + 9) % 1) < 0.4 ? 1 : 0; },
    checks: (a, y) => (((Math.floor(a * 5 + 40) + Math.floor(y * 13)) & 1) ? 0.9 : 0),
    zig: (a, y, h) => { const k = (h - 0.02) / 0.1; return k > 0 && k < 1 && (k < 0.12 || k > 0.88 || Math.abs(k - 0.2 - Math.abs(((a * 1.6 + 40) % 1) - 0.5) * 1.2) < 0.1) ? 1 : 0; }
};
// garment → how it hangs: hem, half-widths at the hem, sleeve openings, what shows below
const CUT = {
    kimono: { hem: 0.085, x: 0.165, z: 0.135, sleeve: 0.13, reach: 0.92, obi: 0.075, fold: 0.7, taper: 0.92 },
    robe: { hem: 0.09, x: 0.24, z: 0.2, sleeve: 0.2, reach: 1.0, obi: 0.018, fold: 1.3, taper: 1 },
    hakama: { hem: 0.09, x: 0.25, z: 0.185, sleeve: 0.12, reach: 0.9, obi: 0.03, fold: 1.5, taper: 1.05, skirt: true },
    short: { hem: 0.68, x: 0.185, z: 0.145, sleeve: 0.085, reach: 0.72, obi: 0.03, fold: 0.6, taper: 1, legs: true },
    coat: { hem: 0.62, x: 0.19, z: 0.15, sleeve: 0.056, reach: 0.95, obi: 0, fold: 0.6, taper: 1, legs: true, west: true },
    tunic: { hem: 0.42, x: 0.2, z: 0.165, sleeve: 0.066, reach: 0.8, obi: 0.02, fold: 1.1, taper: 1, legs: true, bare: true }
};

/**
 * A person, resting with the arms at the sides, ready to be posed.
 * o: { garment, main, sub, legs, accent, trim, pattern, build, skin, hair, style, beard, age, kind, hat, hatCol, size,
 *      apron, barefoot, back, scarf, prop, wheels, seed, q }
 */
export function person(o) {
    const g = CUT[o.garment] || CUT.kimono, b = o.build || 1, q = o.q || 1, seed = o.seed || 1, J = skeleton(b), parts = headParts(o, J, Math.min(q, 1.45)), M = rgb(o.main || '#4e6a8a'), S = rgb(o.sub || '#2c2a2a'), T = rgb(o.trim || o.sub || '#2c2a2a'), A = rgb(o.accent || '#c8403a'), Lg = rgb(o.legs || o.sub || '#2b3a5e'), Sk = rgb(o.skin || SKIN), pat = PATTERN[o.pattern] || PATTERN.none, metal = o.kind === 'gear' || o.kind === 'crab';
    const seg = { 0: [[0, 0.86, 0], [0, 1.0, 0]], 1: [[0, 1.12, 0], [0, 1.36, 0]] }; for (const i of [3, 6]) { seg[i] = [J[i], J[i + 1]]; seg[i + 1] = [J[i + 1], J[i + 2]]; } for (const i of [9, 12]) { seg[i] = [[J[i][0], 0.84, 0], J[i + 1]]; seg[i + 1] = [J[i + 1], J[i + 2]]; }
    const by = (...bones) => (x, y, z) => bones.map(k => { const d = segD(x, y, z, ...seg[k]) + 0.02; return [k, 1 / (d * d * d * d)]; });
    const bx = 0.62 + 0.38 * b, bz = 0.55 + 0.45 * b, sh = J[6][0];
    // ---- the garment's body
    const rx = t => lerp(0.152 * bx, g.x * bx * g.taper, smooth(0, 1, t)), rz = t => lerp(0.112 * bz, g.z * bz * g.taper, smooth(0, 1, t));
    const body = (x, y, z) => {
        const a = Math.atan2(z, x); let d = sun(ell(x, y - 1.18, z + 0.004, 0.146 * bx, 0.21, 0.1 * bz), cone(Math.abs(x), y, z, 0.02, 1.368, -0.016, sh * 0.84, 1.322, -0.008, 0.052, 0.05), 0.06);
        if (b > 1.1) d = sun(d, ell(x, y - 1.06, z - 0.02, 0.17 * bx, 0.13, 0.135 * bz), 0.06);
        const t = clamp((1.0 - y) / (1.0 - g.hem)), X = rx(t), Z = rz(t), f = g.fold * t * (0.012 * Math.sin(a * (g.skirt ? 14 : 8) + 5 * noise(a * 1.5 + 20 + seed, y * 2 + 3) + seed) + 0.006 * Math.sin(a * 19 + seed * 3 + y * 5));
        let s = (Math.hypot(x / X, z / Z) - 1) * Math.min(X, Z) * 0.92 - f; s = Math.max(s, y - 1.02, g.hem - y); if (g.skirt) s = cut(s, ell(x, y - g.hem, z - 0.1, 0.02, 0.32, 0.3), 0.02); d = sun(d, s, 0.05);
        const belt = Math.exp(-((y - 1.02) ** 2) / 0.012); d -= (belt * 0.01 + 0.002) * (ridged(a * 3.2 + 20 + seed, y * 5 + 9) - 0.6) + 0.011 * (ridged((x + y) * 7 + 30 + seed, (y - x) * 4 + z * 5 + 20) - 0.6) * (0.4 + smooth(0.1, 0.18, Math.abs(x)));
        if (g.obi > 0.05) { const w = Math.max(Math.abs(y - 1.0) - g.obi, 0); d = Math.min(d, Math.max((Math.hypot(x / (0.166 * bx), z / (0.128 * bz)) - 1) * 0.13, Math.abs(y - 1.0) - g.obi) - 0.004 + w * 0); if (o.bow !== false) d = Math.min(d, box(x, y - 1.02, z + 0.135 * bz, 0.075, 0.07, 0.035, 0.02)); }
        else if (g.obi) d = Math.min(d, Math.hypot((Math.hypot(x / (0.162 * bx), z / (0.124 * bz)) - 1) * 0.13, (y - 1.01) * 0.8) - g.obi * 0.9 - 0.002 * Math.sin(a * 46 + y * 190), g.west ? 9 : cone(x, y, z, 0.04, 1.01, 0.128 * bz, 0.05, 0.84, 0.15 * bz, 0.009, 0.007));
        if (z > 0 && y > g.hem) { const ex = y > 1.02 ? lerp(-0.08, 0.08, clamp((1.42 - y) / 0.4)) : 0.08 + (1.02 - y) * 0.06; if (!g.skirt || y > 1) d += 0.006 * smooth(0.0, 0.012, ex - x + 0.012) * smooth(0.05, 0.02, ex - x); }
        d = cut(d, cone(x, y, z, 0, 1.45, 0, 0, g.west ? 1.36 : 1.31, 0.125, 0.05, 0.012), 0.012);
        if (o.apron) d = Math.min(d, Math.max(Math.abs((Math.hypot(x / (X * 1.03), z / (Z * 1.06)) - 1) * 0.15) - 0.005, Math.abs(x) - 0.125, y - 1.0, 0.45 - y, -z));
        return d;
    };
    const P1 = sculpt(body, [-0.33 * bx, g.hem - 0.02, -0.3 * bz], [0.33 * bx, 1.44, 0.3 * bz], 0.0135 * q, (x, y, z) => {
        const a = Math.atan2(z, x), low = g.skirt && y < 1.0; let c = low ? S : M, ro = metal ? 0.4 : 0.92, me = metal ? 0.5 : 0; const m = pat(a, y, y - g.hem); if (!low && m) c = mix(c, o.garment === 'tunic' ? T : mix(T, A, o.pattern === 'stars' || o.pattern === 'bolts' || o.pattern === 'snow' ? 1 : 0), m);
        if (o.garment === 'tunic') c = mix(c, T, PATTERN.zig(a, y, y - g.hem) * 0.92);
        const ex = lerp(-0.08, 0.08, clamp((1.42 - y) / 0.4)); if (z > 0 && y > 1.02 && (Math.abs(x - ex) < 0.017 || (Math.abs(x + ex) < 0.017 && x > ex - 0.02))) c = g.west ? mix(M, S, 0.5) : g.skirt || o.garment === 'kimono' ? rgb('#efe8da') : T;
        if (g.obi > 0.05 && Math.abs(y - 1.0) < g.obi + 0.012 && !low) { c = mix(S, A, Math.abs(y - 1.0) < 0.01 ? 0.9 : 0.12 * Math.sin(a * 24)); ro = 0.6; } else if (g.obi && Math.abs(y - 1.01) < 0.022 && !g.west) c = mix(rgb('#cbb894'), S, g.skirt ? 1 : 0.2);
        if (g.west && z > 0 && y > 0.7 && y < 1.3 && Math.hypot(x - 0.02, ((y * 9 + 9) % 1 - 0.5) / 9) < 0.011) { c = rgb('#d9ab3a'); ro = 0.3; me = 0.9; }
        if (o.apron && z > 0 && y < 1.0 && y > 0.45 && Math.abs(x) < 0.126) c = rgb(o.apron);
        return [...dim(c, 0.86 + 0.28 * fbm(x * 11 + 20, y * 11 + z * 6 + 20)), ro, me];
    }, 0.07); P1.skin = by(0, 1, 9, 12, ...(g.legs ? [] : [10, 13])); parts.push(P1);
    // ---- sleeves and hands
    for (const [k, i] of [[-1, 3], [1, 6]]) {
        const [s, e, w] = [J[i], J[i + 1], J[i + 2]].map(q => q.slice(0, 3)), end = [lerp(e[0], w[0], g.reach), lerp(e[1], w[1], g.reach), lerp(e[2], w[2], g.reach)], wide = g.sleeve;
        const arm = (x, y, z) => { let d = cone(x, y, z, s[0] * 0.9, s[1] + 0.002, s[2], ...e, 0.062, 0.05); const t = clamp((e[1] - y) / (e[1] - end[1])), z0 = lerp(e[2], end[2], t), x0 = lerp(e[0], end[0], t); if (wide > 0.07) { const Z = lerp(0.055, wide, smooth(-0.3, 0.8, t)), X = 0.05; let f = (Math.hypot((x - x0) / X, (z - z0 + (Z - 0.06) * 0.72) / Z) - 1) * X; f = Math.max(f, end[1] - y, y - 1.2) - 0.004 * Math.sin(y * 40 + z * 26 + seed); d = sun(d, f, 0.03); d = cut(d, ell(x - end[0], y - end[1], z - end[2] + (Z - 0.06) * 0.72, 0.035, 0.05, Z * 0.86), 0.006); } else d = sun(d, cone(x, y, z, ...e, ...end, 0.052, wide * 0.92), 0.03); return d - 0.008 * (ridged((x + y) * 9 + 30 + seed, (y - x) * 6 + z * 6 + 20) - 0.6); };
        const pa = sculpt(arm, [Math.min(s[0], w[0]) - 0.09, w[1] - 0.03, -0.42 * Math.max(1, wide / 0.15)], [Math.max(s[0], w[0]) + 0.09, 1.42, 0.1], 0.0125 * q, (x, y, z) => { const a = Math.atan2(z, x - e[0]) * 0.6; let c = M; const m = pat(a, y, 9); if (m) c = mix(c, mix(T, A, ['stars', 'bolts', 'snow'].includes(o.pattern) ? 1 : 0), m); if (y < end[1] + (g.west ? 0.02 : 0.028)) c = T; return [...dim(c, 0.86 + 0.28 * fbm(x * 11 + 40, y * 11 + z * 6 + 20)), metal ? 0.4 : 0.92, metal ? 0.5 : 0]; }, 0.05); pa.skin = (x, y, z) => { const r = by(i, i + 1)(x, y, z), t = smooth(0.1, 0.0, Math.hypot(x - s[0] * 0.75, y - s[1])); r.push([1, t * 9e4]); return r; }; parts.push(pa);
        const D = [w[0] - e[0], w[1] - e[1], w[2] - e[2]], l = Math.hypot(...D), u = D.map(v => v / l), pt = (a, c, n) => [w[0] + u[0] * a + n * k * -0.98, w[1] + u[1] * a, w[2] + u[2] * a + c], F = [];
        for (let f = 0; f < 4; f++) { const c = (1.5 - f) * 0.0165, L = [0.032, 0.038, 0.036, 0.027][f]; F.push([pt(0.07, c, 0), pt(0.07 + L, c, 0.007), 0.0098, 0.0088], [pt(0.07 + L, c, 0.007), pt(0.07 + L * 1.75, c, 0.022), 0.0088, 0.0072]); } F.push([pt(0.02, 0.024, 0.004), pt(0.052, 0.043, 0.014), 0.0125, 0.0098], [pt(0.052, 0.043, 0.014), pt(0.08, 0.04, 0.024), 0.0098, 0.008]);
        const hand = (x, y, z) => { let d = cone(x, y, z, ...pt(-0.12, 0, 0), ...pt(0.015, 0, 0), 0.033, 0.022); for (const c of [-0.022, 0, 0.022]) d = sun(d, cone(x, y, z, ...pt(0.015, 0, 0), ...pt(0.07, c, 0), 0.019, 0.013), 0.012); for (const [p, r, r0, r1] of F) d = sun(d, cone(x, y, z, ...p, ...r, r0, r1), 0.005); return d; };
        const c = pt(0.0, 0, 0), ph = sculpt(hand, [c[0] - 0.075, c[1] - 0.16, c[2] - 0.07], [c[0] + 0.075, c[1] + 0.12, c[2] + 0.085], 0.0076 * q, (x, y, z) => { const h = o.kind === 'gear' || o.kind === 'crab' ? rgb('#b98a3a') : o.kind === 'fox' ? rgb('#d08a48') : o.kind === 'cat' ? rgb('#1d1a22') : o.kind === 'paper' ? rgb('#f6f1e4') : Sk; return [...dim(h, 0.9 + 0.2 * noise(x * 60 + 90, y * 60 + 90)), metal ? 0.35 : 0.6, metal ? 0.85 : 0]; }, 0.02); ph.skin = (x, y) => (y > w[1] + 0.03 ? [[i + 1, 1]] : [[i + 2, 1]]); parts.push(ph);
    }
    // ---- legs and feet
    if (o.wheels) { const f = (x, y, z) => Math.min(Math.max(Math.abs(Math.hypot(y - 0.09, z) - 0.075) - 0.014, Math.abs(Math.abs(x) - 0.13) - 0.015), Math.max(Math.hypot(y - 0.09, z) - 0.02, Math.abs(x) - 0.15)); const p = sculpt(f, [-0.17, 0, -0.1], [0.17, 0.19, 0.1], 0.009 * q, () => [...rgb('#2a1a12'), 0.4]); p.skin = only(0); parts.push(p); }
    else for (const i of [9, 12]) {
        const [h, n, a] = [J[i], J[i + 1], J[i + 2]].map(q => q.slice(0, 3)), r = g.legs && !g.bare ? (g.west ? 0.078 : 0.062) : 0.056;
        const leg = (x, y, z) => { let d = 9; if (g.legs) { d = cone(x, y, z, h[0], 0.86, 0, ...n, 0.088 * bx, r * 1.05); d = sun(d, cone(x, y, z, ...n, a[0], g.west ? 0.05 : 0.09, a[2], r, g.west ? 0.068 : 0.04), 0.03); if (!g.west) d = sun(d, ell(x - n[0], y - 0.33, z + 0.022, 0.05, 0.12, 0.052), 0.03); d -= g.bare ? 0 : 0.006 * (ridged(x * 12 + 30, y * 14 + z * 8 + 30) - 0.5); } d = sun(d, cone(x, y, z, a[0], 0.15, a[2], a[0], 0.06, a[2] - 0.01, 0.036, 0.04), 0.02); d = sun(d, cone(x, y, z, a[0], 0.058, a[2] - 0.03, a[0] * 1.1, 0.04, a[2] + 0.13, 0.038, 0.03), 0.025); if (!o.barefoot) d = Math.min(d, box(x - a[0] * 1.05, y - 0.012, z - a[2] - 0.05, 0.046, 0.013, 0.125, 0.012)); return Math.max(d, -y); };
        const st = rgb(g.west ? '#2a211c' : '#f0ebdf'), p = sculpt(leg, [h[0] - 0.13 * bx, -0.004, -0.12], [h[0] + 0.13 * bx, g.legs ? 0.9 : 0.2, 0.19], 0.0112 * q, (x, y, z) => { let c = g.legs && !g.bare ? Lg : Sk, ro = 0.9; if (y < 0.13) c = o.barefoot ? Sk : g.bare ? rgb('#4a3524') : st; if (y < 0.027 && !o.barefoot) c = rgb(g.west ? '#17120f' : '#b89a62'); if (!g.west && !o.barefoot && y > 0.04 && y < 0.11 && z > a[2] + 0.02 && Math.abs(Math.abs(x - a[0]) - (0.1 - z) * 0.35) < 0.008) c = A; if (g.west && y < 0.13) ro = 0.35; return [...dim(c, 0.9 + 0.2 * noise(x * 40 + 40, y * 40 + 90)), ro]; }, 0.04); p.skin = (x, y, z) => (y < 0.1 ? [[i + 2, 1]] : by(i, i + 1)(x, y, z)); parts.push(p);
    }
    // ---- what is worn over it
    const extra = (f, lo, hi, st, paint, bone) => { const p = sculpt(f, lo, hi, st * q, paint); p.skin = only(bone); parts.push(p); };
    if (o.scarf === 'scarf') extra((x, y, z) => Math.min(ring(x, (y - 1.4 - z * 0.12) * 0.7, z / 1.05, 0.066, 0.026), box(x - 0.045, y - 1.24, z - 0.115, 0.03, 0.13, 0.012, 0.01)) - 0.003 * Math.sin(y * 70 + x * 60), [-0.12, 1.08, -0.12], [0.12, 1.46, 0.15], 0.0095, () => [...A, 0.95], 1);
    if (o.scarf === 'hire') extra((x, y, z) => { const t = Math.atan2(x, -(z + 0.12)); return Math.max(Math.abs(Math.hypot(x / 0.36, (y - 1.42) / 0.5) - 1) * 0.36 - 0.02, Math.abs(z + 0.17 + 0.03 * Math.sin(t * 5)) - 0.008); }, [-0.42, 0.88, -0.24], [0.42, 1.96, -0.1], 0.0125, () => [...mix(A, [1, 1, 1], 0.45), 0.5], 1);
    if (o.back === 'pack') extra((x, y, z) => Math.min(box(x, y - 1.18, z + 0.2 * bz, 0.13, 0.17, 0.085, 0.03), ring(x, (y - 1.39) * 0.8, z + 0.2, 0.05, 0.02)) - 0.004 * Math.sin(y * 50), [-0.17, 0.98, -0.32], [0.17, 1.44, -0.08], 0.0125, (x, y) => [...dim(Math.abs(y - 1.18) < 0.012 ? rgb('#3a2a1c') : rgb(o.packCol || '#a8834e'), 0.85 + 0.3 * noise(x * 30 + 30, y * 30 + 30)), 0.9], 1);
    if (o.back === 'shell') extra((x, y, z) => { const a = Math.atan2(y - 1.1, z + 0.2); return ell(x, y - 1.1, z + 0.2, 0.2, 0.24, 0.16) - 0.012 * Math.sin(Math.hypot(y - 1.1, z + 0.2) * 90 - a * 1); }, [-0.24, 0.82, -0.4], [0.24, 1.38, 0], 0.013, (x, y, z) => { const w = Math.hypot(x, y - 1.16) < 0.06 && z < -0.3; return w ? [...dim(A, 1.5), 0.2] : [...rgb('#e8e2d2'), 0.35]; }, 1);
    if (o.tail) extra((x, y, z) => { const t = clamp((-0.12 - z) / 0.4), cy = 0.86 - 0.2 * Math.sin(t * 3); return Math.hypot(x, y - cy) - lerp(0.02, o.tail === 'fox' ? 0.075 : 0.026, Math.sin(clamp(t * 1.15) * Math.PI) * (o.tail === 'fox' ? 1 : 0.4) + 0.2) + (t >= 1 ? (-0.52 - z) : 0); }, [-0.1, 0.55, -0.6], [0.1, 1.0, -0.08], 0.0125, (x, y, z) => [...(o.tail === 'fox' ? (z < -0.44 ? rgb('#f3ead8') : rgb('#d08a48')) : rgb('#1d1a22')), 0.9], 0);
    // ---- what is held, in the right hand (or both), standing off the wrist
    const w = J[8], R = (f, lo, hi, st, paint, bone = 8) => extra((x, y, z) => f(x - w[0], y - w[1] + 0.07, z - w[2] - 0.01), lo.map((v, i) => v + w[i] + (i === 1 ? -0.07 : i === 2 ? 0.01 : 0)), hi.map((v, i) => v + w[i] + (i === 1 ? -0.07 : i === 2 ? 0.01 : 0)), st, paint, bone), wood = (x, y, z) => [...dim(rgb('#8a6238'), 0.75 + 0.5 * ridged(x * 30 + 40, y * 9 + z * 40 + 40)), 0.8];
    if (o.prop === 'hammer') R((x, y, z) => Math.min(cone(x, y, z, 0, 0, -0.12, 0, 0, 0.24, 0.011, 0.011), box(x, y, z - 0.24, 0.032, 0.062, 0.032, 0.008)), [-0.05, -0.08, -0.15], [0.05, 0.08, 0.3], 0.008, (x, y, z) => (z - w[2] > 0.2 ? [...rgb('#5a5a60'), 0.35, 0.8] : wood(x, y, z)));
    if (o.prop === 'staff') R((x, y, z) => Math.hypot(x + 0.006 * Math.sin(z * 9), y + 0.006 * Math.cos(z * 7)) - 0.014 + (Math.abs(z) > 0.85 ? Math.abs(z) - 0.85 : 0), [-0.04, -0.04, -0.88], [0.04, 0.04, 0.88], 0.0105, wood);
    if (o.prop === 'lantern') R((x, y, z) => Math.min(cone(x, y, z, 0, 0, -0.05, 0, 0, 0.32, 0.007, 0.006), ell(x, y + 0.02, z - 0.44, 0.075, 0.075, 0.11) - 0.0025 * Math.sin((z) * 230), drum(x, z - 0.44, y + 0.02, 0.05, 0.11, 0.004) + 0.02), [-0.09, -0.11, -0.07], [0.09, 0.08, 0.57], 0.0085, (x, y, z) => { const d = z - w[2]; return d > 0.35 && d < 0.55 ? [...dim(rgb('#ffcf8a'), 1.5), 0.6] : wood(x, y, z); });
    if (o.prop === 'scroll' || o.prop === 'book' || o.prop === 'abacus' || o.prop === 'box') R((x, y, z) => (o.prop === 'scroll' ? Math.max(Math.hypot(x, y) - 0.022, Math.abs(z) - 0.16) : o.prop === 'box' ? Math.min(box(x + 0.05, y + 0.02, z - 0.1, 0.075, 0.09, 0.055, 0.008), Math.max(Math.abs(Math.hypot(x + 0.05, (z - 0.1) * 0.9) - 0.078) - 0.006, Math.abs(y + 0.02) - 0.012)) : box(x + 0.02, y + 0.01, z - 0.08, 0.016, 0.075, 0.13, 0.006)), [-0.16, -0.14, -0.18], [0.06, 0.1, 0.24], 0.0078, (x, y, z) => o.prop === 'box' ? [...(Math.abs(y - w[1] + 0.09) < 0.014 ? rgb('#c8403a') : rgb('#17110e')), 0.18] : o.prop === 'abacus' ? [...(Math.sin(z * 190) * Math.sin(y * 150) > 0.1 ? rgb('#1e1512') : rgb('#a87a44')), 0.5] : [...(Math.abs(z - w[2] - 0.08) > 0.12 ? A : rgb('#efe6d0')), 0.85]);
    if (o.prop === 'tray') R((x, y, z) => Math.min(Math.max(Math.hypot(x + w[0], z - 0.2) - 0.15, Math.abs(y) - 0.008), Math.max(Math.abs(Math.hypot(x + w[0], z - 0.2) - 0.03) - 0.005, Math.abs(y - 0.03) - 0.03)), [-w[0] - 0.17, -0.03, 0.02], [0.02, 0.08, 0.37], 0.009, (x, y) => [...(y > w[1] - 0.06 ? rgb('#e9e4d8') : rgb('#17110e')), 0.2], 1);
    if (o.prop === 'keys' || o.back === 'satchel') extra((x, y, z) => Math.min(box(x + 0.2 * bx, y - 0.86, z, 0.045, 0.085, 0.1, 0.02), Math.max(Math.abs(Math.hypot(x / 0.21, (y - 1.13) / 0.29) - 1) * 0.2 - 0.013 + Math.max(0, -(x + 0.3)), Math.abs(z - (y - 1.1) * 0.05) - 0.135 * bz + 0.02) + 0.004), [-0.28 * bx, 0.75, -0.14], [0.1, 1.44, 0.14], 0.0125, () => [...rgb(o.packCol || '#6a4a30'), 0.6], 1);
    return weld(parts);
}

// ------------------------------------------------------------------ four-legged friends, and birds
// bones: 0 body, 1 head, 2–5 legs (front left, front right, back left, back right), 6 tail
export function beastBones(o) { const L = o.long || 0.3, H = o.legs || 0.28, w = o.wide || 0.055; return [[0, H + 0.05, 0, -1], [0, H + 0.08, L * 0.52, 0], [-w, H, L * 0.42, 0], [w, H, L * 0.42, 0], [-w, H, -L * 0.42, 0], [w, H, -L * 0.42, 0], [0, H + 0.08, -L * 0.52, 0]]; }
export function beast(o) {
    const L = o.long || 0.3, H = o.legs || 0.28, w = o.wide || 0.055, fat = o.fat || 0.085, hs = o.head || 0.07, up = o.neck ?? 0.12, q = (o.q || 1) * (o.step || 0.0095), M = rgb(o.main || '#c9a06a'), S = rgb(o.sub || '#f0e6d2'), E = rgb('#120d0a'), J = beastBones(o), hy = J[1][1] + up, hz = J[1][2] + (o.fwd ?? 0.07), ear = o.ear ?? 0.06, sn = o.snout ?? 0.06;
    const fur = (x, y, z) => 0.004 * noise(x * 90 + 90, y * 90 + z * 60 + 90), paint = (x, y, z) => { const sp = o.spots ? smooth(0.55, 0.6, fbm(x * 9 + 40 + (o.seed || 0), y * 9 + z * 7 + 40)) : 0; let c = mix(M, S, Math.max(sp, smooth(H * 1.15, H * 0.9, y) * (o.belly ?? 0.7))); return [...dim(c, 0.8 + 0.4 * noise(x * 120 + 90, y * 60 + z * 120 + 90)), 0.9]; }, only1 = i => () => [[i, 1]], out = [];
    const body = sculpt((x, y, z) => sun(sun(ell(x, y - H - 0.05, z - L * 0.26, fat, fat * 1.12, L * 0.32), ell(x, y - H - 0.05, z + L * 0.26, fat * 0.95, fat * 1.05, L * 0.32), 0.08), cone(x, y, z, 0, J[1][1], J[1][2] - 0.04, 0, hy, hz - 0.02, fat * 0.72, hs * 0.72), 0.05) - fur(x, y, z), [-fat * 1.5, H - fat * 1.6, -L * 0.75], [fat * 1.5, hy + 0.05, hz + 0.1], q, paint); body.skin = (x, y, z) => { const t = smooth(J[1][1] - 0.01, hy, y) * smooth(J[1][2] - 0.08, J[1][2] + 0.02, z); return [[0, 1 - t], [1, t + 1e-6]]; }; out.push(body);
    const head = sculpt((x, y, z) => { const ax = Math.abs(x); let d = ell(x, y - hy, z - hz, hs * 0.92, hs * 0.9, hs); d = sun(d, cone(x, y, z, 0, hy - hs * 0.25, hz + hs * 0.6, 0, hy - hs * 0.42, hz + hs * 0.7 + sn, hs * 0.5, hs * 0.3), hs * 0.4); if (ear) d = sun(d, o.lop ? ell(ax - hs * 0.95, y - hy + 0.02, z - hz + 0.01, 0.016, ear, 0.03) : Math.max(cone(ax, y, z, hs * 0.5, hy + hs * 0.6, hz - 0.01, hs * (o.earOut ?? 0.75), hy + hs * 0.6 + ear, hz - 0.015, o.earW || 0.026, 0.006), -(z - hz + 0.045)), 0.012); if (o.mane) d = sun(d, ell(x, y - hy, z - hz + hs * 0.9, 0.02, hs * 1.3, hs * 0.9), 0.02); return d - fur(x, y, z); }, [-hs * 1.5 - 0.02, hy - hs * 1.3 - (o.lop ? ear : 0), hz - hs * 2], [hs * 1.5 + 0.02, hy + hs * 1.1 + ear, hz + hs * 1.4 + sn], q * 0.72, (x, y, z) => { const e = Math.hypot(Math.abs(x) - hs * 0.5, y - hy - hs * 0.12), front = z > hz + hs * 0.45; if (front && e < hs * 0.17) return [...E, 0.15]; if (z > hz + hs * 0.95 + sn && y > hy - hs * 0.42) return [...E, 0.3]; const c = paint(x, y, z); if (z > hz + hs * 0.6 && y < hy - hs * 0.1) return [...mix(M, S, o.belly ?? 0.7), 0.9]; return c; }); head.skin = only1(1); out.push(head);
    for (let i = 2; i < 6; i++) { const [x0, y0, z0] = J[i], back = i > 3, p = sculpt((x, y, z) => Math.max(sun(sun(cone(x, y, z, x0 * 0.9, H + 0.03, z0, x0, H * 0.52, z0 + (back ? -0.03 : 0.005), fat * (back ? 0.72 : 0.5), 0.022 * (H / 0.28)), cone(x, y, z, x0, H * 0.52, z0 + (back ? -0.03 : 0.005), x0, 0.025, z0, 0.02 * (H / 0.28), 0.015 * (H / 0.28)), 0.02), ell(x - x0, y - 0.018, z - z0 - 0.012, 0.02 * (H / 0.28), 0.02, 0.028 * (H / 0.28)), 0.015), -y), [x0 - fat * 0.9, -0.003, z0 - 0.1], [x0 + fat * 0.9, H + 0.1, z0 + 0.09], q, (x, y, z) => { const c = paint(x, y, z); return y < H * 0.3 && o.socks ? [...rgb(o.socks), 0.9] : c; }); p.skin = only1(i); out.push(p); }
    const tl = o.tail ?? 0.2, tp = sculpt((x, y, z) => { const t = clamp((J[6][2] - z) / tl), cy = J[6][1] + (o.curl ? 0.12 * Math.sin(t * 2.6) : -0.05 * t + (o.tailUp || 0) * t); return Math.hypot(x, y - cy) - lerp(0.02, 0.008, t) - (o.brush || 0) * Math.sin(t * Math.PI) + Math.max(0, J[6][2] - tl - z); }, [-0.07, J[6][1] - 0.14, J[6][2] - tl - 0.03], [0.07, J[6][1] + 0.22, J[6][2] + 0.03], q, (x, y, z) => (z < J[6][2] - tl * 0.75 && o.tip ? [...rgb(o.tip), 0.9] : paint(x, y, z))); tp.skin = only1(6); out.push(tp);
    return weld(out);
}
/** A bird standing, or flying with its wings out (one mesh; the wings flap by bone 1 and 2). */
export function bird(o) {
    const s = o.size || 1, M = rgb(o.main || '#6a4a30'), S = rgb(o.sub || '#f0e6d2'), T = rgb(o.tip || o.main || '#2a1a14'), q = 0.0075 * (o.q || 1) * Math.max(1, s * 0.8), leg = o.legs ?? 0.03, neck = o.neck || 0, y0 = (leg + 0.045) * s, out = [];
    const b = sculpt((x, y, z) => { let d = ell(x, y - y0, z, 0.036 * s, 0.038 * s, 0.062 * s); d = sun(d, cone(x, y, z, 0, y0 + 0.01 * s, 0.045 * s, 0, y0 + (0.045 + neck) * s, (0.06 + neck * 0.3) * s, 0.024 * s, 0.018 * s), 0.02 * s); d = sun(d, ell(x, y - y0 - (0.052 + neck) * s, z - (0.066 + neck * 0.3) * s, 0.024 * s, 0.024 * s, 0.027 * s), 0.01 * s); d = sun(d, cone(x, y, z, 0, y0 + (0.05 + neck) * s, (0.085 + neck * 0.3) * s, 0, y0 + (0.044 + neck) * s, (0.108 + neck * 0.3 + (o.bill || 0)) * s, 0.009 * s, 0.002 * s), 0.004 * s); d = sun(d, box(x, y - y0 - 0.005 * s, z + 0.092 * s, 0.018 * s, 0.006 * s, 0.045 * s, 0.004 * s), 0.02 * s); if (leg > 0.01) d = Math.min(d, cone(Math.abs(x), y, z, 0.014 * s, y0 - 0.02 * s, 0, 0.015 * s, 0, 0.004 * s, 0.0035 * s, 0.003 * s)); return d; }, [-0.05 * s, -0.005, -0.15 * s], [0.05 * s, y0 + (0.095 + neck) * s, (0.13 + neck * 0.3 + (o.bill || 0)) * s], q, (x, y, z) => { const hy = y0 + (0.055 + neck) * s, hz = (0.072 + neck * 0.3) * s; if (Math.hypot(Math.abs(x) - 0.018 * s, y - hy, z - hz) < 0.0075 * s) return [0, 0, 0, 0.1]; if (z > hz + 0.02 * s) return [...rgb(o.beak || '#d9a03a'), 0.5]; if (o.cap && y > hy + 0.006 * s) return [...rgb(o.cap), 0.8]; if (y < y0 - 0.03 * s) return [...rgb(o.beak || '#5a4030'), 0.8]; return [...dim(mix(S, M, smooth(-0.012 * s, 0.012 * s, y - y0 + 0.01 * s)), 0.85 + 0.3 * noise(x * 200 + 90, z * 90 + 90)), 0.85]; }); b.skin = only(0); out.push(b);
    const span = (o.span || 0.13) * s; for (const k of [-1, 1]) { const w = sculpt((x, y, z) => { const t = clamp((x * k - 0.02 * s) / span); return Math.max(Math.abs(y - y0 - 0.018 * s - 0.02 * s * Math.sin(t * 2.4)) - 0.0045 * s, Math.abs(z + 0.012 * s + t * 0.03 * s) - lerp(0.05, 0.016, t * t) * s * (1 + 0.1 * Math.sin(t * 40)), x * k - 0.02 * s - span, 0.012 * s - x * k); }, k < 0 ? [-span - 0.03 * s, y0 - 0.02 * s, -0.11 * s] : [0, y0 - 0.02 * s, -0.11 * s], k < 0 ? [0, y0 + 0.07 * s, 0.06 * s] : [span + 0.03 * s, y0 + 0.07 * s, 0.06 * s], q, x => [...mix(M, T, smooth(span * 0.5, span * 0.8, Math.abs(x))), 0.85]); w.skin = only(k < 0 ? 1 : 2); out.push(w); }
    return weld(out);
}
export const birdBones = o => { const s = o.size || 1, y = ((o.legs ?? 0.03) + 0.06) * s; return [[0, 0, 0, -1], [-0.02 * s, y, 0, 0], [0.02 * s, y, 0, 0]]; };
/** Koi, carp streamers' cousins, and the great ones that cross the sky: bones along the back 0–3. */
export function fish(o) {
    const L = o.long || 0.5, r = (o.fat || 0.17) * L, M = rgb(o.main || '#e8e2d6'), S = rgb(o.sub || '#d9492b'), whale = !!o.whale, q = (o.step || L / 46) * (o.q || 1), f = (x, y, z) => { const t = clamp(0.5 - z / L), h = r * Math.pow(Math.sin(Math.PI * Math.pow(t, whale ? 0.55 : 0.72)), 0.75) * (whale ? 1.05 : 1), w = h * (whale ? 0.95 : 0.72); let d = (Math.hypot(x / (w + 0.02 * L), y / (h + 0.02 * L)) - 1) * (w + 0.02 * L) * 0.8; d = Math.max(d, Math.abs(z) - L * 0.5); const tz = z + L * 0.5; d = sun(d, whale ? Math.max(Math.abs(y - tz * 0.1) - 0.012 * L, Math.abs(Math.abs(x) - 0.09 * L - (-tz) * 0.5) - 0.07 * L, Math.abs(tz + 0.05 * L) - 0.07 * L) : Math.max(Math.abs(x) - 0.006 * L, Math.abs(Math.abs(y) - (-tz) * 0.62) - 0.045 * L, Math.abs(tz + 0.07 * L) - 0.09 * L), 0.03 * L); const ax = Math.abs(x); d = sun(d, cone(ax, y, z, w * 0.7 + 0.01 * L, -h * 0.45, L * 0.18, 0.19 * L, -h * 0.7, L * (whale ? 0.02 : 0.08), 0.022 * L, 0.006 * L), 0.02 * L); if (!whale) d = sun(d, Math.max(Math.abs(x) - 0.005 * L, Math.abs(z + 0.02 * L) - 0.12 * L, y - h - 0.055 * L, -y), 0.012 * L); return d; };
    const p = sculpt(f, [-0.24 * L, -0.24 * L, -0.68 * L], [0.24 * L, 0.24 * L, 0.52 * L], q, (x, y, z) => { const t = 0.5 - z / L; if (Math.hypot(t - (whale ? 0.16 : 0.1), (y - (whale ? -0.02 : 0.02) * L) / L * 1.2) < (whale ? 0.009 : 0.017)) return [0, 0, 0, 0.1]; const n = fbm(x / L * 5 + 40 + (o.seed || 0), z / L * 5 + 40); let c = whale ? mix(S, M, smooth(-0.02, 0.05, y / L + 0.02 * Math.sin(z / L * 60))) : mix(M, S, smooth(0.5, 0.56, n) * smooth(-0.05, 0.03, y / L)); if (whale && y < -0.02 * L && z > 0) c = dim(c, 0.75 + 0.3 * Math.abs(Math.sin(x / L * 120))); const sc = whale ? 1 : 0.88 + 0.2 * Math.abs(Math.sin(z / L * 150) * Math.sin((y + z * 0.4) / L * 120)); return [...dim(c, sc), 0.3]; });
    p.skin = (x, y, z) => { const t = clamp(0.5 - z / L, 0, 1.2) * 2.7, i = Math.min(2, Math.floor(t)), u = clamp(t - i); return [[i, 1 - u + 1e-6], [i + 1, u]]; }; return weld([p]);
}
export const fishBones = o => { const L = o.long || 0.5; return [0, 1, 2, 3].map(i => [0, 0, L * 0.5 - i * L * 0.37, i - 1]); };

// ------------------------------------------------------------------ carved and fired things
/** 火焔型土器: a deep pot with a flaming rim. */
export function flamePot(o = {}) {
    const f = (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z), R = y < 0.2 ? lerp(0.07, 0.1, clamp(y / 0.2)) : lerp(0.1, 0.165, smooth(0.2, 0.36, y)), rim = 0.36 + 0.05 * Math.pow(Math.abs(Math.sin(a * 2)), 3) + 0.015 * Math.sin(a * 16), coil = 0.003 * Math.sin(y * 170 + Math.sin(a * 4) * 1.6) + 0.004 * Math.sin(a * 8 + Math.sin(y * 60) * 1.2) * smooth(0.2, 0.26, y); let d = Math.max(Math.abs(r - R + 0.008) - 0.011 - coil, y - rim, -y); d = Math.min(d, Math.max(r - 0.068, Math.abs(y - 0.008) - 0.01)); for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + Math.PI / 4, X = x - Math.cos(q) * 0.172, Z = z - Math.sin(q) * 0.172, t = X * -Math.sin(q) + Z * Math.cos(q), n = X * Math.cos(q) + Z * Math.sin(q); d = sun(d, Math.hypot(Math.hypot(t, y - 0.4) - 0.034, n) - 0.013, 0.012); } return d * 0.8; }, c = rgb(o.main || '#8a5535');
    return sculpt(f, [-0.23, -0.01, -0.23], [0.23, 0.47, 0.23], 0.0095 * (o.q || 1), (x, y, z) => [...mix(dim(c, 0.7 + 0.6 * fbm(x * 12 + 20, y * 12 + z * 9 + 20)), rgb('#1c1512'), 0.6 * smooth(0.55, 0.75, fbm(x * 6 + 40, y * 6 + z * 5 + 9, 3))), 0.9], 0.05, 1.6);
}
/** 遮光器土偶. Nearly four metres, lacquered red over clay; with o.walk, its small cousin who walks about. */
export function dogu(o = {}) {
    const PI = Math.PI, sp = (u, v, k) => { const r = Math.hypot(u, v), a = Math.atan2(v, u); return Math.abs((((r * k - a / (2 * PI)) % 1) + 1) % 1 - 0.5) / k - 0.012; };
    const f = (x, y, z) => {
        const ax = Math.abs(x); let d = ell(x, y - 2.95, z, 0.62, 0.46, 0.4); d = sun(d, ell(x, y - 3.4, z + 0.02, 0.3, 0.16, 0.22), 0.12); d = Math.min(d, Math.hypot(Math.hypot(x, z * 1.35) - 0.3, y - 3.4) - 0.055);
        for (let k = 0; k < 3; k++) { const X = x - (k - 1) * 0.26, Y = y - 3.6 + Math.abs(k - 1) * 0.07; d = sun(d, Math.hypot(Math.hypot(X, Y) - 0.09, z) - 0.05, 0.05); }
        d = sun(d, ell(ax - 0.3, y - 2.95, z - 0.3, 0.275, 0.205, 0.15), 0.03); d = Math.min(d, Math.hypot(Math.hypot((ax - 0.3) / 1.28, y - 2.95) - 0.2, z - 0.36) - 0.03); d = cut(d, cone(ax, y, z, 0.13, 2.95, 0.47, 0.47, 2.95, 0.45, 0.018, 0.018), 0.02);
        d = sun(d, ell(x, y - 2.77, z - 0.41, 0.05, 0.05, 0.05), 0.02); d = sun(d, Math.hypot(Math.hypot(x, y - 2.64) - 0.05, z - 0.36) - 0.022, 0.02); d = sun(d, cone(x, y, z, 0, 2.6, 0, 0, 2.4, 0, 0.22, 0.26), 0.08); d = Math.min(d, Math.hypot(Math.hypot(x, z) - 0.29, y - 2.48) - 0.05);
        let b = sun(ell(x, y - 2.12, z, 0.72, 0.36, 0.33), ell(x, y - 1.6, z, 0.42, 0.5, 0.29), 0.16); b = sun(b, ell(x, y - 1.18, z, 0.66, 0.33, 0.36), 0.16); b = sun(b, cone(ax, y, z, 0.68, 2.16, 0, 1.0, 1.72, 0.05, 0.2, 0.23), 0.1); b = sun(b, cone(ax, y, z, 1.0, 1.72, 0.05, 1.02, 1.5, 0.1, 0.23, 0.09), 0.05); b = sun(b, cone(ax, y, z, 0.36, 1.05, 0, 0.4, 0.42, 0.02, 0.33, 0.3), 0.1); b = sun(b, cone(ax, y, z, 0.4, 0.42, 0.02, 0.4, 0.1, 0.08, 0.27, 0.17), 0.08); b = sun(b, ell(ax - 0.27, y - 2.02, z - 0.3, 0.085, 0.085, 0.08), 0.04); b = sun(b, ell(x, y - 1.32, z - 0.34, 0.05, 0.05, 0.05), 0.03); d = sun(d, b, 0.05);
        const band = Y => Math.max(Math.abs(y - Y) - 0.022, Math.abs(d) - 0.028); for (const Y of [1.86, 1.78, 0.98, 0.9, 0.62, 0.3, 0.24]) if (Math.abs(y - Y) < 0.08) d = sun(d, band(Y), 0.012);
        if (z > 0) { d -= 0.024 * smooth(0.02, -0.004, sp(ax - 0.36, y - 1.2, 9)) * smooth(0.3, 0.22, Math.hypot(ax - 0.36, y - 1.2)); d -= 0.022 * smooth(0.02, -0.004, sp(ax - 0.46, y - 2.2, 10)) * smooth(0.25, 0.18, Math.hypot(ax - 0.46, y - 2.2)); }
        if (!o.walk) d = Math.min(d, Math.max(ell(x, y + 0.12, z, 1.35, 0.3, 0.95), y - 0.14 - 0.02 * noise(x * 6 + 20, z * 6 + 20)));
        return d + 0.012 * (fbm(x * 3 + 30, y * 3 + z * 3 + 30) - 0.5);
    };
    const red = rgb(o.main || '#a8261a'), deep = rgb('#5e120e'), clay = rgb('#80604a'), black = rgb('#140d0b'), stone = rgb('#77736a'), k = o.walk ? 0.4 : 1;
    const p = sculpt((x, y, z) => f(x / k, y / k, z / k) * k, [-1.42 * k, -0.1 * k, -0.98 * k], [1.42 * k, 3.82 * k, 0.98 * k], (o.walk ? 0.0125 : 0.031) * (o.q || 1), (X, Y, Z, nx, ny) => {
        const x = X / k, y = Y / k, z = Z / k, n = fbm(x * 4 + 20, y * 4 + z * 3 + 20, 5), wear = smooth(0.56, 0.68, n + ny * 0.06 - (y < 0.6 ? (y - 0.6) * 0.25 : 0)), run = ridged(x * 5 + z * 5 + 30, y * 0.7 + 9);
        if (!o.walk && y < 0.17 && Math.hypot(x / 1.3, z / 0.9) < 1.1 && !(Math.hypot(Math.abs(x) - 0.4, z - 0.05) < 0.22 && y > 0.1)) return [...dim(stone, 0.7 + 0.6 * n), 0.9];
        let c = mix(mix(red, deep, 0.65 * smooth(0.45, 0.8, run)), clay, wear * 0.9); if (o.walk) c = dim(red, 0.75 + 0.5 * n); if (Math.abs(y - 2.95) < 0.026 && z > 0.36) c = o.accent ? dim(rgb(o.accent), 1.6) : black; if ([1.82, 0.94, 0.27].some(v => Math.abs(y - v) < 0.022)) c = mix(c, black, 0.85); return [...c, o.walk ? 0.8 : 0.45];
    }, 0.28 * k, 1.5);
    if (!o.walk) return p; p.skin = (x, y) => (y > 1.02 ? [[1, 1]] : y > 0.94 ? [[0, 0.5], [1, 0.5]] : y > 0.42 ? [[0, 1]] : x < 0 ? [[2, smooth(0.44, 0.34, y) + 1e-6], [0, 1 - smooth(0.44, 0.34, y)]] : [[3, smooth(0.44, 0.34, y) + 1e-6], [0, 1 - smooth(0.44, 0.34, y)]]); return weld([p]);
}
export const doguBones = () => [[0, 0.5, 0, -1], [0, 1.0, 0, 0], [-0.15, 0.42, 0, 0], [0.15, 0.42, 0, 0]];
/** A weathered boulder. */
export function rock(o = {}) { const s = o.seed || 1, c = rgb(o.main || '#85817a'); return sculpt((x, y, z) => { const n = fbm(x * 1.6 + s * 7 + 40, y * 1.6 + z * 1.3 + 40, 4), l = Math.hypot(x, y * 1.35, z); return Math.max(l - 0.62 - 0.6 * n, -0.35 - y) * 0.7 + 0.02 * ridged(x * 5 + 40 + s, y * 7 + z * 5 + 40); }, [-1.15, -0.4, -1.15], [1.15, 0.95, 1.15], 0.075 * (o.q || 1), (x, y, z) => [...dim(c, 0.65 + 0.7 * fbm(x * 5 + 40, y * 5 + z * 4 + 40)), 0.93], 0.2, 1.8); }
/** 獅子頭, a carved lion's head; 狛犬 when it sits (o.sit). */
export function lion(o = {}) {
    const c = rgb(o.main || '#b98a4a'), curl = (x, y, z) => 0.02 * smooth(0.45, 0.8, ridged(x * 9 + 40, y * 9 + z * 7 + 40, 2)), hd = (x, y, z) => { const ax = Math.abs(x); let d = ell(x, y, z, 0.2, 0.19, 0.19); d = sun(d, box(x, y + 0.05, z - 0.18, 0.12, 0.075, 0.08, 0.04), 0.05); d = cut(d, box(x, y + 0.075, z - 0.25, 0.1, 0.012, 0.1, 0.008), 0.01); d = sun(d, ell(ax - 0.075, y - 0.055, z - 0.17, 0.045, 0.036, 0.04), 0.015); d = sun(d, ell(x, y + 0.0, z - 0.27, 0.05, 0.034, 0.03), 0.015); d = sun(d, ell(ax - 0.17, y - 0.1, z - 0.03, 0.03, 0.07, 0.05), 0.02); const m = Math.hypot(x / 0.27, y / 0.26, (z + 0.07) / 0.17) - 1; return sun(d, m * 0.16 - curl(x, y, z), 0.03); };
    const f = o.sit ? (x, y, z) => { const ax = Math.abs(x); let d = hd(x, y - 0.78, z - 0.12); d = sun(d, ell(x, y - 0.42, z + 0.05, 0.19, 0.3, 0.2), 0.08); d = sun(d, ell(ax - 0.15, y - 0.17, z + 0.1, 0.1, 0.16, 0.2), 0.06); d = sun(d, cone(ax, y, z, 0.12, 0.42, 0.1, 0.13, 0.05, 0.2, 0.07, 0.055), 0.04); d = sun(d, ell(ax - 0.13, y - 0.04, z - 0.24, 0.065, 0.045, 0.08), 0.03); d = sun(d, ell(x, y - 0.42, z + 0.27, 0.09, 0.2, 0.08) - curl(x, y, z), 0.04); return Math.max(Math.min(d, box(x, y + 0.02, z, 0.27, 0.045, 0.36, 0.01)), -0.06 - y); } : hd;
    return sculpt(f, o.sit ? [-0.34, -0.07, -0.42] : [-0.32, -0.3, -0.3], o.sit ? [0.34, 1.1, 0.5] : [0.32, 0.32, 0.36], (o.sit ? 0.021 : 0.0145) * (o.q || 1), (x, y, z) => { if (!o.sit) { const ax = Math.abs(x); if (Math.hypot(ax - 0.075, y - 0.055) < 0.019 && z > 0.15) return [0, 0, 0, 0.1]; if (Math.hypot(ax - 0.075, y - 0.055) < 0.04 && z > 0.17) return [...rgb('#e8c23a'), 0.25, 0.9]; if (y < -0.055 && y > -0.1 && z > 0.17) return [...rgb('#8a1a14'), 0.4]; } return [...dim(c, 0.7 + 0.6 * fbm(x * 9 + 40, y * 9 + z * 7 + 40)), o.sit ? 0.95 : 0.4]; }, 0.05, 1.5);
}
/** 仁王 in a gate: a guardian carved out of one trunk (o.free 0…1: how far out of the wood it is). */
export function guardian(o = {}) {
    const c = rgb(o.main || '#9a5a3a'), k = o.flip ? -1 : 1, f = (X, y, z) => { const x = X * k; let d = sun(ell(x, y - 1.95, z, 0.42, 0.45, 0.28), ell(x, y - 1.45, z, 0.32, 0.32, 0.25), 0.1); d = sun(d, ell(Math.abs(x) - 0.16, y - 2.1, z - 0.2, 0.17, 0.13, 0.1), 0.04); d = sun(d, ell(x, y - 2.72, z + 0.02, 0.2, 0.24, 0.21), 0.08); d = sun(d, ell(x, y - 2.98, z + 0.03, 0.09, 0.1, 0.09), 0.03); d = sun(d, cone(Math.abs(x), y, z, 0, 2.76, 0.19, 0.13, 2.82, 0.12, 0.035, 0.03), 0.02); d = sun(d, ell(x, y - 2.68, z - 0.21, 0.045, 0.06, 0.05), 0.02); d = cut(d, ell(x, y - 2.58, z - 0.2, 0.06, 0.035, 0.05), 0.01); d = sun(d, cone(x, y, z, 0.42, 2.2, 0, 0.82, 2.35, 0.05, 0.16, 0.12), 0.06); d = sun(d, cone(x, y, z, 0.82, 2.35, 0.05, 0.72, 2.85, 0.12, 0.12, 0.08), 0.04); d = sun(d, ell(x - 0.71, y - 2.96, z - 0.13, 0.1, 0.12, 0.1), 0.03); d = sun(d, cone(x, y, z, -0.42, 2.2, 0, -0.72, 1.82, 0.05, 0.16, 0.12), 0.06); d = sun(d, cone(x, y, z, -0.72, 1.82, 0.05, -0.62, 1.4, 0.22, 0.12, 0.08), 0.04); d = sun(d, ell(x + 0.61, y - 1.3, z - 0.24, 0.1, 0.12, 0.1), 0.03); const t = clamp((1.45 - y) / 0.75), a = Math.atan2(z, x); d = sun(d, Math.max((Math.hypot(x / lerp(0.34, 0.52, t), z / lerp(0.27, 0.36, t)) - 1) * 0.3 - 0.03 * t * Math.sin(a * 9 + y * 3), y - 1.45, 0.66 - y), 0.05); for (const s of [-1, 1]) { d = sun(d, cone(x, y, z, s * 0.18, 0.95, 0, s * 0.3, 0.25, s * 0.06, 0.15, 0.1), 0.05); d = sun(d, ell(x - s * 0.33, y - 0.13, z - s * 0.06 - 0.08, 0.12, 0.09, 0.2), 0.04); } d = Math.min(d, Math.abs(Math.hypot(x / 0.85, (y - 2.6) / 1.0) - 1) * 0.8 - 0.035 + Math.abs(z + 0.28) * 0.9 + 0.012 * Math.sin(a * 5)); if (o.free !== undefined) d = Math.min(d, Math.max(Math.hypot(x, z + 0.1) - 0.66 + 0.02 * ridged(a * 6 + 30, y * 2 + 30), y - lerp(3.3, 0.3, o.free), -y)); return Math.max(d, -y); };
    return sculpt(f, [-1.05, -0.02, -0.85], [1.05, 3.72, 0.65], 0.036 * (o.q || 1), (x, y, z) => { const n = ridged(x * 7 + z * 5 + 40, y * 1.2 + 40); return [...dim(c, 0.6 + 0.7 * n), 0.75]; }, 0.2, 1.7);
}

export const FORMS = { person, beast, bird, fish, flamePot, dogu, rock, lion, guardian };
export const BONES = { person: o => skeleton(o.build || 1), beast: beastBones, bird: birdBones, fish: fishBones, dogu: o => (o.walk ? doguBones() : null) };
