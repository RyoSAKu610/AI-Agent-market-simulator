// 江戸前 Edomae — for the tests only: opens a page module in Node, with stand-ins for what Node does not have
// (three.js, the page). The product never uses this.
import { readFileSync } from 'node:fs';

const root = new URL('../js/', import.meta.url), shelf = (globalThis.__standIns = new Map()); let n = 0;

/** something that can be read, called, made with `new`, and written to, whatever is asked of it */
export function anything(own = {}) {
    const p = new Proxy(Object.assign(function () {}, own), {
        get(t, k) { if (k === Symbol.toPrimitive) return () => 0; if (k === Symbol.iterator) return function* () {}; if (k === 'then') return undefined; if (!(k in t) || k === 'length' || k === 'name') { if (!Object.hasOwn(t, k) || k === 'length' || k === 'name') return (t['$' + String(k)] ??= anything()); } return t[k]; },
        set(t, k, v) { if (k === 'length' || k === 'name') t['$' + k] = v; else t[k] = v; return true; },
        apply: () => anything(), construct: () => anything()
    });
    return p;
}
/**
 * Load js/<path>. fakes: what to hand over instead of an import, by the words of the import ('./yard.js');
 * every other import is loaded for real, the same way.
 */
export async function open(path, fakes = {}) {
    const url = new URL(path, root); let src = readFileSync(url, 'utf8').replaceAll('import.meta.url', `'${url.href}'`);
    for (const [all, what, from] of [...src.matchAll(/^import\s+(\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+'([^']+)';/gm)]) {
        const key = `m${++n}`, at = new URL(from, url).href.slice(root.href.length); shelf.set(key, from in fakes ? fakes[from] : await open(at, fakes));
        src = src.replace(all, `const ${what.startsWith('*') ? what.slice(1).replace('as', '').trim() : what.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2')} = globalThis.__standIns.get('${key}');`);
    }
    return import(`data:text/javascript;base64,${Buffer.from(`${src}\n//# ${++n}`).toString('base64')}`);
}
/** a promise that is settled from outside */
export function pending() { let yes, no; const job = new Promise((a, b) => { yes = a; no = b; }); return { job, yes, no }; }
export const rest = (ms = 0) => new Promise(r => setTimeout(r, ms));
/** does it settle in time? → its value, 'refused: why', or 'never' */
export const outcome = (p, ms = 250) => Promise.race([Promise.resolve(p).then(v => v, e => `refused: ${e.message}`), rest(ms).then(() => 'never')]);
