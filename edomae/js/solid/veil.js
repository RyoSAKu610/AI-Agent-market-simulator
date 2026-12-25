// 江戸前 Edomae 立体 — veil: the gold clouds (源氏雲) of a folding screen, drawn across while the next place is set up.
import { el } from '../lib/ink.js';

let ids = 0;
function bank(side, id) { // one side's clouds: long rounded bands, each a little further in than the last
    const svg = el('svg', { viewBox: '0 0 600 1000', preserveAspectRatio: 'none', 'aria-hidden': 'true' }), defs = el('defs', {}, svg), g = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); for (const [o, c] of [[0, '#f1d58a'], [0.35, '#e2b858'], [0.7, '#d3a340'], [1, '#e9c876']]) el('stop', { offset: o, 'stop-color': c }, g);
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); el('rect', { x: 0, y: 0, width: 420, height: 1000, fill: `url(#${id})` }, svg);
    for (let layer = 0; layer < 2; layer++) for (let i = 0, y = -40; y < 1040; i++) { const h = 58 + r() * 54, w = 430 + r() * (layer ? 90 : 165), k = h / 2; el('path', { d: `M0 ${y} H${w - k} a${k} ${k} 0 0 1 0 ${h} H${w * 0.55} a14 14 0 0 0 0 28 H0Z`, fill: `url(#${id})`, stroke: '#a87a28', 'stroke-width': 1.6, 'stroke-opacity': 0.55, 'vector-effect': 'non-scaling-stroke' }, svg); y += h * 0.92 + 8; }
    for (let i = 0; i < 90; i++) el('rect', { x: r() * 540, y: r() * 1000, width: 2 + r() * 7, height: 1.5 + r() * 3, fill: r() < 0.6 ? '#fff0c0' : '#9c6e20', opacity: 0.25 + r() * 0.4, transform: `rotate(${r() * 90 - 45} ${r() * 540} ${r() * 1000})` }, svg);
    svg.setAttribute('class', `bank ${side}`); return svg;
}
export function createVeil(card, { reduce = false } = {}) {
    const root = document.createElement('div'); root.className = 'veil shut'; root.setAttribute('role', 'status'); root.append(bank('left', `gold${++ids}`), bank('right', `gold${++ids}`)); const note = document.createElement('div'); note.className = 'veil-note'; const b = document.createElement('b'), s = document.createElement('span'), bar = document.createElement('i'); note.append(b, s, bar); root.append(note); card.append(root);
    const turn = (cls, ms) => new Promise(r => { root.classList.toggle('shut', cls); setTimeout(r, reduce ? 60 : ms); });
    const v = { shut: true, say(title, sub = '') { b.textContent = title; s.textContent = sub; }, fill(x) { bar.style.transform = `scaleX(${Math.max(0, Math.min(1, x)).toFixed(3)})`; }, done() { bar.remove(); }, async close() { if (v.shut) return; v.shut = true; await turn(true, 620); }, async open() { v.shut = false; await turn(false, 760); } };
    return v;
}
