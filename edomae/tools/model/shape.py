"""3. A picture → a mesh, with the open TripoSG weights (MIT).

  TRIPOSG_WEIGHTS=<folder of VAST-AI/TripoSG> python shape.py front.png <out name> [28 steps] [1 seed] [2048 tokens] [512 grid]

Writes <out>.pt (the latents) and <out>.npz (v, f). FROM=<out>.pt reads saved latents and only cuts the mesh again.
The inference code is Edomae's own. Needs torch, transformers, scikit-image, scipy. No GPU: about 12 minutes on 4 cores.
"""
import os, sys, time, numpy as np, torch, torch.nn.functional as F
from PIL import Image
from safetensors.torch import load_file
W = os.environ['TRIPOSG_WEIGHTS'].rstrip('/') + '/'; DT = torch.bfloat16; t0 = time.time(); say = lambda *a: print(f'{time.time()-t0:6.0f}s', *a, flush=True)
src, out = sys.argv[1:3]; steps, seed, toks, res = [int(v) for v in (sys.argv[3:7] + ['28', '1', '2048', '512'][len(sys.argv[3:7]):])]; 

def prepare(p):
    im = Image.open(p); a = im.getchannel('A') if im.mode == 'RGBA' else None; rgb = im.convert('RGB')
    if a is None: g = np.asarray(rgb).astype(int); a = Image.fromarray(((np.abs(g - g[2, 2]).max(2) > 14) * 255).astype(np.uint8))
    white = Image.new('RGB', im.size, 'white'); white.paste(rgb, (0, 0), a); x0, y0, x1, y1 = a.point(lambda v: 255 * (v > 100)).getbbox(); s = int(max(x1 - x0, y1 - y0) * 1.2); sq = Image.new('RGB', (s, s), 'white'); sq.paste(white.crop((x0, y0, x1, y1)), ((s - x1 + x0) // 2, (s - y1 + y0) // 2)); return sq
def attn(q, k, v, heads, qn=None, kn=None, cross=False):
    """the weights were trained with each head's q, k, v side by side, so join them and split by head first"""
    B, N, C = q.shape; d = C // heads; rms = lambda t, w: (t.float() * torch.rsqrt(t.float().pow(2).mean(-1, keepdim=True) + 1e-6) * w).to(t.dtype)
    if cross: q = q.view(B, N, heads, d); k, v = torch.cat([k, v], -1).view(B, -1, heads, 2 * d).split(d, -1)
    else: q, k, v = torch.cat([q, k, v], -1).view(B, N, heads, 3 * d).split(d, -1)
    q, k, v = [t.transpose(1, 2) for t in (q, k, v)]
    if qn is not None: q, k = rms(q, qn), rms(k, kn)
    return F.scaled_dot_product_attention(q, k, v).transpose(1, 2).reshape(B, N, C)
class Net:
    def __init__(s, f, only='', dt=DT): s.w = {k: v.to(dt) for k, v in load_file(f).items() if k.startswith(only)}; s.dt = dt
    def lin(s, n, x): return F.linear(x, s.w[n + '.weight'], s.w.get(n + '.bias'))
    def ln(s, n, x): w = s.w[n + '.weight']; return F.layer_norm(x, w.shape, w, s.w[n + '.bias'], 1e-5)
    def ff(s, n, x): return s.lin(n + '.net.2', F.gelu(s.lin(n + '.net.0.proj', x)))
    def att(s, n, x, c, heads): return s.lin(n + '.to_out.0', attn(s.lin(n + '.to_q', x), s.lin(n + '.to_k', c), s.lin(n + '.to_v', c), heads, s.w.get(n + '.norm_q.weight'), s.w.get(n + '.norm_k.weight'), n.endswith('attn2')))

@torch.inference_mode()
def main():
    if os.environ.get('FROM'): return mesh(torch.load(os.environ['FROM']))
    from transformers import AutoModel
    sq = prepare(src); sq.save(out + '.in.png'); im = sq.resize((256, 256), Image.BICUBIC).crop((16, 16, 240, 240)); x = (torch.tensor(np.asarray(im) / 255.).float() - torch.tensor([.485, .456, .406])) / torch.tensor([.229, .224, .225])
    dino = AutoModel.from_pretrained(W + 'image_encoder_dinov2').eval(); c = dino(x.permute(2, 0, 1)[None].float()).last_hidden_state; del dino; say('picture read', tuple(c.shape))
    d = Net(W + 'transformer/diffusion_pytorch_model.safetensors'); cond = torch.cat([torch.zeros_like(c), c]).to(DT); half = 1024; freq = torch.exp(-np.log(10000) * torch.arange(half) / half)
    def flow(z, t):
        e = t * freq; e = torch.cat([e.sin(), e.cos()])[None].to(DT); e = d.lin('time_proj.linear_2', F.gelu(d.lin('time_proj.linear_1', e)))[:, None].expand(2, 1, -1); h = torch.cat([e, d.lin('proj_in', z.to(DT).expand(2, -1, -1))], 1); skips = []
        for i in range(21):
            b = f'blocks.{i}.'
            if i > 10: h = d.ln(b + 'skip_norm', d.lin(b + 'skip_linear', torch.cat([skips.pop(), h], -1)))
            n = d.ln(b + 'norm1', h); h = h + d.att(b + 'attn1', n, n, 16); h = h + d.att(b + 'attn2', d.ln(b + 'norm2', h), cond, 16); h = h + d.ff(b + 'ff', d.ln(b + 'norm3', h))
            if i < 10: skips.append(h)
        u, v = d.lin('proj_out', d.ln('norm_out', h[:, 1:])).float().split(1); return u + 7. * (v - u)
    z = torch.randn(1, toks, 64, generator=torch.Generator().manual_seed(seed)); s = torch.linspace(1, 0, steps + 1)
    for i in range(steps):
        z = z + (s[i] - s[i + 1]) * flow(z, s[i] * 1000)
        if i < 6 or i % 5 == 4: say('step', i + 1, 'spread', round(z.std().item(), 3))
    del d; torch.save(z, out + '.pt'); mesh(z)

@torch.inference_mode()
def mesh(z):
    DT = torch.float32; v = Net(W + 'vae/diffusion_pytorch_model.safetensors', ('decoder', 'post'), DT); h = v.lin('post_quant', z.to(DT))
    for i in range(16): b = f'decoder.blocks.{i}.'; n = v.ln(b + 'norm1', h); h = h + v.att(b + 'attn1', n, n, 8); h = h + v.ff(b + 'ff', v.ln(b + 'norm3', h))
    b = 'decoder.blocks.16.'; c = v.ln(b + 'attn2.norm_cross', h); fr = 2. ** torch.arange(8)
    def field(p):
        o = []
        for q in p.split(20000): e = (q[..., None] * fr).flatten(1); y = v.lin('decoder.proj_query', torch.cat([q, e.sin(), e.cos()], 1)[None].to(DT)); y = y + v.att(b + 'attn2', v.ln(b + 'norm2', y), c, 8); y = y + v.ff(b + 'ff', v.ln(b + 'norm3', y)); o.append(v.lin('decoder.proj_out', v.ln('decoder.norm_out', y))[0, :, 0].float())
        return torch.cat(o)
    from skimage import measure
    from scipy import ndimage as nd
    B, n = 1.005, res // (8 if res > 300 else 4) + 1; ax = torch.linspace(-B, B, n); g = field(torch.stack(torch.meshgrid(ax, ax, ax, indexing='ij'), -1).view(-1, 3)).view(n, n, n).numpy(); say('coarse', n, 'range', float(g.min()), float(g.max()), 'inside', round(float((g > 0).mean()), 4))
    while n < res + 1:   # finer, only near the surface
        m = 2 * n - 1; near = nd.maximum_filter(g > 0, 3) & ~nd.minimum_filter(g > 0, 3); G = nd.zoom(g, m / n, order=1, grid_mode=False).astype(np.float32); mask = nd.binary_dilation(nd.zoom(near.astype(np.uint8), m / n, order=0) > 0); ax = torch.linspace(-B, B, m); I = np.argwhere(mask); G[mask] = field(ax[torch.tensor(I)]).numpy(); g, n = G, m; say('fine', n, len(I))
    V, Fc, _, _ = measure.marching_cubes(g, 0.); V = V / (n - 1) * 2 * B - B; np.savez(out, v=V.astype(np.float32), f=Fc.astype(np.int32)); say('mesh', V.shape, Fc.shape, V.min(0), V.max(0))
if __name__ == "__main__": main()
