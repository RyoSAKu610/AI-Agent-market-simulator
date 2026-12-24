// 江戸前 Edomae 立体 — figfile: the format of figures/<id>.fig (and <id>.lite.fig), read. Pure: no DOM, no three.js.
// A .fig is a gzip of: u32 length of the header · the header (JSON) · one stream per property, each value stored as the
// step from the vertex before, low bytes first, then high bytes. tools/figure.py writes it.

const join = (b, o, n, k) => { const out = new Uint16Array(n * k); for (let c = 0; c < k; c++) { let last = 0; for (let i = 0; i < n; i++) { const z = b[o + c * n + i] | (b[o + (k + c) * n + i] << 8); last = (last + ((z >>> 1) ^ -(z & 1))) & 0xffff; out[i * k + c] = last; } } return out; };
const step8 = (b, o, n, k, signed) => { const out = new Uint8Array(n * k); for (let c = 0; c < k; c++) { let last = 0; for (let i = 0; i < n; i++) { last = (last + b[o + c * n + i]) & 0xff; out[i * k + c] = last; } } return signed ? new Int8Array(out.buffer) : out; };

/** bytes (already unzipped) → { id, bones, rest, pos (metres), nor, uv, bone, wt, idx } */
export function readFigure(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), n = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); if (h.format !== 'edomae-fig-1') throw new Error(`figure: unknown format ${h.format}`);
    const V = h.verts, M = h.tris * 3; let o = 4 + n; const size = V * 6 + V * 3 + V * 4 + V * 8 + M * 2; if (b.length !== o + size) throw new Error(`figure ${h.id}: ${b.length} bytes, ${o + size} expected`);
    const q = join(b, o, V, 3), pos = new Float32Array(V * 3); o += V * 6; for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
    const nor = step8(b, o, V, 3, true); o += V * 3; const uv = join(b, o, V, 2); o += V * 4; const bone = step8(b, o, V, 4); o += V * 4; const wt = step8(b, o, V, 4); o += V * 4;
    const idx = new Uint16Array(M); let top = 0; for (let i = 0; i < M; i++) { const c = b[o + i] | (b[o + M + i] << 8); idx[i] = top - c; if (c === 0) top++; } // each corner: how far back from the newest vertex
    return { id: h.id, bones: h.bones, rest: h.rest, pos, nor, uv, bone, wt, idx };
}
