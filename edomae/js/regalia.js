// 江戸前 Edomae — what makes each of the thirty-two residents themselves: the things they carry
// and wear beyond a plain figure, and the one thing they do with their hands.
//
// REGALIA[id] = { sign(T, t) → pose, dress(k) → update(c) }
//   sign   the signature gesture, T seconds in: near/far hand targets (figure space, IK solves the
//          arm), lean in degrees, hop and rock for the whole body. The feet stay where they are.
//   dress  draws into the slots of k once and returns a function that only rewrites attributes.
//   slots  k.ground (behind everything, does not bow), k.back (behind the body, bows with it),
//          k.front (over the garment), k.head (scales with the head), k.hand (origin at the near
//          hand), k.over (in front of everything, does not bow).
// c = { t, dt, T, sig, nh, fh, wind, go, phase, hy, lamp, P }. sig is 0…1, the gesture's envelope.

import { el, f, pt, PEN, PAPER } from './lib/ink.js';
import { clamp, lerp } from './lib/motion.js';

const TAU = Math.PI * 2;
const oval = (x, y, rx, ry = rx) => `M${f(x - rx)} ${f(y)} a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0 a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;
const rect = (x0, y0, x1, y1) => `M${f(x0)} ${f(y0)} L${f(x1)} ${f(y0)} L${f(x1)} ${f(y1)} L${f(x0)} ${f(y1)}Z`;
const poly = (n, fn) => 'M' + Array.from({ length: n }, (_, i) => fn(i)).map(pt).join('L') + 'Z';
const star = (r, k = 0.42, n = 5) => poly(n * 2, i => { const a = i / (n * 2) * TAU - Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const spark = r => star(r, 0.26, 4);
const cog = (r, n) => poly(n * 4, i => { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * 0.78; return [Math.cos(a) * q, Math.sin(a) * q]; });
const bolt = 'M-1 -7 L4 -7 L1 -1.6 L4.6 -1.6 L-2.4 7 L-0.4 0.6 L-3.8 0.6Z';
const note = 'M-1.6 4 a2.6 2 0 1 1 -1.2 -1.7 L-2.8 -7 L3.8 -8.6 L3.8 -5.6 L-1.4 -4.2Z';
const flake = r => [0, 1, 2].map(i => { const a = i * Math.PI / 3, x = Math.cos(a) * r, y = Math.sin(a) * r; return `M${f(-x)} ${f(-y)} L${f(x)} ${f(y)}`; }).join(' ') + ` M${f(-r * 0.5)} ${f(-r * 0.3)} l${f(r * 0.3)} ${f(r * 0.3)} l${f(-r * 0.3)} ${f(r * 0.3)}`;
const beat = (T, hz) => Math.max(0, Math.sin(T * TAU * hz));
const wob = (T, hz) => Math.sin(T * TAU * hz);
const at = (n, x, y, s = 1, r = 0) => n.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s)})`);
const vis = (n, o) => n.setAttribute('opacity', f(clamp(o, 0, 1)));

/** the tools dress() draws with; `tints` collects flat colours for the night palette */
export function slotsFor({ ground, back, front, head, hand, over, glow, tints }) {
    const k = {
        ground, back, front, head, hand, over,
        group: g => el('g', {}, g),
        fill(g, d, colour, w = PEN * 0.75) { const n = el('path', { d, fill: colour, stroke: 'currentColor', 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g); if (!w) n.setAttribute('stroke', 'none'); tints.push([n, colour]); return n; },
        lit(g, d, colour, w = PEN * 0.6) { return el('path', { d, fill: colour, stroke: w ? 'currentColor' : 'none', 'stroke-width': w || 0, 'stroke-linejoin': 'round' }, g); },
        line(g, d, w = PEN * 0.7, colour = 'currentColor') { return el('path', { d, fill: 'none', stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); },
        lamp(r, cool = false) { const n = el('circle', { r, fill: `url(#${cool ? 'e-coolglow' : 'e-warmglow'})`, opacity: 0 }, glow); return (p, o) => { n.setAttribute('cx', f(p[0])); n.setAttribute('cy', f(p[1])); vis(n, o); }; },
        /** n small things that fly while the gesture lasts: step(i, u) → [x, y, scale, turn]; u runs 0…1 */
        flock(g, n, d, colours, { w = PEN * 0.45, rate = 1.1, line = false } = {}) {
            const nodes = Array.from({ length: n }, (_, i) => { const c = colours[i % colours.length], q = typeof d === 'function' ? d(i) : d; return line ? k.line(g, q, w, c) : k.lit(g, q, c, w); });
            return (c, step) => nodes.forEach((q, i) => { const u = (c.T * rate + i / n) % 1; if (c.sig < 0.02) { vis(q, 0); return; } const [x, y, s = 1, r = 0] = step(i, u); at(q, x, y, s, r); vis(q, c.sig * Math.min(1, u * 5) * Math.min(1, (1 - u) * 3)); });
        }
    };
    return k;
}

const both = (x, y, x2, y2) => ({ near: [x, y], far: [x2 ?? x - 5, y2 ?? y + 2] });

export const REGALIA = {
    // ---------------------------------------------------------------- 縄文・平安・平泉
    dogu: {
        sign: T => ({ ...both(60, 50 + wob(T, 1) * 5, 22, 52 - wob(T, 1) * 5), rock: wob(T, 0.5) * 8 }),
        dress(k) {
            const g = k.head, hd = k.fill(g, 'M30 37 Q27 24 34 19 L36 13 L39.4 17 L42 11 L45 17 L49 13.4 L50 20 Q56 26 52.6 37 Q41 43 30 37Z', '#bb6a4c', PEN);
            k.line(g, 'M34 21 Q42 17 50 21.4 M32 36 Q42 40.4 51.4 36', PEN * 0.55);
            const eyes = k.lit(g, `${oval(36.2, 28.6, 5.4, 4.2)} ${oval(47.8, 28.6, 5.4, 4.2)}`, '#f3ead6', PEN * 0.8), slit = k.line(g, 'M32.4 28.6 L40 28.6 M44 28.6 L51.6 28.6', PEN * 1.1); k.line(g, 'M40.6 35 L43.4 35', PEN * 0.8);
            const cords = k.line(k.front, 'M31 50 q5 -4 10 0 t10 0 M37 56 q-3 -4 1 -5 q5 0 3.4 4.6 q-3 3 -7 0 M46 64 q3 -3 0 -4 q-4 0 -2.6 3.4 M30.6 66 q5 -3 10 0 t10 0', PEN * 1, '#5e2c1e');
            const ring = [0, 1, 2].map(() => k.line(k.over, oval(0, 0, 10), PEN * 0.7)), glowL = k.lamp(26, true);
            return c => {
                const on = c.sig, pulse = 0.5 + 0.5 * Math.sin(c.t * 1.6);
                eyes.setAttribute('fill', on > 0.2 || c.lamp > 0.5 ? '#bff4ff' : '#f3ead6'); cords.setAttribute('stroke', on > 0.1 ? '#9ff0ff' : '#5e2c1e'); slit.setAttribute('stroke-width', f(PEN * (1.1 + on * 0.8)));
                hd.setAttribute('transform', `rotate(${f(on * wob(c.T, 1) * 3)} 41 40)`);
                ring.forEach((r, i) => { const u = (c.T * 0.7 + i / 3) % 1; at(r, 41, 62, 0.6 + u * 3.4); vis(r, on * (1 - u)); }); glowL([41, 40], Math.max(on * 0.9, c.lamp * (0.4 + pulse * 0.3)));
            };
        }
    },
    oracle: {
        sign: T => ({ near: [54, 16 + wob(T, 0.4) * 2], far: [30, 60], lean: -5, nearPref: [1, 0.3] }),
        dress(k) {
            // a brass ring of the sky that stands behind the shoulders and turns
            const g = k.group(k.back), ring = k.group(g); k.fill(ring, oval(0, 0, 23) + oval(0, 0, 18.6), '#c9a23a', PEN * 0.7).setAttribute('fill-rule', 'evenodd');
            k.line(ring, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return `M${f(Math.cos(a) * 19)} ${f(Math.sin(a) * 19)} L${f(Math.cos(a) * (i % 6 ? 21 : 23))} ${f(Math.sin(a) * (i % 6 ? 21 : 23))}`; }).join(' '), PEN * 0.45);
            const el2 = k.line(g, '', PEN * 0.9, '#8a6a20'), stars = k.lit(ring, [0.4, 1.9, 3.3, 4.6].map((a, i) => { const x = Math.cos(a) * 13, y = Math.sin(a) * 13; return `M${f(x)} ${f(y - 3)} L${f(x + 1)} ${f(y - 1)} L${f(x + 3)} ${f(y)} L${f(x + 1)} ${f(y + 1)} L${f(x)} ${f(y + 3)} L${f(x - 1)} ${f(y + 1)} L${f(x - 3)} ${f(y)} L${f(x - 1)} ${f(y - 1)}Z`; }).join(' '), '#fff3c0', PEN * 0.3);
            k.fill(k.hand, 'M-1 10 L-0.2 -30 L-3.6 -30 L1 -40 L5.4 -30 L2 -30 L1.4 10Z', '#c9a23a', PEN * 0.6); const fly = k.flock(k.over, 7, spark(4), ['#fff3c0', '#8fe6f2'], { rate: 0.7 }), lamp = k.lamp(34, true); let a = 0;
            return c => { a += c.dt * (6 + c.sig * 140); at(g, 33, 44, 1 + c.sig * 0.16); ring.setAttribute('transform', `rotate(${f(a)})`); const w = Math.cos(a * 0.02) * 21; el2.setAttribute('d', oval(0, 0, Math.abs(w) + 1, 21)); fly(c, (i, u) => [c.nh[0] + Math.sin(i * 2.4) * 26 * u, c.nh[1] - 36 - u * 16 + i, 1, u * 90]); stars.setAttribute('fill', c.lamp > 0.4 || c.sig > 0.2 ? '#bff6ff' : '#fff3c0'); lamp([33, 44], c.lamp * 0.6 + c.sig * 0.4); };
        }
    },
    kamifuda: {
        sign: T => ({ ...both(60, 40 - wob(T, 2) * 4, 22, 42 - wob(T, 2) * 4), hop: 10 + Math.abs(wob(T, 1.5)) * 13 }),
        dress(k) {
            // folded wings; it never quite puts them away
            const w = [0, 1].map(i => { const g = k.group(k.back); k.fill(g, 'M0 0 L-31 -19 L-24 -3 L-33 5 L-9 11Z', i ? '#e4dfcf' : '#fdfaf2', PEN * 0.9); k.line(g, 'M0 0 L-24 -3 M-2 5 L-31 -19', PEN * 0.45); return g; });
            k.fill(k.front, rect(35.6, 54, 45, 65), '#c8403a', PEN * 0.6); k.line(k.front, 'M38 57 L42.6 57 M40.3 57 L40.3 62.6 M38 62.6 L42.6 62.6', PEN * 0.7, '#fdf6e6');
            const env = k.fill(k.hand, 'M-5 -3 L7 -5 L8.4 3 L-3.6 5Z', '#fff8e4', PEN * 0.7); k.line(k.hand, 'M-5 -3 L2 1.4 L7 -5', PEN * 0.5); const slips = k.flock(k.over, 5, 'M-2 -4 L2 -4 L2 4 L-2 4Z', ['#fdfaf2'], { rate: 0.8 });
            return c => { const flap = Math.sin(c.t * (c.sig > 0.1 ? 26 : 3.4)) * (8 + c.sig * 26) + c.go * 10; w.forEach((g, i) => at(g, 37, 48, 1, flap * (i ? 0.8 : 1) + (i ? 20 : 0))); env.setAttribute('transform', `rotate(${f(c.sig * 12)})`); slips(c, (i, u) => [41 + Math.sin(i * 2 + u * 7) * 16, 40 + u * 60, 1, Math.sin(u * 9 + i) * 50]); };
        }
    },
    hoshiito: {
        sign: T => ({ near: [58 + wob(T, 0.8) * 3, 34], far: [30 - wob(T, 0.8) * 3, 36], farPref: [-1, 0.4], nearPref: [1, 0.4] }),
        dress(k) {
            // a spool as big as the weaver
            k.fill(k.back, `${rect(20, 44, 33, 72)}`, '#cfe0f2', PEN * 0.8); k.line(k.back, 'M20 49 L33 47.6 M20 53 L33 51.6 M20 57 L33 55.6 M20 61 L33 59.6 M20 65 L33 63.6 M20 69 L33 67.6', PEN * 0.45); k.fill(k.back, `${rect(16.6, 40, 36, 44.6)} ${rect(16.6, 71.6, 36, 76)}`, '#a87a48', PEN * 0.8);
            k.line(k.front, 'M34 45 Q42 52 47.6 60 M45.6 45 Q40 52 32.6 60', PEN * 2, '#d8503c');
            const thread = k.line(k.over, '', PEN * 0.9, '#8fb8ee'), s = k.lit(k.over, star(6), '#fff2a8', PEN * 0.6), lamp = k.lamp(24, true), worm = k.lit(k.head, 'M36 26.6 q-1.6 -4 1.6 -4 q1 -2.4 3.4 -0.6 q2.8 -1.6 3.8 1 q2.8 0 1.6 3.6Z', '#fffbe8', PEN * 0.6);
            return c => { const x = 47 + c.wind * 3, y = 6 + Math.sin(c.t * 1.2) * 2 - c.sig * 6, n = c.nh, q = c.fh; const z = c.sig; thread.setAttribute('d', z < 0.3 ? `M${pt(n)} Q${f(n[0] + 8)} ${f(n[1] - 20)} ${f(x)} ${f(y)}` : `M${pt(n)} L${f(x)} ${f(y)} L${pt(q)} L${f(n[0] + 1)} ${f(n[1] - 11)} L${f(q[0] - 1)} ${f(q[1] - 11)}Z`); at(s, x, y, 1 + z * 0.8, c.t * 14 + z * 120); lamp([x, y], 0.25 + c.lamp * 0.7 + z * 0.4); worm.setAttribute('transform', `translate(0 ${f(-Math.abs(Math.sin(c.t * 0.9)) * 0.8)})`); };
        }
    },
    kane: {
        sign: T => ({ near: [59, 42 + wob(T, 1) * 1.5], far: [48, 56 + beat(T, 2) * 3], lean: 3 }),
        dress(k) {
            k.fill(k.front, 'M33 49 Q40 60 48 70 L45.6 71.6 Q37.6 62 31.4 52Z', '#e2b23c', PEN * 0.6); k.line(k.front, 'M35 53.6 l2.6 -2 M38.6 58.6 l2.6 -2 M42.4 63.6 l2.6 -2', PEN * 0.6);
            // the balance: a beam, two pans, light in one of them
            k.line(k.hand, 'M0 2 L0 -17', PEN * 1.3, '#a87a1c'); const beam = k.group(k.hand), bar = k.line(beam, 'M-15 0 L15 0', PEN * 1.5, '#c9952a'); k.lit(beam, oval(0, 0, 2.2), '#ffe28a', PEN * 0.6);
            const pan = [-15, 15].map((x, i) => { const g = k.group(k.hand); k.line(g, 'M0 0 L-5 11 M0 0 L5 11', PEN * 0.5); k.fill(g, 'M-6.6 11 L6.6 11 Q4 16.4 0 16.4 Q-4 16.4 -6.6 11Z', '#e2b23c', PEN * 0.7); if (i) k.lit(g, `${oval(0, 8, 3.4)}`, '#fff0a0', PEN * 0.5); else k.fill(g, `${rect(-4, 8, 4, 11)} ${rect(-3, 5, 3, 8)}`, '#f0c64a', PEN * 0.45); return [g, x]; });
            const coins = k.flock(k.over, 6, oval(0, 0, 3.4, 3.4) + rect(-1, -1, 1, 1), ['#f0c64a', '#ffe28a'], { rate: 0.9 }), lamp = k.lamp(22); bar.setAttribute('stroke-linecap', 'round');
            return c => { const r = Math.sin(c.t * 0.9) * 4 + c.sig * wob(c.T, 0.9) * 15, a = r * Math.PI / 180; beam.setAttribute('transform', `translate(0 -17) rotate(${f(r)})`); pan.forEach(([g, x]) => g.setAttribute('transform', `translate(${f(Math.cos(a) * x)} ${f(-17 + Math.sin(a) * x)})`)); coins(c, (i, u) => [c.nh[0] - 14 + i * 5.4, c.nh[1] - 18 - Math.sin(u * Math.PI) * 24, 1, u * 200]); lamp([c.nh[0] + 14, c.nh[1] - 8], 0.2 + c.lamp * 0.8); };
        }
    },
    hakuuchi: {
        sign: T => ({ near: [56, 46 + beat(T, 1.6) * 15], far: [55, 64], lean: 6 + beat(T, 1.6) * 4 }),
        dress(k) {
            // a roll of light-sail across the back, longer than she is wide
            const r = k.group(k.back); k.fill(r, 'M6 66 L48 18 L55 24 L13 73Z', '#f0c64a', PEN * 0.9); k.line(r, 'M12 64 L49 22 M18 66 L53 27', PEN * 0.45); k.fill(r, oval(51.6, 21, 4.6, 4.2), '#ffe9a0', PEN * 0.7); k.line(r, oval(51.6, 21, 2, 1.8), PEN * 0.5); const loose = k.fill(r, '', '#ffe28a', PEN * 0.6);
            k.line(k.head, 'M37 29 q-7 -9 -1 -11 q5 1 2 8 q8 -8 10 -3 q0 5 -9 6', PEN * 1, '#c98a1a'); const leaf = k.flock(k.over, 9, 'M-3 -2 L2 -3.4 L3.4 1 L-1 3Z', ['#ffd84a', '#fff0a8', '#e8b030'], { rate: 1.2 }); k.lit(k.front, rect(52, 66, 63, 69), '#ffe28a', PEN * 0.6).style.display = 'none';
            return c => { const w = Math.sin(c.t * 1.8) * 3 + c.wind * 5; loose.setAttribute('d', `M6 66 Q${f(-2 - w)} 74 ${f(1 - w * 1.4)} 88 L${f(8 - w * 1.2)} 90 Q${f(7 - w)} 78 13 73Z`); leaf(c, (i, u) => [57 + Math.cos(i * 2.2) * 24 * u, 60 - Math.sin(u * Math.PI) * (20 + i * 3) + u * 14, 1, u * 400 + i * 40]); };
        }
    },
    // ---------------------------------------------------------------- 戦国・江戸
    nego: {
        sign: T => ({ near: [55 + wob(T, 3) * 2.6, 56], far: [51, 61], lean: 5 }),
        dress(k) {
            const ruff = k.fill(k.front, poly(22, i => { const a = i / 22 * TAU, r = i % 2 ? 12.6 : 9.6; return [41.4 + Math.cos(a) * r, 43.6 + Math.sin(a) * r * 0.42]; }), '#fffdf6', PEN * 0.8); k.line(k.front, 'M31 43.4 Q41 47 52 43.2', PEN * 0.5);
            k.fill(k.head, 'M35 28.6 L36 19.4 Q41.4 16.4 47 19.4 L47.8 28.6 Q41.4 26 35 28.6Z', '#2c2a2a', PEN * 0.7); k.line(k.head, 'M35.4 26.6 Q41.4 24 47.6 26.6', PEN * 1.1, '#e8c86a');
            const bowl = k.fill(k.over, '', '#3a3634', PEN * 0.8), tea = k.fill(k.over, '', '#8fb84a', PEN * 0.4), whisk = k.fill(k.hand, 'M-1 -10 L1.6 -10 L1.4 -3 L4 5 L-3 5 L-1 -3Z', '#e6d3a0', PEN * 0.6), steam = k.flock(k.over, 4, 'M0 5 q4 -3 0 -6 t0 -6', ['currentColor'], { line: true, w: PEN * 0.8, rate: 0.6 }); k.line(k.front, 'M33 53 L33 70 M45.6 53 L46 70', PEN * 0.6, '#e8c86a');
            return c => { const x = c.fh[0] + 4, y = c.fh[1] + 1; bowl.setAttribute('d', `M${f(x - 7)} ${f(y - 5)} L${f(x + 7)} ${f(y - 5)} Q${f(x + 6.4)} ${f(y + 4)} ${f(x + 2.6)} ${f(y + 5)} L${f(x - 2.6)} ${f(y + 5)} Q${f(x - 6.4)} ${f(y + 4)} ${f(x - 7)} ${f(y - 5)}Z`); tea.setAttribute('d', oval(x, y - 5, 6.4, 1.7)); vis(whisk, 0.0 + c.sig); steam(c, (i, u) => [x - 4 + i * 3, y - 10 - u * 22, 1 + u * 0.4]); ruff.setAttribute('transform', `translate(0 ${f(Math.sin(c.t * 1.1) * 0.3)})`); };
        }
    },
    nejikiri: {
        sign: T => ({ near: [58, 40 + beat(T, 1.8) * 20], far: [57, 64], lean: 7 + beat(T, 1.8) * 5 }),
        dress(k) {
            // the key in his back winds itself down, and is wound again
            const key = k.group(k.back); k.fill(key, `M-3 -2.4 L-15 -2.4 L-15 2.4 L-3 2.4Z ${oval(-20, -7.4, 6.4)} ${oval(-20, 7.4, 6.4)}`, '#d3a23e', PEN * 0.9); k.line(key, oval(-20, -7.4, 2.8) + oval(-20, 7.4, 2.8), PEN * 0.7);
            const head = k.group(k.head); k.fill(head, cog(9.6, 10), '#d3a23e', PEN); k.fill(k.head, oval(41.4, 31, 5.8), '#e9d6a4', PEN * 0.7); k.line(k.head, 'M38.8 31 L44 31', PEN * 0.9); k.lit(k.head, oval(46.4, 30.4, 4.4), '#cfeaf2', PEN * 0.9); k.line(k.head, 'M46.4 34.8 Q46 40 43 42', PEN * 0.5, '#d3a23e');
            const nail = k.fill(k.over, 'M54 66 L64 66 L64 69 L60.4 69 L60 78 L58 78 L57.6 69 L54 69Z', '#a8a49a', PEN * 0.6), sparks = k.flock(k.over, 9, spark(3.6), ['#ffb84a', '#fff0a0', '#ff7a3a'], { rate: 1.8 }); let a = 0;
            return c => { a += c.dt * (20 + c.go * 60 + c.sig * 260); key.setAttribute('transform', `translate(33 56) scale(1 ${f(Math.cos(a * 0.03))})`); at(head, 41.4, 31, 1, a * 0.6); vis(nail, c.sig); sparks(c, (i, u) => [59 + Math.cos(i * 1.7) * 24 * u, 64 - Math.abs(Math.sin(i * 2.3)) * 26 * u + u * u * 14, 1 - u * 0.4, u * 200]); };
        }
    },
    sage: {
        sign: T => ({ near: [54, 20 + wob(T, 1) * 1.5], far: [34, 58], hop: beat(T, 1) * 4, nearPref: [1, 0.3] }),
        dress(k) {
            const g = k.group(k.back); g.setAttribute('transform', 'rotate(24 34 56)'); k.fill(g, 'M31.6 96 L32 14 L36.4 14 L36.8 96Z', '#c98f4e', PEN * 0.8); k.fill(g, 'M29.6 16 Q28 6 34 -8 Q40.6 6 38.8 16Z', '#2c2a2a', PEN * 0.6); k.fill(g, rect(29.6, 14, 38.8, 20), '#c8403a', PEN * 0.7);
            const rods = k.flock(k.over, 9, 'M-0.9 -5 L0.9 -5 L0.9 5 L-0.9 5Z', ['#c8403a', '#2c2a2a'], { rate: 0.5 }), q = k.line(k.over, 'M-4 -6 Q-3 -12 2 -11 Q7 -9 3 -4 Q0 -2 0 2 M0 6 L0 6.4', PEN * 2, '#1f8f74');
            return c => { rods(c, (i, u) => [62 + (i % 3) * 7, 20 + Math.floor(i / 3) * 12 - u * 5, 1, i % 2 ? 90 : 0]); at(q, 34, 8 - c.sig * 4 + Math.sin(c.t * 3) * 1, c.sig * 1.1, wob(c.T, 1) * 10); vis(q, c.sig); };
        }
    },
    chahakobi: {
        sign: () => ({ lean: 30 }),
        dress(k) {
            // 肩衣: shoulders wider than the doll is tall in the leg
            k.fill(k.front, 'M41 44 L16 41 L25 60 L38 70 L44.6 70 L55 60 L64 41 Z', '#2c2a2a', PEN * 0.8); k.line(k.front, 'M41 45 L39 69 M41 45 L45 69 M22 45 L34 63 M58 45 L49 63', PEN * 0.5, '#8a8680'); k.lit(k.front, `${oval(28, 49, 2.6)} ${oval(53.6, 49, 2.6)}`, '#d8a93c', PEN * 0.4);
            k.line(k.head, 'M43 34 a1 1 0 0 0 1.6 0 M38 34 a1 1 0 0 0 1.6 0', PEN * 0.7); k.fill(k.head, `${oval(38, 36.4, 1.2, 0.8)} ${oval(45, 36.4, 1.2, 0.8)}`, '#f0a090', 0);
            const cup = k.group(k.hand); k.fill(cup, 'M-13 -13 L2 -13 Q1.4 -3.4 -2 -2.4 L-9 -2.4 Q-12.4 -3.4 -13 -13Z', '#f7f3e6', PEN * 0.8); k.fill(cup, oval(-5.5, -13, 7.5, 2), '#8fb84a', PEN * 0.6); k.line(cup, 'M-12.4 -8.6 q3.4 2 6.8 0 t6.8 0', PEN * 0.6, '#34507a'); const steam = [0, 1, 2].map(() => k.line(k.over, 'M0 6 q5 -4 0 -8 t0 -8', PEN * 0.8)), z = k.group(k.back); k.fill(z, cog(6, 8), '#d8a93c', PEN * 0.7);
            return c => { cup.setAttribute('transform', `rotate(${f(-30 * c.sig)})`); steam.forEach((n, i) => { const u = (c.t * 0.35 + i / 3) % 1, x = c.nh[0] - 8 + i * 3; at(n, x + c.sig * 10, c.nh[1] - 18 - u * 16 + c.sig * 14, 0.8 + u * 0.5); vis(n, Math.sin(u * Math.PI) * (0.5 + c.sig * 0.5)); }); at(z, 30, 62, 1, c.t * 40 + c.go * c.phase * 400); };
        }
    },
    neon: {
        sign: T => ({ near: [52, 22 + wob(T, 0.6) * 2], far: [30, 40], nearPref: [1, 0.3], farPref: [-1, 0.4] }),
        dress(k) {
            k.fill(k.head, 'M36.6 37 Q32 33 34.6 27 L30.4 25.6 L35.4 22.4 L33.6 16.4 L39 19.4 L41 12.6 L44 18.6 L49 14.6 L48 21 L52 22.4 L47.6 26.4 Q43 25 39.6 28.4 Q38 32 36.6 37Z', '#1d2338', PEN * 0.7); k.lit(k.head, 'M33.6 16.4 L39 19.4 L37 21.4Z M41 12.6 L44 18.6 L40.4 18.4Z M49 14.6 L48 21 L45 19.4Z', '#6fe6f0', 0);
            // the jar on its pole, and the three that never leave
            k.line(k.hand, 'M-1 12 L3 -16 Q5 -23 12 -22', PEN * 1.3); const jar = k.group(k.hand); k.fill(jar, 'M-4 0 L4 0 L4 2.6 Q8.4 5 8.4 11 Q8 19 0 19.4 Q-8 19 -8.4 11 Q-8.4 5 -4 2.6Z', '#d9f6f2', PEN * 0.9); k.fill(jar, rect(-4.6, -2.6, 4.6, 1), '#a87a48', PEN * 0.6); const inn = k.lit(jar, `${oval(-3, 9, 2)} ${oval(3.4, 12, 2)} ${oval(0.4, 6, 1.7)}`, '#c6ff5a', PEN * 0.4), lamp = k.lamp(38, true);
            const fly = Array.from({ length: 8 }, () => k.lit(k.over, oval(0, 0, 2.1), '#c6ff5a', PEN * 0.4)), fl = fly.map(() => k.lamp(9));
            return c => { const j = [c.nh[0] + 12, c.nh[1] - 22]; at(jar, 12, -21, 1, Math.sin(c.t * 1.7) * 4 + c.wind * 6); inn.setAttribute('transform', `translate(0 ${f(Math.sin(c.t * 2.2))})`); lamp([j[0], j[1] + 11], 0.25 + c.lamp * 0.8 + c.sig * 0.3); fly.forEach((n, i) => { const a = c.t * (0.7 + i * 0.09) + i * 2.1, r = 20 + (i % 3) * 7 + c.sig * 10, x = 42 + Math.cos(a) * r, y = 40 + Math.sin(a * 1.3) * (14 + i * 2) - c.sig * 14, on = i < 3 ? 1 : c.sig; n.setAttribute('transform', `translate(${f(x)} ${f(y)})`); const b = on * (0.45 + 0.55 * Math.max(0, Math.sin(c.t * 2 + i * 1.3))); vis(n, on ? Math.max(b, 0.3 * on) : 0); fl[i]([x, y], b * (0.3 + c.lamp * 0.7)); }); };
        }
    },
    gennai_maru: {
        sign: T => ({ near: [57, 16 + wob(T, 2) * 2], far: [27, 16 - wob(T, 2) * 2], hop: beat(T, 1.5) * 6, nearPref: [1, 0.4], farPref: [-1, 0.4], lean: -4 }),
        dress(k) {
            const box = k.group(k.back); k.fill(box, 'M9 42 L33 40 L34 71 L10 73Z', '#a8683a', PEN * 0.9); k.fill(box, 'M13 47 L29.6 45.6 L30 56 L13.6 57.4Z', '#f1dfb0', PEN * 0.6); k.line(box, 'M15 52 q3 -5 6 0 t7 -1', PEN * 0.8, '#c8403a'); k.fill(box, oval(17, 65, 3.4), '#e0b23e', PEN * 0.7); k.fill(box, oval(26, 64, 2.4), '#c8403a', PEN * 0.6); const crank = k.line(box, 'M0 0 L-9 0 L-9 5', PEN * 1.3); k.line(box, 'M14 42 L12 27 M29 40.6 L31 24', PEN * 1); k.lit(box, `${oval(12, 25, 3.4)} ${oval(31, 22, 3.4)}`, '#ffe28a', PEN * 0.7);
            const hair = k.fill(k.head, '', '#4b2f22', PEN * 0.7); k.line(k.head, `${oval(40.6, 32.6, 2.8)} ${oval(47, 32.6, 2.8)} M43.4 32.6 L44.2 32.6 M37.8 32 L35.6 31`, PEN * 0.8);
            const arc = k.line(k.over, '', PEN * 1.6, '#ffe23a'), arc2 = k.line(k.over, '', PEN * 0.8, '#fffbe0'), b = k.flock(k.over, 4, bolt, ['#ffe23a'], { rate: 1.6 }), lamp = k.lamp(40);
            const zig = (p, q, t, n = 7) => 'M' + Array.from({ length: n + 1 }, (_, i) => { const u = i / n, j = i % n ? Math.sin(i * 12.9 + Math.floor(t * 18) * 7.1) * 7 : 0; return pt([lerp(p[0], q[0], u), lerp(p[1], q[1], u) + j - Math.sin(u * Math.PI) * 8]); }).join('L');
            return c => { const s = 1 + c.sig * 0.5, h = i => 11 * s + (i % 2 ? 0 : 5 * s) + Math.sin(c.t * 5 + i * 2) * (0.5 + c.sig * 1.6); hair.setAttribute('d', 'M35.6 34 ' + Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.98 + i / 12 * 1.02), r = i % 2 ? 6.4 : h(i); return `L${f(41.4 + Math.cos(a) * r)} ${f(29.6 + Math.sin(a) * r)}`; }).join(' ') + ' Q41 25 35.6 34Z'); crank.setAttribute('transform', `translate(9 60) scale(1 ${f(Math.cos(c.t * (1 + c.sig * 12)))})`); const on = c.sig > 0.4; vis(arc, on ? 1 : 0); vis(arc2, on ? 1 : 0); if (on) { const z = zig(c.fh, c.nh, c.t); arc.setAttribute('d', z); arc2.setAttribute('d', z); } b(c, (i, u) => [18 + i * 16, 6 - u * 14, 0.8 + u * 0.5, i * 30 - 40]); lamp([42, 14], c.sig * (0.6 + 0.4 * Math.sin(c.t * 30))); };
        }
    },
    hanshichi: {
        sign: T => ({ near: [64, 44 + wob(T, 0.5) * 6], far: [34, 62], lean: 15 }),
        dress(k) {
            k.line(k.hand, 'M-1 8 L2 -4', PEN * 2.2, '#6a4a30'); const lens = k.fill(k.hand, oval(5, -14, 10.6), '#dff1f2', PEN * 1.6); k.line(k.hand, 'M-1 -17 Q2 -22 7 -22', PEN * 0.9, '#ffffff'); const eye = k.group(k.hand); k.line(eye, 'M-6 0 Q0 -6 6 0 Q0 5 -6 0', PEN * 0.9); k.lit(eye, oval(0, -0.4, 2.2), '#2c2a2a', 0);
            k.line(k.front, 'M31 66 L22 78 M27 71 L24.6 68.6', PEN * 1.6, '#6a6a70'); const tas = k.line(k.front, '', PEN * 1.8, '#d43a30'); const dai = k.group(k.over); k.fill(dai, 'M-7 4 Q-8 -6 0 -6.4 Q8 -6 7 4 Q0 6 -7 4Z', '#fdfaf2', PEN * 0.8); k.fill(dai, 'M-2 -6 l2 -2.4 l2 2.4Z', '#c8403a', PEN * 0.4);
            const steps = k.flock(k.ground, 5, oval(0, 0, 3.4, 1.7) + oval(4.4, 0.4, 1.3, 1), ['#8a7a60'], { rate: 0.5 });
            return c => { tas.setAttribute('d', `M31 66 q${f(-3 + c.wind * 2)} 4 ${f(-2 + Math.sin(c.t * 2))} 9`); vis(eye, c.sig); at(eye, 5, -14, 1, 0); lens.setAttribute('stroke-width', f(PEN * (1.6 + c.sig * 0.6))); steps(c, (i, u) => [66 + i * 11, 122 + (i % 2) * 5, 1]); const u = clamp((c.T - 1.5) * 1.4, 0, 1); at(dai, 30, 14 - u * 8 + Math.sin(c.t * 3) * 0.8, c.sig * u); vis(dai, c.sig * u); };
        }
    },
    kisuke: {
        sign: T => ({ near: [52, 40], far: [51, 48], lean: 8 + wob(T, 0.3) * 2 }),
        dress(k) {
            const pole = k.line(k.over, '', PEN * 1.9, '#9a7a3e'), hook = k.line(k.over, '', PEN * 0.9); const jar = k.group(k.over); k.fill(jar, 'M-3 0 L3 0 Q7 4 6.4 9 Q5 14 0 14 Q-5 14 -6.4 9 Q-7 4 -3 0Z', '#fff0c0', PEN * 0.8); const lamp = k.lamp(32); k.line(k.front, 'M35 44 Q41 52 47 44', PEN * 2.6, '#e8dcc0');
            const fish = k.group(k.back); k.line(fish, 'M31 60 Q24 62 23 68', PEN * 0.7); const fs = k.fill(fish, 'M23 68 Q29 74 24 82 L28 87 L19 87 L22.4 82 Q17.4 74 23 68Z', '#8fb8c8', PEN * 0.7); k.line(fish, 'M21 72 l1 0 M20.4 78 q3 -2 5.6 0', PEN * 0.6); const w = k.line(k.over, '', PEN * 0.9, '#3d86a8');
            return c => { const px = c.nh[0], py = c.nh[1], tx = px - 3 - c.go * 3; pole.setAttribute('d', `M${f(px + 2 + c.go * 2)} 120 L${f(px)} ${f(py)} L${f(tx)} 6`); hook.setAttribute('d', `M${f(tx)} 6 q8 -3 11 5`); at(jar, tx + 11, 11, 1, Math.sin(c.t * 1.3) * 5 + c.wind * 6); lamp([tx + 11, 18], c.lamp); fs.setAttribute('transform', `rotate(${f(Math.sin(c.t * 1.5) * 4)} 23 68)`); const u = (c.T * 0.5) % 1; w.setAttribute('d', `M${f(54 - u * 20)} 122 q${f(u * 10)} -3 ${f(u * 20)} 0 t${f(u * 20)} 0`); vis(w, c.sig * (1 - u)); };
        }
    },
    // ---------------------------------------------------------------- 明治・大正・昭和
    drone: {
        sign: T => ({ near: [57, 30], far: [24, 44], hop: 7 + Math.abs(wob(T, 1.2)) * 9, nearPref: [1, 0.4], farPref: [-1, 0.2] }),
        dress(k) {
            const wing = [0, 1].map(i => { const g = k.group(k.back); k.fill(g, 'M0 0 Q-12 -12 -30 -14 L-26 -8 L-36 -6 L-29 -1 L-37 4 L-28 6 L-33 13 L-22 13 L-24 20 Q-8 18 0 8Z', i ? '#2a2f3c' : '#363d4e', PEN * 0.9); k.line(g, 'M-4 2 Q-16 -4 -26 -8 M-4 5 Q-16 2 -29 -1 M-4 7 Q-14 8 -28 6', PEN * 0.5, '#8a94ac'); return g; });
            k.fill(k.head, 'M46 31.6 L55 34.6 L46.4 36.4Z', '#2a2f3c', PEN * 0.6); const env = k.group(k.hand); k.fill(env, 'M-6 -10 L9 -10 L9 0 L-6 0Z', '#fff8e4', PEN * 0.7); k.line(env, 'M-6 -10 L1.5 -4 L9 -10', PEN * 0.6); k.lit(env, oval(1.5, -3.4, 1.8), '#c8403a', PEN * 0.3); const mail = k.flock(k.over, 5, 'M-5 -3.4 L5 -3.4 L5 3.4 L-5 3.4Z M-5 -3.4 L0 1 L5 -3.4', ['#fff8e4', '#cfe8c8', '#ffd8d0'], { rate: 0.8 }), feathers = k.flock(k.ground, 3, 'M0 -6 Q3 0 0 6 Q-3 0 0 -6Z', ['#2a2f3c'], { rate: 0.5 });
            return c => { const open = c.sig, fl = Math.sin(c.t * 14) * 20 * open + Math.sin(c.t * 1.6) * 2; wing.forEach((g, i) => at(g, 35, 47, 0.8 + open * 0.5, -58 + open * 66 + fl * (i ? -0.6 : 1) + (i ? 9 : 0))); vis(env, open); mail(c, (i, u) => [44 + (i - 2) * 16 * (0.4 + u), 30 - u * 30, 0.9, (i - 2) * 14 * u]); feathers(c, (i, u) => [20 + i * 18, 60 + u * 60, 1, Math.sin(u * 8 + i) * 60]); };
        }
    },
    jubei: {
        sign: T => ({ near: [52, T % 1.4 < 0.8 ? 18 : 62], far: [48, T % 1.4 < 0.8 ? 26 : 66], lean: T % 1.4 < 0.8 ? -8 : 14, nearPref: [1, 0.4] }),
        dress(k) {
            k.fill(k.head, 'M36.6 34 Q36 43.6 41.6 45.6 Q47.4 44 46.6 35.4 Q44.6 38.6 41.8 38 Q38.6 38.4 36.6 34Z', '#3a3230', PEN * 0.6);
            const coil = k.group(k.back); for (const r of [12, 8.4, 4.8]) k.line(coil, oval(24, 57, r, r * 1.2), 3.6, '#e8dcc0'); k.line(coil, oval(24, 57, 13.8, 16.4) + oval(24, 57, 10.2, 12.2) + oval(24, 57, 6.6, 7.9) + oval(24, 57, 3, 3.8), PEN * 0.5);
            k.line(k.front, 'M39.8 52 L39.8 61 M35.4 56.4 L44.4 56.4', PEN * 1.9, '#fdf6e6'); // 十
            const mal = k.group(k.hand); k.line(mal, 'M0 9 L0 -28', PEN * 2.4, '#a87a48'); k.fill(mal, 'M-11 -39 L11 -39 L11 -26 L-11 -26Z', '#7a5232', PEN); k.line(mal, 'M-7 -39 L-7 -26 M7 -39 L7 -26', PEN * 0.9, '#c9a23a'); const dust = k.flock(k.over, 7, oval(0, 0, 4.6, 3.2), ['#e6d6b0', '#f3e9cf'], { rate: 1.4 });
            return c => { const up = c.T % 1.4 < 0.8; mal.setAttribute('transform', `rotate(${f(lerp(18 + c.go * 4, up ? -24 : 96, c.sig))})`); dust(c, (i, u) => [70 + (i - 3) * 9 * (0.5 + u), 118 - u * 15 * Math.abs(Math.sin(i * 2)), 0.6 + u, 0]); };
        }
    },
    lira: {
        sign: T => ({ near: [54, 34], far: [29, 30 + wob(T, 0.5) * 7], lean: -4 + wob(T, 0.5) * 5, farPref: [-1, 0.3] }),
        dress(k) {
            const bow = k.group(k.head); k.fill(bow, 'M36 24 Q26 13 25 24 Q26 33 36 26Z M37 24 Q45 12 48 20 Q47 29 37 26Z', '#ff5a7a', PEN * 0.8); k.fill(bow, oval(36.6, 25, 2.4), '#ffd0dc', PEN * 0.6); k.fill(k.head, oval(37, 34, 2.6, 3.4), '#c9952a', PEN * 0.7);
            const horn = k.group(k.hand); k.line(horn, 'M0 8 L0 -2 Q2 -6 5 -8', PEN * 1.6, '#c9952a'); k.fill(horn, 'M3 -6 Q10 -9 13 -21 Q22 -17 23 -6 Q13 -6 6 -3Z', '#f0c64a', PEN * 0.9); k.fill(horn, 'M13 -21 Q24 -20 23 -6 Q14 -10 13 -21Z', '#8a5a1a', PEN * 0.6); k.line(k.front, 'M37 36 Q30 46 33 62', PEN * 0.6);
            const notes = k.flock(k.over, 6, note, ['#c23a5a', '#54306e', '#e8902a'], { rate: 0.6 }), snow = k.flock(k.over, 7, i => flake(4 + i % 3), ['#5aa8d8'], { rate: 0.5, line: true, w: PEN * 0.8 });
            return c => { bow.setAttribute('transform', `rotate(${f(Math.sin(c.t * 1.8) * 3 + c.go * 4)} 36.6 25)`); horn.setAttribute('transform', `rotate(${f(c.sig * -16 + Math.sin(c.t * 1.1) * 2)})`); notes(c, (i, u) => [c.nh[0] + 18 + u * 30, c.nh[1] - 14 - u * 26 + Math.sin(u * 8 + i) * 5, 0.8 + u * 0.6, Math.sin(u * 6 + i) * 18]); snow(c, (i, u) => [12 + i * 11, 6 + u * 44, 1, u * 160]); };
        }
    },
    budori: {
        sign: T => ({ near: [56, 18 + wob(T, 0.7) * 3], far: [33, 58], nearPref: [1, 0.3], lean: -5 }),
        dress(k) {
            const mast = k.group(k.back); k.fill(mast, 'M20 46 L33 45 L33 66 L21 67Z', '#8a6a4a', PEN * 0.9); k.line(mast, 'M26 46 L22 -6', PEN * 1.5, '#7a7a84'); k.line(mast, 'M8 4 L37 0 M11 11 L34 8 M14 18 L32 16', PEN * 1.2, '#7a7a84'); const lampA = k.lit(mast, oval(22, -7, 2.2), '#ff7a4a', PEN * 0.6), glow = k.lamp(12);
            // the cloud that decided to come along
            const cl = k.group(k.over); const puff = k.fill(cl, 'M-17 5 Q-23 -2 -14 -5 Q-12 -14 -2 -11 Q7 -16 11 -7 Q20 -6 17 4 Q14 7 -12 7 Q-16 7 -17 5Z', '#fdfdfb', PEN * 0.9); k.line(cl, 'M-7 -3 a1 1 0 0 0 2 0 M4 -3 a1 1 0 0 0 2 0', PEN * 0.8); const rain = k.flock(k.over, 8, 'M0 0 L-1.4 6', ['#4a94c8'], { line: true, w: PEN * 1, rate: 1.6 }), bowArc = ['#f06a5a', '#f8c84a', '#6ac88a', '#5a9ae0'].map((col, i) => k.line(k.over, `M${50 + i * 3} 66 A${27 - i * 3} ${27 - i * 3} 0 0 1 ${104 - i * 3} 66`, 2.6, col));
            return c => { const x = 66 + Math.sin(c.t * 0.5) * 6, y = 12 + Math.sin(c.t * 0.9) * 3; at(cl, x, y, 1 + c.sig * 0.2); puff.setAttribute('fill', c.sig > 0.3 ? '#c8dcea' : c.lamp > 0.5 ? '#8f9ab8' : '#fdfdfb'); rain(c, (i, u) => [x - 14 + i * 4, y + 10 + u * 46, 1]); bowArc.forEach((n, i) => vis(n, c.sig * clamp(c.T * 1.2 - 1.2 - i * 0.15, 0, 0.85))); const b = Math.sin(c.t * 3) > 0.4 ? 1 : 0.2; vis(lampA, 0.4 + b * 0.6); glow([20, -4], c.lamp * b); };
        }
    },
    goldjack: {
        sign: T => ({ near: [66, 34 + beat(T, 3) * 3], far: [16, 36 + beat(T, 3) * 3], lean: -11 + beat(T, 3) * 4, nearPref: [1, 0.6], farPref: [-1, 0.6] }),
        dress(k) {
            k.fill(k.head, 'M35.6 34 Q33.6 24 39 21 Q41 13.6 51 15.6 Q57 18 53.6 23.6 Q49 27 44 26.4 Q39.6 27.6 38.4 31 Q38 34 35.6 34Z', '#d9a02c', PEN * 0.8); k.line(k.head, 'M40 23 Q46 17 52 19', PEN * 0.6); k.fill(k.head, 'M40 30.6 L49 30.6 L48.4 34 Q45.6 35.6 44.6 32.6 Q43.4 35.8 40.6 34Z', '#2c2a2a', PEN * 0.6);
            k.lit(k.front, `${oval(35, 54, 2.6)} ${oval(40.4, 55, 2.6)} ${oval(37.6, 61, 2.6)} ${oval(43, 62, 2.4)}`, '#f0c64a', PEN * 0.5); k.fill(k.front, `${rect(33.6, 48, 36.4, 52)} ${rect(39, 49, 41.8, 53)}`, '#c8403a', PEN * 0.4);
            const cape = k.fill(k.back, '', '#f07a2a', PEN * 0.9), fly = k.flock(k.over, 7, star(4.6), ['#ffd84a', '#fff0a8', '#ff9a4a'], { rate: 1.1 }), sheets = k.flock(k.over, 4, 'M-6 -4 L6 -5 L6 4 L-6 5Z M-3 -1 L3 -2 M-3 2 L3 1', ['#dfeaf6'], { rate: 0.9 });
            return c => { const w = Math.sin(c.t * 2.1) * 3 + c.wind * 6 + c.go * 7 + c.sig * 9; cape.setAttribute('d', `M36 44 Q${f(24 - w)} 54 ${f(17 - w * 1.4)} ${f(92 - w * 0.6)} Q${f(26 - w)} ${f(96 - w * 0.4)} 34 88 L42 46Z`); fly(c, (i, u) => { const a = i / 7 * TAU; return [42 + Math.cos(a) * (18 + u * 26), 28 + Math.sin(a) * (14 + u * 20), 1.2 - u * 0.4, u * 120]; }); sheets(c, (i, u) => [70 + u * 34, 40 - i * 9 - u * 20, 1, u * 260 + i * 50]); };
        }
    },
    chomei: {
        sign: T => ({ near: [54, 60], far: [30, 56], lean: 5, rock: wob(T, 1) * 2 }),
        dress(k) {
            // ten feet square, and it comes along
            const h = k.group(k.back); k.fill(h, 'M4 38 L32 37 L33 70 L5 72Z', '#e8dcc0', PEN * 0.9); const inside = k.lit(h, 'M9 46 L20 45.4 L20.6 62 L9.6 62.8Z', '#fff0b0', PEN * 0.7); k.line(h, 'M14.6 45.6 L15 62.6 M9 54 L20.4 53.4', PEN * 0.5); k.fill(h, oval(26.6, 52, 3), '#f0832e', PEN * 0.6); k.line(h, 'M24 62 L31 61.6 M24 66 L31 65.6', PEN * 0.6); const roof = k.group(k.back); k.fill(roof, 'M-1 40 L18 21 L38 38.6 L32 38 L4 39.4Z', '#6a5240', PEN * 0.9); k.line(roof, 'M6 36 L18 24.6 L31 36', PEN * 0.5, '#c9a878'); const cat = k.fill(k.back, 'M12 40 Q11 32 14 31 L13.6 26.6 L17 29 L20 29 L23.4 26.6 L23 31 Q26 32 25 40Z', '#f0a040', PEN * 0.7), lamp = k.lamp(22);
            const g = k.head; k.fill(g, 'M34 27 Q34 21 41.6 21 Q49.4 21 49.4 27 L49.4 37 Q49 41 41.6 41 Q34.4 41 34 37Z', '#c98f58', PEN); k.line(g, 'M34 27.6 Q41.6 30 49.4 27.6 M34.4 36.8 Q41.6 39 49 36.8', PEN * 0.5); const eye = k.lit(g, `${oval(40.6, 32, 1.8)} ${oval(46.4, 32, 1.8)}`, '#2c2a2a', 0); k.lit(g, rect(39.4, 17.6, 44, 21.4), '#c9a23a', PEN * 0.6); const smoke = k.flock(k.over, 4, oval(0, 0, 3.4), ['#fdfdfb'], { rate: 0.6 });
            h.parentNode.insertBefore(cat, roof);
            return c => { const o = c.sig; roof.setAttribute('transform', `translate(0 ${f(-o * 12)}) rotate(${f(-o * 15)} 32 38)`); cat.setAttribute('transform', `translate(0 ${f(14 - o * 16 + Math.sin(c.t * 3) * o)})`); inside.setAttribute('fill', c.lamp > 0.3 || o > 0.3 ? '#ffd86a' : '#fff0b0'); lamp([16, 54], c.lamp); eye.setAttribute('transform', Math.sin(c.t * 0.9) > 0.985 ? 'translate(0 29) scale(1 0.1)' : ''); smoke(c, (i, u) => [30 + u * 8, 22 - u * 20, 0.6 + u, 0]); };
        }
    },
    // ---------------------------------------------------------------- 令和・幻想域
    zero: {
        sign: T => ({ near: [58, 36], far: [24, 36], farPref: [-1, 0.4], nearPref: [1, 0.4], lean: -3 + wob(T, 0.3) }),
        dress(k) {
            const col = ['#f3ead6', '#c9e4ea', '#f0d08a', '#e8c0cc', '#cfe0b8'], N = 10, face = Array.from({ length: N }, (_, i) => { const back = k.group(k.back), g = k.group(back); k.fill(g, oval(0, 0, 5.4), col[i % 5], PEN * 0.8); const hand = k.line(g, 'M0 0 L0 -3.8 M0 0 L2.4 0.6', PEN * 0.8); return { g, hand }; });
            const kal = k.group(k.ground); [['#ff6a5a', 0], ['#5ab8e8', 60], ['#ffd45a', 30], ['#b088e8', 90]].forEach(([c0, a], i) => k.lit(kal, `M0 0 L${20 - i * 2} -4 L${26 - i * 3} 0 L${20 - i * 2} 4Z M0 0 L${-20 + i * 2} -4 L${-26 + i * 3} 0 L${-20 + i * 2} 4Z`, c0, PEN * 0.3).setAttribute('transform', `rotate(${a})`));
            k.fill(k.front, oval(42, 55, 5.6), '#e0b23e', PEN * 0.8); const core = k.lit(k.front, oval(42, 55, 3.4), '#fff3c0', PEN * 0.5), sec = k.line(k.front, 'M42 55 L42 52', PEN * 0.8, '#c8403a'); k.lit(k.head, oval(45.4, 32.4, 1.6), '#ff4a4a', PEN * 0.4); k.line(k.head, oval(45.4, 32.4, 3.4), PEN * 0.7, '#c9a23a'); const lamp = k.lamp(30); let a = 0;
            return c => { a += c.dt * (0.22 - c.sig * 3.4); face.forEach((o, i) => { const b = a + i / N * TAU, r = 1 + c.sig * 0.25; at(o.g, 40 + Math.cos(b) * 30 * r, 46 + Math.sin(b) * 25 * r, 1); o.hand.setAttribute('transform', `rotate(${f((c.t * (6 + i * 5) - a * 160) % 360)})`); }); kal.setAttribute('transform', `translate(41 121) scale(${f(0.9 + c.sig * 0.8)} ${f(0.22 + c.sig * 0.18)}) rotate(${f(c.t * 12 + c.sig * c.T * 70)})`); vis(kal, 0.55 + c.sig * 0.45); sec.setAttribute('transform', `rotate(${f(Math.floor(c.t) * 6)} 42 55)`); core.setAttribute('fill', c.lamp > 0.4 || c.sig > 0.2 ? '#ffe28a' : '#fff3c0'); lamp([42, 55], c.lamp * 0.7 + c.sig * 0.3); };
        }
    },
    pixel: {
        sign: T => ({ near: [59, 52], far: [49, 56], lean: 4, hop: beat(T, 0.8) * 2 }),
        dress(k) {
            // edges that never finished being drawn
            const cols = ['#ff7ab8', '#5ad0e8', '#ffd84a', '#7ad88a', '#8a7af0'], dots = Array.from({ length: 14 }, (_, i) => k.lit(k.ground, rect(-2.2, -2.2, 2.2, 2.2), cols[i % 5], PEN * 0.35)); k.line(k.head, 'M32 27 L40 21', PEN * 1.6, '#a87a48'); k.lit(k.head, 'M31.6 29 l-4 1 l3 -4.4Z', '#ff7ab8', PEN * 0.4);
            const book = k.group(k.hand); k.fill(book, 'M-13 -4 L0 -1 L13 -5 L13 7 L0 11 L-13 7Z', '#fffdf4', PEN * 0.8); k.line(book, 'M0 -1 L0 11 M-10 0 L-3 1.6 M-10 3 L-3 4.6 M3 1.4 L10 -0.8 M3 4.6 L10 2.4', PEN * 0.5); k.line(book, 'M-13 7 L0 11 L13 7', PEN * 1.6, '#3a4d8a');
            const BIRD = ['00100', '01110', '11111', '10101'], CAT = ['1001', '1111', '1111', '0110'], FISH = ['01101', '11111', '01101'], px = (m, s) => m.map((r, y) => [...r].map((v, x) => v === '1' ? rect((x - r.length / 2) * s, (y - m.length / 2) * s, (x + 1 - r.length / 2) * s, (y + 1 - m.length / 2) * s) : '').join('')).join(' '), out = k.flock(k.over, 3, i => px([BIRD, CAT, FISH][i], 3.4), ['#ff7ab8', '#ffb84a', '#5ad0e8'], { rate: 0.4, w: PEN * 0.3 });
            return c => { dots.forEach((n, i) => { const u = (c.t * 0.16 + i / 14) % 1; at(n, 30 - u * 24 - (i % 3) * 3 - c.go * 8 * u, 50 + (i * 29) % 62 - u * 16, 1.1 - u * 0.8); vis(n, Math.sin(u * Math.PI)); }); at(book, 1, -2, 0.62 + c.sig * 0.5); out(c, (i, u) => [c.nh[0] - 16 + i * 17, c.nh[1] - 12 - u * 40, 0.5 + u * 0.8, Math.sin(u * 9 + i) * 9]); };
        }
    },
    yaji_kita: {
        sign: T => ({ near: [58, 22 + wob(T, 2) * 3], far: [33, 60], hop: beat(T, 2) * 5, nearPref: [1, 0.3], lean: -8 }),
        dress(k) {
            const st = k.flock(k.ground, 8, oval(0, 0, 3, 1.6), ['#8a7a60'], { rate: 0.35 }), cloak = k.fill(k.back, '', '#c94a3a', PEN * 0.9), z = k.line(k.back, '', PEN * 0.7, '#fdf0d8'), ex = k.flock(k.over, 4, 'M-1.6 -6 L1.6 -6 L0.8 2 L-0.8 2Z M0 5.6 l0.1 0', ['#d94a3a'], { rate: 1 });
            return c => { const w = Math.sin(c.t * 1.7) * 2 + c.wind * 5 + c.go * 6; cloak.setAttribute('d', `M44 44 Q30 42 27 56 Q${f(22 - w)} 76 ${f(18 - w * 1.4)} 98 L${f(34 - w * 0.4)} 98 L40 60Z`); z.setAttribute('d', `M30 54 Q${f(27 - w * 0.6)} 74 ${f(24 - w)} 96 M35 52 Q${f(32 - w * 0.4)} 74 ${f(30 - w * 0.6)} 97`); st(c, (i, u) => { const a = i / 8 * TAU; return [41 + Math.cos(a) * 34, 122 + Math.sin(a) * 6, 1]; }); ex(c, (i, u) => [34 + i * 8, 6 - u * 10, 1, (i - 1.5) * 14]); };
        }
    },
    kita: { sign: T => ({ near: [50, 30], far: [36, 60], lean: 12 }), dress: null },
    yami: {
        sign: T => ({ near: [58, 50], far: [48, 54], lean: -7, rock: 0 }),
        dress(k) {
            const tail = k.line(k.ground, '', 6.4), tailIn = k.line(k.ground, '', 4, '#2a2730'), gourd = k.fill(k.ground, 'M-3 -10 Q-7 -5 -3.6 -1 Q-9 4 -5 10 Q0 14 5 10 Q9 4 3.6 -1 Q7 -5 3 -10Z', '#8ac8ff', PEN * 0.7), lamp = k.lamp(30, true);
            const g = k.head; k.fill(g, 'M30 33 Q29 26 31.4 24 L31 13 L38 20 Q42 18.8 46 20 L53 13 L52.4 24 Q55 27 53.6 33 Q51 42 41.8 42 Q32.6 42 30 33Z', '#2a2730', PEN); k.lit(g, 'M33 17.6 L36.6 21.4 L33.4 23Z M51 17.6 L47.4 21.4 L50.6 23Z', '#e88aa8', 0); const eyes = k.lit(g, '', '#ffe23a', PEN * 0.4); k.line(g, 'M34 35 L25 33 M34 37 L25.6 38.6 M50 35 L59 33 M50 37 L58.4 38.6', PEN * 0.5, '#bdb8c8'); k.lit(g, 'M40.6 34.6 L44 34.6 L42.3 36.6Z', '#e88aa8', 0);
            k.fill(k.front, 'M33 60 L48 60 L48 63 L33 63Z', '#8a5ac8', PEN * 0.5); const book = k.group(k.hand); k.fill(book, 'M-10 -9 L8 -11 L9 7 L-9 9Z', '#3a68c8', PEN * 0.8); k.line(book, 'M-6 -4 L4 -5 M-6 0 L4 -1', PEN * 0.8, '#ffe28a'); const dots = k.group(k.over), dd = [0, 1, 2].map(i => k.fill(dots, oval(62 + i * 7, 18, 2.2), '#2a2730', 0));
            return c => { const s = c.sig, sw = Math.sin(c.t * (1.1 + s * 3)) * (5 + s * 5), x = 14 + sw, y = 66 - s * 16, d = `M33 ${f(c.hy + 6)} Q${f(16 + sw * 0.3)} ${f(c.hy + 26)} ${f(10 + sw * 0.5)} ${f(c.hy + 8)} Q${f(5 + sw)} ${f(y + 14)} ${f(x)} ${f(y)}`; tail.setAttribute('d', d); tailIn.setAttribute('d', d); at(gourd, x, y - 8, 1, sw * 1.5); lamp([x, y - 6], 0.2 + c.lamp * 0.9); const blink = Math.sin(c.t * 0.8 + 1) > 0.99 || (s > 0.3 && c.T > 0.8 && c.T < 2); eyes.setAttribute('d', blink ? 'M34.6 30.6 q3 1.8 6 0 q-3 0.4 -6 0Z M44 30.6 q3 1.8 6 0 q-3 0.4 -6 0Z' : `${oval(37.6, 30, 3, 3.4)} ${oval(47, 30, 3, 3.4)} ${oval(38.4, 30, 0.7, 2.6)} ${oval(47.8, 30, 0.7, 2.6)}`); eyes.setAttribute('fill-rule', 'evenodd'); vis(book, 0.0 + s); dd.forEach((n, i) => vis(n, s * clamp(c.T * 2 - i * 0.6, 0, 1))); };
        }
    },
    kitsune: {
        sign: T => ({ near: [58, 40 - beat(T, 0.9) * 5], far: [30, 56], lean: 2 }),
        dress(k) {
            const tail = k.group(k.ground); const tl = k.fill(tail, '', '#e08a3e', PEN), tip = k.lit(tail, '', '#fff3d0', PEN * 0.7), lamp = k.lamp(22);
            const g = k.head; k.fill(g, 'M31 30 L30 14 L38.4 21 Q42 19.8 45.6 21 L51.6 13 L52 27 Q54 30 60 34.6 Q61.4 37 57 38 Q50 41.6 42 41.6 Q32.6 40.6 31 30Z', '#e08a3e', PEN); k.fill(g, 'M35 36 Q44 34 58 35.4 Q58.6 38 55 38.6 Q48 41.6 42 41.4 Q37 40.6 35 36Z', '#fff6e4', PEN * 0.4); k.lit(g, 'M32.4 18.4 L36.4 22 L33 25Z M50 17.4 L47 22 L50.4 23.6Z', '#4a2f22', 0); k.lit(g, oval(59.4, 35.4, 1.7, 1.4), '#2c2a2a', 0); const eye = k.line(g, 'M43 30.6 q2.6 -2.6 5 0', PEN * 1.1);
            const sc = k.fill(k.front, 'M32 42 Q41 50 51 42.6 L51.6 48 Q41.6 55 31.6 47.6Z', '#c8504a', PEN * 0.8), sc2 = k.fill(k.back, '', '#c8504a', PEN * 0.8); k.line(k.front, 'M36 47 l1 4 M41 48.6 l0.4 4 M46 47 l-0.4 4', PEN * 0.7, '#ffe0b0'); k.fill(k.hand, oval(0.4, 0.6, 3.2, 2.8), '#e08a3e', PEN * 0.6); const mit = k.fill(k.over, 'M-3.6 -3 Q0 -5.4 3.8 -3 Q5 2 2.6 4.4 L-2.6 4.4 Q-5 2 -3.6 -3Z M3.6 -2 q3 0 2 3', '#f0e2c0', PEN * 0.8), coin = k.lit(k.over, oval(0, 0, 4.4), '#f5cc4a', PEN * 0.8);
            return c => { const s = Math.sin(c.t * 1.5) * 4 + c.wind * 3 - c.go * 4 + c.sig * wob(c.T, 2) * 5, y = c.hy; tl.setAttribute('d', `M33 ${f(y + 2)} Q20 ${f(y + 18)} ${f(8 + s * 0.6)} ${f(y + 4)} Q${f(-3 + s)} ${f(y - 14)} ${f(8 + s)} ${f(y - 30)} Q${f(20 + s * 0.8)} ${f(y - 18)} 22 ${f(y - 4)} Q26 ${f(y + 4)} 33 ${f(y - 6)}Z`); tip.setAttribute('d', `M${f(2.4 + s)} ${f(y - 19)} Q${f(3 + s)} ${f(y - 25)} ${f(8 + s)} ${f(y - 30)} Q${f(15 + s)} ${f(y - 24)} ${f(17 + s * 0.9)} ${f(y - 17)} l-4 -3 l-3.6 4 l-3 -4Z`); tip.setAttribute('fill', c.lamp > 0.4 ? '#ffd86a' : '#fff3d0'); lamp([8 + s, y - 22], c.lamp); sc2.setAttribute('d', `M34 44 Q${f(24 - s)} 48 ${f(20 - s * 1.5)} ${f(58 + Math.abs(s))} L${f(25 - s * 1.4)} ${f(62 + Math.abs(s))} Q${f(29 - s)} 54 37 49Z`); at(mit, c.fh[0], c.fh[1], 1, 0); const u = (c.T * 0.9) % 1; at(coin, c.nh[0] + 1, c.nh[1] - 5 - Math.sin(u * Math.PI) * 32 * c.sig, 1); coin.setAttribute('transform', coin.getAttribute('transform').replace(/scale\([^)]*\)/, `scale(${f(Math.cos(c.T * 14) || 0.1)} 1)`)); vis(coin, c.sig); eye.setAttribute('d', c.sig > 0.4 ? 'M43 30.6 q2.6 -2.6 5 0' : oval(45.4, 30, 1.2, 1.7)); sc.setAttribute('transform', ''); };
        }
    },
    zashiki: {
        sign: T => ({ near: [56, 38 - beat(T, 1.6) * 5], far: [28, 38 - beat(T + 0.31, 1.6) * 5], hop: beat(T, 1.6) * 8, farPref: [-1, 0.4], nearPref: [1, 0.4], fade: T > 1.15 && T < 1.95 ? 1 : 0 }),
        dress(k) {
            const aura = k.line(k.ground, 'M24 116 Q16 80 24 44 Q24 14 42 13 Q60 14 60 44 Q66 80 58 116', PEN * 1.2, '#ff9a3a'), balls = [0, 1, 2].map(i => { const g = k.group(k.over); k.fill(g, oval(0, 0, 4.4), ['#ffd84a', '#5ab8a0', '#f08ab0'][i], PEN * 0.7); k.line(g, 'M-4 -1 Q0 2 4 -1 M0 -4.4 Q-2 0 0 4.4', PEN * 0.45); return g; }); k.fill(k.head, `${oval(38.6, 36, 1.5, 0.9)} ${oval(45.4, 36, 1.5, 0.9)}`, '#ff9a8a', 0); const smile = k.line(k.head, 'M40.8 36.6 q1.6 1.8 3.2 0', PEN * 0.7); k.fill(k.head, 'M42 26.4 q-5 -5 -6 0 q1 4 6 0.6 q5 3.4 6 -0.6 q-1 -5 -6 0Z', '#ffd84a', PEN * 0.6); const feet = k.flock(k.ground, 6, oval(0, 0, 2.4, 1.4), ['#ff9a3a'], { rate: 0.7, w: 0 }), obi = k.fill(k.back, '', '#f0a83a', PEN * 0.8);
            return c => { aura.setAttribute('transform', `translate(${f(Math.sin(c.t * 2.2) * 1.6)} 0)`); vis(aura, 0.25 + c.lamp * 0.35 + c.sig * 0.4); balls.forEach((g, i) => { if (c.sig < 0.05) { at(g, c.nh[0] + 1 + (i - 1) * 4, c.nh[1] + (i === 1 ? -3 : 2), 0.75); vis(g, i === 1 ? 1 : 0.0); return; } const u = (c.T * 0.8 + i / 3) % 1, x = lerp(c.fh[0], c.nh[0], u); at(g, x, Math.min(c.fh[1], c.nh[1]) - 4 - Math.sin(u * Math.PI) * 34, 1, u * 300); vis(g, 1); }); const w = Math.sin(c.t * 1.9) * 2 + c.go * 5; obi.setAttribute('d', `M33 60 Q${f(20 - w)} 56 ${f(19 - w)} 66 Q24 68 33 65Z M33 63 Q${f(22 - w)} 74 ${f(24 - w)} 84 L${f(30 - w)} 82 Q32 72 35 66Z`); feet(c, (i, u) => [70 + i * 9, 121 + (i % 2) * 4, 1]); smile.setAttribute('stroke-width', f(PEN * (0.7 + c.sig * 0.5))); };
        }
    },
    human: {
        sign: T => ({ near: [54, 28 + wob(T, 0.4)], far: [50, 60], nearPref: [1, 0.4], lean: -2 }),
        dress(k) {
            // a hood, a trunk with no labels, and a door that is only an outline
            k.fill(k.head, 'M32.4 44 Q29.6 22 41 20 Q53 21 50.6 36 L48.4 43 Q46 36 47 32 Q46 26 41 26.6 Q36.4 28 37 36 Q37 42 34 46Z', '#2a3c66', PEN * 0.9); k.fill(k.back, 'M8 62 L31 60 L32 80 L9 82Z', '#a8683a', PEN * 0.9); k.line(k.back, 'M14 61.6 L15 81.4 M26 60.4 L27 80.4 M15 61 Q20 54 25 60', PEN * 0.8); k.line(k.front, 'M33 58 q4 3 7 0 q-6 -7 -3.4 -1 M40 58 q4 3 7.4 -1 q-4 -5 -4 1', PEN * 0.9, '#e8b8c0');
            const door = k.group(k.ground); k.line(door, 'M-16 120 L-16 14 Q8 -2 32 14 L32 120', PEN * 1.4, '#8a7ae8'); const inner = k.lit(door, 'M-13 118 L-13 17 Q8 3 29 17 L29 118Z', '#cfc8ff', 0), stars = k.lit(door, [[-4, 40], [14, 28], [20, 62], [2, 80], [-6, 104], [22, 98]].map(([x, y]) => `M${x} ${y - 4} l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1 l3 -1Z`).join(' '), '#fff6c0', 0), count = ['一', '二', '三'].map((s, i) => { const n = el('text', { 'font-size': 11, 'text-anchor': 'middle', fill: 'currentColor', stroke: 'none' }, k.over); n.textContent = s; return n; });
            return c => { door.setAttribute('transform', `translate(${f(33)} ${f(120 * (1 - (0.6 + c.sig * 0.4)))}) scale(${f(0.6 + c.sig * 0.4)})`); vis(door, c.sig); inner.setAttribute('opacity', '0.55'); stars.setAttribute('opacity', f(0.6 + 0.4 * Math.sin(c.t * 4))); count.forEach((n, i) => { const u = c.T - 0.4 - i * 0.6; n.setAttribute('x', f(62 + i * 11)); n.setAttribute('y', f(26 - clamp(u, 0, 1) * 6)); vis(n, c.sig * clamp(u * 3, 0, 1)); }); };
        }
    },
    otohime: {
        sign: T => ({ near: [58, 32 + wob(T, 0.5) * 4], far: [22, 34 - wob(T, 0.5) * 4], farPref: [-1, 0.4], nearPref: [1, 0.4], lean: -3 }),
        dress(k) {
            // the stole that floats as if the street were water
            const st = k.fill(k.ground, '', '#a8ecec', PEN * 0.8), st2 = k.fill(k.over, '', '#a8ecec', PEN * 0.8); k.fill(k.head, 'M37 27 Q29 17 34.6 12 Q40.6 11 40.6 21 Q42 10 49 11.6 Q54 17 45.6 27 Q41 24 37 27Z', '#231f28', PEN * 0.6); k.line(k.head, 'M37 25.4 Q41.4 22.6 46 25.4', PEN * 1.7, '#f0c64a'); k.lit(k.head, `${oval(41.4, 21, 2.2)} ${oval(33, 27.6, 1.4)} ${oval(49.6, 27.6, 1.4)}`, '#ff7a6a', PEN * 0.5);
            const fish = [0, 1, 2].map(i => { const g = k.group(k.over); k.fill(g, 'M7 0 Q0 -6 -7 0 L-12 -4 L-11 0 L-12 4 L-7 0 Q0 6 7 0Z', ['#ff8a5a', '#ffd84a', '#5ab8e8'][i], PEN * 0.7); k.lit(g, oval(3.4, -1, 0.9), '#2c2a2a', 0); return g; }), bub = k.flock(k.over, 8, i => oval(0, 0, 2 + i % 3), ['#dffaff'], { rate: 0.6 }), lamp = k.lamp(34, true), box = k.fill(k.hand, 'M-6 -9 L6 -9 L6 0 L-6 0Z', '#2c2a2a', PEN * 0.7); k.line(k.hand, 'M-6 -4.6 L6 -4.6 M0 -9 L0 0 M0 -9 q-4 -5 -4 -1 q2 2 4 1 q4 -5 4 -1 q-2 2 -4 1', PEN * 0.9, '#ff7a6a');
            return c => { const a = Math.sin(c.t * 1.1) * 4 + c.go * 5, b = Math.cos(c.t * 0.9) * 4, u = c.sig * 6; st.setAttribute('d', `M35 58 Q${f(8 - a)} ${f(66 + b)} ${f(12 - a)} ${f(30 - u)} Q${f(20)} ${f(-6 - u + b)} 41 ${f(-4 - u)} Q${f(64)} ${f(-6 - u - b)} ${f(68 + a)} ${f(28 - u)} L${f(63 + a)} ${f(29 - u)} Q60 ${f(1 - u - b)} 41 ${f(1 - u)} Q24 ${f(1 - u + b)} ${f(17 - a)} ${f(31 - u)} Q${f(14 - a)} ${f(58 + b)} 36 52Z`); st2.setAttribute('d', `M${f(63 + a)} ${f(28 - u)} Q${f(72 + b)} ${f(58)} ${f(62 + a)} ${f(86 + b)} L${f(70 + a)} ${f(88 + b)} Q${f(79 + b)} 58 ${f(68 + a)} ${f(28 - u)}Z`); fish.forEach((g, i) => { const q = c.T * 1.6 + i * TAU / 3, x = 42 + Math.cos(q) * 34, y = 40 + Math.sin(q) * 13; g.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${Math.sin(q) > 0 ? -1 : 1} 1)`); vis(g, c.sig); }); bub(c, (i, v) => [10 + i * 9 + Math.sin(v * 7 + i) * 3, 112 - v * 96, 1]); lamp([42, 50], c.sig * 0.7 + c.lamp * 0.35); box.setAttribute('transform', ''); };
        }
    },
    ryugu_nayotake: {
        sign: T => ({ near: [57, 40 + wob(T, 0.6) * 2], far: [52, 52], lean: 7 }),
        dress(k) {
            const b = k.group(k.over); k.fill(b, 'M-3.6 60 L-3.6 -34 L4.4 -39 L4.4 60Z', '#7fae4a', PEN * 0.8); k.line(b, 'M-4.6 -14 L5.4 -14 M-4.6 12 L5.4 12 M-4.6 38 L5.4 38', PEN * 1.2); k.fill(b, 'M4 -14 Q14 -24 22 -21 Q14 -14 4 -13Z M4 12 Q15 4 21 9 Q13 15 4 13Z M-3.6 -14 Q-12 -26 -18 -23 Q-13 -15 -3.6 -13Z', '#9fd05a', PEN * 0.6); const node = k.lit(b, 'M-2.6 -11 L3.4 -11 L3.4 9 L-2.6 9Z', '#ffe88a', PEN * 0.5), lamp = k.lamp(34);
            const pin = k.group(k.head); k.fill(pin, 'M33 27 L50 20 L51 23 L34 30Z', '#9fd05a', PEN * 0.7); k.lit(pin, 'M41 23.6 L45.6 21.6 L46.6 24.6 L42 26.6Z', '#ffe88a', PEN * 0.5); k.line(pin, 'M50 21.6 Q55 25 53 31', PEN * 0.6); k.lit(pin, oval(53, 32.4, 1.7), '#9b87c4', PEN * 0.5);
            const moon = k.lit(k.ground, 'M10 -27 A28 28 0 1 1 -10 -27 A24 24 0 1 0 10 -27Z', '#fff0a8', PEN * 0.6), tiny = k.group(k.over); k.fill(tiny, 'M-4 6 Q-5 -3 0 -4 Q5 -3 4 6Z', '#f08ab0', PEN * 0.6); k.fill(tiny, oval(0, -7.4, 3.4), '#fdf6ec', PEN * 0.6); k.fill(tiny, 'M-3.6 -6 Q-4.6 -12 0 -12 Q4.6 -12 3.6 -6 Q0 -10 -3.6 -6Z', '#231f28', 0); const lt = k.flock(k.over, 6, spark(3.4), ['#fff0a8', '#ffe06a'], { rate: 0.7 });
            return c => { at(b, c.nh[0], 60, 1); node.setAttribute('fill', c.sig > 0.2 || c.lamp > 0.4 ? '#ffe04a' : '#f6efc0'); lamp([c.nh[0], c.nh[1]], c.sig * 0.8 + c.lamp * 0.8); pin.setAttribute('transform', `rotate(${f(Math.sin(c.t * 1.6) * 2 + c.sig * wob(c.T, 2) * 6)} 42 25)`); at(moon, 40, 38, 0.7 + c.sig * 0.45, 12); vis(moon, c.sig * 0.95); at(tiny, c.nh[0] + 15, c.nh[1] - 12 - Math.sin(clamp(c.T, 0, 1) * Math.PI / 2) * 12 + Math.sin(c.t * 3), c.sig * 1.1); vis(tiny, c.sig); lt(c, (i, u) => [c.nh[0] - 16 + i * 7, c.nh[1] + 4 - u * 44, 1, u * 90]); };
        }
    },
    eyevoid: {
        sign: T => ({ near: [58, 48], far: [23, 48], farPref: [-1, 0.5], nearPref: [1, 0.5] }),
        dress(k) {
            // a star scroll that goes all the way round; she herself does not move
            const train = k.fill(k.ground, '', '#f6f3fa', PEN * 0.9), hem = k.line(k.ground, '', PEN * 1.4, '#b79ae8'), a0 = k.fill(k.ground, '', '#2a2f6a', PEN * 0.7), a1 = k.fill(k.over, '', '#2a2f6a', PEN * 0.7), dots = Array.from({ length: 12 }, (_, i) => k.lit(i % 2 ? k.over : k.ground, spark(3), i % 3 ? '#fff3c0' : '#66f0ff', 0)); ['#ff5a5a', '#ffd84a', '#5ac88a', '#5a9af0', '#b07af0'].forEach((c0, i) => k.line(k.front, `M${f(44 + i * 0.9)} 60 Q${f(48 + i * 2.2)} 72 ${f(45 + i * 3)} 86`, PEN * 0.9, c0));
            k.fill(k.head, 'M36.4 28 L38 19.6 L40.4 25 L42.8 17 L44.6 25 L48 20.4 L47.4 28.6 Q42 25.6 36.4 28Z', '#e0c060', PEN * 0.6); const glint = k.lit(k.head, spark(3.4), '#66f0ff', 0), lamp = k.lamp(40, true), but = k.lit(k.over, '', '#bff6ff', PEN * 0.5);
            const band = (cy, rx, ry, h, up) => `M${f(41 - rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 0 ${up ? 1 : 0} ${f(41 + rx)} ${f(cy)} L${f(41 + rx)} ${f(cy + h)} A${f(rx)} ${f(ry)} 0 0 ${up ? 0 : 1} ${f(41 - rx)} ${f(cy + h)}Z`;
            return c => { const w = Math.sin(c.t * 0.7) * 1.4 + c.go * 5; train.setAttribute('d', `M33 72 Q${f(20 - w)} 92 ${f(-2 - w)} 120 Q18 123 44 117 L44 74Z`); hem.setAttribute('d', `M${f(-1 - w)} 118 Q18 121 42 115`); const s = c.sig, cy = 84 - s * 26, rx = 20 + s * 22, ry = 5 + s * 5; a0.setAttribute('d', band(cy, rx, ry, 12, true)); a1.setAttribute('d', band(cy, rx, ry, 12, false)); vis(a0, s); vis(a1, s * 0.94); dots.forEach((n, i) => { const q = c.T * 0.9 + i / 12 * TAU, front = Math.sin(q) > 0; at(n, 41 + Math.cos(q) * rx, cy + 6 + Math.sin(q) * ry, 0.9); vis(n, s * (front === !!(i % 2) ? 1 : 0)); }); at(glint, 45, 32.4, 0.6 + 0.4 * Math.max(0, Math.sin(c.t * 0.9)) + s * 0.8, 0); lamp([45, 34], c.lamp * 0.45 + s * 0.6); const bx = 60 + Math.sin(c.t * 0.7) * 7, by = 14 + Math.sin(c.t * 1.1) * 4, fl = Math.abs(Math.sin(c.t * 7)); but.setAttribute('d', `M${f(bx)} ${f(by)} q${f(-6 * fl - 1)} -7 ${f(-7 * fl - 1)} 0 q0 5 ${f(7 * fl + 1)} 2 q${f(6 * fl + 1)} 4 ${f(7 * fl + 1)} -2 q-1 -7 ${f(-7 * fl - 1)} 0Z`); };
        }
    },
    // ---------------------------------------------------------------- 天守・百合
    tenshu_momoroku: {
        sign: T => ({ near: [57, 42 + beat(T, 2) * 9], far: [52, 56], lean: 9 }),
        dress(k) {
            const l = k.group(k.back), jaw = k.group(l); k.fill(jaw, 'M5 60 L31 60 L30 69 Q18 74 7 69Z', '#c8352c', PEN * 0.9); k.lit(jaw, seqTeeth(7, 61, 24, 1), '#fff8e4', PEN * 0.4); k.fill(l, 'M3 58 Q-1 42 10 35 Q20 30 30 36 Q37 44 33 58Z', '#d8402f', PEN); k.fill(l, 'M2 44 Q-7 36 -3 28 Q6 27 11 35Z M24 33 Q31 25 38 28 Q40 37 34 43Z', '#c8352c', PEN * 0.8); k.lit(l, `${oval(12, 46, 4.6, 5)} ${oval(25, 46, 4.6, 5)}`, '#ffe28a', PEN * 0.8); k.lit(l, `${oval(13, 47, 1.6)} ${oval(26, 47, 1.6)}`, '#2c2a2a', 0); k.line(l, 'M6 39.6 q5 -4 10 -1 M21 38.4 q5 -3 10 1.6', PEN * 1.8, '#f0c64a'); k.fill(l, 'M15 52 Q18.4 49.6 22 52 L21 56 L16 56Z', '#f0c64a', PEN * 0.6); k.lit(l, seqTeeth(7, 58, 24, -1), '#fff8e4', PEN * 0.4); const mane = k.line(l, '', PEN * 1.6, '#fdfaf2');
            const chips = k.flock(k.over, 8, 'M-3 0 q3 -4 5 0 q-2 2 -5 0Z', ['#e8c080', '#c99a62'], { rate: 1.5 }), wood = k.fill(k.over, 'M53 62 L66 60 L68 70 L55 72Z', '#e0b478', PEN * 0.8);
            return c => { const o = c.sig * Math.abs(wob(c.T, 1.4)) * 9 + Math.max(0, Math.sin(c.t * 0.5) - 0.96) * 60; jaw.setAttribute('transform', `translate(0 ${f(o)})`); const w = Math.sin(c.t * 1.8) * 2 + c.go * 4; mane.setAttribute('d', `M8 36 Q${f(-2 - w)} 42 ${f(-6 - w)} 54 M12 34 Q${f(1 - w)} 30 ${f(-9 - w)} 40 M18 32 Q${f(10 - w)} 24 ${f(0 - w)} 24`); vis(wood, c.sig); chips(c, (i, u) => [60 + Math.cos(i * 1.9) * 20 * u, 58 - Math.abs(Math.sin(i * 1.3)) * 22 * u + u * u * 22, 1, u * 260]); };
        }
    },
    tenshu_yurimori: {
        sign: T => ({ near: [59, 62], far: [47, 66], lean: 19 + wob(T, 0.4) * 2 }),
        dress(k) {
            // the bud that walks after them, and opens when it is spoken to
            const g = k.group(k.ground), stem = k.line(g, '', PEN * 2, '#6a9a4a'), lf = k.fill(g, 'M14 116 Q4 104 -2 106 Q2 116 14 118Z M14 114 Q22 100 28 104 Q25 114 14 117Z', '#7fb85a', PEN * 0.7), bud = k.group(g), pet = [-2, -1, 0, 1, 2].map(i => k.fill(bud, 'M0 0 Q-6 -9 0 -21 Q6 -9 0 0Z', i % 2 ? '#fff3f6' : '#fffdf4', PEN * 0.7)), core = k.lit(bud, 'M0 0 L-4 -12 M0 0 L0 -14 M0 0 L4 -12', 'none', PEN * 0.9), lamp = k.lamp(26); core.setAttribute('stroke', '#e0a03a');
            k.fill(k.hand, 'M-1.4 -4 L1.4 -4 L1 14 Q6 17 5 22 Q0 27 -5 22 Q-6 17 -1 14Z', '#f0e6f0', PEN * 0.7); k.line(k.head, 'M44 25.6 Q46 14 54 13', PEN * 1.2, '#6a9a4a'); k.fill(k.head, 'M54 13 Q49 5 55 2 Q58 5 58.4 8 Q62 5 65 9 Q62 16 54 13Z', '#fffdf4', PEN * 0.7); const dew = k.flock(k.over, 6, 'M0 -3 Q3 1 0 3 Q-3 1 0 -3Z', ['#9ad8f0'], { rate: 1.3 }), pol = k.flock(k.over, 6, oval(0, 0, 1.8), ['#ffd84a'], { rate: 0.6, w: PEN * 0.3 });
            return c => { const s = c.sig, x = 14 + Math.sin(c.t * 0.9) * 2 + c.go * Math.sin(c.phase * TAU * 2) * 3, y = 96 - s * 12; stem.setAttribute('d', `M14 121 Q${f(12)} ${f(110)} ${f(x)} ${f(y)}`); at(bud, x, y, 0.8 + s * 0.3, Math.sin(c.t * 0.9) * 5 + 8); pet.forEach((n, i) => n.setAttribute('transform', `rotate(${f((i - 2) * (5 + s * 36))}) scale(${f(0.8 + s * 0.25)})`)); vis(core, s); lamp([x, y - 8], c.lamp * 0.7 + s * 0.4); lf.setAttribute('transform', `rotate(${f(Math.sin(c.t * 1.2) * 3)} 14 118)`); dew(c, (i, u) => [c.nh[0] - 4 + i * 2, c.nh[1] + 24 + u * 24, 1]); pol(c, (i, u) => [x + Math.sin(i * 2 + u * 5) * 14, y - 14 - u * 26, 1]); };
        }
    }
};

function seqTeeth(x, y, w, dir) { const n = 5, s = w / n; return Array.from({ length: n }, (_, i) => `M${f(x + i * s)} ${y} L${f(x + (i + 0.86) * s)} ${y} L${f(x + (i + 0.43) * s)} ${f(y + dir * 4)}Z`).join(' '); }
export const PAPER_COLOUR = PAPER;
