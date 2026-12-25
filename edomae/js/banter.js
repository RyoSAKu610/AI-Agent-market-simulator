// 江戸前 Edomae — how a street conversation is put together. Pure logic (no DOM, no imports), so
// the tests load it as is: how two residents stand to each other (read from the world data), who
// says what in which order, how each line is acted, how it is set in vertical columns, and the
// outline of the balloon. js/talk.js holds the words, js/duet.js puts it on the street.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const f = n => n.toFixed(2);

// ------------------------------------------------------------------ how two people stand to each other

const TONES = /** @type {[string, RegExp][]} */ ([
    ['rival', /対立|好敵手|競争|論敵|商売敵|綱引き|口論|張り合/],
    ['wary', /警戒|苦手|監視|見張|追われ|悩み|心配|断り続け|山師/],
    ['master', /師|弟子|あこがれ|手本|敬|恩人|^主$|使い|教わ|先達|叱られ|学友|見習い/],
    ['friend', /友|盟|なじみ|遊び|相棒|共感|道連れ|同志|語らい|弟分|隣人|楽しみ/],
    ['trade', /取引|出資|仕入|納め|客|依頼|施主|発注|雇い|請負|情報|ネタ|買い手|裏取り|交渉|問い/]
]);

/** 'rival' | 'wary' | 'master' | 'friend' | 'trade' | 'work', or 'none' for two with no tie, from the words of the ties. */
export function toneOf(types) {
    if (!types.length) return 'none';
    const heads = types.map(t => String(t).split('（')[0]);
    if (heads.some(h => /旧友|茶飲み|相棒/.test(h))) return 'friend';       // they bicker, but they are friends first
    for (const [tone, re] of TONES) if (heads.some(h => re.test(h))) return tone;
    return 'work';
}

export const pairKey = (a, b) => [a, b].sort().join(' ');

/** Every tie in the world data once: pairKey → { tone, ties: [{ from, to, type }] }. */
export function relationsOf(agents) {
    const map = new Map(), ids = new Set(agents.map(a => a.id));
    for (const a of agents) for (const r of a.relationships || []) {
        if (!ids.has(r.agent)) continue;
        const k = pairKey(a.id, r.agent);
        if (!map.has(k)) map.set(k, { ties: [] });
        map.get(k).ties.push({ from: a.id, to: r.agent, type: r.type });
    }
    for (const v of map.values()) v.tone = toneOf(v.ties.map(t => t.type));
    return map;
}

// ------------------------------------------------------------------ the script

/** One written line → the bubbles it makes: [{ mood, text, second }]. `second` is 喜多, walking behind 弥次. */
export function parseLine(line) {
    let mood = '.';
    return line.split('／').map(part => {
        let p = part;
        if (MOODS.includes(p[0])) { mood = p[0]; p = p.slice(1); }
        const second = p[0] === '@';
        return { mood, text: second ? p.slice(1) : p, second };
    });
}
export const MOODS = '!?~-^*.<%=+';

/**
 * What a and b say when they meet. `talk` is js/talk.js. A pair with a tie has words of its own; met again
 * (`seen` ≥ 1, every other time) or never tied, they talk about the hour and the weather in their own voices.
 * → { first, second, own, beats: [{ who: 0|1, mood, text, second }] }, who counting from `first`.
 */
export function scriptFor(talk, a, b, { rain = false, night = false, seen = 0 } = {}) {
    const key = talk.TALKS[`${a} ${b}`] ? [a, b] : talk.TALKS[`${b} ${a}`] ? [b, a] : null;
    const own = !!key && seen % 2 === 0;
    const [first, second] = own ? key : seen % 4 > 1 ? [b, a] : [a, b];
    const open = id => talk.SMALL[id][rain ? 'rain' : night ? 'night' : 'day'];
    const lines = own ? talk.TALKS[key.join(' ')] : [open(first), talk.SMALL[second].reply, open(second), talk.SMALL[first].reply, talk.SMALL[second].bye];
    // small talk goes A, B, B, A, B: the second one answers and then offers something back
    const who = own ? lines.map((_, i) => i % 2) : [0, 1, 1, 0, 1];
    return { first, second, own, beats: lines.flatMap((l, i) => parseLine(l).map(p => ({ who: who[i], ...p }))) };
}

/** Seconds a line stays: it appears letter by letter, then is left to be read. */
export const REVEAL = 20;                       // letters a second
export const holdOf = text => clamp(1.15 + [...text].length * 0.15, 1.9, 5.6);

// how the listener takes a line, by how it was said and how the two stand
const REACT = {
    '!': { rival: '-', wary: '<', master: 'n', friend: 's', trade: 's', work: 'n', none: 's' },
    '?': { rival: 'h', wary: 'h', master: 'h', friend: 'h', trade: 'h', work: 'h', none: 'h' },
    '~': { rival: '-', wary: 'n', master: 'n', friend: '~', trade: 'n', work: '~', none: 'n' },
    '-': { rival: '-', wary: '%', master: 'n', friend: 's', trade: 'h', work: 'h', none: 'n' },
    '^': { rival: '-', wary: 'h', master: 'n', friend: 'n', trade: 'n', work: 'n', none: 'n' },
    '*': { rival: 'h', wary: 'h', master: 'n', friend: 'n', trade: 'n', work: 'n', none: 'h' },
    '.': { rival: 'h', wary: 'h', master: 'n', friend: 'n', trade: 'n', work: 'n', none: 'n' },
    '<': { rival: '^', wary: 'n', master: 'n', friend: '~', trade: 'n', work: 'n', none: 'n' },
    '%': { rival: 'n', wary: 'n', master: 'n', friend: '~', trade: 'n', work: 'n', none: 'n' },
    '=': { rival: 'n', wary: 'n', master: '=', friend: '=', trade: '=', work: '=', none: '=' },
    '+': { rival: 'n', wary: 'n', master: '=', friend: '+', trade: '=', work: '+', none: '=' }
};
export const reactTo = (mood, tone) => (REACT[mood] || REACT['.'])[tone] || 'n';
/** how they part: 'turn' (backs to each other), 'slip' (one slips off), 'bow', 'wave', 'clap' (手締め), 'nod' */
export const partingOf = tone => ({ rival: 'turn', wary: 'slip', master: 'bow', friend: 'wave', trade: 'clap', work: 'nod', none: 'bow' })[tone];

// ------------------------------------------------------------------ acting: T seconds into the line → a pose

// a value held between keys, eased from one to the next
function keyed(T, keys) {
    if (T <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (T < keys[i][0]) {
        const u = (T - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
        return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * u * u * (3 - 2 * u);
    }
    return keys[keys.length - 1][1];
}
// short beats at the given times: up and down again in `w` seconds
const pulses = (T, at, w = 0.26) => at.reduce((m, t) => Math.max(m, T > t && T < t + w ? Math.sin(Math.PI * (T - t) / w) : 0), 0);

// near/far: hand targets in figure space (js/figure.js solves the arms); lean in degrees, forward is plus;
// hop lifts the body; bow 0…1. What is left out goes back to rest.
export const EMOTE = {
    '!': T => ({ near: [keyed(T, [[0, 52], [0.2, 63]]), keyed(T, [[0, 34], [0.2, 43]]) - pulses(T, [0.9, 1.5]) * 3], far: [47, 56], lean: keyed(T, [[0, -4], [0.2, 8], [1.2, 6]]), hop: pulses(T, [0.05], 0.3) * 4 }),
    '?': T => ({ near: [46.4, 38], far: [44.6, 57.6], nearPref: [1, 0.8], farPref: [0.3, 1], lean: keyed(T, [[0, 0], [0.4, 3.5], [1.6, 2]]) }),
    '~': T => ({ near: [49, 57], far: [46, 60], lean: keyed(T, [[0, 0], [0.2, -6], [1.3, -5], [1.7, 1]]), hop: pulses(T, [0.15, 0.45, 0.75, 1.05], 0.24) * 2.4 }),
    '-': T => ({ near: [48.6, 51], far: [50.6, 54.6], nearPref: [1, 0.3], farPref: [1, 0.3], lean: keyed(T, [[0, 2], [0.3, -4]]) }),
    '^': T => ({ near: [47.4, 47.4], nearPref: [1, 0.5], lean: keyed(T, [[0, 0], [0.3, -7]]), hop: pulses(T, [0.1], 0.3) * 1.6 }),
    '*': () => ({ lean: 0 }),                         // the signature gesture does the acting
    '.': T => ({ near: [53 + pulses(T, [0.3, 1.1, 1.9], 0.7) * 4, 57 - pulses(T, [0.3, 1.1, 1.9], 0.7) * 6], lean: 1 }),
    '<': T => ({ near: [57, 45], far: [54, 48], lean: keyed(T, [[0, 0], [0.14, -14], [1.6, -10]]), hop: pulses(T, [0.02], 0.26) * 5 }),
    '%': T => ({ near: [38.4 + pulses(T, [0.5, 0.9, 1.3], 0.34) * 2, 23], nearPref: [1, -0.6], lean: keyed(T, [[0, 0], [0.4, 6]]) }),
    '=': T => ({ bow: keyed(T, [[0, 0], [0.45, 0.74], [1.15, 0.74], [1.6, 0]]) }),
    '+': T => ({ near: [54 + pulses(T, [0.2, 0.75, 1.3], 0.5) * 5, 21], nearPref: [1, 0.2], lean: -2, hop: pulses(T, [0.1], 0.3) * 2 }),
    // listening
    n: T => ({ bow: pulses(T, [0.7, 1.25], 0.42) * 0.2 }),
    s: T => ({ near: [54, 49], far: [51, 52], lean: keyed(T, [[0, 0], [0.12, -8], [0.7, -2]]), hop: pulses(T, [0.02], 0.28) * 4 }),
    h: T => ({ lean: keyed(T, [[0, 0], [0.4, 5], [1.8, 3]]) }),
    clap: T => { const open = Math.max(1 - pulses(T, [0.3, 0.75, 1.2], 0.3), keyed(T, [[0, 0], [0.1, 0]])); return { near: [55, 50 - open * 4.4], far: [54, 50 + open * 5.2], lean: 2 }; },
    face: T => ({ near: [47, 60], far: [45, 60], lean: keyed(T, [[0, 0], [0.35, 10], [0.9, 8]]) }),
    rest: () => ({})
};
/** when the 手締め sounds, in seconds */
export const CLAPS = [0.45, 0.9, 1.35];

// ------------------------------------------------------------------ vertical setting

const NO_HEAD = new Set('、。！？…」）ーっゃゅょァィゥェォッャュョ々ぁぃぅぇぉ');
const NO_TAIL = new Set('「（');
// words that lean on the one before them: no column starts with these
const LEANS = /^(は|が|を|に|で|と|も|へ|の|ば|た|て|ます|まし|ませ|せん|せ|ま|です|でし|ない|なかっ|なく|だ|だっ|ね|よ|か|な|なら|ぞ|ぜ|さ|から|ので|けど|んで|ん|れる|られ|れ|せ|ら|し|す|い|く|う|る|たら|って|こと|まで|より|だけ|ほど|ござい|ください)$/;
const kana = c => c >= 'ぁ' && c <= 'ゖ';
const words = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;

/** Break a line into columns for vertical writing: at a pause if there is one, else before a new word, never before a closing mark. */
export function columnsOf(text, max = 9) {
    const ch = [...text], n = ch.length, out = [];
    const rows = n <= 7 ? 7 : clamp(Math.ceil(Math.sqrt(n * 2.1)), 6, max);
    const fresh = new Set();                                  // where a new word starts
    if (words) { let at = 0; for (const { segment } of words.segment(text)) { if (!LEANS.test(segment) && !(at && !kana(ch[at - 1]) && kana(ch[at]))) fresh.add(at); at += [...segment].length; } }
    let i = 0;
    while (i < n) {
        let k = n - i;
        if (k > Math.min(rows + 3, 10)) {
            let best = -Infinity;
            for (let q = Math.min(rows + 2, 10); q >= Math.ceil(rows * 0.5); q--) {
                const last = ch[i + q - 1], next = ch[i + q];
                if (NO_HEAD.has(next) || NO_TAIL.has(last) || 'おご'.includes(last) && !fresh.has(i + q)) continue;
                const score = ('、。！？'.includes(last) ? 4 : kana(last) && !kana(next) && !'おご'.includes(last) ? 2.6 : fresh.has(i + q) ? 1.7 : last === '…' ? 2 : -2) - Math.max(0, rows - q) * 0.45 - Math.max(0, q - rows) * 0.6 - (n - i - q < 3 ? 2 : 0);
                if (score > best) { best = score; k = q; }
            }
            if (best === -Infinity) { k = rows; while (i + k < n && NO_HEAD.has(ch[i + k])) k++; }     // a closing mark hangs at the foot
        }
        out.push(ch.slice(i, i + k).join('')); i += k;
    }
    return out;
}

// ------------------------------------------------------------------ the balloon

// a closed curve through n points, smooth at every one (or with corners where `sharp`)
function ring(points, sharp = false) {
    const n = points.length, P = i => points[(i + n) % n], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = p => `${f(p[0])} ${f(p[1])}`;
    if (sharp) return 'M' + points.map(q).join(' L') + 'Z';
    let d = `M${q(mid(P(-1), P(0)))}`;
    for (let i = 0; i < n; i++) d += ` Q${q(P(i))} ${q(mid(P(i), P(i + 1)))}`;
    return d + 'Z';
}
// a point of a rounded box at angle a, between an ellipse and a rectangle
function squircle(a, w, h, k = 3.4) {
    const c = Math.cos(a), s = Math.sin(a);
    return [Math.sign(c) * Math.pow(Math.abs(c), 2 / k) * w / 2, Math.sign(s) * Math.pow(Math.abs(s), 2 / k) * h / 2];
}
/** how far below the middle the outline is at x: where a tail joins on */
export function footOf(style, w, h, x) {
    if (style === 'paper' || style === 'machine') return h / 2;
    const k = style === 'round' || style === 'wisp' ? 2.9 : 3.4;
    return h / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / (w / 2)), k)), 1 / k);
}
/**
 * The outline of a balloon w × h around 0,0 in one of the voices of js/talk.js, and ink laid over it.
 * → { d, over, dash }
 */
export function balloon(style, w, h, seed = 0) {
    const TAU = Math.PI * 2, wob = i => ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1);
    const around = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * TAU, i));
    if (style === 'burst') {
        const n = 2 * Math.round((w + h) / 9);
        return { d: ring(around(n, (a, i) => { const [x, y] = squircle(a, w, h), k = i % 2 ? 1.02 : 1 + (5.5 + wob(i) * 3) / Math.hypot(x, y); return [x * k, y * k]; }), true), over: '', dash: '' };
    }
    if (style === 'cloud') {
        const n = Math.max(9, Math.round((w + h) / 9));
        const p = around(n, a => squircle(a, w * 0.96, h * 0.96));
        let d = `M${f(p[0][0])} ${f(p[0][1])}`;
        for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], r = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.62; d += ` A${f(r)} ${f(r)} 0 0 1 ${f(b[0])} ${f(b[1])}`; }
        return { d: d + 'Z', over: '', dash: '' };
    }
    const X = w / 2, Y = h / 2;
    if (style === 'paper') {                                  // a slip of paper with one corner folded over
        const c = 5;
        return { d: `M${f(-X)} ${f(-Y + 0.6)} Q0 ${f(-Y - 1.1)} ${f(X)} ${f(-Y)} Q${f(X + 0.8)} 0 ${f(X - 0.2)} ${f(Y - c)} L${f(X - c)} ${f(Y)} Q0 ${f(Y + 0.9)} ${f(-X + 0.4)} ${f(Y - 0.3)} Q${f(-X - 0.8)} 0 ${f(-X)} ${f(-Y + 0.6)}Z`,
            over: `M${f(X - 0.2)} ${f(Y - c)} L${f(X - c - 0.4)} ${f(Y - c - 0.6)} L${f(X - c)} ${f(Y)}`, dash: '' };
    }
    if (style === 'machine') {                                // a plate with its corners cut and a rivet in each
        const c = 3.6, r = 2.9, rivet = (x, y) => `M${f(x - 0.5)} ${f(y)} a0.5 0.5 0 1 0 1 0 a0.5 0.5 0 1 0 -1 0`;
        return { d: `M${f(-X + c)} ${f(-Y)} Q0 ${f(-Y - 0.7)} ${f(X - c)} ${f(-Y)} L${f(X)} ${f(-Y + c)} Q${f(X + 0.6)} 0 ${f(X)} ${f(Y - c)} L${f(X - c)} ${f(Y)} Q0 ${f(Y + 0.7)} ${f(-X + c)} ${f(Y)} L${f(-X)} ${f(Y - c)} Q${f(-X - 0.6)} 0 ${f(-X)} ${f(-Y + c)}Z`,
            over: [[-X + r, -Y + r], [X - r, -Y + r], [X - r, Y - r], [-X + r, Y - r]].map(p => rivet(...p)).join(' '), dash: '' };
    }
    if (style === 'rope') {                                   // a cord laid around it, with the twist showing
        const n = 28, p = around(n, a => squircle(a, w, h));
        return { d: ring(p), over: around(Math.round((w + h) / 4.6), (a, i) => { const [x, y] = squircle(a, w, h), k = Math.atan2(y, x) + 0.7; return `M${f(x - Math.cos(k) * 1.5)} ${f(y - Math.sin(k) * 1.5)} L${f(x + Math.cos(k) * 1.5)} ${f(y + Math.sin(k) * 1.5)}`; }).join(' '), dash: '' };
    }
    if (style === 'wave') {
        const n = 2 * Math.round((w + h) / 11);
        return { d: ring(around(n, (a, i) => { const [x, y] = squircle(a, w, h), k = 1 + (i % 2 ? 2.2 : -1.2) / Math.hypot(x, y); return [x * k, y * k]; })), over: '', dash: '' };
    }
    return { d: ring(around(20, (a, i) => { const [x, y] = squircle(a, w, h, 2.9), k = 1 + wob(i) * 0.012; return [x * k, y * k]; })), over: '', dash: style === 'wisp' ? '3.4 2.2' : '' };
}

// ------------------------------------------------------------------ who meets whom

/** where two who walk toward each other meet: the slower one has come less far */
export const meetAt = (from, gap, va, vb) => from + gap * va / (va + vb);

/**
 * The pair most worth bringing together. people: [{ id, s, v, place, x }] who are free, v their walking speed,
 * x their distance from the middle of the view; reach: seconds they may need to walk up to each other; seen: pairKey → { t, n }; wanted: Set of pairKeys the economy says have just met.
 */
export function pickPair(people, { rel, seen, wanted, t, reach = 11, edge = Infinity, cooldown = 45, dist }) {
    let best = null, top = -Infinity;
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
        const a = people[i], b = people[j];
        if (a.place !== b.place || Math.abs(meetAt(a.x, b.x - a.x, a.v, b.v)) > edge) continue;
        const wait = Math.abs(dist(a.s, b.s)) / (a.v + b.v);
        if (wait > reach) continue;
        const key = pairKey(a.id, b.id), before = seen.get(key);
        if (before && t - before.t < cooldown) continue;
        const score = (wanted.has(key) ? 3 : 0) + (rel.has(key) ? 2 : 0) - wait / 4 - (before ? before.n * 0.8 : 0);
        if (score > top) { top = score; best = [a, b]; }
    }
    return best;
}
