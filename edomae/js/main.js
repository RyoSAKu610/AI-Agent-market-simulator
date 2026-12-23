// 江戸前 Edomae — 万華京ジパング seen from the side, in line art.
//
// The world is a great globe seen edge-on: the street runs over its top, every
// district stands on it as a building in street elevation, and dragging turns the
// globe so the eighteen places come over the horizon one after another. The same
// economy as the explorer (js/sim.js) runs here, read-only: residents walk, trade,
// think and travel through the 時層鳥居, and the 万世時計 drives day and night.
//
// Flags: ?debug (no rAF; window.__step(seconds)) · ?tau=0.5 (pin the palette) ·
//        ?speed=N (economy speed) · ?at=<placeId> (start facing a place) ·
//        ?rain=1|0 (weather) · ?hanabi=1 (fireworks out of season)
// Nothing is written to localStorage; the explorer's saves are never touched.

import { loadWorld } from '../../zipangu/js/data.js';
import { createEconomy } from '../../zipangu/js/sim.js';
import { el, inkDefs, f, pt, PAPER } from './lib/ink.js';
import { palette, applyPalette, rgb, nightTint, mix, toRGB } from './lib/daynight.js';
const WIN_A = toRGB('#ffd58a'), WIN_B = toRGB('#f0a24e');
import { pointerWind, clamp, lerp, smooth, seeded } from './lib/motion.js';
import { ringLayout, arcDelta, placeShortJa, placeSubJa, districtShortJa, hash01 } from './layout.js';
import { tauOf, kokuOfTau, warm, legible } from './clock.js';
import { createTown } from './town.js';
import { frameFor } from './frame.js';
import { rainAt, wetness } from './watermath.js';
import { companionOf } from './looks.js';
import { headline, pickHeadline, SHEET_TITLE } from './news.js';
import { buildDistrict, emptyLive } from './buildings.js';
import { torii as makeTorii, SP, oval } from './kit.js';
import { createSky } from './sky.js';
import { createEdoscape } from './edoscape.js';
import { createVistas } from './vistas.js';
import { createEdoStreet } from './edostreet.js';
import { materialsAt, writeMaterials, skyGrade, shadowAt } from './materials.js';
import { createLife } from './life.js';
import { createResidents } from './residents.js';

const q = new URLSearchParams(location.search);
const DEBUG = q.has('debug');
const PIN = q.has('tau') ? ((Number(q.get('tau')) % 1) + 1) % 1 : null;
const SPEED = q.has('speed') ? Math.max(0, Number(q.get('speed')) || 0) : 1;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const START_AT = q.get('at');
const HANABI = q.get('hanabi') === '1';                      // ?hanabi=1 lets the 両国 fireworks go up out of season
const RAIN = q.has('rain') ? Number(q.get('rain')) : null;     // ?rain=1 forces a shower, ?rain=0 stops them

const stage = document.getElementById('stage');
const card = document.getElementById('card');
const hud = { koku: document.getElementById('koku'), sekki: document.getElementById('sekki'), place: document.getElementById('place-name'), placeSub: document.getElementById('place-sub'), hint: document.getElementById('hint'), cap: document.getElementById('caption') };

const W = await loadWorld('../zipangu/world/');
const eco = createEconomy(W, { seed: 1 });
// the city is already busy when you arrive, and it is afternoon, so dusk comes soon
for (let i = 0; i < 600; i++) { const ta = tauOf(eco.clock); if (ta > 0.6 && ta < 0.72) break; eco.step(0.5); }

const layout = ringLayout(W);
const R = layout.R, LEN = layout.total;

// ------------------------------------------------------------------ the svg and its layers
const svg = el('svg', { role: 'img', 'aria-label': '万華京ジパングを横から見た線画の地球。江戸の町並みと住人の暮らしが、昼と夜で移ろう。 / The world of Kaleidoscope Zipangu drawn in line, seen from the side.' });
stage.appendChild(svg);
const ink = inkDefs(svg, 'e');
const defs = ink.defs;
const filterEl = defs.querySelector('filter');
filterEl.setAttribute('filterUnits', 'userSpaceOnUse');
// the wobble is the same in either colour space; sRGB spares a conversion of every pixel each frame
filterEl.setAttribute('color-interpolation-filters', 'sRGB');
const grad = (id, stops, radial = true, attrs = {}) => { const g = el(radial ? 'radialGradient' : 'linearGradient', { id, ...attrs }, defs); stops.forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g)); };
grad('e-warmglow', [[0, '#ffd58a', 0.75], [0.45, '#ffb85c', 0.28], [1, '#ffb85c', 0]]);
grad('e-coolglow', [[0, '#bff4ff', 0.8], [0.5, '#7fd8ff', 0.25], [1, '#7fd8ff', 0]]);
grad('e-blueglow', [[0, '#9fb8ff', 0.8], [1, '#5f7fff', 0]]);
grad('e-fireflyglow', [[0, '#f6ffb0', 0.9], [1, '#d8ff6a', 0]]);
grad('e-gateglow', [[0, '#fff1c9', 0.55], [0.6, '#ffd9a0', 0.18], [1, '#ffd9a0', 0]]);
grad('e-sunglow', [[0, '#ffd9a0', 0.55], [1, '#ffd9a0', 0]]);
grad('e-sunglow2', [[0, '#ffe7a8', 0.5], [1, '#ffe7a8', 0]]);
grad('e-moonglow', [[0, '#e9e4ff', 0.35], [1, '#e9e4ff', 0]]);
grad('e-spill', [[0, '#ffcf7e', 0.42], [1, '#ffcf7e', 0]], false, { x1: 0, y1: 0, x2: 0, y2: 1 });
grad('e-cateye', [[0, '#e8ff9a', 1], [1, '#c8ff6a', 0]]);
grad('e-cone', [[0, '#fff1c2', 0.5], [1, '#fff1c2', 0]], false, { x1: 0, y1: 0, x2: 0, y2: 1 });

const skyL = el('g', {}, svg);
const scene = el('g', { filter: ink.filter }, svg);
const worldG = el('g', {}, scene);
// crisp highlights (water glints, splash rims) sit above the ink-wobble filter, unblended
const glowL = el('g', { class: 'glow' }, svg);
const glowWorld = el('g', {}, glowL);
const sky = createSky(skyL, el('g', {}, skyL), defs);
const edoscape = createEdoscape(skyL, el('g', {}, glowL), defs, layout, { hanabi: HANABI });
const vistas = createVistas(skyL, el('g', {}, glowL), layout, { onToy: t => showToy(t) });
// rain: fine slanted strokes over everything (not ink-wobbled), pooled
const rainL = el('g', { class: 'rain', style: 'pointer-events:none' }, svg);
// all the drops are one path: one attribute write per frame, however hard it rains
const rainPath = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 0.45, 'stroke-linecap': 'round', opacity: 0.42 }, rainL);
const rainDrops = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), sp: 0.8 + Math.random() * 0.5 }));
const rainBuf = [];
let wetLocal = 0;

// the globe: a paper disc, the building line, the kerb, faint strata in the earth
const globe = el('g', {}, worldG);
el('circle', { r: f(R), class: 'm-road' }, globe);
el('circle', { r: f(R - 21), class: 'm-earth', stroke: 'currentColor', 'stroke-width': SP }, globe);
el('circle', { r: f(R - 24), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.55 }, globe);
el('circle', { r: f(R), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.8 }, globe);
for (const [dr, w, dash] of [[70, 0.45, '2 7'], [130, 0.4, '1 9'], [210, 0.35, '3 14']]) el('circle', { r: f(R - dr), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * w, 'stroke-dasharray': dash, opacity: 0.5 }, globe);
const ringG = el('g', {}, worldG);
const quayL = el('g', {}, ringG);
const placesL = el('g', {}, ringG);
const shadeL = el('g', {}, ringG);
// water highlights sit just above the buildings and below the people, so whoever stands in
// front of a splash hides it; puddles lie on the street under the walkers' feet
const hiRing = el('g', { class: 'hi', style: 'pointer-events:none' }, ringG);
const groundL = el('g', {}, ringG);
const walkersL = el('g', {}, ringG);
const lifeL = el('g', {}, ringG);
const frontL = el('g', {}, ringG);           // willows and boats, nearer than the street
const fxL = el('g', {}, ringG);              // townsfolk decor, money and goods in flight
const glowRing = el('g', {}, glowWorld);
const placeGlowL = el('g', {}, glowRing);
const walkerGlowL = el('g', {}, glowRing);
const street = createEdoStreet({ back: quayL, front: frontL, shadeLayer: shadeL, glow: glowRing, layout, R });

// ------------------------------------------------------------------ places and their buildings
const places = [];
const toriiByPlace = new Map();
for (const entry of layout.places) {
    const deg = (entry.s0 / R) * 57.29578;
    const pg = el('g', { transform: `rotate(${f(deg)})`, 'data-place': entry.id }, placesL);
    const pgl = el('g', { transform: `rotate(${f(deg)})` }, placeGlowL);
    const phl = el('g', { transform: `rotate(${f(deg)})` }, hiRing);
    const lg = el('g', { transform: `rotate(${f(deg)})` }, lifeL);
    const live = emptyLive();
    const rnd = seeded(Math.floor(hash01(entry.id, 'place') * 2147483646) + 1);
    const at = u => `rotate(${f((u / R) * 57.29578)}) translate(0 ${f(-R)})`;
    groundFor(pg, entry, rnd);
    const waterSpans = [], blossoms = [], fireflies = [], built = [];
    for (const d of entry.districts) {
        const u = d.s - entry.s0;
        const g = el('g', { transform: at(u), 'data-district': d.id }, pg);
        const gl = el('g', { transform: at(u) }, pgl);
        const hl = el('g', { transform: at(u) }, phl);
        built.push({ d, g });
        const nw = live.windows.length, nl = live.lanterns.length;
        const before = { waters: live.waters.length, blossoms: live.blossoms.length, fireflies: live.fireflies.length };
        const drnd = seeded(d.seed);
        // something on the street that answers a tap: v is 1 at the tap and falls to 0, n counts the taps, since is seconds after it
        const toy = (node, title, line, { fall = 0.5 } = {}) => {
            const q = { v: 0, n: 0, since: 99, fall };
            node.classList.add('toy');
            node.addEventListener('pointerup', e => { if (e.__dragged) return; q.v = 1; q.n++; q.since = 0; showToy({ id: `${d.id}/${title}`, title, line: typeof line === 'function' ? line(q.n) : line, place: entry }); });
            live.toys.push(q); return q;
        };
        const nt = live.toys.length, na = live.anims.length;
        buildDistrict(d, { g, gl, hl, rnd: drnd, pick: arr => arr[Math.floor(drnd() * arr.length)], live, W, toy });
        live.acts.push({ s: d.s, w: d.w / 2 + 30, toys: live.toys.slice(nt), fns: live.anims.slice(na) });
        for (const w of live.windows.slice(nw)) w.at = d.s;
        for (const l of live.lanterns.slice(nl)) l.at = d.s;
        // the exact extent of each piece of water, in the place's frame (koi swim and jump only there)
        for (const sf of live.waters.slice(before.waters)) waterSpans.push([u + sf.x0 + 6, u + sf.x1 - 6]);
        // building space → place space (for petals and fireflies)
        const a = u / R, c = Math.cos(a), s = Math.sin(a);
        for (const [bx, by] of live.blossoms.slice(before.blossoms)) blossoms.push([bx * c - (by - R) * s, bx * s + (by - R) * c]);
        for (const fz of live.fireflies.slice(before.fireflies)) fireflies.push({ ...fz, base: u });
    }
    groundAfter(pg, entry, live, rnd);
    const tu = entry.torii - entry.s0;
    const tg = el('g', { transform: `${at(tu)} translate(0 3)` }, pg);
    const tgl = el('g', { transform: `${at(tu)} translate(0 3)` }, pgl);
    const gate = makeTorii(tg, tgl, rnd, { colour: entry.family === 'ginga' ? '#2f5bd3' : entry.family === 'ryugu' ? '#ee6a5a' : '#b3412d' });
    toriiByPlace.set(entry.id, gate);
    const touch = (u, size, how) => {
        for (const sf of live.surfaces) {
            const off = sf.u - entry.s0;
            if (u >= off + sf.x0 && u <= off + sf.x1) { how === 'poke' ? sf.poke(u - off, size, 0.4) : sf.splash(u - off, size, 0.5); return; }
        }
    };
    const life = createLife(lg, pgl, entry, W, R, { seed: Math.floor(hash01(entry.id, 'life') * 1e6) + 1, waterSpans, blossoms, fireflies, touch });
    const tints = [...pg.querySelectorAll('[data-tint]')].map(n => [n, n.getAttribute('data-tint')]);
    places.push({ entry, g: pg, gl: pgl, hl: phl, lg, live, life, gate, tints, lastInk: -1, shown: true, pinkT: -1, built });
}

// what lies under each place, drawn once its buildings are known: a well shaft under every
// well, the bed of every river and pond, a cellar with jars under storehouses
function groundAfter(pg, entry, live, rnd) {
    if (entry.family === 'edo') return;            // Edo stands on its quay (edostreet.js), not on cut-away earth
    const ringPt = (u, r) => { const a = u / R; return [Math.sin(a) * r, -Math.cos(a) * r]; };
    const ink = [], tone = [];
    for (const s of live.wellsAbs) {
        const u = s - entry.s0, top = R - 24, bot = R - 64;
        for (const dx of [-6, 6]) ink.push(`M${pt(ringPt(u + dx, top))} L${pt(ringPt(u + dx, bot))}`);
        for (let r = top - 5; r > bot; r -= 5) ink.push(`M${pt(ringPt(u - 6, r))} L${pt(ringPt(u - 2, r))} M${pt(ringPt(u + 1, r - 2.5))} L${pt(ringPt(u + 6, r - 2.5))}`);
        tone.push(`M${pt(ringPt(u - 6, bot + 6))} L${pt(ringPt(u + 6, bot + 6))} L${pt(ringPt(u + 6, bot))} L${pt(ringPt(u - 6, bot))}Z`);
        ink.push(`M${pt(ringPt(u - 4, bot + 4))} q3 -1 6 0`);
    }
    for (const sf of live.surfaces) {
        const off = sf.u - entry.s0, a = off + sf.x0, b = off + sf.x1;
        // the river bed: a scooped line under the street with pebbles along it
        const pts = []; for (let u = a; u <= b; u += 4) { const k = (u - a) / Math.max(1, b - a); pts.push(pt(ringPt(u, R - 26 - 10 * Math.sin(Math.PI * k)))); }
        ink.push('M' + pts.join('L'));
        for (let i = 0; i < (b - a) / 7; i++) { const u = a + rnd() * (b - a), k = (u - a) / Math.max(1, b - a), [x, y] = ringPt(u, R - 27 - 10 * Math.sin(Math.PI * k) + rnd() * 3); ink.push(oval(x, y, 1.6 + rnd() * 1.4, 1 + rnd())); }
    }
    for (const d of entry.districts) {
        if (!/蔵|宝庫|倉/.test((d.district.landmarks || []).map(l => l.name_ja).join(' ') + d.district.name_ja)) continue;
        const u0 = d.x0 - entry.s0 + d.w * 0.55, u1 = u0 + 26, top = R - 25, bot = R - 50;
        ink.push(`M${pt(ringPt(u0, top))} L${pt(ringPt(u0, bot))} L${pt(ringPt(u1, bot))} L${pt(ringPt(u1, top))}`);
        for (let i = 0; i < 3; i++) { const [x, y] = ringPt(u0 + 5 + i * 8, bot + 1); ink.push(`M${f(x - 2.6)} ${f(y)} Q${f(x - 3.6)} ${f(y - 5)} ${f(x - 1.6)} ${f(y - 8)} L${f(x + 1.6)} ${f(y - 8)} Q${f(x + 3.6)} ${f(y - 5)} ${f(x + 2.6)} ${f(y)}Z`); }
    }
    if (tone.length) el('path', { d: tone.join(' '), fill: '#8fa9b0', stroke: 'none', 'data-tint': '#8fa9b0', opacity: 0.8 }, pg);
    if (ink.length) el('path', { d: ink.join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.55, opacity: 0.7, 'stroke-linecap': 'round' }, pg);
}

// street paving and a little of each place's ground, so the globe visibly turns
function groundFor(pg, entry, rnd) {
    if (entry.family === 'edo') return [];
    const ticks = [], under = [];
    const span = entry.s1 - entry.s0;
    const ringPt = (u, r) => { const a = u / R; return [Math.sin(a) * r, -Math.cos(a) * r]; };
    const step = entry.family === 'ginga' ? 7 : entry.family === 'meiji' || entry.family === 'reiwa' ? 11 : 17;
    for (let u = 4; u < span; u += step + rnd(-1, 1)) {
        const a = ringPt(u, R - 20.6), b = ringPt(u - 0.6, R - 23.4);
        ticks.push(`M${pt(a)} L${pt(b)}`);
    }
    if (entry.family === 'ginga') {
        for (const r of [R - 12, R - 15]) { const a = ringPt(0, r), b = ringPt(span / 2, r), c = ringPt(span, r); under.push(`M${pt(a)} A${f(r)} ${f(r)} 0 0 1 ${pt(c)}`); }
    }
    for (let i = 0; i < Math.round(span / 40); i++) {
        const u = rnd(10, span - 10), r = R - rnd(34, 230), [x, y] = ringPt(u, r), w = rnd(2, 6);
        under.push(i % 3 ? oval(x, y, w, w * 0.6) : `M${f(x - w)} ${f(y)} q${f(w)} ${f(-w * 0.6)} ${f(w * 2)} 0`);
    }
    // the earth in cut-away: wavy strata that follow the globe, broken now and then
    const strata = [];
    for (const [r0, amp, gapP] of [[R - 38, 1.6, 0.18], [R - 62, 2.4, 0.12], [R - 96, 3, 0.2], [R - 140, 3.4, 0.16], [R - 196, 4, 0.22]]) {
        let u = rnd(0, 20), first = true;
        while (u < span) {
            const len = rnd(60, 180), d = [];
            for (let v = u; v < Math.min(span, u + len); v += 8) d.push(`${d.length ? 'L' : 'M'}${pt(ringPt(v, r0 + Math.sin(v * 0.05 + r0) * amp + rnd(-0.6, 0.6)))}`);
            if (d.length > 1) strata.push(d.join(' '));
            u += len + (rnd() < gapP ? rnd(30, 80) : rnd(6, 14));
            first = false;
        }
    }
    // under each district: stone footings beneath buildings, roots beneath trees and fields
    const foot = [], roots = [];
    const rooted = ['jomon', 'tono', 'sakura', 'heian', 'yume', 'ihatov', 'tsuki', 'hiraizumi'].includes(entry.family);
    for (const d of entry.districts) {
        const u0 = d.x0 - entry.s0, u1 = d.x1 - entry.s0;
        if (rooted) for (let k = 0; k < 3; k++) {
            const u = lerp(u0 + 20, u1 - 20, rnd()), dep = rnd(30, 70);
            let [x, y] = ringPt(u, R - 22); const path = [`M${pt([x, y])}`];
            let uu = u; for (let i = 1; i <= 5; i++) { uu += rnd(-6, 6); path.push(`L${pt(ringPt(uu, R - 22 - dep * i / 5))}`); }
            roots.push(path.join(' '));
            const [bx, by] = ringPt(uu, R - 22 - dep * 0.6); roots.push(`M${f(bx)} ${f(by)} q${f(rnd(-8, 8))} ${f(rnd(4, 10))} ${f(rnd(-12, 12))} ${f(rnd(10, 18))}`);
        } else for (let u = u0 + 8; u < u1 - 8; u += rnd(9, 14)) {
            const a = ringPt(u, R - 25), b = ringPt(u + 8, R - 25), c = ringPt(u + 8, R - 31), e = ringPt(u, R - 31);
            foot.push(`M${pt(a)} L${pt(b)} L${pt(c)} L${pt(e)}Z`);
        }
    }
    if (entry.family === 'jomon') for (let i = 0; i < 6; i++) {
        // pottery shards in the soil, cord-marked
        const [x, y] = ringPt(rnd(20, span - 20), R - rnd(60, 160));
        under.push(`M${f(x - 5)} ${f(y)} L${f(x - 3)} ${f(y - 4)} L${f(x + 4)} ${f(y - 3)} L${f(x + 5)} ${f(y + 1)}Z M${f(x - 3)} ${f(y - 2)} l2 1 l2 -1 l2 1`);
    }
    const p1 = el('path', { d: ticks.join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.5 }, pg);
    const p2 = el('path', { d: under.join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.5, opacity: 0.6 }, pg);
    el('path', { d: strata.join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.5, opacity: 0.42, 'stroke-linecap': 'round' }, pg);
    if (foot.length) el('path', { d: foot.join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.5, opacity: 0.55 }, pg);
    if (roots.length) el('path', { d: roots.join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.6, opacity: 0.5, 'stroke-linecap': 'round' }, pg);
    return [p1, p2];
}

// ------------------------------------------------------------------ the economy's feed (what the 瓦版 print)
const feed = [];
eco.on('*', m => { if (m && m.message) { feed.push(m); if (feed.length > 80) feed.splice(0, 40); } });
const districtsOfPlace = new Map(layout.places.map(p => [p.id, new Set(p.districts.map(d => d.id))]));

// ------------------------------------------------------------------ townsfolk, animals, money
const town = createTown({
    layer: walkersL, glowLayer: walkerGlowL, fxLayer: fxL, hiLayer: el('g', {}, hiRing), groundLayer: groundL, layout, W,
    onReaderTap: p => showReader(p),
    onFolkTap: () => {}
});

// ------------------------------------------------------------------ residents
let selected = null;
const residents = createResidents({
    layer: walkersL, glowLayer: walkerGlowL, layout, W, eco, toriiOf: id => toriiByPlace.get(id),
    onTap: r => { residents.greet(r); showResident(r); },
    onTrade: (r, m) => town.residentTrade(r, m, W.byId.good.get(m.good)),
    weather: town.weather,
    onStep: (r, pose) => town.footfall(r, pose, (layout.byDistrict.get(r.district) || {}).place)
});
// companions that walk with some residents (a dog, or a fox at the heel)
for (const r of residents.list) {
    const c = companionOf(r.def);
    if (c && (c.kind === 'dog' || c.kind === 'fox')) town.dogs.push(town.makeDog(r, c.colour, c.kind === 'fox'));
    if (c && (c.kind === 'bird' || c.kind === 'butterfly')) town.addCompanion(r, c);
}
eco.on('depart', m => residents.depart(m));
eco.on('arrive', m => residents.arrive(m));
eco.on('trade', m => residents.trade(m));
// tapping water drops a pebble: it splashes where you touched it
for (const pl of places) for (const sf of pl.live.surfaces) sf.hit.addEventListener('pointerup', e => {
    if (e.__dragged) return;
    const m = sf.hit.getScreenCTM(); if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    sf.splash(q.x, 1, clamp((q.y - sf.yTop) / Math.max(1, sf.yBot - sf.yTop), 0.1, 0.95));
});
for (const p of places) for (const c of p.life.critters) c.g.addEventListener('pointerup', e => { if (!e.__dragged) showCreature(c.c); });

for (const pl of places) {
    const T = town.places.get(pl.entry.id);
    for (const pd of T.puddles) {
        const d = pl.entry.districts.find(d => pd.s >= d.x0 - 20 && pd.s <= d.x1 + 20);
        if (!d) continue;
        pd.sf.setLights(() => pl.live.windows.filter(w => w.cx !== undefined && Math.abs(d.s + w.cx - pd.s) < 40).slice(0, 3).map(w => ({ x: d.s + w.cx - pd.s, get lit() { return w.lit; } })));
    }
}

// what a reader is reading: the newest newsworthy line about their place
function refreshHeadline(p) {
    const m = pickHeadline(feed, districtsOfPlace.get(p.pe.id));
    p.headline = m; p.fig.setHeadline(m ? headline(m, 40) : '');
    return m;
}

// ------------------------------------------------------------------ view: rotation, drag, inertia
const startPlace = layout.byPlace.get(START_AT) || layout.byPlace.get('edo_sangaku');
let view = START_AT && layout.byPlace.get(START_AT) ? startPlace.mid : (startPlace.s1 - 60);
let vel = 0, VW = 960, VH = 540, GY = 400, ppu = 1, half = 600, skyTop = 40, framedOnce = false;
const drag = { id: null, x: 0, lastX: 0, lastT: 0, moved: false, v: 0 };
const wind = pointerWind(svg, 0.25);

function resize() {
    const r = stage.getBoundingClientRect();
    // the HUD band at the top of the card is reserved: no sun, moon or train goes under it
    const hb = document.querySelector('.hud-clock').getBoundingClientRect();
    const fr = frameFor(r.width, r.height, { hudPx: Math.max(40, hb.bottom - r.top + 4) });
    ({ ppu, VW, VH, GY } = fr);
    skyTop = fr.skyTop;
    card.classList.toggle('portrait', fr.portrait);
    // a narrow phone frame starts on a building front rather than on open street
    if (fr.portrait && !framedOnce && !(START_AT && layout.byPlace.get(START_AT) && false)) { framedOnce = true; const pe = layout.places.find(p => view >= p.s0 && view < p.s1) || startPlace; const d = pe.districts.reduce((a, b) => Math.abs(arcDelta(view, b.s, LEN)) < Math.abs(arcDelta(view, a.s, LEN)) ? b : a); view = d.s; }
    svg.setAttribute('viewBox', `0 0 ${f(VW)} ${f(VH)}`);
    worldG.setAttribute('transform', `translate(${f(VW / 2)} ${f(GY + R)})`);
    glowWorld.setAttribute('transform', `translate(${f(VW / 2)} ${f(GY + R)})`);
    // the wobble only where there is ink to wobble: from above the tallest roofs down (not the empty sky)
    const fy0 = Math.max(0, GY - 330), fy1 = VH;
    for (const [k, v] of [['x', 0], ['y', fy0], ['width', VW], ['height', fy1 - fy0]]) filterEl.setAttribute(k, f(v));
    sky.resize(VW, VH, GY, skyTop);
    edoscape.resize(VW, VH, GY);
    vistas.resize(VW, GY, skyTop);
    if (street && !street.ready) {
        street.ready = true;
        const edo = places.filter(p => p.entry.family === 'edo');
        street.reflect(edo.flatMap(p => p.built));
        const lamps = edo.flatMap(p => [...p.live.windows.filter(w => w.cx !== undefined && w.cy > -100 && w.n.getAttribute('d')).map(w => ({ s: w.at + w.cx, w: 4.4, red: false, get lit() { return w.lit; } })), ...p.live.lanterns.map(l => ({ s: l.at + l.x, w: 2.6, red: true, get lit() { return l.litV; } }))]);
        street.setLamps(() => lamps);
    }
    half = Math.asin(Math.min(1, (VW / 2 + 90) / R)) * R + 60;
    render();
}

svg.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    drag.id = e.pointerId; drag.x = drag.lastX = e.clientX; drag.lastT = performance.now(); drag.moved = false; drag.v = 0; vel = 0;
});
svg.addEventListener('pointermove', e => {
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.lastX, now = performance.now();
    if (!drag.moved && Math.abs(e.clientX - drag.x) > 6) { drag.moved = true; svg.setPointerCapture(e.pointerId); card.classList.add('dragging'); hint(false); }
    if (drag.moved) {
        const du = dx / ppu;
        view -= du;
        drag.v = lerp(drag.v, -du / Math.max(0.008, (now - drag.lastT) / 1000), 0.4);
        render();
    }
    drag.lastX = e.clientX; drag.lastT = now;
});
// a capturing listener marks a drag's pointerup so taps on residents and signboards ignore it
svg.addEventListener('pointerup', e => { if (drag.id === e.pointerId && drag.moved) e.__dragged = true; }, true);
const endDrag = e => {
    if (drag.id !== e.pointerId) return;
    if (drag.moved) { vel = reduce ? 0 : clamp(drag.v, -2400, 2400); drag.wasDrag = true; setTimeout(() => { drag.wasDrag = false; }, 0); }
    else if (!e.target.closest || !e.target.closest('.resident, .critter, .sign, .animal, .flock, .water-hit, .toy')) hideCaption();
    drag.id = null; card.classList.remove('dragging');
};
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);
svg.addEventListener('click', e => { if (drag.wasDrag) { e.preventDefault(); e.stopPropagation(); } }, true);
svg.addEventListener('wheel', e => {
    e.preventDefault();
    view += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / ppu * 0.8;
    hint(false); render();
}, { passive: false });
card.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const k = e.key === 'ArrowLeft' ? -1 : 1;
        if (reduce) { view += k * VW * 0.3; render(); } else vel = k * Math.max(Math.abs(vel), 520) * (Math.sign(vel) === k ? 1.15 : 1);
        hint(false);
    }
});

// ------------------------------------------------------------------ captions inside the card
function showResident(r) {
    selected = r;
    const a = r.a, d = W.byId.district.get(a.at || r.district || a.home);
    const pl = d ? W.byId.place.get(d.home) : null;
    const where = a.at ? `${districtShortJa(d)}・${placeShortJa(pl)}` : a.target ? `${districtShortJa(W.byId.district.get(a.target))}へ移動中` : '';
    fillCaption(r.def.name || r.def.name_ja, a.activity || '', where, `../zipangu/#/agent/${r.id}`, '住人のページへ →');
}
function showReader(p) {
    selected = null;
    const m = refreshHeadline(p);
    p.showT = 4.5;
    const kind = SHEET_TITLE[p.look.sheet] || '瓦版';
    fillCaption(`${kind}：${m ? headline(m, 60) : 'きょうの刷りはまだ'}`, m ? `${m.label || ''}の刷り` : '', placeShortJa(p.pe.place), m && m.agent ? `../zipangu/#/agent/${m.agent}` : null, '記事の住人へ →');
}
// something out in the scenery answered a tap: what it is, what it did, how many have been found so far
const found = new Set();
function showToy(t) {
    selected = null;
    found.add(t.id);
    fillCaption(t.title, t.line, `${placeShortJa(t.place.place)}　みつけたもの ${found.size}`, null);
}
function showCreature(c) {
    selected = null;
    const homes = (c.home || []).map(id => districtShortJa(W.byId.district.get(id))).filter(Boolean).slice(0, 2).join('・');
    fillCaption((c.name_ja || '').replace(/（[^）]*）/g, ''), c.name_en || '', homes, `../zipangu/#/creature/${c.id}`, '図鑑で見る →');
}
function fillCaption(title, line, where, href, label) {
    const cap = hud.cap;
    cap.querySelector('b').textContent = title;
    cap.querySelector('.cap-line').textContent = line;
    cap.querySelector('.cap-where').textContent = where;
    const a = cap.querySelector('a'); if (href) { a.href = href; a.textContent = label; a.hidden = false; } else a.hidden = true;
    cap.hidden = false;
}
function hideCaption() { hud.cap.hidden = true; selected = null; }
hud.cap.querySelector('button').addEventListener('click', hideCaption);

let hintOn = true;
function hint(on) { if (hintOn && !on) { hintOn = false; hud.hint.classList.add('gone'); } }
setTimeout(() => hint(false), 10000);
for (const ev of ['pointerdown', 'keydown', 'wheel']) card.addEventListener(ev, () => hint(false), { passive: true });

// ------------------------------------------------------------------ the frame
let T = 0, P = skyGrade(legible(warm(palette(PIN ?? tauOf(eco.clock))))), tau = 0, lastMat = '';
const visiblePlaces = new Set();
let headlineT = 0;
const sinceDuskOf = x => (x - 0.75 + 1) % 1;
let lastLabel = '', lastPlace = '';

function drawRain(rain, dt) {
    const n = Math.round(rain * rainDrops.length);
    const slant = 0.18 + wind.value * 0.12;
    rainBuf.length = 0;
    for (let i = 0; i < n; i++) {
        const r = rainDrops[i];
        r.y += dt * r.sp * 1.6; r.x += dt * r.sp * 1.6 * slant * (VH / VW);
        if (r.y > 1) { r.y -= 1.1; r.x = Math.random(); }
        if (r.x > 1) r.x -= 1; if (r.x < 0) r.x += 1;
        const len = 9 + 5 * r.sp;
        rainBuf.push(`M${f(r.x * VW)} ${f(r.y * VH)} l${f(-len * slant)} ${f(-len)}`);
    }
    if (n || rainPath.getAttribute('d')) rainPath.setAttribute('d', rainBuf.join(''));
}

const toyEnv = { t: 0, dt: 0, wind: 0, night: 0, lamp: 0 };
function drawPlace(pl, t, dt) {
    const L = pl.live;
    if (Math.abs(P.inkT - pl.lastInk) > 0.01) { pl.lastInk = P.inkT; for (const [n, c] of pl.tints) n.setAttribute('fill', nightTint(c, P)); }
    const sd = sinceDuskOf(tau);
    const ginga = pl.entry.family === 'ginga';
    for (const w of L.windows) {
        let lit = smooth(w.thr, w.thr + 0.25, P.lamp);
        if (w.lateOff < 9 && sd > w.lateOff - 0.75 && sd < 0.5) lit = 0;
        if (ginga) lit = Math.max(lit, P.night * 0.9);
        if (Math.abs(lit - w.lit) > 0.002) {
            w.lit = lerp(w.lit, lit, DEBUG || reduce ? 1 : 0.08);
            w.n.style.fill = rgb(mix(P.paper, mix(WIN_A, WIN_B, w.warmth), w.lit * 0.92));
            w.glow.setAttribute('opacity', f(w.lit * 0.8));
            if (w.sil) w.sil.setAttribute('opacity', f(w.lit * 0.62));
            if (w.spill) w.spill.setAttribute('opacity', f(w.lit * 0.9));
        }
    }
    const dusk = smooth(0.25, 0.4, P.lamp) * (1 - smooth(0.62, 0.78, P.lamp));
    for (const w of L.windows) if (w.wave) {
        const o = w.lit * dusk;
        w.wave.setAttribute('opacity', f(o * 0.62)); w.sil.setAttribute('opacity', f(Math.max(o, 0) * 0.62 + (1 - dusk) * 0));
        if (o > 0.01) { const [x, y, k] = w.waveAt, a = -0.9 + Math.sin(t * 5) * 0.35; w.wave.setAttribute('d', `M${f(x)} ${f(y)} Q${f(x + 5 * k)} ${f(y - 4 * k)} ${f(x + 6 * k + Math.cos(a) * 3 * k)} ${f(y - 10 * k + Math.sin(a) * 3 * k)}`); }
    }
    for (const n of L.norens) n.draw(t, dt, wind.value, tau, P);
    for (const l of L.lanterns) l.draw(t, dt, wind.value, P);
    for (const l of L.lamps) l.draw(t, dt, wind.value, P, ginga ? 0.3 + 0.7 * Math.max(P.night, smooth(0.3, 0.6, P.lamp)) : 1);
    for (const s of L.smokes) s.draw(t, dt, wind.value, P, 1);
    for (const wl of L.waterlife) wl.update(t, dt, P, wind.value);
    for (const tr of L.trains) tr.draw(t, dt, wind.value, P);
    for (const w of L.waters) {
        if (town.weather.rain > 0 && Math.random() < town.weather.rain * (w.x1 - w.x0) / 6 * dt) w.rain(w.x0 + Math.random() * (w.x1 - w.x0), 0.1 + Math.random() * 0.85);
        w.draw(t, dt, wind.value, P);
    }
    for (const b of L.banners) b.draw(t, dt, wind.value);
    for (const d of L.dials) d.draw(clockNow());
    for (const s of L.sitters) s.draw(t, dt, P);
    for (const s of L.swing) { const p = s.p; p.v += (-p.a * s.k + wind.value * 0.7 + Math.sin(t * 1.1 + p.ph) * 0.15 - p.v * 1.4) * dt; p.a += p.v * dt; s.grp.setAttribute('transform', `translate(${f(s.x)} ${f(s.y)}) rotate(${f(-p.a * 57.3)})`); }
    for (const j of L.jars) { const o = (0.3 + 0.7 * smooth(0.2, 0.5, P.lamp)) * (0.8 + 0.2 * Math.sin(t * 9 + j.ph) * Math.sin(t * 3.7 + j.ph)); j.glow.setAttribute('opacity', f(o)); j.n.setAttribute('fill', rgb(P.paper.map((v, i) => lerp(v, [191, 244, 255][i], o * 0.7)))); }
    for (const m of L.mirrors) m.glow.setAttribute('opacity', f((1 - P.lamp) * 0.45 + P.sunset * 0.4));
    for (const p of L.pendulums) { const a = Math.sin(t * Math.PI) * 0.22; const x = p.x + Math.sin(a) * p.len, y = p.y + Math.cos(a) * p.len; p.pend.setAttribute('d', `M${f(p.x)} ${f(p.y)} L${f(x)} ${f(y)}`); p.bob.setAttribute('d', oval(x, y, p.w, p.w)); }
    for (const s of L.spinners) { s.a += (s.speed || 2.2) * (1 + Math.abs(wind.value)) * dt; s.g.setAttribute('transform', `translate(${f(s.x)} ${f(s.y)}) rotate(${f(s.a * 57.3)})`); }
    for (const s of L.signals) { const o = 0.2 + 0.8 * Math.max(P.night, smooth(0.3, 0.6, P.lamp)); s.glow.setAttribute('opacity', f(o)); }
    for (const n of L.neon) n.n.setAttribute('opacity', f(0.55 + 0.45 * smooth(0.2, 0.5, P.lamp) * (Math.sin(t * 13 + n.ph) > -0.95 ? 1 : 0.3)));
    Object.assign(toyEnv, { t, dt, wind: wind.value, night: P.night, lamp: P.lamp });
    for (const a of L.acts) {
        if (Math.abs(arcDelta(view, a.s, LEN)) > half + a.w) continue;
        for (const q of a.toys) { q.since += dt; if (q.v > 0) q.v = Math.max(0, q.v - dt * q.fall); }
        for (const fn of a.fns) fn(toyEnv);
    }
    pl.gate.draw(t, dt, P);
    pl.life.draw(t, dt, wind.value, P);
}

const clockNow = () => (PIN === null ? eco.clock : { koku: kokuIndex(PIN), phase: 0 });
function kokuIndex(x) { return x >= 0.25 && x < 0.75 ? Math.min(5, Math.floor((x - 0.25) / 0.5 * 6)) : 6 + Math.min(5, Math.floor(((x - 0.75 + 1) % 1) / 0.5 * 6)); }

function frame(t, dt, stepSim = true) {
    T = t;
    if (stepSim && SPEED > 0 && !reduce) eco.step(dt * SPEED);
    if (!drag.moved && Math.abs(vel) > 1) { view += vel * dt; vel *= Math.exp(-2.6 * dt); if (Math.abs(vel) < 4) vel = 0; }
    view = ((view % LEN) + LEN) % LEN;
    tau = PIN ?? tauOf(eco.clock);
    const inEdo = edoscape.presence(view), mood = vistas.look(view, inEdo);
    P = skyGrade(legible(warm(palette(tau))), town.weather.rain || 0, mood);
    applyPalette(svg, P);
    const mk = [...P.paper, ...P.ink, P.sunset * 100, P.lamp * 100, (town.weather.rain || 0) * 50].map(v => Math.round(v)).join();
    if (mk !== lastMat) { lastMat = mk; writeMaterials(svg, materialsAt(P)); svg.style.setProperty('--sun', f(shadowAt(tau).k * (1 - P.inkT) * (1 - clamp((town.weather.rain || 0) * 2, 0, 1)))); }
    card.style.setProperty('--ink', rgb(P.ink));
    card.style.setProperty('--paper', rgb(P.paper));
    wind.step(t);
    const deg = -(view / R) * 57.29578;
    ringG.setAttribute('transform', `rotate(${f(deg)})`);
    glowRing.setAttribute('transform', `rotate(${f(deg)})`);
    // weather from the world's calendar (or the ?rain flag)
    const T0 = eco.time, sk0 = eco.clock.sekkiIndex, d0 = Math.floor(T0);
    const sekkiOf = d => ((sk0 + (d - d0)) % 24 + 24) % 24;
    const rain = RAIN === null ? rainAt(T0, sekkiOf, 1) : clamp(RAIN, 0, 1);
    wetLocal = RAIN === null ? wetness(T0, sekkiOf, 1) : clamp(wetLocal + (rain > 0 ? dt * 0.25 : -dt * 0.02), 0, 1);
    town.weather.rain = rain; town.weather.wet = wetLocal;
    drawRain(rain, dt);
    sky.draw(tau, t, dt, P, wind.value, P.night, view, { rain, far: 1 - Math.min(1, inEdo + mood.sum), kites: inEdo, sea: mood.sea, noSun: mood.noSun, noCloud: mood.noCloud });
    vistas.draw(tau, t, dt, P, view, { rain, wind: wind.value });
    // 川開き: the season of the 両国 fireworks, 小満 to 処暑
    edoscape.draw(tau, t, dt, P, view, { rain, summer: sk0 >= 7 && sk0 <= 13, wind: wind.value });
    street.update(t, dt, P, wind.value, view, half, tau, edoscape.flashLit, rain);
    let best = null, bestD = Infinity;
    visiblePlaces.clear();
    for (const pl of places) {
        const e = pl.entry;
        const d0 = arcDelta(view, e.s0, LEN), d1 = arcDelta(view, e.s1, LEN);
        const vis = !(d0 > half || d1 < -half) || (d0 > d1);
        const show = vis && Math.min(Math.abs(d0), Math.abs(d1), Math.abs(arcDelta(view, e.mid, LEN))) < (e.s1 - e.s0) + half;
        if (pl.shown !== show) { pl.shown = show; const v = show ? '' : 'none'; pl.g.style.display = v; pl.gl.style.display = v; pl.hl.style.display = v; pl.lg.style.display = v; }
        if (show) { drawPlace(pl, t, dt); visiblePlaces.add(e.id); }
        const dm = Math.abs(arcDelta(view, e.mid, LEN));
        if (dm < bestD) { bestD = dm; best = pl; }
    }
    residents.update(t, dt, P, wind.value, { s: view, half });
    town.update(t, dt, P, wind.value, { s: view, half }, visiblePlaces, placeId => {
        const out = [];
        for (const r of residents.list) if (r.visible && r.go > 0.3 && (layout.byDistrict.get(r.district) || {}).place === placeId) out.push(r.s);
        return out;
    });
    // readers in view turn to the newest lines now and then
    headlineT -= dt;
    if (headlineT < 0) { headlineT = 12; for (const id of visiblePlaces) for (const p of town.places.get(id).readers) if (!(p.showT > 0)) refreshHeadline(p); }
    // the name of the place at the top, in faint ink
    if (best) {
        const span = (best.entry.s1 - best.entry.s0) / 2;
        const o = clamp(1 - bestD / span, 0, 1);
        if (lastPlace !== best.entry.id) { lastPlace = best.entry.id; hud.place.textContent = placeShortJa(best.entry.place); hud.placeSub.textContent = [placeSubJa(best.entry.place), (best.entry.place.name_en || '').split(' — ')[0]].filter(Boolean).join(' · '); }
        hud.place.style.opacity = f(0.45 + 0.4 * o);
    }
    const label = PIN === null ? eco.clock.label : kokuOfTau(PIN);
    const sk = `${eco.clock.sekki || ''}`;
    if (label + sk !== lastLabel) { lastLabel = label + sk; hud.koku.textContent = label; hud.sekki.textContent = sk; }
    if (selected && selected.visible === false && selected.mode === 'gone') { /* caption stays; the resident is travelling */ }
}

let fps = { n: 0, since: performance.now(), value: 0 };
function render() { if (reduce || DEBUG) frame(T, 0, false); }

const api = {
    town, feed,
    W, eco, layout, residents, places, sky,
    get view() { return view; }, set view(v) { view = v; render(); },
    get tau() { return tau; },
    get fps() { return fps.value; },
    face(id) { const p = layout.byPlace.get(id); if (p) { view = p.mid; vel = 0; render(); } return view; },
    walkTo(id) { return residents.byId.get(id); },
    resize
};
window.__edomae = api;

resize();
new ResizeObserver(() => resize()).observe(stage);

if (DEBUG) {
    let t = 0;
    frame(t, 1 / 60);
    window.__step = (s = 1) => { for (let i = 0, n = Math.round(s * 60); i < n; i++) frame((t += 1 / 60), 1 / 60); return t; };
} else if (reduce) {
    frame(0, 1 / 60, false);
} else {
    let prev = performance.now();
    const tick = now => {
        const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
        fps.n++;
        if (now - fps.since > 1000) { fps.value = fps.n * 1000 / (now - fps.since); fps.n = 0; fps.since = now; }
        if (!document.hidden) frame(now / 1000, dt);
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}
document.documentElement.classList.add('ready');
