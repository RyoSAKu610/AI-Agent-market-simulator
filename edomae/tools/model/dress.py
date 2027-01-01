"""5. The face and the finery: eyes and mouth from the drawing onto the model made from it, then the cloth (weave.py).

  python dress.py <in.glb> <the drawing, RGBA cut-out> <out.glb> words …            (the words used for each resident: looks.json)
  python dress.py <in.glb> <drawing> <look.png> look x0,y0,x1,y1                    only shows both side by side, with a ruler

  x0,y0,x1,y1>cx,cy,sx,sy    a box of the drawing (its own pixels) goes to cx,cy on the model, sx and sy times as large;
                             with ! at the end whole, without it only its lines, in the model's own tone
  eye:s,cx,cy,near,tilt      where the drawing was seen from; found and told when it is not given, and then worth keeping:
                             the places below are measured with it
  dab:cx,cy,rx,ry,qx,qy      a place on the face takes the tone found at qx,qy
  weave:<kind>,…             cloth, all round, in metres on the model
  over:<picture>             a picture as the drawing's eye sees it (pins.py)
  back:<picture>,y,half      an emblem on the back
Needs numpy, scipy, Pillow and opencv.
"""
import os, sys, io, json, struct, time, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy.optimize import minimize
from scipy import ndimage as nd
from weave import weave
src, pic, out = sys.argv[1:4]; t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True)
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); base = 28 + n; view = lambda i: b[base + J['bufferViews'][i]['byteOffset']:][:J['bufferViews'][i]['byteLength']]
P = np.frombuffer(view(0), '<f4').reshape(-1, 3).astype(float); N = np.frombuffer(view(1), '<f4').reshape(-1, 3).astype(float); uv = np.frombuffer(view(2), '<f4').reshape(-1, 2); I = np.frombuffer(view(3), '<u4').reshape(-1, 3).astype(np.int64); T = np.asarray(Image.open(io.BytesIO(view(4))).convert('RGB')).astype(np.float32); R = T.shape[0]
assert Image.open(pic).mode == 'RGBA', 'the drawing must be cut out'; D = np.asarray(Image.open(pic)).astype(np.float32); K = 2 if D.shape[0] < 1400 else 1; h, w = D.shape[0] * K, D.shape[1] * K; D = cv2.resize(D, (w, h), interpolation=cv2.INTER_CUBIC).clip(0, 255); A = D[..., 3] > 128; D = D[..., :3]
TONE = float(os.environ.get('TONE', '.8')); words = sys.argv[4:]; LOOK = words[0] == 'look'; told = lambda k: [q[len(k) + 1:].split(',') for q in words if q.startswith(k + ':')]
DAB = [[float(v) for v in q] for q in told('dab')]; WEAVE = told('weave'); OVER = [q[0] for q in told('over')]; BACK = told('back'); PUT = []
for q in words:
    if '>' in q: a_, b_ = q.split('>'); PUT.append(([float(v) * K for v in a_.split(',')], [float(v) for v in b_.rstrip('!').split(',')], b_.endswith('!')))
BOX = [[float(v) * K for v in words[1].split(',')]] if LOOK else [a for a, *_ in PUT]; assert BOX, 'which parts?'
# ---- every spot of the texture: where it is on the body
at = uv * R - .5; Q = at[I]; a, c, d = Q[:, 0], Q[:, 1], Q[:, 2]; mn = np.ceil(Q.min(1) - .01).astype(int).clip(0); mx = np.floor(Q.max(1) + .01).astype(int).clip(max=R - 1); den = (c[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (d[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]); sz = (mx - mn + 1).clip(0); cnt = sz.prod(1); cnt[np.abs(den) < 1e-9] = 0
q = np.repeat(np.arange(len(Q)), cnt); k = np.arange(len(q)) - np.repeat(np.cumsum(cnt) - cnt, cnt); X = mn[q, 0] + k % sz[q, 0].clip(1); Y = mn[q, 1] + k // sz[q, 0].clip(1)
w1 = ((X - a[q, 0]) * (d[q, 1] - a[q, 1]) - (d[q, 0] - a[q, 0]) * (Y - a[q, 1])) / den[q]; w2 = ((c[q, 0] - a[q, 0]) * (Y - a[q, 1]) - (X - a[q, 0]) * (c[q, 1] - a[q, 1])) / den[q]; ok = (w1 > -.02) & (w2 > -.02) & (w1 + w2 < 1.02); q, X, Y, w1, w2 = q[ok], X[ok], Y[ok], w1[ok], w2[ok]; W = np.stack([1 - w1 - w2, w1, w2], 1)
S = np.einsum('ij,ijk->ik', W, P[I[q]]); NR = np.einsum('ij,ijk->ik', W, N[I[q]]); NR /= np.linalg.norm(NR, axis=1)[:, None].clip(1e-9); col = T[Y, X]; say('spots', len(S))
# ---- the eye that saw the drawing: size, place, distance and tilt that lay the body's outline on the drawing's
mid = np.array([0, .875, 0]); ys, xs = np.nonzero(A); H = ys.max() - ys.min()
def cam(p, S):
    s, cx, cy, inv, tilt = p; inv = np.clip(inv, 0, .6); v = S - mid; c, z = np.cos(tilt), np.sin(tilt); y = v[:, 1] * c - v[:, 2] * z; d = v[:, 1] * z + v[:, 2] * c; g = s * H / 1.75 / (1 - d * inv); return cx * w + v[:, 0] * g, cy * h - y * g, d
L = 360 / h; small = cv2.resize(A.astype(np.uint8), (int(w * L), 360), interpolation=cv2.INTER_AREA) > 0; pick = np.random.default_rng(0).choice(len(S), 250000)
def miss(p):
    x, y, _ = cam(p, S[pick]); x, y = (x * L).astype(int), (y * L).astype(int); ok = (x >= 0) & (y >= 0) & (x < small.shape[1]) & (y < 360); m = np.zeros(small.shape, np.uint8); m[y[ok], x[ok]] = 1; m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0; return 1 - (m & small).sum() / (m | small).sum()
p0 = np.array([1, (xs.min() + xs.max()) / 2 / w, (ys.min() + ys.max()) / 2 / h, .15, 0]); EYE = told('eye'); best = np.array([float(v) for v in EYE[0]]) if EYE else minimize(miss, p0, method='Nelder-Mead', options=dict(initial_simplex=p0 + np.vstack([np.zeros(5), np.diag([.03, .02, .02, .15, .05])]), maxiter=130)).x; say('outline overlap', round(1 - miss(best), 4), 'eye:' + ','.join(f'{v:.4f}' for v in best))
x, y, dep = cam(best, S); xi, yi = x.round().astype(int).clip(0, w - 1), y.round().astype(int).clip(0, h - 1)
def cells(Q, mx_, my_):                  # every whole point inside every triangle: which triangle, where, and its three shares
    a, c, d = Q[:, 0], Q[:, 1], Q[:, 2]; mn = np.ceil(Q.min(1)).astype(int).clip(0); mx = np.minimum(np.floor(Q.max(1)).astype(int), [mx_ - 1, my_ - 1]); den = (c[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (d[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]); sz = (mx - mn + 1).clip(0); cnt = sz.prod(1); cnt[np.abs(den) < 1e-9] = 0
    q = np.repeat(np.arange(len(Q)), cnt); k = np.arange(len(q)) - np.repeat(np.cumsum(cnt) - cnt, cnt); X = mn[q, 0] + k % sz[q, 0].clip(1); Y = mn[q, 1] + k // sz[q, 0].clip(1)
    w1 = ((X - a[q, 0]) * (d[q, 1] - a[q, 1]) - (d[q, 0] - a[q, 0]) * (Y - a[q, 1])) / den[q]; w2 = ((c[q, 0] - a[q, 0]) * (Y - a[q, 1]) - (X - a[q, 0]) * (c[q, 1] - a[q, 1])) / den[q]; ok = (w1 > -1e-3) & (w2 > -1e-3) & (w1 + w2 < 1.001); return q[ok], X[ok], Y[ok], np.stack([1 - w1 - w2, w1, w2], 1)[ok]
vx, vy, vd = cam(best, P); q, X2, Y2, B = cells(np.stack([vx, vy], 1)[I], w, h); dp = (B * vd[I[q]]).sum(1); o = np.argsort(dp); Z = np.full((h, w), -9., np.float32); Z[Y2[o], X2[o]] = dp[o]; hit = Z > -9
tu = np.einsum('ij,ijk->ik', B, uv[I[q]]); tc = T[(tu[:, 1] * R).astype(int).clip(0, R - 1), (tu[:, 0] * R).astype(int).clip(0, R - 1)]; sh = np.zeros((h, w, 3), np.float32); sh[Y2[o], X2[o]] = tc[o]; seen = dep > cv2.erode(np.where(hit, Z, 9).astype(np.float32), np.ones((3, 3)))[yi, xi] - .012
near = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); sh = sh[near[0], near[1]]; both = cv2.morphologyEx(hit.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool) & A
yy, xx = np.mgrid[:h, :w]
# ---- the drawing's own colours: each family of colours moves to where the drawing has it, all round the body
def families():
    global sh, T, col
    v = nd.binary_erosion(both, iterations=3 * K) & (nd.uniform_filter(np.where(hit, 1., 0), 5) > .99); a_, b_ = cv2.GaussianBlur(sh, (0, 0), 2 * K)[v], cv2.GaussianBlur(D, (0, 0), 2 * K)[v]; g_ = np.random.default_rng(2).choice(len(a_), min(len(a_), 60000), replace=False); a_, b_ = a_[g_], b_[g_]
    cv2.setRNGSeed(1); _, lab_, cen = cv2.kmeans(a_.astype(np.float32), 9, None, (3, 60, .2), 3, cv2.KMEANS_PP_CENTERS); lab_ = lab_.ravel(); n_ = np.bincount(lab_, minlength=9); go = np.stack([np.median(b_[lab_ == i], 0) - np.median(a_[lab_ == i], 0) for i in range(9)]); off = np.stack([np.median(np.linalg.norm(b_[lab_ == i] - a_[lab_ == i] - go[i], axis=1)) for i in range(9)]); sure = (n_ / n_.sum() > .01) * np.exp(-(off / 45) ** 2)
    for i in np.argsort(-n_): say('  colour', cen[i].round().astype(int).tolist(), 'moves', go[i].round().astype(int).tolist(), 'share', round(n_[i] / n_.sum(), 2), 'sure', round(float(sure[i]), 2))
    def move(im):
        f_ = im.reshape(-1, 3).astype(np.float32); r_ = np.empty_like(f_)
        for i in range(0, len(f_), 400000): q_ = f_[i:i + 400000]; d_ = ((q_[:, None] - cen[None]) ** 2).sum(2); w_ = np.exp(-d_ / (2 * 26 ** 2)) + 1e-6; w_ /= w_.sum(1)[:, None]; r_[i:i + 400000] = q_ + TONE * (w_ * sure) @ go
        return r_.clip(0, 255).reshape(im.shape)
    sh = move(sh); T = move(T); col = T[Y, X]
if TONE: families()
if LOOK:
    x0, y0, x1, y1 = [int(v) for v in BOX[0]]; z = 1400 // (x1 - x0) or 1; two = []
    for im in (D, sh):
        c = Image.fromarray(im[y0:y1, x0:x1].clip(0, 255).astype(np.uint8)).resize(((x1 - x0) * z // 2, (y1 - y0) * z // 2), Image.LANCZOS); d_ = ImageDraw.Draw(c)
        for v in range(0, 3000, 10):
            for ax, lo_, hi_ in ((0, x0, x1), (1, y0, y1)):
                if lo_ <= v * K < hi_: t_ = (v * K - lo_) * z / 2; big = v % 50 == 0; d_.line([(t_, 0), (t_, c.height)] if ax == 0 else [(0, t_), (c.width, t_)], fill=(255, 0, 0) if big else (120, 200, 255), width=1); big and d_.text((t_ + 2, 2) if ax == 0 else (2, t_ + 1), str(v), fill=(255, 0, 0))
        two.append(c)
    o_ = Image.new('RGB', (two[0].width * 2 + 10, two[0].height)); o_.paste(two[0], (0, 0)); o_.paste(two[1], (two[0].width + 10, 0)); o_.save(out); print(o_.size); sys.exit()
yy1 = np.stack([xx, yy, np.ones_like(xx)], -1).astype(np.float32); part = np.zeros((h, w), np.float32); D2 = np.zeros_like(D)
def bring(boxes, M, whole):
    global part, D2
    at = yy1 @ M.T.astype(np.float32); d = cv2.remap(D, at[..., 0], at[..., 1], cv2.INTER_CUBIC); p = np.zeros((h, w), np.float32)
    for x0, y0, x1, y1 in boxes: r = np.sqrt((np.abs(at[..., 0] - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 4 + (np.abs(at[..., 1] - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 4); p = np.maximum(p, ((1.15 - r) / .4).clip(0, 1).astype(np.float32))
    m = both.astype(np.float32); soft = lambda im, s_: cv2.GaussianBlur(im, (0, 0), s_); size = max(q[3] - q[1] for q in boxes)
    if whole: ring = (p > 0) & (p < .3) & both; d = d + np.median(sh[ring] - d[ring], 0)
    else: d = d + soft((sh - d) * m[..., None], size * .45) / (soft(m, size * .45)[..., None] + 1e-3)
    g = p > part; D2[g] = d[g]; part = np.maximum(part, p)
for q, (cx, cy, kx, ky), all_ in PUT: bring([q], np.array([[1 / kx, 0, (q[0] + q[2]) / 2 - cx * K / kx], [0, 1 / ky, (q[1] + q[3]) / 2 - cy * K / ky]], np.float32), all_)
def take(im): fx, fy = x.astype(np.float32), y.astype(np.float32); return np.concatenate([cv2.remap(im, fx[None, i:i + 30000], fy[None, i:i + 30000], cv2.INTER_LINEAR)[0] for i in range(0, len(fx), 30000)])
edge = nd.distance_transform_edt(A).astype(np.float32) / (.006 * h); see = np.array([0, np.sin(best[4]), np.cos(best[4])]); f = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(((v - a) / (b - a)).clip(0, 1)); wt = f(NR @ see, .3, .62) * seen * f(take(edge), .5, 1.6) * take(part)
for cx, cy, rx, ry, qx, qy in DAB:         # a place on the face (say a frown) takes the tone found at another place
    front = (S[:, 2] > .02) & seen; tone_ = np.median(col[front & (np.hypot(x / K - qx, y / K - qy) < 5)], 0); r = (np.abs((x / K - cx) / rx) ** 4 + np.abs((y / K - cy) / ry) ** 4) ** .25; on = f(1.12 - r, 0, .3) * front; col = col * (1 - on[:, None]) + tone_ * on[:, None]
for kind, *par in WEAVE: col = weave(kind, [float(v) for v in par], S, col)
for file, cy_, half in BACK:              # an emblem sewn on the back (RGBA square; its middle and half-size in metres); the cloth around it is smoothed first
    cy_, half = float(cy_), float(half); bk = (S[:, 2] < -.02) & (np.abs(S[:, 0]) < .2) & (np.abs(S[:, 1] - cy_) < .19); cl = np.median(col[bk], 0); ed = np.clip((1 - np.maximum(np.abs(S[:, 0]) / .2, np.abs(S[:, 1] - cy_) / .19)) / .2, 0, 1) * bk * (np.abs(col - cl).max(1) < 90); col = col * (1 - ed[:, None]) + cl * ed[:, None]
    e_ = np.asarray(Image.open(file)).astype(np.float32); n_ = e_.shape[0]; u = ((-S[:, 0] / half + 1) / 2 * n_).astype(np.float32); v = ((-(S[:, 1] - cy_) / half + 1) / 2 * n_).astype(np.float32); r_ = np.concatenate([cv2.remap(e_, u[None, i:i + 30000], v[None, i:i + 30000], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)[0] for i in range(0, len(u), 30000)]); a_ = (r_[:, 3] / 255 * bk * f(-NR[:, 2], .1, .35))[:, None]; col = col * (1 - a_) + r_[:, :3] * a_
for file in OVER:                        # a picture painted over the model as the drawing's eye sees it (RGBA, in the drawing's pixels, any scale), on what faces that way
    o_ = np.asarray(Image.open(file)).astype(np.float32); f_ = o_.shape[0] / h; r_ = np.concatenate([cv2.remap(o_, (x[None, i:i + 30000] * f_).astype(np.float32), (y[None, i:i + 30000] * f_).astype(np.float32), cv2.INTER_LINEAR)[0] for i in range(0, len(x), 30000)]); a_ = (r_[:, 3] / 255 * seen * f(NR @ see, .12, .4))[:, None]; col = col * (1 - a_) + r_[:, :3] * a_
new = col * (1 - wt[:, None]) + take(D2.astype(np.float32)) * wt[:, None]; tex = np.zeros((R, R, 3), np.uint8); tex[Y, X] = new.round().clip(0, 255); hole = np.ones((R, R), bool); hole[Y, X] = False; im = nd.distance_transform_edt(hole, return_indices=True, return_distances=False); tex = tex[im[0], im[1]]; say('painted', round(float((wt > .5).mean()), 3))
buf = io.BytesIO(); Image.fromarray(tex).save(buf, 'PNG'); img = buf.getvalue(); img += b'\0' * (-len(img) % 4); at = J['bufferViews'][4]['byteOffset']; body = b[base:base + at] + img; J['bufferViews'][4]['byteLength'] = len(img); J['buffers'][0]['byteLength'] = len(body); js = json.dumps(J).encode(); js += b' ' * (-len(js) % 4)
open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(body)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(body), 0x004E4942) + body)
