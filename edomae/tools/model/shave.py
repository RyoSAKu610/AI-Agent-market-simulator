"""Between 4 and 5, for a beard nobody asked for: what is dark and stands out of the skin in a box sinks back to the face around it.

  python shave.py in.glb out.glb x0 x1 y0 y1        (metres, on the front; needs numpy, scipy, Pillow)
"""
import sys, struct, json, io, numpy as np; from PIL import Image; from scipy.spatial import cKDTree
src, out = sys.argv[1:3]; x0, x1, y0, y1 = map(float, sys.argv[3:7]); b = bytearray(open(src, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(bytes(b[20:20 + n])); at = lambda i: 28 + n + J['bufferViews'][i]['byteOffset']; g = lambda i, t: np.frombuffer(bytes(b[at(i):at(i) + J['bufferViews'][i]['byteLength']]), t).copy()
P, N, U, _ = g(0, '<f4').reshape(-1, 3), g(1, '<f4').reshape(-1, 3), g(2, '<f4').reshape(-1, 2), g(3, '<u4').reshape(-1, 3); T = np.asarray(Image.open(io.BytesIO(g(4, 'u1').tobytes())).convert('RGB')).astype(float); C = T[(U[:, 1] * len(T)).astype(int).clip(0, len(T) - 1), (U[:, 0] * len(T)).astype(int).clip(0, len(T) - 1)]
box = (P[:, 0] > x0) & (P[:, 0] < x1) & (P[:, 1] > y0) & (P[:, 1] < y1) & (P[:, 2] > .03); dark = box & (C.mean(1) < 80); print('dark points', int(dark.sum())); near = cKDTree(P[dark]).query(P)[0] < .009; mv = near & box
w, h = x1 - x0, y1 - y0; ring = (P[:, 0] > x0 - .5 * w) & (P[:, 0] < x1 + .5 * w) & (P[:, 1] > y0 - .15 * h) & (P[:, 1] < y1 + .9 * h) & (P[:, 2] > .03) & ~near & (C.mean(1) > 110) & (N[:, 2] > .25); X, Y = P[:, 0] - (x0 + x1) / 2, P[:, 1] - (y0 + y1) / 2; M = np.stack([np.ones(len(P)), X, Y, X * X, X * Y, Y * Y, X * X * Y, X ** 4 * 100], 1); ok = np.nonzero(ring)[0]
for _ in range(12): q = np.linalg.lstsq(M[ok], P[ok, 2], rcond=None)[0]; e = P[ring, 2] - M[ring] @ q; ok = np.nonzero(ring)[0][(e < .004) & (e > -.012)]
fit = M @ q; print('skin points', len(ok), 'moved', int(mv.sum()), 'largest', round(float((P[mv, 2] - fit[mv]).max()), 3)); P[mv, 2] = fit[mv] + .0008
s = np.zeros((len(P), 3)); s[:, 0], s[:, 1], s[:, 2] = -(q[1] + 2 * q[3] * X + q[4] * Y), -(q[2] + q[4] * X + 2 * q[5] * Y), 1; s /= np.linalg.norm(s, axis=1)[:, None]; N[mv] = s[mv]
b[at(0):at(0) + P.nbytes] = P.astype('<f4').tobytes(); b[at(1):at(1) + N.nbytes] = N.astype('<f4').tobytes(); open(out, 'wb').write(b)
