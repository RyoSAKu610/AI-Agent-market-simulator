# Third-party code in 江戸前 Edomae

The 3D view loads **three.js** 0.187.0 (Copyright © 2010–2026 three.js authors, MIT License —
https://github.com/mrdoob/three.js/blob/dev/LICENSE) from jsDelivr by exact version; no copy is kept here.
Its scenes, and every model and texture except those below, are made by the code in `js/solid/`.

## Modelled residents (`figures/`)

| Files | Made with | Changed here |
| --- | --- | --- |
| `hakuuchi.fig`, `hakuuchi.lite.fig`, `hakuuchi.webp` | Generated with Meshy (https://www.meshy.ai) from a written description | Joints and weights, face shading, fewer triangles, smaller texture (`tools/figure.py`) |
| `jubei.fig`, `jubei.lite.fig`, `jubei.webp`, `hanshichi.fig`, `hanshichi.lite.fig`, `hanshichi.webp`, `sage.fig`, `sage.lite.fig`, `sage.webp`, `goldjack.fig`, `goldjack.lite.fig`, `goldjack.webp`, `lira.fig`, `lira.lite.fig`, `lira.webp`, `nego.fig`, `nego.lite.fig`, `nego.webp`, `kane.fig`, `kane.lite.fig`, `kane.webp`, `kisuke.fig`, `kisuke.lite.fig`, `kisuke.webp` | Made on our own machine with open models, from a written description: drawn with [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) (Apache License 2.0), shaped and coloured with [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) (MIT License; its structure decoder is from [TRELLIS-image-large](https://huggingface.co/microsoft/TRELLIS-image-large), MIT License), which reads pictures with [DINOv3](https://ai.meta.com/dinov3/) (DINOv3 License) | Eyes and mouths laid on from the drawing; patterns of the cloth, pins and emblem by our own code; joints and weights, fewer triangles (`tools/model/`, `tools/figure.py`) |

No weights of those open models are kept here; `tools/model/` is our own and loads weights and code you have downloaded.
Only `surface` in `tools/model/body.py` follows a function of TRELLIS.2, `flexible_dual_grid_to_mesh` — Copyright (c) Microsoft
Corporation, MIT License (the same words as under Code below).
Meshy gives assets made on its free plan under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) and leaves
those made on a paid plan to their maker. These were made through a reseller, so the stricter reading is followed: the
credit stands here and on the page.

## Code

`js/lib/ink.js`, `js/lib/gait.js`, `js/lib/motion.js` and `js/lib/daynight.js` are
plain-JavaScript ports (types stripped, same API) of `lib/ink.ts`, `lib/gait.ts`,
`lib/motion.ts` and `lib/daynight.ts` from **line-art-animation** by JDhruv14 —
https://github.com/JDhruv14/line-art-animation — used under the MIT License below.
The characters, buildings and scenes of Edomae are new drawings; none of the
reference's example scene, characters or media are copied.

```
MIT License

Copyright (c) 2026 JDhruv14

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
