"""4. A mesh + its sheet → a coloured GLB:

  python skin.py mesh.npz sheet.png out.glb <three's meshopt_simplifier.module.js> [40000 triangles] [id]

The drawing is first bent gently onto the mesh's outline. Colours are read from the view a surface faces; what neither
view sees takes the colour of the nearest seen place along the surface. With an id of tools/figures.json, the same goes
for what lies beside its line down the side. GAP: smallest paper gap (pixels) left out. Then tools/figure.py fits the
joints. Needs numpy, scipy, opencv, Pillow, xatlas and node.
"""
import sys, io, json, struct, subprocess, tempfile, os, numpy as np, cv2, xatlas
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
mesh, sheet, out, LIB = sys.argv[1:5]; TRIS = int((sys.argv[5:] + ['40000'])[0]); TOOL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'simplify.mjs'); LIB = os.path.abspath(LIB)
ARG = 6; d = np.load(mesh); V, F = d['v'].astype(float), d['f'].astype(np.int64)
def pieces(V, F): n, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(V),) * 2), False); return n, l[F[:, 0]]
n, l = pieces(V, F); size = np.bincount(l, minlength=n); F = F[size[l] > .004 * len(F)]; print('pieces', n, 'kept', (size > .004 * size.sum()).sum())
used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used)); V, F = V[used], m[F]
vol = np.einsum('ij,ij->i', V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum(); F = F if vol > 0 else F[:, ::-1]
# a light smoothing (Taubin): takes the grid's steps away, keeps the size
E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(V),) * 2).tocsr(); deg = np.asarray(A.sum(1)).clip(1)
for k in range(6): V = V + .5 * (A @ V / deg - V); V = V - .53 * (A @ V / deg - V)
with tempfile.TemporaryDirectory() as t:
    V.astype('<f4').tofile(t + '/p'); F.astype('<u4').tofile(t + '/i'); print(subprocess.run(['node', TOOL, LIB, t + '/p', t + '/i', str(TRIS), t + '/o'], check=True, capture_output=True, text=True).stdout.strip()); F = np.fromfile(t + '/o', '<u4').reshape(-1, 3).astype(np.int64)
used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used)); V, F = V[used], m[F]
fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None].clip(1e-12)
# ---- views
g = np.asarray(Image.open(sheet).convert('RGBA')).astype(int); bg = np.median(np.r_[g[:8].reshape(-1, 4), g[:, :8].reshape(-1, 4)], 0); far = np.abs(g[..., :3] - bg[:3]).max(2) > 16 if g[..., 3].min() > 250 else g[..., 3] > 100
# paper that only touches the figure's inside (white clothes) belongs to it
lab, k = nd.label(~far); edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); mask = nd.binary_opening(~np.isin(lab, edge[edge > 0]), iterations=1); lab, k = nd.label(nd.binary_dilation(mask, iterations=6)); sz = nd.sum(mask, lab, range(1, k + 1)); big = sorted([i + 1 for i in np.argsort(-np.array(sz))[:2] if sz[i] > .25 * max(sz)], key=lambda i: nd.center_of_mass(lab == i)[1])
views = []
for i in big: q = mask & (lab == i); ys, xs = np.nonzero(q); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; views.append((g[y0:y1, x0:x1, :3].astype(np.uint8), q[y0:y1, x0:x1])); print('view', x1 - x0, y1 - y0)
# ---- the mesh seen from the front and from behind, at H pixels tall
H = 1024; lo, hi = V.min(0), V.max(0); K = (H - 1) / (hi[1] - lo[1]); PAD = 40
def look(sign):
    w = int((hi[0] - lo[0]) * K) + 1; x = (V[:, 0] - lo[0]) * K if sign > 0 else (hi[0] - V[:, 0]) * K; P = np.c_[x + PAD, (hi[1] - V[:, 1]) * K + PAD]; Z = np.full((H + 2 * PAD, w + 2 * PAD), -9., np.float32); z = V[:, 2] * sign
    for f in F:   # a true depth map: each triangle's depth at each pixel it covers
        a, b, c = P[f]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1; den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-6: continue
        gx = np.arange(x0, x1)[None]; gy = np.arange(y0, y1)[:, None]; u = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / den; v = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / den; t = 1 - u - v
        box = Z[y0:y1, x0:x1]; box[:] = np.where((u >= -.02) & (v >= -.02) & (t >= -.02), np.maximum(box, u * z[f[0]] + v * z[f[1]] + t * z[f[2]]), box)
    return P, Z
def rim(b):
    """the outline's points and which way each faces"""
    s = nd.gaussian_filter(b.astype(np.float32), 2.5); gy, gx = np.gradient(s); y, x = np.nonzero(b & ~nd.binary_erosion(b)); n = -np.c_[gx[y, x], gy[y, x]]; return np.c_[x, y].astype(np.float32), n / np.linalg.norm(n, axis=1)[:, None].clip(1e-6)
def fit(img, q, Z):
    """bend the drawing onto the mesh's outline: same box first, then each stretch of the mesh's outline is drawn to the
    nearest stretch of the drawing's that faces the same way, gently and in ever finer steps, so the inside only follows"""
    M = Z > -8; ys, xs = np.nonzero(M); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; sz = (x1 - x0, y1 - y0); put = lambda a, o: (o.__setitem__((slice(y0, y1), slice(x0, x1)), a), o)[1]
    # paper shut in between an arm and the body is not the figure's: it is truly paper, where white cloth is a little grey
    lab, k = nd.label((np.abs(img.astype(int) - bg[:3]).max(2) <= 16) & q); least = float(os.environ.get('GAP', 50)) * (img.shape[0] / 920) ** 2
    for c in range(1, k + 1): r = lab == c; q = q & ~nd.binary_dilation(r) if r.sum() >= least and np.abs(img[r].mean(0) - bg[:3]).max() <= 5 else q
    core = nd.binary_erosion(q, iterations=max(2, round(img.shape[0] / 230))); im = nd.distance_transform_edt(~core, return_indices=True, return_distances=False); full = img[im[0], im[1]]
    I = put(cv2.resize(full, sz, interpolation=cv2.INTER_AREA if img.shape[0] > sz[1] else cv2.INTER_CUBIC), np.zeros(M.shape + (3,), np.uint8)); Q = put(cv2.resize(q.astype(np.uint8) * 255, sz), np.zeros(M.shape, np.uint8)); near = nd.distance_transform_edt(Q < 128, return_indices=True, return_distances=False); I = I[near[0], near[1]]
    shut = lambda b: nd.binary_closing(np.pad(b, 9), iterations=7)[9:-9, 9:-9]; (p, n), (t, tn) = rim(shut(M)), rim(shut(Q > 128));   # narrow gaps are no outline
    tree = cKDTree(np.c_[t, tn * 40]); yy, xx = np.mgrid[:M.shape[0], :M.shape[1]].astype(np.float32); D = np.zeros(M.shape + (2,), np.float32); px, py = p.astype(int).T
    for s in (90, 60, 40, 28, 20, 14, 10, 10):
        at = p + D[py, px]; d, k = tree.query(np.c_[at, n * 40]); r = t[k] - at; ok = d < max(24, min(60, s)); w = np.zeros(M.shape, np.float32); w[py[ok], px[ok]] = 1; f = np.zeros(M.shape + (2,), np.float32); f[py[ok], px[ok]] = r[ok]
        g = cv2.GaussianBlur(w, (0, 0), s); D += .8 * cv2.GaussianBlur(f, (0, 0), s) / (g + .15 * g[py, px].mean())[..., None]
    J = cv2.remap(I, xx + D[..., 0], yy + D[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); R = cv2.remap(Q, xx + D[..., 0], yy + D[..., 1], cv2.INTER_LINEAR) > 128; o = lambda b: round((M & b).sum() / (M | b).sum(), 3); print('outline overlap before', o(Q > 128), 'after', o(R), 'largest move', round(float(np.linalg.norm(D[M], axis=1).max()), 1)); return J
PF, ZF = look(1); PB, ZB = look(-1); IF = fit(*views[0], ZF); IB = fit(*views[1], ZB) if len(views) > 1 else fit(views[0][0][:, ::-1], views[0][1][:, ::-1], ZB)
# ---- unwrap and bake
vm, idx, uv = xatlas.parametrize(V.astype(np.float32), F.astype(np.uint32), N.astype(np.float32)); vm = vm.astype(int); idx = idx.astype(int); R = 1024; T = np.full((R, R), -1, np.int32); uvp = uv * (R - 1)
for i, t in enumerate(uvp[idx]): cv2.fillConvexPoly(T, np.round(t).astype(np.int32), i)
ty, tx = np.nonzero(T >= 0); tri = T[ty, tx]; a, b, c = [uvp[idx[tri, k]] for k in range(3)]; p = np.c_[tx, ty]; den = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); den = np.where(np.abs(den) < 1e-9, 1e-9, den); w0 = ((b[:, 1] - c[:, 1]) * (p[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (p[:, 1] - c[:, 1])) / den; w1 = ((c[:, 1] - a[:, 1]) * (p[:, 0] - c[:, 0]) + (a[:, 0] - c[:, 0]) * (p[:, 1] - c[:, 1])) / den; w = np.clip(np.c_[w0, w1, 1 - w0 - w1], 0, 1); w /= w.sum(1, keepdims=True)
vi = vm[idx[tri]]; X = np.einsum('ij,ijk->ik', w, V[vi]); Nn = np.einsum('ij,ijk->ik', w, N[vi]); Nn /= np.linalg.norm(Nn, axis=1)[:, None].clip(1e-9)
def read(q, z, n, Z, I, sign):
    x, y = q.T; col = np.stack([nd.map_coordinates(I[..., k].astype(np.float32), [y, x], order=1, mode='nearest') for k in range(3)], 1); seen = z * sign > nd.map_coordinates(nd.maximum_filter(Z, 5), [y, x], order=0) - .006 - .004 / np.abs(n).clip(.2)
    ledge = lambda r: nd.maximum_filter(Z, r) - nd.minimum_filter(np.where(Z < -8, 9, Z), r) > .055; step = ledge(9)   # beside a step in depth the drawing may show the other side
    if 'jaw' in FIG: a, b, r = FIG['jaw']; h = 1.75 - (np.arange(len(Z)) - PAD) / K * 1.75 / (hi[1] - lo[1]); step |= ledge(r) & ((h > a) & (h < b))[:, None]   # a wider berth where hair frames the jaw
    seen &= ~nd.map_coordinates(step.astype(np.uint8), [y, x], order=0).astype(bool); return col, np.where(seen, (n * sign).clip(0), 0)
FIG = json.load(open(os.environ.get('FIGURES') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figures.json')))[sys.argv[ARG]] if len(sys.argv) > ARG else {}
def by(P3):   # beside the line down the side a skirt and a sleeve lie too close in the drawing to tell apart
    if 'side' not in FIG: return np.zeros(len(P3), bool)
    k = 1.75 / (hi[1] - lo[1]); y = (P3[:, 1] - lo[1]) * k; ys, xs = zip(*FIG['side']); return (np.abs(np.abs(P3[:, 0] - (lo[0] + hi[0]) / 2) * k - np.interp(y, ys, xs)) < FIG.get('edge', .03)) & (y > ys[0] - .15) & (y < 1.12)
def flat(P3, n):   # "flat" [from, to, half-width, z]: a face under a fringe takes the front view as it is, whatever way a spot looks
    if 'flat' not in FIG: return np.zeros(len(P3), bool)
    k = 1.75 / (hi[1] - lo[1]); a, b, r, z = FIG['flat']; y = (P3[:, 1] - lo[1]) * k; return (y > a) & (y < b) & (np.abs(P3[:, 0] - (lo[0] + hi[0]) / 2) * k < r) & ((P3[:, 2] - (lo[2] + hi[2]) / 2) * k > z)
def both(qf, qb, P3, n, F_, B_): z = P3[:, 2]; cf, wf = read(qf, z, n, ZF, F_, 1); wf = np.where(flat(P3, n), 1, wf); cb, wb = read(qb, z, n, ZB, B_, -1); return np.where((wf >= wb)[:, None], cf, cb), np.maximum(wf, wb) * ~by(P3)
at = lambda A: np.einsum('ij,ijk->ik', w, A[vi]); col, good = both(at(PF), at(PB), X, Nn[:, 2], IF, IB); sure = good > .2
# what neither view sees: the colour of the nearest seen place along the surface itself, so a cheek never takes the hair's in front of it
vc, vg = both(PF, PB, V, N[:, 2], cv2.medianBlur(IF, 17), cv2.medianBlur(IB, 17)); E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); far = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1) * (1 + 2 * np.linalg.norm(N[E[:, 0]] - N[E[:, 1]], axis=1)) + 1e-6
src = np.nonzero(vg > .4)[0]; dist, _, frm = dijkstra(coo_matrix((far, E.T), (len(V),) * 2).tocsr(), directed=False, indices=src, min_only=True, return_predecessors=True); lost = frm < 0; kin = cKDTree(V[src]).query(V[lost])[1]; frm = np.where(lost, 0, frm); frm[lost] = src[kin]; vc = vc[frm]
col[~sure] = at(vc)[~sure]; print('read directly', round(sure.mean(), 3))
tex = np.zeros((R, R, 3), np.uint8); tex[ty, tx] = col.clip(0, 255); hole = np.ones((R, R), bool); hole[ty, tx] = False; im = nd.distance_transform_edt(hole, return_indices=True, return_distances=False); tex = tex[im[0], im[1]]
buf = io.BytesIO(); Image.fromarray(tex).save(buf, 'PNG'); img = buf.getvalue(); s = 1.75 / (hi[1] - lo[1]); P = ((V - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s)[vm].astype('<f4'); parts = [P.tobytes(), N[vm].astype('<f4').tobytes(), uv.astype('<f4').tobytes(), idx.astype('<u4').tobytes(), img + b'\0' * (-len(img) % 4)]; off = np.cumsum([0] + [len(q) for q in parts]).tolist()
J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}], 'textures': [{'source': 0}], 'images': [{'bufferView': 4, 'mimeType': 'image/png'}], 'buffers': [{'byteLength': off[-1]}],
     'bufferViews': [{'buffer': 0, 'byteOffset': off[i], 'byteLength': len(q)} for i, q in enumerate(parts)], 'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': P.min(0).tolist(), 'max': P.max(0).tolist()}, {'bufferView': 1, 'componentType': 5126, 'count': len(P), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5126, 'count': len(P), 'type': 'VEC2'}, {'bufferView': 3, 'componentType': 5125, 'count': idx.size, 'type': 'SCALAR'}]}
h = json.dumps(J).encode(); h += b' ' * (-len(h) % 4); body = b''.join(parts); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(body)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(body), 0x004E4942) + body); print(out, len(P), idx.shape, 'height', round(float(P[:, 1].max()), 3))
