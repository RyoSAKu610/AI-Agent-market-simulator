"""3b. Tidying a body before it is coloured, as the "mend" entry of tools/figures.json says:

  python mend.py mesh.npz sheet.png out.npz <id>

  skirt [from, to, radius]  between these heights the slits between a long skirt's thin sheets are closed and what they
                            hide is filled, so a torn cloth becomes one smooth one
  hem   height              the skirt ends here in one even line; below it only the legs stay
  thin  [from, to, z, t]    between these heights and in front of z, what is thinner than t from top to bottom goes
                            (a headscarf's edge that came out as the peak of a cap)
  cut   [{x, y, back, front}] within x and y, nothing stays behind the line `back` or before `front` ([[height, depth], …])
                            (`round`: how fast `front` falls back to the sides)
  knot  {is, near, y, deep} what the back view shows in this colour between these heights stands out from the back
The line down the side (`side`) keeps the sleeves apart from the skirt. Lengths are metres of a figure 1.75 tall that
stands on 0. Needs numpy, scipy, scikit-image, Pillow."""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.measure import marching_cubes
mesh, sheet, out, id_ = sys.argv[1:5]; fig = json.load(open(os.environ.get('FIGURES') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figures.json')))[id_]; todo = fig['mend']
d = np.load(mesh); V, F = d['v'].astype(float), d['f'].astype(np.int64); lo, hi = V.min(0), V.max(0); k = 1.75 / (hi[1] - lo[1]); mid = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); V = (V - mid) * k   # as skin.py will place it
c = 1.75 / 480; pad = 14; o = V.min(0) - pad * c; n = np.ceil((V.max(0) - o) / c).astype(int) + pad; X, Y, Z = [np.arange(m) * c + a for m, a in zip(n, o)]
T = V[F]; pts = np.concatenate([V] + [np.einsum('ijk,j->ik', T, w) for w in ([1/3, 1/3, 1/3], [.5, .5, 0], [0, .5, .5], [.5, 0, .5])]); S = np.zeros(n, bool); S[tuple(np.round((pts - o) / c).astype(int).T)] = True
lab, _ = nd.label(~S); solid = lab != lab[0, 0, 0]
if 'thin' in todo:
    a, b, z, t = todo['thin']; m = int(t / c); run = nd.binary_opening(np.pad(solid, ((0, 0), (m, m), (0, 0))), np.ones((1, m, 1), bool))[:, m:-m]; solid &= run | ~(((Y > a) & (Y < b))[None, :, None] & (Z > z)[None, None])
for q in todo.get('cut', []):
    at = (np.abs(X)[:, None, None] < q['x']) & ((Y > q['y'][0]) & (Y < q['y'][1]))[None, :, None]; line = lambda l: np.interp(Y, *zip(*l))[None, :, None]
    if 'back' in q: solid &= ~(at & (Z[None, None] < line(q['back'])))
    if 'front' in q: solid &= ~(at & (Z[None, None] > line(q['front']) - q.get('round', 0) * X[:, None, None] ** 2))
f = solid.copy()
if 'skirt' in todo:
    a, b, R = todo['skirt']; ys, xs = zip(*fig['side']); line = np.interp(Y, ys, xs)[None]; body = np.abs(X)[:, None] < line; slit = (np.abs(np.abs(X)[:, None] - line) < 1.6 * c) & (Y > ys[0] - .1) & (Y < 1.16); solid &= ~slit[..., None]
    y0, y1 = int((a - o[1]) / c), int((b - o[1]) / c); m = R + 2; part = (solid & body[..., None])[:, y0 - m:y1 + m]; big = nd.distance_transform_edt(~part) <= R; shut = part | (nd.distance_transform_edt(np.pad(big, 1, mode='edge'))[1:-1, 1:-1, 1:-1] > R)
    for y in range(shut.shape[1]): shut[:, y] = nd.binary_fill_holes(shut[:, y])
    f = solid & body[..., None]; f[:, y0:y1] = shut[:, m:m + y1 - y0] & (body & ~slit)[:, y0:y1, None]
    if 'hem' in todo:
        h = int(round((todo['hem'] - o[1]) / c)); f[:, h:h + 18] |= f[:, h + 18:h + 19]
        for y in range(max(h - 24, 0), h): l, j = nd.label(solid[:, y]); f[:, y] = np.isin(l, [i for i in range(1, j + 1) if (l == i).sum() > 60 and nd.binary_erosion(l == i, iterations=3).any()])
    f |= solid & ~body[..., None]
if 'knot' in todo:   # the back view, laid over the same box, mirrored
    q = todo['knot']; g = np.asarray(Image.open(sheet).convert('RGB')).astype(int)[:, -(Image.open(sheet).width // 2):]; ys, xs = np.nonzero(np.abs(g - 253).max(2) > 16); g = g[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = g.shape[:2]; m = np.abs(g / 255 - q['is']).max(2) < q['near']
    m = nd.binary_fill_holes(nd.binary_opening(nd.binary_closing(m, iterations=5), iterations=2)); u = np.round((1 - (X - V[:, 0].min()) / np.ptp(V[:, 0])) * (w - 1)).astype(int); v = np.round((1 - Y / 1.75) * (h - 1)).astype(int); ok = ((u >= 0) & (u < w))[:, None] & ((v >= 0) & (v < h) & (Y > q['y'][0]) & (Y < q['y'][1]))[None]
    M = m[v.clip(0, h - 1)][:, u.clip(0, w - 1)].T & ok; r = nd.distance_transform_edt(M) * c; deep = nd.gaussian_filter(q['deep'] * (1 - np.exp(-r / .018)) * M, 1.5); back = np.where(f.any(2), f.argmax(2), 0); print('knot', int(M.sum()), 'cells')
    for x, y in zip(*np.nonzero(deep > c)): z = back[x, y]; f[x, y, max(z - int(round(deep[x, y] / c)), 1):z] |= z > 0
v, t, _, _ = marching_cubes(nd.gaussian_filter(f.astype(np.float32), 1.), .5); print('cells', n.tolist(), 'changed', int((f != (lab != lab[0, 0, 0])).sum()), 'mesh', v.shape, t.shape); np.savez(out, v=v * c + o, f=t)
