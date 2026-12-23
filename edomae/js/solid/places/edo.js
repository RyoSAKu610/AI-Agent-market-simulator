// 江戸前期「算額とからくり」 と 江戸後期「雷電泰平」
import * as C from '../carpentry.js';
import { SK, dye, lit, skin, lerp, smooth, fbm } from '../yard.js';

const soil = (x, z) => 0.05 * (fbm(x * 1.1 + 40, z * 1.1 + 40, 3) - 0.5);

/** 道頓堀・算額神社・堂島・寺子屋長屋: a canal in front, theatres and shops behind */
export const edo_sangaku = {
    build(y) {
        const D = i => y.info.at(i), quay = 3.1;
        C.land(y, (x, z) => (z > quay ? -1.5 : soil(x, z) * (z > quay - 0.5 ? 0 : 1)), (x, z) => (z < -5 ? '#7c7a4a' : '#b09670'), { back: -20 });
        y.waters.push({ x: 0, z: 9.2, w: y.W + 40, d: 12.4, y: -0.55, deep: '#1d4a4c', shallow: '#5a8f80', flow: [0.16, 0] });
        for (let i = 0; i < (y.W + 12) / 1.1; i++) y.box(dye(SK.stone, ['#8f8a80', '#7f7b73', '#9a958a'][i % 3]), -y.W / 2 - 5.5 + i * 1.1, -1.5, quay + 0.1, 1.08, 1.5, 0.5, { e: 0.03 });
        // 竹田からくり座: drum tower, banners, a stage of gears
        y.at(D(0), 0, -3.4, 0, q => { C.house(q, { w: 7.6, d: 4.6, h: 3.1, n: 2, h2: 2.3, bays: ['koshi', 'open', 'open', 'koshi'], goods: 'gear', noren: '#8a2418', up: 'koshi', frame: SK.soot, chochin: '#e8543a', roof: { shape: 'irimoya', over: 1 } }); q.at(0, 6.6, 0.2, 0, r => { for (const a of [-1, 1]) for (const b of [-1, 1]) r.box(SK.dark, a * 1, 0, b * 0.8, 0.13, 2.5, 0.13); C.railing(r, 2.3, 1.9, 1, SK.red); r.tube(SK.red, [[-0.42, 1.65, 0], [0.42, 1.65, 0]], 0.5, 0.5, 18); for (const s of [1, -1]) r.at(s * 0.43, 1.65, 0, s * Math.PI / 2, k => k.turnZ(SK.white, 0.46, 0.02)); C.roof(r, 2.2, 1.8, 2.5, { shape: 'hip', over: 0.6 }); }); });
        for (let i = 0; i < 6; i++) { const x = D(0) - 4.4 + i * 1.75, c = ['#c23a2b', '#2a4c9a', '#c9a24a', '#3f6b4a', '#6a3a6a', '#22201e'][i]; y.beam(SK.pale, [x, 0, 1.9], [x, 4.6, 1.9], 0.028, 6); y.hang(dye(SK.cloth, c), x + 0.3, 4.5, 1.9, 0.56, 3.1, { sway: 0.5, belly: 0.05 }); y.sign(['竹田からくり座', '出合い時計', '算額舞台'][i % 3], x + 0.3, 2.95, 1.96, { w: 0.42, h: 2.4, ink: '#f4ecd8' }); }
        // 解答の杜: torii, votive hall hung with 算額
        y.at(D(1), 0, -4.6, 0, q => { C.hall(q, { w: 5.4, d: 3, h: 2.5, base: 0.6, red: SK.wood, wall: SK.ochre, n: 4, open: true, roof: { skin: SK.hiwada, ridgeSkin: SK.dark } }); for (let i = 0; i < 4; i++) { const x = -1.95 + i * 1.3; q.box(SK.pale, x, 1.75, 1.62, 1.05, 0.7, 0.05); for (const [r, a, b] of [[0.2, 0, 0], [0.1, 0.16, 0.07], [0.09, -0.2, -0.05]]) q.at(x + a, 2.1 + b, 1.65, 0, k => k.tube(i & 1 ? SK.gold : dye(SK.cloth, '#c23a2b'), Array.from({ length: 21 }, (_, n) => [Math.cos(n * 0.314) * r, Math.sin(n * 0.314) * r, 0.01]), 0.009, 0.009, 4, false)); } }); y.at(D(1), 0, -0.9, 0, q => C.torii(q, 3, 3.5)); for (const s of [1, -1]) C.toro(y, D(1) + s * 2.3, -1.4, 1);
        // 堂島: rice bales, flag tower, the clerk's office
        y.at(D(2), 0, -3.2, 0, q => C.house(q, { w: 6.4, d: 4, h: 2.9, n: 2, bays: ['open', 'koshi', 'open'], goods: 'book', noren: '#2a4c9a', up: 'mushiko', wall: SK.white, frame: SK.soot })); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) C.bale(y, D(2) - 3.9 + i * 0.5 + r * 0.25, r * 0.36, -0.3, Math.PI / 2); y.at(D(2) + 4, 0, -2.4, 0, q => { for (const a of [-1, 1]) for (const b of [-1, 1]) q.beam(SK.wood, [a * 0.75, 0, b * 0.75], [a * 0.45, 6.6, b * 0.45], 0.075); for (const h of [1.6, 3.2, 4.8]) for (const s of [1, -1]) { q.beam(SK.wood, [-0.7, h, s * 0.6], [0.7, h + 0.9, s * 0.55], 0.035); q.beam(SK.wood, [0.7, h, s * 0.6], [-0.7, h + 0.9, s * 0.55], 0.035); } C.railing(q, 1.5, 1.5, 6.6, SK.wood); q.beam(SK.pale, [0, 6.6, 0], [0.4, 9, 0], 0.03); q.hang(dye(SK.cloth, '#c23a2b'), 0.75, 8.9, 0, 0.9, 1.1, { side: true, sway: 0.9 }); });
        // 寺子屋長屋
        y.at(D(3), 0, -3, 0, q => { C.house(q, { w: 7.4, d: 3.6, h: 2.5, bays: ['shoji', 'open', 'mado', 'shoji', 'koshi'], goods: 'book', noren: '#c9a24a', wall: SK.ochre, roof: { skin: SK.hiwada, rise: 1 } }); for (let i = 0; i < 5; i++) q.beam(SK.pale, [-3 + i * 1.5, 2.6, 2.8], [-3 + i * 1.5 + 1.3, 2.62, 2.8], 0.02, 5); });
        // the back street, trees, lanterns
        for (let i = 0; i < 7; i++) { const x = (i - 3) * 7 + 1.5; y.at(x, 0, -10.5 - (i % 2) * 1.2, 0, q => C.house(q, { w: 5.4, d: 4, h: 2.8, n: i % 2 ? 2 : 1, bays: ['koshi', 'mado'], up: 'mushiko', side: null })); }
        C.tree(y, 'willow', D(0) + 5.6, 1.5, 3, { h: 5.4 }); C.tree(y, 'sakura', D(1) + 3.6, -2.2, 5, { h: 6 }); C.tree(y, 'sakura', D(1) - 3.8, -3, 8, { h: 6.4 }); C.pine(y, D(2) + 2.5, 1.9, 4.6, 4); C.tree(y, 'maple', D(3) - 4.6, -1.5, 9, { h: 5 }); C.tree(y, 'willow', D(3) + 4.2, 1.6, 12, { h: 5 });
        C.lanternRow(y, [D(0) - 5, 3.6, 0.9], [D(0) + 5, 3.6, 0.9], 9, 0.13, ['#e8543a', '#f4e6c4']); C.lanternRow(y, [D(2) - 4, 3.4, 0.8], [D(3) + 4, 3.4, 0.8], 14, 0.12, ['#f4e6c4', '#e8543a']);
        y.at((D(1) + D(2)) / 2, 0.02, 7.1, Math.PI / 2, q => C.bridge(q, 8.6, 2.6, { arch: 1 })); for (const [x, z, o] of [[D(0) - 1, 5.4, { L: 5.6, cabin: true }], [D(3) + 1, 5.2, { L: 4.6 }]]) y.at(x, -0.5, z, 0.06, q => C.boat(q, o));
        for (const x of [D(0) + 3, D(2) - 1, D(3)]) C.barrel(y, x, 0, 0.1 - 0.8, 0.9); C.bench(y, D(0) + 4.4, 1.4, 1.7); C.bench(y, D(3) - 2, 1.2, 1.7); C.parasol(y, D(0) + 4.4, 1, '#c23a2b'); C.andon(y, D(1) + 0, 1.8); C.andon(y, D(3) + 2, 1.7);
        C.ridges(y, [[-34, 5, '#4f6247', 2], [-60, 11, '#5a6f66', 5], [-110, 24, '#6f8290', 7, 0, 1.4]]);
    }
};
