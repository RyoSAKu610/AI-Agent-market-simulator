// 江戸前 Edomae — what the town is made of: tile, plaster, timber, earth, stone, water
// and leaves, each with a colour by day and by night, warmed by a low sun and thinned
// by distance. Pure: no DOM, no imports.
//
// A shape of a material carries the class `m-<name>` and edomae.css fills it with
// `var(--m-<name>)`. The page writes those variables once per change of light; a layer
// further away writes its own hazed set on its group, so the same drawing code serves
// the street, the back streets and the far town.

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const clamp01 = x => Math.max(0, Math.min(1, x));

// name: [by day, by night]
export const MATERIALS = {
    tile: ['#98a3aa', '#2b3454'],        // いぶし瓦: smoked silver-grey
    tileD: ['#6d7a84', '#212842'],       // ridges and shaded courses
    plaster: ['#f8f1e2', '#3d4465'],     // 白漆喰
    kuro: ['#58595f', '#171b2e'],        // 黒漆喰: the great merchants' fronts
    kuroL: ['#74757b', '#272d47'],       // its polished edge
    wood: ['#cfa272', '#4d3f4a'],
    woodD: ['#8f6a4c', '#362c3e'],
    itago: ['#b9a48a', '#3b3950'],       // weathered shingle and board
    tsuchi: ['#dec59c', '#463e50'],      // earthen wall
    room: ['#b48c66', '#80502f'],        // a room seen through an open front (lamplit at night)
    road: ['#ecdcbc', '#2d3150'],
    earth: ['#f3e6cf', '#252a47'],
    stone: ['#c3beb0', '#3a405c'],
    stoneD: ['#a39e92', '#2e344e'],
    water: ['#a5cdd3', '#1a2a48'],
    waterD: ['#5f9fb2', '#101b36'],
    leaf: ['#8fab6c', '#294049'],
    pine: ['#66896a', '#213844'],
    straw: ['#d9bd84', '#4a4250'],
    ai: ['#2f5580', '#22365c'],          // 藍
    shu: ['#c8472f', '#7c3028'],         // 朱
    lit: ['#e9dcc0', '#ffc469'],         // paper windows far away: they light at dusk
    foam: ['#f4faf8', '#7f93b8'],
    // beyond Edo: what the other time-slices are made of
    yama: ['#a3c1cf', '#2b3b60'], yamaD: ['#86a9bb', '#233254'],          // mountains, near and further
    moss: ['#aabf7e', '#31484a'], leafD: ['#7f9f66', '#233a42'], aki: ['#e2a560', '#6b4440'],
    sakura: ['#f6c3d1', '#70506e'], sakuraD: ['#eaa2b9', '#5e4060'],
    brick: ['#d3906f', '#5c3a44'], cream: ['#f5ead0', '#454564'], sand: ['#efdfba', '#4a4560'],
    gold: ['#e8c661', '#75623a'], goldD: ['#cba646', '#5f4f34'],
    glass: ['#bcdde4', '#2b4a68'], iron: ['#a1abb3', '#333c55'], copper: ['#8cbcab', '#2e5058'],
    snow: ['#f6fafc', '#55628a'], coral: ['#f3a08e', '#7c4252'], teal: ['#7cc2be', '#235059'],
    lilac: ['#c9b8e1', '#4b4470'], beni: ['#e47b64', '#86363a'],
    // lights that come on at dusk, like `lit`
    neonP: ['#f3b3cd', '#ff62b0'], neonC: ['#b2e0e3', '#4fe6ee'], neonY: ['#f3e1a4', '#ffd75e'], neonG: ['#c3e4b6', '#86f7ae']
};
/** Materials that are light itself: they turn from their day colour to a glow with the lamps, not with the ink. */
export const LIGHTS = new Set(['lit', 'neonP', 'neonC', 'neonY', 'neonG']);
const SUN = hex('#ff9a5a');
const EVE = hex('#f2b48e'), EVE_D = hex('#8f7fa0'), EVE_N = hex('#7a4458'), EVE_DN = hex('#3f2c4c'), RAIN_W = hex('#a4b8ba'), RAIN_D = hex('#71888f');
const PARSED = Object.entries(MATERIALS).map(([k, [d, n]]) => /** @type {[string, any, any]} */ ([k, hex(d), hex(n)]));

const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// While day turns to night the ink changes sides for a moment; what it is drawn on then moves
// toward its own day or night colour, whichever that ink reads on, just as far as it must.
function readable(c, ink, day, night) {
    const end = lum(ink) < 0.18 ? day : night, floor = Math.min(4.5, contrast(ink, end) * 0.98);
    if (contrast(ink, c) >= floor) return c;
    let lo = 0, hi = 1;
    for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (contrast(ink, mix(c, end, m)) >= floor) hi = m; else lo = m; }
    return mix(c, end, hi);
}

/**
 * Colours of every material under palette P. `haze` 0…1 thins them toward `air`
 * (the colour of the sky at the horizon) and lifts the ink with them.
 */
export function materialsAt(P, haze = 0, air = P.paper) {
    const out = {}, n = clamp01(P.inkT), sun = P.sunset * 0.26 * (1 - n * 0.5);
    for (const [k, day, night] of PARSED) {
        const light = LIGHTS.has(k);
        let c = light ? mix(day, night, clamp01((P.lamp - 0.15) / 0.5)) : mix(day, night, n);
        if (k === 'water' || k === 'waterD') c = mix(c, mix(k === 'water' ? EVE : EVE_D, k === 'water' ? EVE_N : EVE_DN, n), P.sunset * 0.62);
        else if (!light) c = mix(c, SUN, sun);
        if (P.wet && (k === 'water' || k === 'waterD')) c = mix(c, mix(k === 'water' ? RAIN_W : RAIN_D, night, n), 0.7 * P.wet);
        if (!light) c = readable(c, P.ink, day, night);
        out[k] = mix(c, air, light ? haze * 0.45 * n + haze * (1 - n) : haze);
    }
    out.ink = mix(P.ink, air, haze * 0.86);
    out.paper = mix(P.paper, air, haze);
    return out;
}

/** The light of the hour on the ground: how strong the shadows are and which way they fall (−1 … 1). */
export function shadowAt(tau) {
    const day = clamp01((tau - 0.25) / 0.5);
    if (tau < 0.25 || tau > 0.75) return { k: 0, dir: 0 };
    return { k: Math.min(1, Math.sin(Math.PI * day) * 2.2), dir: (0.5 - day) * -2 };
}

export function writeMaterials(node, mats, withInk = false) {
    for (const k in mats) {
        if (k === 'ink') { if (withInk) node.style.color = css(mats[k]); }
        else if (k === 'paper') { if (withInk) node.style.setProperty('--paper', css(mats[k])); }
        else node.style.setProperty('--m-' + k, css(mats[k]));
    }
}

/**
 * The sky as a print has it: a band of Prussian blue wiped away downward (一文字ぼかし) to a
 * warm horizon; under rain the colour goes out of it. Adds `mid`, and leaves paper and ink alone.
 */
export function skyGrade(P, rain = 0, mood = null) {
    const day = 1 - clamp01(P.inkT), dusk = P.sunset * day;
    let top = mix(P.top, hex('#5a9cc2'), 0.7 * day), bottom = mix(P.bottom, hex('#fbe6c6'), 0.55 * day), mid = mix(mix(top, bottom, 0.62), hex('#dbeae8'), 0.5 * day);
    // at sundown the blue holds overhead while the horizon burns
    top = mix(top, hex('#5f7fae'), 0.75 * dusk); mid = mix(mid, hex('#f3c9a6'), 0.8 * dusk); bottom = mix(bottom, hex('#ff9d63'), 0.7 * dusk);
    // a place's own air: [top, mid, bottom] by day and by night, laid over the hour's sky by its weight
    if (mood && mood.w > 0.001) {
        const n = clamp01(P.inkT), w = mood.w * (0.86 - 0.42 * P.sunset), at = i => mix(mood.day[i], mood.night[i], n);
        top = mix(top, at(0), w); mid = mix(mid, at(1), w); bottom = mix(bottom, at(2), w);
    }
    const wet = 0.78 * clamp01(rain), grey = mix(hex('#a9b4b9'), hex('#1a2136'), clamp01(P.inkT)), pale = mix(hex('#dfe0d8'), hex('#2a3250'), clamp01(P.inkT));
    top = mix(top, grey, wet); mid = mix(mid, mix(grey, pale, 0.6), wet); bottom = mix(bottom, pale, wet);
    return { ...P, top, bottom, mid, sunset: P.sunset * (1 - wet), wet: clamp01(rain) };
}
