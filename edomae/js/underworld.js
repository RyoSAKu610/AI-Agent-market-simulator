// 江戸前 Edomae — the cut-away earth under the sixteen places that are not Edo: what each of them
// keeps beneath the street. Bands of its own soil, burrows and vaults, tunnels with something
// running through them, and sleepers that stir when they are touched.
//
// drawUnder(o) draws into the place's ring frame. `at(u, d)` gives a group standing at street
// position u (from the place's left end) and depth d below the street line, x along the street,
// y downward. Moving things go through o.anim and are only run while the place is in view.

import { el, f, pt } from './lib/ink.js';
import { lerp } from './lib/motion.js';
import { SP, P, M, F, G, rect, oval } from './kit.js';

const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

export function drawUnder({ g, gl, entry, rnd, R, toy, anim }) {
    const span = entry.s1 - entry.s0, spec = UNDER[entry.family];
    if (!spec) return;
    const ring = (u, d) => { const a = u / R, r = R - d; return [Math.sin(a) * r, -Math.cos(a) * r]; };
    const place = (u, d) => `rotate(${f(u / R * 57.29578)}) translate(0 ${f(-(R - d))})`;
    const api = {
        rnd, span, gl, toy, anim, place,
        at: (u, d, parent = g) => el('g', { transform: place(u, d) }, parent),
        /** a band of soil between two depths, its edges wavering */
        band(d0, d1, mat, { wave = 2, ink = 0.5, op = 1 } = {}) {
            const top = [], bot = [], n = Math.ceil(span / 14), ph = rnd() * 6;
            const edge = (d, u, k) => d + Math.sin(u * 0.045 + ph + k) * wave + Math.sin(u * 0.13 + k * 2) * wave * 0.4;
            for (let i = 0; i <= n; i++) { const u = span * i / n; top.push(pt(ring(u, edge(d0, u, 0)))); bot.unshift(pt(ring(u, edge(d1, u, 1.7)))); }
            const n0 = F(g, `M${top.join('L')}L${bot.join('L')}Z`, mat); if (op < 1) n0.setAttribute('opacity', op);
            if (ink) P(g, `M${top.join('L')}`, SP * ink).setAttribute('opacity', 0.6);
        },
        /** a tunnel the length of the place, with lining marks */
        tunnel(d0, d1, mat, lining = 'stoneD', step = 12) {
            api.band(d0 - 3, d1 + 3, lining, { wave: 0, ink: 0.7 }); api.band(d0, d1, mat, { wave: 0, ink: 0.7 });
            P(g, seq(Math.floor(span / step), i => { const u = (i + 0.5) * step; return `M${pt(ring(u, d0 - 3))} L${pt(ring(u, d0))} M${pt(ring(u + step / 2, d1))} L${pt(ring(u + step / 2, d1 + 3))}`; }).join(' '), SP * 0.45);
            P(g, 'M' + seq(Math.ceil(span / 20) + 1, i => pt(ring(Math.min(span, i * 20), d1 + 3))).join('L'), SP * 0.6);
        },
        /** scattered small marks through a band */
        strew(n, d0, d1, mat, draw, w = SP * 0.4) { M(g, seq(n, () => { const [x, y] = ring(rnd(8, span - 8), rnd(d0, d1)); return draw(x, y, rnd); }).join(' '), mat, w); },
        /** something that runs along a depth from end to end: node, speed in street units a second */
        runner(d, speed, { gap = 200, start = rnd() } = {}) {
            const node = G(g), light = el('ellipse', { rx: 46, ry: 20, fill: 'url(#e-warmglow)', opacity: 0 }, gl); let u = start * (span + gap), boost = 0;
            anim(e => { u += speed * (1 + boost) * e.dt; boost *= Math.exp(-e.dt * 1.2); const L = span + gap, x = ((u % L) + L) % L - gap / 2, off = x < -20 || x > span + 20; node.style.display = off ? 'none' : ''; light.style.display = off ? 'none' : ''; if (!off) { const tr = place(x, d); node.setAttribute('transform', tr); light.setAttribute('transform', tr); light.setAttribute('opacity', f(e.lamp * 0.8)); } });
            return { node, light, hurry(k) { boost = k; } };
        }
    };
    api.cave = (q, w, h, mat = 'kuro') => M(q, `M${-w / 2} 4 Q${f(-w / 2 - 3)} ${f(-h * 0.62)} ${f(-w * 0.2)} ${f(-h)} Q${f(w * 0.16)} ${f(-h - 4)} ${f(w * 0.36)} ${f(-h * 0.8)} Q${f(w / 2 + 4)} ${f(-h * 0.4)} ${w / 2} 4 Q0 8 ${-w / 2} 4Z`, mat, SP * 0.8);
    api.glow = (q, x, y, r, id = 'e-warmglow') => { const n = el('circle', { cx: x, cy: y, r, fill: `url(#${id})`, opacity: 0, transform: q.getAttribute('transform') }, gl); anim(e => n.setAttribute('opacity', f(e.lamp * 0.8))); return n; };
    api.zzz = (q, x, y) => { const n = seq(3, () => P(q, 'M0 0 l4 0 l-4 4 l4 0', SP * 0.7)); anim(e => n.forEach((z, i) => { const k = ((e.t / 4 + i / 3) % 1); z.setAttribute('transform', `translate(${f(x + k * 10 + Math.sin(k * 6) * 2)} ${f(y - k * 16)}) scale(${f(0.5 + k * 0.7)})`); z.setAttribute('opacity', f(Math.sin(k * Math.PI))); })); };
    /** pockets at even steps along the place, each drawn by the next of `kinds` */
    api.pockets = (kinds, d = 62, step = 112) => { const n = Math.max(kinds.length, Math.floor(span / step)); for (let i = 0; i < n; i++) kinds[i % kinds.length](api.at((i + 0.5) * span / n + rnd(-8, 8), d + rnd(-3, 3)), i); };
    spec(api);
}

const shard = (x, y, r) => `M${f(x - 4)} ${f(y)} l${f(r(1, 3))} ${f(-r(3, 5))} l${f(r(3, 5))} ${f(r(0, 2))} l1 ${f(r(2, 4))}Z`;
const pebble = (x, y, r) => oval(x, y, r(1.4, 3.6), r(1, 2.2));
const gem = (x, h, w) => `M${f(x - w)} 2 L${f(x - w * 0.8)} ${f(-h * 0.7)} L${f(x)} ${f(-h)} L${f(x + w * 0.8)} ${f(-h * 0.66)} L${f(x + w)} 2Z`;
const cog = (r, n) => seq(n * 4, i => { const a = i / (n * 4) * Math.PI * 2, k = i % 4 < 2 ? r : r * 0.82; return `${i ? 'L' : 'M'}${f(Math.cos(a) * k)} ${f(Math.sin(a) * k)}`; }).join(' ') + 'Z';
const roots = (a, x, n, dep, w = 1) => P(a, seq(n, i => { const s = (i - (n - 1) / 2) * 9; return `M${f(x + s * 0.3)} 0 q${f(s * 0.5)} ${f(dep * 0.3)} ${f(s)} ${f(dep * 0.6)} q${f(-s * 0.2)} ${f(dep * 0.2)} ${f(s * 0.4)} ${f(dep * 0.4)} M${f(x + s * 0.8)} ${f(dep * 0.4)} q${f(6)} ${f(dep * 0.1)} 11 ${f(dep * 0.32)}`; }).join(' '), SP * w);

const UNDER = {
    jomon(a) {
        a.band(24, 42, 'tsuchi'); a.band(42, 66, 'sand'); a.band(66, 96, 'itago');
        a.strew(26, 32, 80, 'beni', shard); a.strew(20, 34, 86, 'stone', pebble);
        a.pockets([
            q => { // a bear in its winter bed
                a.cave(q, 62, 27); const b = G(q); M(b, 'M-24 3 Q-26 -14 -8 -17 Q10 -20 19 -9 Q27 -7 25 1 Q14 5 -24 3Z', 'woodD', SP * 0.8); M(b, 'M13 -6 Q12 -13 17 -13 Q22 -13 21 -7Z', 'woodD', SP * 0.7); P(b, 'M17 -3 q2 1.4 4 0 M-10 -15 q-7 6 -4 16', SP * 0.6); a.zzz(q, 20, -16);
                const t = a.toy(b, '冬眠中のクマ', n => n < 3 ? 'むにゃ。……どんぐり。' : '寝返りをうった。春はまだ先らしい。'); a.anim(e => b.setAttribute('transform', `scale(1 ${f(1 + Math.sin(e.t * 1.1) * 0.03)}) rotate(${f(Math.sin(t.since * 5) * 6 * t.v)})`));
            },
            q => { M(q, 'M-9 4 Q-12 -10 -13 -15 L-15 -22 L-10 -19 L-7 -23 L-3 -19 L0 -24 L3 -19 L7 -23 L10 -19 L15 -22 L13 -15 Q12 -10 9 4Z', 'beni', SP * 0.8); P(q, 'M-12 -13 Q0 -10 12 -13 M-10 -6 q3 -3 5 0 t5 0 t5 0 t5 0', SP * 0.5); M(q, 'M18 3 Q14 -5 18 -10 L27 -9 Q30 -3 26 3Z', 'brick', SP * 0.7); },
            q => { // a jade vein, and the figure that watches it
                M(q, `${gem(-16, 20, 6)} ${gem(-5, 28, 7)} ${gem(6, 17, 5)}`, 'neonG', SP * 0.6); a.glow(q, -5, -12, 34, 'e-blueglow');
                const b = G(q); M(b, 'M20 4 L18 -6 Q12 -9 15 -13 L19 -11 Q15 -19 21 -23 Q28 -26 33 -22 Q38 -18 34 -11 L38 -13 Q41 -8 35 -6 L33 4Z', 'brick', SP * 0.7); const ey = M(b, `${oval(23.4, -17, 3, 2.2)} ${oval(30, -17, 3, 2.2)}`, 'cream', SP * 0.6); P(b, 'M20.6 -17 l5.6 0 M27.2 -17 l5.6 0', SP * 0.5);
                const t = a.toy(b, '埋もれた土偶', n => `${n * 1000}年ぶりに、まばたきをした。`); a.anim(() => ey.setAttribute('class', t.v > 0.1 ? 'm-neonC' : 'm-cream'));
            },
            q => { roots(q, 0, 5, 26, 1); M(q, `${oval(-14, 4, 3, 3.6)} ${oval(-8, 6, 3, 3.6)} ${oval(-11, 0, 3, 3.6)} ${oval(12, 5, 3, 3.6)}`, 'wood', SP * 0.6); }
        ]);
    },
    heian(a) {
        a.band(24, 38, 'tsuchi'); a.band(38, 60, 'sand'); a.band(60, 98, 'stone'); a.strew(22, 60, 92, 'stoneD', pebble);
        // the calculating water: a bamboo main under the avenue, beads of water moving along it
        a.band(44, 50, 'leaf', { wave: 0, ink: 0.7 }); for (let i = 0; i < 6; i++) { const r = a.runner(47, 16, { gap: 60, start: i / 6 }); M(r.node, 'M-5 0 Q0 -3 6 0 Q0 3 -5 0Z', 'water', SP * 0.4); r.light.remove(); }
        a.pockets([
            q => { // 水琴窟: a jar upside down, one drop, a long note
                M(q, 'M-15 5 Q-20 -12 -9 -22 L-3 -24 L3 -24 L9 -22 Q20 -12 15 5Z', 'brick', SP * 0.9); M(q, 'M-14 0 Q0 -3 14 0 L14.6 5 L-14.6 5Z', 'water', SP * 0.5); const drop = F(q, '', 'foam'), rings = P(q, '', SP * 0.5), hit = F(q, 'M-15 5 Q-20 -12 -9 -22 L9 -22 Q20 -12 15 5Z', 'cream'); hit.setAttribute('opacity', 0);
                const t = a.toy(hit, '水琴窟', n => ['ころん。', 'ころ、ろん。', 'いまの音は、ラとシのあいだ。'][(n - 1) % 3], { fall: 0.35 }); a.anim(e => { const k = t.v > 0 ? 1 - t.v : (e.t / 5) % 1, y = -22 + Math.min(1, k * 4) * 21; drop.setAttribute('d', k < 0.25 ? oval(0, y, 1.2, 1.8) : ''); rings.setAttribute('d', k >= 0.25 ? oval(0, 0, (k - 0.25) * 18, (k - 0.25) * 4) : ''); });
            },
            q => { M(q, seq(6, i => rect(-24 + i * 8, -20 + (i % 3) * 3, -19 + i * 8, 2)).join(' '), 'cream', SP * 0.5); P(q, seq(6, i => `M${-21.5 + i * 8} ${-16 + (i % 3) * 3} l0 3 m0 2 l0 4`).join(' '), SP * 0.8); },
            q => { // 百鬼: they keep to the dark, and count you
                a.cave(q, 66, 25); const ys = seq(6, i => { const c = G(q), x = -24 + i * 9.6; M(c, `M${f(x - 4)} 3 Q${f(x - 5)} ${-9 - (i % 3) * 4} ${f(x)} ${-10 - (i % 3) * 4} Q${f(x + 5)} ${-9 - (i % 3) * 4} ${f(x + 4)} 3Z`, ['lilac', 'teal', 'beni', 'cream', 'moss', 'gold'][i], SP * 0.6); return { e: F(c, `${oval(x - 1.6, -6 - (i % 3) * 4, 0.9, 1.2)} ${oval(x + 1.6, -6 - (i % 3) * 4, 0.9, 1.2)}`, 'neonY'), c }; });
                const t = a.toy(q, '百鬼夜行の楽屋', n => n % 2 ? 'しーっ。出番は子の刻。' : 'ひとり、足りない。……数えたのは誰？'); a.anim(e => ys.forEach((o, i) => o.c.setAttribute('transform', `translate(0 ${f(-Math.abs(Math.sin(e.t * 1.3 + i)) * 1.2 - Math.abs(Math.sin(t.since * 6 + i)) * 8 * t.v)})`)));
            }
        ]);
    },
    hiraizumi(a) {
        a.band(24, 40, 'tsuchi'); a.band(40, 64, 'sand'); a.band(64, 98, 'aki');
        a.strew(60, 30, 90, 'neonY', (x, y, r) => oval(x, y, r(0.8, 1.8), r(0.8, 1.6)), SP * 0.3);
        a.pockets([
            q => { M(q, 'M-34 6 L-22 -8 L-14 -4 L-4 -20 L4 -12 L12 -26 L16 -10 L28 -16 L20 0 L34 6 L14 4 L4 -4 L-4 -8 L-14 6Z', 'neonY', SP * 0.6); a.glow(q, 0, -8, 40); },
            q => { // the dragon asleep on the seam
                const b = G(q), body = M(b, '', 'gold', SP * 0.9), scale = P(b, '', SP * 0.45), head = G(b); M(head, 'M-8 0 Q-10 -9 0 -9 L11 -6 Q14 -3 10 0 L-2 3Z M-3 -8 L-9 -17 L-1 -9Z M2 -9 L-1 -17 L6 -8Z', 'gold', SP * 0.8); const eye = P(head, 'M2 -4 q2 1 4 0', SP * 0.7); P(head, 'M10 -3 q6 -3 9 1 M9 0 q5 2 7 6', SP * 0.5);
                const t = a.toy(b, '金脈の龍', n => n % 3 ? 'ごう、と寝息。町じゅうの金箔がふるえた。' : '薄目をあけて、「まだ平安か」。'); a.anim(e => { const k = Math.sin(e.t * 0.9) * 1.2 + Math.sin(t.since * 7) * 4 * t.v, y = i => Math.sin(i * 1.1 + e.t * 0.5) * (5 + k * 0.4) - 8, up = seq(9, i => `${-38 + i * 8} ${f(y(i) - 5 + Math.abs(i - 4) * 0.5)}`), dn = seq(9, i => `${26 - i * 8} ${f(y(8 - i) + 5 - Math.abs(4 - i) * 0.5)}`); body.setAttribute('d', `M-46 ${f(y(0))} L${up.join(' L')} L${dn.join(' L')}Z`); scale.setAttribute('d', seq(8, i => `M${-36 + i * 8} ${f(y(i) - 3)} q3 3 0 6`).join(' ')); head.setAttribute('transform', `translate(30 ${f(y(8.4))}) rotate(${f(-k)})`); eye.setAttribute('d', t.v > 0.2 ? oval(3, -4.6, 1.4, 1.6) : 'M1 -4 q2 1 4 0'); });
            },
            q => { a.cave(q, 50, 26); F(q, rect(-16, -12, 16, 3), 'gold'); M(q, seq(6, i => rect(-17 + (i % 3) * 11 + (i > 2 ? 4 : 0), i > 2 ? -11 : -4, -7 + (i % 3) * 11 + (i > 2 ? 4 : 0), i > 2 ? -5 : 3)).join(' '), 'gold', SP * 0.6); a.glow(q, 0, -8, 30); }
        ]);
    },
    sengoku(a) {
        a.band(24, 40, 'tsuchi'); a.band(40, 98, 'stoneD'); a.strew(26, 44, 90, 'stone', pebble); a.strew(30, 44, 92, 'neonC', (x, y) => `M${f(x - 2)} ${f(y)} l2 -3 l2 3 l-2 2Z`, SP * 0.3);
        a.pockets([
            q => { // the works that turn the whole province
                a.cave(q, 78, 30, 'room'); const w = [[-20, -10, 15, 11, 1], [5, -15, 11, 8, -1.36], [23, -5, 9, 7, 1.67]].map(([x, y, r, n, s], i) => { const c = G(q); M(c, cog(r, n), ['goldD', 'iron', 'copper'][i], SP * 0.7); M(c, oval(0, 0, r * 0.3, r * 0.3), 'cream', SP * 0.6); P(c, seq(4, k => { const b = k * 1.571; return `M${f(Math.cos(b) * r * 0.3)} ${f(Math.sin(b) * r * 0.3)} L${f(Math.cos(b) * r * 0.76)} ${f(Math.sin(b) * r * 0.76)}`; }).join(' '), SP * 0.8); return { c, x, y, s }; });
                const t = a.toy(q, '国を回す大歯車', n => n % 2 ? '速く回すと、一日が短くなる。' : '誰かが油をさしてくれている。', { fall: 0.25 }); let k = 0; a.anim(e => { k += e.dt * (12 + t.v * 300); w.forEach(o => o.c.setAttribute('transform', `translate(${o.x} ${o.y}) rotate(${f(k * o.s)})`)); });
            },
            q => { a.cave(q, 66, 24); M(q, `${rect(-25, -21, -21, 3)} ${rect(18, -19, 22, 3)} ${rect(-28, -23, 26, -19)}`, 'wood', SP * 0.7); const m = G(q); M(m, 'M-4 3 L-5 -7 Q0 -11 5 -7 L4 3Z', 'ai', SP * 0.7); M(m, oval(0, -11, 3, 3.4), 'cream', SP * 0.6); const arm = P(m, 'M3 -6 L11 -12 M6 -15 Q12 -14 15 -8', SP); a.glow(q, 0, -12, 26); const t = a.toy(m, '間歩の銀掘り', 'カン、カン。星みたいなのが一つ出た。'); a.anim(e => arm.setAttribute('transform', `rotate(${f(Math.max(0, Math.sin(e.t * (3 + t.v * 9))) * 46 - 30)} 3 -6)`)); M(q, `${gem(26, 12, 4)}`, 'neonC', SP * 0.5); },
            q => { P(q, 'M-26 0 Q-10 -16 4 -4 T34 -10', 3.4).style.stroke = 'var(--m-iron)'; M(q, `${rect(-6, 0, 6, 8)} ${rect(-9, -3, 9, 0)}`, 'iron', SP * 0.7); P(q, 'M-6 2 L6 4 M-6 5 L6 7', SP * 0.6); }
        ]);
    },
    meiji(a) {
        a.band(24, 34, 'tsuchi'); a.band(34, 98, 'sand'); a.tunnel(36, 60, 'kuro', 'brick', 9); a.strew(20, 72, 92, 'stone', pebble);
        // the first underground car: brass lamps, three compartments
        const r = a.runner(60, 42, { gap: 150, start: 0.4 }), c = G(r.node); seq(3, i => { const x = -48 + i * 33; M(c, `M${x} -2 L${x} -15 Q${x + 15} -21 ${x + 30} -15 L${x + 30} -2Z`, i === 2 ? 'shu' : 'pine', SP * 0.8); M(c, seq(4, k => rect(x + 3 + k * 6.6, -13, x + 7.6 + k * 6.6, -7)).join(' '), 'lit', SP * 0.4); M(c, `${oval(x + 6, -1, 2.4, 2.4)} ${oval(x + 24, -1, 2.4, 2.4)}`, 'iron', SP * 0.5); P(c, `M${x} -5 l30 0`, SP * 0.4); }); M(c, oval(50, -8, 2.4, 2.4), 'neonY', SP * 0.4);
        a.toy(c, '地下の雷車', n => { r.hurry(4); return n % 2 ? 'ちりん、ちりん。次は「あした」、「あした」。' : '運転手が帽子をとって会釈した。'; });
        for (let i = 0; i < Math.floor(a.span / 90); i++) { const q = a.at(45 + i * 90, 38); M(q, 'M-3 0 L3 0 L2 5 L-2 5Z', 'neonY', SP * 0.5); a.glow(q, 0, 5, 24); }
        a.pockets([q => M(q, `${rect(-14, -4, 14, 4)} ${rect(-10, -11, 6, -4)}`, 'wood', SP * 0.6), q => { M(q, 'M-20 2 Q0 -3 20 2 L20 7 Q0 2 -20 7Z', 'copper', SP * 0.6); }], 80, 130);
    },
    taisho(a) {
        a.band(24, 36, 'tsuchi'); a.band(36, 98, 'yamaD');
        a.pockets([
            q => { // the snow store: this winter's letters keep best in the cold
                a.cave(q, 76, 32, 'glass'); M(q, seq(9, i => { const c = i % 4, r = Math.floor(i / 4); return rect(-26 + c * 13 + r * 5, -8 - r * 9, -14 + c * 13 + r * 5, r ? -9 - (r - 1) * 9 + 1 : 1); }).join(' '), 'snow', SP * 0.6); const l = G(q); M(l, 'M-7 -5 L7 -5 L7 5 L-7 5Z', 'cream', SP * 0.7); P(l, 'M-7 -5 L0 1 L7 -5', SP * 0.6); M(l, oval(0, 1, 1.8, 1.8), 'shu', SP * 0.4);
                const t = a.toy(q, '雪室の手紙', n => ['「こちらは七月。そちらの雪をひとつ」。', '宛名がとけて、だれにでも届く。', '封を切ると、つめたい風。'][(n - 1) % 3], { fall: 0.3 }); a.anim(() => l.setAttribute('transform', `translate(24 ${f(-9 - Math.sin(t.v * Math.PI) * 18)}) rotate(${f(t.v * 360)})`));
            },
            q => { M(q, `${oval(0, -9, 12, 12)}`, 'copper', SP * 0.9); M(q, oval(0, -9, 8, 8), 'cream', SP * 0.6); const h = P(q, 'M0 -9 L0 -15', SP * 1.1); P(q, 'M-12 -9 L-40 -9 M12 -9 L40 -9 M0 3 L0 12', 2.4).style.stroke = 'var(--m-copper)'; a.anim(e => h.setAttribute('transform', `rotate(${f(Math.sin(e.t * 0.8) * 70)} 0 -9)`)); },
            q => { a.cave(q, 58, 25); M(q, 'M-20 2 L-20 -10 L20 -10 L20 2Z', 'wood', SP * 0.7); M(q, seq(5, i => oval(-14 + i * 7, -4, 2.4, 2.4)).join(' '), 'neonP', SP * 0.4); P(q, 'M-14 -10 q-2 -8 4 -9 M10 -10 q4 -6 10 -5', SP * 0.7); a.glow(q, 0, -6, 30); }
        ], 62, 104);
        // pneumatic post: capsules hurry along a brass tube
        a.band(72, 78, 'copper', { wave: 0, ink: 0.7 }); for (let i = 0; i < 4; i++) { const r = a.runner(75, 58, { gap: 80, start: i / 4 }); M(r.node, 'M-7 -2.4 L6 -2.4 Q9 0 6 2.4 L-7 2.4Z', ['shu', 'cream', 'neonC', 'gold'][i], SP * 0.5); r.light.remove(); }
    },
    ihatov(a) {
        a.band(24, 38, 'tsuchi'); a.band(38, 62, 'sand'); a.band(62, 98, 'yama'); a.strew(20, 40, 90, 'stone', pebble);
        a.pockets([
            q => { // a long-necked fossil, curled as it fell
                const b = G(q); P(b, 'M-40 2 Q-24 -8 -8 -12 Q8 -18 18 -8 Q26 2 34 -6 Q40 -14 36 -22', 2.6).style.stroke = 'var(--m-cream)'; P(b, `M-40 2 Q-24 -8 -8 -12 Q8 -18 18 -8 Q26 2 34 -6 Q40 -14 36 -22 ${seq(9, i => `M${-14 + i * 4} ${f(-12 - Math.sin(i / 8 * 3.1) * 3)} q3 6 1 ${f(11 + Math.sin(i / 8 * 3.1) * 4)}`).join(' ')} M-8 -10 l-4 13 l-5 1 M16 -8 l5 12 l5 0`, SP * 0.8); const hd = G(b); M(hd, 'M-3 0 Q-4 -7 4 -7 L13 -4 L12 0 L3 2Z', 'cream', SP * 0.7); P(hd, 'M3 -1 L12 -2', SP * 0.4); F(hd, oval(3, -4, 1.3, 1.3), 'kuro');
                const t = a.toy(b, '化石の首長竜', n => n % 2 ? 'くるみの化石を、ひとつくれた。' : '「きのうのことのようだ」と言った気がした。'); a.anim(() => hd.setAttribute('transform', `translate(35 -23) rotate(${f(-Math.sin(Math.min(1, t.v * 1.4) * Math.PI) * 34)})`));
            },
            q => { // the mole's house: a lamp, a stove, a bookshelf
                a.cave(q, 64, 27, 'room'); M(q, `${rect(-26, -14, -15, 3)}`, 'wood', SP * 0.7); M(q, seq(4, i => rect(-25 + i * 2.5, -12, -23 + i * 2.5, -6)).join(' '), 'shu', SP * 0.3); const m = G(q); M(m, 'M-9 3 Q-11 -11 0 -12 Q11 -11 9 3Z', 'kuroL', SP * 0.8); M(m, 'M5 -7 Q13 -8 14 -5 Q12 -2 6 -3Z', 'coral', SP * 0.6); P(m, 'M1 -8 a2.4 2.4 0 1 0 4 0 a2.4 2.4 0 1 0 -4 0 M-3 -8 l4 0', SP * 0.6); M(q, 'M18 3 L18 -7 L26 -7 L26 3Z', 'iron', SP * 0.7); F(q, rect(20, -4, 24, 1), 'neonY'); a.glow(q, 20, -6, 32);
                const t = a.toy(m, 'もぐらの下宿', n => ['「地上は、まぶしいそうですね」。', '本を逆さに読んでいる。暗いので同じ。', '「おあがんなさい」とお茶が出た。'][(n - 1) % 3]); a.anim(e => m.setAttribute('transform', `translate(${f(1 + Math.sin(e.t * 0.6) * 3)} ${f(-Math.abs(Math.sin(t.since * 6)) * 6 * t.v)})`));
            },
            q => { const b = G(q); P(b, 'M0 0 q-6 -6 -11 0 q-3 8 6 11 q13 2 16 -9 q0 -15 -16 -16 q-18 2 -17 18', 2.4).style.stroke = 'var(--m-cream)'; P(b, 'M0 0 q-6 -6 -11 0 q-3 8 6 11 q13 2 16 -9 q0 -15 -16 -16 q-18 2 -17 18', SP * 0.7); M(q, `${oval(24, 2, 4, 3)} ${oval(31, -2, 3, 2.4)}`, 'aki', SP * 0.5); }
        ]);
    },
    showa(a) {
        a.band(24, 36, 'stone'); a.band(36, 98, 'itago'); a.tunnel(36, 61, 'kuroL', 'cream', 14); a.strew(18, 74, 94, 'stone', pebble);
        const r = a.runner(61, 64, { gap: 260, start: 0.55 }), c = G(r.node); seq(4, i => { const x = -74 + i * 38; M(c, `M${x} -2 L${x} -17 Q${x} -20 ${x + 4} -20 L${x + 32} -20 Q${x + 36} -20 ${x + 36} -17 L${x + 36} -2Z`, 'aki', SP * 0.8); F(c, rect(x + 0.6, -8, x + 35.4, -6), 'snow'); M(c, `${rect(x + 3, -17, x + 9, -10)} ${rect(x + 15, -17, x + 21, -10)} ${rect(x + 27, -17, x + 33, -10)}`, 'lit', SP * 0.4); P(c, `M${x + 12} -18 l0 16 M${x + 24} -18 l0 16`, SP * 0.5); }); M(c, oval(77, -6, 1.8, 1.8), 'neonY', SP * 0.4);
        a.toy(c, '橙色の地下鉄', n => { r.hurry(3); return ['ドアが閉まります。未来側のドアです。', '吊り革が、いっせいにゆれた。', '終点は「準備室前」。'][(n - 1) % 3]; });
        a.pockets([q => { const s = G(q); M(s, `${rect(-9, -14, 9, 0)}`, 'teal', SP * 0.7); P(s, 'M-6 -10 l12 0 M-6 -6 l12 0 M-6 -3 l8 0', SP * 0.5); }, q => M(q, 'M-16 0 L-16 -10 L16 -10 L16 0Z M-10 -10 L-10 -15 L4 -15 L4 -10Z', 'iron', SP * 0.6), q => { const b = G(q); M(b, 'M-12 2 Q-13 -8 0 -9 Q13 -8 12 2Z', 'coral', SP * 0.8); P(b, 'M0 -9 L0 -15 M-5 -4 l2 0 M3 -4 l2 0', SP * 0.8); M(b, oval(0, -16, 1.8, 1.8), 'neonY', SP * 0.4); const t = a.toy(b, 'タイムカプセル', n => n % 2 ? '「開封予定日：未来」。' : '中から小さな声。「まだ？」'); a.anim(() => b.setAttribute('transform', `rotate(${f(Math.sin(t.since * 18) * 9 * t.v)})`)); }], 83, 120);
    },
    yume(a) {
        a.band(24, 34, 'lilac'); a.band(34, 104, 'waterD', { wave: 3 }); a.band(76, 104, 'ai', { wave: 4, op: 0.7 });
        a.strew(34, 40, 90, 'foam', (x, y, r) => oval(x, y, r(0.7, 2), r(0.7, 2)), SP * 0.3);
        // a carp as long as a street, that swims under the whole dream
        const r = a.runner(59, 20, { gap: 180, start: 0.45 }), c = G(r.node), tail = G(c); M(tail, 'M0 0 Q-18 -16 -34 -17 Q-26 -6 -28 0 Q-26 7 -34 17 Q-18 14 0 0Z', 'shu', SP * 0.8); M(c, 'M-52 0 Q-26 -17 14 -15 Q46 -12 60 0 Q46 12 14 14 Q-26 15 -52 0Z', 'snow', SP * 0.9); M(c, 'M-26 -9 Q-8 -17 6 -14 Q4 -4 -10 -2 Q-24 -2 -26 -9Z M20 -14 Q36 -13 44 -8 Q34 -2 24 -5Z', 'shu', SP * 0.5); P(c, `M44 -11 Q38 0 44 11 ${seq(8, i => `M${-30 + i * 9} ${i % 2 ? 4 : 1} q4 4 0 8`).join(' ')} M58 3 q6 3 7 9`, SP * 0.5); F(c, oval(51, -3.6, 1.8, 1.8), 'kuro'); const fin = M(c, 'M10 12 Q4 24 -8 24 Q-4 14 2 13Z', 'coral', SP * 0.6);
        const t = a.toy(c, '夢の底の鯉', n => { r.hurry(5); return ['描かれた絵から、抜けてきたらしい。', '鱗の一枚に、きみの家が映っている。', '目が合った。夢から覚めたのは、鯉のほう。'][(n - 1) % 3]; }); a.anim(e => { const s = Math.sin(e.t * (1.6 + t.v * 7)); tail.setAttribute('transform', `translate(-48 0) scale(${f(1 - Math.abs(s) * 0.25)} 1) rotate(${f(s * 12)})`); fin.setAttribute('transform', `rotate(${f(s * 9)} 8 12)`); }); r.light.setAttribute('fill', 'url(#e-blueglow)');
        a.pockets([q => { M(q, 'M-14 0 L-14 -22 L14 -22 L14 0Z', 'cream', SP * 0.8); M(q, 'M0 0 L0 -22', 'cream', SP * 0.7); M(q, oval(-3, -11, 1, 1), 'gold', SP * 0.4); F(q, 'M4 -4 L11 -4 L11 -18 Z', 'lilac'); }, q => P(q, seq(6, i => `M${-22 + i * 8} ${4 - i * 5} l8 0 l0 -5`).join(' '), SP * 1), q => { M(q, 'M-6 2 Q-8 -8 0 -12 Q8 -8 6 2Z', 'snow', SP * 0.6); P(q, 'M0 2 L0 14', SP * 0.7); }], 76, 125);
    },
    reiwa(a) {
        a.band(24, 34, 'stone'); a.band(34, 98, 'kuroL'); a.tunnel(33, 52, 'ai', 'glass', 22);
        for (let i = 0; i < 3; i++) { const r = a.runner(43, i === 1 ? -92 : 78, { gap: 140, start: i / 3 }), c = G(r.node); M(c, 'M-26 6 Q-34 0 -26 -7 L18 -7 Q32 -4 34 2 Q32 6 26 6Z', ['neonC', 'neonP', 'neonY'][i], SP * 0.8); M(c, 'M-20 -4 L16 -4 Q24 -2 26 0 L-20 0Z', 'kuro', SP * 0.5); P(c, 'M-8 -4 l0 4 M4 -4 l0 4', SP * 0.5); if (i === 1) c.setAttribute('transform', 'scale(-1 1)'); r.light.setAttribute('fill', `url(#${i ? 'e-warmglow' : 'e-blueglow'})`); a.toy(c, ['蒼い磁浮', '桃色の磁浮', '黄色い磁浮'][i], n => { r.hurry(3); return ['次の時代まで、二分四十秒。', '乗客は全員、ちがう年の新聞を読んでいる。', '音はしない。髪だけが、ふわり。'][(n + i - 1) % 3]; }); }
        const lights = [];
        a.pockets([q => { M(q, seq(4, i => rect(-24 + i * 12, -18, -14 + i * 12, 4)).join(' '), 'kuro', SP * 0.7); for (let k = 0; k < 4; k++) lights.push(M(q, seq(6, i => rect(-22 + ((i * 7 + k * 5) % 4) * 12, -15 + ((i * 3 + k) % 6) * 3, -19 + ((i * 7 + k * 5) % 4) * 12, -13.8 + ((i * 3 + k) % 6) * 3)).join(' '), ['neonC', 'neonP', 'neonY', 'neonG'][k], SP * 0.2)); }, q => { // slime mould that has worked out the shortest way
            const n = P(q, 'M-32 4 Q-20 -10 -8 -4 Q2 2 8 -10 Q20 -20 32 -8 M-8 -4 Q-6 -16 -16 -20 M8 -10 Q14 2 26 4', 2.6); n.style.stroke = 'var(--m-neonY)'; const b = M(q, `${oval(-8, -4, 4, 3.4)} ${oval(8, -10, 4.4, 3.6)} ${oval(-16, -20, 3, 2.6)} ${oval(32, -8, 3.4, 3)}`, 'neonY', SP * 0.5); const t = a.toy(b, '粘菌計算機', n2 => `最短経路、${n2 * 7}本見つけた。寄り道は、${n2 * 700}本。`); a.anim(e => n.setAttribute('stroke-width', f(2.4 + Math.sin(e.t * 2) * 0.7 + t.v * 3))); }], 79, 118);
        a.anim(e => lights.forEach((n, i) => n.setAttribute('opacity', Math.sin(e.t * (2 + i * 0.7) + i * 2) > -0.2 ? 1 : 0.25)));
    },
    ginga(a) {
        // no earth at all: the line runs over the sky
        a.band(24, 120, 'ai', { wave: 0 }); a.band(58, 120, 'waterD', { wave: 5, op: 0.6 });
        const st = (n, m, r0, r1) => { a.strew(n, 28, 96, m, (x, y, r) => { const k = r(r0, r1); return `M${f(x)} ${f(y - k)} L${f(x + k * 0.28)} ${f(y - k * 0.28)} L${f(x + k)} ${f(y)} L${f(x + k * 0.28)} ${f(y + k * 0.28)} L${f(x)} ${f(y + k)} L${f(x - k * 0.28)} ${f(y + k * 0.28)} L${f(x - k)} ${f(y)} L${f(x - k * 0.28)} ${f(y - k * 0.28)}Z`; }, SP * 0.2); }; st(70, 'snow', 0.9, 2.2); st(26, 'neonY', 1.6, 3.4); st(18, 'neonC', 1.6, 3.4); st(12, 'neonP', 1.6, 3);
        a.pockets([
            q => { const s = [[-26, 0], [-14, -14], [2, -10], [12, -22], [26, -12], [16, 4]]; P(q, `M${s.map(p => p.join(' ')).join(' L')} M2 -10 L16 4`, SP * 0.6).style.stroke = 'var(--m-snow)'; const b = M(q, s.map(([x, y]) => oval(x, y, 2.2, 2.2)).join(' '), 'neonY', SP * 0.3), hit = F(q, rect(-30, -26, 30, 8), 'snow'); hit.setAttribute('opacity', 0); const t = a.toy(hit, '足の下の星座', n => ['名前はまだない。つけていい。', '北の十字の、もう片ほう。', '踏まないように、列車はそっと走る。'][(n - 1) % 3]); a.anim(e => b.setAttribute('stroke-width', f(0.4 + t.v * 5))); },
            q => { const b = G(q); M(b, oval(0, -8, 9, 9), 'coral', SP * 0.7); P(b, 'M-15 -4 Q0 4 15 -12', SP * 1); M(b, 'M-6 -13 q6 3 12 0 M-8 -8 q8 4 16 0', 'coral', SP * 0.5); },
            q => { const b = G(q); M(b, 'M-5 0 Q0 -7 9 -4 L16 -8 L14 0 L16 7 L9 4 Q0 6 -5 0Z', 'neonC', SP * 0.6); const t = a.toy(b, '天の川の魚', n => `ぴしゃん。星のしぶきが${n}つ。`); a.anim(e => b.setAttribute('transform', `translate(${f(Math.sin(e.t * 0.4) * 20)} ${f(-8 + Math.sin(e.t * 0.8) * 4 - Math.sin(t.v * Math.PI) * 24)}) scale(${Math.cos(e.t * 0.4) > 0 ? -1 : 1} 1) rotate(${f(t.v * 40)})`)); a.glow(q, 0, -8, 26, 'e-blueglow'); }
        ], 62, 104);
        const r = a.runner(44, 170, { gap: 1600, start: 0.2 }); M(r.node, 'M0 -2 Q-40 -1 -90 0 Q-40 1 0 2 Q3 0 0 -2Z', 'neonY', SP * 0.3);
    },
    sakura(a) {
        a.band(24, 40, 'tsuchi'); a.band(40, 70, 'sakuraD', { op: 0.55 }); a.band(70, 98, 'lilac', { op: 0.8 });
        const glows = [];
        a.pockets([
            q => { roots(q, 0, 7, 34, 1.7); const l = roots(q, 0, 7, 34, 0.8); l.style.stroke = 'var(--m-neonP)'; q.setAttribute('transform', q.getAttribute('transform') + ' translate(0 -36)'); glows.push(a.glow(q, 0, 16, 40)); },
            q => { // what lies under the cherry trees
                a.cave(q, 40, 22, 'cream'); const b = G(q); const o = M(b, oval(0, -8, 5, 5), 'neonP', SP * 0.6); a.glow(q, 0, -8, 34); const t = a.toy(b, '桜の樹の下', n => ['なにも埋まっていない。', 'なにも埋まっていないことが、わかった。', 'ただ、あたたかい。'][(n - 1) % 3], { fall: 0.25 }); a.anim(e => o.setAttribute('d', oval(0, -8, 5 + Math.sin(e.t * 1.2) * 0.8 + t.v * 6, 5 + Math.sin(e.t * 1.2) * 0.8 + t.v * 6)));
            },
            q => { a.cave(q, 46, 20); const b = G(q); M(b, 'M-13 2 Q-14 -10 0 -11 Q12 -10 14 -2 Q16 3 6 3Z', 'aki', SP * 0.7); M(b, 'M8 -4 Q7 -12 11 -13 L13 -9 L17 -12 Q19 -5 15 -1Z', 'aki', SP * 0.6); P(b, 'M12 -5 q1 1 2 0 M-13 1 q-6 -4 -3 -10', SP * 0.6); a.zzz(q, 12, -14); const t = a.toy(b, '花の下の子狐', 'しっぽだけ、起きている。'); a.anim(e => b.setAttribute('transform', `rotate(${f(Math.sin(t.since * 8) * 7 * t.v)}) scale(1 ${f(1 + Math.sin(e.t * 1.4) * 0.03)})`)); }
        ], 64, 92);
        a.strew(40, 42, 92, 'snow', (x, y) => `M${f(x)} ${f(y - 2)} q2 2 0 4 q-2 -2 0 -4Z`, SP * 0.25);
    },
    tono(a) {
        a.band(24, 40, 'tsuchi'); a.band(40, 66, 'itago'); a.band(66, 98, 'moss'); a.strew(28, 36, 90, 'stone', pebble);
        a.pockets([
            q => { q.setAttribute('transform', q.getAttribute('transform') + ' translate(0 -34)'); M(q, seq(4, i => { const x = -24 + i * 15, h = 22 + (i % 2) * 8; return `M${x - 5} 0 Q${x - 5} ${h * 0.6} ${x} ${h} Q${x + 5} ${h * 0.6} ${x + 5} 0Z`; }).join(' '), 'snow', SP * 0.7); P(q, seq(4, i => { const x = -24 + i * 15; return `M${x - 4} 7 l4 1 M${x} 13 l4 1`; }).join(' '), SP * 0.4); },
            q => { // the frog who overslept
                a.cave(q, 48, 22); const b = G(q); M(b, 'M-13 3 Q-15 -7 -4 -8 Q-5 -13 0 -13 Q4 -13 3 -8 Q14 -7 12 3Z', 'leafD', SP * 0.8); const ey = P(b, 'M-3 -10 q2 1 4 0', SP * 0.7); a.zzz(q, 6, -14); const t = a.toy(b, '寝坊したカエル', n => n % 2 ? '「……あと五百年」。' : '雨の夢を見ている。'); a.anim(() => { b.setAttribute('transform', `translate(0 ${f(-Math.abs(Math.sin(t.since * 6)) * 8 * t.v)})`); ey.setAttribute('d', t.v > 0.3 ? oval(-1, -10.4, 1.4, 1.6) : 'M-3 -10 q2 1 4 0'); });
            },
            q => { // the kappa's storeroom: only cucumbers
                a.cave(q, 62, 25, 'waterD'); M(q, seq(9, i => { const x = -22 + (i % 5) * 10 + (i > 4 ? 5 : 0), y = i > 4 ? -7 : 0; return `M${x - 6} ${y} Q${x} ${y - 5} ${x + 7} ${y - 1} Q${x + 1} ${y + 3} ${x - 6} ${y}Z`; }).join(' '), 'pine', SP * 0.6); const pl = M(q, oval(18, -16, 7, 2.2), 'cream', SP * 0.7); const t = a.toy(q, '河童の貯蔵庫', n => n < 4 ? `きゅうり、残り${9 - n}本。` : '……見なかったことにしてください。'); a.anim(e => pl.setAttribute('transform', `translate(0 ${f(Math.sin(e.t * 1.4) - t.v * 7)})`)); a.glow(q, 0, -8, 30, 'e-blueglow');
            },
            q => { a.cave(q, 44, 22, 'room'); M(q, `${oval(-10, -2, 4, 4)} ${oval(0, -2, 4, 4)} ${oval(-5, -9, 4, 4)}`, 'shu', SP * 0.6); P(q, 'M-13 -2 q3 2 6 0 M-3 -2 q3 2 6 0 M-8 -9 q3 2 6 0', SP * 0.4); a.glow(q, 0, -6, 24); }
        ], 62, 100);
    },
    ryugu(a) {
        a.band(24, 40, 'sand'); a.band(40, 66, 'coral', { op: 0.6 }); a.band(66, 98, 'teal'); a.strew(30, 28, 90, 'snow', (x, y) => `M${f(x - 3)} ${f(y + 1)} Q${f(x)} ${f(y - 4)} ${f(x + 3)} ${f(y + 1)}Z`, SP * 0.4); a.strew(26, 40, 92, 'foam', (x, y, r) => oval(x, y, r(1, 2.2), r(1, 2.2)), SP * 0.35);
        a.pockets([
            q => { // an octopus who rents a jar
                M(q, 'M-15 5 Q-21 -8 -11 -18 L-13 -22 L13 -22 L11 -18 Q21 -8 15 5Z', 'brick', SP * 0.9); const b = G(q); M(b, 'M-9 -18 Q-12 -34 0 -35 Q12 -34 9 -18 Q14 -22 17 -17 Q12 -16 8 -14 L-8 -14 Q-12 -16 -17 -17 Q-14 -22 -9 -18Z', 'beni', SP * 0.8); M(b, `${oval(-3.6, -25, 2.4, 2.8)} ${oval(3.6, -25, 2.4, 2.8)}`, 'snow', SP * 0.5); F(b, `${oval(-3, -24.6, 1, 1.2)} ${oval(4.2, -24.6, 1, 1.2)}`, 'kuro'); P(q, 'M-14 -4 Q0 -1 14 -4', SP * 0.5);
                const t = a.toy(b, 'つぼの住人', n => ['「本日、満室です」。', '「墨つきの部屋です」。', '八本の手で、手を振った。'][(n - 1) % 3], { fall: 0.4 }); a.anim(e => b.setAttribute('transform', `translate(0 ${f(9 + Math.sin(e.t * 1.1) * 3 - Math.min(1, t.v * 2) * 9)}) rotate(${f(Math.sin(t.since * 9) * 9 * t.v)} 0 -16)`));
            },
            q => { M(q, 'M-38 4 Q-34 -12 -20 -13 L22 -9 Q36 -8 40 -18 L38 0 Q20 8 -38 4Z', 'woodD', SP * 0.9); P(q, 'M-32 -4 Q0 -2 34 -5 M-4 -12 L-10 -30 M-10 -30 l10 5', SP * 0.7); M(q, `${oval(-18, -5, 2.6, 2.6)} ${oval(-6, -4, 2.6, 2.6)} ${oval(6, -3, 2.6, 2.6)}`, 'neonC', SP * 0.5); a.glow(q, -6, -6, 34, 'e-blueglow'); },
            q => { M(q, `${oval(-10, 0, 5, 5)} ${oval(2, -1, 6, 6)} ${oval(13, 1, 4.4, 4.4)} ${oval(-3, -9, 4, 4)}`, 'snow', SP * 0.6); a.glow(q, 0, -3, 30, 'e-blueglow'); },
            q => { P(q, 'M-20 4 Q-14 -18 -4 -20 M-4 4 Q0 -14 10 -24 M12 4 Q18 -8 26 -10', 2.8).style.stroke = 'var(--m-lilac)'; M(q, seq(5, i => { const b = i / 5 * 6.283 - 1.57; return `M0 0 L${f(Math.cos(b - 0.35) * 5)} ${f(Math.sin(b - 0.35) * 5)} L${f(Math.cos(b) * 12)} ${f(Math.sin(b) * 12)} L${f(Math.cos(b + 0.35) * 5)} ${f(Math.sin(b + 0.35) * 5)}Z`; }).join(' '), 'neonP', SP * 0.6); }
        ], 62, 98);
    },
    tsuki(a) {
        a.band(24, 44, 'snow'); a.band(44, 70, 'lilac'); a.band(70, 98, 'yamaD'); a.strew(24, 30, 90, 'cream', (x, y, r) => oval(x, y, r(2, 5), r(1.2, 2.6)), SP * 0.35);
        a.pockets([
            q => { // rabbit rooms, joined by a crawl
                a.cave(q, 72, 28, 'room'); const b = [0, 1, 2].map(i => { const c = G(q), s = i === 2 ? 0.6 : 0.85; M(c, 'M-7 0 Q-10 -9 -3 -12 Q-6 -23 -2 -24 Q2 -21 1 -13 Q3 -23 6 -22 Q8 -19 4 -12 Q10 -9 8 -5 Q9 0 5 0Z', 'snow', SP * 0.8); F(c, oval(4.4, -8.6, 0.9, 0.9), 'shu'); return { c, s, x: -20 + i * 17 }; }); M(q, `${oval(27, -1, 5, 2.6)} ${oval(27, -5, 4, 2.2)}`, 'cream', SP * 0.6); a.glow(q, 0, -14, 40);
                const t = a.toy(q, '月兎の家', n => ['全員、耳をぴんとさせた。', '「地球って、丸いんだって」。', '餅のつまみ食い、発覚。'][(n - 1) % 3]); a.anim(e => b.forEach((o, i) => o.c.setAttribute('transform', `translate(${o.x} ${f(2 - Math.abs(Math.sin(t.since * 6 + i)) * 9 * t.v)}) scale(${i === 1 ? -o.s : o.s} ${f(o.s * (1 + Math.sin(e.t * 1.7 + i) * 0.02))})`)));
            },
            q => { M(q, `${gem(-18, 18, 6)} ${gem(8, 22, 7)}`, 'neonC', SP * 0.6); M(q, `${gem(-6, 30, 7)} ${gem(20, 14, 5)}`, 'neonP', SP * 0.6); a.glow(q, 0, -12, 40, 'e-blueglow'); },
            q => { a.cave(q, 46, 22, 'cream'); M(q, seq(6, i => oval(-13 + (i % 3) * 12 + (i > 2 ? 6 : 0), i > 2 ? -7 : -1, 6, 3.6)).join(' '), 'snow', SP * 0.7); }
        ]);
    },
    tenshu(a) {
        // the keep stands on cloud; below its stones there is only sky
        a.band(24, 42, 'stone', { wave: 0 }); a.strew(60, 27, 40, 'stoneD', (x, y, r) => `M${f(x - 5)} ${f(y + 3)} l1 -6 l9 0 l1 6Z`, SP * 0.4);
        a.band(42, 104, 'yama', { wave: 4 }); a.band(66, 104, 'snow', { wave: 6, op: 0.8 });
        a.pockets([
            q => { // the way out nobody was supposed to find
                q.setAttribute('transform', q.getAttribute('transform') + ' translate(0 -14)'); M(q, rect(-20, -18, 20, 3), 'kuro', SP * 0.8); P(q, seq(5, i => `M${-18 + i * 7} ${-16 + i * 4} l7 0 l0 4`).join(' '), SP * 0.9); const b = G(q); M(b, 'M-5 3 L-5 -7 Q0 -12 5 -7 L5 3Z', 'ai', SP * 0.7); M(b, oval(0, -10, 3.8, 4), 'ai', SP * 0.7); F(b, rect(-2.6, -11, 3, -9.2), 'cream');
                const t = a.toy(b, '抜け道の忍び', n => ['見なかったことに。', '畳の色をまねているつもりらしい。', '「天守の甘酒を取りに来ただけ」。'][(n - 1) % 3], { fall: 0.35 }); a.anim(e => { b.setAttribute('transform', `translate(${f(8 + Math.sin(e.t * 0.5) * 5)} 0)`); b.setAttribute('opacity', f(1 - Math.sin(t.v * Math.PI) * 0.92)); });
            },
            q => { const b = G(q); M(b, 'M-26 4 Q-32 -6 -20 -8 Q-18 -19 -5 -16 Q4 -24 13 -14 Q27 -14 25 -3 Q28 5 18 4Z', 'snow', SP * 0.7); a.anim(e => b.setAttribute('transform', `translate(${f(Math.sin(e.t * 0.2) * 9)} 0)`)); },
            q => { const b = G(q), w = P(b, '', SP * 1.2); const t = a.toy(b, '雲の下の鷹', '姫の約束の鷹。今日はよく見える。'); F(b, rect(-22, -12, 22, 8), 'snow').setAttribute('opacity', '0'); M(b, 'M-3 0 L7 -1 L11 1 L3 3Z', 'woodD', SP * 0.7); a.anim(e => { const s = Math.sin(e.t * (1.4 + t.v * 8)) * 7; w.setAttribute('d', `M2 0 Q-6 ${f(-6 - s)} -19 ${f(-2 - s)} M2 0 Q9 ${f(-7 - s)} 21 ${f(-4 - s)}`); b.setAttribute('transform', `translate(${f(Math.sin(e.t * 0.3) * 26)} ${f(-4 + Math.sin(e.t * 0.7) * 4)})`); }); }
        ], 64, 96);
    }
};
export const UNDER_FAMILIES = Object.keys(UNDER);
