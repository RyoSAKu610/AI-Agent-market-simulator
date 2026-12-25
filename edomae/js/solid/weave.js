// 江戸前 Edomae 立体 — weave: the grain of things. Each layer is one tiling square of
// R height, G tone, B joints (mortar, the gap between tiles …), computed, never photographed.
// Pure: no DOM; imports only the noise in forms.js. Runs in the worker.

import { rng, clamp, lerp, smooth } from './forms.js';

const H = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) H[i] = r(); }
const h2 = (x, y) => H[((x & 255) + ((y & 255) << 8)) & 65535];
function noise(x, y, px, py = px) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py; return lerp(lerp(h2(x0, y0), h2(x1, y0), a), lerp(h2(x0, y1), h2(x1, y1), a), b); }
function fbm(u, v, fx, fy, o) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(u * fx, v * fy, fx, fy); n += a; a *= 0.5; fx *= 2; fy *= 2; } return s / n; }
function ridge(u, v, fx, fy, o) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(u * fx, v * fy, fx, fy) * 2 - 1)); n += a; a *= 0.5; fx *= 2; fy *= 2; } return s / n; }
const cellsOf = (n, seed) => { const r = rng(seed), p = []; for (let i = 0; i < n * n; i++) p.push([r(), r(), r()]); return (u, v) => { const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, t = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = p[((yi + j + n) % n) * n + ((xi + i + n) % n)], d = Math.hypot(xi + i + c[0] - x, yi + j + c[1] - y); if (d < a) { b = a; a = d; t = c[2]; } else if (d < b) b = d; } return [b - a, t]; }; };
const c14 = cellsOf(14, 3), c5 = cellsOf(5, 11), id = (x, y) => h2(x * 13 + 5, y * 29 + 11);

/** layer → how it is drawn. Order matters: the numbers are in the shader's table (stuff.js). */
export const LAYERS = ['rough', 'rock', 'plaster', 'wood', 'bark', 'tile', 'thatch', 'brick', 'cloth', 'paper', 'metal', 'cobble', 'cord'];
const DRAW = {
    rough: (u, v) => [fbm(u, v, 12, 12, 6), fbm(u, v, 5, 5, 5), 0],
    rock: (u, v) => [ridge(u, v, 5, 5, 5) * 0.5 + fbm(u, v, 20, 20, 4) * 0.3 + smooth(0, 0.12, c14(u, v)[0]) * 0.2, fbm(u, v, 6, 6, 5), 0],
    plaster: (u, v) => [0.5 + 0.35 * (fbm(u, v, 30, 30, 4) - 0.5) + 0.3 * (fbm(u, v, 4, 5, 3) - 0.5), fbm(u, v, 3, 4, 5), smooth(0.965, 1, ridge(u, v, 3, 3, 4)) * 0.7],
    // three boards to the metre-square, grain along v
    wood: (u, v) => { const w = fbm(u, v, 3, 1, 3) * 0.09, g = ridge(u + w, v, 26, 2, 3), f = fbm(u, v, 90, 4, 2), k = Math.hypot(((u * 3 + 0.3) % 1 - 0.5) * 2.4, (v * 2 % 1 - 0.5) * 3); return [g * 0.55 + f * 0.45, 0.35 + 0.45 * g + 0.2 * f - 0.3 * smooth(0.22, 0.06, k), 0]; },
    bark: (u, v) => { const w = fbm(u, v, 6, 3, 4) * 0.12; return [Math.pow(ridge(u + w, v, 12, 2, 4), 1.6), fbm(u, v, 8, 3, 5), 0]; },
    // four rolls by four courses
    tile: (u, v) => { const X = u * 4, Y = v * 4, x = X - Math.floor(X), y = Y - Math.floor(Y), roll = x < 0.42 ? Math.sqrt(clamp(1 - ((x - 0.21) / 0.21) ** 2)) : 0.16 * (1 - Math.cos((x - 0.42) / 0.58 * 6.283)) * -0.5 + 0.02, t = id(Math.floor(X), Math.floor(Y) + (x < 0.42 ? 9 : 0)), step = 1 - y; return [clamp(0.18 + 0.62 * roll + 0.17 * step + 0.05 * fbm(u, v, 40, 40, 3)), 0.3 + 0.4 * t + 0.3 * fbm(u, v, 9, 9, 4), clamp(smooth(0.055, 0, y) + smooth(0.03, 0, Math.abs(x - 0.44)) * 0.7 + smooth(0.03, 0, 1 - x) * 0.7)]; },
    thatch: (u, v) => { const row = v * 5, y = row - Math.floor(row), s = ridge(u + 0.01 * Math.floor(row), v, 70, 5, 2), n = fbm(u, v, 40, 14, 3); return [0.25 + 0.35 * (1 - y) + 0.4 * s * n * 1.6, 0.25 + 0.5 * s + 0.25 * fbm(u, v, 6, 5, 4), smooth(0.12, 0, y) * 0.9]; },
    // eight courses, English garden: header and stretcher
    brick: (u, v) => { const Y = v * 12, r = Math.floor(Y), y = Y - r, X = u * 4 + (r & 1) * 0.5, x0 = X - Math.floor(X), cut = 0.62, x = x0 < cut ? x0 / cut : (x0 - cut) / (1 - cut), w = x0 < cut ? cut : 1 - cut, e = Math.min(Math.min(x, 1 - x) * w * 0.25, Math.min(y, 1 - y) / 12), j = smooth(0.0055, 0.003, e); return [clamp((1 - j) * 0.72 + 0.28 * fbm(u, v, 40, 40, 3)), 0.15 + 0.7 * id(Math.floor(X) * 2 + (x0 < cut ? 0 : 1), r) * 0.8 + 0.15 * fbm(u, v, 20, 20, 3), j]; },
    cloth: (u, v) => { const a = Math.sin(u * 6.2832 * 60), b = Math.sin(v * 6.2832 * 60); return [0.5 + 0.25 * a * b + 0.3 * (fbm(u, v, 5, 5, 4) - 0.5), 0.5 + 0.5 * (fbm(u, v, 24, 8, 3) - 0.5), 0]; },
    paper: (u, v) => { const l = ridge(u + 0.1 * fbm(u, v, 5, 5, 3), v, 9, 9, 5); return [0.4 + 0.25 * fbm(u, v, 40, 40, 3) + 0.35 * Math.pow(l, 6), 0.45 + 0.3 * fbm(u, v, 7, 7, 4), 0]; },
    metal: (u, v) => [0.5 + 0.35 * (fbm(u, v, 9, 9, 4) - 0.5) + 0.12 * ridge(u, v, 60, 3, 2), fbm(u, v, 6, 6, 5), 0],
    cobble: (u, v) => { const [d, t] = c5(u, v), j = smooth(0.075, 0.025, d); return [clamp((1 - j) * (0.55 + 0.2 * smooth(0, 0.35, d)) + 0.25 * fbm(u, v, 30, 30, 4)), 0.2 + 0.5 * t + 0.3 * fbm(u, v, 12, 12, 4), j]; },
    // 縄文: a cord rolled across wet clay
    cord: (u, v) => { const k = 26, a = (u + v) * k, b = (u - v) * k, row = Math.floor(b), g = Math.abs(((a + (row & 1) * 0.5) % 1) - 0.5) * 2, w = Math.abs(b - row - 0.5) * 2, bead = clamp(1 - Math.hypot(g * 0.95, w)); return [0.62 - bead * 0.55 * (0.6 + 0.6 * fbm(u, v, 4, 4, 3)) + fbm(u, v, 30, 30, 4) * 0.22, fbm(u, v, 6, 6, 5), 0]; }
};
/** One layer as RGBA bytes, `size` square. A carries a broad patchiness. */
export function weave(name, size) {
    const d = new Uint8Array(size * size * 4), fn = DRAW[name];
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) { const u = (x + 0.5) / size, v = (y + 0.5) / size, c = fn(u, v); d[i] = clamp(c[0]) * 255; d[i + 1] = clamp(c[1]) * 255; d[i + 2] = clamp(c[2]) * 255; d[i + 3] = noise(u * 3, v * 3, 3) * 255; }
    return d;
}
