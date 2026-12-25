// node simplify.mjs <meshopt_simplifier.module.js> <positions f32> <indices u32> <triangles> <out u32> — fewer triangles over the same vertices (see figure.py)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [, , lib, pos, idx, tris, out] = process.argv, { MeshoptSimplifier: M } = await import(pathToFileURL(lib)); await M.ready;
const read = (f, A) => { const b = readFileSync(f); return new A(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const [less, error] = M.simplify(read(idx, Uint32Array), read(pos, Float32Array), 3, tris * 3, 0.03); writeFileSync(out, Buffer.from(less.buffer, less.byteOffset, less.byteLength)); console.log(`${less.length / 3} triangles, error ${error.toFixed(4)}`);
