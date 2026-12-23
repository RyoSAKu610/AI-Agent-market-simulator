// 江戸前 Edomae 立体 — workshop: hands jobs to two or three sculptors and remembers what they have made.
const hands = [], waiting = new Map(), made = new Map();
let n = 0, done = 0;

export function openWorkshop(count) {
    for (let i = 0; i < count; i++) {
        const w = new Worker(new URL('./sculptor.js', import.meta.url), { type: 'module' });
        w.load = 0;
        w.onmessage = ({ data }) => { const q = waiting.get(data.job); waiting.delete(data.job); w.load--; done++; if (data.err) q.no(new Error(data.err)); else q.yes(data.out); };
        w.onerror = e => { for (const [k, q] of waiting) if (q.w === w) { waiting.delete(k); q.no(new Error(e.message || 'sculptor stopped')); } };
        hands.push(w);
    }
}
/** Ask for a form (or a woven layer). The same thing is only ever made once. */
export function make(kind, o = {}) {
    const key = kind + JSON.stringify(o);
    if (!made.has(key)) made.set(key, new Promise((yes, no) => { const w = hands.reduce((a, b) => (b.load < a.load ? b : a)), job = ++n; w.load++; waiting.set(job, { yes, no, w }); w.postMessage({ job, kind, o }); }));
    return made.get(key);
}

/** how much of what has been asked for is finished: [done, asked] */
export const progress = () => [done, n];
