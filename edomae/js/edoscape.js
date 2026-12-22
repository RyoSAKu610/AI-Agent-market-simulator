// 江戸前 Edomae — the city behind the street: 富士, the castle on its stone walls, the sea
// of tiled roofs, the back streets, with bands of すやり霞 between them. Each layer slides
// at its own speed as the globe turns and is hazed toward the colour of the air, so the
// town has depth the way 広重 gave it: by overlap, size and a thinning of the ink.
//
// What is and is not here follows the record. The world's Early Edo parts from ours in
// 1683, and the castle's 天守 had burned in 1657 and was never rebuilt; so the castle is the
// 富士見櫓 and 多聞 on their walls. Fireworks are 和火: charcoal orange, no colours, and
// only in the season of 川開き (or with ?hanabi=1).

import { el, f } from './lib/ink.js';
import { clamp, lerp, smooth, seeded } from './lib/motion.js';
import { mix, rgb, toRGB } from './lib/daynight.js';
import { SP, P, M, F, G, rect, oval, shade, tileRoof, pine, roundTree } from './kit.js';
import { materialsAt, writeMaterials } from './materials.js';

// ------------------------------------------------------------------ pieces (base on y = 0, x from the left edge)

const lattice = (g, x0, y0, x1, y1, step = 2.6) => { const d = []; for (let x = x0 + step; x < x1 - 0.6; x += step) d.push(`M${f(x)} ${f(y0)} L${f(x)} ${f(y1)}`); P(g, d.join(' '), SP * 0.4); };
const window_ = (g, x0, y0, x1, y1, on) => { M(g, rect(x0, y0, x1, y1), on ? 'lit' : 'woodD', SP * 0.5); lattice(g, x0, y0, x1, y1); };

/** 海鼠壁: flat tiles set on the diagonal with raised white joints. */
export function namako(g, x0, y0, x1, y1, s = 7) {
    M(g, rect(x0, y0, x1, y1), 'tileD', SP * 0.6);
    const d = [], h = y1 - y0;
    for (let x = x0 - h; x < x1; x += s) {
        const a0 = Math.max(0, x0 - x), a1 = Math.min(h, x1 - x);
        if (a1 > a0) d.push(`M${f(x + a0)} ${f(y1 - a0)} L${f(x + a1)} ${f(y1 - a1)} M${f(x + a0)} ${f(y0 + a0)} L${f(x + a1)} ${f(y0 + a1)}`);
    }
    el('path', { d: d.join(' '), fill: 'none', style: 'stroke:var(--m-plaster)', 'stroke-width': 1 }, g);
}

/** 土蔵: a fireproof storehouse, thick plaster over earth, its small window behind stepped shutters. */
export function kura(g, x, w, h, rnd, { dark = false, skirt = true } = {}) {
    const c = x + w / 2, wall = dark ? 'kuro' : 'plaster';
    M(g, `M${f(x)} 0 L${f(x + 1.4)} ${f(-h)} L${f(x + w - 1.4)} ${f(-h)} L${f(x + w)} 0Z`, wall);
    if (skirt) namako(g, x + 0.4, -h * 0.3, x + w - 0.4, 0, 6);
    M(g, rect(x - 1.6, -h, x + w + 1.6, -h + 5), wall, SP * 0.7);                 // 鉢巻: the thick band under the eave
    shade(g, rect(x, -h + 5, x + w, -h + 11));
    const wy = -h * 0.66;
    M(g, rect(c - 9, wy - 1, c - 4.6, wy + 11), wall, SP * 0.6); M(g, rect(c + 4.6, wy - 1, c + 9, wy + 11), wall, SP * 0.6);
    window_(g, c - 4.6, wy, c + 4.6, wy + 10, rnd() < 0.5);
    tileRoof(g, { x0: x - 6, x1: x + w + 6, eave: -h, ridge: -h - 15 - w * 0.12, inset: 9 + w * 0.08, tile: 5, rafters: false, sori: 1.6 });
    return h + 15 + w * 0.12;
}

/** A two-storey town house: boards below, earth and lattice above. */
export function townhouse(g, x, w, h, rnd, { roof = 'tile' } = {}) {
    const hh = h * 0.52, up = rnd() < 0.35 ? 'kuro' : rnd() < 0.55 ? 'tsuchi' : 'plaster';
    M(g, rect(x, -h, x + w, 0), up);
    M(g, rect(x, -hh, x + w, 0), 'itago', SP * 0.7);
    const bd = []; for (let y = -hh + 5; y < -1; y += 5) bd.push(`M${f(x)} ${f(y)} L${f(x + w)} ${f(y)}`); P(g, bd.join(' '), SP * 0.35);
    shade(g, rect(x, -h, x + w, -h + 5));
    const n = Math.max(1, Math.round(w / 34));
    for (let i = 0; i < n; i++) { const a = x + (w * (i + 0.18)) / n, b = x + (w * (i + 0.82)) / n; window_(g, a, -h + 9, b, -hh - 7, rnd() < 0.62); if (rnd() < 0.6) window_(g, a + 3, -hh + 13, b - 4, -7, rnd() < 0.6); }
    tileRoof(g, { x0: x - 3, x1: x + w + 3, eave: -hh, ridge: -hh - 6, inset: 1.5, tile: 5, oni: false, rafters: false, sori: 0.8 });
    tileRoof(g, { x0: x - 6, x1: x + w + 6, eave: -h, ridge: -h - 16 - w * 0.08, inset: 12, tile: 5.2, rafters: false, sori: 1.6, mat: roof });
    if (rnd() < 0.3) laundry(g, x + w * 0.2, x + w * 0.8, -h - 14 - w * 0.08, rnd);
}

// 物干し: a drying deck above the ridge with lengths of dyed cotton
function laundry(g, x0, x1, y, rnd) {
    const wash = el('g', { class: 'wash' }, g);          // taken in when it rains and after dark (edomae.css)
    P(g, `M${f(x0)} ${f(y + 8)} L${f(x0)} ${f(y - 22)} M${f(x1)} ${f(y + 8)} L${f(x1)} ${f(y - 22)} M${f(x0 - 4)} ${f(y - 20)} L${f(x1 + 4)} ${f(y - 20)} M${f(x0 - 2)} ${f(y - 2)} L${f(x1 + 2)} ${f(y - 2)}`, SP * 0.8);
    for (let x = x0 + 3; x < x1 - 7; x += 9 + rnd() * 4) { const l = 9 + rnd() * 7; M(wash, `M${f(x)} ${f(y - 20)} L${f(x + 6.6)} ${f(y - 20)} Q${f(x + 7.6)} ${f(y - 20 + l * 0.6)} ${f(x + 6.2)} ${f(y - 20 + l)} L${f(x - 0.4)} ${f(y - 20 + l)} Q${f(x + 0.8)} ${f(y - 20 + l * 0.6)} ${f(x)} ${f(y - 20)}Z`, ['ai', 'plaster', 'ai', 'shu'][Math.floor(rnd() * 4)], SP * 0.45); }
}

/** 火の見櫓: the boarded fire-watch tower with its bell under a small roof. */
export function hinomi(g, x, h) {
    const w = 15, t = 8.5;
    M(g, `M${f(x - w)} 0 L${f(x - t)} ${f(-h)} L${f(x + t)} ${f(-h)} L${f(x + w)} 0Z`, 'kuro');
    const d = []; for (let y = -5; y > -h + 2; y -= 5) { const k = lerp(w, t, -y / h); d.push(`M${f(x - k)} ${f(y)} L${f(x + k)} ${f(y)}`); }
    P(g, d.join(' '), SP * 0.4);
    M(g, rect(x - t - 3, -h - 3, x + t + 3, -h), 'wood', SP * 0.8);
    F(g, rect(x - t + 1, -h - 18, x + t - 1, -h - 3), 'room');
    P(g, `M${f(x - t)} ${f(-h - 3)} L${f(x - t)} ${f(-h - 18)} M${f(x + t)} ${f(-h - 3)} L${f(x + t)} ${f(-h - 18)} M${f(x - t - 2)} ${f(-h - 9)} L${f(x + t + 2)} ${f(-h - 9)}`, SP);
    M(g, `M${f(x - 2.6)} ${f(-h - 9)} Q${f(x - 2.4)} ${f(-h - 15)} ${f(x)} ${f(-h - 15.4)} Q${f(x + 2.4)} ${f(-h - 15)} ${f(x + 2.6)} ${f(-h - 9)}Z`, 'tileD', SP * 0.6);
    tileRoof(g, { x0: x - t - 7, x1: x + t + 7, eave: -h - 18, ridge: -h - 27, inset: 8, tile: 4, oni: false, rafters: false, sori: 1.8 });
}

/** 五重塔. */
function pagoda(g, x, s = 1) {
    let y = 0, w = 25 * s;
    M(g, rect(x - w - 3 * s, -5 * s, x + w + 3 * s, 0), 'stone', SP * 0.7); y = -5 * s;
    for (let i = 0; i < 5; i++) {
        const b = w * 0.6, h = 15 * s - i * s;
        M(g, rect(x - b, y - h, x + b, y), 'shu', SP * 0.6); lattice(g, x - b, y - h, x + b, y, 6 * s);
        shade(g, rect(x - b, y - h, x + b, y - h + 4 * s));
        tileRoof(g, { x0: x - w, x1: x + w, eave: y - h, ridge: y - h - 8 * s, inset: w * 0.36, tile: 4.4, oni: false, rafters: false, sori: 3.6 * s });
        y -= h + 8 * s; w *= 0.9;
    }
    P(g, `M${f(x)} ${f(y - 4)} L${f(x)} ${f(y - 34 * s)}`, SP * 1.2);
    const r = []; for (let i = 0; i < 8; i++) r.push(`M${f(x - (3 - i * 0.2) * s)} ${f(y - (9 + i * 2.6) * s)} L${f(x + (3 - i * 0.2) * s)} ${f(y - (9 + i * 2.6) * s)}`); P(g, r.join(' '), SP * 0.7);
}

/** A great temple hall: a roof that stands over the whole quarter. */
function hall(g, x, w) {
    M(g, rect(x + w * 0.14, -44, x + w * 0.86, 0), 'wood');
    lattice(g, x + w * 0.14, -44, x + w * 0.86, 0, 7);
    shade(g, rect(x + w * 0.14, -44, x + w * 0.86, -30));
    tileRoof(g, { x0: x, x1: x + w, eave: -42, ridge: -100, inset: w * 0.24, tile: 4.8, sori: 7 });
    M(g, `M${f(x + w * 0.42)} -74 Q${f(x + w * 0.47)} -86 ${f(x + w / 2)} -96 Q${f(x + w * 0.53)} -86 ${f(x + w * 0.58)} -74 L${f(x + w / 2)} -84Z`, 'plaster', SP * 0.8);
}

// 石垣 with the fan-shaped batter of a castle wall
function castleWall(g, x0, x1, h, rnd) {
    const b = h * 0.42;
    M(g, `M${f(x0 - b)} 0 Q${f(x0 - b * 0.2)} ${f(-h * 0.5)} ${f(x0)} ${f(-h)} L${f(x1)} ${f(-h)} Q${f(x1 + b * 0.2)} ${f(-h * 0.5)} ${f(x1 + b)} 0Z`, 'stone');
    const d = []; for (let y = -7, r = 0; y > -h + 2; y -= 7, r++) { const k = b * Math.pow(1 + y / h, 1.8); d.push(`M${f(x0 - k)} ${f(y)} L${f(x1 + k)} ${f(y)}`); for (let x = x0 - k + 6; x < x1 + k - 3; x += 10 + rnd() * 6) d.push(`M${f(x)} ${f(y)} l${f(rnd() * 2 - 1)} -7`); }
    P(g, d.join(' '), SP * 0.4);
}

function castle(g, rnd) {
    // 富士見櫓 on its corner of the wall, 多聞 running away on both sides, pines on the bank
    castleWall(g, -230, 210, 46, rnd);
    const top = -46;
    const t = (x0, x1) => {
        const h = G(g); h.setAttribute('transform', `translate(0 ${top})`);
        M(h, rect(x0, -17, x1, 0), 'plaster'); const d = []; for (let x = x0 + 9; x < x1 - 4; x += 15) d.push(rect(x, -11.5, x + 3, -5)); M(h, d.join(' '), 'woodD', SP * 0.4);
        shade(h, rect(x0, -17, x1, -13));
        tileRoof(h, { x0: x0 - 4, x1: x1 + 4, eave: -17, ridge: -26, inset: 5, tile: 5, rafters: false, sori: 1 });
    };
    t(-222, -72); t(4, 200);
    const y = G(g); y.setAttribute('transform', 'translate(-34 -46)');
    castleWall(y, -34, 34, 12, rnd);
    let b = -12, w = 33;
    for (let i = 0; i < 3; i++) {
        const h = 21 - i * 2;
        M(y, rect(-w, b - h, w, b), 'plaster');
        const d = []; for (let x = -w + 7; x < w - 5; x += 11) d.push(rect(x, b - h + 8, x + 4.6, b - 5)); M(y, d.join(' '), 'woodD', SP * 0.45);
        shade(y, rect(-w, b - h, w, b - h + 5));
        tileRoof(y, { x0: -w - 8, x1: w + 8, eave: b - h, ridge: b - h - (i === 2 ? 17 : 8), inset: i === 2 ? 17 : 10, tile: 5, oni: i === 2, rafters: false, sori: 2.6 });
        if (i === 1) M(y, `M-14 ${f(b - h - 1)} Q-6 ${f(b - h - 7)} 0 ${f(b - h - 15)} Q6 ${f(b - h - 7)} 14 ${f(b - h - 1)}Z`, 'tileD', SP * 0.7);
        b -= h + 8; w *= 0.82;
    }
    for (const [x, h] of [[-205, 44], [-168, 36], [-92, 48], [40, 38], [70, 50], [150, 42], [188, 52]]) { const q = G(g); q.setAttribute('transform', `translate(0 ${x % 2 ? -44 : -45})`); pine(q, x, h, rnd); }
}

const capsule = (x, y, w, h) => `M${f(x + h / 2)} ${f(y)} L${f(x + w - h / 2)} ${f(y)} a${f(h / 2)} ${f(h / 2)} 0 0 1 0 ${f(h)} L${f(x + h / 2)} ${f(y + h)} a${f(h / 2)} ${f(h / 2)} 0 0 1 0 ${f(-h)}Z`;

// ------------------------------------------------------------------ the layers

export function createEdoscape(root, glow, defs, layout, { hanabi = false } = {}) {
    const edo = layout.places.filter(p => p.family === 'edo');
    const s0 = Math.min(...edo.map(p => p.s0)), s1 = Math.max(...edo.map(p => p.s1)), mid = (s0 + s1) / 2, halfSpan = (s1 - s0) / 2;
    const L = layout.total;
    const arc = (a, b) => { let d = (b - a) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; };
    const g = el('g', { class: 'edoscape', style: 'pointer-events:none' }, root);
    const rnd = seeded(1683);

    // 富士: a wash that fades out toward its foot (ぼかし), snow down the gullies
    const fg = el('linearGradient', { id: 'e-fuji', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    const f0 = el('stop', { offset: 0.12 }, fg), f1 = el('stop', { offset: 0.92 }, fg);
    const fuji = el('g', {}, g);
    // the slope is a logarithmic curve, as the real mountain's is: long and concave, steep only near the top
    const side = (sg, n0, n1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const h = lerp(n0, n1, i / n); return [sg * (13 + 168 * Math.log(196 / Math.max(6, h)) * (sg > 0 ? 1.06 : 1)), -h]; });
    const LP = side(-1, 6, 196), RP = side(1, 6, 196), crater = 'L-13 -196 L-8 -198.4 L-3 -196.6 L4 -199 L9 -197 L13 -196';
    const line = a => a.map(p => `${f(p[0])} ${f(p[1])}`).join(' L');
    const bodyD = `M${line(LP)} ${crater} L${line([...RP].reverse())}Z`;
    el('path', { d: bodyD, fill: 'url(#e-fuji)' }, fuji);
    el('path', { d: bodyD }, el('clipPath', { id: 'e-fujiclip' }, defs));
    const snowD = (() => {
        // the snow line dips in the gullies and is held up on the ribs between them
        const q = seeded(3776), z = [], n = 25;
        for (let i = 0; i <= n; i++) {
            const u = i / n, x = lerp(150, -150, u), base = 142 - 16 * Math.cos((u - 0.5) * 3.1), rib = base + 10 + q() * 12, low = base - 2 - q() * 10 * Math.sin(Math.PI * u);
            z.push(`Q${f(x + 6)} ${f(-rib + 3)} ${f(x + 4 + q() * 2)} ${f(-rib)} Q${f(x + 2)} ${f(-(rib + low) / 2)} ${f(x + (q() - 0.5) * 3)} ${f(-low)} Q${f(x - 1.6)} ${f(-(rib + low) / 2)} ${f(x - 4)} ${f(-rib + 3)}`);
        }
        return `M-170 -210 L170 -210 L160 -130 ${z.join(' ')} L-170 -130Z`;
    })();
    const snow = el('path', { d: snowD, 'clip-path': 'url(#e-fujiclip)' }, fuji);
    el('path', { d: `M${line(side(-1, 40, 196))} ${crater} L${line(side(1, 40, 196).reverse())}`, fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, fuji);

    const layers = [];
    const CH = 230;
    function layer(k, scale, haze, lift, reach = 460) {
        const lg = el('g', {}, g), half = halfSpan * k + reach;
        const o = { k, scale, haze, lift, half, g: lg, chunks: new Map(), at(x) { const c = Math.floor(x / CH); if (!o.chunks.has(c)) o.chunks.set(c, { g: el('g', {}, lg), on: true }); const n = el('g', { transform: `translate(${f(x)} 0) scale(${scale})` }, o.chunks.get(c).g); return n; } };
        layers.push(o); return o;
    }
    const mists = [];
    function mist(y, spec, op) {
        const mg = el('g', {}, g);
        mists.push({ g: mg, y, op, bars: spec.map(([u, w, h, v]) => ({ u, w, h, v, n: el('path', {}, mg) })) });
    }

    // far: the castle over the first place, a pagoda over the second, roofs to the horizon
    const far = layer(0.16, 0.6, 0.6, -52);
    castle(far.at(-halfSpan * 0.16 * 0.62), rnd);
    pagoda(far.at(halfSpan * 0.16 * 0.72), 1.25);
    for (let x = -far.half; x < far.half;) { const w = 34 + rnd() * 34; const q = far.at(x), y = 24 + rnd() * 18; q.setAttribute('transform', q.getAttribute('transform') + ` translate(0 ${f(26)})`); rnd() < 0.3 ? kura(q, 0, w, y + 8, rnd, { dark: rnd() < 0.4, skirt: false }) : townhouse(q, 0, w + 12, y + 12, rnd); x += (w + 8) * 0.6; }
    mist(-96, [[0.1, 260, 11, 1.2], [0.34, 200, 8, 1.2], [0.72, 300, 12, 1.2]], 0.92);

    // middle: the sea of roofs, a great hall and the fire towers standing out of it
    const midL = layer(0.36, 0.72, 0.4, -24);
    for (let x = -midL.half; x < midL.half;) {
        const q = midL.at(x), r = rnd();
        let w;
        if (r < 0.06) { w = 190; hall(q, 0, w); }
        else if (r < 0.4) { w = 40 + rnd() * 22; kura(q, 0, w, 56 + rnd() * 24, rnd, { dark: rnd() < 0.45 }); }
        else if (r < 0.52) { w = 34; roundTree(q, 17, 84 + rnd() * 30, rnd); roundTree(q, 32, 70 + rnd() * 20, rnd); }
        else { w = 62 + rnd() * 50; townhouse(q, 0, w, 62 + rnd() * 22, rnd, { roof: rnd() < 0.34 ? 'itago' : 'tile' }); }
        x += (w + 7) * midL.scale;
    }
    for (const u of [-0.6, 0.12, 0.8]) hinomi(midL.at(u * halfSpan * midL.k + 30), 0, 150);
    mist(-62, [[0.0, 210, 9, 2], [0.46, 260, 10, 2], [0.8, 170, 7, 2]], 0.8);

    // near: the back street, right behind the fronts, so no gap opens onto nothing
    const near = layer(0.7, 0.9, 0.2, 3);
    for (let x = -near.half; x < near.half;) {
        const q = near.at(x), r = rnd();
        let w;
        if (r < 0.42) { w = 46 + rnd() * 20; kura(q, 0, w, 66 + rnd() * 18, rnd, { dark: rnd() < 0.4 }); }
        else if (r < 0.52) { w = 40; pine(q, 20, 92 + rnd() * 20, rnd); }
        else { w = 70 + rnd() * 44; townhouse(q, 0, w, 66 + rnd() * 16, rnd, { roof: rnd() < 0.34 ? 'itago' : 'tile' }); }
        x += (w + 5) * near.scale;
    }

    // 和火: a rocket climbs, bends over at the top, and lets fall long orange branches
    const hg = el('g', { style: 'pointer-events:none' }, glow);
    const sparks = el('path', { fill: 'none', stroke: '#ffb765', 'stroke-width': 0.9, 'stroke-linecap': 'round' }, hg), core = el('path', { fill: 'none', stroke: '#fff0c4', 'stroke-width': 0.6, 'stroke-linecap': 'round' }, hg);
    const flash = el('circle', { r: 90, fill: 'url(#e-warmglow)', opacity: 0 }, hg);
    let shellT = 5, shell = null, shellN = 0;

    let VW = 960, GY = 400, op = -1, lastKey = '';
    return {
        s0, s1, mid,
        flashLit: 0,
        resize(w, h, gy) { VW = w; GY = gy; },
        /** how far the view is inside the city: 1 in it, 0 away from it */
        presence(view) { return 1 - smooth(halfSpan - 60, halfSpan + VW * 0.42, Math.abs(arc(mid, view))); },
        draw(tau, t, dt, Pal, view, { rain = 0, summer = false, wind = 0 } = {}) {
            const e = this.presence(view);
            if (Math.abs(e - op) > 0.002) { op = e; g.style.display = e > 0.003 ? '' : 'none'; g.setAttribute('opacity', f(e)); }
            if (e <= 0.003) { hg.style.display = 'none'; this.flashLit = 0; return e; }
            const off = arc(mid, view), air = mix(Pal.bottom, Pal.top, 0.18);
            fuji.setAttribute('transform', `translate(${f(VW * 0.7 - off * 0.05)} ${f(GY - 6)})`);
            for (const l of layers) {
                const tx = VW / 2 - off * l.k;
                l.g.setAttribute('transform', `translate(${f(tx)} ${f(GY + l.lift)})`);
                for (const [c, ch] of l.chunks) { const a = c * CH + tx, on = a < VW + 40 && a + CH + 260 > -40, m = a + CH / 2 - VW / 2;
                    if (on && l.k > 0.3) ch.g.setAttribute('transform', `translate(0 ${f(m * m / (2 * layout.R) * (l.k > 0.6 ? 1 : 0.4))})`); if (on !== ch.on) { ch.on = on; ch.g.style.display = on ? '' : 'none'; } }
            }
            const haze = clamp(rain, 0, 1) * 0.16;
            const key = [...Pal.paper, ...Pal.ink, ...air, Pal.lamp * 200, haze * 100].map(v => Math.round(v)).join();
            if (key !== lastKey) {
                lastKey = key;
                for (const l of layers) writeMaterials(l.g, materialsAt(Pal, l.haze + haze, air), true);
                const n = Pal.inkT, body = mix(mix(toRGB('#5f8fb4'), toRGB('#27355f'), n), toRGB('#b4524a'), Pal.sunset * 0.6);
                f0.setAttribute('stop-color', rgb(mix(body, air, 0.12 + haze))); f1.setAttribute('stop-color', rgb(air));
                snow.setAttribute('fill', rgb(mix(mix([255, 253, 247], toRGB('#7c89b4'), n), toRGB('#ffc0a0'), Pal.sunset * 0.6)));
                fuji.style.color = rgb(mix(Pal.ink, air, 0.55 + haze));
                const c = rgb(mix(air, [255, 250, 238], 0.45 * (1 - n)));
                for (const m of mists) m.g.setAttribute('fill', c);
            }
            for (const m of mists) {
                m.g.setAttribute('opacity', f(m.op * (1 - 0.35 * Pal.night)));
                for (const b of m.bars) {
                    const span = VW + b.w + 80, x = ((b.u * span + t * b.v + wind * 2 - off * 0.2) % span + span) % span - b.w - 40, y = GY + m.y;
                    b.n.setAttribute('d', capsule(x, y, b.w, b.h) + capsule(x + b.w * 0.2, y - b.h * 0.86, b.w * 0.5, b.h) + capsule(x + b.w * 0.38, y + b.h * 0.86, b.w * 0.56, b.h * 0.9));
                }
            }
            const out = rain < 0.03 && Pal.lamp < 0.75;
            if (out !== this.washOut) { this.washOut = out; g.classList.toggle('washed-in', !out); }
            this.fire(t, dt, Pal, e, (hanabi || summer) && rain < 0.05);
            return e;
        },
        fire(t, dt, Pal, e, season) {
            const on = season && Pal.night > 0.5;
            this.flashLit = 0;
            if (!on && !shell) { hg.style.display = 'none'; return; }
            hg.style.display = ''; hg.setAttribute('opacity', f(e));
            shellT -= dt;
            if (!shell && on && shellT < 0) { const r = seeded(77 + shellN++); shell = { t: 0, x: VW * (0.34 + 0.52 * r()), y: GY - 196 - r() * 30, n: 34 + Math.floor(r() * 6), sp: 78 + r() * 26, r: Array.from({ length: 40 }, () => [r(), r()]) }; }
            if (!shell) { sparks.setAttribute('d', ''); core.setAttribute('d', ''); flash.setAttribute('opacity', 0); return; }
            const s = shell; s.t += dt;
            const up = 1.5, d = [], c = [];
            if (s.t < up) {
                const u = s.t / up, y = lerp(GY - 90, s.y, 1 - (1 - u) * (1 - u)), x = s.x - 14 * (1 - u);
                c.push(`M${f(x)} ${f(y)} L${f(x - 1.6)} ${f(y + 11 * (1 - u) + 2)}`); flash.setAttribute('opacity', 0);
            } else {
                const a = s.t - up, life = 3.4, fade = 1 - a / life;
                if (fade <= 0) { shell = null; shellT = 3 + (shellN * 2.7) % 4; this.flashLit = 0; return; }
                const pos = (i, q) => { const th = (i / s.n) * 6.283 + s.r[i % 40][0] * 0.2, v = s.sp * (0.72 + 0.4 * s.r[i % 40][1]), dr = (1 - Math.exp(-1.7 * q)) / 1.7; return [s.x + Math.cos(th) * v * dr, s.y + Math.sin(th) * v * dr * 0.92 + 9 * q * q]; };
                for (let i = 0; i < s.n; i++) {
                    if (s.r[i % 40][1] > fade * 1.5) continue;
                    const q0 = Math.max(0, a - 0.55 - a * 0.16), p0 = pos(i, q0), p1 = pos(i, (q0 + a) / 2), p2 = pos(i, a);
                    d.push(`M${f(p0[0])} ${f(p0[1])} Q${f(p1[0])} ${f(p1[1])} ${f(p2[0])} ${f(p2[1])}`);
                    c.push(`M${f(p2[0])} ${f(p2[1])} l.1 .1`);
                }
                this.flashLit = Math.max(0, 1 - a / 1.6);
                flash.setAttribute('cx', f(s.x)); flash.setAttribute('cy', f(s.y)); flash.setAttribute('opacity', f(0.75 * this.flashLit));
                sparks.setAttribute('opacity', f(Math.min(1, fade * 1.6)));
            }
            sparks.setAttribute('d', d.join('')); core.setAttribute('d', c.join(''));
        }
    };
}
