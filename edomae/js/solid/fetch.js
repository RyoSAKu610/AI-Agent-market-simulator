// 江戸前 Edomae 立体 — fetch: a download that cannot hang. Nothing here knows what is being fetched.

const wait = ms => new Promise(r => setTimeout(r, ms));
/**
 * The whole of a file, as a Blob. A request that brings nothing for `stall` ms is given up and asked for again, `tries` times in
 * all; one that is slow but moving is left alone. What is not there (404) is not asked for twice.
 */
export async function fetchAll(url, { tries = 3, stall = 12000, wait: pause = 400, get = (u, o) => fetch(u, o) } = {}) {
    for (let k = 1; ; k++) {
        const stop = new AbortController(); let timer = null; const still = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(new Error(`${stall / 1000} s without a byte: ${url}`)), stall); };
        const quit = new Promise((_, no) => { stop.signal.addEventListener('abort', () => no(stop.signal.reason)); }); quit.catch(() => {});
        try {
            still(); const r = await Promise.race([get(url, { signal: stop.signal }), quit]); if (!r.ok) throw Object.assign(new Error(`${r.status} ${url}`), { gone: r.status === 404 || r.status === 410 });
            const parts = [], from = r.body.getReader(); for (;;) { still(); const { done, value } = await Promise.race([from.read(), quit]); if (done) break; parts.push(value); } return new Blob(parts, { type: r.headers.get('content-type') || '' });
        } catch (e) { stop.abort(e); if (e.gone || k >= tries) throw e; } finally { clearTimeout(timer); }
        await wait(pause * 2 ** k);
    }
}
/** the same, for a promise that is not ours to stop: after ms it is given up */
export function within(job, ms, why) { let timer; return Promise.race([job, new Promise((_, no) => { timer = setTimeout(() => no(new Error(why)), ms); })]).finally(() => clearTimeout(timer)); }
