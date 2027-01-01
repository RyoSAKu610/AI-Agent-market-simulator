// 江戸前 Edomae 立体 — banks: where a walker's feet may go. Nobody wades: along the street there is, for every quarter of a
// metre, a dry strip (the bank of a canal, the deck of a bridge), and whoever comes by keeps to it. Pure: no DOM, no imports.

const BACK = -1.2, FRONT = 3.7, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (l, u) => { const i = Math.floor(u); return l[i] + (l[i + 1] - l[i]) * (u - i); };
/** half: half the length of the street in metres; dry(x, z) → can one stand there? → { c, lo, hi }: the strip at x = (i - c) / 4 */
export function banksOf(half, dry) {
    const n = Math.ceil(half * 4) * 2 + 9, c = (n - 1) / 2, all = /** @type {{ lo: number, hi: number, sum?: number, was?: any }[][]} */ ([]);
    for (let i = 0; i < n; i++) { // every dry strip across the street there; where there is none at all, the back of it
        const here = []; let from = null; for (let z = BACK; z <= FRONT + 1e-6; z += 0.1) { const ok = dry((i - c) / 4, z), last = z + 0.1 > FRONT; if (ok && from === null) from = z; if (from !== null && (!ok || last)) { here.push({ lo: from, hi: ok ? FRONT : z - 0.1 }); from = null; } } all.push(here.length ? here : [{ lo: BACK, hi: BACK }]);
    }
    // of these, the widest way through from one end to the other: a strip counts for its width, and one that cannot be stepped onto from the last hardly at all
    all.forEach((here, i) => { for (const s of here) { s.sum = -Infinity; for (const p of i ? all[i - 1] : [null]) { const v = p ? p.sum - (Math.min(p.hi, s.hi) - Math.max(p.lo, s.lo) < 0.3 ? 100 : 0) : 0; if (v > s.sum) { s.sum = v; s.was = p; } } s.sum += s.hi - s.lo; } });
    const strips = []; for (let s = all[n - 1].reduce((a, b) => (b.sum > a.sum ? b : a)); s; s = s.was) strips.unshift(s);
    // narrow in good time before the water, and without a jerk: the narrowest nearby, then the mean of that
    const near = (l, i, k) => l.slice(Math.max(0, i - k), i + k + 1), even = l => l.map((_, i) => near(l, i, 4).reduce((a, b) => a + b) / near(l, i, 4).length);
    return { c, lo: even(strips.map((_, i) => Math.max(...near(strips, i, 5).map(s => s.lo)))), hi: even(strips.map((_, i) => Math.min(...near(strips, i, 5).map(s => s.hi)))) };
}
/** where somebody who would walk at z sets their feet, at x: on their own line, or beside the others on what there is */
export function footOn(b, x, z) {
    const u = clamp(x * 4 + b.c, 0, b.hi.length - 1.001), hi = mix(b.hi, u), lo = mix(b.lo, u), out = Math.min(z, hi - 0.35 - 0.3 * clamp(3.2 - z, 0, 2.4) / 2.4); return lo > BACK + 0.01 ? Math.max(out, Math.min(lo + 0.2, (lo + hi) / 2)) : out;
}
