// 江戸前 Edomae 立体 — figfile: the format of figures/<id>.fig (and <id>.lite.fig), read. Pure: no DOM, no three.js.
// A .fig is a gzip of: u32 length of the header · the header (JSON) · one stream per property, each value stored as the
// step from the vertex before, low bytes first, then high bytes. tools/figure.py writes it.

const join = (b, o, n, k) => { const out = new Uint16Array(n * k); for (let c = 0; c < k; c++) { let last = 0; for (let i = 0; i < n; i++) { const z = b[o + c * n + i] | (b[o + (k + c) * n + i] << 8); last = (last + ((z >>> 1) ^ -(z & 1))) & 0xffff; out[i * k + c] = last; } } return out; };
const step8 = (b, o, n, k, signed) => { const out = new Uint8Array(n * k); for (let c = 0; c < k; c++) { let last = 0; for (let i = 0; i < n; i++) { last = (last + b[o + c * n + i]) & 0xff; out[i * k + c] = last; } } return signed ? new Int8Array(out.buffer) : out; };

const wrong = why => { throw new Error(`figure: ${why}`); }, three = v => Array.isArray(v) && v.length >= 3 && v.every(Number.isFinite);
/** the header: anything that is not a figure, or not all of one, is refused here and says why */
function headOf(b) {
    if (b.length < 4) wrong('the file is empty'); const n = (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0; if (n > b.length - 4) wrong('this is not a figure file'); let h; try { h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); } catch { wrong('the header cannot be read'); }
    if (h?.format !== 'edomae-fig-1') wrong(`unknown format ${h?.format}`); for (const [k, most] of [['verts', 65536], ['tris', 131072]]) if (!Number.isInteger(h[k]) || h[k] < 1 || h[k] > most) wrong(`${h.id}: ${k} ${h[k]}`);
    if (!three(h.lo) || !three(h.hi) || !three(h.rest?.hand) || !Number.isFinite(h.rest?.foot)) wrong(`${h.id}: the measures are not numbers`); if (!Array.isArray(h.bones) || h.bones.length < 15 || !h.bones.every((q, i) => three(q) && q.length === 4 && Number.isInteger(q[3]) && q[3] < i && q[3] >= -1)) wrong(`${h.id}: a joint is missing`); return [h, 4 + n];
}
/** bytes (already unzipped) → { id, bones, rest, pos (metres), nor, uv, bone, wt, idx } */
export function readFigure(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), [h, from] = headOf(b), V = h.verts, M = h.tris * 3; let o = from; const size = V * 6 + V * 3 + V * 4 + V * 8 + M * 2; if (b.length !== o + size) wrong(`${h.id}: ${b.length} bytes, ${o + size} expected`);
    const q = join(b, o, V, 3), pos = new Float32Array(V * 3); o += V * 6; for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
    const nor = step8(b, o, V, 3, true); o += V * 3; const uv = join(b, o, V, 2); o += V * 4; const bone = step8(b, o, V, 4); o += V * 4; const wt = step8(b, o, V, 4); o += V * 4; for (let i = 0; i < bone.length; i++) if (wt[i] && bone[i] >= h.bones.length) wrong(`${h.id}: skin on joint ${bone[i]}, which is not there`);
    const idx = new Uint16Array(M); let top = 0; for (let i = 0; i < M; i++) { const c = b[o + i] | (b[o + M + i] << 8); if (c > top || top - c >= V) wrong(`${h.id}: corner ${i} is no vertex`); idx[i] = top - c; if (c === 0) top++; } // each corner: how far back from the newest vertex
    return { id: h.id, bones: h.bones, rest: h.rest, pos, nor, uv, bone, wt, idx };
}
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/**
 * Gestures say where a hand goes ([out, up, fore], metres) on the body they were written for (`usual`: its joints). On a body with
 * other shoulders and arms the same gesture goes as far from the shoulder as its own arm is long. → the place on that body
 */
export function aimOn(usual, own) {
    const s = usual[6], o = own[6], k = (far(own[7], o) + far(own[8], own[7])) / (far(usual[7], s) + far(usual[8], usual[7]));
    return ([x, y, z]) => [x * o[0] / s[0], o[1] + (y - s[1]) * k, o[2] + (z - s[2]) * k];
}
