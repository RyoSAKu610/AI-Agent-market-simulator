"""4. The result of body.py -> one closed skin of few triangles with one picture on it, as a GLB (feet on 0, 1.75 tall, facing +z).

  python skin.py <out of body.py> <three's meshopt_simplifier.module.js> <out.glb> [40000 triangles] [2048 picture] [plug:x0,x1,y0,y1,side] [arms:y0,x0,y1,x1] [keep:x0,x1,y0,y1,z0,z1] [deep:.9]

Clothes are open at the hem and the sleeve, so what is inside is found by looking round, not by pouring. `plug` closes a hole
in flat cloth (metres; side 1 the front, -1 the back). `arms` parts sleeves that grew together with the body, from y0 up
to the armpit y1, where the body is x0..x1 wide to either side; `free` in figures.json then tells them apart; what lies in a `keep` box
is never arm. Needs numpy, scipy, scikit-image, Pillow, xatlas and node.
"""
import sys, io, json, struct, subprocess, tempfile, time, numpy as np, xatlas
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from skimage.segmentation import watershed
DEEP = float(next((q[5:] for q in sys.argv if q.startswith('deep:')), .9)); sys.argv = [q for q in sys.argv if not q.startswith('deep:')]; ARMS, KEEP = [[[float(v) for v in q[5:].split(',')] for q in sys.argv if q.startswith(w_)] for w_ in ('arms:', 'keep:')]; PLUG = [[float(v) for v in q[5:].split(',')] for q in sys.argv if q.startswith('plug:')]; sys.argv = [q for q in sys.argv if not q.startswith(('plug:', 'arms:', 'keep:'))]; src, LIB, out = sys.argv[1:4]; TOOL = str(Path(__file__).resolve().parent.parent / 'simplify.mjs'); TRIS, R = [int(v) for v in (sys.argv[4:6] + ['40000', '2048'][len(sys.argv[4:6]):])]; t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:5.0f}s', *a, flush=True)
m = np.load(src + '.mesh.npz'); x = np.load(src + '.vox.npz'); G = 1024; V0 = (m['v'] + .5) * G; F0 = m['f'].astype(np.int64); vox = x['xyz'].astype(np.int64); rgb = x['rgb'].astype(np.float32); say('surface', len(V0), len(F0), 'voxels', len(vox))
# ---- what is inside: air that meets the figure whichever way it looks (a sleeve or a hem is open, so a flood would run in)
lo = (vox.min(0) - 8) // 2 * 2; n = (vox.max(0) + 10 - lo) // 2 * 2; wall = np.zeros(n, bool); wall[tuple((vox - lo).T)] = True; ball = nd.generate_binary_structure(3, 1)
for x0, x1, y0, y1, side in PLUG:         # a hole in flat cloth (metres on the model; side 1 the front, -1 the back): closed at the depth of the cloth around it
    H_ = vox[:, 2].max() - vox[:, 2].min(); k_ = H_ / 1.75; cx_ = np.median(vox[:, 0]); a0, a1 = int(cx_ + x0 * k_ - lo[0]), int(cx_ + x1 * k_ - lo[0]); c0, c1 = int(vox[:, 2].min() + y0 * k_ - lo[2]), int(vox[:, 2].min() + y1 * k_ - lo[2])
    w_ = wall[a0:a1, :, c0:c1]; w_ = w_ if side > 0 else w_[:, ::-1]; D_ = np.where(w_.any(1), w_.argmax(1), 9999).astype(float); ok_ = D_ < np.median(D_) + 25; gx, gz = np.mgrid[:D_.shape[0], :D_.shape[1]]; M_ = np.c_[np.ones(ok_.sum()), gx[ok_], gz[ok_], gx[ok_] ** 2, gx[ok_] * gz[ok_], gz[ok_] ** 2]; r_ = np.ones(ok_.sum(), bool)
    for _ in range(8): q_ = np.linalg.lstsq(M_[r_], D_[ok_][r_], rcond=None)[0]; e_ = D_[ok_] - M_ @ q_; r_ = np.abs(e_) < max(1.5, 1.5 * np.median(np.abs(e_)))
    fit = q_[0] + q_[1] * gx + q_[2] * gz + q_[3] * gx ** 2 + q_[4] * gx * gz + q_[5] * gz ** 2; bad = D_ > fit + 3; print('hole of', int(bad.sum()), 'cells closed in', x0, x1, y0, y1); ii, kk = np.nonzero(bad); dd = fit[bad].round().astype(int)
    for t_ in (0, 1): w_[ii, dd + t_, kk] = True
half = wall.reshape(n[0] // 2, 2, n[1] // 2, 2, n[2] // 2, 2).any((1, 3, 5)); meets = np.zeros(half.shape, np.uint8); ways = [d for d in np.ndindex(3, 3, 3) if d != (1, 1, 1)]
for d in ways:
    d = [v - 1 for v in d]; ax = next(i for i in range(3) if d[i]); h = np.moveaxis(half, ax, 0); c = np.moveaxis(meets, ax, 0); rest = [d[i] for i in range(3) if i != ax]; hit = np.zeros(h.shape[1:], bool)
    for k in (range(len(h)) if d[ax] > 0 else range(len(h) - 1, -1, -1)):
        for j, r in enumerate(rest):
            if r: hit = np.roll(hit, r, j); hit[(slice(None),) * j + (0 if r > 0 else -1,)] = False
        hit = hit | h[k]; c[k] += hit
free = (~half).astype(np.float32); seen_ = nd.gaussian_filter(meets * free, 2.5) / nd.gaussian_filter(free, 2.5).clip(1e-3) / len(ways); inside = (seen_ > .82) & ~half                      # smoothed, so that an opening is closed by an even skin
fat = nd.binary_dilation(half, ball, iterations=5); lab, k = nd.label(~fat); air = lab == lab[0, 0, 0]; air = nd.binary_dilation(air, ball, iterations=6, mask=~half); inside &= ~air | (seen_ > DEEP); del fat, air, free, lab, seen_;           # an open hem lets the air in, but what is walled in on nearly every side is body all the same
lab, k = nd.label(inside); size = np.bincount(lab.ravel()); size[0] = 0; inside = (size > 400)[lab]; del lab, meets
up = lambda a: a.repeat(2, 0).repeat(2, 1).repeat(2, 2); inside = nd.binary_dilation(up(inside), ball, iterations=3, mask=~wall & up(half) | up(inside)); solid = wall | inside; del half, inside, wall
solid = nd.binary_closing(solid, ball, iterations=2) | solid; air, k = nd.label(~solid); solid = air != air[0, 0, 0]; del air
lab, k = nd.label(solid, np.ones((3, 3, 3))); size = np.bincount(lab.ravel()); size[0] = 0; keep = size > .002 * size.sum(); solid = keep[lab]; del lab; say('solid', round(solid.mean(), 3), 'pieces', k, 'kept', int(keep.sum()))
for y0, x0, y1, x1 in ARMS:               # sleeves that grew together with the body between y0 and the armpit y1, where the body is x0..x1 wide to either side (metres): the thick of the body is the body, what hangs on to the arms is arm, and the two are parted
    k_, cx_, z0 = (vox[:, 2].max() - vox[:, 2].min()) / 3.5, ((vox[:, 0].min() + vox[:, 0].max()) / 2 - lo[0]) / 2, (vox[:, 2].min() - lo[2]) / 2; a0, a1 = int(z0 + y0 * k_), int(z0 + y1 * k_); h_ = solid[:, :, 2 * a0:2 * a1]; h_ = h_.reshape(h_.shape[0] // 2, 2, h_.shape[1] // 2, 2, a1 - a0, 2).any((1, 3, 5))      # at half size
    ax_ = np.abs(np.arange(len(h_)) + .5 - cx_)[:, None, None]; wide = np.linspace(x0, x1, a1 - a0) * k_; core = (nd.distance_transform_edt(h_) > .014 * k_) & (ax_ < wide - .012 * k_); body = h_ & (nd.distance_transform_edt(~core) < .017 * k_); rest = h_ & ~body
    for b0, b1, c0, c1, d0, d1 in KEEP:   # a thing worn at the hip that touches the sleeve stays with the body (metres: x, height, forward)
        dm = np.median(vox[:, 1]) / 2 - lo[1] / 2; u = [slice(max(0, int(v)), max(0, int(w) + 1)) for v, w in ((cx_ + b0 * k_, cx_ + b1 * k_), (dm - d1 * k_, dm - d0 * k_), (z0 + c0 * k_ - a0, z0 + c1 * k_ - a0))]; body[tuple(u)] = h_[tuple(u)]; rest = h_ & ~body
    who = watershed(np.zeros(h_.shape, np.uint8), np.where(rest & (ax_ > wide + .03 * k_), 2, np.where(rest & (ax_ < .1 * k_), 1, 0)), mask=rest); body |= who == 1; cut = nd.binary_dilation(body, ball) & nd.binary_dilation(who == 2, ball) & h_; say('arms parted:', int(cut.sum()), 'cells between'); solid[:, :, 2 * a0:2 * a1] &= ~cut.repeat(2, 0).repeat(2, 1).repeat(2, 2); del h_, core, body, rest, who, cut
V, F, _, _ = marching_cubes(nd.gaussian_filter(solid.astype(np.float32), .9), .5); V = V + lo + .5; del solid; F = F[:, ::-1].astype(np.int64)
# ---- back onto the surface TRELLIS made, where that is close
def normals(V, F): fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.stack([np.bincount(F.ravel(), np.repeat(fn[:, c], 3), len(V)) for c in range(3)], 1); return N / np.linalg.norm(N, axis=1)[:, None].clip(1e-12)
if np.einsum('ij,ij->i', V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum() < 0: F = F[:, ::-1]
tree = cKDTree(V0); O = normals(V, F); d, i = tree.query(V + O, workers=-1); step = ((V0[i] - V) * O).sum(1); near = (d < 2.6) & (np.abs(step) < 1.6); V = V + O * np.where(near, .9 * step, 0)[:, None]        # only in or out, and to the outer face of thin cloth
E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(V),) * 2).tocsr(); deg = np.asarray(A.sum(1)).clip(1)
for k in range(4): V = V + .5 * (A @ V / deg - V); V = V - .53 * (A @ V / deg - V)
if np.einsum('ij,ij->i', V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum() < 0: F = F[:, ::-1]
NV = normals(V, F); say('skin', len(V), len(F), 'on the surface', round(near.mean(), 3))
# ---- fewer triangles; the head is blown up for the count, so that it keeps more of them
Z = V[:, 2]; top = Z.max(); H = top - Z.min(); head = np.clip((Z - (top - .19 * H)) / (.03 * H), 0, 1); c = V[Z > top - .16 * H].mean(0); big = c + (V - c) * (1 + .9 * head)[:, None]
with tempfile.TemporaryDirectory() as t:
    (big / G).astype('<f4').tofile(t + '/p'); F.astype('<u4').tofile(t + '/i'); print(subprocess.run(['node', TOOL, LIB, t + '/p', t + '/i', str(TRIS), t + '/o'], check=True, capture_output=True, text=True).stdout.strip()); F = np.fromfile(t + '/o', '<u4').reshape(-1, 3).astype(np.int64)
used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); V, N, big = V[used], NV[used], big[used]
fN = normals(V, F); turned = ((fN * N).sum(1) < .5) & (np.linalg.norm(fN, axis=1) > .9); N[turned] = fN[turned]; none_ = np.linalg.norm(N, axis=1) < .9; N[none_] = N[np.nonzero(~none_)[0][cKDTree(V[~none_]).query(V[none_])[1]]] if none_.any() else N[none_]; assert (np.linalg.norm(N, axis=1) > .9).all(); say('directions mended at the edges of thin cloth:', int(turned.sum()), 'of', len(N))
# ---- laid flat, the head larger
vm, idx, uv = xatlas.parametrize(big.astype(np.float32), F.astype(np.uint32)); idx = idx.astype(np.int64); say('laid flat', len(V), '->', len(vm))
at = uv * R - .5; T = at[idx]; a, b, cc = T[:, 0], T[:, 1], T[:, 2]; px, py, ti, wt = [], [], [], []; mn = np.ceil(T.min(1) - .01).astype(int).clip(0); mx = np.floor(T.max(1) + .01).astype(int).clip(max=R - 1); den = (b[:, 0] - a[:, 0]) * (cc[:, 1] - a[:, 1]) - (cc[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); sz = (mx - mn + 1).clip(0); cnt = sz.prod(1); cnt[np.abs(den) < 1e-9] = 0
q = np.repeat(np.arange(len(T)), cnt); o = np.arange(len(q)) - np.repeat(np.cumsum(cnt) - cnt, cnt); X = mn[q, 0] + o % sz[q, 0].clip(1); Y = mn[q, 1] + o // sz[q, 0].clip(1)
w1 = ((X - a[q, 0]) * (cc[q, 1] - a[q, 1]) - (cc[q, 0] - a[q, 0]) * (Y - a[q, 1])) / den[q]; w2 = ((b[q, 0] - a[q, 0]) * (Y - a[q, 1]) - (X - a[q, 0]) * (b[q, 1] - a[q, 1])) / den[q]; ok = (w1 > -.02) & (w2 > -.02) & (w1 + w2 < 1.02); q, X, Y, w1, w2 = q[ok], X[ok], Y[ok], w1[ok], w2[ok]; W = np.stack([1 - w1 - w2, w1, w2], 1); vi = vm[idx[q]]
P = np.einsum('ij,ijk->ik', W, V[vi]); Q = np.einsum('ij,ijk->ik', W, N[vi]); Q /= np.linalg.norm(Q, axis=1)[:, None].clip(1e-9)
# each spot takes the colour of the coloured voxels around it: first onto the true surface, then the nearest few by distance
s = V0[tree.query(P + 1. * Q, workers=-1)[1]]; along = ((s - P) * Q).sum(1); P2 = P + Q * along.clip(-3, 3)[:, None]; d, i = cKDTree(vox + .5).query(P2, k=8, workers=-1); w = np.exp(-(d / .62) ** 2) + 1e-9; col = (rgb[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; say('coloured', len(P), 'spots; typical distance', round(float(np.median(d[:, 0])), 2))
tex = np.zeros((R, R, 3), np.uint8); tex[Y, X] = col.round().clip(0, 255); hole = np.ones((R, R), bool); hole[Y, X] = False; im = nd.distance_transform_edt(hole, return_indices=True, return_distances=False); tex = tex[im[0], im[1]]
# ---- z up, facing -y  ->  y up, facing +z
turn = lambda A: np.stack([A[:, 0], A[:, 2], -A[:, 1]], 1); V, N = turn(V), turn(N); lo, hi = V.min(0), V.max(0); mid = [(lo[0] + hi[0]) / 2, lo[1], np.median(V[:, 2])]; V = (V - mid) * 1.75 / (hi[1] - lo[1])
buf = io.BytesIO(); Image.fromarray(tex).save(buf, 'PNG'); img = buf.getvalue(); parts = [V[vm].astype('<f4').tobytes(), N[vm].astype('<f4').tobytes(), uv.astype('<f4').tobytes(), idx.astype('<u4').tobytes(), img + b'\0' * (-len(img) % 4)]; off = np.cumsum([0] + [len(p) for p in parts]).tolist(); n = len(vm); p = V[vm]
acc = lambda i, t, c, y, **k: {'bufferView': i, 'componentType': t, 'count': c, 'type': y, **k}
J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}], 'textures': [{'source': 0}], 'images': [{'bufferView': 4, 'mimeType': 'image/png'}], 'buffers': [{'byteLength': off[-1]}],
     'bufferViews': [{'buffer': 0, 'byteOffset': off[i], 'byteLength': len(q)} for i, q in enumerate(parts)], 'accessors': [acc(0, 5126, n, 'VEC3', min=p.min(0).tolist(), max=p.max(0).tolist()), acc(1, 5126, n, 'VEC3'), acc(2, 5126, n, 'VEC2'), acc(3, 5125, idx.size, 'SCALAR')]}
h = json.dumps(J).encode(); h += b' ' * (-len(h) % 4); body = b''.join(parts); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(body)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(body), 0x004E4942) + body); say(out, n, idx.shape)
