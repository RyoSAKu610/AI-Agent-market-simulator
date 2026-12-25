# 江戸前 Edomae

## 日本語

万華京ジパングの十八の時片を、立体の町並みで歩く別プロジェクトです。左右にドラッグすると通りを歩き、町の端まで行くと
金の源氏雲がかかって、となりの時片へ移ります。上下キーやつまむ操作で、人の顔が見えるところまで寄れます。

- **十八の町** — 江戸の橋と堀、縄文の森、平安の都、明治の煉瓦街、昭和の空中住居、竜宮の海の底、月の都。家も木も生きものも、画像や
  外部モデルを使わず、コードで形を作っています。光と影、水の映り込み、瓦や布の質感つきです。
- **季節と天気** — 二十四節気が進むと、梅、桜、新緑、盛夏、紅葉、冬枯れ、雪と、木々も屋根も空気も変わります。雨の日は傘をさします。
- **三十二人の住人** — 体つきも着物も持ちものもひとりずつ違います。ハクウチ、十兵衛、喜助、半七、セージ、リラ、
  ゴールドジャック、ネゴ、カネの九人は、立体モデルの体です（作り方と出どころは `THIRD_PARTY.md`）。商い、考え、旅に出るのは `zipangu/` の自律経済のとおりです。
  下の時片の列には、いま住人が何人いるかが出ます。ふれると返事やねがいを話します。
- **住人どうしの掛け合い** — 行きあうと歩み寄り、縦書きの吹き出しで話しだします。縁のある163組に、ふたりだけのやりとりがあります。
  ひとりにふれ、続けて近くのひとりにふれると、引き合わせられます。せりふは架空の住人のための創作です。
- **銭が手から手へ** — 住人が商うと、店番とのあいだで銭と品物が渡り、経済の実際の金額が浮かびます。桜の森では値をつけません。
- **さわって遊ぶ** — 木にふれると花や葉が舞い、水にふれると輪がひろがって魚が跳ね、灯りは火の粉を上げます。建物にふれると
  その町と見どころの話が出ます。猫、犬、鹿、鶴や、この世界の生きものも歩いて（泳いで）います。
- **夜と花火** — 不定時法の万世時計に合わせて灯りがともります。川開きの季節の夜、江戸では炭の橙だけの和火が上がります。

以前の線画の地球は、右上の「線画で見る」（`?view=line`）に残してあります。

### 線画の地球（`?view=line`）

地球をドラッグで回すと、
十の時代と八つの異界が地平線の向こうから現れます。景色は史実に縛られません。雲くじらが泳ぎ、天守はぜんまいで回ります。

- **十八の時片** — どの時片にも、霞の奥まで重なる遠景、素材ごとに塗り分けた町並み、地面の下の世界（冬眠中のクマ、
  歯車のほら穴、地下鉄、金脈の龍）があります。地球を回すと奥ほどゆっくり動き、夜は窓と看板とオーロラが灯ります。
- **さわって遊ぶ** — 130種をこえる仕掛けが町じゅうに隠れています。ふれると景色のほうが動きます。茶運び人形が歩き、
  折り鶴が飛び立ち、襖が開き、噴き出し花火が上がり、くじらが潮を吹きます。くり返すと言葉が変わるものもあります。
- **三十二人の住人** — 体つき、持ちもの、歩きかた、癖がひとりずつ違います。ふれると自分だけの身ぶりをして、
  もう一度ふれると返事、ねがい、いまの気分を順に話します。町の人の服と帽子も土地ごとに違い、月では兎の耳、竜宮では貝です。
- **住人どうしの掛け合い** — 道で行きあうと歩み寄り、縦書きの吹き出しで話しだします。縁のある163組それぞれに、ふたりだけの
  やりとりがあります。旧友は手締め、商売敵はそっぽ、師弟は礼と、別れかたも間柄しだい。話すたびに自分の持ちものが
  相手へ飛び、町の人が足を止めて笑います。ひとりにふれ、続けて近くのひとりにふれると、ふたりを引き合わせられます。
  せりふはすべて架空の住人のための創作です。

- **同じ世界・同じ暮らし** — 世界データと自律経済は `zipangu/` のものを読むだけ（書き換えず、保存もしません）。
  住人は商い、考え、旅に出るときは時層鳥居まで歩いてくぐり、着いた先の鳥居から歩いて出てきます。
- **江戸の町並み** — 瓦・漆喰・黒漆喰・板・石を素材ごとの色で塗り分け、手前に石垣の堀と舟と柳、奥に裏通り・火の見櫓・
  江戸城の富士見櫓・富士を重ねました。地球を回すと奥ほどゆっくり動きます。朝夕は空と水が焼け、夜は窓の灯りが堀に崩れて映り、
  雨の日は凧と洗濯物が引っ込みます。江戸城に天守はありません（1657年に焼けて以後は建てられなかったため）。
  花火は炭の橙だけの和火で、川開きの季節の夜に上がります。
- **銭が手から手へ** — 住人が商うと、店先の主人とのあいだで銭さし・小判（江戸）、貨幣や紙幣、切符（銀河鉄道）などが
  弧を描いて渡り、品物が返ってきて、二人が礼をします。浮かぶ金額は経済の実際の数字です（蛍銭など、その土地の通貨で）。
  桜の森では値をつけないので、礼だけが交わされます。
- **瓦版と新聞** — 読売が瓦版を掲げて呼び込み、数人が一枚をのぞき込みます。読み手にふれると紙をこちらへ向け、
  見出しを見せてくれます。見出しはこの経済で実際に起きた出来事の一行です。
- **生きものと人** — 縁台の猫（ふれると起きて伸びをする）、人のかかとについて歩く犬、通る人に飛び立つ雀、鶏とひよこ、
  荷を負う馬、月の兎。立ち話と会釈、風車を持った子ども、団子や焼芋の屋台、夕暮れに窓から呼ぶ人。
- **万世時計の昼と夜** — 不定時法の時刻に合わせて紙と空が移ろい、灯りが一つずつ点き、夜は銀河鉄道が空を渡ります。

動かし方：`python3 -m http.server` をリポジトリの根で起動して `/edomae/` を開きます。
確認用のURLフラグ：`?debug`（`window.__step(秒)` で1/60秒ずつ進める）、`?tau=0.5`（時刻の色を固定）、
`?speed=N`（経済の速さ）、`?at=<placeId>`（その時片から始める）、
`?rain=1|0`（雨を固定）、`?hanabi=1`（季節外れでも花火を上げる）。
立体の画面だけ：`?sekki=0…23`（季節を固定）、`?lite=1|0`（軽い描画／すべての描画）。

**つぎに**：GPU のあるパソコンと実際のスマホで速さを確かめる／線画の仕掛け（130種）のうち、立体に合うものを移す。

## English

A separate spin-off: walk the eighteen time-slices of Kaleidoscope Zipangu as streets in 3D. Drag to stroll; at the end of a
place the gold clouds of a folding screen close and open again on the next. Pinch, or use the up and down keys, to come close.

- **Eighteen towns**, houses, trees and creatures built in code (no images or imported models): bridges and canals of Edo, a Jōmon wood, a Heian
  capital, Meiji brick, Shōwa capsule towers, the sea floor of the Dragon Palace, the Moon.
- **Seasons and weather** follow the twenty-four solar terms: plum, cherry, fresh green, high summer, maple, bare branches, snow.
- **Thirty-two residents**, each with their own build, clothes and burden, moved by `zipangu/`'s autonomous economy. The row of
  places shows how many are in each just now. Nine of them (Hakuuchi, Jubei, Kisuke, Hanshichi, Sage, Lira,
  Goldjack, Nego, Kane) have modelled bodies; `THIRD_PARTY.md` says how they were made. They stop and talk (in Japanese); tap one and then another to bring them together.
- **Money changes hands** with the keepers, at the economy's real amounts. The cherry forest asks no price.
- **Things answer a touch**: trees let go of petals or leaves, water rings and a fish leaps, lanterns throw sparks, houses tell
  you about their quarter. On nights in the river season Edo has charcoal-orange fireworks.

The earlier line-art globe is kept at `?view=line`.

### The line-art globe (`?view=line`)

Drag to turn it and the ten eras and eight realms come over the horizon. The scenery is not bound by the
historical record: a whale swims in the clouds, and a castle turns by clockwork.

- **Eighteen time-slices.** Each has a landscape layered back into haze, a street painted in its own materials, and a
  world under the ground (a sleeping bear, a cave of gears, a subway, a dragon in the gold vein). The further layers
  turn more slowly; at night windows, signs and an aurora light up.
- **Things to touch.** More than 130 of them hide about the town, and a tap makes the scene itself move: the
  tea-carrying doll sets off, folded cranes fly, painted doors slide open, a fountain of sparks goes up. Some say
  something new each time.
- **Thirty-two residents, told apart.** Build, burden, gait and habit differ for each. A tap brings out a gesture
  nobody else has; tapping again gives an answer, a wish, and the mood they are in. The townsfolk's clothes and hats
  differ by place too, with rabbit ears on the Moon and shells at the Dragon Palace.
- **Residents who play off one another.** When two pass in the street they walk up to each other and talk, in balloons
  set in vertical columns. Each of the 163 pairs the world relates has an exchange of its own, and they part the way they
  stand: old friends clap hands together, rivals turn their backs, master and pupil bow. Something of the speaker's flies
  across as they talk, and passers-by stop to laugh. Tap one resident and then another nearby to bring them together.
  Every word is fiction, written for fictional residents (in Japanese).

- **Same world, same life.** It only reads `zipangu/`'s world data and autonomous economy (it never writes
  to them or saves anything). Residents trade and think, and travel by walking to their place's time-gate
  and stepping through it.
- **The town of Edo.** Tile, white and black plaster, timber and stone each have their own colour. A stone quay
  with boats and willows stands in front; back streets, fire towers, Edo castle's Fujimi turret and Mount Fuji
  recede behind, moving more slowly the further off they are. The castle has no great keep, because it burned in
  1657 and was never rebuilt. Fireworks are the charcoal orange of the time, on nights in the river season.
- **Money changing hands.** When a resident trades, strung coins or gold (Edo), coins and notes later, a
  green ticket on the Galaxy Railway and so on travel hand to hand with the keeper; the goods come back,
  both bow, and the economy's real amount floats up in the local currency. The cherry forest asks no
  price, so only a bow passes there.
- **Kawaraban and newspapers.** A crier calls out with sheets over his arm and a few people read one
  together. Tap a reader and they turn the sheet toward you: the headline is a real line from this economy.
- **Animals and people together.** A cat on the bench that wakes and stretches when tapped, dogs at their
  people's heels, sparrows that flush, hens and chicks, a packhorse, the moon's rabbit; neighbours chatting
  and bowing, a child with a pinwheel, dango and roast-potato stalls, someone calling from a window at dusk.
- **Day and night** follow the economy's unequal-hours clock; lights come on one by one and the Galaxy
  Railway crosses the night sky.

Run it: serve the repository root (`python3 -m http.server`) and open `/edomae/`. Flags: `?debug`,
`?tau=0.5`, `?speed=N`, `?at=<placeId>`, `?rain=1|0`, `?hanabi=1` (fireworks out of season); in 3D also `?sekki=0…23` and `?lite=1|0`. Checks: `bash edomae/tools/check.sh`.

**Next:** measure the speed on a GPU-backed computer and on real phones; bring over those of the line-art view's 130 things to
touch that suit the 3D streets.

Module contracts: [`js/INTERFACES.md`](js/INTERFACES.md). Third-party code: [`THIRD_PARTY.md`](THIRD_PARTY.md).
