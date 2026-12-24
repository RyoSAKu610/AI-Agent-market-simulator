# Edomae module contracts

Vanilla ES modules, no build step. Upstream (read-only): `../../zipangu/js/data.js` (`loadWorld('../zipangu/world/')`)
and `../../zipangu/js/sim.js` (`createEconomy(W, { seed: 1 })`, stepped in the frame loop; events `trade`,
`depart`, `arrive`, `event`, `settle`, … via `on(type | '*', fn)`).

```js
// pure: no DOM, no imports (tools/edomae.test.mjs loads them in Node)
layout.js   ringLayout(W) → { R, total, places: [{ id, place, family, hero, s0, s1, mid, torii, districts: [{ id, s, w, x0, x1, seed }] }], byPlace, byDistrict }
            // s = arc length along the street; the ring closes (R = total / 2π). ringOrder, signName, standSpot, arcDelta, hash01
clock.js    tauOf(clock) → τ (dawn 0.25, dusk 0.75, midnight 0); tOfTau; kokuOfTau; warm(palette) → warmer paper and sky
cast.js     CAST[id] → { trait, build, head, scale, habit, look, partner? } for all 32 residents; castLook(look, cast)
looks.js    lookOf(agentDef, place, family) → { garment, gaitKind, main, sub, legs, accent, hat, hair, prop, … }; lookKey;
            companionOf(agentDef) → null | { kind: 'dog' | 'fox' | 'bird' | 'butterfly', colour }
news.js     pickHeadline(feed, placeDistrictIds) → newest newsworthy sim message (local first); headline(msg, max) → its text, trimmed;
            moneyOf(family, total) → 'zeni' | 'koban' | 'coin' | 'note' | 'cord' | 'leaf' | 'token' | 'ticket' | 'scale' | 'pearl' | 'slip' | 'none';
            goodsOf(category); currencyFor(currencies, placeDistrictIds, base); amountText(total, currency) → 「二十四蛍銭」;
            kanjiNumber(n); sheetOf(family) → 'kawaraban' | 'shinbun'; ambientDelay(seed, n, lo, hi)
materials.js materialsAt(P, haze, air) → { tile, plaster, kuro, wood, …, ink, paper }; writeMaterials(node, mats, withInk); shadowAt(tau) → { k, dir };
            skyGrade(P, rain) → P with top/mid/bottom regraded (paper and ink untouched)
lib/*.js    ink, gait, motion, daynight — ports of line-art-animation (MIT), same API

// DOM
figure.js    createFigure(parent, glow, look) → { g, body, glowRoot, gait, hand, handFar, update({ phase, go, t, dt, P, wind, act }), setHeadline(text) }
             act: bow, reach, chin, start, read, show, call, talk (0–1). look.sheet adds a 瓦版/新聞 held in both hands.
regalia.js   REGALIA[id] → { sign(T, t) → { near, far, lean, hop, rock, fade }, dress(k) → update(c) }: the signature gesture and what is worn
             or carried; createFigure(parent, glow, look, { regalia }) runs it from act.sig / act.sigT
residents.js createResidents({ layer, glowLayer, layout, W, eco, onTap, toriiOf, onTrade }) — depart → walk to the torii and fade;
             arrive → step out and walk in; events queue, off-screen walks snap; trade → onTrade(r, msg) plan → walk to the keeper, exchange
             scene / later / em: a conversation holds departures and trades until it ends; em is the acting laid over the pose
talk.js      TALKS['a b'] → lines (mood sign first, ／ for a second balloon, @ for the companion); SMALL, VOICE, TOKEN by id
banter.js    relationsOf(agents) → Map(pairKey → { ties, tone }), scriptFor(talk, a, b, { rain, night, seen }) → { first, second, own, beats },
             reactTo, partingOf, EMOTE[code](T) → pose, columnsOf(text), balloon(style, w, h, seed), footOf, meetAt, pickPair(people, opts)
duet.js      createDuets({ layer, layout, residents, town, W, onChange, onTap }) → { update(t, dt, P, view), scene, heard, rel, met(msg),
             meet(a, b), mateOf(r), read(a, b) }: one conversation at a time, walk → greet → lines → parting
town.js      createTown({ layer, glowLayer, fxLayer, layout, W, onReaderTap }) → { places, all, dogs, update(...), exchange(payer, payee, opts),
             residentTrade(r, msg, good), makeDog(owner, colour, fox), gather(place, mid, half), disperse(place), laugh(place) } — keepers, townsfolk, 読売 and readers, children, chats, stalls,
             animals per family, and the pooled money/goods exchange
animals.js   quad() four-legged planted-foot solver; createDog, createBeast (horse/ox), createCat (keyed poses; poke()), createFlock, createRabbit
buildings.js buildDistrict(entry, ctx) (Edo here, other families in eras.js createFamilies, Edo's toys in edotoys.js edoToys(ctx, w));
             ctx.toy(node, title, line, { fall }) → q { v, n, since }; ctx.live.anims.push(env => …), run only in view; kit.js drawing kit (roofs, lattices, panes with silhouettes and light spill, noren, lanterns, …)
sitter.js    createSitter(parent, { kind: 'kneel' | 'stand' | 'bench', task: 'abacus' | 'write' | 'hammer' | 'pour' | 'sew' | 'read' | 'tea' | 'feed' | 'flag' })
vistas.js    createVistas(…): the sixteen landscapes; a scene gets v with v.layer(k, scale, haze, lift) (its .row, .set, .at, .light), v.air, v.mist, v.toy, v.anim (scenes-old.js, scenes-new.js)
underworld.js drawUnder({ g, gl, entry, rnd, R, toy, anim }): the earth under a street, one painter per family (UNDER_FAMILIES)
edoscape.js createEdoscape(root, glow, defs, layout, { hanabi }) → { presence(view), draw(...), flashLit }; also kura, townhouse, hinomi, namako
edostreet.js createEdoStreet({ back, front, shadeLayer, glow, layout, R }) → { reflect(built), setLamps(fn), update(...) }
residents.js and duet.js take two more options for the 3D view: `figure` (what a body is; default createFigure) and `frame.at(person, fx, fy, mid)` (where a point of a
             figure falls on the page); `view.place` limits who counts as seen to one place

// 3D (js/solid/): metres; x along the street from the middle of the place, z towards the viewer, 30 layout units to a metre
forms.js     pure. FORMS.person|beast|bird|fish|dogu|… (options) → { pos, nor, col, surf, idx, bone, wt }; BONES[kind](options) → joints; q = coarseness
workshop.js  openWorkshop(count), make(kind, options) → promise of the same, cut in a worker and made once; progress() → [done, asked]
wardrobe.js  pure. WEAR[residentId], TOWN[placeId], BEAST[name], CREATURE[creatureId], STREET[placeId]
folk.js      shape(kind, options) → geometry; Person / Beast / Bird / Fish / Wings (geo, options) → .root, .pose(…), .lamp(l), .fade, .drop()
figfile.js   pure. readFigure(bytes) → { id, bones, rest, pos, nor, uv, bone, wt, idx } (figures/*.fig, unzipped; written by tools/figure.py)
figure.js    figure(id, lite) → promise of { geo, map, bones, rest }, fetched once; Figure(that, options): a Person with a modelled body
yard.js      Yard: box, tube, turn, sheet, crown, lamp, mover(x, y, z, build, move(o, t, env)) …; high(x, z), lampAt(x, y, z), lamps, trees, waters
place.js     raise(plan, stage, { W, sekki, lite, seed, info, pause }) → { group, y, enter(), leave(), frame(t, dt, { tau, near }), drop() }
stage.js     openStage(host, { lite }) → { scene, camera, hour(tau, sekki, rain), light(x, moving), weather(x, kinds), use(waters), draw(), size(w, h), ratio, setRatio }
street.js    createStreet({ stage, layout, W, lite, feed, words }) → { use(residents), enter(place, entry, half), leave(), update(t, dt), pick(px, py, project), folk, beasts }
             and the `town` that residents.js and duet.js ask for (weather, gather, disperse, laugh, residentTrade)
play.js      createPlay({ stage, lite, still }) → { find, shake(tree), flare(lamp), splash(x, y, z), hanabi(…), update(dt, height) }
app.js       open(): the page; window.__edomae = { street, residents, duets, stage, play, travel(placeId), zoom(k), tap(x, y), here, view, fps, … }

sky.js, life.js, main.js — sky and night train; creatures by kind, fireflies, petals; the page (flags ?debug ?tau ?speed ?at, window.__edomae)
```
