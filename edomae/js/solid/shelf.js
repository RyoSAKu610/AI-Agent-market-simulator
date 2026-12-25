// 江戸前 Edomae 立体 — shelf: things that take long to make. Each is made once and kept while somebody uses it; of those
// nobody uses, the ones asked for longest ago are let go when together they weigh more than `most`. Pure: no imports.

export function createShelf({ most, size, drop = /** @param {any} thing */ thing => {} }) {
    const all = new Map(), owner = new WeakMap(); // key → { key, job, thing, users, bytes }, the longest untouched first
    const touch = s => { if (all.get(s.key) === s) { all.delete(s.key); all.set(s.key, s); } };
    function tidy() { let idle = 0; for (const s of all.values()) if (s.thing && !s.users) idle += s.bytes; for (const s of [...all.values()]) { if (idle <= most) break; if (!s.thing || s.users) continue; all.delete(s.key); idle -= s.bytes; drop(s.thing); } }
    return {
        /** the thing for this key; make() is only called when it is not on the shelf. One that could not be made may be asked for again. */
        get(key, make) {
            const had = all.get(key); if (had) { touch(had); return had.job; }
            const s = { key, job: null, thing: null, users: 0, bytes: 0 }; all.set(key, s);
            s.job = Promise.resolve().then(make).then(/** @param {any} thing */ thing => { s.thing = thing; s.bytes = size(thing); owner.set(thing, s); touch(s); tidy(); return thing; }, e => { if (all.get(key) === s) all.delete(key); throw e; }); return s.job;
        },
        use(thing) { const s = owner.get(thing); if (s) s.users++; },
        leave(thing) { const s = owner.get(thing); if (!s || !s.users) return; if (!--s.users) { if (all.get(s.key) === s) touch(s); else drop(thing); tidy(); } },
        get size() { return all.size; }
    };
}
/** what a three.js geometry weighs, in bytes */
export const weight = g => Object.values(g.attributes).reduce((a, k) => a + k.array.byteLength, g.index ? g.index.array.byteLength : 0);
