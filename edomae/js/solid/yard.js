// 江戸前 Edomae 立体 — yard: where a place is put together. Every solid thing of a place goes into a few
// merged meshes under one material that knows wood from tile from brick; when all of it stands, the yard
// works out how closed-in each corner is and how far each lantern reaches, and bakes both in. So a place
// costs a handful of draw calls and still has lamplight from every lantern at night.
// Lengths are metres. x runs along the street, z toward the viewer, the street is round z = 0.

import * as T from './gl.js';
import { rng, clamp, lerp, smooth, fbm, noise, ridged, rgb } from './forms.js';
import { LAYERS } from './weave.js';

/** What all materials share: hour, weather, wind. */
export const AIR = { snow: { value: 0 }, wet: { value: 0 }, night: { value: 0 }, time: { value: 0 }, wind: { value: 1 }, sunUp: { value: 1 } };
const L = Object.fromEntries(LAYERS.map((n, i) => [n, i]));
//            repeats a metre, relief, tone, what a joint does to the colour, sampled round (1) or by the thing's own grain (0)
const TABLE = { rough: [0.45, 0.04, 0.5, 1, 1], rock: [0.8, 0.045, 0.35, 1, 1], plaster: [0.7, 0.004, 0.13, 0.55, 1], wood: [1, 0.006, 0.45, 1, 0], bark: [0.8, 0.055, 0.35, 1, 0], tile: [1, 0.05, 0.55, 0.3, 0], thatch: [0.9, 0.05, 0.6, 0.5, 0], brick: [1.15, 0.012, 0.6, 1.9, 0], cloth: [1, 0.0025, 0.12, 1, 0], paper: [1.2, 0.0015, 0.12, 1, 1], metal: [1, 0.0015, 0.25, 1, 1], cobble: [0.42, 0.03, 0.5, 0.38, 1], cord: [2.2, 0.014, 0.4, 1, 1] };
export const GRAIN = { tex: { value: null } };
export function loadGrain(layers, size) { const all = new Uint8Array(size * size * 4 * layers.length); layers.forEach((d, i) => all.set(d, i * size * size * 4)); const t = new T.DataArrayTexture(all, size, size, layers.length); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; GRAIN.tex.value = t; }

const GLSL_TABLE = `const vec4 GA[${LAYERS.length}] = vec4[](${LAYERS.map(n => `vec4(${TABLE[n].slice(0, 4).map(v => v.toFixed(4)).join(',')})`).join(',')});\nconst float GT[${LAYERS.length}] = float[](${LAYERS.map(n => TABLE[n][4].toFixed(1)).join(',')});`;
const LAMPS = `reflectedLight.indirectDiffuse += diffuseColor.rgb * vLamp * vLamp * uNight * 2.2;`;
/** The one material of everything that stands. mode 'solid' reads the baked attributes; 'leaf' is for cut-out cards. */
export function matter(mode = 'solid', map = null) {
    const leaf = mode === 'leaf', folk = mode === 'folk', own = folk ? { uLampC: { value: new T.Vector3() }, uLampD: { value: new T.Vector3(0, 1, 0) }, uFade: { value: 1 } } : {}, m = new T.MeshStandardMaterial(leaf ? { map, alphaTest: 0.4, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.72 } : { roughness: 1, metalness: 1 });
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, own, { uGrain: GRAIN.tex, uSnow: AIR.snow, uWet: AIR.wet, uNight: AIR.night, uTime: AIR.time, uWind: AIR.wind });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aS, aL; attribute vec2 aU; varying vec3 dP, dN, vLamp; varying vec4 vTint, vSurf; varying vec2 vU; flat varying int vK; uniform float uTime, uWind;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
            dP = position; dN = normal; vTint = vec4(aC.rgb * aC.rgb, aC.a); vSurf = aS; vK = int(aS.x * 255. + .5); vLamp = aL.rgb; vU = aU;
            { float w = aL.w * uWind; transformed.x += w * (sin(uTime * 1.3 + position.x * .7 + position.z * .5) + .5 * sin(uTime * 3.1 + position.x * 2.3 + position.y * 1.7)) * .22; transformed.z += w * sin(uTime * 1.9 + position.x * 1.1 + position.y * 2.1) * .16; }`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
            precision highp sampler2DArray; varying vec3 dP, dN, vLamp; varying vec4 vTint, vSurf; varying vec2 vU; flat varying int vK; ${folk ? 'uniform vec3 uLampC, uLampD; uniform float uFade;' : ''} uniform sampler2DArray uGrain; uniform float uSnow, uWet, uNight, uTime; ${GLSL_TABLE}
            vec3 gBump(vec3 sp, vec3 N, float h, float fd) { vec2 dH = vec2(dFdx(h), dFdy(h)); vec3 sx = dFdx(sp), sy = dFdy(sp), a = cross(sy, N), b = cross(N, sx); float det = dot(sx, a) * fd; vec3 g = sign(det) * (dH.x * a + dH.y * b); vec3 r = abs(det) * N - g; float l = dot(r, r); return l > 1e-20 ? r * inversesqrt(l) : N; }
            float gH = 0., gUp = 0., gWet = 0.;`)
            .replace('#include <color_fragment>', leaf ? `diffuseColor.rgb /= max(diffuseColor.a, .04); { vec2 q = vMapUv * 1024., a = dFdx(q), b = dFdy(q); diffuseColor.a *= 1. + .32 * max(0., .5 * log2(max(dot(a, a), dot(b, b)))); } /* far leaves stay whole */ diffuseColor.rgb *= vTint.rgb; diffuseColor.rgb *= .9 + .25 * sin(dP.x * 3.1 + dP.y * 2.3) * sin(dP.z * 2.7 + dP.y);
                gUp = uSnow * vSurf.z * smoothstep(.05, .55, normalize(dN).y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .96), gUp);` : `
                ${folk ? 'if (uFade < 1. && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > uFade) discard;' : ''}
                vec3 gn = dN / max(length(dN), 1e-4); vec4 ga = GA[vK]; float gl = float(vK); vec4 gt;
                if (GT[vK] > .5) { vec3 w = pow(abs(gn), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = dP * ga.x; gt = texture(uGrain, vec3(q.zy, gl)) * w.x + texture(uGrain, vec3(q.xz, gl)) * w.y + texture(uGrain, vec3(q.xy, gl)) * w.z; }
                else gt = texture(uGrain, vec3(vU * ga.x, gl));
                float gb = texture(uGrain, vec3(dP.xz * .06 + dP.y * .05, 0.)).g;
                diffuseColor.rgb = vTint.rgb * (1. + ga.z * (gt.g * 2. - 1.)) * mix(1., ga.w, gt.b) * (.86 + .28 * gb);
                gH = gt.r * ga.y; float gGlow = vSurf.w > .5 ? (vSurf.w - .5) * 2. : vSurf.w * 2. * uNight;
                gUp = ${folk ? '0.' : 'uSnow'} * smoothstep(.3, .62, gn.y + (gt.r - .5) * .35 + (gb - .5) * .7) * step(gGlow, .02) * smoothstep(.25, .75, vTint.a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .885, .95), gUp);
                gWet = uWet * (1. - gUp) * smoothstep(.3, .9, vTint.a); diffuseColor.rgb *= 1. - .38 * gWet * step(vSurf.z, .5);`)
            .replace('#include <roughnessmap_fragment>', leaf ? 'float roughnessFactor = roughness;' : 'float roughnessFactor = mix(clamp(vSurf.y + (gt.g - .5) * .12, .04, 1.), .95, gUp); roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .16 + .3 * gt.r + .4 * (1. - gn.y)), gWet);')
            .replace('#include <metalnessmap_fragment>', leaf ? 'float metalnessFactor = 0.;' : 'float metalnessFactor = vSurf.z * (1. - gUp);')
            .replace('#include <normal_fragment_maps>', leaf ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>\nnormal = gBump(-vViewPosition, normal, gH * (1. - .75 * gUp) * smoothstep(60., 14., vViewPosition.z), faceDirection);`)
            .replace('#include <emissivemap_fragment>', leaf ? '' : 'totalEmissiveRadiance += vTint.rgb * (vSurf.w > .5 ? gGlow * 1.7 : gGlow * .95);')
            .replace('#include <aomap_fragment>', `{ float o = vTint.a; reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= o * o; reflectedLight.directDiffuse *= .7 + .3 * o; ${leaf ? `
                #if NUM_DIR_LIGHTS > 0
                reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * max(0., dot(-normal, directionalLights[0].direction)) * vSurf.y * .5 * (1. - gUp);
                #endif
                reflectedLight.indirectDiffuse += diffuseColor.rgb * uNight * vec3(.10, .13, .19) * (.55 + .45 * normal.y);
` : ''} ${folk ? 'reflectedLight.indirectDiffuse += diffuseColor.rgb * uNight * vec3(.13, .155, .21) * (.6 + .4 * normal.y); reflectedLight.indirectDiffuse += diffuseColor.rgb * uLampC * uNight * 2.2 * (.42 + .58 * max(0., dot(normal, normalize((viewMatrix * vec4(uLampD + vec3(0., .001, 0.), 0.)).xyz))));' : LAMPS} }`);
    };
    m.customProgramCacheKey = () => 'edo-' + mode; m.userData.own = own; return m;
}

// ------------------------------------------------------------------ skins: what a thing is made of
const sk = (c, k, r = 0.9, m = 0, g = 0) => ({ c: rgb(c), k: L[k], r, m, g });
export const skin = sk;
export const SK = {
    wood: sk('#8a6844', 'wood', 0.8), dark: sk('#4a3526', 'wood', 0.7), soot: sk('#2e241d', 'wood', 0.75), pale: sk('#c7a578', 'wood', 0.75), grey: sk('#8b8375', 'wood', 0.9), red: sk('#b8371f', 'wood', 0.42), deepred: sk('#8a2418', 'wood', 0.3), black: sk('#16110f', 'wood', 0.2),
    bark: sk('#64503d', 'bark', 0.96), plaster: sk('#e9e3d4', 'plaster', 0.92), white: sk('#f3f0e8', 'plaster', 0.85), ochre: sk('#c9a878', 'plaster', 0.95), earth: sk('#a98a62', 'rough', 1), stone: sk('#8d8982', 'rock', 0.92), paving: sk('#a39c90', 'cobble', 0.85), tile: sk('#575c64', 'tile', 0.5), teal: sk('#2f7f72', 'tile', 0.38), copper: sk('#5d9a86', 'metal', 0.6, 0.2), hiwada: sk('#6d4d35', 'thatch', 0.95), thatch: sk('#a68a58', 'thatch', 1),
    paper: sk('#f4ecd8', 'paper', 0.9, 0, 0.17), shoji: sk('#f6efdc', 'paper', 0.9, 0, 0.3), gold: sk('#e2ae48', 'metal', 0.26, 1), brass: sk('#b88c40', 'metal', 0.36, 0.95), silver: sk('#c9ced6', 'metal', 0.28, 1), iron: sk('#45474b', 'metal', 0.5, 0.85), brick: sk('#a4492f', 'brick', 0.9), rope: sk('#c9b48a', 'cloth', 1), cloth: sk('#34507a', 'cloth', 0.95), mat: sk('#b9b077', 'cloth', 0.95), clay: sk('#8a5535', 'cord', 0.95), glow: sk('#ffc06a', 'paper', 0.9, 0, 0.5), night: sk('#ffc87c', 'paper', 0.9, 0, 0.42)
};
export const dye = (s, c) => ({ ...s, c: rgb(c) });
export const lit = (c, always = 0.8) => sk(c, 'paper', 0.8, 0, 0.5 + always * 0.5);

// ------------------------------------------------------------------ leaves: one sheet of sprays
const SPRAY = ['maple', 'blossom', 'needle', 'oak', 'ginkgo', 'willow', 'grass', 'bamboo', 'flower', 'broad', 'susuki', 'wisteria', 'lily', 'plum', 'fern', 'iris'];
export function leafSheet() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 4; const x = c.getContext('2d'), R = rng(77);
    const cell = (i, fn) => { x.save(); x.beginPath(); x.rect((i % 4) * S + 2, Math.floor(i / 4) * S + 2, S - 4, S - 4); x.clip(); x.translate((i % 4) * S, Math.floor(i / 4) * S); fn(); x.restore(); };
    const g = t => { const v = Math.round(150 + t * 105); return `rgb(${v},${v},${v})`; }, many = (n, l, fn, free = true) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * S * 0.37; x.save(); x.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d); x.rotate(free ? R() * 6.28 : (R() - 0.5) * 2); x.fillStyle = x.strokeStyle = g(R()); fn(l * (0.7 + R() * 0.5), i); x.restore(); } };
    const petals = (n, l, w, h) => { for (let i = 0; i < n; i++) { x.save(); x.rotate(i * 6.283 / n); x.beginPath(); x.ellipse(0, -l * h, l * w, l * h, 0, 0, 7); x.fill(); x.restore(); } };
    const oval = (l, w) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * w, -l * 0.25, l * w * 0.72, -l * 0.8, 0, -l); x.bezierCurveTo(-l * w * 0.72, -l * 0.8, -l * w, -l * 0.25, 0, 0); x.fill(); x.strokeStyle = 'rgba(70,70,70,.45)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l * 0.9); x.stroke(); };
    const blades = (n, h, w, lean, tip) => { for (let i = 0; i < n; i++) { const x0 = S * (0.32 + 0.36 * R()), b = (R() - 0.5) * lean, l = h * (0.55 + 0.45 * R()); x.fillStyle = g(R()); x.beginPath(); x.moveTo(x0 - w, S); x.quadraticCurveTo(x0 + b * 0.25, S - l * 0.6, x0 + b, S - l); x.quadraticCurveTo(x0 + b * 0.25 + w, S - l * 0.55, x0 + w, S); x.fill(); if (tip) tip(x0 + b, S - l, b); } };
    cell(0, () => many(13, 50, l => { x.beginPath(); for (let i = -3; i <= 3; i++) { const t = i * 0.52, r = l * (1 - Math.abs(i) * 0.13); x.lineTo(Math.sin(t - 0.2) * l * 0.3, -Math.cos(t - 0.2) * l * 0.3); x.lineTo(Math.sin(t) * r, -Math.cos(t) * r); } x.lineTo(0, l * 0.12); x.closePath(); x.fill(); }));
    cell(1, () => many(26, 25, l => { petals(5, l, 0.3, 0.42); x.fillStyle = 'rgb(205,150,160)'; x.beginPath(); x.arc(0, 0, l * 0.13, 0, 7); x.fill(); }));
    cell(2, () => many(7, 100, l => { x.lineWidth = 2.4; for (let i = 0; i < 16; i++) { const y = -l + i * l * 0.125, w = l * 0.3 * Math.min(1, (i + 2) / 8); x.beginPath(); x.moveTo(-w, y + w * 0.7); x.lineTo(0, y); x.lineTo(w, y + w * 0.7); x.stroke(); } }, false));
    cell(3, () => many(20, 52, l => oval(l, 0.42)));
    cell(4, () => many(17, 46, l => { x.beginPath(); x.moveTo(0, l * 0.35); x.quadraticCurveTo(-l * 0.1, -l * 0.1, -l * 0.62, -l * 0.42); x.quadraticCurveTo(-l * 0.35, -l * 0.78, -l * 0.04, -l * 0.62); x.lineTo(0, -l * 0.4); x.lineTo(l * 0.04, -l * 0.62); x.quadraticCurveTo(l * 0.35, -l * 0.78, l * 0.62, -l * 0.42); x.quadraticCurveTo(l * 0.1, -l * 0.1, 0, l * 0.35); x.fill(); }));
    cell(5, () => { for (let s = 0; s < 7; s++) { const x0 = S * (0.12 + s * 0.125), b = (R() - 0.5) * 24; for (let i = 0; i < 26; i++) { const t = i / 26; x.save(); x.translate(x0 + b * t * t, t * S * 0.94); x.rotate(3.14 + (i & 1 ? 0.45 : -0.45)); x.fillStyle = g(R()); oval(30, 0.13); x.restore(); } } });
    cell(6, () => blades(34, S * 0.94, 3.2, 90)); cell(7, () => many(20, 74, l => oval(l, 0.13)));
    cell(8, () => { for (let i = 0; i < 5; i++) { const x0 = S * (0.2 + 0.15 * i), y = S * (0.16 + 0.4 * R()); x.strokeStyle = 'rgb(120,120,120)'; x.lineWidth = 4; x.beginPath(); x.moveTo(S / 2 + (x0 - S / 2) * 0.4, S); x.quadraticCurveTo(x0, S * 0.7, x0, y); x.stroke(); x.save(); x.translate(x0, y); x.fillStyle = g(0.8 + R() * 0.2); petals(8, 34, 0.24, 0.5); x.fillStyle = 'rgb(150,120,70)'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); } });
    cell(9, () => many(7, 104, l => { oval(l, 0.4); })); cell(10, () => blades(22, S * 0.98, 2, 100, (px, py, b) => { x.strokeStyle = g(1); x.lineWidth = 3.6; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(px - b * 0.1 * k * 0.4, py + k * 6); x.quadraticCurveTo(px + b * 0.3 + k * 2, py + 10 + k * 5, px + b * 0.45 + 12, py + 34 + k * 6); x.stroke(); } }));
    cell(11, () => { for (let s = 0; s < 4; s++) { const x0 = S * (0.16 + s * 0.23); for (let i = 0; i < 62; i++) { const t = R(), w = (1 - t) * 26 + 3; x.fillStyle = g(0.35 + 0.65 * (1 - t) * R() + 0.2 * R()); x.beginPath(); x.ellipse(x0 + (R() - 0.5) * 2 * w, t * S * 0.95, 8 - t * 3, 6.5 - t * 2, R() * 3, 0, 7); x.fill(); } } });
    cell(12, () => { for (let i = 0; i < 4; i++) { const x0 = S * (0.18 + 0.21 * i), y = S * (0.2 + 0.25 * R()); x.strokeStyle = 'rgb(105,120,90)'; x.lineWidth = 5; x.beginPath(); x.moveTo(x0 * 0.5 + S * 0.25, S); x.quadraticCurveTo(x0, S * 0.7, x0, y); x.stroke(); for (let k = 0; k < 6; k++) { x.save(); x.translate(x0 * 0.7 + S * 0.15, S * (0.95 - k * 0.07)); x.rotate(k & 1 ? 1.1 : -1.1); x.fillStyle = 'rgb(105,125,90)'; oval(44, 0.16); x.restore(); } x.save(); x.translate(x0, y + 10); x.rotate((R() - 0.5) * 1.6); x.fillStyle = '#fff'; for (let k = -2; k <= 2; k++) { x.save(); x.rotate(k * 0.42); oval(56, 0.26); x.restore(); } x.fillStyle = 'rgb(205,170,90)'; x.fillRect(-2, -44, 4, 34); x.restore(); } });
    cell(13, () => { x.strokeStyle = 'rgb(110,95,85)'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(S * 0.5, S * 0.96); x.quadraticCurveTo(S * (0.2 + i * 0.2), S * 0.6, S * (0.08 + i * 0.28), S * 0.06); x.stroke(); } many(16, 25, l => { petals(5, l, 0.36, 0.36); x.fillStyle = 'rgb(190,150,90)'; x.beginPath(); x.arc(0, 0, l * 0.18, 0, 7); x.fill(); }); });
    cell(14, () => { for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; x.save(); x.translate(S / 2, S * 0.96); x.rotate(a); for (let k = 0; k < 15; k++) { const t = k / 15, w = 34 * Math.sin((1 - t) * 2.6 + 0.3); x.fillStyle = g(R()); for (const s of [-1, 1]) { x.save(); x.translate(0, -t * S * 0.86); x.rotate(s * 1.15); oval(w, 0.22); x.restore(); } } x.restore(); } });
    cell(15, () => { blades(13, S * 0.9, 6, 60); for (let i = 0; i < 4; i++) { x.save(); x.translate(S * (0.22 + 0.19 * i), S * (0.14 + 0.22 * R())); x.fillStyle = '#fff'; for (const a of [-2.3, 2.3, 3.14, 0, -0.5, 0.5]) { x.save(); x.rotate(a); oval(34, 0.36); x.restore(); } x.restore(); } });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; return t; // premultiplied, so that small mips do not darken towards the empty parts
}

// ------------------------------------------------------------------ the yard
class Heap { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.w = []; this.i = []; this.h = []; } get size() { return this.p.length / 3; } }
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a), unit: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] };
export { V };

export class Yard {
    /** o: { W: width in metres, fine: 1 (PC) … 0.45 (phone), phase: 0–7 through the year, seed } */
    W = 36; fine = 1; phase = 1; seed = 1; isMover = false; /** set by place.js */ sekki = 4; info = null; F = null;
    constructor(o) { Object.assign(this, o); this.r = rng(this.seed * 97 + 5); this.chunks = new Map(); this.leaves = new Map(); this.lamps = []; this.signs = []; this.waters = []; this.live = []; this.solids = []; this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.O = [0, 0, 0]; this.k = 1; this.ground = null; this.fly = []; this.decks = []; this.trees = []; this.benches = []; this.far = []; }
    /** A piece of the place with its own origin and turn. */
    at(x, y, z, ry, fn, s = 1) {
        const { M, O, k } = this, o = this.pt([x, y, z]), c = Math.cos(ry), q = Math.sin(ry);
        this.M = [M[0] * c - M[2] * q, M[1], M[0] * q + M[2] * c, M[3] * c - M[5] * q, M[4], M[3] * q + M[5] * c, M[6] * c - M[8] * q, M[7], M[6] * q + M[8] * c]; this.O = o; this.k = k * s;
        const out = fn(this); this.M = M; this.O = O; this.k = k; return out;
    }
    dir(v) { const M = this.M; return [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]]; }
    pt(p) { const d = this.dir(p), k = this.k, O = this.O; return [O[0] + d[0] * k, O[1] + d[1] * k, O[2] + d[2] * k]; }
    heap(x, leaf) { const m = leaf ? this.leaves : this.chunks, k = Math.floor((x + 200) / 11); if (!m.has(k)) m.set(k, new Heap()); return m.get(k); }
    /** raw triangles in the local frame: positions, normals, uv (metres), indices, one skin */
    raw(S, P, N, U, I, { shade = null, sway = null } = {}) {
        const o = this.pt([P[0], P[1], P[2]]), h = this.heap(o[0]), b = h.size, j = 0.93 + this.r() * 0.14, g = S.g * 255, n = P.length / 3;
        for (let i = 0; i < n; i++) { const p = this.pt([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), d = this.dir([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]), k = j * (shade ? shade[i] : 1); h.p.push(p[0], p[1], p[2]); h.n.push(d[0], d[1], d[2]); h.u.push(U[i * 2], U[i * 2 + 1]); h.c.push(S.c[0] * k, S.c[1] * k, S.c[2] * k); h.s.push(S.k, S.r, S.m, g); h.w.push(sway ? sway[i] : 0); }
        for (const i of I) h.i.push(b + i); return this;
    }
    /** a curved sheet: fn(u, v) → [x, y, z], u and v 0…1 */
    sheet(S, fn, nu, nv, { flip = false, two = false, size = null, sway = null, shade = null } = {}) {
        nu = Math.max(1, Math.round(nu)); nv = Math.max(1, Math.round(nv)); const G = [], P = [], N = [], U = [], I = [], W = [], Sh = [], w = nu + 1;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(fn(i / nu, j / nv));
        let ua = 0; const us = []; const va = []; { let m = nv >> 1; us.push(0); for (let i = 1; i <= nu; i++) us.push(ua += V.len(V.sub(G[m * w + i], G[m * w + i - 1]))); m = nu >> 1; let s = 0; va.push(0); for (let j = 1; j <= nv; j++) va.push(s += V.len(V.sub(G[j * w + m], G[(j - 1) * w + m]))); }
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = G[j * w + Math.min(nu, i + 1)], b = G[j * w + Math.max(0, i - 1)], c = G[Math.min(nv, j + 1) * w + i], d = G[Math.max(0, j - 1) * w + i], p = G[j * w + i]; let q = V.cross(V.sub(a, b), V.sub(c, d)); if (V.len(q) < 1e-9) { const e = j < nv / 2 ? 1 : -1, r = Math.max(0, Math.min(nv, j + e)); q = V.cross(V.sub(G[r * w + Math.min(nu, i + 1)], G[r * w + Math.max(0, i - 1)]), V.sub(G[Math.max(r, j) * w + i], G[Math.min(r, j) * w + i])); if (V.len(q) < 1e-9) q = [0, 1, 0]; } let n = V.unit(q); if (flip) n = [-n[0], -n[1], -n[2]]; P.push(...p); N.push(...n); const uv = size ? size(i / nu, j / nv, p) : [us[i], va[j]]; U.push(uv[0], uv[1]); W.push(sway ? sway(i / nu, j / nv) : 0); Sh.push(shade ? shade(i / nu, j / nv, p) : 1); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
        this.raw(S, P, N, U, I, { shade: Sh, sway: sway && W }); if (two) this.sheet(S, fn, nu, nv, { flip: !flip, size, sway, shade }); return this;
    }
    /** a block standing on y, its edges just worn enough to catch the light; grain runs along its longest side */
    box(S, x, y, z, w, h, d, { ry = 0, rx = 0, rz = 0, e = 0.008, cut = 0.8 } = {}) {
        const P = [], N = [], U = [], I = [], X = w / 2, Y = h / 2, Z = d / 2; e = Math.min(e, w * 0.2, h * 0.2, d * 0.2); const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
        const R = v => { let [a, b, c] = v; [a, b] = [a * cz - b * sz, a * sz + b * cz]; [b, c] = [b * cx - c * sx, b * sx + c * cx]; [a, c] = [a * cy + c * sy, -a * sy + c * cy]; return [a, b, c]; }, long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, H = [X, Y, Z], o1 = this.r() * 3, o2 = this.r() * 3;
        const face = (ax, s) => { const a = (ax + 1) % 3, b = (ax + 2) % 3, na = Math.min(9, Math.max(1, Math.round(H[a] * 2 / cut))), nb = Math.min(9, Math.max(1, Math.round(H[b] * 2 / cut))), q = P.length / 3, n = [0, 0, 0]; n[ax] = s; const nn = R(n); for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const v = [0, 0, 0]; v[ax] = s * H[ax]; v[a] = lerp(-H[a] + e, H[a] - e, i / na); v[b] = lerp(-H[b] + e, H[b] - e, j / nb); const p = R(v); P.push(p[0] + x, p[1] + y + Y, p[2] + z); N.push(...nn); U.push(...(b === long ? [v[a] + o1, v[b] + o2] : [v[b] + o1, v[a] + o2])); } for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const a0 = q + j * (na + 1) + i, c0 = a0 + na + 1; if (s > 0) I.push(a0, a0 + 1, c0, a0 + 1, c0 + 1, c0); else I.push(a0, c0, a0 + 1, a0 + 1, c0, c0 + 1); } };
        for (let ax = 0; ax < 3; ax++) { face(ax, 1); face(ax, -1); }
        for (let ax = 0; ax < 3; ax++) { const a = (ax + 1) % 3, b = (ax + 2) % 3; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const q = P.length / 3; for (const t of [-1, 1]) for (const k of [0, 1]) { const v = [0, 0, 0], n = [0, 0, 0]; v[ax] = t * (H[ax] - e); v[a] = sa * (H[a] - (k ? 0 : e)); v[b] = sb * (H[b] - (k ? e : 0)); n[a] = sa * (k ? 0.9 : 0.42); n[b] = sb * (k ? 0.42 : 0.9); const p = R(v); P.push(p[0] + x, p[1] + y + Y, p[2] + z); N.push(...R(n)); U.push(v[a], v[ax]); } if (sa * sb > 0) I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); else I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
        return this.raw(S, P, N, U, I);
    }
    /** a round thing turned on its axis: profile [[radius, height] …] from the bottom up */
    turn(S, x, y, z, prof, seg = 14, { squash = 1, wob = 0 } = {}) { const n = prof.length - 1; return this.sheet(S, (u, v) => { const t = v * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, r = lerp(prof[i][0], prof[i + 1][0], f) * (1 + wob * Math.sin(u * 6.283 * 3)), a = -u * 6.2832; return [x + Math.cos(a) * r, y + lerp(prof[i][1], prof[i + 1][1], f), z + Math.sin(a) * r * squash]; }, seg, n); }
    /** a stick, rope or pipe through points */
    tube(S, pts, r0, r1 = r0, seg = 6, caps = true) {
        const n = pts.length - 1, F = []; let ref = Math.abs(V.unit(V.sub(pts[1], pts[0]))[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        for (let i = 0; i <= n; i++) { const d = V.unit(V.sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), a = V.unit(V.cross(ref, d)), b = V.cross(d, a); F.push([a, b]); ref = b; }
        const len = [0]; for (let i = 1; i <= n; i++) len.push(len[i - 1] + V.len(V.sub(pts[i], pts[i - 1]))); const P = [], N = [], U = [], I = [];
        for (let i = 0; i <= n; i++) { const r = Array.isArray(r0) ? r0[i] : lerp(r0, r1, len[i] / (len[n] || 1)); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, c = Math.cos(a), s = Math.sin(a), d = [F[i][0][0] * c + F[i][1][0] * s, F[i][0][1] * c + F[i][1][1] * s, F[i][0][2] * c + F[i][1][2] * s]; P.push(pts[i][0] + d[0] * r, pts[i][1] + d[1] * r, pts[i][2] + d[2] * r); N.push(...d); U.push(k / seg * Math.max(0.2, 6.28 * r), len[i]); } }
        for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, c = a + seg + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
        if (caps) for (const e of [0, n]) { const q = P.length / 3, d = V.unit(V.sub(pts[e], pts[e ? n - 1 : 1])), r = Array.isArray(r0) ? r0[e] : e ? r1 : r0; if (r < 0.012) continue; P.push(...pts[e]); N.push(...d); U.push(0, 0); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, c = Math.cos(a) * r, s = Math.sin(a) * r; P.push(pts[e][0] + F[e][0][0] * c + F[e][1][0] * s, pts[e][1] + F[e][0][1] * c + F[e][1][1] * s, pts[e][2] + F[e][0][2] * c + F[e][1][2] * s); N.push(...d); U.push(c, s); if (k) if (e) I.push(q, q + k, q + k + 1); else I.push(q, q + k + 1, q + k); } }
        return this.raw(S, P, N, U, I);
    }
    /** a small disc facing +z: the end of a round tile, a coin, a crest */
    turnZ(S, r = 0.07, t = 0.02) { const n = r > 0.1 ? 20 : 8, P = [0, 0, t], N = [0, 0, 1], U = [0, 0], I = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a); P.push(c * r, s * r, t); N.push(0, 0, 1); U.push(c * r, s * r); if (i) I.push(0, i, i + 1); } const b = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a); for (const z of [t, -t]) { P.push(c * r, s * r, z); N.push(c, s, 0); U.push(a * r, z); } if (i) { const q = b + i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } } return this.raw(S, P, N, U, I); }
    /** words on a board: they go on one shared sheet of lettering. o: { w, h, ry, ink, bg, across } */
    sign(text, x, y, z, o = {}) { this.signs.push({ text, p: this.pt([x, y, z]), ex: this.dir([Math.cos(o.ry || 0), 0, -Math.sin(o.ry || 0)]), ey: this.dir([0, 1, 0]), n: this.dir([Math.sin(o.ry || 0), 0, Math.cos(o.ry || 0)]), k: this.k, w: 0.4, h: 1.4, ink: '#1c1512', bg: null, ...o }); return this; }
    beam(S, a, b, r, seg = 8) { return this.tube(S, [a, b], r, r, seg); }
    ball(S, x, y, z, r, { sy = 1, sz = 1, n = 12 } = {}) { return this.sheet(S, (u, v) => { const a = -u * 6.2832, b = (v - 0.5) * 3.1416; return [x + Math.cos(b) * Math.cos(a) * r, y + Math.sin(b) * r * sy, z + Math.cos(b) * Math.sin(a) * r * sz]; }, n, Math.ceil(n * 0.6)); }
    /** a sheet hung from its top edge: noren, banners, sails. Seen from both sides; moves in the wind. */
    hang(S, x, y, z, w, h, { ry = 0, slits = 0, belly = 0.03, sway = 0.6, waves = 2, marks = null, side = false } = {}) {
        const n = slits + 1, pw = w / n; for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * pw, S2 = marks ? { ...S, c: rgb(marks[i % marks.length]) } : S; this.at(x, y, z, ry, q => q.sheet(S2, (u, v) => { const X = x0 + u * pw * 0.985, t = side ? u : v; return [X, -v * h, belly * t * Math.sin((X / w + 0.5) * waves * 6.283 + i) + 0.02 * t]; }, 5, 6, { flip: true, two: true, sway: (u, v) => sway * (side ? u : v) * (side ? u : v) })); } return this;
    }
    /** something sculpted (forms.js), set down here as part of the place */
    form(g, x, y, z, s = 1, ry = 0, { layer = 'rough', tint = null, tip = 0 } = {}) { this.at(x, y, z, ry, q => { const n = g.pos.length / 3, h = q.heap(q.O[0]), b = h.size, kk = L[layer], c = Math.cos(tip), d = Math.sin(tip); for (let i = 0; i < n; i++) { const P = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], N = [g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]], p = q.pt([P[0], P[1] * c - P[2] * d, P[1] * d + P[2] * c]), w = q.dir([N[0], N[1] * c - N[2] * d, N[1] * d + N[2] * c]); h.p.push(...p); h.n.push(...w); h.u.push(P[0], P[1]); h.c.push(g.col[i * 3] * (tint ? tint[0] : 1), g.col[i * 3 + 1] * (tint ? tint[1] : 1), g.col[i * 3 + 2] * (tint ? tint[2] : 1)); h.s.push(kk, g.surf[i * 2], g.surf[i * 2 + 1], 0); h.w.push(0); } for (const i of g.idx) h.i.push(b + i); }, s); return this; }
    /** lamplight that reaches what is near it, after dark (always = burns by day too, but is only seen in the dark) */
    lamp(x, y, z, c = '#ffb060', power = 1, reach = 5) { this.lamps.push({ p: this.pt([x, y, z]), c: rgb(c), k: power, r: reach }); return this; }
    /** a part that moves: fn builds it round its own origin in a yard of its own; move(object, t, env) turns it */
    mover(x, y, z, fn, move, ry = 0) { const q = new Yard({ W: 60, fine: this.fine, phase: this.phase, seed: this.seed + this.live.length + 3 }); q.isMover = true; fn(q); this.live.push({ kind: 'mover', p: this.pt([x, y, z]), ry, s: this.k, yard: q, move }); return this; }
    high(x, z) { return this.ground ? this.ground(x, z) : 0; }
    /** what feet stand on: the ground, or the deck of a bridge over it. A deck: { x, z, L: along the street, w: across it, top(t) → height, t 0…1 along it } */
    tread(x, z) { let h = this.high(x, z); for (const d of this.decks) { const t = (x - d.x) / d.L + 0.5; if (t >= 0 && t <= 1 && Math.abs(z - d.z) <= d.w / 2) h = Math.max(h, d.top(t)); } return h; }

    // ---- leaves
    card(kind, p, a, b, n, c, snow = 0.6, thin = 0.7, sway = 0.3) {
        const w = this.pt(p), h = this.heap(w[0], true), q = h.size, i = SPRAY.indexOf(kind), u0 = (i % 4) / 4 + 0.003, v1 = 1 - Math.floor(i / 4) / 4 - 0.003, e = 0.244, k = this.k; a = this.dir(a); b = this.dir(b); n = this.dir(n);
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { h.p.push(w[0] + (a[0] * x + b[0] * y) * k, w[1] + (a[1] * x + b[1] * y) * k, w[2] + (a[2] * x + b[2] * y) * k); h.n.push(n[0], n[1], n[2]); h.u.push(u0 + (x + 1) / 2 * e, v1 - e + (y + 1) / 2 * e); h.c.push(c[0], c[1], c[2]); h.s.push(0, thin, snow, 0); h.w.push(sway * (y > 0 ? 1 : 0.25)); }
        h.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    /** cards round the tips of a tree, lit as one soft crown. colours: list of hex */
    crown(kind, tips, n, size, cols, { jitter = 0.4, droop = 0, flat = 0, snow = 0.6, thin = 0.7, hang = false, sway = 0.25 } = {}) {
        if (!tips.length) return this; const R = this.r, c = [0, 0, 0]; let top = -1e9, low = 1e9; for (const t of tips) { for (let k = 0; k < 3; k++) c[k] += t[k] / tips.length; top = Math.max(top, t[1]); low = Math.min(low, t[1]); } const petal = kind === 'blossom' || kind === 'plum', C = cols.map(rgb), rad = (top - low) * 0.62 + 0.3; n = Math.round(n * this.fine); size *= 1 / Math.sqrt(Math.max(0.3, this.fine));
        for (let i = 0; i < n; i++) {
            const t = tips[Math.floor(R() * tips.length)], v = [t[0] + (R() - 0.5) * jitter * 2, t[1] + ((R() - 0.5) * 0.7 - droop * R()) * jitter * 2, t[2] + (R() - 0.5) * jitter * 2], s = size * (0.65 + R() * 0.7); let a, b;
            if (hang) { const q = R() * 6.28; a = [Math.cos(q) * s, 0, Math.sin(q) * s]; b = [0, s, 0]; } else { a = V.unit([R() - 0.5, (R() - 0.5) * (1 - flat), R() - 0.5]); b = V.unit(V.cross([R() - 0.5, (R() - 0.5) * (1 - flat), R() - 0.5], a)); a = a.map(q => q * s); b = b.map(q => q * s); }
            const d = V.sub(v, c), nn = V.unit([d[0] + (R() - 0.5) * 0.9 * rad, d[1] * 1.1 + 0.4 * rad + (R() - 0.5) * 0.9 * rad, d[2] + (R() - 0.5) * 0.9 * rad]), dep = clamp((v[1] - low) / (top - low + 0.01)), sh = petal ? (0.8 + 0.2 * clamp(V.len(d) / rad)) * (0.9 + 0.12 * dep) * (0.94 + R() * 0.12) : (0.42 + 0.58 * clamp(V.len(d) / rad)) * (0.68 + 0.38 * dep) * (0.84 + R() * 0.32) /* petals pass their light on: hardly any shade among them */, k = C[Math.floor(R() * C.length)], hue = R();
            this.card(kind, v, a, b, nn, [k[0] * sh * (0.94 + hue * 0.12), k[1] * sh, k[2] * sh * (1.06 - hue * 0.12)], snow, petal ? 1 : thin, sway);
        }
        return this;
    }
    /** upright tufts: grass, reeds, flowers. where(i) → [x, z] or null */
    tufts(kind, n, h, cols, where, { snow = 0.5, sway = 0.5, wide = kind === 'grass' ? 1.9 : 0.8, lift = 0 } = {}) {
        const R = this.r, C = cols.map(rgb); n = Math.round(n * this.fine);
        for (let i = 0; i < n; i++) { const q = where(i); if (!q) continue; const [x, z] = q, s = h * (0.6 + R() * 0.7) / 2, y = this.high(x, z) + lift, c = C[Math.floor(R() * C.length)], k = 0.55 + R() * 0.5, a = R() * 3.14; for (const e of [0, 1.57]) this.card(kind, [x, y + s * 0.94, z], [Math.cos(a + e) * s * wide, 0, Math.sin(a + e) * s * wide], [(R() - 0.5) * 0.1, s, (R() - 0.5) * 0.1], [0, 1, 0.12], [c[0] * k, c[1] * k, c[2] * k], snow, 0.55, sway); }
        return this;
    }
    // ---- finishing: shade, lamplight, meshes
    async finish(group, { pause = async () => {}, solidMat, leafMat }) {
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const m of [this.chunks, this.leaves]) for (const h of m.values()) for (let i = 0; i < h.p.length; i += 3) for (let k = 0; k < 3; k++) { const v = h.p[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
        for (let k = 0; k < 3; k++) { lo[k] = Math.max(lo[k] - 0.6, [-this.W / 2 - 9, -2, -24][k]); hi[k] = Math.min(hi[k] + 0.6, [this.W / 2 + 9, 15, 9][k]); } if (hi[0] <= lo[0]) return 0;
        const D = Math.max(0.12, Math.min(0.25, Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 40)), X0 = lo[0], Y0 = lo[1], Z0 = lo[2], nx = Math.ceil((hi[0] - lo[0]) / D), ny = Math.max(1, Math.ceil((hi[1] - lo[1]) / D)), nz = Math.max(1, Math.ceil((hi[2] - lo[2]) / D)), grid = new Uint8Array(nx * ny * nz), cell = (x, y, z) => { const i = Math.floor((x - X0) / D), j = Math.floor((y - Y0) / D), k = Math.floor((z - Z0) / D); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k); };
        const fill = (h, val, step) => { const p = h.p, I = h.i; for (let t = 0; t < I.length; t += step) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, l = Math.max(Math.abs(p[a] - p[b]), Math.abs(p[a + 1] - p[b + 1]), Math.abs(p[a + 2] - p[b + 2]), Math.abs(p[a] - p[c]), Math.abs(p[a + 1] - p[c + 1]), Math.abs(p[a + 2] - p[c + 2])), n = Math.min(24, Math.ceil(l / 0.22)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = n ? i / n : 0, v = n ? j / n : 0, w = 1 - u - v, q = cell(p[a] * w + p[b] * u + p[c] * v, p[a + 1] * w + p[b + 1] * u + p[c + 1] * v, p[a + 2] * w + p[b + 2] * u + p[c + 2] * v); if (q >= 0) grid[q] = Math.max(grid[q], val); } } };
        for (const h of this.chunks.values()) fill(h, 255, 3); for (const h of this.leaves.values()) fill(h, 60, 6); await pause();
        const DIR = []; for (let i = 0; i < 30; i++) { const y = 1 - (i + 0.5) / 15, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIR.push([Math.cos(a) * r, y, Math.sin(a) * r]); } const FAR = [[0.3, 1], [0.62, 1], [1.0, 0.85], [1.6, 0.65], [2.4, 0.45], [3.6, 0.25]];
        const shade = h => { const n = h.size, ao = new Float32Array(n), lp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = h.p[i * 3] + h.n[i * 3] * 0.2, y = h.p[i * 3 + 1] + h.n[i * 3 + 1] * 0.2, z = h.p[i * 3 + 2] + h.n[i * 3 + 2] * 0.2, a = h.n[i * 3], b = h.n[i * 3 + 1], c = h.n[i * 3 + 2]; let o = 0, w = 0; for (const d of DIR) { const k = d[0] * a + d[1] * b + d[2] * c; if (k < 0.12) continue; w += k; for (const [r, f] of FAR) { const q = cell(x + d[0] * r, y + d[1] * r, z + d[2] * r); if (q >= 0 && grid[q]) { o += k * f * grid[q] / 255; break; } } } ao[i] = clamp(1.14 - 0.98 * o / w, 0.14, 1); for (const m of this.lamps) { const X = m.p[0] - x, Y = m.p[1] - y, Z = m.p[2] - z, r = Math.hypot(X, Y, Z); if (r > m.r) continue; let f = clamp((X * a + Y * b + Z * c) / r * 0.75 + 0.25); if (f <= 0) continue; const st = Math.ceil(r / 0.3); for (let s = 2; s < st - 1; s++) { const q = cell(x + X * s / st, y + Y * s / st, z + Z * s / st); if (q >= 0 && grid[q] === 255) { f *= 0.45; if (f < 0.02) break; } } f *= m.k * (1 - r / m.r) ** 2 * 2.4 / (0.35 + r * r * 0.5); lp[i * 3] += m.c[0] * f; lp[i * 3 + 1] += m.c[1] * f; lp[i * 3 + 2] += m.c[2] * f; } } return [ao, lp]; };
        const build = async (h, mat, leaf) => {
            const n = h.size; if (!n) return; const [ao, lp] = shade(h); await pause(); const g = new T.BufferGeometry(), q = v => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255)), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), A = new Uint8Array(n * 4);
            for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(h.n[i * 3 + k] * 127); C[i * 4 + k] = q(h.c[i * 3 + k]); A[i * 4 + k] = q(lp[i * 3 + k] * 0.999); } C[i * 4 + 3] = ao[i] * 255; A[i * 4 + 3] = clamp(h.w[i]) * 255; S[i * 4] = h.s[i * 4]; S[i * 4 + 1] = clamp(h.s[i * 4 + 1]) * 255; S[i * 4 + 2] = clamp(h.s[i * 4 + 2]) * 255; S[i * 4 + 3] = Math.min(255, h.s[i * 4 + 3]); }
            g.setAttribute('position', new T.BufferAttribute(new Float32Array(h.p), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute(leaf ? 'uv' : 'aU', new T.BufferAttribute(new Float32Array(h.u), 2)); if (leaf) g.setAttribute('aU', g.getAttribute('uv')); g.setAttribute('aC', new T.BufferAttribute(C, 4, true)); g.setAttribute('aS', new T.BufferAttribute(S, 4, true)); g.setAttribute('aL', new T.BufferAttribute(A, 4, true)); g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(h.i) : new Uint16Array(h.i), 1)); g.computeBoundingSphere();
            const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.leaf = leaf; group.add(m); if (leaf) m.customDepthMaterial = leafMat.userData.depth;
        };
        for (const h of this.chunks.values()) await build(h, solidMat, false); for (const h of this.leaves.values()) await build(h, leafMat, true);
        const count = [...this.chunks.values(), ...this.leaves.values()].reduce((a, h) => a + h.i.length / 3, 0); this.grid = { grid, cell }; this.chunks.clear(); this.leaves.clear(); return count;
    }
    /** lamplight at a point, for whoever walks there → [r, g, b, and the direction it comes from] */
    lampAt(x, y, z) { const c = [0, 0, 0], d = [0, 0, 0]; for (const m of this.lamps) { const X = m.p[0] - x, Y = m.p[1] - y, Z = m.p[2] - z, r = Math.hypot(X, Y, Z); if (r > m.r) continue; const f = m.k * (1 - r / m.r) ** 2 * 2.4 / (0.35 + r * r * 0.5), l = f * (m.c[0] + m.c[1] + m.c[2]); for (let k = 0; k < 3; k++) c[k] += m.c[k] * f; d[0] += X / r * l; d[1] += Y / r * l; d[2] += Z / r * l; } const q = Math.hypot(...d) || 1; return [...c, d[0] / q, d[1] / q, d[2] / q]; }
}
/** a sculpted form as a mesh of its own, for whatever moves */
export function bodyOf(g) { const n = g.pos.length / 3, b = new T.BufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(g.nor[i * 3 + k] * 127); C[i * 4 + k] = Math.min(255, Math.sqrt(Math.max(0, g.col[i * 3 + k])) * 255); } C[i * 4 + 3] = 255; S[i * 4] = g.surf[i * 2 + 1] > 0.3 ? L.metal : g.surf[i * 2] > 0.8 ? L.cloth : L.plaster; S[i * 4 + 1] = g.surf[i * 2] * 255; S[i * 4 + 2] = g.surf[i * 2 + 1] * 255; S[i * 4 + 3] = 0; U[i * 2] = g.pos[i * 3] + g.pos[i * 3 + 2]; U[i * 2 + 1] = g.pos[i * 3 + 1]; } b.setAttribute('position', new T.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new T.BufferAttribute(N, 4, true)); b.setAttribute('aC', new T.BufferAttribute(C, 4, true)); b.setAttribute('aS', new T.BufferAttribute(S, 4, true)); b.setAttribute('aL', new T.BufferAttribute(new Uint8Array(n * 4), 4, true)); b.setAttribute('aU', new T.BufferAttribute(U, 2)); if (g.bone) { b.setAttribute('skinIndex', new T.BufferAttribute(g.bone, 4)); b.setAttribute('skinWeight', new T.BufferAttribute(g.wt, 4)); } b.setIndex(new T.BufferAttribute(g.idx, 1)); b.computeBoundingSphere(); return b; }
export { rng, clamp, lerp, smooth, fbm, noise, ridged, rgb, L as LAYER, T };
