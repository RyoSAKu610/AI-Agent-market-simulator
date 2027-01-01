// 江戸前 Edomae: edges, races, safety and upkeep. Each case is something that went wrong once.
// Run: node edomae/tools/quality.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { anything, open, outcome, pending, rest } from './stand-in.mjs';

const text = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8'), cases = [], check = (name, fn) => cases.push([name, fn]);
const math = { clamp: (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, smooth: (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, rng: () => () => 0.5, fbm: () => 0.5, ridged: () => 0.5, rgb: () => [0.5, 0.5, 0.5] };

// ---------------------------------------------------------------- edges
check('large sums keep their digits (兆 and up), and no sum is "undefined"', async () => {
    const { kanjiNumber, amountText } = await open('news.js'), yen = { name_ja: '銭', to_base: 1 };
    assert.equal(kanjiNumber(99999999), '九千九百九十九万九千九百九十九'); assert.equal(kanjiNumber(1e8), '一億'); assert.equal(kanjiNumber(1e12), '一兆'); assert.equal(kanjiNumber(1e12 + 5), '一兆五'); assert.equal(kanjiNumber(123456789012345), '百二十三兆四千五百六十七億八千九百一万二千三百四十五');
    for (const n of [Infinity, 1e300, -5, NaN, '12', null, undefined]) { assert.ok(!/undefined|NaN/.test(kanjiNumber(n)), String(n)); assert.ok(kanjiNumber(n).length > 0); }
    assert.equal(kanjiNumber(0), '零'); assert.equal(kanjiNumber('12'), '十二'); assert.equal(amountText(320, { ...yen, to_base: -4 }), '三百二十銭', 'a rate below nothing is no rate'); assert.ok(!/undefined/.test(amountText(1e300, { ...yen, to_base: 1e-9 })));
});
check('a headline is never cut through the middle of a character', async () => {
    const { headline } = await open('news.js');
    for (let max = 1; max < 14; max++) { const s = headline({ message: 'ああああああああ𠮷野家の𩸽' }, max); assert.ok(s.isWellFormed(), `${max}: ${JSON.stringify(s)}`); assert.ok([...s].length <= max, `${max}: ${s}`); }
    assert.equal(headline({ message: '𠮷野家' }, 3), '𠮷野家', 'three characters fit in three'); assert.equal(headline({ message: 'あいう' }, 0), ''); assert.equal(headline(null), '');
});
check('the frame has a size even when the card has none yet', async () => {
    const { frameFor } = await open('frame.js'); for (const [w, h] of [[0, 0], [NaN, NaN], [undefined, 500], [1e9, 1], [1, 1e9], [-5, -5]]) for (const [k, v] of Object.entries(frameFor(w, h))) if (k !== 'portrait') assert.ok(Number.isFinite(v), `${w}×${h}: ${k} = ${v}`);
});
check('a broken figure file is refused, and says what is wrong', async () => {
    const { readFigure } = await open('solid/figfile.js'), good = new Uint8Array(gunzipSync(readFileSync(new URL('../figures/kisuke.lite.fig', import.meta.url)))), n = good[0] | (good[1] << 8), h = JSON.parse(new TextDecoder().decode(good.subarray(4, 4 + n)));
    const remade = change => { const q = { ...h, ...change }, s = new TextEncoder().encode(JSON.stringify(q)), o = new Uint8Array(4 + s.length + good.length - 4 - n); new DataView(o.buffer).setUint32(0, s.length, true); o.set(s, 4); o.set(good.subarray(4 + n), 4 + s.length); return o; };
    assert.equal(readFigure(good).id, 'kisuke'); assert.equal(readFigure(remade({})).id, 'kisuke');
    assert.throws(() => readFigure(new Uint8Array(0)), /^Error: figure/); assert.throws(() => readFigure(new Uint8Array([255, 255, 255, 127, 123, 125])), /^Error: figure/); assert.throws(() => readFigure(new TextEncoder().encode('<!doctype html><title>404</title>')), /^Error: figure/);
    assert.throws(() => readFigure(good.subarray(0, good.length - 9)), /expected/); assert.throws(() => readFigure(remade({ verts: -3 })), /^Error: figure/); assert.throws(() => readFigure(remade({ lo: [0, null, 0] })), /^Error: figure/);
    assert.throws(() => readFigure(remade({ bones: h.bones.slice(0, 5) })), /joint/, 'skin on a joint that is not there');
    const bad = good.slice(), I = good.length - h.tris * 6; bad[I + 40] = 255; bad[I + 40 + h.tris * 3] = 255; assert.throws(() => readFigure(bad), /corner/, 'a corner that is no vertex');
});
check('a wheel that counts in lines walks as far as one that counts in pixels', async () => {
    const { wheelPx } = await open('hands.js'); assert.deepEqual(wheelPx({ deltaX: 0, deltaY: 100, deltaMode: 0 }), [0, 100]); const [, line] = wheelPx({ deltaX: 0, deltaY: 3, deltaMode: 1 }); assert.ok(line >= 80 && line <= 130, `${line}`); assert.deepEqual(wheelPx({ deltaX: -1, deltaY: 0, deltaMode: 2 }, 600), [-600, 0]);
    for (const f of ['js/solid/app.js', 'js/main.js']) { assert.match(text(f), /wheelWalk\(e/, f); assert.ok(!/e\.delta[XY]\) > Math\.abs/.test(text(f)), `${f} reads the wheel through hands.js`); }
});

// ---------------------------------------------------------------- the water's picture
check('the reflection is as large as the picture asks, whichever comes first', async () => {
    globalThis.devicePixelRatio = 1; const made = [], T = anything({ WebGLRenderTarget: class { constructor(w, h, o = {}) { Object.assign(this, { width: w, height: h, texture: anything(), o }); made.push(this); } setSize(w, h) { this.width = w; this.height = h; } } }), yard = { T, AIR: anything(), GRAIN: anything(), ...math };
    const { openStage } = await open('solid/stage.js', { './yard.js': yard }), pool = { x: 0, z: 0, w: 4, d: 3, y: 0 };
    for (const lite of [false, true]) { made.length = 0; const s = openStage({ append() {} }, { lite }), k = lite ? 0.36 : 0.5; s.size(1180, 595); const before = made.length; s.water(pool); assert.equal(made.length, before + 1); const rt = made.at(-1); assert.deepEqual([rt.width, rt.height], [Math.round(1180 * k), Math.round(595 * k)], `lite ${lite}`); s.size(390, 700); assert.deepEqual([rt.width, rt.height], [Math.round(390 * k), Math.round(700 * k)]); s.water(pool); assert.equal(made.at(-1), rt, 'one picture for every sheet of water'); }
});

// ---------------------------------------------------------------- the workshop
async function workshop() {
    const crew = []; globalThis.Worker = class { constructor() { this.got = []; this.how = 'work'; crew.push(this); } postMessage(m) { this.got.push(m); if (this.how === 'work') queueMicrotask(() => this.onmessage?.({ data: { job: m.job, out: { pos: new Float32Array(30), kind: m.kind } } })); if (this.how === 'fail') queueMicrotask(() => this.onmessage?.({ data: { job: m.job, err: 'no clay' } })); } terminate() { this.how = 'gone'; } };
    return { crew, ...await open('solid/workshop.js') };
}
check('a form that failed once can be asked for again, and the bar still fills', async () => {
    const { crew, openWorkshop, make, progress } = await workshop(); openWorkshop(1); crew[0].how = 'fail'; assert.equal(await outcome(make('cat')), 'refused: no clay'); crew[0].how = 'work'; assert.equal((await outcome(make('cat'))).kind, 'cat'); const [done, asked] = progress(); assert.equal(done, asked);
});
check('the same form is made once, however many ask', async () => { const { crew, openWorkshop, make } = await workshop(); openWorkshop(2); const [a, b] = await Promise.all([make('dog', { q: 1 }), make('dog', { q: 1 })]); assert.equal(a, b); assert.equal(crew[0].got.length + crew[1].got.length, 1); });
check('when a sculptor stops, the work goes to another and nobody waits for ever', async () => {
    const { crew, openWorkshop, make, progress } = await workshop(); openWorkshop(2); crew[0].how = crew[1].how = 'busy'; const a = make('a'), b = make('b'); crew[0].onerror({ message: 'out of memory' }); for (const w of crew) if (w.how === 'busy') { w.how = 'work'; for (const m of w.got.splice(0)) w.postMessage(m); }
    assert.equal((await outcome(a)).kind, 'a'); assert.equal((await outcome(b)).kind, 'b'); for (const k of 'cdefg') assert.equal((await outcome(make(k))).kind, k); const [done, asked] = progress(); assert.equal(done, asked);
    // a crew that cannot work at all: everybody is told, nobody hangs
    const lost = await workshop(); lost.openWorkshop(2); let k = 0; const c = lost.make('x'); while (k < 20 && lost.crew.some(w => w.how !== 'gone')) { k++; for (const w of [...lost.crew]) if (w.how !== 'gone') { w.how = 'dead'; w.onerror({ message: 'no module' }); w.how = 'gone'; } } assert.ok(k < 20, 'it does not hire for ever'); assert.match(String(await outcome(c)), /refused|x/); assert.match(String(await outcome(lost.make('y'))), /refused/);
});
check('late word from a sculptor that was let go does no harm', async () => { const { crew, openWorkshop, make } = await workshop(); openWorkshop(1); crew[0].how = "busy"; const a = make("a"); await rest(); const job = crew[0].got[0].job, old = crew[0]; old.onerror({ message: 'x' }); await outcome(a); old.onmessage?.({ data: { job, out: {} } }); old.onmessage?.({ data: { job: 999, out: {} } }); });

// ---------------------------------------------------------------- fetching
const answer = (body, { status = 200, gap = 0, stop = Infinity } = {}) => ({ ok: status < 400, status, headers: new Headers(), body: new ReadableStream({ async start(c) { for (let i = 0; i < body.length; i++) { if (i >= stop) return; if (gap) await rest(gap); c.enqueue(new Uint8Array([body[i]])); } c.close(); } }) });
check('a stalled download is given up and tried again; a slow one is left alone', async () => {
    const { fetchAll } = await open('solid/fetch.js'), opt = { tries: 3, stall: 60, wait: 1 }, read = async b => [...new Uint8Array(await b.arrayBuffer())]; let k = 0;
    assert.deepEqual(await read(await fetchAll('a', { ...opt, get: async () => (++k < 2 ? answer([1, 2, 3], { stop: 1 }) : answer([1, 2, 3])) })), [1, 2, 3]); assert.equal(k, 2);
    k = 0; assert.match(String(await outcome(fetchAll('b', { ...opt, get: (u, { signal }) => { k++; return new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason))); } }), 900)), /refused/, 'no answer at all'); assert.equal(k, 3);
    assert.deepEqual(await read(await fetchAll('c', { ...opt, get: async () => answer([1, 2, 3, 4, 5, 6], { gap: 25 }) })), [1, 2, 3, 4, 5, 6], 'slow but moving');
    k = 0; await assert.rejects(fetchAll('d', { ...opt, get: async () => { k++; return answer([], { status: 404 }); } }), /404/); assert.equal(k, 1, 'what is not there is not asked for again'); k = 0; await assert.rejects(fetchAll('e', { ...opt, get: async () => { k++; return answer([], { status: 503 }); } }), /503/); assert.equal(k, 3);
});
check('every point of a modelled body knows which way it faces', async () => {      // thin cloth folded back on itself once left points facing nowhere: white squares on Kane's robe
    const { readFigure } = await open('solid/figfile.js'), { FIGURES } = await open('solid/wardrobe.js');
    for (const id of FIGURES) for (const name of [id, `${id}.lite`]) { const { nor } = readFigure(gunzipSync(readFileSync(new URL(`../figures/${name}.fig`, import.meta.url)))); let lost = 0; for (let i = 0; i < nor.length; i += 3) if (Math.hypot(nor[i], nor[i + 1], nor[i + 2]) < 60) lost++; assert.equal(lost, 0, `${name}: points facing nowhere`); }
});
check('a sleeve hangs from the arm, not from the skirt', async () => {      // grown together under the arm, Lira's whole skirt went up with her sleeves when she sang
    const { readFigure } = await open('solid/figfile.js'), plan = JSON.parse(text('tools/figures.json')); let seen = 0;
    for (const [id, { free, scale }] of Object.entries(plan)) if (free) {
        seen++; const f = readFigure(gunzipSync(readFileSync(new URL(`../figures/${id}.fig`, import.meta.url)))), n = f.pos.length / 3, top = (free - 0.01) * scale, same = new Map(), up = new Int32Array(n), of = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
        for (let i = 0; i < n; i++) { const key = `${f.pos[i * 3]},${f.pos[i * 3 + 1]},${f.pos[i * 3 + 2]}`; up[i] = same.get(key) ?? i; if (up[i] === i) same.set(key, i); }
        for (let t = 0; t < f.idx.length; t += 3) { const c = [f.idx[t], f.idx[t + 1], f.idx[t + 2]]; if (c.every(i => f.pos[i * 3 + 1] < top)) { up[of(c[1])] = of(c[0]); up[of(c[2])] = of(c[0]); } }
        const arm = new Map(), all = new Map(); for (let i = 0; i < n; i++) if (f.pos[i * 3 + 1] < top - 0.06) { let w = 0; for (let k = 0; k < 4; k++) { const b = f.bone[i * 4 + k]; if ((b > 2 && b < 9) || b > 14) w += f.wt[i * 4 + k] / 255; } const p = of(i); all.set(p, (all.get(p) || 0) + 1); arm.set(p, (arm.get(p) || 0) + w); }
        const big = [...all].filter(([, m]) => m > 300).map(([p, m]) => arm.get(p) / m); assert.equal(big.filter(v => v > 0.9).length, 2, `${id}: two arms, ${big.map(v => v.toFixed(2))}`); assert.equal(big.filter(v => v < 0.1).length, big.length - 2, `${id}: the rest is body, ${big.map(v => v.toFixed(2))}`);
    }
    assert.ok(seen >= 7);
});
check('a gesture fits every body', async () => {      // meant for one height of shoulder, an umbrella was once held up by the elbow
    const { aimOn, readFigure } = await open('solid/figfile.js'), { BONES } = await open('solid/forms.js'), { FIGURES } = await open('solid/wardrobe.js'), usual = BONES.person({}), long = J => Math.hypot(...[0, 1, 2].map(k => J[7][k] - J[6][k])) + Math.hypot(...[0, 1, 2].map(k => J[8][k] - J[7][k]));
    for (const g of [[0.14, 1.24, 0.2], [0.03, 1.31, 0.17], [0.12, 1.14, 0.46], [0.2, 1.78, 0.3]]) {
        aimOn(usual, usual)(g).forEach((v, k) => assert.ok(Math.abs(v - g[k]) < 1e-9, 'the usual body is left alone'));
        for (const id of FIGURES) { const J = readFigure(gunzipSync(readFileSync(new URL(`../figures/${id}.fig`, import.meta.url)))).bones, to = aimOn(usual, J)(g); assert.equal(Math.sign(to[1] - J[6][1]), Math.sign(g[1] - usual[6][1]), `${id}: above or below the shoulder, as meant`); const share = (to[1] - J[6][1]) / long(J), meant = (g[1] - usual[6][1]) / long(usual); assert.ok(Math.abs(share - meant) < 1e-6, `${id}: ${share} for ${meant}`); }
    }
});
check('a modelled body asks again for its surface as well as its shape', () => { const s = text('js/solid/figure.js'); assert.match(s, /fetchAll\(at\(`\$\{id\}\.webp`\)/); assert.ok(!/[^.\w]fetch\(/.test(s), 'every request goes through fetch.js'); });

// ---------------------------------------------------------------- journeys
async function road(over = {}) {
    const { createJourney } = await open('solid/journey.js'), log = [], raised = [], dropped = []; const waits = []; let shut = true;
    const veil = { get shut() { return shut; }, async close() { if (!shut) log.push('shut'); shut = true; }, async open() { log.push(`open ${j.here?.entry}`); shut = false; } };
    const j = createJourney({ veil, keep: 2, stamp: entry => ({ key: entry, entry }), raise: o => { raised.push(o.entry); return over.raise ? over.raise(o, raised) : { drop() { dropped.push(o.entry); } }; }, name() {}, show(o, old) { log.push(`${shut ? '' : 'IN SIGHT '}show ${o.entry}`); }, settle: changed => { if (!over.slow) return; const p = pending(); waits.push(() => p.yes()); return Promise.race([p.job, (async () => { while (!changed()) await rest(2); })()]); }, trouble: (e, entry) => log.push(`trouble ${entry}: ${e.message}`) });
    return { j, log, raised, dropped, settle: () => { for (const w of waits.splice(0)) w(); } };
}
check('a change of mind behind the clouds: they open once, on the last place asked for', async () => {
    const { j, log, settle } = await road({ slow: true }); const a = j.to('edo', 0); await rest(8); settle(); await a; log.length = 0;
    const one = j.to('meiji', 0); await rest(8); assert.equal(j.here.entry, 'meiji', 'raised, and waiting for its people'); const two = j.to('ginga', 5); await rest(12); settle(); await Promise.all([one, two]);
    assert.deepEqual(log, ['shut', 'show meiji', 'show ginga', 'open ginga']); assert.equal(j.going, null);
});
check('a place that cannot be reached leaves you where you are, and can be asked for again', async () => {
    let bad = true; const { j, log } = await road({ raise: o => { if (o.entry === 'meiji' && bad) throw new Error('no signal'); return { drop() {} }; } }); await j.to('edo', 0); log.length = 0;
    assert.equal(await outcome(j.to('meiji', 0)), false); assert.deepEqual(log, ['shut', 'open edo', 'trouble meiji: no signal']); assert.equal(j.here.entry, 'edo'); assert.equal(j.going, null); bad = false; assert.equal(await outcome(j.to('meiji', 0)), true); assert.equal(j.here.entry, 'meiji');
    // turned to another place before the first one failed: that one counts
    const p = pending(), r = await road({ raise: o => (o.entry === 'far' ? p.job : { drop() {} }) }); await r.j.to('edo', 0); const t = r.j.to('far', 0); await rest(3); r.j.to('meiji', 0); p.no(new Error('no signal')); assert.equal(await outcome(t), true); assert.equal(r.j.here.entry, 'meiji'); assert.ok(!r.log.some(l => l.startsWith('trouble')));
});
check('reading ahead may fail without anybody noticing', async () => {
    let bad = true; const { j, log, raised } = await road({ raise: () => { if (bad && j2.here) throw new Error('no signal'); return { drop() {} }; } }), j2 = j; await j.to('edo', 0); log.length = 0; assert.equal(await j.ahead(['meiji', 'taisho']), false); assert.deepEqual(log, []); assert.equal(j.here.entry, 'edo'); bad = false; assert.equal(await j.ahead(['meiji']), true); assert.equal(raised.filter(x => x === 'meiji').length, 2, 'asked for again');
});
check('the first place must open: if it cannot, the page is told', async () => { const { j } = await road({ raise: () => { throw new Error('no signal'); } }); assert.equal(await outcome(j.to('edo', 0)), 'refused: no signal'); });
check('one place is raised at a time, the one on show is never taken down', async () => {
    let now = 0, most = 0; const { j, dropped } = await road({ raise: async o => { most = Math.max(most, ++now); await rest(2); now--; return { drop() { dropped.push(o.entry); } }; } });
    await j.to('a', 0); await Promise.all([j.ahead(['b', 'c']), j.ahead(['d'])]); await j.to('b', 0); await j.ahead(['c', 'a']); await j.ahead(['d', 'e']); assert.equal(most, 1); assert.ok(dropped.length >= 2, dropped.join()); assert.ok(!dropped.slice(-3).includes('b')); assert.equal(j.here.entry, 'b');
});

// ---------------------------------------------------------------- the street
async function town() {
    const W = await world(), { ringLayout } = await open('layout.js'), layout = ringLayout(W), jobs = [], T = anything(); globalThis.document = anything();
    class Body { constructor() { this.root = anything({ position: { set: (x, y, z) => { this.at0 = [x, y, z]; } } }); this.mesh = { castShadow: true }; this.fade = 1; this.wear = {}; this.bones = []; } pose() {} lamp() {} drop() { this.dropped = true; } at() { return anything(); } paper() {} }
    const shape = () => { const p = pending(); jobs.push(p); return p.job; }, yard = { T, ...math }, folk = { shape, Person: Body, Beast: Body, Bird: Body, Fish: Body, Wings: Body }, figure = { figure: shape, Figure: Body };
    const { createStreet } = await open('solid/street.js', { './yard.js': yard, './folk.js': folk, './figure.js': figure }), street = createStreet({ stage: { scene: anything(), S: { night: 0 } }, layout, W, lite: false, feed: [], words: { float() {} } });
    street.use({ list: [], speedOf: () => 30 }); const pl = { y: { tread: () => 0, lampAt: () => [0, 0, 0, 0, 1, 0] } }; return { street, jobs, layout, go: id => street.enter(pl, layout.byPlace.get(id), 12) };
}
let worldOnce = null; const world = () => (worldOnce ??= (async () => { const { buildWorld } = await import(`data:text/javascript;base64,${readFileSync(new URL('../../zipangu/js/data.js', import.meta.url)).toString('base64')}`); return buildWorld(Object.fromEntries(['world', 'eras', 'realms', 'districts', 'creatures', 'goods', 'currencies', 'agents', 'events', 'library'].map(k => [k, JSON.parse(readFileSync(new URL(`../../zipangu/world/${k}.json`, import.meta.url), 'utf8'))]))); })());
check('the clouds wait only for the people of the place now on show', async () => {
    const { street, jobs, go } = await town(); go('edo_sangaku'); const first = street.waiting; assert.ok(first > 4); assert.equal(first, jobs.length); street.leave(); assert.equal(street.waiting, 0, 'nobody is waited for between places'); go('edo_raiden'); assert.equal(street.waiting, jobs.length - first); for (const p of jobs.slice(0, first)) p.yes({}); await rest(); assert.equal(street.waiting, jobs.length - first, 'the ones left behind do not count'); for (const p of jobs) p.yes({}); await rest(); assert.equal(street.waiting, 0);
});
check('a body is not shown before it has been set down in the street', async () => {
    const { street, jobs, go } = await town(); go('edo_sangaku'); for (const p of jobs) p.yes({}); await rest(); const all = [...street.folk.map(p => p.o)]; assert.ok(all.length > 3 && all.every(o => o.b)); assert.ok(all.every(o => o.b.fade === 0), 'unseen while it still stands at the origin'); street.update(1, 1); assert.ok(all.every(o => o.b.fade > 0.99 && o.b.at0), 'one step of the still picture sets everybody down and shows them');
    const app = text('js/solid/app.js'); assert.match(app, /if \(reduce\) stand\(\)/, 'the still picture is set up again after every journey');
});
check('nobody wades: they skirt the water, or cross on the deck, and never jump sideways', async () => {
    const { banksOf, footOn } = await open('solid/banks.js'), lanes = [0.75, 1.3, 1.9, 2.4, 3], walk = (dry, name) => { const b = banksOf(20, dry); for (const z of lanes) { let was = null; for (let x = -19.5; x <= 19.5; x += 0.05) { const f = footOn(b, x, z); assert.ok(dry(x, f), `${name}: feet at ${x.toFixed(2)}, ${f.toFixed(2)}`); if (was !== null) assert.ok(Math.abs(f - was) < 0.12, `${name}: a jump at ${x.toFixed(2)}`); was = f; } } return b; };
    walk(() => true, 'open street'); walk((x, z) => z < 2.4, 'canal in front'); walk((x, z) => Math.hypot(x, z - 4) > 3, 'pond in front'); const pond = (x, z) => Math.hypot(x, z - 2) > 5, deck = (x, z) => Math.abs(x) < 6 && Math.abs(z - 0.1) <= 0.48; walk((x, z) => pond(x, z) || deck(x, z), 'pond across the whole street, with boards'); walk((x, z) => Math.abs(x + z * 0.3) > 2.4 || Math.abs(x) < 3.2 && Math.abs(z - 0.1) <= 0.8, 'a brook running aslant, with a bridge'); assert.equal(footOn(banksOf(20, () => true), 3, 2.4), 2.4);
});
check('who is near an animal is worked out once a frame, not once an animal', async () => {
    const { street, jobs, go } = await town(); go('edo_sangaku'); for (const p of jobs) p.yes({}); await rest(); street.update(0, 0.02); let k = 0; const { people } = street; people.values = function () { k++; return Map.prototype.values.call(this); }; people[Symbol.iterator] = function () { return Map.prototype.entries.call(this); }; assert.ok(street.beasts.length > 3); street.update(0.1, 0.02); assert.ok(k <= 1, `${k} times for ${street.beasts.length} animals`);
});

// ---------------------------------------------------------------- hands
check('a button let go outside the window ends the drag; the browser keeps its own keys', async () => {
    const { letGo, browserKey } = await open('hands.js'); assert.equal(letGo({ pointerType: 'mouse', buttons: 0 }), true); assert.equal(letGo({ pointerType: 'mouse', buttons: 1 }), false); assert.equal(letGo({ pointerType: 'touch', buttons: 0 }), false);
    for (const k of ['ctrlKey', 'metaKey', 'altKey']) assert.equal(browserKey({ [k]: true }), true, k); assert.equal(browserKey({ shiftKey: true }), false); for (const f of ['js/solid/app.js', 'js/main.js']) { assert.match(text(f), /letGo\(e\)/, f); assert.match(text(f), /if \(browserKey\(e\)\) return/, f); }
});

// ---------------------------------------------------------------- safety
check('the page allows only what it uses', () => {
    const page = text('index.html'), csp = page.match(/Content-Security-Policy" content="([^"]+)"/)[1], rule = k => (csp.split(';').map(s => s.trim().split(/\s+/)).find(s => s[0] === k) || [k]).slice(1); assert.deepEqual(rule('connect-src'), ["'self'"], 'it talks to its own site only'); assert.deepEqual(rule('worker-src'), ["'self'"]); assert.deepEqual(rule('object-src'), ["'none'"]); assert.deepEqual(rule('form-action'), ["'none'"]);
    const code = rule('script-src'); assert.ok(!/unsafe|esm\.sh|data:|blob:|\*/.test(code.join(' ')), code.join(' ')); assert.deepEqual(code.filter(s => /^https/.test(s)), ['https://cdn.jsdelivr.net/npm/three@0.187.0/build/']);
    // the only words inside the page are the list of fingerprints of the drawing library, and the policy knows them
    const inline = [...page.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)]; assert.equal(inline.length, 1); assert.match(inline[0][1], /type="importmap"/); assert.ok(code.includes(`'sha256-${createHash('sha256').update(inline[0][2]).digest('base64')}'`), 'the policy lists the import map'); const map = JSON.parse(inline[0][2]); assert.deepEqual(Object.keys(map), ['integrity']);
    const base = text('js/solid/gl.js').match(/'(https:[^']+\/)three\.module\.js'/)[1]; assert.equal(base, code.find(s => /^https/.test(s))); assert.deepEqual(Object.keys(map.integrity).sort(), [`${base}three.core.js`, `${base}three.module.js`]); for (const v of Object.values(map.integrity)) assert.match(v, /^sha384-[A-Za-z0-9+/]{64}$/); assert.ok(page.indexOf('importmap') < page.indexOf('js/start.js'));
});
check('the reason given is the real one', async () => {
    const { whyNot } = await open('sorry.js'); for (const m of ['loadWorld: ../zipangu/world/agents.json → HTTP 404', 'Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed']) assert.match(whyNot(new Error(m)), /世界のデータ/, m);
    for (const m of ['Failed to fetch dynamically imported module: https://x/app.js', 'error loading dynamically imported module: https://x/app.js', 'Importing a module script failed.']) assert.match(whyNot(new Error(m)), /three\.js/, m); assert.equal(whyNot(new Error('この端末のブラウザでは WebGL2 が使えません')), 'この端末のブラウザでは WebGL2 が使えません'); assert.ok(whyNot(null).length > 0);
});

// ---------------------------------------------------------------- upkeep
check('what nobody uses any more is let go, the oldest first; what is in use never is', async () => {
    const { createShelf } = await open('solid/shelf.js'), gone = [], s = createShelf({ most: 30, size: t => t.n, drop: t => gone.push(t.k) }), get = k => s.get(k, async () => ({ k, n: 10 })); const a = await get('a'); s.use(a); for (const k of 'bcdef') await get(k); assert.ok(!gone.includes('a')); assert.deepEqual(gone, ['b', 'c']); assert.equal(await get('d'), await get('d')); s.leave(a); assert.deepEqual(gone, ['b', 'c', 'e'], 'd was asked for since');
    s.use(a); s.use(a); s.leave(a); for (const k of 'ghijk') await get(k); assert.ok(!gone.includes('a'), 'somebody still wears it'); let tries = 0; const flaky = () => s.get('z', async () => { if (++tries < 2) throw new Error('once'); return { k: 'z', n: 1 }; }); assert.equal(await outcome(flaky()), 'refused: once'); assert.equal((await flaky()).k, 'z');
});
check('walking through all the places does not pile up bodies', async () => {
    const live = new Set(), yard = { T: anything(), matter: () => anything({ userData: { own: anything() } }), bodyOf: () => { const g = anything({ attributes: { position: { array: { byteLength: 1e6 } } }, index: { array: { byteLength: 1e5 } }, dispose: () => live.delete(g) }); live.add(g); return g; }, ...math }, { shape, Body } = await open('solid/folk.js', { './yard.js': yard, './workshop.js': { make: async () => ({}) } });
    for (let place = 0; place < 18; place++) { const here = []; for (let i = 0; i < 20; i++) here.push(new Body(await shape('person', { place, i }), null)); assert.ok(live.size >= 20); for (const b of here) b.drop(); } assert.ok(live.size < 45, `${live.size} bodies kept out of 360`);
});

let stray; for (const k of ['uncaughtException', 'unhandledRejection']) process.on(k, e => { stray = e; });
let bad = 0; for (const [name, fn] of cases) { try { stray = null; await Promise.race([fn(), rest(8000).then(() => { throw new Error('it never ends'); })]); await rest(); if (stray) throw stray; } catch (e) { bad++; console.log(`✗ ${name}\n    ${String(e && e.message || e).split('\n').slice(0, 3).join(' ').slice(0, 220)}`); } }
if (bad) { console.log(`edomae quality: ${bad} of ${cases.length} cases failed`); process.exit(1); } console.log(`edomae quality: ${cases.length} cases ok (edges, races, safety, upkeep)`); process.exit(0);
