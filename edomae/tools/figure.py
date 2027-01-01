#!/usr/bin/env python3
"""Fit Edomae's skeleton to a modelled figure and write figures/<id>.fig, <id>.lite.fig and <id>.webp.

  python3 tools/figure.py <id> <model.glb> <three's meshopt_simplifier.module.js>

The model: one textured mesh standing in an A-pose, facing +z. tools/figures.json says where its joints are, in the
model's own units, measured up from the soles. Needs numpy, Pillow and node. The format is read by js/solid/figfile.js.
"""
import gzip, io, json, struct, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent


def ease(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def read_glb(path):
    b = Path(path).read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n; p = j['meshes'][0]['primitives'][0]

    def get(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
        return np.frombuffer(b, t, a['count'] * k, o + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).copy()
    v = j['bufferViews'][j['images'][0]['bufferView']]; img = Image.open(io.BytesIO(b[o + v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
    return get(p['attributes']['POSITION']), get(p['attributes']['NORMAL']), get(p['attributes']['TEXCOORD_0']), get(p['indices']).reshape(-1, 3).astype(np.int64), img


def weights(P, C, I, s):
    """17 weights a vertex: hips chest head · arm fore hand (right 3–5, left 6–8) · leg shin foot (9–11, 12–14) · sleeves."""
    x, y, z = P.T; ax = np.abs(x); left = x > 0; J = s['joints']; W = np.zeros((len(P), 17)); row = np.arange(len(P))
    r, g, b = C.T; lum = C.mean(1); no = np.zeros(len(P), bool)
    if s.get('tan'): skin = (r - b > .12) & (r > .45) & (g < r - .06) & (g > .5 * r) & (b < .8 * g + .05)
    else: skin = (r - b > .1) & (r > .8) & (g > .55) & (g < r - .08) & (b > .55)
    # some parts are told apart by colour: dark hair over the collar, a pale collar and sleeve, a blue skirt beside the arm
    dark, pale, blue = (lum < .4, (lum > .72) & ~skin, (b > r + .02) & (lum < .35)) if s.get('colors') else (no, no, no)
    def add(k, v): np.add.at(W, (row, np.broadcast_to(k, len(P))), v)
    neck = J['head'][1] - .03; collar = pale & (y < neck + .055) & (z > -.12) & (ax < .12)
    head = np.where(collar, 0, ease(neck - .03, neck + .03, y)); head = np.where(dark & (y > neck - .04) & ~blue, 1, head)
    chest = ease(J['chest'][1] - .16, J['chest'][1] + .04, y); hem = s['split']; thigh = ease(J['leg'][1] + .06, s.get('thigh', hem + .04), y); k, a = J['shin'][1], J['foot'][1]
    shin = ease(k + .07, k - .06, y); foot = ease(a + .06, a, y); wide = s.get('wide', .075); half = np.where(y < hem, left * 1., ease(-wide, wide, x)); leg = (1 - chest) * thigh
    for i, side in ((9, 1 - half), (12, half)): add(i, leg * side * (1 - shin)); add(i + 1, leg * side * shin * (1 - foot)); add(i + 2, leg * side * shin * foot)
    add(0, (1 - chest) * (1 - thigh)); add(1, chest * (1 - head)); add(2, chest * head)
    # an arm is what lies outside the line down the side of the body; blue cloth near it is the skirt
    (sx, sy), (ex, ey), (hx, hy) = J['arm'][:2], J['fore'][:2], J['hand'][:2]; ys, xs = zip(*s['side'])
    arm = (ax > np.interp(y, ys, xs)) & (y > ys[0]) & (y < sy + .08) & ~(blue & (ax < s.get('skirt', 0)))
    if s.get('free'):       # up to the armpit, the sleeves hang apart from the body (tools/model/skin.py parted them): each piece of the surface there is all arm or all body
        _, u = np.unique(np.round(P * 4e4).astype(np.int64), axis=0, return_inverse=True); u = u.ravel(); low = P[I][:, :, 1].max(1) < s['free']; q = u[I[low]]; piece = np.arange(u.max() + 1)
        while True:
            m = piece[q].min(1); new = piece.copy(); np.minimum.at(new, q.ravel(), m.repeat(3)); new = new[new]
            if (new == piece).all(): break
            piece = new
        c = piece[u]; under = np.zeros(len(P), bool); under[I[low].ravel()] = True; out_ = np.bincount(c, (ax > np.interp(y, ys, xs)) & under, len(c) + 1) / np.bincount(c, under, len(c) + 1).clip(1); arm = np.where(under & (y > ys[0]), out_[c] > .5, arm)
    if s.get('hair'): arm &= ~((np.abs(C - s['hair']['is']).max(1) < s['hair']['near']) & (y > s['hair']['from']) & (ax < s['hair'].get('out', 9)))   # long hair over the shoulders stays with the body
    if s.get('behind'): arm &= ~((z < s['behind'][0]) & (y > s['behind'][1]) & (ax < s['behind'][2]))   # so does long hair down the back
    if s.get('along'):      # arms that hang rather than reach: elbow and wrist are told by the way down the arm, not by the way out
        L = np.hypot(hx - sx, sy - hy); dx, dy = (hx - sx) / L, (sy - hy) / L; way = lambda X, Y: (X - sx) * dx + (sy - Y) * dy; out = way(ax, y); eo, ho = way(ex, ey), way(hx, hy)
    else: out, eo, ho = ax, ex, hx
    root = np.where(y > sy - .15, ease(sx - .05, sx + .065, ax + .35 * (sy - y).clip(0)), 1.) * arm; elbow = ease(eo - .05, eo + .055, out)
    hand = ease(ho - .035, ho + .01, out) * (~pale) * (skin | (out > ho + .01) | (not s.get('colors'))); drop = np.interp(ax, [sx, ex, hx], [sy, ey, hy]) - y
    cloth = ease(.045, .2, drop) * (1 - hand) * ease(sx + .02, sx + .12, ax) if s['sleeves'] else 0 * x
    if s.get('cuff'): cloth = cloth * (1 - ease(hx - .13, hx - .03, ax) * (1 - ease(.13, .34, drop)))   # the mouth of a wide sleeve goes with the wrist, only what hangs below hangs
    W *= (1 - root)[:, None]; b0 = np.where(left, 6, 3); add(b0, root * (1 - cloth) * (1 - elbow)); add(b0 + 1, root * (1 - cloth) * elbow * (1 - hand)); add(b0 + 2, root * (1 - cloth) * elbow * hand); add(15 + left, root * cloth)
    # soften across the welded surface, so that no seam opens
    _, w = np.unique(np.round(P * 4e4).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); m = w.max() + 1; X = np.stack([np.bincount(w, W[:, k], m) for k in range(17)], 1) / np.bincount(w, minlength=m)[:, None]
    E = np.unique(np.sort(np.concatenate([w[I[:, [0, 1]]], w[I[:, [1, 2]]], w[I[:, [2, 0]]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]
    if s.get('part'): wx, wy = np.bincount(w, x, m) / np.bincount(w, minlength=m), np.bincount(w, y, m) / np.bincount(w, minlength=m); E = E[~(((wx[E[:, 0]] > 0) != (wx[E[:, 1]] > 0)) & (wy[E].max(1) < s['part']))]   # shoes that touch stay two shoes
    deg = np.bincount(E.ravel(), minlength=m).clip(1)[:, None]
    for _ in range(5): X = .5 * X + .5 * np.stack([np.bincount(E[:, 0], X[E[:, 1], k], m) + np.bincount(E[:, 1], X[E[:, 0], k], m) for k in range(17)], 1) / deg
    W = X[w]; bone = np.argsort(-W, 1)[:, :4]; t = np.take_along_axis(W, bone, 1); t /= t.sum(1, keepdims=True); q = np.round(t * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    return bone.astype(np.uint8), q.astype(np.uint8), skin


def pack(id_, P, N, UV, bone, wt, I, bones, rest):
    order = np.lexsort((P[I].mean(1)[:, 0], np.round(P[I].mean(1)[:, 2] * 12), np.round(P[I].mean(1)[:, 1] * 60))); I = I[order]
    seen = np.full(len(P), -1); new = []; idx = []; top = 0
    for v in I.ravel():
        if seen[v] < 0: seen[v] = top; new.append(v); idx.append(0); top += 1
        else: idx.append(top - seen[v])
    new = np.array(new); idx = np.array(idx, np.int64); P, N, UV, bone, wt = P[new], N[new], UV[new], bone[new], wt[new]; lo, hi = P.min(0), P.max(0); assert top < 65536
    def steps16(a): d = np.diff(a.astype(np.int64), axis=0, prepend=0); d = ((d + 32768) & 65535) - 32768; z = ((d << 1) ^ (d >> 63)) & 65535; return (z & 255).astype(np.uint8).T.tobytes() + (z >> 8).astype(np.uint8).T.tobytes()
    def steps8(a): return (np.diff(a.astype(np.int64), axis=0, prepend=0) & 255).astype(np.uint8).T.tobytes()
    head = json.dumps({'format': 'edomae-fig-1', 'id': id_, 'verts': len(P), 'tris': len(I), 'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist(), 'bones': bones, 'rest': rest}, separators=(',', ':')).encode()
    raw = struct.pack('<I', len(head)) + head + steps16(np.round((P - lo) / (hi - lo) * 65535)) + steps8(np.round(N * 127)) + steps16(np.round(np.clip(UV, 0, 1) * 65535)) + steps8(bone) + steps8(wt) + (idx & 255).astype(np.uint8).tobytes() + (idx >> 8).astype(np.uint8).tobytes()
    return gzip.compress(raw, 9, mtime=0)


def main(id_, glb, simplifier):
    s = json.loads((HERE / 'figures.json').read_text())[id_]; P, N, UV, I, img = read_glb(glb); P[:, 1] -= P[:, 1].min(); P[:, 2] -= s['back']; w, h = img.size
    tex = np.asarray(img) / 255.
    C = tex[np.clip((UV[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((UV[:, 0] % 1 * w).astype(int), 0, w - 1)]; bone, wt, skin = weights(P, C, I, s)
    if s.get('part'): q = P[I]; I = I[~((q[:, :, 0].min(1) <= 0) & (q[:, :, 0].max(1) > 0) & (q[:, :, 1].max(1) < s['part']))]
    K = s['scale']; J = s['joints']
    # a face takes the light as one smooth curve: no hard shade from the nose or the cheeks (soft: how much of that)
    fy = s['face']; f = s.get('soft', 1) * (ease(fy - .11, fy - .05, P[:, 1]) * (P[:, 2] > 0) * skin)[:, None]; R = np.stack([P[:, 0] * 1.1, (P[:, 1] - fy) * .45 + .02, np.full(len(P), .16)], 1); N = N * (1 - f) + f * R / np.linalg.norm(R, axis=1)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None].clip(1e-6)
    def two(names, first): return [[(-1 if k == 0 else 1) * J[n][0], *J[n][1:], first if i == 0 else 3 + base + k * 3 + i - 1] for base in (0 if first == 1 else 6,) for k in (0, 1) for i, n in enumerate(names)]
    B = [[*J['hips'], -1], [*J['chest'], 0], [*J['head'], 1], *two(['arm', 'fore', 'hand'], 1), *two(['leg', 'shin', 'foot'], 0)]
    if s['sleeves']: B += [[-s['sleeves'][0], *s['sleeves'][1:], 4], [*s['sleeves'], 7]]
    B = [[round(c * K, 4) for c in b[:3]] + [b[3]] for b in B]; P = P * K; out = HERE.parent / 'figures'; out.mkdir(exist_ok=True); done = {}
    for name, tris in ((id_, s['tris']), (id_ + '.lite', s['lite'])):
        T = I
        if tris < len(I):
            with tempfile.TemporaryDirectory() as d:
                d = Path(d); (d / 'p').write_bytes(P.astype('<f4').tobytes()); (d / 'i').write_bytes(I.astype('<u4').tobytes()); subprocess.run(['node', str(HERE / 'simplify.mjs'), str(Path(simplifier).resolve()), str(d / 'p'), str(d / 'i'), str(tris), str(d / 'o')], check=True); T = np.frombuffer((d / 'o').read_bytes(), '<u4').reshape(-1, 3).astype(np.int64)
        data = pack(id_, P, N, UV, bone, wt, T, B, s['rest']); (out / f'{name}.fig').write_bytes(data); done[name] = (len(T), len(data))
    img.resize((1024, 1024), Image.LANCZOS).save(out / f'{id_}.webp', quality=86, method=6); done['webp'] = (out / f'{id_}.webp').stat().st_size; print(done)


if __name__ == '__main__':
    main(*sys.argv[1:4])
