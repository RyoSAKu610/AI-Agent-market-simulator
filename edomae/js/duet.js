// 江戸前 Edomae — two residents talking in the street. When two of the 32 are out in front of the
// same place (or the economy says they have just met, or you tap one and then the other), they walk
// up to each other at their own gait, face each other and take turns: a balloon in the speaker's own
// shape, set in vertical columns; a thing of theirs that crosses to the other; the other's reaction;
// and a parting that fits how the two stand (backs turned, a bow, 手締め …). One conversation at a time.
// The words are js/talk.js, the logic js/banter.js; nothing here touches the economy, and when it is
// several errands ahead of either of them they finish the sentence and go.

import { el, f } from './lib/ink.js';
import { clamp, lerp, ease } from './lib/motion.js';
import { nightTint } from './lib/daynight.js';
import { JP, SP } from './kit.js';
import { FS } from './residents.js';
import { arcDelta } from './layout.js';
import { TALKS, SMALL, VOICE, TOKEN } from './talk.js';
import { relationsOf, pairKey, scriptFor, reactTo, partingOf, EMOTE, CLAPS, REVEAL, holdOf, columnsOf, balloon, footOf, pickPair, meetAt } from './banter.js';

const TALK = { TALKS, SMALL };
const REACH = 11, REACH_ASKED = 17;                // seconds two may need to walk up to each other
const GREET = { rival: ['face', 'face'], wary: ['h', 's'], master: ['=', '='], friend: ['+', '+'], trade: ['=', '='], work: ['+', '='], none: ['=', '='] };
const PART_POSE = { turn: '-', slip: '%', bow: '=', wave: '+', clap: 'clap', nod: 'n' };
const SAY_MARK = { '!': 'shout', '?': 'quest', '~': 'laugh', '^': 'shine', '<': 'sweat', '%': 'sweat' };
const HEAR_MARK = { s: 'bang', '-': 'anger', '<': 'sweat', '~': 'laugh' };

// small signs beside a head: [ink, filled shape, its colour, ink colour]
const MARKS = {
    bang: ['M0 -9 Q0.7 -5 0.3 -2 M0.4 0.8 l0.1 0.5', '', '', null, 1.9],
    quest: ['M-2.6 -7 Q-2 -9.8 0.6 -9.6 Q3.4 -9 2.6 -6.2 Q1.8 -4.4 0.1 -3.6 L0 -2 M0.1 0.6 l0.1 0.5', '', '', null, 1.6],
    shout: ['M0 -6 l4 -4.6 M1.6 -2.4 l6 -1.6 M1 1.4 l4.8 1.8', '', '', null, 1.2],
    laugh: ['M-6 -4 q-1.6 -2.4 -0.2 -4.6 M0 -6 q-0.6 -2.6 1 -4.6 M5.4 -4 q1.4 -2 3.6 -2', '', '', null, 1.1],
    sweat: ['', 'M0 -5 Q3.4 0.4 0 2.4 Q-3.4 0.4 0 -5Z M6 -3 Q8 0 6 1.2 Q4 0 6 -3Z', '#a9d6ec', null, 0.7],
    anger: ['M-4 -1.6 Q-1.6 -1.8 -1.6 -4.4 M4 -1.6 Q1.6 -1.8 1.6 -4.4 M-4 1.6 Q-1.6 1.8 -1.6 4.4 M4 1.6 Q1.6 1.8 1.6 4.4', '', '', '#c8403a', 1.5],
    shine: ['', 'M0 -9 Q0.5 -4.5 5 -4 Q0.5 -3.5 0 1 Q-0.5 -3.5 -5 -4 Q-0.5 -4.5 0 -9Z M7 -9 Q7.3 -6.8 9.4 -6.4 Q7.3 -6 7 -3.8 Q6.7 -6 4.6 -6.4 Q6.7 -6.8 7 -9Z', '#ffe07a', null, 0.6],
    spark: ['', 'M-9 -1 L-3 -3.4 L-3.6 -0.4 L3 -3.6 L2.2 -0.6 L9 -2 L2 2.6 L2.8 -0.2 L-3.2 2.8 L-2.6 0Z', '#ffd35a', null, 0.8],
    clap: ['M0 -6 l0 -4.4 M4 -5 l2.6 -3.6 M-4 -5 l-2.6 -3.6 M6 -1.6 l4 -1 M-6 -1.6 l-4 -1', '', '', null, 1.2],
    puff: ['', 'M-3 1 a2.4 2.4 0 1 1 2 -3.6 a3 3 0 0 1 5 1.2 a2.2 2.2 0 1 1 -0.8 3.2Z', '#ffffff', null, 0.8]
};
// seconds each way of crossing takes, and the lag between one and the next of the same kind
const FLIGHT = { arc: [0.95, 0.2], dart: [0.6, 0.13], glide: [1.5, 0], float: [1.7, 0.26], flutter: [1.5, 0.12], bounce: [1.25, 0], ripple: [1.5, 0.3], roll: [1.3, 0] };

// `frame`, when given, says where a point of a figure falls on the page instead of the turning globe:
// frame.at(person, fx, fy, mid) → [x, y] in the scene's own units, which the caller keeps in place (see js/solid/app.js).
/** @param {any} o  what the town hands over (see js/main.js, js/solid/app.js) */
export function createDuets({ layer, layout, residents, town, W, onChange = () => {}, onTap = () => {}, frame = null }) {
    const R = layout.R, L = layout.total;
    const rel = relationsOf(W.agents), seen = new Map(), heard = new Set(), wanted = new Map();
    const placeOf = r => (layout.byDistrict.get(r.district) || {}).place;
    const acting = new Set();                               // people whose pose is still laid over the ordinary one
    let scene = null, rest = 3.5, look = 0, now = 0, night = 0, palette = null;

    // ---------------------------------------------------------------- nodes, made once
    const stage = el('g', { style: 'display:none' }, layer);
    const things = Array.from({ length: 3 }, () => { const g = el('g', { opacity: 0, style: 'pointer-events:none' }, stage); return { g, d: el('path', { stroke: 'currentColor', 'stroke-width': SP * 0.9, 'stroke-linejoin': 'round' }, g), l: el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g) }; });
    const marks = Array.from({ length: 3 }, () => { const g = el('g', { opacity: 0, style: 'pointer-events:none' }, stage); return { g, kind: '', T: 0, at: [0, 0], hold: 1.2, d: el('path', { stroke: 'currentColor', 'stroke-linejoin': 'round' }, g), l: el('path', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g) }; });
    const bub = (() => {
        const g = el('g', { class: 'toy talk', opacity: 0 }, stage);
        const tail = el('path', { class: 'pp', stroke: 'currentColor', 'stroke-width': SP * 1.15, 'stroke-linejoin': 'round' });
        const body = el('path', { class: 'pp', stroke: 'currentColor', 'stroke-width': SP * 1.15, 'stroke-linejoin': 'round' }, g);
        const over = el('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': SP * 0.9, 'stroke-linecap': 'round' }, g);
        g.append(tail);
        const cols = Array.from({ length: 6 }, () => el('text', { 'font-family': JP, 'font-weight': 600, fill: 'currentColor', 'text-anchor': 'start', 'dominant-baseline': 'central', 'writing-mode': 'vertical-rl' }, g));
        g.addEventListener('pointerup', e => { if (!e.__dragged && scene) onTap(scene); });
        return { g, tail, body, over, cols, T: 0, dur: 0, tip: [0, 0], lines: [], shown: -1, open: false };
    })();

    // ---------------------------------------------------------------- places on a person, in the scene's own frame
    const pointOn = (q, fx, fy) => { if (frame) return frame.at(q, fx, fy, scene.mid); const k = FS * q.look.scale; return [arcDelta(scene.mid, q.s, L) + q.dir * k * (q.look.build || 1) * (fx - 40), q.off + k * (fy - 120)]; };
    const handOf = q => pointOn(q, ...q.fig.hand);
    const headOf = (q, fx, fy) => pointOn(q, ...q.fig.upToFig(fx, fy));
    const face = (q, other) => { q.dir = arcDelta(q.s, other.s, L) >= 0 ? 1 : -1; };

    // ---------------------------------------------------------------- acting: each frame the pose moves toward the one asked for
    const cues = new Map();                                  // person → { code, T }
    function cue(q, code) { cues.set(q, { code, T: 0 }); acting.add(q); }
    function act(q, dt) {
        const c = cues.get(q) || { code: 'rest', T: 0 }, em = q.em, p = EMOTE[c.code](c.T), k = 1 - Math.exp(-dt * 12);
        c.T += dt;
        const hand = (at, w, pref, to, toPref) => {
            if (!to) { em[w] += (0 - em[w]) * k; return; }
            if (em[w] < 0.03) em[at] = [...to]; else em[at] = [lerp(em[at][0], to[0], k * 1.4 > 1 ? 1 : k * 1.4), lerp(em[at][1], to[1], k * 1.4 > 1 ? 1 : k * 1.4)];
            em[pref] = toPref || [0.2, 1]; em[w] += (1 - em[w]) * k;
        };
        hand('near', 'wn', 'nearPref', p.near, p.nearPref);
        hand('far', 'wf', 'farPref', p.far, p.farPref);
        em.lean += ((p.lean || 0) - em.lean) * k; em.bow += ((p.bow || 0) - em.bow) * Math.min(1, k * 1.6); em.hop = p.hop || 0;
        em.on = true;
        if (c.code === 'rest' && em.wn < 0.02 && em.wf < 0.02 && Math.abs(em.lean) < 0.1 && em.bow < 0.01) { em.on = false; em.wn = em.wf = em.lean = em.bow = em.hop = 0; acting.delete(q); cues.delete(q); }
    }

    // ---------------------------------------------------------------- signs beside a head
    function mark(i, kind, at, hold = 1.2) {
        const m = marks[i]; m.kind = kind; m.T = 0; m.at = at; m.hold = hold;
        if (!kind) { m.g.setAttribute('opacity', 0); return; }
        const [ink, shape, colour, stroke, w] = MARKS[kind];
        m.l.setAttribute('d', ink); m.l.setAttribute('stroke', stroke || 'currentColor'); m.l.setAttribute('stroke-width', f(w));
        m.d.setAttribute('d', shape); m.d.setAttribute('fill', shape ? nightTint(colour, palette) : 'none'); m.d.setAttribute('stroke-width', f(w));
    }
    function drawMark(m, dt) {
        if (!m.kind) return;
        m.T += dt;
        const p = typeof m.at === 'function' ? m.at() : m.at, s = m.T < 0.12 ? lerp(0.3, 1.25, m.T / 0.12) : m.T < 0.24 ? lerp(1.25, 1, (m.T - 0.12) / 0.12) : 1;
        m.g.setAttribute('transform', `translate(${f(p[0])} ${f(p[1])}) scale(${f(s * (p[2] || 1))} ${f(s)})`);
        const o = clamp((m.hold - m.T) / 0.25, 0, 1);
        m.g.setAttribute('opacity', f(o));
        if (o <= 0) m.kind = '';
    }
    const beside = q => () => { const [x, y] = headOf(q, 56, 17); return [x, y, q.dir]; };
    const behind = q => () => { const [x, y] = headOf(q, 27, 16); return [x, y, -q.dir]; };

    // ---------------------------------------------------------------- a thing of the speaker's that crosses over
    let toss = null;
    function throwThing(from, to, P) {
        const spec = TOKEN[from.id]; if (!spec) return;
        toss = { from, to, spec, T: -0.4 };
        things.forEach((n, i) => {
            const on = i < spec.n; Object.assign(n, { on }); n.g.setAttribute('opacity', 0);
            if (!on) return;
            n.d.setAttribute('d', spec.d); n.d.setAttribute('fill', spec.d ? nightTint(spec.colour, P) : 'none');
            n.l.setAttribute('d', spec.l); n.l.setAttribute('stroke', spec.path === 'ripple' ? spec.colour : 'currentColor');
        });
    }
    function drawToss(dt) {
        if (!toss) return;
        toss.T += dt;
        const { from, to, spec } = toss, [dur, lag] = FLIGHT[spec.path], a = handOf(from), b = headOf(to, 50, 48), way = b[0] > a[0] ? 1 : -1;
        let alive = false;
        for (let i = 0; i < spec.n; i++) {
            const u = clamp((toss.T - i * lag) / dur, 0, 1), n = things[i];
            if (toss.T - i * lag < 0) { alive = true; continue; }
            if (u >= 1) { n.g.setAttribute('opacity', 0); continue; }
            alive = true;
            const up = 4 * u * (1 - u), e = ease(u), j = i - (spec.n - 1) / 2;
            let x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), r = 0, s = 0.92, sx = 1, o = Math.min(1, u * 9) * Math.min(1, (1 - u) * 6);
            if (spec.path === 'arc') { y -= up * 20; r = u * 330 * way; }
            else if (spec.path === 'dart') { const q = 1 - (1 - u) * (1 - u); x = lerp(a[0], b[0], q); y = lerp(a[1], b[1], q) - up * 7 + j * 5; sx = way; }
            else if (spec.path === 'glide') { x = lerp(a[0], b[0], e); y = lerp(a[1], b[1], e) - up * 5; s = 1.05; }
            else if (spec.path === 'float') { x = lerp(a[0], b[0], e) + Math.sin(u * 6.28 + i * 2) * 3; y -= up * (17 + i * 5); s = 0.8 + up * 0.3; }
            else if (spec.path === 'flutter') { x += j * 7 * up; y -= up * (15 + i * 5); r = (u * 260 + i * 80) * way; }
            else if (spec.path === 'bounce') { const g = pointOn(to, 40, 120)[1] - 5, h = u < 0.42 ? u / 0.42 : (u - 0.42) / 0.58; y = u < 0.42 ? lerp(a[1], g, h * h) : lerp(g, b[1], 1 - (1 - h) * (1 - h)); r = u * 420 * way; }
            else if (spec.path === 'roll') { y = Math.min(a[1] + 30 * u * 3, Math.max(pointOn(from, 40, 120)[1], pointOn(to, 40, 120)[1]) - 5); r = (x - a[0]) * 11; s = 1; }
            else if (spec.path === 'ripple') { const c = headOf(from, 44, 58); x = lerp(c[0], b[0], e); y = lerp(c[1], b[1], e); s = 0.5 + u * 2.4; o *= 0.9; }
            n.g.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${f(s * sx)} ${f(s)})`);
            n.g.setAttribute('opacity', f(o));
        }
        if (!alive) toss = null;
    }

    // ---------------------------------------------------------------- the balloon
    function say(q, id, beat, view) {
        const fs = clamp(14.6 / view.ppu, view.small || 6.8, view.big || 9.2), pitch = fs * 1.28;
        bub.lines = columnsOf(beat.text, 9).slice(0, bub.cols.length);
        const n = bub.lines.length, tall = Math.max(...bub.lines.map(c => [...c].length)), w = Math.max(20, n * pitch + 12), h = tall * fs * 1.02 + 14;
        const tip = headOf(q, 47, 12); tip[1] -= 2.5;
        // over the speaker, leaning away from the other, inside the frame
        const mid = arcDelta(scene.mid, view.s, L), lo = mid - view.vw / 2 + w / 2 + 4, hi = mid + view.vw / 2 - w / 2 - 4;
        const cx = clamp(tip[0] - q.dir * (w / 2 - 7), lo, Math.max(lo, hi)), cy = tip[1] - 9 - h / 2;
        const style = beat.mood === '!' ? 'burst' : VOICE[id] && VOICE[id] !== 'burst' ? VOICE[id] : 'round';
        const b = balloon(style, w, h, tall + n * 3);
        for (const k of [bub.body, bub.over]) k.setAttribute('transform', `translate(${f(cx)} ${f(cy)})`);
        bub.body.setAttribute('d', b.d); bub.body.setAttribute('stroke-dasharray', b.dash || 'none'); bub.over.setAttribute('d', b.over);
        const tx = clamp(tip[0], cx - w / 2 + 10, cx + w / 2 - 10), ty = cy + footOf(style, w, h, tx - cx) - 2;
        bub.tail.setAttribute('d', style === 'wisp' ? `M${f(tx - 1.9)} ${f(ty + 5)} a1.9 1.7 0 1 0 3.8 0 a1.9 1.7 0 1 0 -3.8 0Z M${f(lerp(tx, tip[0], 0.7) - 1.2)} ${f(ty + 9)} a1.2 1.1 0 1 0 2.4 0 a1.2 1.1 0 1 0 -2.4 0Z`
            : `M${f(tx - 3.4)} ${f(ty)} Q${f(tx - 1.6)} ${f(ty + 5)} ${f(tip[0])} ${f(tip[1])} Q${f(tx + 2.6)} ${f(ty + 5)} ${f(tx + 3.4)} ${f(ty)}`);
        const top = cy - tall * fs * 1.02 / 2 + 0.4;
        bub.cols.forEach((c, i) => { c.textContent = ''; c.setAttribute('font-size', f(fs)); c.setAttribute('x', f(cx + ((n - 1) / 2 - i) * pitch)); c.setAttribute('y', f(top)); });
        Object.assign(bub, { T: 0, dur: holdOf(beat.text), tip, shown: 0, open: true });
    }
    function drawBubble(dt) {
        if (!bub.open) return;
        bub.T += dt;
        const { T, dur, tip } = bub, s = T < 0.13 ? lerp(0.5, 1.06, T / 0.13) : T < 0.22 ? lerp(1.06, 1, (T - 0.13) / 0.09) : 1, o = Math.min(1, T * 14) * clamp((dur - T) / 0.16, 0, 1);
        bub.g.setAttribute('transform', `translate(${f(tip[0])} ${f(tip[1])}) scale(${f(s)}) translate(${f(-tip[0])} ${f(-tip[1])})`);
        bub.g.setAttribute('opacity', f(o));
        const upTo = Math.floor(T * REVEAL);
        if (upTo !== bub.shown) {
            let left = upTo;
            for (let i = 0; i < bub.lines.length; i++) { const c = [...bub.lines[i]], t = c.slice(0, Math.max(0, left)).join(''); if (bub.cols[i].textContent !== t) bub.cols[i].textContent = t; left -= c.length; }
            bub.shown = upTo;
        }
        if (T >= dur) { bub.open = false; bub.g.setAttribute('opacity', 0); }
    }

    // ---------------------------------------------------------------- the scene
    // on the way in from the gate, on the way out to it, or just standing about: anybody may be stopped for a word
    const free = (r, asked) => r.visible && (r.mode === 'stand' || r.mode === 'walk') && !r.external && !r.after && !r.scene && !r.later && r.queue.length < 3 && (asked || (!r.gest && (r.mode === 'walk' || r.a.stage !== 'think')));
    const wait = (a, b) => Math.abs(arcDelta(a.s, b.s, L)) / (residents.speedOf(a) + residents.speedOf(b));
    const width = r => r.look.scale * (r.look.build || 1);

    function begin(x, y, asked) {
        const key = pairKey(x.id, y.id), was = seen.get(key) || { t: -1e9, n: 0 }, tie = rel.get(key);
        const script = scriptFor(TALK, x.id, y.id, { rain: town.weather.rain > 0.12, night: night > 0.5, seen: was.n });
        const a = residents.byId.get(script.first), b = residents.byId.get(script.second), side = arcDelta(a.s, b.s, L) >= 0 ? 1 : -1;
        const bows = GREET[tie ? tie.tone : 'none'].includes('='), gap = 15.5 * (width(a) + width(b)) + (bows ? 9 : 0), pe = layout.byPlace.get(placeOf(a));
        // the middle, moved aside if somebody else is standing there
        const others = residents.list.filter(o => o !== a && o !== b && placeOf(o) === placeOf(a) && (o.mode === 'stand' || o.mode === 'walk')).map(o => (o.mode === 'walk' ? o.target : o.s));
        const m0 = meetAt(a.s, arcDelta(a.s, b.s, L), residents.speedOf(a), residents.speedOf(b)), room = m => others.reduce((q, o) => Math.min(q, Math.abs(arcDelta(m - gap / 2, o, L)), Math.abs(arcDelta(m + gap / 2, o, L))), 99);
        let mid = clamp(m0, pe.s0 + 40, pe.s1 - 40), best = room(mid);
        for (let k = 1; best < 26 && k < 14; k++) for (const m of [m0 - k * 8, m0 + k * 8]) if (m > pe.s0 + 40 && m < pe.s1 - 40 && room(m) > best) { best = room(m); mid = m; }
        mid = ((mid % L) + L) % L;
        scene = { a, b, people: [a, b], key, tie: tie || null, tone: tie ? tie.tone : 'none', script, asked, phase: 'walk', T: 0, i: -1, mid, gap, thrown: new Set(), hurry: false, beat: null, place: placeOf(a) };
        for (const q of [a, b]) { q.scene = scene; q.gest = null; q.act.sig = 0; q.leaving = q.mode === 'walk' && q.purpose === 'toGate'; }
        residents.walkTo(a, mid - side * gap / 2); residents.walkTo(b, mid + side * gap / 2);
        seen.set(key, { t: now, n: was.n + 1 });
        if (!frame) stage.setAttribute('transform', `rotate(${f((mid / R) * 57.29578)}) translate(0 ${f(-R)})`);
        stage.style.display = '';
        town.gather(scene.place, mid, gap / 2 + 8 + (a.partner || b.partner ? 25 : 0));
        onChange(scene);
    }
    function finish(gap = 7 + Math.random() * 7) {
        if (!scene) return;
        const s = scene; scene = null; toss = null; bub.open = false; s.phase = 'done';
        for (const n of things) n.g.setAttribute('opacity', 0);
        for (let i = 0; i < marks.length; i++) mark(i, '');
        bub.g.setAttribute('opacity', 0); stage.style.display = 'none';
        town.disperse(s.place);
        for (const q of s.people) {
            q.scene = null; cue(q, 'rest'); if (q.partner) cue(q.partner, 'rest');
            const m = q.later; q.later = null;
            if (q.leaving) { q.leaving = false; if (q.mode === 'stand' || q.mode === 'walk') residents.leave(q); continue; }
            if (m) residents.trade(m);
            if (!q.after && !q.external && !q.queue.length && q.mode === 'stand') residents.home(q);
        }
        rest = gap;
        onChange(s);
    }

    function nextBeat(P, view) {
        const s = scene; s.i++; s.T = 0;
        if (s.i >= s.script.beats.length || s.hurry && s.i > 0) { part(); return; }
        const beat = s.script.beats[s.i], r = s.people[beat.who], other = s.people[1 - beat.who];
        const q = beat.second && r.partner ? r.partner : r, react = reactTo(beat.mood, s.tone);
        s.phase = 'line'; s.beat = beat; s.speaker = r;
        cue(q, beat.mood); cue(other, react);
        if (q !== r) cue(r, 'h'); else if (r.partner) cue(r.partner, 'n');
        if (other.partner) cue(other.partner, react === '=' ? '=' : 'n');
        if (beat.mood === '*') residents.signing(r);
        if (beat.mood === '~' || beat.mood === '<' || beat.second) town.laugh(s.place);
        say(q, r.id, beat, view);
        mark(0, SAY_MARK[beat.mood] || '', beat.mood === '<' || beat.mood === '%' ? behind(q) : beside(q));
        mark(1, HEAR_MARK[react] || '', react === '<' ? behind(other) : beside(other));
        mark(2, s.tone === 'rival' && beat.mood === '-' ? 'spark' : '', () => { const h = headOf(q, 60, 30), g = headOf(other, 60, 30); return [(h[0] + g[0]) / 2, (h[1] + g[1]) / 2]; }, 0.9);
        if (!s.thrown.has(r.id) && q === r) { s.thrown.add(r.id); throwThing(r, other, P); }
        onChange(s);
    }
    function part() {
        const s = scene, how = s.hurry ? 'bow' : partingOf(s.tone);
        s.phase = 'part'; s.how = how; s.T = 0; s.beat = null; heard.add(s.key);
        mark(0, ''); mark(1, ''); mark(2, '');
        for (const q of s.people) { cue(q, how === 'slip' && q === s.b ? 'n' : PART_POSE[how]); if (q.partner) cue(q.partner, how === 'turn' ? 'n' : PART_POSE[how]); }
        if (how === 'turn') for (const q of s.people) { q.dir = -q.dir; if (q.partner) q.partner.dir = q.dir; }
        if (how === 'turn') { mark(0, 'puff', beside(s.a), 1.4); mark(1, 'puff', beside(s.b), 1.4); }
        if (how === 'slip') mark(0, 'sweat', behind(s.a), 1.4);
        onChange(s);
    }

    function step(dt, P, view) {
        const s = scene; s.T += dt;
        for (const q of s.people) { if (q.mode === 'gone' || q.mode === 'out') return finish(4); if (q.queue.length > 2) s.hurry = true; }
        if (!s.a.visible && !s.b.visible) return finish(2);
        if (s.phase === 'walk') {
            if (s.T > 28) return finish(3);
            const here = s.people.map(q => q.mode === 'stand' && q.go < 0.03);
            here.forEach((h, i) => { if (h) face(s.people[i], s.people[1 - i]); });
            if (here[0] && here[1]) {
                s.phase = 'greet'; s.T = 0;
                GREET[s.tone].forEach((g, i) => { cue(s.people[i], g); if (s.people[i].partner) cue(s.people[i].partner, g === 'face' ? 'h' : g); });
                if (s.tone === 'rival') mark(2, 'spark', () => { const h = headOf(s.a, 60, 28), g = headOf(s.b, 60, 28); return [(h[0] + g[0]) / 2, (h[1] + g[1]) / 2]; }, 1);
                if (s.tone === 'friend') { mark(0, 'laugh', beside(s.a), 0.9); mark(1, 'laugh', beside(s.b), 0.9); }
                if (s.tone === 'wary') mark(1, 'bang', beside(s.b), 0.9);
                onChange(s);
            }
        } else if (s.phase === 'greet') { if (s.T > (GREET[s.tone][0] === '=' ? 1.7 : 1.15)) nextBeat(P, view); }
        else if (s.phase === 'line') { if (!bub.open && s.T > bub.dur + 0.12) nextBeat(P, view); }
        else if (s.phase === 'part') {
            if (s.how === 'clap') CLAPS.forEach((c, i) => { if (s.T >= c && s.T - dt < c) mark(i % 2, 'clap', () => { const h = handOf(s.a), g = handOf(s.b); return i % 2 ? [g[0], g[1]] : [h[0], h[1]]; }, 0.32); });
            if (s.T > (s.how === 'turn' ? 1.5 : 1.9)) finish();
        }
    }

    function update(t, dt, P, view) {
        now += dt; night = P.night; palette = P;
        if (scene) step(dt, P, view);
        else {
            rest -= dt; look -= dt;
            if (rest < 0 && look < 0) {
                look = 0.5;
                for (const [k, until] of wanted) if (until < now) wanted.delete(k);
                const people = residents.list.filter(r => free(r, false)).map(r => ({ id: r.id, r, s: r.s, v: residents.speedOf(r), place: placeOf(r), x: arcDelta(view.s, r.s, L) }));
                const pair = people.length > 1 && pickPair(people, { rel, seen, wanted, t: now, reach: REACH, edge: view.vw / 2 - 34, dist: (p, q) => arcDelta(p, q, L) });
                if (pair) begin(pair[0].r, pair[1].r, false);
            }
        }
        for (const q of [...acting]) act(q, dt);
        if (scene) { for (const m of marks) drawMark(m, dt); drawToss(dt); drawBubble(dt); }
    }

    return {
        update, rel, heard, stage,
        get scene() { return scene; },
        /** the economy says these two have just come face to face: they talk first */
        met(m) { wanted.set(pairKey(m.agent, m.other), now + 90); },
        /** you asked for it: the one tapped before and the one tapped now. → true when they are on their way */
        meet(a, b) {
            if (!a || !b || a === b || placeOf(a) !== placeOf(b) || wait(a, b) > REACH_ASKED) return false;
            if (scene && scene.people.includes(a) && scene.people.includes(b)) return true;
            if (scene) finish(0);
            if (!free(a, true) || !free(b, true)) return false;
            begin(a, b, true);
            return true;
        },
        /** somebody near enough to be asked over */
        mateOf(r) {
            let best = null, top = REACH_ASKED;
            for (const o of residents.list) if (o !== r && free(o, true) && placeOf(o) === placeOf(r)) { const w = wait(r, o); if (w < top) { top = w; best = o; } }
            return best;
        },
        /** the words alone, for a reader who has asked for no motion */
        read(a, b) { const s = scriptFor(TALK, a.id, b.id, {}); return s.beats.map(x => ({ who: x.who ? s.second : s.first, second: x.second, text: x.text })); }
    };
}
