"""3b. For long skirts: close the slits between a skirt's thin sheets and fill what they hide.

  python mend.py mesh.npz out.npz <from> <to> [6] [hem] [id]     heights as parts of the figure (0 feet, 1 crown); radius in cells

Between the two heights every level is closed and filled, so a torn cloth becomes one smooth one; with a hem
height the skirt ends there in one even line. With an id of
tools/figures.json, its line down the side keeps the sleeves apart from the skirt. Elsewhere the shape stays. Needs numpy, scipy, scikit-image."""
import sys, os, json, numpy as np
from scipy import ndimage as nd
from skimage.measure import marching_cubes
d = np.load(sys.argv[1]); V, F = d['v'].astype(float), d['f'].astype(np.int64); a, b = float(sys.argv[3]), float(sys.argv[4]); R = float((sys.argv[5:] + ['6'])[0])
lo, hi = V.min(0), V.max(0); c = (hi[1] - lo[1]) / 480; pad = 12; o = lo - pad * c; n = np.ceil((hi - lo) / c).astype(int) + 2 * pad
T = V[F]; pts = np.concatenate([V] + [np.einsum('ijk,j->ik', T, w) for w in ([1/3, 1/3, 1/3], [.5, .5, 0], [0, .5, .5], [.5, 0, .5])])
S = np.zeros(n, bool); S[tuple(np.round((pts - o) / c).astype(int).T)] = True
lab, k = nd.label(~S); solid = lab != lab[0, 0, 0]; shell = solid & ~nd.binary_erosion(solid)
y0, y1 = [int(round((lo[1] + t * (hi[1] - lo[1]) - o[1]) / c)) for t in (a, b)]; m = int(R) + 2
X = np.abs((np.arange(n[0]) * c + o[0] - (lo[0] + hi[0]) / 2) * 1.75 / (hi[1] - lo[1])); Y = (np.arange(n[1]) * c + o[1] - lo[1]) * 1.75 / (hi[1] - lo[1]); body = np.ones(n[:2], bool); slit = ~body
if len(sys.argv) > 7:
    side = json.load(open(os.environ.get('FIGURES') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figures.json')))[sys.argv[7]]['side']; ys, xs = zip(*side); line = np.interp(Y, ys, xs)[None]; body = X[:, None] < line
    slit = (np.abs(X[:, None] - line) < 1.6 * c * 1.75 / (hi[1] - lo[1])) & (Y > ys[0] - .1) & (Y < 1.16)
solid &= ~slit[..., None]; whole = solid.copy(); solid &= body[..., None]
part = solid[:, y0 - m:y1 + m]; big = nd.distance_transform_edt(~part) <= R; shut = nd.distance_transform_edt(np.pad(big, 1, mode='edge'))[1:-1, 1:-1, 1:-1] > R; shut |= part
for y in range(shut.shape[1]): shut[:, y] = nd.binary_fill_holes(shut[:, y])
f = solid.copy(); f[:, y0:y1] = shut[:, m:m + y1 - y0] & (body & ~slit)[:, y0:y1, None]
if len(sys.argv) > 6:   # down to the hem the skirt keeps the outline it has a little above it, below it only the legs stay
    h = int(round((lo[1] + float(sys.argv[6]) * (hi[1] - lo[1]) - o[1]) / c)); t = h + 18; f[:, h:t] |= f[:, t:t + 1]
    for y in range(max(h - 24, 0), h): l, k = nd.label(solid[:, y]); f[:, y] = np.isin(l, [j for j in range(1, k + 1) if (l == j).sum() > 60 and nd.binary_erosion(l == j, iterations=3).any()])
f |= whole & ~body[..., None]
g = nd.gaussian_filter(f.astype(np.float32), 1.); v, t, _, _ = marching_cubes(g, .5); print('cells', n.tolist(), 'filled', int(f.sum() - solid.sum()), 'mesh', v.shape, t.shape); np.savez(sys.argv[2], v=v * c + o, f=t)
