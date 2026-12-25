// 江戸前 Edomae — the sky behind the globe: gradient, stars, sun and moon on their
// arcs, mist strokes by day, and at night the 銀河鉄道 crossing with lit windows.
// The sky does not rotate with the globe and is not ink-filtered.

import { el, pen, f, pt } from './lib/ink.js';
import { clamp, smooth, lerp, seeded, pendulum } from './lib/motion.js';
import { rgb, mix, toRGB } from './lib/daynight.js';

const SUN_SPAN = [0.225, 0.55], MOON_SPAN = [0.775, 0.45];

export function createSky(root, glow, defs) {
    const grad = el('linearGradient', { id: 'e-sky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    const s0 = el('stop', { offset: 0 }, grad), sm = el('stop', { offset: 0.34 }, grad), s1 = el('stop', { offset: 0.82 }, grad);
    const g = el('g', {}, root);
    const bg = el('rect', { x: 0, y: 0, width: 10, height: 10, fill: 'url(#e-sky)' }, g);
    const rnd = seeded(29);
    const starG = el('g', {}, g);
    const stars = Array.from({ length: 110 }, () => ({ u: rnd(), v: rnd(), r: rnd(0.35, 1.1), ph: rnd(0, 6), sp: rnd(0.6, 2.4), n: el('circle', { r: 1, fill: '#f5efda' }, starG) }));
    stars.forEach(s => s.n.setAttribute('r', f(s.r)));
    // the Milky Way: a faint band of dust the train runs along
    const milky = el('path', { fill: 'none', stroke: '#cfd8ff', 'stroke-width': 26, 'stroke-linecap': 'round', opacity: 0 }, g);
    const sunG = el('g', {}, g);
    el('circle', { r: 70, fill: 'url(#e-sunglow)' }, sunG);
    const sunDisk = el('circle', { r: 20, stroke: 'currentColor', 'stroke-width': 0.74 }, sunG);
    const moonG = el('g', {}, g);
    el('circle', { r: 56, fill: 'url(#e-moonglow)' }, moonG);
    const moonDisk = el('path', { fill: '#f3ecd6', stroke: '#f3ecd6', 'stroke-width': 0.6 }, moonG);
    const r = 14;
    moonDisk.setAttribute('d', `M0 ${-r} A${r} ${r} 0 1 1 0 ${r} A${r * 0.62} ${r} 0 1 0 0 ${-r}Z`);
    // the far skyline in diluted ink: hills, far roofs and a pagoda, sliding slower than the street
    const PER = 1400;
    const farG = el('g', { opacity: 0.3 }, g);
    const farD = (() => {
        const r = seeded(91), d = [];
        let x = 0; d.push('M0 0');
        while (x < PER) {
            const k = r();
            if (k < 0.45) { const w = 60 + r() * 120, h = 14 + r() * 26; d.push(`Q${f(x + w / 2)} ${f(-h * 2)} ${f(x + w)} 0`); x += w; }
            else if (k < 0.85) { // a cluster of far roofs
                for (let i = 0; i < 2 + Math.floor(r() * 3); i++) { const w = 16 + r() * 18, h = 8 + r() * 10; d.push(`L${f(x)} ${f(-h)} L${f(x + 3)} ${f(-h - 4)} L${f(x + w - 3)} ${f(-h - 4)} L${f(x + w)} ${f(-h)} L${f(x + w)} 0`); x += w + 2; }
            } else { // a pagoda
                let y = 0; const cx = x + 14;
                d.push(`L${f(x)} 0`);
                for (let i = 0; i < 4; i++) { const w = 13 - i * 2; d.push(`M${f(cx - w)} ${f(y - 6)} L${f(cx + w)} ${f(y - 6)} L${f(cx + w * 0.4)} ${f(y - 9)} L${f(cx - w * 0.4)} ${f(y - 9)}Z`); y -= 9; }
                d.push(`M${f(cx)} ${f(y)} L${f(cx)} ${f(y - 12)} M${f(x + 28)} 0`); x += 28;
            }
        }
        d.push(`L${PER} 0`);
        return d.join(' ');
    })();
    const farA = el('path', { d: farD, fill: 'none', stroke: 'currentColor', 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, farG);
    const farB = el('path', { d: farD, fill: 'none', stroke: 'currentColor', 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, farG);
    // 角凧 by day: a square paper kite on its bridle, two long straw tails, painted with a
    // plain device (日の丸, 縞); hauled in at dusk and whenever it rains
    const kites = /** @type {[string, number, number][]} */ ([['#c8403a', 0.24, 0.1], ['#2f5580', 0.56, 0.0]]).map(([c, u, v], i) => {
        const str = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 0.35, opacity: 0.6 }, g);
        const kg = el('g', {}, g);
        const tail = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 0.5, 'stroke-linecap': 'round' }, kg);
        el('path', { d: 'M-7 -9.4 Q0 -8.6 7 -9.4 L6.6 9.4 Q0 8.8 -6.6 9.4Z', fill: '#f8f1e2', stroke: 'currentColor', 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, kg);
        el('path', { d: i ? 'M-6.9 -5.4 Q0 -4.6 6.9 -5.4 L6.8 -1.4 Q0 -0.8 -6.8 -1.4Z M-6.8 2.4 Q0 3 6.8 2.4 L6.7 6.2 Q0 6.8 -6.7 6.2Z' : 'M-4.4 -1 a4.4 4.4 0 1 0 8.8 0 a4.4 4.4 0 1 0 -8.8 0Z', fill: c }, kg);
        el('path', { d: 'M0 -9 L0 9 M-6.8 -9.2 L6.4 9.2 M6.8 -9.2 L-6.4 9.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 0.25, opacity: 0.6 }, kg);
        return { kg, str, tail, u, v, up: -1, p: pendulum(3, 0.8, (u - 0.5) * 0.4), q: pendulum(6, 1.4) };
    });
    // a flight of birds crossing now and then
    const flight = Array.from({ length: 6 }, (_, i) => ({ n: el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 0.6, 'stroke-linecap': 'round' }, g), dx: -i * 7 - (i % 2) * 3, dy: (i % 2 ? 1 : -1) * (i * 2.2) }));
    let flightT = 6;
    const mist = el('g', { opacity: 0.6 }, g);
    const bands = [[0.12, 0.42, 150], [0.55, 0.3, 190], [0.8, 0.5, 130], [0.33, 0.56, 100]].map(([u, v, w]) => ({ u, v, w, x: 0, n: pen(mist, 0.6) }));
    const cloudD = (x, y, w) => {
        const curl = (cx, cy, s) => `M${f(cx)} ${f(cy)} q${5 * s} 0 ${5 * s} -4 q0 -3.2 ${-3.2 * s} -3.2 q-2.2 0 -2.2 2.2 q0 1.4 1.4 1.4`;
        return `M${f(x)} ${f(y)} L${f(x + w)} ${f(y)} ${curl(x + w, y, 1)} ${curl(x, y, -1)} M${f(x + w * 0.18)} ${f(y - 7)} L${f(x + w * 0.66)} ${f(y - 7)} ${curl(x + w * 0.66, y - 7, 1)} M${f(x + w * 0.42)} ${f(y + 6.5)} L${f(x + w * 0.92)} ${f(y + 6.5)} ${curl(x + w * 0.42, y + 6.5, -1)}`;
    };

    // 銀河鉄道: seven cars with lit windows, riding a curve across the night sky
    const trainAll = el('g', {}, g), trainG = el('g', { opacity: 0 }, trainAll);
    let lastSea = NaN;
    const trainGlow = el('g', { opacity: 0 }, glow);
    const cars = Array.from({ length: 7 }, (_, i) => {
        const cg = el('g', {}, trainG);
        el('path', { d: i === 0 ? 'M-9 3 L-9 -4 Q-6 -7 2 -7 L9 -5 L10 3Z' : 'M-9 3 L-9 -6 Q0 -8 9 -6 L9 3Z', fill: '#1b2140', stroke: '#e9e2c8', 'stroke-width': 0.6 }, cg);
        const wins = [-5.6, -1.6, 2.4].map(x => el('rect', { x, y: -4.4, width: 2.8, height: 3, fill: '#ffe2a0' }, cg));
        const gl = el('ellipse', { rx: 12, ry: 7, fill: 'url(#e-warmglow)' }, trainGlow);
        return { g: cg, gl, wins };
    });
    const smokeT = el('path', { fill: 'none', stroke: '#e9e2c8', 'stroke-width': 0.5, opacity: 0.6 }, trainG);
    let VW = 960, horizon = 400, top = 40;
    let trainT = 8;

    const sunArc = u => [VW * 0.04 + VW * 0.92 * u, horizon - (horizon - (top + 24)) * Math.sin(Math.PI * u)];
    const moonArc = u => [VW * 0.06 + VW * 0.88 * u, horizon - (horizon - (top + 20)) * Math.sin(Math.PI * u)];
    // the night train runs between the HUD band and the rooftops
    const trainPath = u => { const yEnd = Math.max(top + 40, Math.min(horizon - 130, top + 110)); return [lerp(-60, VW + 60, u), yEnd - Math.sin(Math.PI * u) * (yEnd - (top + 22)) + u * 8]; };

    return {
        resize(w, h, hz, skyTop = h * 0.1) {
            VW = w; horizon = hz; top = skyTop;
            bg.setAttribute('width', f(w)); bg.setAttribute('height', f(h));
            for (const s of stars) { s.n.setAttribute('cx', f(s.u * w)); s.n.setAttribute('cy', f(s.v * hz * 0.92)); }
            const a = trainPath(0), b = trainPath(0.5), c = trainPath(1);
            milky.setAttribute('d', `M${pt(a)} Q${f(b[0])} ${f(2 * b[1] - (a[1] + c[1]) / 2)} ${pt(c)}`);
        },
        draw(tau, t, dt, P, wind, night, viewS = 0, { rain = 0, far = 1, kites: kiteAir = 1, sea = 0, noSun = 0, noCloud = 0 } = {}) {
            s0.setAttribute('stop-color', rgb(P.top));
            sm.setAttribute('stop-color', rgb(P.mid || mix(P.top, P.bottom, 0.4)));
            s1.setAttribute('stop-color', rgb(P.bottom));
            starG.setAttribute('opacity', f(P.night * (1 - sea)));
            if (sea !== lastSea) { lastSea = sea; trainAll.setAttribute('opacity', f(1 - sea)); }
            if (P.night > 0.01) for (const s of stars) s.n.setAttribute('opacity', f(0.55 + 0.45 * Math.sin(t * s.sp + s.ph)));
            milky.setAttribute('opacity', f(P.night * 0.05));
            const su = (tau - SUN_SPAN[0]) / SUN_SPAN[1];
            if (su > 0 && su < 1) {
                const [x, y] = sunArc(su);
                sunG.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
                sunG.style.display = '';
                sunDisk.setAttribute('fill', rgb(mix(toRGB('#fbf3df'), toRGB('#df5a3a'), P.sunset)));
                sunG.setAttribute('opacity', f((1 - smooth(0.05, 0.5, rain)) * (1 - noSun)));
            } else sunG.style.display = 'none';
            const mu = ((((tau - MOON_SPAN[0]) % 1) + 1) % 1) / MOON_SPAN[1];
            if (mu <= 1.02) {
                const [x, y] = moonArc(clamp(mu, 0, 1));
                moonG.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(-24)`);
                moonG.style.display = '';
                moonG.setAttribute('opacity', f(smooth(0, 0.08, mu) * smooth(1.02, 0.94, mu) * (1 - noSun)));
            } else moonG.style.display = 'none';
            mist.setAttribute('opacity', f((0.6 - 0.45 * P.night) * (1 - noCloud)));
            // far skyline: tiled, sliding at a quarter of the street's speed
            const sx = -(((viewS * 0.25) % PER) + PER) % PER;
            farA.setAttribute('transform', `translate(${f(sx)} ${f(horizon - 1)})`);
            farB.setAttribute('transform', `translate(${f(sx + PER)} ${f(horizon - 1)})`);
            farG.setAttribute('opacity', f((0.26 - 0.1 * P.night) * far));
            // kites: up by day in dry weather; hauled down otherwise
            const fly = rain < 0.03 && kiteAir > 0.3 ? 1 - smooth(0.25, 0.55, P.lamp) : 0;
            for (const k of kites) {
                if (k.up < 0) k.up = fly;                 // as the scene opens they are already up, or already in
                k.up += Math.max(-dt * 0.5, Math.min(dt * 0.25, fly - k.up));
                const kv = clamp(k.up, 0, 1), here = clamp(kiteAir * 2 - 0.4, 0, 1), hid = kv < 0.02 || here < 0.02 ? 'none' : '';
                k.kg.style.display = hid; k.str.style.display = hid;
                if (hid) continue;
                const a = k.p.step(wind * 0.6, dt), b = k.q.step(wind * 1.4, dt), sky = Math.max(30, horizon - top - 190);
                const x = VW * k.u + a * 26, y = lerp(horizon - 110, top + 22 + sky * k.v, kv) + Math.abs(a) * 8;
                k.kg.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(a * 40 + b * 20)}) scale(1.15)`);
                k.kg.setAttribute('opacity', f(here * Math.min(1, kv * 3))); k.str.setAttribute('opacity', f(0.45 * here * Math.min(1, kv * 3)));
                k.tail.setAttribute('d', `M-5 9.4 q${f(-2 - b * 6)} 8 ${f(-b * 8)} 15 q2 7 ${f(-b * 10)} 14 M5 9.4 q${f(2 - b * 6)} 9 ${f(-b * 8)} 16 q-2 6 ${f(-b * 10)} 13`);
                // the line sags away behind the roofs, a short way off, not across the whole sky
                k.str.setAttribute('d', `M${f(x)} ${f(y)} Q${f(x - 10)} ${f(lerp(y, horizon, 0.62))} ${f(x - 34)} ${f(horizon - 96 * (1 - far))}`);
            }
            // a flight of birds crosses by day every so often
            flightT -= dt;
            const fu = 1 - flightT / 14;
            for (const b of flight) {
                if (flightT > 14 || flightT < 0 || P.night > 0.6 || noCloud > 0.3) { b.n.setAttribute('d', ''); continue; }
                const x = lerp(VW + 40, -60, fu) - b.dx, y = top + 40 + Math.sin(fu * 3) * 8 + b.dy;
                const w = 3.4 * (0.4 + 0.6 * Math.abs(Math.sin(fu * 70 + b.dx)));
                b.n.setAttribute('d', `M${f(x - 3.4)} ${f(y - w * 0.5)} Q${f(x - 1.6)} ${f(y - w)} ${f(x)} ${f(y)} Q${f(x + 1.6)} ${f(y - w)} ${f(x + 3.4)} ${f(y - w * 0.5)}`);
            }
            if (flightT < -30) flightT = 14;
            for (const b of bands) {
                b.x += (1.6 + wind * 3) * dt;
                const span = VW + b.w + 120;
                const x = ((b.u * VW + b.x) % span + span) % span - b.w - 60;
                b.n.setAttribute('d', cloudD(x, Math.max(top + 14, b.v * horizon), b.w));
            }
            // the night train: runs only after dark, a crossing every ~50 s
            const on = smooth(0.3, 0.7, night);
            trainG.setAttribute('opacity', f(on));
            trainGlow.setAttribute('opacity', f(on * (1 - sea)));
            if (on > 0.01) {
                trainT += dt;
                const period = 52, cross = 34;
                const u0 = (trainT % period) / cross;
                for (let i = 0; i < cars.length; i++) {
                    const u = u0 - i * 0.028;
                    const c = cars[i];
                    if (u < 0 || u > 1) { c.g.style.display = 'none'; c.gl.style.display = 'none'; continue; }
                    c.g.style.display = ''; c.gl.style.display = '';
                    const p = trainPath(u), q = trainPath(u + 0.002);
                    const a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 57.3;
                    c.g.setAttribute('transform', `translate(${pt(p)}) rotate(${f(a)})`);
                    c.gl.setAttribute('cx', f(p[0])); c.gl.setAttribute('cy', f(p[1] - 2));
                }
                const h = trainPath(clamp(u0, 0, 1));
                smokeT.setAttribute('d', u0 > 0 && u0 < 1 ? `M${f(h[0] + 6)} ${f(h[1] - 8)} q-6 -6 -14 -4 q-8 2 -16 -3` : '');
            }
        },
        trainActive: () => trainT
    };
}
