// 江戸前 Edomae 立体 — play: what answers a touch that is not on somebody. A tree lets go of its petals or
// leaves, water rings and a fish leaps, a lantern flares; and in the river season, on a dry night, the two Edo
// places have their 和火 (charcoal orange only) and 令和 its coloured ones.
import { T, clamp, lerp, smooth } from './yard.js';
import { shape, Fish } from './folk.js';
import { BEAST } from './wardrobe.js';

const N = 1500, FALL = [['#f7c4d2', '#fff0f4', '#ee9db4'], ['#fbd0dc', '#ffffff', '#f3adc0'], ['#9ac25a', '#7fae44'], ['#4f8a34', '#6aa044'], ['#7fa04a', '#b8a84a'], ['#d8502a', '#e8952e', '#c23a22'], ['#a8743a', '#8a5a2c'], ['#ffffff', '#eaf2fa']];
export function createPlay({ stage, lite, still = false }) {
    const cap = lite ? 900 : N, pos = new Float32Array(cap * 3), col = new Float32Array(cap * 3), dat = new Float32Array(cap * 2), S = Array.from({ length: cap }, () => (/** @type {any} */ ({ t: 1, l: 0 }))), geo = new T.BufferGeometry(); let next = 0, live = 0;
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('tint', new T.BufferAttribute(col, 3)); geo.setAttribute('d', new T.BufferAttribute(dat, 2));
    const mat = glow => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? T.AdditiveBlending : T.NormalBlending, uniforms: { px: { value: 800 }, want: { value: glow ? 1 : 0 } }, vertexShader: 'attribute vec3 tint; attribute vec2 d; varying vec3 c; varying float a; uniform float px, want; void main(){ float g = step(0., d.x); a = abs(d.x); c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = max(1.2, d.y * px / -p.z); if (abs(g - want) > .5 || a < .004) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: `varying vec3 c; varying float a; uniform float want; void main(){ float r = length(gl_PointCoord - .5) * 2.; float k = want > .5 ? exp(-r * r * 4.) : smoothstep(1., .75, r); if (k < .02) discard; gl_FragColor = vec4(c * (want > .5 ? ${lite ? '.95' : '2.2'} : 1.), k * a);
            #include <colorspace_fragment>
        }` });
    const both = [mat(false), mat(true)].map(m => { const p = new T.Points(geo, m); p.frustumCulled = false; p.renderOrder = 5; stage.scene.add(p); return p; }), tint = new T.Color();
    /** let n bits go at p */
    function burst(p, { n = 40, v = 1.5, up = 0.5, g = 2, drag = 1, life = 2, size = 0.06, cols, glow = false, spread = 0.2, sway = 0, tail = 0 }) {
        for (let i = 0; i < n; i++) { const q = S[next], a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), k = v * (0.55 + 0.45 * Math.random()); next = (next + 1) % cap; tint.set(cols[Math.floor(Math.random() * cols.length)]); Object.assign(q, { x: p[0] + (Math.random() - 0.5) * spread * 2, y: p[1] + (Math.random() - 0.5) * spread * 2, z: p[2] + (Math.random() - 0.5) * spread * 2, vx: Math.cos(a) * r * k, vy: z * k + up, vz: Math.sin(a) * r * k, g, drag, t: 0, l: life * (0.6 + 0.4 * Math.random()), size: size * (0.7 + 0.6 * Math.random()), glow, sway, tail, ph: Math.random() * 6.3, r: tint.r, gg: tint.g, b: tint.b }); } live = Math.max(live, life + 0.2);
    }
    const rings = Array.from({ length: 4 }, () => { const m = /** @type {any} */ (new T.Mesh(new T.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#eaf6fa', transparent: true, opacity: 0, depthWrite: false }))); m.visible = false; m.t = 9; stage.scene.add(m); return m; });
    let fish = null, leap = null, T0 = 3, shells = [];
    function splash(x, y, z) { let k = 0; for (const m of rings) if (m.t > 2 && k < 3) { m.t = -0.22 * k++; m.position.set(x, y + 0.02, z); } burst([x, y + 0.05, z], { n: 26, v: 1.1, up: 2.2, g: 7, life: 0.9, size: 0.035, cols: ['#ffffff', '#cfe8f2'] }); if (still) return; if (!fish) fish = shape(BEAST.koi[0], { ...Object(BEAST.koi[1]), q: 1.4 }).then(g => { const f = new Fish(g, BEAST.koi[1]); f.root.visible = false; stage.scene.add(f.root); return f; }); fish.then(f => { if (!leap) leap = { f, t: 0, x, y, z, d: Math.random() < 0.5 ? 1 : -1 }; }).catch(e => { fish = null; console.error('江戸前: 魚の形を作れませんでした', e); }); }
    const EDO = ['edo_sangaku', 'edo_raiden'], WABI = ['#ff9a3c', '#ffb35a', '#ff7a24'], BRIGHT = ['#ff6fa8', '#7fe8ff', '#ffe27a', '#b08cff'];
    return {
        burst, splash,
        /** the thing under a touch: {tree|lamp|water} from the yard, by where it falls on the page */
        find(y, px, py, project, near) { // near: what of a tree or a lamp counts as touched, in pixels a metre
            let best = null, top = 1; for (const l of y.lamps) { const a = project(...l.p), d = Math.hypot(a[0] - px, a[1] - py) / Math.max(13, near * 0.34); if (d < top) { best = { lamp: l }; top = d; } } if (best) return best;
            for (const t of y.trees) { const a = project(t.x, t.y + t.h * 0.68, t.z), k = t.h * 0.36 * near, d = Math.hypot(a[0] - px, (a[1] - py) * 1.1) / k; if (d < top) { best = { tree: t }; top = d; } } return best;
        },
        shake(t, phase) { const green = ['cedar', 'pine', 'bamboo'].includes(t.kind), c = t.kind === 'ginkgo' && phase === 5 ? ['#f2c22e', '#ffd95a'] : t.kind === 'sakura' && phase === 0 ? FALL[6] : green && phase !== 7 ? ['#4f7a3a', '#6a8a44'] : phase === 1 && t.kind !== 'sakura' ? FALL[2] : phase === 0 && t.kind !== 'ume' ? FALL[6] : FALL[phase]; burst([t.x, t.y + t.h * 0.7, t.z + 0.5], { n: lite ? 60 : 110, v: 0.7, up: 0.3, g: 0.55, drag: 0.7, life: 5.5, size: 0.085, cols: c, spread: t.h * 0.25, sway: 0.7 }); },
        flare(l) { burst(l.p, { n: 34, v: 0.8, up: 1.1, g: -0.25, drag: 1.4, life: 2, size: 0.05, cols: ['#ffd27a', '#ff9a3c', '#fff0c0'], glow: true, spread: 0.12, sway: 0.5 }); },
        /** fireworks, when the time is right */
        hanabi(id, x, night, sekki, rain, dt, force, tall) {
            const edo = EDO.includes(id); if (still || !(force || (edo || id === 'reiwa_mangekyo') && sekki >= 7 && sekki <= 13) || night < 0.75 || rain > 0.05) { shells = []; return; }
            T0 -= dt; if (T0 < 0) { T0 = 1.6 + Math.random() * 3.4; shells.push({ x: x + (Math.random() - 0.5) * (tall ? 11 : 30), z: -34 - Math.random() * 10, y: 1, top: (tall ? 13 : 8.5) + Math.random() * (tall ? 6 : 4), t: 0, d: 1.5 }); }
            for (const s of [...shells]) { s.t += dt; const u = s.t / s.d; if (u < 1) { if (Math.random() < 0.7) burst([s.x, lerp(1, s.top, 1 - (1 - u) ** 2), s.z], { n: 1, v: 0.1, up: -0.6, g: 0.6, life: 0.6, size: 0.3, cols: ['#ffb35a'], glow: true, spread: 0.04 }); continue; } shells.splice(shells.indexOf(s), 1); const cols = edo ? WABI : [BRIGHT[Math.floor(Math.random() * 4)], '#ffffff', BRIGHT[Math.floor(Math.random() * 4)]]; burst([s.x, s.top, s.z], { n: lite ? 170 : 300, v: 11.5, up: 0, g: 1.5, drag: 1.5, life: 3.1, size: lite ? 0.42 : 0.36, cols, glow: true, spread: 0.1, tail: 1 }); burst([s.x, s.top, s.z], { n: 60, v: 5, up: 0, g: 1.2, drag: 1.4, life: 2.3, size: 0.32, cols: edo ? ['#ffd9a0'] : ['#ffffff'], glow: true, spread: 0.1 }); }
        },
        update(dt, h) { // h: the height of the picture in device pixels
            for (const p of both) p.material.uniforms.px.value = h * 2; for (const m of rings) if (m.t < 2) { m.t += dt; const u = clamp(m.t / 1.8); m.visible = u > 0 && u < 1; m.scale.setScalar(0.1 + 1.5 * Math.sqrt(u)); m.material.opacity = 0.55 * (1 - u); }
            if (leap) { const u = (leap.t += dt / 0.95), { f, d } = leap; f.root.visible = u < 1; if (u >= 1) { splash(leap.x + d * 0.9, leap.y, leap.z); leap = null; for (const m of rings) if (m.t < 0) m.t = 9; } else { f.root.position.set(leap.x + d * 0.9 * u, leap.y - 0.1 + 4 * 0.85 * u * (1 - u), leap.z); f.root.rotation.set(-1.1 * (1 - 2 * u), d * Math.PI / 2, 0, 'YXZ'); f.pose({ t: u * 3, k: 1.5 }); } }
            if (live <= 0) { for (const p of both) p.visible = false; return; } live -= dt; for (const p of both) p.visible = true;
            for (let i = 0; i < cap; i++) { const q = S[i]; if (q.t >= q.l) { dat[i * 2] = 0; continue; } q.t += dt; const k = Math.exp(-q.drag * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k - q.g * dt; q.x += (q.vx + q.sway * Math.sin(q.t * 2.6 + q.ph)) * dt; q.y += q.vy * dt; q.z += q.vz * dt; const u = q.t / q.l, a = smooth(1, 0.55, u) * (q.tail && u > 0.5 ? 0.6 + 0.4 * Math.sin(q.t * 40 + q.ph) : 1); pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; col[i * 3] = q.r; col[i * 3 + 1] = q.gg; col[i * 3 + 2] = q.b; dat[i * 2] = q.glow ? a + 0.0001 : -a; dat[i * 2 + 1] = q.size; }
            for (const k of ['position', 'tint', 'd']) geo.attributes[k].needsUpdate = true;
        }
    };
}
