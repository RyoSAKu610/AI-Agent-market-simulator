// 江戸前 Edomae 立体 — app: the eighteen places in the round. One place is on show at a time; walking past
// its edge draws the gold clouds of a 洛中洛外図 across, and the next place stands behind them. The world, the
// economy, who walks where, the conversations and what is said are the same modules as the line-art view
// (../residents.js, ../duet.js, ../banter.js, ../talk.js); only the bodies and the scenery are built here.
//
// Flags: ?at=<placeId> · ?tau=0.5 (pin the hour) · ?sekki=0…23 (pin the season) · ?rain=1|0 · ?speed=N ·
//        ?hanabi=1 (fireworks out of season) · ?lite=1|0 (the light or the full picture) · ?debug (no rAF; await window.__step(seconds)) · ?view=line
// Nothing is written to localStorage.

import { loadWorld } from '../../../zipangu/js/data.js';
import { createEconomy } from '../../../zipangu/js/sim.js';
import { CHARACTER_PROFILES } from '../../../zipangu/js/character-profiles.js';
import { el, f } from '../lib/ink.js';
import { palette } from '../lib/daynight.js';
import { ringLayout, arcDelta, placeShortJa, placeSubJa, districtShortJa, stripParens } from '../layout.js';
import { tauOf, kokuOfTau } from '../clock.js';
import { rainAt, wetness } from '../watermath.js';
import { companionOf } from '../looks.js';
import { headline, SHEET_TITLE, sheetOf } from '../news.js';
import { createResidents } from '../residents.js';
import { createDuets } from '../duet.js';
import { browserKey, letGo, wheelPx, wheelWalk } from '../hands.js';
import { T, AIR, clamp, lerp, smooth } from './yard.js';
import { openWorkshop, progress } from './workshop.js';
import { openStage, phaseOf, snowOf } from './stage.js';
import { raise } from './place.js';
import { createStreet, bodiless, blankLayer, laneZ, UNIT } from './street.js';
import { createVeil } from './veil.js';
import { createJourney } from './journey.js';
import { within } from './fetch.js';
import { createPlay } from './play.js';

const PLANS = { edo_sangaku: 'edo', sengoku_neji: 'edo', edo_raiden: 'edo', jomon_yuinawa: 'ancient', onmyoryo_rokoku: 'ancient', hiraizumi_zipangu: 'ancient', meiji_tamamushi: 'modern', taisho_tenki: 'modern', showa_hojo: 'modern', reiwa_mangekyo: 'modern', ginga_tetsudo: 'dream', ihatov: 'dream', tono: 'dream', sakura_mori: 'dream', ryugu_horai: 'dream', tsuki_no_miyako: 'dream', tenshu: 'dream', yume_juya: 'dream' };
const FOV = 28, STREET_Z = 1.9;
/** what falls or drifts in the air of a place: the season's own, then the place's */
function airOf(id, phase, rain, night) {
    const a = [], inside = id === 'ryugu_horai', sky = id === 'ginga_tetsudo' || id === 'tsuki_no_miyako';
    if (inside) return ['bubble', 'dust']; if (id === 'sakura_mori') a.push('petal'); if (sky) a.push('star'); if (id === 'sengoku_neji') a.push('spark');
    if (!sky && phase === 0) a.push('plum'); if (!sky && phase === 1 && id !== 'sakura_mori') a.push('petal'); if (phase === 5) a.push(['meiji_tamamushi', 'hiraizumi_zipangu', 'reiwa_mangekyo'].includes(id) ? 'ginkgo' : 'leaf'); if (phase === 7) a.push('snow'); else if (rain > 0.02) a.push('rain');
    if ((phase === 2 || phase === 3) && night > 0.4 && !rain) a.push('firefly'); if (phase === 4 && night < 0.4 && !rain || id === 'yume_juya') a.push('dust'); return a;
}

export async function open() {
    const q = new URLSearchParams(location.search), num = k => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null), $ = id => document.getElementById(id);
    const DEBUG = q.has('debug'), PIN = q.has('tau') ? (((num('tau') ?? 0.5) % 1) + 1) % 1 : null, SPEED = Math.max(0, num('speed') ?? 1), RAIN = num('rain'), HANABI = num('hanabi') > 0, SEKKI = num('sekki') === null ? null : ((Math.round(num('sekki')) % 24) + 24) % 24, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card = $('card'), host = $('stage'), cap = $('caption'), hud = { koku: $('koku'), sekki: $('sekki'), place: $('place-name'), sub: $('place-sub'), hint: $('hint') };
    card.classList.add('solid'); const veil = createVeil(card, { reduce }); veil.say('江戸前', '世界をひらいています');

    const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('この端末のブラウザでは WebGL2 が使えません');
    const info = probe.getExtension('WEBGL_debug_renderer_info'), gpu = info ? String(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '', small = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700; probe.getExtension('WEBGL_lose_context')?.loseContext();
    const LITE = num('lite') === null ? small || /swiftshader|llvmpipe|software/i.test(gpu) : num('lite') > 0;

    // ---------------------------------------------------------------- the world and its economy, exactly as in the line-art view
    const W = await loadWorld('../zipangu/world/'), eco = createEconomy(W, { seed: 1 }); for (let i = 0; i < 600; i++) { const ta = tauOf(eco.clock); if (ta > 0.6 && ta < 0.72) break; eco.step(0.5); }
    const layout = ringLayout(W), LEN = layout.total, feed = []; eco.on('*', m => { if (m && m.message) { feed.push(m); if (feed.length > 80) feed.splice(0, 40); } });
    openWorkshop(clamp((navigator.hardwareConcurrency || 4) - 1, 2, 4)); const stage = openStage(host, { lite: LITE }); stage.R.domElement.style.touchAction = 'none';

    // ---------------------------------------------------------------- what is written over the picture
    const svg = el('svg', { class: 'words', role: 'img', 'aria-label': '万華京ジパングの町並み。住人の暮らしが、昼と夜、季節で移ろう。 / The streets of Kaleidoscope Zipangu, by day and night and through the year.' }); host.appendChild(svg); const talkL = el('g', {}, svg), floatL = el('g', {}, svg), floats = [];
    const words = { float(text, at) { const n = el('text', { class: 'amount', 'text-anchor': 'middle' }, floatL); n.textContent = text; floats.push({ n, at, T: 0 }); } };

    // ---------------------------------------------------------------- the camera: where along the street, how near
    const START = layout.byPlace.get(q.get('at')) || layout.byPlace.get('edo_sangaku'), lens = { near: 1, want: 1, d: 17.6, w: 1, h: 1, tall: false, px: 1 }; let view = START.mid, vel = 0, now = 0, sekki = 0, tau = 0.5, rain = 0, wet = 0, airNow = [], tick = 0, turnT = 0;
    const v3 = new T.Vector3(), project = (x, y, z) => { v3.set(x, y, z).project(stage.camera); return [(v3.x + 1) / 2 * lens.w, (1 - v3.y) / 2 * lens.h]; }, xOf = s => arcDelta(road.here.entry.mid, s, LEN) / UNIT;
    function size() { const r = host.getBoundingClientRect(); lens.w = Math.max(1, r.width); lens.h = Math.max(1, r.height); lens.tall = lens.w / lens.h < 0.95; stage.camera.fov = lens.tall ? 33 : lens.w / lens.h > 2.1 ? 25 : FOV; stage.size(lens.w, lens.h); svg.setAttribute('viewBox', `0 0 ${f(lens.w)} ${f(lens.h)}`); aim(); }
    function aim() {
        const k = lens.near, u = clamp((k - 1) / 1.6), d = (lens.tall ? 19 : 17.6) / k, x = road.here ? xOf(view) : 0; lens.d = d; stage.camera.position.set(x, lerp(lens.tall ? 3.3 : 3.1, 1.7, u), STREET_Z + d); stage.camera.lookAt(x, lerp(lens.tall ? 4.2 : 2.55, 1.5, u), lerp(-3, STREET_Z, u)); stage.camera.updateMatrixWorld(); stage.S.focus = d * 0.74; lens.px = lens.h / (2 * d * Math.tan(stage.camera.fov * Math.PI / 360)); lens.half = lens.w / 2 / lens.px * UNIT;
    }

    // ---------------------------------------------------------------- places: raised ahead of time, kept while near
    const mods = new Map(), missed = new Map(); let breath = performance.now(); const pause = async () => { if (performance.now() - breath > (veil.shut ? 40 : 9)) { await new Promise(r => setTimeout(r)); breath = performance.now(); } };
    /** the plans of a group of places. A browser may remember that a module failed to load, so it is asked for by another name the next time */
    function loadPlans(key) { if (!mods.has(key)) { const n = missed.get(key) || 0; mods.set(key, within(import(`./places/${key}.js${n ? `?again=${n}` : ''}`), 30000, `町の図面 ${key} が届きません（module）`).catch(e => { mods.delete(key); missed.set(key, n + 1); throw e; })); } return mods.get(key); }
    const plansOf = key => loadPlans(key).catch(() => new Promise(r => setTimeout(r, 700)).then(() => loadPlans(key)));
    const step = (entry, by) => { const i = layout.places.indexOf(entry); return layout.places[(i + by + layout.places.length) % layout.places.length]; };
    /** the picture that does not move (reduced motion): once everybody has arrived it is drawn again with them in it */
    let later = 0; function stand() { clearInterval(later); later = setInterval(() => { if (street.waiting) return; clearInterval(later); street.update(now, 1); draw(0, true); }, 200); }
    const road = createJourney({
        veil, keep: LITE ? 2 : 3, stamp: entry => { const phase = phaseOf(sekki); return { key: entry.id + phase, entry, phase, sekki }; }, name: entry => veil.say(placeShortJa(entry.place), placeSubJa(entry.place)),
        raise: async ({ entry, sekki: at }) => raise((await plansOf(PLANS[entry.id]))[entry.id], stage, { W: (entry.s1 - entry.s0) / UNIT, sekki: at, lite: LITE, seed: 7, pause, info: { at: i => (entry.districts[Math.min(i, entry.districts.length - 1)].s - entry.mid) / UNIT, n: entry.districts.length, name: i => districtShortJa(entry.districts[Math.min(i, entry.districts.length - 1)].district) } }),
        show(o, before, s) {
            if (before) { street.leave(); before.pl.leave(); } view = s; vel = 0; lens.want = lens.near = 1; o.pl.enter(); street.enter(o.pl, o.entry, (o.entry.s1 - o.entry.s0) / 2 / UNIT); hideCaption(); label(); aim(); mark(); street.news(); residents.update(now, 0.001, inks(), 0, seen()); street.update(now, 0.001); draw(0, true);
        },
        async settle(changed) { const t0 = performance.now(); while (street.waiting && !changed() && performance.now() - t0 < (LITE ? 5000 : 3500)) await new Promise(r => setTimeout(r, 60)); if (reduce) stand(); },
        trouble(e, entry) { console.error(`江戸前: ${entry.id} へ行けませんでした`, e); vel = 0; turnT = 20; fill(`${placeShortJa(entry.place)}へ行けませんでした`, '町の図面が届きませんでした。通信がもどったら、もう一度えらんでください。', '', null); }
    });
    /** what will probably be wanted next */
    async function ahead() { const e = road.here.entry, x = arcDelta(e.mid, view, LEN) / ((e.s1 - e.s0) / 2); if (LITE && Math.abs(x) < 0.45) return true; const by = x < 0 ? -1 : 1; return road.ahead(LITE ? [step(e, by)] : [step(e, by), step(e, -by)]); }
    /** to another place (or the same one in its new season), behind the clouds */
    function travel(entry, s = entry.mid) { hint(false); return road.to(entry, s); }
    const seen = () => ({ s: view, half: lens.half + 25, place: road.here.entry.id });
    const inks = () => ({ ...palette(0.5), night: stage.S.night, lamp: stage.S.night });

    // ---------------------------------------------------------------- people
    const street = createStreet({ stage, layout, W, lite: LITE, feed, words });
    const residents = createResidents({ layer: blankLayer(), glowLayer: blankLayer(), layout, W, eco, figure: /** @type {any} */ (bodiless), toriiOf: () => null, onTap: null, onTrade: (r, m) => street.residentTrade(r, m, W.byId.good.get(m.good)), weather: street.weather }); for (const r of residents.list) r.pet = companionOf(r.def); street.use(residents);
    eco.on('depart', m => residents.depart(m)); eco.on('arrive', m => residents.arrive(m)); eco.on('trade', m => residents.trade(m));
    const origin = { x: 0, y: 0, k: 1 }, put = mid => { const x = xOf(mid), y = street.ground(x, STREET_Z), a = project(x, y, STREET_Z), b = project(x, y + 1, STREET_Z); origin.x = a[0]; origin.y = a[1]; origin.k = Math.max(0.05, (a[1] - b[1]) / UNIT); return origin; };
    const frame = { at(p, fx, fy, mid) { const o = put(mid), x = xOf(p.s), z = street.foot(x, laneZ(p.off)), k = (p.look.scale || 1) / 60, c = project(x + p.dir * k * (fx - 40) * 0.9, street.ground(x, z) + k * (120 - fy), z); return [(c[0] - o.x) / o.k, (c[1] - o.y) / o.k]; } };
    const duets = createDuets({ layer: talkL, layout, residents, town: street, W, frame, onChange: s => { if (talk.shown === s) showTalk(s); }, onTap: s => showTalk(s) }); eco.on('encounter', m => duets.met(m));

    // ---------------------------------------------------------------- the caption
    const talk = { shown: null, by: null }, taps = new Map(), found = new Set(); let selected = null;
    const plain = r => (r.def.name || r.def.name_ja).replace(/（[^）]*）/g, ''), speaker = (r, second) => (r.partner ? plain(r).split('・')[second ? 1 : 0] : plain(r));
    function fill(title, line, where, href, to, trait = '') { talk.shown = talk.by = null; cap.querySelector('b').textContent = title; cap.querySelector('.cap-trait').textContent = trait; cap.querySelector('.cap-line').textContent = line; cap.querySelector('.cap-where').textContent = where; const a = cap.querySelector('a'); a.hidden = !href; if (href) { a.href = href; a.textContent = to; } cap.hidden = false; }
    function hideCaption() { cap.hidden = true; selected = talk.shown = talk.by = null; } cap.querySelector('button').addEventListener('click', hideCaption);
    function showResident(r) { selected = r; const a = r.a, d = W.byId.district.get(a.at || r.district || a.home), pl = d ? W.byId.place.get(d.home) : null, where = a.at ? `${districtShortJa(d)}・${placeShortJa(pl)}` : '', who = CHARACTER_PROFILES[r.id], n = taps.get(r.id) || 0, says = who ? [who.gesture, `「${who.answer}」`, `ねがい：${who.wish}`, `いまの気分：${who.mood}`] : [], mate = r.scene ? null : duets.mateOf(r); fill(r.def.name || r.def.name_ja, says.length ? says[n % says.length] : a.activity || '', [[a.activity, where].filter(Boolean).join('　'), mate && `つづけて${plain(mate)}をタップすると、ふたりで話しだす`].filter(Boolean).join('\n'), `../zipangu/#/agent/${r.id}`, 'このひとのページへ →', r.cast ? r.cast.trait : ''); }
    function showTalk(s, r = talk.by || s.a) { const ties = s.tie ? s.tie.ties : [], full = ties.find(t => t.type.includes('（')) || ties[0], said = s.beat ? `${speaker(s.speaker, s.beat.second)}「${s.beat.text}」` : s.phase === 'walk' ? '歩み寄っていく' : s.phase === 'greet' ? '顔を見合わせる' : full ? `${plain(residents.byId.get(full.from))}から見ると、${full.type}` : 'はじめて言葉を交わしたふたり'; fill(`${plain(s.a)} × ${plain(s.b)}`, said, `${placeShortJa((layout.byPlace.get(s.place) || {}).place)}　きいた掛け合い ${duets.heard.size}`, `../zipangu/#/agent/${r.id}`, `${plain(r)}のページへ →`, ties.length ? [...new Set(ties.map(t => t.type.split('（')[0]))].join('／') : 'はじめまして'); talk.shown = s; talk.by = r; selected = r; }
    function tapResident(r) {
        const s = r.scene, before = selected; if (s && talk.shown !== s) return showTalk(s, r); taps.set(r.id, before === r ? (taps.get(r.id) || 0) + 1 : 0);
        if (!s && before && before !== r) { if (reduce) { fill(`${plain(before)} × ${plain(r)}`, duets.read(before, r).map(l => `${speaker(residents.byId.get(l.who), l.second)}「${l.text}」`).join('\n'), '', `../zipangu/#/agent/${r.id}`, `${plain(r)}のページへ →`); selected = r; return; } if (duets.meet(before, r)) return showTalk(duets.scene, r); } if (!s) residents.greet(r); showResident(r);
    }
    function tapFolk(p) {
        selected = null; if (p.sheet) { const m = p.line; fill(`${SHEET_TITLE[sheetOf(road.here.entry.family)] || '瓦版'}：${m ? headline(m, 60) : 'きょうの刷りはまだ'}`, m ? `${m.label || ''}の刷り` : '', placeShortJa(road.here.entry.place), m && m.agent ? `../zipangu/#/agent/${m.agent}` : null, '記事の住人へ →'); return; }
        if (!p.busy) { p.act = { kind: p.kind === 'keep' ? 'bow' : ['up', 'call', 'bow'][Math.floor(Math.random() * 3)], T: 0 }; p.goT = 0; p.T = 4; } const d = p.district ? p.district.district : (districtAt(p.x) || {}).district; if (d) showDistrict(d, p.kind === 'keep' ? '店番' : '');
    }
    const NAMES = { cat: ['猫', '背をのばして、こちらを見た。'], blackcat: ['黒猫', '目だけが光った。'], dog: ['犬', 'しっぽを振っている。'], fox: ['狐', '耳をぴんと立てた。'], hare: ['兎', 'ひとつ跳ねた。'], deer: ['鹿', '草を食むのをやめて、顔をあげた。'], sparrow: ['雀', 'ぱっと飛びたった。'], crow: ['烏', 'ひと声ぶん、羽ばたいた。'], crane: ['鶴', '大きく羽をひろげた。'], goose: ['雁', '空へあがった。'], turtle: ['亀', '首をすくめた。'], wings: ['蝶', 'ひらりと舞いあがった。'] };
    function tapBeast(a) { selected = null; a.tap = 0; if (a.c) { found.add(a.c.id); fill(stripParens(a.c.name_ja), a.c.name_en || '', `${(a.c.home || []).map(id => districtShortJa(W.byId.district.get(id))).filter(Boolean).slice(0, 2).join('・')}　みつけた生きもの ${found.size}`, `../zipangu/#/creature/${a.c.id}`, '図鑑で見る →'); } else { const [n, l] = NAMES[a.kind] || ['生きもの', '']; fill(n, l, a.owner ? `${plain(a.owner)}について歩いている` : placeShortJa(road.here.entry.place), null); } }
    const districtAt = x => road.here.entry.districts.reduce((b, d) => (Math.abs(xOf(d.s) - x) < Math.abs(xOf(b.s) - x) ? d : b)), first = t => { const s = stripParens(t).replace(/【[^】]*】/g, '').split('。').filter(Boolean); return s.length ? s[0] + '。' : ''; };
    const lookAt = new Map(); function showDistrict(d, trait = '') { const L = d.landmarks || [], n = lookAt.get(d.id) || 0; lookAt.set(d.id, n + 1); const m = n % (L.length + 1) ? L[n % (L.length + 1) - 1] : null, tag = /【史実】/.test(m ? m.description : d.summary) && !m ? '史実と創作' : m && /^【史実】/.test(m.description) ? '史実' : '創作'; fill(m ? stripParens(m.name_ja) : districtShortJa(d), first(m ? m.description : d.summary.replace(/^【史実】.*?。(?=【創作】)/, '')), `${districtShortJa(d)}・${placeShortJa(road.here.entry.place)}${L.length ? '　もう一度タップで、次の見どころ' : ''}`, `../zipangu/#/district/${d.id}`, 'この町のページへ →', trait || `【${tag}】`); }
    const caster = new T.Raycaster(), ndc = new T.Vector2(), play = createPlay({ stage, lite: LITE, still: reduce }), TREES = { sakura: '桜', ume: '梅', maple: '楓', ginkgo: '銀杏', willow: '柳', oak: '楢', kuwa: '桑', pine: '松', cedar: '杉' };
    function tapThing(px, py, ray) { // a tree, a lantern, the water
        const Y = road.here.pl.y, hit = play.find(Y, px, py, project, lens.px), p = road.here.phase, say = (t, l) => { selected = null; fill(t, l, placeShortJa(road.here.entry.place), null); }; if (hit && hit.lamp) { play.flare(hit.lamp); say('灯り', stage.S.night > 0.4 ? '火の粉がふわりと昇った。' : '昼のうちは、小さくまたたくだけ。'); return true; }
        if (hit) { const t = hit.tree, n = TREES[t.kind] || '木'; play.shake(t, p); say(n, p === 7 ? '積もった雪が、さらさらと落ちた。' : t.kind === 'sakura' && p === 1 || t.kind === 'ume' && p === 0 ? '花びらが、いっせいに舞った。' : p === 5 && !['pine', 'cedar'].includes(t.kind) ? '色づいた葉が、はらはらと散った。' : '葉がそよいで、二、三枚こぼれた。'); return true; }
        for (const w of Y.waters) { const k = (w.y - ray.origin.y) / ray.direction.y, x = ray.origin.x + ray.direction.x * k, z = ray.origin.z + ray.direction.z * k; if (k > 0 && Math.abs(x - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2 && Y.high(x, z) < w.y) { play.splash(x, w.y, z); say('水面', '輪がひろがって、魚が跳ねた。'); return true; } } return false;
    }
    function tap(px, py) { if (!road.here || road.going) return; const hit = street.pick(px, py, project); if (hit) { if (hit.resident) tapResident(hit.resident); else if (hit.folk) tapFolk(hit.folk); else tapBeast(hit.beast); return; } ndc.set(px / lens.w * 2 - 1, 1 - py / lens.h * 2); caster.setFromCamera(ndc, stage.camera); const o = caster.ray, g = road.here.pl.y, open = !cap.hidden; if (tapThing(px, py, o)) return; if (o.direction.y > -0.02 && py < lens.h * 0.2) return hideCaption(); const k = (0.2 - o.origin.z) / o.direction.z, x = o.origin.x + o.direction.x * k, y = o.origin.y + o.direction.y * k; if (y < 0.05 || y > 9 || Math.abs(x) > g.W / 2 + 1) { if (open) hideCaption(); return; } selected = null; showDistrict(districtAt(x).district); }

    // ---------------------------------------------------------------- hands: drag to walk, pinch to come nearer, tap to meet
    const fingers = new Map(), drag = { on: false, moved: false, v: 0, x: 0, t: 0, gap: 0 }; let hintOn = true; function hint(on) { if (hintOn && !on) { hintOn = false; hud.hint.classList.add('gone'); } } if (!DEBUG) setTimeout(() => hint(false), 12000);
    const spot = e => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, still = () => { if (reduce || DEBUG) draw(0); };
    host.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; fingers.set(e.pointerId, spot(e)); if (fingers.size === 1) Object.assign(drag, { on: true, moved: false, v: 0, x: e.clientX, from: e.clientX, t: performance.now() }); else { drag.moved = true; drag.gap = gap(); drag.near = lens.want; } vel = 0; });
    host.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; if (letGo(e)) { drag.v = 0; return up(e); } fingers.set(e.pointerId, spot(e)); if (fingers.size > 1) { zoom(drag.near * gap() / Math.max(20, drag.gap)); return; } const t = performance.now(), dx = e.clientX - drag.x; if (!drag.moved && Math.abs(e.clientX - drag.from) > 6) { drag.moved = true; host.setPointerCapture(e.pointerId); card.classList.add('dragging'); hint(false); } if (drag.moved && !road.going) { const du = dx / lens.px * UNIT; walk(-du); drag.v = lerp(drag.v, -du / Math.max(0.008, (t - drag.t) / 1000), 0.4); still(); } drag.x = e.clientX; drag.t = t; });
    const up = e => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size) { if (!drag.moved && e.type === 'pointerup' && !e.target.closest('.toy')) tap(...spot(e)); else if (drag.moved && !reduce && !road.going) vel = clamp(drag.v, -900, 900); drag.on = false; card.classList.remove('dragging'); } else { drag.x = [...fingers.values()][0][0] + host.getBoundingClientRect().left; drag.t = performance.now(); } }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
    svg.addEventListener('pointerup', e => { if (drag.moved) e.__dragged = true; }, true);
    const zoom = k => { lens.want = clamp(k, 1, 3); hint(false); if (reduce || DEBUG) { lens.near = lens.want; draw(0); } };
    host.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.metaKey) return zoom(lens.want * Math.exp(-wheelPx(e, lens.h)[1] * 0.01)); if (!road.going) walk(wheelWalk(e, lens.w) / lens.px * UNIT * 0.8); hint(false); still(); }, { passive: false });
    card.addEventListener('keydown', e => { if (browserKey(e)) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); hint(false); if (road.going) return; if (reduce) { walk(k * lens.half * 0.5); still(); } else vel = k * clamp(Math.abs(vel) * (Math.sign(vel) === k ? 1.2 : 0), 230, 800); } else if (e.key === '+' || e.key === ';' || e.key === 'ArrowUp') { e.preventDefault(); zoom(lens.want * 1.25); } else if (e.key === '-' || e.key === 'ArrowDown') { e.preventDefault(); zoom(lens.want / 1.25); } else if (e.key === 'Escape') hideCaption(); });
    /** along the street; past the end of a place is the next one */
    function walk(du) { if (!road.here || road.going) return; const e = road.here.entry, x = arcDelta(e.mid, view, LEN) + du, half = (e.s1 - e.s0) / 2; if (Math.abs(x) > half) { const n = step(e, Math.sign(x)); travel(n, x > 0 ? n.s0 + Math.min(170, (n.s1 - n.s0) / 3) : n.s1 - Math.min(170, (n.s1 - n.s0) / 3)).catch(fail); return; } view = ((view + du) % LEN + LEN) % LEN; }
    const nav = $('places'), links = []; if (nav) { for (const e of layout.places) { const a = document.createElement('a'); a.href = `?at=${e.id}`; a.textContent = placeShortJa(e.place); a.title = placeSubJa(e.place); a.dataset.id = e.id; const n = document.createElement('small'); a.append(n); a.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); if (road.here && road.here.entry === e && !road.going) return; travel(e).catch(fail); }); nav.append(a); links.push(a); } nav.hidden = false; }
    const mark = () => { if (nav) for (const a of links) { const on = a.dataset.id === road.here.entry.id; a.toggleAttribute('aria-current', on); if (on) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' }); } };

    let about = ''; function census() { // how many of the residents are in each place just now
        if (!nav) return; const c = {}; for (const r of residents.list) { const d = r.a.at && W.byId.district.get(r.a.at); if (d) c[d.home] = (c[d.home] || 0) + (r.partner ? 2 : 1); } const k = JSON.stringify(c); if (k === about) return; about = k; for (const a of links) { const n = c[a.dataset.id] || 0; a.lastChild.textContent = n ? `${n}人` : ''; a.setAttribute('aria-label', `${a.firstChild.textContent}${n ? `（住人${n}人がいます）` : ''}`); }
    }

    // ---------------------------------------------------------------- time and weather
    const label = () => { hud.koku.textContent = PIN === null ? eco.clock.label : kokuOfTau(PIN); hud.sekki.textContent = SEKKI === null ? eco.clock.sekki || '' : SEKKI_JA[SEKKI]; if (road.here) { hud.place.textContent = placeShortJa(road.here.entry.place); hud.sub.textContent = [placeSubJa(road.here.entry.place), (road.here.entry.place.name_en || '').split(' — ')[0]].filter(Boolean).join(' · '); } };
    function sense(dt) { tau = PIN ?? tauOf(eco.clock); sekki = SEKKI ?? eco.clock.sekkiIndex; const T0 = eco.time, sk0 = eco.clock.sekkiIndex, d0 = Math.floor(T0), of = d => SEKKI ?? ((sk0 + (d - d0)) % 24 + 24) % 24; rain = RAIN === null ? rainAt(T0, of, 1) : clamp(RAIN, 0, 1); wet = RAIN === null ? wetness(T0, of, 1) : clamp(wet + (rain > 0 ? dt * 0.25 : -dt * 0.02), 0, 1); street.weather.rain = road.here && (road.here.entry.id === 'ryugu_horai' || snowOf(sekki) > 0.7) ? 0 : rain; street.weather.wet = wet; }
    let said = '', newsT = 0, countT = 0, aheadT = 2.5;
    function advance(dt) { // everything that lives
        now += dt; if (SPEED > 0 && !reduce) eco.step(dt * SPEED); sense(dt); if (!road.here) return; if (!drag.on && Math.abs(vel) > 1) { walk(vel * dt); vel *= Math.exp(-2.4 * dt); if (Math.abs(vel) < 6) vel = 0; } lens.near += (lens.want - lens.near) * Math.min(1, dt * 6);
        const P = inks(); residents.update(now, dt, P, 0, seen()); duets.update(now, dt, P, { s: view, vw: lens.half * 2, ppu: lens.px / UNIT, small: 2, big: 15 }); street.update(now, dt); play.hanabi(road.here.entry.id, xOf(view), stage.S.night, sekki, rain, dt, HANABI, lens.tall); play.update(dt, lens.h * stage.ratio); newsT -= dt; if (newsT < 0) { newsT = 14; street.news(); } if ((countT -= dt) < 0) { countT = 1; census(); } aheadT -= dt; if (aheadT < 0 && !DEBUG && !road.going) { aheadT = 2.5; ahead().then(ok => { if (!ok) aheadT = 20; }); }
        const l = `${eco.clock.label}${eco.clock.sekki}`; if (l !== said) { said = l; label(); } turnT -= dt; if (!road.going && turnT < 0 && road.here.phase !== phaseOf(sekki)) travel(road.here.entry, view).catch(fail);
    }
    function draw(dt, force = false) { // and the picture of it
        if (!road.here) return; aim(); AIR.time.value = now; stage.hour(tau, sekki, rain, force); road.here.pl.frame(now, dt, { tau, near: lens.near }); const x = xOf(view); if (tick % 20 === 0 || force) airNow = airOf(road.here.entry.id, road.here.phase, rain, stage.S.night); stage.light(x, force || !LITE && tick % 2 === 0); stage.weather(x, airNow); tick++;
        if (duets.scene) { const o = put(duets.scene.mid); duets.stage.setAttribute('transform', `translate(${f(o.x)} ${f(o.y)}) scale(${o.k.toFixed(4)})`); } for (const n of [...floats]) { n.T += dt; const p = project(n.at.x, n.at.y + 0.25 * n.T, n.at.z), a = smooth(0, 0.2, n.T) * smooth(2.4, 1.8, n.T); n.n.setAttribute('x', f(p[0])); n.n.setAttribute('y', f(p[1])); n.n.setAttribute('opacity', f(a)); if (n.T > 2.5) { n.n.remove(); floats.splice(floats.indexOf(n), 1); } } stage.draw();
    }

    // ---------------------------------------------------------------- keep it moving: the picture gets coarser before it gets slow
    const pace = { n: 0, t: 0, fps: 0, slow: 0, top: stage.ratio }; function tune(ms) { pace.n++; pace.t += ms; if (pace.t < 1500) return; const avg = pace.t / pace.n; pace.fps = 1000 / avg; pace.n = pace.t = 0; if (road.going || document.hidden) return; if (avg > 25 && stage.ratio > 0.62) stage.setRatio(Math.max(0.6, stage.ratio * (avg > 45 ? 0.72 : 0.86))); else if (avg < 14 && stage.ratio < pace.top) stage.setRatio(Math.min(pace.top, stage.ratio * 1.12)); pace.slow = avg > 60 && stage.ratio <= 0.62 ? pace.slow + 1 : 0; if (pace.slow > 2 && !LITE && num('lite') === null) { const u = new URL(location.href); u.searchParams.set('lite', '1'); u.searchParams.set('at', road.here.entry.id); location.replace(u); } }
    let broken = null; function fail(e) { if (broken) return; broken = e; console.error(e); veil.say('描けなくなりました', String(e && e.message || e)); veil.close(); }
    stage.R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(new Error('画面の描画が端末に止められました。ページを開き直してください')); });

    sense(0); size(); new ResizeObserver(() => { size(); if (road.here) draw(0, true); }).observe(host); const watch = setInterval(() => { const [a, b] = progress(); veil.fill(b ? a / b : 0); }, 120); census(); await travel(START); clearInterval(watch); veil.done();
    window.__edomae = { W, eco, layout, residents, duets, street, stage, play, lens, lite: LITE, travel: id => travel(layout.byPlace.get(id)), tap, get here() { return road.here; }, get view() { return view; }, set view(v) { view = v; }, get tau() { return tau; }, get fps() { return pace.fps; }, get broken() { return broken; }, project, zoom };
    if (DEBUG) { window.__step = async (s = 1, look = true) => { for (let i = 0, n = Math.round(s * 30); i < n; i++) { advance(1 / 30); if (road.going) await road.going.job; } if (look) draw(1 / 30, true); return now; }; draw(0, true); }
    else if (reduce) draw(0, true);
    else { let prev = performance.now(); const loop = t => { const ms = t - prev; prev = t; if (!document.hidden && !broken) { const dt = Math.min(0.05, ms / 1000); try { advance(dt); draw(dt); } catch (e) { fail(e); } if (ms < 1000) tune(ms); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
const SEKKI_JA = ['立春', '雨水', '啓蟄', '春分', '清明', '穀雨', '立夏', '小満', '芒種', '夏至', '小暑', '大暑', '立秋', '処暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];
