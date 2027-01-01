// 江戸前 Edomae 立体 — figure: a resident with a modelled body (figures/<id>.fig, .webp) in place of the sculpted one.
// It stands on the same fifteen joints as Person, so it walks, bows, talks and gestures the same way; two more joints
// let the sleeves hang and trail. The surface is painted, and lit in two tones.

import { T, AIR, clamp, smooth } from './yard.js';
import { Body, Person } from './folk.js';
import { aimOn, readFigure } from './figfile.js';
import { BONES } from './forms.js';
import { fetchAll } from './fetch.js';
import { createShelf, weight } from './shelf.js';

const at = f => new URL(`../../figures/${f}`, import.meta.url).href, stock = createShelf({ most: 24e6, size: f => weight(f.geo) + f.map.image.width * f.map.image.height * 16 / 3, drop: f => { f.geo.dispose(); f.map.dispose(); } });
const shapeOf = async blob => readFigure(new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
async function surfaceOf(blob) { const u = URL.createObjectURL(blob); try { return await new T.TextureLoader().loadAsync(u); } catch { throw new Error('figure: the surface is not a picture'); } finally { URL.revokeObjectURL(u); } }
/** the modelled body of a resident, fetched once while somebody wears it: { geo, map, bones, rest } */
export function figure(id, lite) {
    return stock.get(id + (lite ? '.lite' : ''), async () => {
        const [f, map] = await Promise.all([fetchAll(at(`${id}${lite ? '.lite' : ''}.fig`)).then(shapeOf), fetchAll(at(`${id}.webp`)).then(surfaceOf)]), geo = new T.BufferGeometry(), put = (n, a, k, norm = false) => geo.setAttribute(n, new T.BufferAttribute(a, k, norm));
        put('position', f.pos, 3); put('normal', f.nor, 3, true); put('uv', f.uv, 2, true); put('skinIndex', f.bone, 4); put('skinWeight', f.wt, 4, true); geo.setIndex(new T.BufferAttribute(f.idx, 1)); geo.computeBoundingSphere();
        map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.anisotropy = lite ? 2 : 8; return { geo, map, bones: f.bones, rest: f.rest };
    });
}

let ramp = null; const tones = () => { if (ramp) return ramp; const d = new Uint8Array(64 * 4); for (let i = 0; i < 64; i++) d.fill(Math.round(255 * (0.2 + 0.8 * smooth(0.47, 0.54, i / 63))), i * 4, i * 4 + 4); ramp = new T.DataTexture(d, 64, 1); ramp.magFilter = ramp.minFilter = T.LinearFilter; ramp.needsUpdate = true; return ramp; };
function paint(map, own) {
    const m = new T.MeshToonMaterial({ color: new T.Color(0.7, 0.68, 0.67), map, gradientMap: tones(), side: T.DoubleSide, shadowSide: T.BackSide });
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, own, { uNight: AIR.night });
        s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 uLampC, uLampD; uniform float uFade, uNight;
            void main() { if (uFade < 1. && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > uFade) discard;`).replace('#include <opaque_fragment>', `
            vec3 eye = normalize(vViewPosition), n3 = normalize(normal); float rim = pow(1. - clamp(dot(n3, eye), 0., 1.), 3.5) * smoothstep(-.2, .6, n3.y + .35 * n3.x);
            outgoingLight += diffuseColor.rgb * uNight * vec3(.17, .2, .28) * (.7 + .3 * n3.y);
            outgoingLight += diffuseColor.rgb * uLampC * uNight * 2.6 * (.35 + .65 * smoothstep(-.1, .35, dot(n3, normalize((viewMatrix * vec4(uLampD + vec3(0., .001, 0.), 0.)).xyz))));
            #if NUM_HEMI_LIGHTS > 0
            outgoingLight += rim * .22 * hemisphereLights[0].skyColor;
            #endif
            #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'edo-figure'; return m;
}

const q = new T.Quaternion(), q2 = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
export class Figure extends Body {
    constructor(f, wear) {
        super(f.geo, f.bones); stock.use(f); this.model = f; this.wear = { sig: wear.sig, garment: 'short' }; Object.assign(this, { look: 0, nod: 0, breath: Math.random() * 6, spin: 0, sheet: null, aim: aimOn(BONES.person({}), f.bones), H: { r: new T.Vector3(), l: new T.Vector3() } });
        this.sleeves = f.bones.length > 15 ? [[15, 4, -1], [16, 7, 1]].map(([bone, fore, side]) => ({ bone, fore, side, a: 0, v: 0, z: null })) : [];
        // the joints it was modelled on hold the arms out; standing, the hands hang and the feet come together
        this.J = f.bones.map(b => b.slice()); const [hx, hy, hz] = f.rest.hand; this.J[5] = [-hx, hy, hz, 4]; this.J[8] = [hx, hy, hz, 7]; this.J[11][0] = -f.rest.foot; this.J[14][0] = f.rest.foot;
        this.skin = /** @type {any} */ (this.mesh).material = paint(f.map, this.mat.userData.own);
    }
    pose(p) {
        Person.prototype.pose.call(this, p); const B = this.bones, dt = Math.min(Math.max(p.dt, 1e-3), 0.04);
        for (const s of this.sleeves) { // cloth under the forearm: it turns less than the arm does, and swings after the hand
            this.root.worldToLocal(B[s.fore + 1].getWorldPosition(v)); const speed = s.z === null ? 0 : clamp((v.z - s.z) / Math.max(p.dt, 1e-3), -3, 3); s.z = v.z; s.v += (-(s.a - speed * 0.16) * 60 - s.v * 9) * dt; s.a += s.v * dt;
            q.copy(B[0].quaternion).multiply(B[1].quaternion).multiply(B[s.fore - 1].quaternion).multiply(B[s.fore].quaternion); q2.setFromEuler(e.set(clamp(s.a, -0.5, 0.5) + 0.02 * Math.sin(p.t * 1.7 + s.bone), 0, s.side * 0.12)).slerp(q, 0.12); B[s.bone].quaternion.copy(q.invert().multiply(q2));
        }
    }
    drop() { if (!this.model) return; super.drop(); this.skin.dispose(); stock.leave(this.model); this.model = null; }
}
Figure.prototype.at = Person.prototype.at; Figure.prototype.paper = Person.prototype.paper;
