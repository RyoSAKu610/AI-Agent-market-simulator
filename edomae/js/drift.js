// 江戸前 Edomae — the moving parts the vistas share: smoke, falling water, what flies by, what falls.
import { el, f } from './lib/ink.js';
import { SP, P, M, F, oval } from './scenery.js';

const wrap = (x, n) => ((x % n) + n) % n;

/** Puffs that climb from (x, y), widening and thinning; `k()` scales how much there is. */
export function plume(v, g, x, y, { n = 6, rise = 60, w = 7, lean = 14, mat = 'snow', period = 9, k = () => 1 } = /** @type {any} */ ({})) {
    const nodes = Array.from({ length: n }, () => M(g, '', mat, SP * 0.4));
    v.anim(({ t, wind }) => {
        const s = k(t);
        nodes.forEach((q, i) => {
            const u = wrap(t / period + i / n, 1), r = w * (0.35 + u * 1.1) * (0.6 + 0.4 * s), px = x + (lean + wind * 26) * u * u + Math.sin(i * 2.1 + u * 5) * w * 0.3, py = y - rise * (0.4 + 0.6 * s) * u;
            q.setAttribute('d', `M${f(px - r)} ${f(py)} a${f(r * 0.62)} ${f(r * 0.6)} 0 0 1 ${f(r * 0.7)} ${f(-r * 0.62)} a${f(r * 0.6)} ${f(r * 0.6)} 0 0 1 ${f(r * 1.0)} ${f(r * 0.12)} a${f(r * 0.5)} ${f(r * 0.5)} 0 0 1 ${f(r * 0.1)} ${f(r * 0.8)} a${f(r * 0.7)} ${f(r * 0.5)} 0 0 1 ${f(-r * 1.1)} ${f(r * 0.16)} a${f(r * 0.5)} ${f(r * 0.4)} 0 0 1 ${f(-r * 0.7)} ${f(-r * 0.46)}Z`);
            q.setAttribute('opacity', f(Math.min(1, u * 6) * (1 - u) * 0.9));
        });
    });
}

/** A waterfall between two ledges: a pale sheet, strokes that run down it, spray at its foot. */
export function falls(v, g, x, y0, w, h) {
    F(g, `M${f(x - w / 2)} ${f(y0)} Q${f(x)} ${f(y0 - 2)} ${f(x + w / 2)} ${f(y0)} Q${f(x + w * 0.56)} ${f(y0 + h * 0.5)} ${f(x + w * 0.62)} ${f(y0 + h)} L${f(x - w * 0.62)} ${f(y0 + h)} Q${f(x - w * 0.56)} ${f(y0 + h * 0.5)} ${f(x - w / 2)} ${f(y0)}Z`, 'foam');
    P(g, `M${f(x - w / 2)} ${f(y0)} Q${f(x - w * 0.56)} ${f(y0 + h * 0.5)} ${f(x - w * 0.62)} ${f(y0 + h)} M${f(x + w / 2)} ${f(y0)} Q${f(x + w * 0.56)} ${f(y0 + h * 0.5)} ${f(x + w * 0.62)} ${f(y0 + h)}`, SP * 0.5);
    const run = el('path', { fill: 'none', 'stroke-width': SP * 0.7, 'stroke-linecap': 'round', style: 'stroke:var(--m-waterD)' }, g), spray = M(g, '', 'foam', SP * 0.35);
    const n = Math.max(3, Math.round(w / 2.4)), lanes = Array.from({ length: n }, (_, i) => [(i + 0.5) / n - 0.5, v.rnd(), 0.7 + v.rnd() * 0.6]);
    v.anim(({ t }) => {
        run.setAttribute('d', lanes.map(([u, p, s]) => { const a = wrap(t * 0.34 * s + p, 1), len = h * 0.24, y = y0 + a * a * (h - len), q = 1 + 0.24 * (y - y0) / h; return `M${f(x + u * w * q)} ${f(y)} L${f(x + u * w * (q + 0.04))} ${f(y + len * (0.4 + a * 0.6))}`; }).join(' '));
        spray.setAttribute('d', [-0.5, -0.16, 0.2, 0.52].map((u, i) => { const r = w * (0.2 + 0.05 * Math.sin(t * 2.3 + i * 1.9)) + 1; return oval(x + u * w * 1.3, y0 + h - r * 0.4, r, r * 0.66); }).join(' '));
    });
}

/** Something that crosses the sky: `draw(g)` once, then it travels; pose() gives {x, y, s, a} from u ∈ 0…1. */
export function flyer(v, haze, draw, { period = 60, at = 0, y = 0.3, wave = 6, dir = 1, scale = 1, pad = 90, tilt = 0, live = null } = {}) {
    const g = v.air(haze), body = el('g', {}, g), parts = draw(body);
    const o = { g: body, parts, x: 0, y: 0, boost: 0 };
    let run = at * period;
    v.anim(e => {
        run += e.dt * (1 + o.boost * 3); o.boost = Math.max(0, o.boost - e.dt * 0.4);
        const u = wrap(run / period, 1), span = e.VW + pad * 2;
        o.x = dir > 0 ? -pad + span * u : e.VW + pad - span * u; o.x = wrap(o.x - e.off * 0.12 + pad, span) - pad;
        o.y = e.top + 14 + (e.GY - e.top - 60) * y + Math.sin(e.t * 0.5 + at * 9) * wave;
        body.setAttribute('transform', `translate(${f(o.x)} ${f(o.y)}) rotate(${f(tilt * Math.sin(e.t * 0.4 + at * 7))}) scale(${f(scale * dir)} ${f(scale)})`);
        if (live) live(e, o);
    });
    return o;
}

/** What falls through the air: petals, leaves, snow. One path per colour, whatever the count. */
export function fall(v, haze, mats, n, shape, { speed = 16, sway = 14, size = 1, up = false, ink = 0.3, depth = 1 } = {}) {
    const g = v.air(haze), nodes = mats.map(m => M(g, '', m, SP * ink));
    const it = Array.from({ length: n }, () => ({ u: v.rnd(), h: v.rnd(), s: 0.6 + v.rnd() * 0.9, p: v.rnd() * 6.28, m: Math.floor(v.rnd() * mats.length) }));
    const o = { gust: 0 };
    v.anim(e => {
        const d = mats.map(() => []), H = e.GY - e.top + 30; o.gust = Math.max(0, o.gust - e.dt * 0.5);
        for (const q of it) {
            q.h += e.dt * speed * q.s / H * (up ? -1 : 1) * (1 + o.gust); q.u += e.dt * (0.006 + e.wind * 0.03 + o.gust * 0.12) * q.s; q.h = wrap(q.h, 1); q.u = wrap(q.u, 1);
            const x = wrap(q.u * (e.VW + 40) - e.off * 0.5 * depth + Math.sin(e.t * 0.9 * q.s + q.p) * sway, e.VW + 40) - 20, y = e.top - 10 + q.h * H;
            d[q.m].push(shape(x, y, size * q.s, e.t * q.s + q.p));
        }
        nodes.forEach((k, i) => k.setAttribute('d', d[i].join('')));
    });
    return o;
}
export const petal = (x, y, s, a) => { const c = Math.cos(a) * 2.6 * s, k = Math.sin(a) * 2.6 * s; return `M${f(x - c)} ${f(y - k)} Q${f(x + k * 0.8)} ${f(y - c * 0.8)} ${f(x + c)} ${f(y + k)} Q${f(x - k * 0.7)} ${f(y + c * 0.7)} ${f(x - c)} ${f(y - k)}Z`; };
export const fan = (x, y, s, a) => { const r = 3.6 * s, q = t => `${f(x + Math.cos(a + t) * r)} ${f(y + Math.sin(a + t) * r)}`; return `M${f(x)} ${f(y)} L${q(-0.75)} Q${q(-0.4)} ${q(-0.08)} L${f(x + Math.cos(a) * r * 0.6)} ${f(y + Math.sin(a) * r * 0.6)} L${q(0.08)} Q${q(0.4)} ${q(0.75)}Z`; };
export const flake = (x, y, s, a) => oval(x, y, 1.3 * s, 1.3 * s);
export const bubble = (x, y, s) => oval(x, y, 1.8 * s, 1.8 * s);

/** Strokes that glide along a stretch of water. */
export function glints(v, g, x0, x1, y0, y1, { n = 12, w = 11, speed = 3, mat = 'foam', ink = 0.7 } = {}) {
    const p = el('path', { fill: 'none', 'stroke-width': SP * ink, 'stroke-linecap': 'round', style: `stroke:var(--m-${mat})` }, g);
    const s = Array.from({ length: n }, () => [v.rnd(), v.rnd(), 0.5 + v.rnd()]);
    v.anim(({ t }) => p.setAttribute('d', s.map(([a, b, k]) => { const x = x0 + wrap(a * (x1 - x0) + t * speed * k, x1 - x0 - w), l = w * k * (0.7 + 0.3 * Math.sin(t * 1.4 + a * 9)); return `M${f(x)} ${f(y0 + (y1 - y0) * b)} q${f(l / 2)} -1 ${f(l)} 0`; }).join(' ')));
}

/** Lights that breathe at night: fireflies, foxfire, lamps strung on a hill. */
export function motes(v, haze, n, { y0 = 60, y1 = 6, id = 'e-fireflyglow', r = 5, sway = 16 } = {}) {
    const it = Array.from({ length: n }, () => ({ u: v.rnd(), h: v.rnd(), p: v.rnd() * 6.28, s: 0.4 + v.rnd() * 0.7, n: v.glow(id, r) }));
    v.anim(({ t, night, VW, GY, off }) => { for (const q of it) { const o = night * Math.max(0, Math.sin(t * q.s + q.p)); q.n.setAttribute('opacity', f(o)); if (o > 0.01) { q.n.setAttribute('cx', f(wrap(q.u * VW - off * 0.6 + Math.sin(t * 0.3 + q.p) * sway, VW))); q.n.setAttribute('cy', f(GY - y1 - q.h * (y0 - y1) + Math.sin(t * 0.7 + q.p * 2) * 5)); } } });
}
export { wrap };
