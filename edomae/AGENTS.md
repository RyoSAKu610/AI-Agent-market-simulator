# AGENTS.md — 江戸前 Edomae (edomae/)

Rules for every coding agent working inside `edomae/`. This folder is its own
project: the world of 万華京ジパング as streets you walk through, in 3D (`js/solid/`), with the earlier
line-art globe kept as a second view (`?view=line`).
Eighteen time-slices, each with its own landscape, street and people. It reads Zipangu's world and economy; it never
changes them.

> **日本語要約** — 江戸前は、万華京ジパングの世界を立体の町並みで歩く別プロジェクトです（`js/solid/`、three.js）。以前の線画の地球は `?view=line` に残します。
> 世界データと経済（`zipangu/world/`、`zipangu/js/data.js`、`zipangu/js/sim.js`）は上流として
> 読むだけで、書き換えません。立体の画面が開けないときは、理由を出して線画への道を示します（黙って切り替えない）。
> 住人の体のモデルだけは `figures/` に置けます（出どころと許諾を `THIRD_PARTY.md` に書く）。ほかの画像・音・動画は置きません。
> 線画側では線画の掟（手足は2本の開いた線、定規のような直線を引かない、
> 足は地面に着く、インクは currentColor、紙は .pp、自由なサイン波で人を動かさない、ノードは一度だけ作る）
> を守ります。景色は史実に縛られません（空想でよい）。ただし実在の人物に言動を作らないこと、生きものを
> 捕まえないこと、桜の森に値をつけないことは変わりません。`bash edomae/tools/check.sh` が通ること。

## What is where

| Path | What it is |
| --- | --- |
| `index.html`, `edomae.css` | The page: one card on a fixed page background. The meta CSP allows this folder, the one three.js version and the inline import map (by its hash), nothing else. |
| `js/start.js` | The page's entry: opens the 3D view, or the line-art one for `?view=line`. If the 3D view cannot open it says why and offers the other. |
| `js/solid/app.js` | 3D wiring: the same world, economy, residents, conversations; the camera, travel between places, taps, captions, HUD, the row of places, pace. |
| `js/solid/journey.js`, `fetch.js`, `shelf.js`, `banks.js` | Pure. From place to place (the last one asked for wins); downloads with retries and a time limit; what is kept in memory and let go; where feet stay dry. |
| `js/hands.js`, `js/sorry.js` | Pure, both views. Wheel, keys and letting go of a drag; why the page could not open, in words. |
| `js/solid/stage.js`, `gl.js`, `play.js`, `veil.js` | Light, sky, water, weather and lens; three.js (pinned URL); touch reactions and 和火; the gold clouds between places. |
| `js/solid/yard.js`, `carpentry.js`, `place.js`, `places/*.js` | Merged geometry with baked shade and lamplight; houses, bridges, trees; raising a place; the eighteen plans. |
| `js/solid/forms.js`, `sculptor.js`, `workshop.js`, `weave.js` | Pure. People, animals, rocks and pots as distance fields, turned into meshes in workers. |
| `js/solid/figure.js`, `figfile.js`, `figures/` | Residents with a modelled body (`FIGURES` in `wardrobe.js`): `figures/<id>.fig`, a `.lite.fig` for phones and a `.webp` surface, on the same joints as the sculpted ones. If a file cannot be fetched the page says so in the console and sculpts that resident. |
| `js/solid/folk.js`, `street.js`, `wardrobe.js` | Bodies and how they move; who is about (residents, townsfolk, animals, creatures, trades); pure data: what everybody wears. |
| `js/main.js` | Line-art wiring: world + economy, layers, rotation, captions, URL flags, `window.__edomae`. |
| `js/layout.js`, `js/clock.js`, `js/looks.js`, `js/news.js` | Pure logic (no DOM, no imports): ring layout, 万世時計 → τ and warm paper, residents' looks and companions, headlines and money. |
| `js/cast.js`, `js/regalia.js` | The 32 residents told apart. `cast.js` (pure): trait, build, head, size, habit and look by id. `regalia.js`: what each carries or wears, and the signature gesture made when tapped. |
| `js/figure.js`, `js/residents.js`, `js/town.js` | People: one figure, the economy's agents, and the townsfolk (colours and hats per place: `FOLK`) with their exchanges, readers, chats. |
| `js/talk.js`, `js/banter.js`, `js/duet.js` | The residents talking to one another. `talk.js` (pure data): an exchange for every pair the world relates, small talk for the rest, each one's balloon and the thing they throw across. `banter.js` (pure): who meets whom, moods and poses, vertical columns, balloon outlines. `duet.js`: the scene on the street. |
| `js/animals.js`, `js/life.js` | Cats, dogs, horses, sparrows, hens, rabbits; the world's creatures, fireflies, petals. |
| `js/buildings.js`, `js/kit.js`, `js/sitter.js`, `js/sky.js` | The Edo shops and shared parts, the drawing kit, people working inside, the sky and the night train. |
| `js/eras.js`, `js/edotoys.js` | The street fronts of the other sixteen places, by family, each with things to touch; the eight things to touch in Edo. |
| `js/vistas.js`, `js/scenes-old.js`, `js/scenes-new.js`, `js/scenery.js`, `js/drift.js` | The landscape behind each of the sixteen places: parallax layers in haze (`vistas.js` runs them, `scenes-*.js` draw them), trees, hills, towers, and whatever falls, flies or floats. |
| `js/underworld.js` | The cut-away earth under each street: burrows, tunnels and trains, sleepers. |
| `js/materials.js` | Pure. What things are made of (いぶし瓦, 漆喰, timber, stone, water …) by day and night, haze by distance, shadows, the graded sky. Shapes take a class `m-<name>`; `edomae.css` fills it from `--m-<name>`. |
| `js/edoscape.js`, `js/edostreet.js` | The city behind the Edo street (富士, castle, roofs, back streets in parallax, 和火) and the front of it (earth road, quay, canal, boats, willows). |
| `js/lib/` | Ports of line-art-animation (MIT, `THIRD_PARTY.md`). Same API as the original; keep the headers. |
| `tools/` | `edomae.test.mjs`, `quality.test.mjs` (edges, races, safety and upkeep: one case for each thing that went wrong once; `stand-in.mjs` lends it stand-ins, for tests only) and `check.sh`. `lint.sh` runs the type checker and linter; it fetches both outside the repository, so CI does not run it: run it by hand before a commit. `figure.py` (with `figures.json`, `simplify.mjs`) fits the joints to a modelled figure and writes `figures/`. `tools/model/` makes such a figure for nothing, on your own machine, with open models: `draw.py` → `front.py` → `body.py` → `skin.py` → (`shave.py`) → `dress.py` (with `weave.py`, `pins.py`), then `figure.py`; `sheets.json` holds the descriptions used and `looks.json` the words each resident was finished with. Take only models whose licence allows their results to be shown anywhere in the world, and say which in `THIRD_PARTY.md`. |

## Non-negotiables

1. **Upstream is read-only.** Import `../../zipangu/js/data.js` and `../../zipangu/js/sim.js`, load
   `../zipangu/world/`. Never copy or edit them from here; write nothing to `localStorage`.
2. **The line-art rules** (for `?view=line`, from the reference skill): limbs are two open strokes (`limb()`); nothing
   ruler-straight; figures drawn in figure space (~95 tall, feet on y = 120) and placed with `place()`;
   clothes drawn around the solved skeleton; feet planted — move a walker by exactly `gait.speed × scale`
   (animals by their solver's speed); ink is `currentColor`, paper is `.pp`; no free-running sines on
   figures (keyed poses, springs, pendulums); create nodes once and only update attributes; the scene is a
   card on a fixed page background; interactions are the world reacting, no buttons inside the scene.
3. **Fancy is welcome; the charter still holds.** The scenery need not follow the historical record: whales in
   the clouds and a clockwork castle are fine. What stays from `zipangu/AGENTS.md`: no invented speech or deeds
   for real people (a toy's caption describes the thing, never quotes a person); signboards and headlines use
   only names and lines that exist in the world data or that the economy produced; creatures are never caught,
   caged, leashed or harmed; 桜の森 asks no price (no money there). The two Edo places keep their quieter
   details: no 天守 on the castle, charcoal-orange 和火, kites that come down in the rain.
4. **No graphics degradation; binaries only in `figures/`.** Do not simplify the drawing to win frames. The one kind of
   binary allowed is a resident's modelled body in `figures/` (written by `tools/figure.py`, at most 700 KB for the
   `.fig`, 300 KB for each of the other two), with its source and licence in `THIRD_PARTY.md` and a credit on the page
   when the maker asks for one. No other images, audio or video files; everything else is drawn in SVG or built in code
   (`js/solid/`: geometry, grain and leaves are all made at run time). three.js is the one library, pinned by version
   from jsDelivr; add no others. A new version means changing `gl.js`, the import map in `index.html` with its integrity
   hashes, and the version and the map's own hash in the CSP; `quality.test.mjs` compares them. Phones get the light picture (`lite`): coarser meshes, fewer passers-by and no lens.
5. **Things to touch.** The scene answers a tap by moving, and the caption says one line about it. Make them with
   `ctx.toy(node, title, line, { fall })` (`v` is 1 at the tap and falls to 0, `n` counts taps) and animate in
   `ctx.live.anims`, returning early once at rest. Draw a toy after anything that would cover it, and check that a
   real pointer reaches it. Residents each keep one trait, one gesture and one silhouette of their own.
6. **Talk is 【創作】, and only between the 32.** The words in `talk.js` are authored for fictional residents; never write
   any for a real person. `edomae.test.mjs` names the related pairs in
   `zipangu/world/agents.json` that have no exchange yet (write one; until then they make small talk), and asks for a mood sign on every line, and lines of at
   most 30 characters. A conversation never changes the economy: departures and trades wait until it ends.
7. **Performance:** only visible places are updated; no `Array.find` over districts in per-frame code
   (Maps are built once); path strings rounded with `f()`.

## Verify

```bash
bash edomae/tools/check.sh            # pure-logic tests + module syntax
python3 -m http.server 8000           # open http://localhost:8000/edomae/
```

The 3D view also takes `?view=line`, `?sekki=0…23` (pin the season), `?lite=1|0`; in `?debug` its `window.__step(seconds)` returns
a promise and draws one frame at the end. Look at people close up (`__edomae.zoom(2)`), at night, in rain and in snow.

URL flags: `?debug` (no rAF; `window.__step(seconds)` advances in 1/60 s steps), `?tau=0.5` (pin the
palette), `?speed=N` (economy speed), `?at=<placeId>` (start facing a place), `?rain=1|0`, `?hanabi=1`
(fireworks out of season). Check at 390×844 and
1280×800 in a real browser, in `?debug`, with zoomed frame strips of anything that moves (feet planted,
hem opening, the exchange, the cat). No console or CSP errors.

## Pull requests

One concern per PR, from the latest `main`. Title prefix `edomae:`. Before/after screenshots at 390×844
and 1280×800 for visual changes (not committed).
