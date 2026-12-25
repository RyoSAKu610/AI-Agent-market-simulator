// 江戸前 Edomae — one thing to touch in front of each of the eight Edo districts.
//
// edoToys(ctx, w) is called after the district is built, so what it draws stands on the street in
// front of the shop. Each toy is a ctx.toy (see main.js): v is 1 at the tap and falls to 0, n counts
// the taps, since is the seconds after it. Nothing here moves until it is touched, apart from the
// flag on the signal tower.

import { el, f } from './lib/ink.js';
import { clamp, ease, lerp } from './lib/motion.js';
import { SP, P, C, M, F, G, rect, oval } from './kit.js';

const set = (n, x, y, more = '') => n.setAttribute('transform', `translate(${f(x)} ${f(y)})${more}`);
const kid = (g, kimono, hair = true) => {          // a doll's head and robe, ~20 tall, feet at 0
    const body = C(g, 'M-6 0 Q-6.6 -9 -3 -14 L3 -14 Q6.6 -9 6 0Z', kimono, SP * 0.8);
    P(g, 'M-2.4 -14 L0.6 -9 M2.4 -14 L-0.6 -9', SP * 0.5);
    M(g, oval(0.4, -18, 3.6, 4), 'plaster', SP * 0.7);
    if (hair) F(g, 'M-3.4 -18 Q-3.6 -23 0.6 -22.6 Q4.4 -22.2 4 -19 Q1.6 -20.6 -0.6 -20 Q-1.6 -18.6 -1.8 -16.4 Q-3 -16.6 -3.4 -18Z', 'kuro');
    return body;
};

const TOYS = {
    // the tea-carrying doll: rolls out with a cup, bows, turns and goes home
    sangaku_takeda_karakuri_za(ctx, w) {
        const g = G(ctx.g), x0 = -w * 0.02, run = w * 0.24, doll = G(g);
        kid(doll, '#b8503c');
        P(doll, 'M4 -11 L9 -10.4', SP * 0.7); M(doll, 'M7.4 -11 L13 -11 L12.4 -9.6 L8 -9.6Z', 'wood', SP * 0.5);
        const cup = M(doll, 'M8.8 -14.4 L11.6 -14.4 L11.2 -11 L9.2 -11Z', 'plaster', SP * 0.5);
        P(doll, 'M-4 0.4 l2 0 M2 0.4 l2 0', SP);
        const q = ctx.toy(doll, '茶運び人形', n => n % 2 ? '茶碗をのせると歩きだす。取りあげるまで、止まらない。' : '頭を下げて、くるりと帰っていった。', { fall: 0.18 });
        set(doll, x0, 0);
        ctx.live.anims.push(() => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0;
            const u = 1 - q.v, out = ease(clamp(u / 0.4, 0, 1)), back = ease(clamp((u - 0.6) / 0.4, 0, 1)), bow = Math.sin(Math.PI * clamp((u - 0.4) / 0.2, 0, 1));
            const away = q.rest ? 0 : out - back;
            set(doll, x0 + run * away, Math.abs(Math.sin(away * 40)) * -0.5, ` scale(${u > 0.6 && u < 1 && !q.rest ? -1 : 1} 1) rotate(${f(bow * 16)})`);
            cup.setAttribute('opacity', u > 0.5 && !q.rest ? 0 : 1);
        });
    },
    // a sangaku set up on an easel: every tap draws the next ring of circles
    sangaku_kaito_no_mori(ctx, w) {
        const g = G(ctx.g), x = w * 0.26;
        P(g, `M${f(x - 13)} 0 L${f(x - 8)} -44 M${f(x + 13)} 0 L${f(x + 8)} -44`, SP * 1.2);
        M(g, rect(x - 17, -42, x + 17, -10), 'wood', SP); M(g, rect(x - 14.6, -39.6, x + 14.6, -12.4), 'plaster', SP * 0.6);
        const big = P(g, oval(x, -26, 12, 12), SP * 0.8), rings = [];
        for (let k = 3; k <= 8; k++) {             // k equal circles, each touching its neighbours and the great one
            const s = Math.sin(Math.PI / k), r = 12 * s / (1 + s), d = [];
            for (let i = 0; i < k; i++) { const a = i * 2 * Math.PI / k - Math.PI / 2; d.push(oval(x + Math.cos(a) * (12 - r), -26 + Math.sin(a) * (12 - r), r, r)); }
            if (12 - 2 * r > 1) d.push(oval(x, -26, 12 - 2 * r, 12 - 2 * r));
            rings.push(C(g, d.join(' '), ['#f0b8a4', '#f3d489', '#bcd9a6', '#a9d2d6', '#b9b4de', '#e8b4cc'][k - 3], SP * 0.5));
        }
        const q = ctx.toy(g, '解きかけの算額', n => `大きな円の中に、等しい円が${3 + n % 6}つ。まんなかの円の径を問う。`, { fall: 0.9 });
        const show = () => rings.forEach((r, i) => r.setAttribute('display', i === q.n % 6 ? 'inline' : 'none')); show();
        ctx.live.anims.push(() => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0; show();
            const s = q.rest ? 1 : ease(clamp((1 - q.v) * 2.2, 0, 1));
            rings[q.n % 6].setAttribute('transform', `translate(${f(x)} -26) rotate(${f((1 - s) * 200)}) scale(${f(Math.max(0.01, s))}) translate(${f(-x)} 26)`);
            big.setAttribute('stroke-width', f(SP * (0.8 + q.v)));
        });
    },
    // the flag signaller on the tower: the price goes over the hills by flag
    sangaku_dojima_chouai(ctx, w) {
        const g = G(ctx.g), x = w / 2 - 18, man = G(g); set(g, x, -100);
        kid(man, '#3f6a8a'); const arm = P(man, '', SP * 0.9), pole = P(man, '', SP), cloth = C(man, '', '#f6efe0', SP * 0.7);
        const q = ctx.toy(g, '旗振り', n => ['米の値が、旗だけで山を越えていく。', '振りは三つ。見ている者が、次の山でもう振っている。', 'いまの振りは、上げの知らせ。'][n % 3], { fall: 0.22 });
        ctx.live.anims.push(e => {
            const a = -1.15 + Math.sin(e.t * 0.9) * 0.1 + (q.v > 0 ? Math.sin((1 - q.v) * 21) * 1.15 * Math.min(1, q.v * 4) : 0);
            const hx = 3 + Math.cos(a) * 7, hy = -12 + Math.sin(a) * 7, px = 3 + Math.cos(a) * 25, py = -12 + Math.sin(a) * 25, wv = Math.sin(e.t * 5) * 1.6;
            arm.setAttribute('d', `M2 -12 L${f(hx)} ${f(hy)}`); pole.setAttribute('d', `M${f(hx)} ${f(hy)} L${f(px)} ${f(py)}`);
            const bx = lerp(hx, px, 0.45), by = lerp(hy, py, 0.45);
            cloth.setAttribute('d', `M${f(px)} ${f(py)} Q${f((px + bx) / 2 - 8)} ${f((py + by) / 2 + wv)} ${f(px - 14)} ${f(py + 2 + wv)} L${f(bx - 14)} ${f(by + 2 - wv)} Q${f((px + bx) / 2 - 7)} ${f(by + wv)} ${f(bx)} ${f(by)}Z`);
        });
    },
    // a basket of folded cranes: a tap and they fly
    sangaku_terakoya_nagaya(ctx, w) {
        const g = G(ctx.g), x = w * 0.2, cols = ['#fffaf0', '#e4674f', '#6fa0c8', '#f0c55a', '#9cc58a', '#d79ac4'];
        const flock = cols.map((c, i) => { const b = G(g); C(b, 'M-5 0 L0 -3 L5 0 L0 2Z', c, SP * 0.5); const wing = C(b, '', c, SP * 0.5); P(b, 'M5 0 L9 -4 L10.6 -2.6 M-5 0 L-9 -3', SP * 0.6); return { b, wing, i }; });
        M(g, `M${f(x - 12)} -9 L${f(x + 12)} -9 L${f(x + 9)} 0 L${f(x - 9)} 0Z`, 'straw', SP * 0.8); P(g, `M${f(x - 11)} -6 L${f(x + 11)} -6 M${f(x - 10)} -3 L${f(x + 10)} -3`, SP * 0.4);
        const q = ctx.toy(g, '折り鶴のかご', n => `一枚の紙から、${['二', '三', '四', '五', '六'][n % 5]}羽つながった鶴。ひと息かけると、みんな飛ぶ。`, { fall: 0.16 });
        ctx.live.anims.push(e => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0;
            for (const { b, wing, i } of flock) {
                const u = q.rest ? 0 : clamp((1 - q.v) * 1.2 - i * 0.035, 0, 1), k = Math.sin(Math.PI * u), a = u * Math.PI * 2 + i * 0.5;
                set(b, x - 7 + i * 2.8 + k * Math.sin(a) * (24 + i * 7), -10 - (i % 2) * 2 - k * (52 + i * 9), ` scale(${u > 0 && u < 1 && Math.cos(a) < 0 ? -1 : 1} 1)`);
                const h = u > 0 && u < 1 ? Math.sin(e.t * 13 + i) * 7 : 5; wing.setAttribute('d', `M-2.4 -1 L${f(-1)} ${f(-1 - h)} L2.4 -1Z`);
            }
        });
    },
    // the friction box: turn the handle, and lightning the length of a finger
    raiden_gennai_nagaya(ctx, w) {
        const g = G(ctx.g), x = -w * 0.14;
        M(g, `${rect(x - 12, -7, x - 9.6, 0)} ${rect(x + 9.6, -7, x + 12, 0)}`, 'wood', SP * 0.7);
        C(g, rect(x - 14, -22, x + 14, -6), '#f3ead6', SP * 0.9); C(g, `M${f(x - 11)} -10 Q${f(x - 5)} -20 ${f(x)} -13 T${f(x + 11)} -17`, 'none', SP * 0.9);
        C(g, `${oval(x - 7, -11, 2, 2)} ${oval(x + 6, -11, 2, 2)}`, '#c8553c', SP * 0.5);
        P(g, `M${f(x - 5)} -22 L${f(x - 5)} -32 M${f(x + 5)} -22 L${f(x + 5)} -32`, SP); M(g, `${oval(x - 5, -34, 2.2, 2.2)} ${oval(x + 5, -34, 2.2, 2.2)}`, 'gold', SP * 0.7);
        const crank = P(g, '', SP * 1.1), bolt = el('path', { fill: 'none', stroke: '#7fe6ff', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
        const glow = el('circle', { cx: f(x), cy: -36, r: 44, fill: 'url(#e-coolglow)', opacity: 0 }, ctx.gl);
        const q = ctx.toy(g, 'エレキテル', n => n % 3 ? '取っ手を回すと、玉から玉へ小さな稲妻。' : '髪の毛がふわりと立って、みんなが笑った。', { fall: 0.4 });
        ctx.live.anims.push(e => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0;
            const a = (1 - q.v) * 24 * Math.min(1, q.v * 3 + 0.2); crank.setAttribute('d', `M${f(x + 14)} -14 L${f(x + 18)} -14 L${f(x + 18 + Math.cos(a) * 2)} ${f(-14 + Math.sin(a) * 6)} l3.4 0`);
            const on = q.v > 0.04, j = k => Math.sin(e.t * 47 + k * 2.3) * 5;
            bolt.setAttribute('d', on ? `M${f(x - 5)} -34 L${f(x - 2.6)} ${f(-39 + j(1))} L${f(x)} ${f(-37 + j(2))} L${f(x + 2.4)} ${f(-40 + j(3))} L${f(x + 5)} -34 M${f(x)} ${f(-37 + j(2))} L${f(x + j(4) * 1.6)} ${f(-50 + j(5))}` : ''); glow.setAttribute('opacity', f(on ? q.v * (0.7 + 0.3 * Math.sin(e.t * 31)) : 0));
        });
    },
    // a bamboo tube on the bank: a fountain of charcoal-orange sparks
    raiden_ryogoku_hotarubi(ctx, w) {
        const g = G(ctx.g), x = w * 0.13, rnd = ctx.rnd;
        M(g, rect(x - 3.4, -20, x + 3.4, 0), 'straw', SP * 0.8); P(g, `M${f(x - 3.4)} -13 l6.8 0 M${f(x - 3.4)} -6 l6.8 0`, SP * 0.6); M(g, `M${f(x - 7)} 0 L${f(x - 5)} -4 L${f(x + 5)} -4 L${f(x + 7)} 0Z`, 'wood', SP * 0.7);
        const seeds = Array.from({ length: 60 }, () => ({ a: (rnd() - 0.5) * 1.1, s: 0.75 + rnd() * 0.5, o: rnd() })), hot = el('path', { fill: 'none', stroke: '#ff9a3c', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, g), core = el('path', { fill: 'none', stroke: '#ffe2a0', 'stroke-width': 1, 'stroke-linecap': 'round' }, g);
        const glow = el('circle', { cx: f(x), cy: -46, r: 84, fill: 'url(#e-sunglow)', opacity: 0 }, ctx.gl);
        const q = ctx.toy(g, '噴き出し花火', n => ['しゅうう、と竹の筒から柳の火。', '川面まで、橙いろになった。', '見上げた顔が、みんな同じ色をしている。'][n % 3], { fall: 0.2 });
        ctx.live.anims.push(e => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0;
            const d = ['', ''], life = 1.15, amp = Math.min(1, q.v * 3) * Math.min(1, q.since * 4);
            if (!q.rest) seeds.forEach((p, i) => { const t = ((e.t / life + p.o) % 1) * life, at = k => [x + Math.sin(p.a) * 84 * p.s * k * amp, -20 - (196 * p.s * k - 170 * k * k) * amp], [x0, y0] = at(t), [x1, y1] = at(Math.max(0, t - 0.05)); if (y0 < 0) d[i % 3 ? 0 : 1] += `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`; });
            hot.setAttribute('d', d[0]); core.setAttribute('d', d[1]); glow.setAttribute('opacity', f(q.rest ? 0 : amp * (0.75 + 0.15 * Math.sin(e.t * 19))));
        });
    },
    // the reflecting telescope: the sun thrown on paper, with its spots
    raiden_kunitomo_nichirin(ctx, w) {
        const g = G(ctx.g), x = w * 0.03, tube = G(g);
        P(g, `M${f(x)} -20 L${f(x - 8)} 0 M${f(x)} -20 L${f(x + 8)} 0 M${f(x)} -20 L${f(x + 1)} 0`, SP * 1.1);
        M(tube, 'M-12 -4 L12 -5 L12 5 L-12 4Z', 'gold', SP * 0.9); P(tube, 'M-6 -4.4 L-6 4.4 M7 -4.8 L7 4.8 M-12 0 L-16 0', SP * 0.7);
        const sheet = G(g); M(sheet, oval(0, 0, 13, 13), 'plaster', SP * 0.7); C(sheet, oval(0, 0, 10.4, 10.4), '#ffd77a', SP * 0.6);
        const spots = F(sheet, '', 'kuro'), glow = el('circle', { cx: f(x + 6), cy: -62, r: 40, fill: 'url(#e-sunglow2)', opacity: 0 }, ctx.gl);
        const q = ctx.toy(g, '日輪をのぞく筒', n => `紙にうつした日輪に、黒い点が${2 + n % 5}つ。きのうとは場所がちがう。`, { fall: 0.2 });
        ctx.live.anims.push(() => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0;
            const k = q.rest ? 0 : ease(clamp(Math.min((1 - q.v) * 6, q.v * 6), 0, 1));
            set(tube, x, -23, ` rotate(${f(lerp(-14, -48, k))})`); set(sheet, x + 6, lerp(-34, -64, k), ` scale(${f(Math.max(0.001, k))})`); sheet.setAttribute('display', k > 0.01 ? 'inline' : 'none'); glow.setAttribute('opacity', f(k * 0.8));
            if (k > 0) spots.setAttribute('d', Array.from({ length: 2 + q.n % 5 }, (_, i) => { const a = i * 2.1 + q.n * 0.7, r = 2.4 + (i * 2.7) % 5.6; return oval(Math.cos(a) * r + (1 - q.v) * 2 - 1, Math.sin(a) * r * 0.7, 0.8 + i % 3 * 0.4, 0.7 + i % 3 * 0.3); }).join(' '));
        });
    },
    // the boy archer: three hits, and the fourth misses
    raiden_hisashige_kobo(ctx, w) {
        const g = G(ctx.g), x = w * 0.02, tx = x + 44;
        M(g, rect(x - 11, -10, x + 11, 0), 'wood', SP * 0.9); P(g, `M${f(x - 8)} -5 l16 0`, SP * 0.4);
        const boy = G(g); set(boy, x, -10); kid(boy, '#4c7a5a'); P(boy, 'M3 -12 L10 -12', SP * 0.8);
        const bow = P(boy, '', SP), arrow = P(g, '', SP * 1.1);
        P(g, `M${f(tx)} 0 L${f(tx)} -14`, SP); C(g, oval(tx, -22, 4, 8), '#fffaf0', SP * 0.8); C(g, oval(tx, -22, 2.6, 5.2), '#e4674f', SP * 0.5); const eye = C(g, oval(tx, -22, 1.2, 2.4), '#fffaf0', SP * 0.5);
        const q = ctx.toy(g, '弓を曳く童子', n => n % 4 ? `${['', '一', '二', '三'][n % 4]}本めは、的のまんなか。` : '四本めだけは、わざと外すようにできている。', { fall: 0.35 });
        ctx.live.anims.push(() => {
            if (q.v <= 0 && q.rest) return; q.rest = q.v <= 0;
            const u = q.rest ? 0 : 1 - q.v, pull = Math.min(1, u / 0.45) * (u < 0.5 ? 1 : 0), fly = clamp((u - 0.5) / 0.12, 0, 1), miss = q.n % 4 === 0;
            bow.setAttribute('d', `M11 -21 Q${f(16 - pull * 2)} -12 11 -3 L${f(11 - pull * 8)} -12 Z`);
            const y = -22 + (miss ? fly * -9 : 0), ax = u < 0.5 ? x + 14 - pull * 8 : lerp(x + 14, miss ? tx + 26 : tx - 6, fly);
            arrow.setAttribute('d', q.rest ? '' : `M${f(ax - 7)} ${f(y)} L${f(ax + 5)} ${f(y)} M${f(ax + 3)} ${f(y - 1.4)} L${f(ax + 5)} ${f(y)} L${f(ax + 3)} ${f(y + 1.4)}`);
            eye.setAttribute('stroke-width', f(SP * (0.5 + (fly >= 1 && !miss ? q.v * 3 : 0))));
        });
    }
};

export function edoToys(ctx, w) { const fn = TOYS[ctx.d.id]; if (fn) fn(ctx, w); }
