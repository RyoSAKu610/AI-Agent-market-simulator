// 江戸前 Edomae — what lies behind every place but Edo: three depths of landscape that slide at
// their own speeds, a sky of the place's own, and things out there that move and answer a tap.
// The scenes themselves are in scenes-old.js and scenes-new.js; this file runs them.
//
// Only the place in view (and a neighbour while they cross-fade) is drawn, and a scene is built
// the first time the globe turns that way.

import { el, f } from './lib/ink.js';
import { clamp, smooth, seeded } from './lib/motion.js';
import { mix, rgb } from './lib/daynight.js';
import { materialsAt, writeMaterials } from './materials.js';
import { hash01 } from './layout.js';
import { SCENES_OLD } from './scenes-old.js';
import { SCENES_NEW } from './scenes-new.js';

export const SCENES = { ...SCENES_OLD, ...SCENES_NEW };
const CH = 230;
const capsule = (x, y, w, h) => `M${f(x)} ${f(y)} a${f(h / 2)} ${f(h / 2)} 0 0 1 0 ${f(-h)} L${f(x + w)} ${f(y - h)} a${f(h / 2)} ${f(h / 2)} 0 0 1 0 ${f(h)}Z`;

export function createVistas(root, glowRoot, layout, { onToy = /** @param {any} toy */ toy => {} } = {}) {
    const LEN = layout.total, R = layout.R;
    const arc = (a, b) => { let d = (b - a) % LEN; if (d > LEN / 2) d -= LEN; if (d < -LEN / 2) d += LEN; return d; };
    const env = { t: 0, dt: 0, wind: 0, night: 0, lamp: 0, sunset: 0, rain: 0, tau: 0, VW: 960, GY: 400, top: 40, off: 0 };
    const list = layout.places.filter(p => SCENES[p.family]).map(entry => ({ entry, spec: SCENES[entry.family], mid: entry.mid, half: (entry.s1 - entry.s0) / 2, e: 0, v: null, op: -1, key: '' }));

    function build(o) {
        const g = el('g', { class: 'vista', style: 'pointer-events:none', 'data-vista': o.entry.id }, root), gl = el('g', { style: 'pointer-events:none' }, glowRoot);
        const layers = [], airs = [], mists = [], anims = [], toys = [];
        const rnd = seeded(Math.floor(hash01(o.entry.id, 'vista') * 2147483646) + 1);
        const api = {
            g, env, rnd, half: o.half, entry: o.entry,
            /** A depth of the landscape: k is how fast it slides (0 fixed … 1 with the street). */
            layer(k, scale, haze, lift, reach = 470) {
                const lg = el('g', {}, g), lgl = el('g', {}, gl);
                const L = { k, scale, haze, lift, half: o.half * k + reach, g: lg, gl: lgl, chunks: new Map(),
                    /** A group at x along the layer; `span` is how far its drawing reaches to the right (it is hidden when out of view). */
                    at(x, y = 0) { const c = Math.floor(x / CH); if (!L.chunks.has(c)) L.chunks.set(c, { g: el('g', {}, lg), on: true }); return el('g', { transform: `translate(${f(x)} ${f(y)}) scale(${scale})` }, L.chunks.get(c).g); },
                    /** Fill the layer from end to end: fn(group, i) draws and returns the width it took, in its own units. */
                    row(fn, gap = 4, y = 0) { let i = 0; for (let x = -L.half; x < L.half;) x += (fn(L.at(x, y), i++, x) + gap) * scale; },
                    /** One drawing at each of these fractions of the layer (−1 … 1). */
                    set(us, fn, y = 0) { us.forEach((u, i) => fn(L.at(u * o.half * k + (Math.abs(u) > 1 ? Math.sign(u) * (Math.abs(u) - 1) * reach : 0), y), i)); },
                    light(x, y, r, id = 'e-warmglow', op = 0.7) { return el('circle', { cx: f(x), cy: f(y), r: f(r), fill: `url(#${id})`, opacity: op }, lgl); } };
                layers.push(L); return L;
            },
            /** A group in the card's own coordinates (0…VW, 0…GY) for what flies, floats or hangs in the sky. */
            air(haze = 0.3) { const a = { g: el('g', {}, g), haze }; airs.push(a); return a.g; },
            glow(id = 'e-warmglow', r = 30) { return el('circle', { r, fill: `url(#${id})`, opacity: 0 }, gl); },
            mist(y, spec, op = 0.8) { const mg = el('g', {}, g); mists.push({ g: mg, y, op, bars: spec.map(([u, w, h, v]) => ({ u, w, h, v, n: el('path', {}, mg) })) }); },
            anim(fn) { anims.push(fn); },
            /** Make a drawing answer a tap: returns {v: 1 at the tap, falling to 0; n: taps so far}. */
            toy(node, title, line, { fall = 0.5, id = title } = {}) {
                const q = { v: 0, n: 0, since: 99 };
                node.classList.add('toy'); node.style.pointerEvents = 'all';
                node.addEventListener('pointerup', e => { if (e.__dragged) return; q.v = 1; q.n++; q.since = 0; onToy({ id: `${o.entry.id}/${id}`, title, line: typeof line === 'function' ? line(q.n) : line, place: o.entry }); });
                toys.push([q, fall]); return q;
            }
        };
        o.spec.build(api);
        o.v = { g, gl, layers, airs, mists, anims, toys };
    }

    let VW = 960;
    return {
        list, count: 0,
        resize(w, gy, top) { VW = w; env.VW = w; env.GY = gy; env.top = top; },
        /** How far the view stands in each place, and the mix of their skies for skyGrade(). */
        look(view, inEdo = 0) {
            let sum = 0, sea = 0, noSun = 0, noCloud = 0; const day = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], night = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
            for (const o of list) {
                const d = Math.abs(arc(o.mid, view));
                o.e = 1 - smooth(o.half - 130, o.half + 130, d);
                if (o.e <= 0.003) { o.e = 0; continue; }
                sum += o.e; sea += o.e * (o.spec.sea || 0); noSun += o.e * (o.spec.noSun || 0); noCloud += o.e * (o.spec.noCloud || 0);
                for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) { day[i][c] += o.spec.day[i][c] * o.e; night[i][c] += o.spec.night[i][c] * o.e; }
            }
            if (!sum) return { w: 0, sum: 0, sea: 0, noSun: 0, noCloud: 0, day, night };
            for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) { day[i][c] /= sum; night[i][c] /= sum; }
            return { w: clamp(sum / (sum + inEdo), 0, 1), sum: Math.min(1, sum), sea: sea / Math.max(1, sum), noSun: noSun / Math.max(1, sum), noCloud: noCloud / Math.max(1, sum), day, night };
        },
        draw(tau, t, dt, P, view, { rain = 0, wind = 0 } = {}) {
            Object.assign(env, { t, dt, wind, night: P.night, lamp: P.lamp, sunset: P.sunset, rain, tau });
            for (const o of list) {
                if (!o.e) { if (o.op > 0) { o.op = 0; o.v.g.style.display = 'none'; o.v.gl.style.display = 'none'; } continue; }
                if (!o.v) build(o);
                const v = o.v;
                if (Math.abs(o.e - o.op) > 0.002) { o.op = o.e; v.g.style.display = ''; v.gl.style.display = ''; if (o.e > 0.995) v.g.removeAttribute('opacity'); else v.g.setAttribute('opacity', f(o.e)); }
                const off = arc(o.mid, view), air = mix(P.bottom, P.mid || P.top, 0.4), haze = clamp(rain, 0, 1) * 0.16;
                env.off = off;
                for (const l of v.layers) {
                    const tx = VW / 2 - off * l.k, tr = `translate(${f(tx)} ${f(env.GY + l.lift)})`;
                    l.g.setAttribute('transform', tr); l.gl.setAttribute('transform', tr);
                    for (const [c, ch] of l.chunks) {
                        const a = c * CH + tx, on = a < VW + 60 && a + CH + 300 > -40, m = a + CH / 2 - VW / 2;
                        if (on && l.k > 0.3) ch.g.setAttribute('transform', `translate(0 ${f(m * m / (2 * R) * (l.k > 0.6 ? 1 : 0.4))})`);
                        if (on !== ch.on) { ch.on = on; ch.g.style.display = on ? '' : 'none'; }
                    }
                }
                const key = [...P.paper, ...P.ink, ...air, P.lamp * 200, haze * 100].map(Math.round).join();
                if (key !== o.key) {
                    o.key = key;
                    for (const l of v.layers) writeMaterials(l.g, materialsAt(P, l.haze + haze, air), true);
                    for (const a of v.airs) writeMaterials(a.g, materialsAt(P, a.haze + haze, air), true);
                    const c = rgb(mix(air, [255, 250, 238], 0.45 * (1 - P.inkT)));
                    for (const m of v.mists) m.g.setAttribute('fill', c);
                }
                v.gl.setAttribute('opacity', f(o.e * smooth(0.3, 0.75, P.lamp)));
                for (const m of v.mists) {
                    m.g.setAttribute('opacity', f(m.op * (1 - 0.35 * P.night)));
                    for (const b of m.bars) { const span = VW + b.w + 80, x = ((b.u * span + t * b.v + wind * 2 - off * 0.2) % span + span) % span - b.w - 40, y = env.GY + m.y; b.n.setAttribute('d', capsule(x, y, b.w, b.h) + capsule(x + b.w * 0.2, y - b.h * 0.86, b.w * 0.5, b.h) + capsule(x + b.w * 0.38, y + b.h * 0.86, b.w * 0.56, b.h * 0.9)); }
                }
                for (const [q, fall] of v.toys) { q.since += dt; if (q.v > 0) q.v = Math.max(0, q.v - dt * fall); }
                for (const a of v.anims) a(env);
            }
        }
    };
}
