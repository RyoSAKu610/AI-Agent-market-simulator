// 江戸前 Edomae 立体 — workshop: hands jobs to two or three sculptors and remembers, for a while, what they have made.
import { createShelf } from './shelf.js';

const hands = [], waiting = new Map(), made = createShelf({ most: 24e6, size: g => Object.values(ArrayBuffer.isView(g) ? { g } : g).reduce((a, k) => a + (k.byteLength || 0), 0) });
let n = 0, done = 0, spare = 3; // how many more may be taken on when one stops

function hire() {
    const w = Object.assign(new Worker(new URL('./sculptor.js', import.meta.url), { type: 'module' }), { load: 0 }); hands.push(w);
    w.onmessage = ({ data }) => { const q = waiting.get(data.job); if (!q || q.w !== w) return; waiting.delete(data.job); w.load--; done++; if (data.err) q.no(new Error(data.err)); else q.yes(data.out); };
    w.onerror = w.onmessageerror = /** @type {any} */ (e => { e.preventDefault?.(); lose(w, e.message || 'the sculptor stopped'); });
}
function give(job, q) { const w = q.w = hands.reduce((a, b) => (b.load < a.load ? b : a)); w.load++; waiting.set(job, q); w.postMessage(q.what(job)); }
/** a sculptor that stops is let go; what it had in hand goes to another, once */
function lose(w, why) {
    const i = hands.indexOf(w); if (i < 0) return; hands.splice(i, 1); w.terminate(); console.error(`江戸前: 形づくりの作業がひとつ止まりました（${why}）`); if (spare-- > 0) hire();
    for (const [job, q] of [...waiting]) if (q.w === w) { waiting.delete(job); if (hands.length && !q.again) { q.again = true; give(job, q); } else { done++; q.no(new Error(why)); } }
}
export function openWorkshop(count) { for (let i = 0; i < count; i++) hire(); }
/** Ask for a form (or a woven layer). The same thing asked for again soon is not made again. */
export function make(kind, o = {}) {
    return made.get(kind + JSON.stringify(o), () => new Promise((yes, no) => { if (!hands.length) throw new Error('形をつくる作業スレッドが動いていません'); give(++n, { yes, no, w: null, again: false, what: job => ({ job, kind, o }) }); }));
}

/** how much of what has been asked for is finished: [done, asked] */
export const progress = () => [done, n];
