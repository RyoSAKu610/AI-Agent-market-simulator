"""3. A drawing -> a coloured 3D body, with Microsoft's open TRELLIS.2 (MIT), on an ordinary processor: no graphics card.

  TRELLIS2_CODE=<checkout of microsoft/TRELLIS.2> TRELLIS2_WEIGHTS=<folder> python body.py front.png <out> [seed]

The folder of weights: t2/ (microsoft/TRELLIS.2-4B: pipeline.json and ckpts/), t1/ss_dec.* (the structure decoder of
microsoft/TRELLIS-image-large) and dino/model.safetensors (DINOv3 ViT-L/16, which reads the picture). Every stage saves
<out>.<stage>.pt and is skipped when that file is there. Ends with <out>.mesh.npz (v, f) and <out>.vox.npz (the coloured
voxels). About half an hour and 11 GB of memory on four cores. What the original only has for a graphics card is done
again below; `surface` follows its flexible_dual_grid_to_mesh (MIT, THIRD_PARTY.md). Needs torch, safetensors, einops, easydict.
"""
import os, sys, time, types, json, importlib, importlib.machinery, math
import numpy as np, torch, torch.nn.functional as F
from PIL import Image
from safetensors.torch import load_file
CODE, W = os.environ['TRELLIS2_CODE'], os.environ['TRELLIS2_WEIGHTS'].rstrip('/') + '/'
os.environ['ATTN_BACKEND'] = 'sdpa'; torch.set_grad_enabled(False); t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:6.0f}s', *a, flush=True)
for n in ('xavier_uniform_', 'normal_', 'constant_', 'zeros_', 'kaiming_uniform_', 'uniform_'): setattr(torch.nn.init, n, lambda t, *a, **k: t)   # the weights are read from a file

# ---- what the original only has for a graphics card
def module(name, **k):
    m = types.ModuleType(name); m.__dict__.update(k); m.__path__ = []; sys.modules[name] = m; return m
def att(q, k, v): return F.scaled_dot_product_attention(*[t.transpose(0, 1)[None] for t in (q, k, v)])[0].transpose(0, 1)
def one(cu): assert len(cu) == 2, 'one figure at a time'
def packed(qkv, cu, n): one(cu); return att(*qkv.unbind(1))
def kvpacked(q, kv, cu, *a): one(cu); return att(q, *kv.unbind(1))
def split(q, k, v, cu, *a): one(cu); return att(q, k, v)
module('flash_attn', flash_attn_varlen_qkvpacked_func=packed, flash_attn_varlen_kvpacked_func=kvpacked, flash_attn_varlen_func=split)

def code(c): c = c.long(); return ((c[..., 0] + 1) << 26) | ((c[..., 1] + 1) << 13) | (c[..., 2] + 1)
class Find:
    """where in a list of voxels each asked-for voxel is; -1 when it is not there"""
    def __init__(s, coords): s.key, s.at = torch.sort(code(coords))
    def __call__(s, c): k = code(c); i = torch.searchsorted(s.key, k).clamp_(max=len(s.key) - 1); return torch.where(s.key[i] == k, s.at[i], -1)
AROUND = torch.stack(torch.meshgrid(*[torch.arange(-1, 2)] * 3, indexing='ij'), -1).reshape(27, 3)
def conv(x, coords, shape, w, b, near, dilation):
    assert tuple(dilation) == (1, 1, 1) and tuple(w.shape[1:4]) == (3, 3, 3); n, ci = x.shape; co = w.shape[0]
    if near is None: find = Find(coords[:, 1:]); near = torch.cat([find(coords[i:i + 200000, 1:, None].transpose(1, 2) + AROUND).int() for i in range(0, n, 200000)])
    W27 = w.reshape(co, 27 * ci).float(); pad = torch.cat([x.float(), torch.zeros(1, ci)]); out = torch.empty(n, co, dtype=x.dtype); step = max(1, int(6e7) // (27 * ci))
    for i in range(0, n, step): out[i:i + step] = F.linear(pad[near[i:i + step].long()].reshape(-1, 27 * ci), W27, None if b is None else b.float()).to(x.dtype)
    return out, near
module('flex_gemm', ops=module('flex_gemm.ops', spconv=module('flex_gemm.ops.spconv', sparse_submanifold_conv3d=conv, set_algorithm=lambda a: 0, set_hashmap_ratio=lambda a: 0), grid_sample=module('flex_gemm.ops.grid_sample', grid_sample_3d=None)))
module('cumesh')
EDGE = torch.tensor([[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]])
def surface(coords, dual, cut, weight, aabb, grid_size, train=False, **k):
    find = Find(coords); quads = []
    for a in range(3): q = find(coords[cut[:, a]][:, None] + EDGE[a]); quads.append(q[(q >= 0).all(1)])
    q = torch.cat(quads); v = (coords.float() + dual.float()) / grid_size - .5; w = weight.reshape(-1).float()[q]; a = (w[:, 0] * w[:, 2] > w[:, 1] * w[:, 3])[:, None]
    return v, torch.where(a, q[:, [0, 1, 2, 0, 2, 3]], q[:, [0, 1, 3, 3, 1, 2]]).reshape(-1, 3)
module('o_voxel', convert=module('o_voxel.convert', flexible_dual_grid_to_mesh=surface))
for n in ('trellis2', 'trellis2.modules', 'trellis2.utils', 'trellis2.pipelines'): module(n).__path__ = [os.path.join(CODE, *n.split('.'))]
from trellis2 import models; from trellis2.models.sc_vaes import sparse_unet_vae as U; from trellis2.modules import sparse as sp; from trellis2.pipelines import samplers

import ctypes, resource, gc
def trim(): gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0)
def lean(self, x):                       # the same block in slices and in place: a figure in wide clothes has millions of cells at the last level
    h = self.conv(x); f = h.feats
    for i in range(0, len(f), 100000): f[i:i + 100000] = self.mlp(self.norm(f[i:i + 100000])).to(f.dtype) + x.feats[i:i + 100000]
    trim(); return h
U.SparseConvNeXtBlock3d._forward = lean
peak = lambda: f'(memory now {int(open("/proc/self/statm").read().split()[1]) * 4096 / 1e9:.1f} GB, most so far {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e6:.1f} GB)'
def net(path, dt=None):
    c = json.load(open(W + path + '.json')); a = dict(c['args'])
    if 'use_fp16' in a: a['use_fp16'] = False                 # an ordinary processor is quicker and surer with 32 bits here
    m = getattr(models, c['name'])(**a); w = load_file(W + path + '.safetensors'); r = m.load_state_dict({k: v.float() if 'use_fp16' in a else v for k, v in w.items()}, strict=False); del w
    assert not r.unexpected_keys and not [k for k in r.missing_keys if 'rope' not in k and 'phases' not in k], r; return m.eval()

# ---- reading the picture (DINOv3 ViT-L/16)
def look(img, size):
    w = load_file(W + 'dino/model.safetensors'); x = torch.tensor(np.asarray(img.resize((size, size), Image.LANCZOS))).permute(2, 0, 1)[None] / 255.; n = size // 16
    x = (x - torch.tensor([.485, .456, .406])[None, :, None, None]) / torch.tensor([.229, .224, .225])[None, :, None, None]
    h = F.conv2d(x, w['patch_embed.proj.weight'], w['patch_embed.proj.bias'], stride=16).flatten(2).transpose(1, 2); h = torch.cat([w['cls_token'], w['reg_token'], h], 1)
    p = 2 * (torch.arange(.5, n) / n) - 1; p = torch.stack(torch.meshgrid(p, p, indexing='ij'), -1).reshape(-1, 2); a = (2 * math.pi * p[:, :, None] / 100 ** torch.arange(0, 1, 4 / 64)).flatten(1).tile(2); cos, sin = a.cos(), a.sin()
    def turn(t): u, r = t[:, :, :5], t[:, :, 5:]; return torch.cat([u, r * cos + torch.cat([-r[..., 32:], r[..., :32]], -1) * sin], 2)
    for i in range(24):
        g = lambda k: w[f'blocks.{i}.{k}']; norm = lambda k, t: F.layer_norm(t, (1024,), g(k + '.weight'), g(k + '.bias'), 1e-5)
        q, k, v = F.linear(norm('norm1', h), g('attn.qkv.weight')).view(1, -1, 3, 16, 64).permute(2, 0, 3, 1, 4)
        h = h + g('gamma_1') * F.linear(F.scaled_dot_product_attention(turn(q), turn(k), v).transpose(1, 2).reshape(1, -1, 1024), g('attn.proj.weight'), g('attn.proj.bias'))
        h = h + g('gamma_2') * F.linear(F.gelu(F.linear(norm('norm2', h), g('mlp.fc1.weight'), g('mlp.fc1.bias'))), g('mlp.fc2.weight'), g('mlp.fc2.bias'))
    return F.layer_norm(h, (1024,))

def prepare(p):
    im = Image.open(p); assert im.mode == 'RGBA', 'cut the figure out first'; a = np.asarray(im)[..., 3]; ys, xs = np.nonzero(a > 204); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx, cy, h = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) // 2; im = im.crop((int(cx - h), int(cy - h), int(cx + h), int(cy + h))); z = np.asarray(im).astype(np.float32) / 255
    im = Image.fromarray((z[..., :3] * z[..., 3:] * 255).astype(np.uint8)); return im.resize((1024, 1024), Image.LANCZOS) if im.width > 1024 else im

P = json.load(open(W + 't2/pipeline.json'))['args']
def sample(which, m, noise, cond, **k):
    s = P[which + '_sampler']; f = m.forward; n = [0]
    def timed(*a, **kw): t = time.time(); r = f(*a, **kw); n[0] += 1; say(f'{which} pass {n[0]}: {time.time()-t:.1f}s'); return r
    m.forward = timed
    try: return getattr(samplers, s['name'])(**s['args']).sample(m, noise, cond=cond, neg_cond=torch.zeros_like(cond), **s['params'], verbose=False, **k).samples
    finally: del m.forward          # or the model would hold on to itself, and its memory
def norm(which): n = P[which + '_normalization']; return torch.tensor(n['mean'])[None], torch.tensor(n['std'])[None]

def main(src, out, seed=1):
    def stage(name, make):
        p = f'{out}.{name}.pt'
        if not os.path.exists(p): r = make(); torch.save(r, p + '.part'); os.replace(p + '.part', p); del r; trim(); say(name, 'done', peak())
        return torch.load(p)
    def cond(): im = prepare(src); im.save(out + '.in.png'); return look(im, 512), look(im, 1024)
    c5, c10 = stage('cond', cond); torch.manual_seed(int(seed)); noise = {k: torch.randn(n) for k, n in (('ss', (1, 8, 16, 16, 16)),)}
    def room():
        z = sample('sparse_structure', net('t2/ckpts/ss_flow_img_dit_1_3B_64_bf16'), noise['ss'], c5); d = net('t1/ss_dec')(z) > 0
        r = d.shape[2] // 32; d = F.max_pool3d(d.float(), r, r) > .5; c = torch.argwhere(d)[:, [0, 2, 3, 4]].int(); say('rough shape:', len(c), 'cells'); return c
    c32 = stage('room', room); m, s = norm('shape_slat')
    def fine(name, coords, cnd, seed2):
        g = torch.Generator().manual_seed(int(seed) + seed2); n = sp.SparseTensor(feats=torch.randn(len(coords), 32, generator=g), coords=coords); return sample('shape_slat', net(name), n, cnd).feats * s + m
    lo = stage('low', lambda: fine('t2/ckpts/slat_flow_img2shape_dit_1_3B_512_bf16', c32, c5, 1))
    def grow(): c = net('t2/ckpts/shape_dec_next_dc_f16c32_fp16').upsample(sp.SparseTensor(feats=lo, coords=c32), upsample_times=4); c = torch.cat([c[:, :1], ((c[:, 1:] + .5) / 512 * 64).int()], 1).unique(dim=0); say('fine shape:', len(c), 'cells'); return c
    c64 = stage('grow', grow); hi = stage('high', lambda: fine('t2/ckpts/slat_flow_img2shape_dit_1_3B_1024_bf16', c64, c10, 2))
    def paint():
        x = sp.SparseTensor(feats=(hi - m) / s, coords=c64); n = x.replace(feats=torch.randn(len(c64), 32, generator=torch.Generator().manual_seed(int(seed) + 3))); tm, ts = norm('tex_slat')
        return sample('tex_slat', net('t2/ckpts/slat_flow_imgshape2tex_dit_1_3B_1024_bf16'), n, c10, concat_cond=x).feats * ts + tm
    tex = stage('tex', paint)
    def body():
        d = net('t2/ckpts/shape_dec_next_dc_f16c32_fp16'); d.set_resolution(1024); mesh, subs = d(sp.SparseTensor(feats=hi, coords=c64), return_subs=True); np.savez(out + '.mesh.npz', v=mesh[0].vertices.numpy(), f=mesh[0].faces.numpy())
        say('surface:', len(mesh[0].vertices), 'points', len(mesh[0].faces), 'triangles'); return [(u.feats > 0, u.coords) for u in subs]
    subs = stage('body', body)
    def colour():
        r = net('t2/ckpts/tex_dec_next_dc_f16c32_fp16')(sp.SparseTensor(feats=tex, coords=c64), guide_subs=[sp.SparseTensor(feats=a.float(), coords=b) for a, b in subs]); a = (r.feats * .5 + .5).clamp(0, 1).numpy()
        np.savez(out + '.vox.npz', xyz=r.coords[:, 1:].numpy().astype(np.int16), rgb=(a[:, :3] * 255).round().astype(np.uint8), metal=(a[:, 3] * 255).round().astype(np.uint8), rough=(a[:, 4] * 255).round().astype(np.uint8)); return len(a)
    say('coloured voxels:', stage('colour', colour))

if __name__ == '__main__': main(*sys.argv[1:4])
